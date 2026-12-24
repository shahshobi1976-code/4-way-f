import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { roomManager } from './server/roomManager';
import { fetchLeaderboard, maskProfanity } from './server/supabaseRecords';
import type { AIPersonality } from './src/game/banter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Auto-load .env file if present
try {
    if (typeof process.loadEnvFile === 'function' && fs.existsSync(path.resolve(__dirname, '.env'))) {
        process.loadEnvFile(path.resolve(__dirname, '.env'));
    }
} catch {
    // Ignore error if env is already provided by environment
}

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
    cors: { origin: '*' },
    pingInterval: 10000,
    pingTimeout: 5000,
    maxHttpBufferSize: 256 * 1024,
});

function sanitizeAudioMime(rawMime?: string): string {
    const clean = String(rawMime || '').split(';')[0].trim().toLowerCase();
    if (clean === 'audio/wave' || clean === 'audio/x-wav' || clean === 'audio/wav') return 'audio/wav';
    if (clean === 'audio/webm') return 'audio/webm';
    if (clean === 'audio/mp4' || clean === 'audio/m4a' || clean === 'audio/x-m4a') return 'audio/mp4';
    if (clean === 'audio/aac') return 'audio/aac';
    if (clean === 'audio/ogg') return 'audio/ogg';
    if (clean === 'audio/mpeg' || clean === 'audio/mp3') return 'audio/mpeg';
    return 'audio/wav';
}

function extractAudioBuffer(payload: unknown): Buffer | null {
    if (!payload) return null;
    if (Buffer.isBuffer(payload)) return payload;
    if (payload instanceof ArrayBuffer) return Buffer.from(payload);
    if (ArrayBuffer.isView(payload)) {
        return Buffer.from(payload.buffer, payload.byteOffset, payload.byteLength);
    }
    if (typeof payload === 'object' && payload !== null && (payload as any).type === 'Buffer' && Array.isArray((payload as any).data)) {
        return Buffer.from((payload as any).data);
    }
    if (typeof payload === 'string') {
        const match = payload.match(/^data:audio\/[a-z0-9.+-]+(?:;[^,]*)?;base64,(.+)$/i);
        if (match && match[1]) {
            return Buffer.from(match[1], 'base64');
        }
    }
    return null;
}

function sniffMimeFromBuffer(buf: Buffer, fallbackMime: string): string {
    if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WAVE') {
        return 'audio/wav';
    }
    if (buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
        return 'audio/webm';
    }
    if (buf.length >= 4 && buf.toString('ascii', 0, 4) === 'OggS') {
        return 'audio/ogg';
    }
    if (buf.length >= 8 && buf.toString('ascii', 4, 8) === 'ftyp') {
        return 'audio/mp4';
    }
    if (buf.length >= 3 && (buf.toString('ascii', 0, 3) === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0))) {
        return 'audio/mpeg';
    }
    return sanitizeAudioMime(fallbackMime);
}

function computeAudioDurationSec(buf: Buffer, mimeType: string, minSec = 1, maxSec = 7): number {
    if (
        mimeType === 'audio/wav' &&
        buf.length >= 44 &&
        buf.toString('ascii', 0, 4) === 'RIFF' &&
        buf.toString('ascii', 8, 12) === 'WAVE'
    ) {
        const byteRate = buf.readUInt32LE(28);
        if (byteRate > 0) {
            let dataBytes = buf.length - 44;
            if (buf.toString('ascii', 36, 40) === 'data') {
                const declared = buf.readUInt32LE(40);
                if (declared > 0 && declared <= buf.length - 44) {
                    dataBytes = declared;
                }
            }
            const sec = Math.round(dataBytes / byteRate);
            return Math.max(minSec, Math.min(maxSec, sec || minSec));
        }
    }
    const sec = Math.round(buf.byteLength / 2500);
    return Math.max(minSec, Math.min(maxSec, sec || minSec));
}

function resolvePort(): number {
    const portArgIdx = process.argv.indexOf('--port');
    if (portArgIdx !== -1 && process.argv[portArgIdx + 1]) {
        return Number(process.argv[portArgIdx + 1]);
    }
    for (const arg of process.argv) {
        if (arg.startsWith('--port=')) {
            return Number(arg.split('=')[1]);
        }
    }
    if (process.env.PORT && process.env.PORT !== '8080') {
        return Number(process.env.PORT);
    }
    return 3000;
}

const PORT = resolvePort();
const isProduction = process.env.NODE_ENV === 'production';

app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'microphone=(self)');
    next();
});
app.use(express.json());

// Broadcast callback so RoomManager can push events directly to Socket.io rooms
roomManager.setBroadcastCallback((roomCode: string, event: string, payload: any) => {
    io.to(roomCode).emit(event, payload);
});

function emitToUnblockedRoom(room: NonNullable<ReturnType<typeof roomManager.getRoom>>, senderSeat: number, event: string, payload: unknown) {
    for (let seat = 0; seat < room.players.length; seat++) {
        const recipient = room.players[seat];
        if (!recipient || recipient.isAI || !recipient.connected || !recipient.socketId) continue;
        if (roomManager.isSeatBlockedBy(room, seat, senderSeat)) continue;
        io.to(recipient.socketId).emit(event, payload);
    }
}

// Strict per-IP sliding window rate limiter for REST / proxy endpoints
const apiRateWindows = new Map<string, number[]>();
const API_RATE_LIMIT_MAX = 60;
const API_RATE_WINDOW_MS = 60_000;

app.use('/api', (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const now = Date.now();
    const history = (apiRateWindows.get(ip) || []).filter((t) => now - t < API_RATE_WINDOW_MS);
    if (history.length >= API_RATE_LIMIT_MAX) {
        apiRateWindows.set(ip, history);
        return res.status(429).json({ ok: false, error: 'Too many API requests. Please slow down.' });
    }
    history.push(now);
    apiRateWindows.set(ip, history);
    if (apiRateWindows.size > 2000) {
        for (const [k, v] of apiRateWindows.entries()) {
            if (v.every((t) => now - t >= API_RATE_WINDOW_MS)) apiRateWindows.delete(k);
        }
    }
    return next();
});

// REST Health and Room endpoints
app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: Date.now() });
});

app.get('/api/rooms/:code', (req, res) => {
    const code = String(req.params?.code || '').trim().toUpperCase();
    const room = roomManager.getRoom(code);
    if (!room) {
        return res.status(404).json({ ok: false, error: 'Room not found' });
    }
    return res.json({ ok: true, room: roomManager.getClientRoomState(room) });
});

// Public Leaderboard API from game4.leaderboard view
app.get('/api/leaderboard', async (_req, res) => {
    const result = await fetchLeaderboard();
    if (!result.ok) {
        return res.status(500).json({ ok: false, error: result.error });
    }
    return res.json({ ok: true, leaderboard: result.data });
});

// Neural Male & Female Voice Pools for all 20 supported languages
const NEURAL_VOICES: Record<string, { male: string[]; female: string[] }> = {
    en: {
        male: ['en-US-AndrewNeural', 'en-US-BrianNeural', 'en-GB-RyanNeural', 'en-US-GuyNeural'],
        female: ['en-US-AvaNeural', 'en-US-EmmaNeural', 'en-GB-LibbyNeural', 'en-US-AriaNeural'],
    },
    zh: {
        male: ['zh-CN-YunxiNeural', 'zh-CN-YunjianNeural', 'zh-CN-YunxiaNeural'],
        female: ['zh-CN-XiaoxiaoNeural', 'zh-CN-XiaoyiNeural'],
    },
    hi: {
        male: ['hi-IN-MadhurNeural'],
        female: ['hi-IN-SwaraNeural'],
    },
    es: {
        male: ['es-MX-JorgeNeural', 'es-ES-AlvaroNeural', 'es-AR-TomasNeural', 'es-CO-GonzaloNeural'],
        female: ['es-MX-DaliaNeural', 'es-ES-ElviraNeural', 'es-ES-XimenaNeural', 'es-AR-ElenaNeural'],
    },
    fr: {
        male: ['fr-FR-HenriNeural', 'fr-FR-RemyMultilingualNeural', 'fr-CA-JeanNeural'],
        female: ['fr-FR-DeniseNeural', 'fr-FR-VivienneMultilingualNeural', 'fr-FR-EloiseNeural'],
    },
    ar: {
        male: ['ar-EG-ShakirNeural', 'ar-SA-HamedNeural', 'ar-IQ-BasselNeural'],
        female: ['ar-EG-SalmaNeural', 'ar-SA-ZariyahNeural', 'ar-IQ-RanaNeural'],
    },
    bn: {
        male: ['bn-BD-PradeepNeural', 'bn-IN-BashkarNeural'],
        female: ['bn-BD-NabanitaNeural', 'bn-IN-TanishaaNeural'],
    },
    pt: {
        male: ['pt-BR-AntonioNeural', 'pt-PT-DuarteNeural'],
        female: ['pt-BR-FranciscaNeural', 'pt-BR-ThalitaMultilingualNeural', 'pt-PT-RaquelNeural'],
    },
    ru: {
        male: ['ru-RU-DmitryNeural'],
        female: ['ru-RU-SvetlanaNeural'],
    },
    ur: {
        male: ['ur-PK-AsadNeural', 'ur-IN-SalmanNeural'],
        female: ['ur-PK-UzmaNeural', 'ur-IN-GulNeural'],
    },
    id: {
        male: ['id-ID-ArdiNeural'],
        female: ['id-ID-GadisNeural'],
    },
    de: {
        male: ['de-DE-ChristophNeural', 'de-AT-JonasNeural', 'de-CH-JanNeural'],
        female: ['de-DE-TanjaNeural', 'de-AT-IngridNeural', 'de-CH-LeniNeural'],
    },
    ja: {
        male: ['ja-JP-KeitaNeural'],
        female: ['ja-JP-NanamiNeural'],
    },
    tr: {
        male: ['tr-TR-AhmetNeural'],
        female: ['tr-TR-EmelNeural'],
    },
    vi: {
        male: ['vi-VN-NamMinhNeural'],
        female: ['vi-VN-HoaiMyNeural'],
    },
    ko: {
        male: ['ko-KR-InJoonNeural', 'ko-KR-HyunsuMultilingualNeural'],
        female: ['ko-KR-SunHiNeural'],
    },
    it: {
        male: ['it-IT-DiegoNeural', 'it-IT-GiuseppeMultilingualNeural'],
        female: ['it-IT-ElsaNeural', 'it-IT-IsabellaNeural'],
    },
    fa: {
        male: ['fa-IR-FaridNeural'],
        female: ['fa-IR-DilaraNeural'],
    },
    ta: {
        male: ['ta-IN-ValluvarNeural', 'ta-SG-AnbuNeural'],
        female: ['ta-IN-PallaviNeural', 'ta-SG-VenbaNeural'],
    },
    te: {
        male: ['te-IN-MohanNeural'],
        female: ['te-IN-ShrutiNeural'],
    },
};

const GOOGLE_TTS_LANG_MAP: Record<string, string> = {
    en: 'en', zh: 'zh-CN', hi: 'hi', es: 'es', fr: 'fr', ar: 'ar', bn: 'bn', pt: 'pt', ru: 'ru', ur: 'ur',
    id: 'id', de: 'de', ja: 'ja', tr: 'tr', vi: 'vi', ko: 'ko', it: 'it', fa: 'fa', ta: 'ta', te: 'te',
};

const TTS_SEAT_PROSODY: { rate: string; pitch: string }[] = [
    { rate: '+2%', pitch: '+0Hz' },
    { rate: '+6%', pitch: '+4Hz' },
    { rate: '-2%', pitch: '-4Hz' },
    { rate: '+4%', pitch: '+2Hz' },
];

const TTS_CACHE_MAX = 800;
const ttsAudioCache = new Map<string, Buffer>();

function getCachedTts(key: string): Buffer | undefined {
    const hit = ttsAudioCache.get(key);
    if (!hit) return undefined;
    // Refresh LRU order
    ttsAudioCache.delete(key);
    ttsAudioCache.set(key, hit);
    return hit;
}

function setCachedTts(key: string, buf: Buffer) {
    if (ttsAudioCache.has(key)) {
        ttsAudioCache.delete(key);
    } else if (ttsAudioCache.size >= TTS_CACHE_MAX) {
        const oldest = ttsAudioCache.keys().next().value;
        if (oldest) ttsAudioCache.delete(oldest);
    }
    ttsAudioCache.set(key, buf);
}

function escapeXmlForSsml(input: string): string {
    return input
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function cleanTtsText(raw: string): string {
    return raw
        .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, '')
        .replace(/[\u0000-\u001F\u007F]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

async function synthesizeEdgeTtsBuffer(
    voiceName: string,
    escapedText: string,
    rate: string,
    pitch: string,
): Promise<Buffer> {
    const tts = new MsEdgeTTS({ connectionTimeoutMs: 7000, synthesisTimeoutMs: 12000 });
    try {
        await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
        const { audioStream } = tts.toStream(escapedText, { rate, pitch });
        const chunks: Buffer[] = [];
        const buf = await new Promise<Buffer>((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('TTS stream timeout')), 12000);
            audioStream.on('data', (chunk: Buffer | Uint8Array) => {
                chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            });
            audioStream.on('end', () => {
                clearTimeout(timer);
                resolve(Buffer.concat(chunks));
            });
            audioStream.on('error', (err: Error) => {
                clearTimeout(timer);
                reject(err);
            });
        });
        if (!buf || buf.byteLength < 64) {
            throw new Error('Empty TTS audio stream');
        }
        return buf;
    } finally {
        try {
            tts.close();
        } catch {
            /* ignore close cleanup */
        }
    }
}

async function fetchGoogleFallbackTts(text: string, baseLang: string): Promise<Buffer | null> {
    const tl = GOOGLE_TTS_LANG_MAP[baseLang] || 'en';
    const q = text.slice(0, 200);
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(q)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
        const resp = await fetch(url, {
            signal: controller.signal,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
            },
        });
        if (!resp.ok) return null;
        const arr = await resp.arrayBuffer();
        const buf = Buffer.from(arr);
        return buf.byteLength >= 64 ? buf : null;
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

app.get('/api/tts', async (req, res) => {
    const rawText = typeof req.query.text === 'string' ? req.query.text : '';
    const cleanText = cleanTtsText(rawText);
    if (!cleanText || cleanText.length > 320) {
        return res.status(400).json({
            ok: false,
            error: !cleanText ? 'Missing text parameter' : 'Text exceeds 320 character limit',
        });
    }

    const rawLang = typeof req.query.lang === 'string' ? req.query.lang : 'en';
    const baseLangCandidate = rawLang.toLowerCase().trim().split(/[-_]/)[0] || 'en';
    const baseLang = NEURAL_VOICES[baseLangCandidate] ? baseLangCandidate : 'en';

    const rawGender = typeof req.query.gender === 'string' ? req.query.gender.toLowerCase().trim() : 'male';
    const gender: 'male' | 'female' = rawGender === 'female' ? 'female' : 'male';

    const parsedSeat = Number.parseInt(String(req.query.seat ?? '0'), 10);
    const seatVariant = Number.isFinite(parsedSeat) ? ((parsedSeat % 4) + 4) % 4 : 0;

    const cacheKey = `${baseLang}:${gender}:${seatVariant}:${cleanText}`;
    const cached = getCachedTts(cacheKey);
    if (cached) {
        res.set({
            'Content-Type': 'audio/mpeg',
            'Cache-Control': 'public, max-age=86400',
        });
        return res.status(200).send(cached);
    }

    const pool = NEURAL_VOICES[baseLang][gender];
    const primaryVoice = pool[seatVariant % pool.length];
    const seatProsody = TTS_SEAT_PROSODY[seatVariant];
    const escapedText = escapeXmlForSsml(cleanText);

    const candidates: { voice: string; rate: string; pitch: string }[] = [
        { voice: primaryVoice, rate: seatProsody.rate, pitch: seatProsody.pitch },
    ];
    if (pool.length > 1) {
        const altVoice = pool[(seatVariant + 1) % pool.length];
        candidates.push({ voice: altVoice, rate: '+0%', pitch: '+0Hz' });
    } else {
        candidates.push({
            voice: primaryVoice,
            rate: '+0%',
            pitch: gender === 'female' ? '+6Hz' : '-6Hz',
        });
    }

    let mp3Buf: Buffer | null = null;
    for (const candidate of candidates) {
        try {
            mp3Buf = await synthesizeEdgeTtsBuffer(candidate.voice, escapedText, candidate.rate, candidate.pitch);
            if (mp3Buf) break;
        } catch {
            // Try next neural candidate
        }
    }

    if (!mp3Buf) {
        mp3Buf = await fetchGoogleFallbackTts(cleanText, baseLang);
    }

    if (!mp3Buf) {
        return res.status(502).json({ ok: false, error: 'TTS synthesis temporarily unavailable' });
    }

    setCachedTts(cacheKey, mp3Buf);
    res.set({
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=86400',
    });
    return res.status(200).send(mp3Buf);
});

// Socket.IO event router
io.on('connection', (socket) => {
    const clientIp = socket.handshake.address || '127.0.0.1';

    socket.on('create_room', (data: { name: string; avatar: string; sessionToken?: string; turnTimeSec?: number; maxPlayers?: number }, callback) => {
        try {
            const { name, avatar, sessionToken, turnTimeSec, maxPlayers } = data || {};
            const res = roomManager.createRoom(sessionToken, name, avatar, socket.id, turnTimeSec, maxPlayers, clientIp);
            if (res.ok && res.roomCode) {
                socket.join(res.roomCode);
                socket.join(`ludo:${res.roomCode}`);
                const room = roomManager.getRoom(res.roomCode);
                const clientState = room ? roomManager.getClientRoomState(room) : null;
                if (typeof callback === 'function') {
                    callback({
                        ok: true,
                        roomCode: res.roomCode,
                        playerIndex: 0,
                        publicPlayerId: res.publicPlayerId,
                        secretSessionToken: res.secretSessionToken,
                        roomState: clientState,
                    });
                }
            } else {
                if (typeof callback === 'function') callback({ ok: false, error: res.error });
            }
        } catch (e: any) {
            if (typeof callback === 'function') callback({ ok: false, error: e.message });
        }
    });

    socket.on('set_turn_time', (data: { roomCode: string; sessionToken: string; turnTimeSec: number }, callback) => {
        const { roomCode, sessionToken, turnTimeSec } = data || {};
        const ok = roomManager.setTurnTime(roomCode, sessionToken, turnTimeSec);
        if (typeof callback === 'function') callback({ ok });
    });

    socket.on('join_room', (data: { roomCode: string; name: string; avatar: string; sessionToken?: string }, callback) => {
        try {
            const { roomCode, name, avatar, sessionToken } = data || {};
            const cleanCode = String(roomCode || '').trim().toUpperCase();
            const res = roomManager.joinRoom(cleanCode, sessionToken, name, avatar, socket.id, clientIp);
            if (res.ok) {
                socket.join(cleanCode);
                socket.join(`ludo:${cleanCode}`);
                const room = roomManager.getRoom(cleanCode);
                const clientState = room ? roomManager.getClientRoomState(room) : null;
                if (typeof callback === 'function') {
                    callback({
                        ok: true,
                        roomCode: cleanCode,
                        playerIndex: res.playerIndex,
                        publicPlayerId: res.publicPlayerId,
                        secretSessionToken: res.secretSessionToken,
                        roomState: clientState,
                    });
                }
            } else {
                if (typeof callback === 'function') callback({ ok: false, error: res.error });
            }
        } catch (e: any) {
            if (typeof callback === 'function') callback({ ok: false, error: e.message });
        }
    });

    socket.on('ludo:reconnect', (data: { roomCode: string; token: string }, callback) => {
        const { roomCode, token } = data || {};
        const cleanCode = String(roomCode || '').trim().toUpperCase();
        const res = roomManager.reconnectPlayer(cleanCode, token, socket.id);
        if (res.ok) {
            socket.join(cleanCode);
            socket.join(`ludo:${cleanCode}`);
            const room = roomManager.getRoom(cleanCode);
            if (typeof callback === 'function') {
                callback({
                    ok: true,
                    roomCode: cleanCode,
                    playerIndex: res.playerIndex,
                    publicPlayerId: res.publicPlayerId,
                    roomState: room ? roomManager.getClientRoomState(room) : null,
                });
            }
        } else {
            if (typeof callback === 'function') callback({ ok: false, error: res.error });
        }
    });

    socket.on('ludo:match_ended', async (data: { roomCode: string; token: string }, callback) => {
        const { roomCode, token } = data || {};
        const res = await roomManager.endMatchAndRecord(roomCode, token, clientIp);
        if (typeof callback === 'function') callback(res);
    });

    socket.on('toggle_ready', (data: { roomCode: string; sessionToken: string }, callback) => {
        const { roomCode, sessionToken } = data || {};
        const ok = roomManager.toggleReady(roomCode, sessionToken);
        if (typeof callback === 'function') callback({ ok });
    });

    socket.on('set_wish', (data: { roomCode: string; sessionToken: string; wish: [number, number] | null }, callback) => {
        const { roomCode, sessionToken, wish } = data || {};
        const ok = roomManager.setPlayerWish(roomCode, sessionToken, wish);
        if (typeof callback === 'function') callback({ ok });
    });

    socket.on('toggle_fill_bots', (data: { roomCode: string; sessionToken: string; fillBots: boolean }, callback) => {
        const { roomCode, sessionToken, fillBots } = data || {};
        const ok = roomManager.toggleFillBots(roomCode, sessionToken, fillBots);
        if (typeof callback === 'function') callback({ ok });
    });

    socket.on('set_seat_personality', (data: { roomCode: string; sessionToken: string; seatIndex: number; personality: AIPersonality }, callback) => {
        const { roomCode, sessionToken, seatIndex, personality } = data || {};
        const ok = roomManager.setSeatPersonality(roomCode, sessionToken, seatIndex, personality);
        if (typeof callback === 'function') callback({ ok });
    });

    socket.on('start_game', (data: { roomCode: string; sessionToken: string }, callback) => {
        const { roomCode, sessionToken } = data || {};
        const res = roomManager.startGame(roomCode, sessionToken);
        if (typeof callback === 'function') callback(res);
    });

    socket.on('dice_roll', (data: { roomCode: string; sessionToken: string; useWish?: boolean }, callback) => {
        const { roomCode, sessionToken, useWish } = data || {};
        const res = roomManager.rollDice(roomCode, sessionToken, false, !!useWish);
        if (typeof callback === 'function') callback(res);
    });

    socket.on('move_pawn', (data: { roomCode: string; sessionToken: string; dieIndex: number | 'combined'; tokenIndex: number; action?: 'gul' | 'pass' }, callback) => {
        const { roomCode, sessionToken, dieIndex, tokenIndex, action } = data || {};
        const res = roomManager.movePawn(roomCode, sessionToken, dieIndex, tokenIndex, action);
        if (typeof callback === 'function') callback(res);
    });

    socket.on('chat_message', (data: { roomCode: string; sessionToken: string; text: string; emoji?: string }, callback) => {
        const { roomCode, sessionToken, text, emoji } = data || {};
        const ok = roomManager.sendChat(roomCode, sessionToken, text, emoji);
        if (typeof callback === 'function') callback({ ok });
    });

    socket.on(
        'ludo:chat',
        (data: { roomCode: string; sessionToken?: string; token?: string; text?: string; emoji?: string }, callback) => {
            const { roomCode, sessionToken, token, text, emoji } = data || {};
            const auth = roomManager.verifySender(roomCode, sessionToken || token || '', socket.id);
            if (!auth.ok) {
                if (typeof callback === 'function') callback({ success: false, error: auth.error });
                return;
            }
            const waitMs = roomManager.checkSocialCooldown(auth.room.code, auth.seatIndex, 'chat', 800);
            if (waitMs > 0) {
                if (typeof callback === 'function') callback({ success: false, error: 'Slow down a moment', retryAfterMs: waitMs });
                return;
            }
            const cleanText = maskProfanity(String(text || '').replace(/[<>]/g, '').trim().slice(0, 120));
            const cleanEmoji = emoji ? Array.from(String(emoji).trim()).slice(0, 8).join('') : undefined;
            if (!cleanText && !cleanEmoji) {
                if (typeof callback === 'function') callback({ success: false, error: 'Empty message' });
                return;
            }
            const messageCount = roomManager.incrementMessageCount(auth.room);
            const payload = {
                sender: auth.player.name,
                avatar: auth.player.avatar,
                text: cleanText,
                emoji: cleanEmoji,
                seatIndex: auth.seatIndex,
                timestamp: Date.now(),
                messageCount,
            };
            emitToUnblockedRoom(auth.room, auth.seatIndex, 'ludo:chat', payload);
            if (typeof callback === 'function') callback({ success: true, messageCount });
        },
    );

    socket.on(
        'ludo:reaction',
        (data: { roomCode: string; sessionToken?: string; token?: string; emoji?: string }, callback) => {
            const { roomCode, sessionToken, token, emoji } = data || {};
            const auth = roomManager.verifySender(roomCode, sessionToken || token || '', socket.id);
            if (!auth.ok) {
                if (typeof callback === 'function') callback({ success: false, error: auth.error });
                return;
            }
            const waitMs = roomManager.checkSocialCooldown(auth.room.code, auth.seatIndex, 'reaction', 250);
            if (waitMs > 0) {
                if (typeof callback === 'function') callback({ success: false, error: 'Too many reactions', retryAfterMs: waitMs });
                return;
            }
            const cleanEmoji = Array.from(String(emoji || '').trim()).slice(0, 8).join('');
            if (!cleanEmoji) {
                if (typeof callback === 'function') callback({ success: false, error: 'Empty emoji' });
                return;
            }
            emitToUnblockedRoom(auth.room, auth.seatIndex, 'ludo:reaction', {
                seatIndex: auth.seatIndex,
                emoji: cleanEmoji,
                sender: auth.player.name,
                timestamp: Date.now(),
            });
            if (typeof callback === 'function') callback({ success: true });
        },
    );

    socket.on(
        'ludo:voice',
        (data: { roomCode: string; sessionToken?: string; token?: string; audio?: unknown; mimeType?: string }, callback) => {
            const { roomCode, sessionToken, token, audio, mimeType } = data || {};
            const auth = roomManager.verifySender(roomCode, sessionToken || token || '', socket.id);
            if (!auth.ok) {
                if (typeof callback === 'function') callback({ success: false, error: auth.error });
                return;
            }
            const waitMs = roomManager.checkSocialCooldown(auth.room.code, auth.seatIndex, 'voice', 2500);
            if (waitMs > 0) {
                if (typeof callback === 'function') callback({ success: false, error: 'Please wait before next voice note', retryAfterMs: waitMs });
                return;
            }
            const buf = extractAudioBuffer(audio);
            if (!buf || buf.byteLength === 0) {
                if (typeof callback === 'function') callback({ success: false, error: 'Invalid audio payload' });
                return;
            }
            if (buf.byteLength > 80_000) {
                if (typeof callback === 'function') callback({ success: false, error: 'Voice note exceeds 80KB limit' });
                return;
            }
            const safeMime = sniffMimeFromBuffer(buf, sanitizeAudioMime(mimeType));
            const duration = computeAudioDurationSec(buf, safeMime, 1, 7);
            const messageCount = roomManager.incrementMessageCount(auth.room);

            // Ephemeral RAM-only relay to unblocked room seats — audio is never stored permanently on servers
            emitToUnblockedRoom(auth.room, auth.seatIndex, 'ludo:voice', {
                sender: auth.player.name,
                avatar: auth.player.avatar,
                seatIndex: auth.seatIndex,
                audio: buf,
                mimeType: safeMime,
                duration,
                timestamp: Date.now(),
                messageCount,
            });
            if (typeof callback === 'function') callback({ success: true, duration, messageCount });
        },
    );

    socket.on(
        'voice:whisper',
        (
            data: {
                roomCode: string;
                sessionToken?: string;
                token?: string;
                toSeats?: number[];
                clip?: unknown;
                mimeType?: string;
            },
            callback,
        ) => {
            const { roomCode, sessionToken, token, toSeats, clip, mimeType } = data || {};
            const auth = roomManager.verifySender(roomCode, sessionToken || token || '', socket.id);
            if (!auth.ok) {
                if (typeof callback === 'function') callback({ success: false, error: auth.error });
                return;
            }
            if (!Array.isArray(toSeats) || toSeats.length === 0) {
                if (typeof callback === 'function') callback({ success: false, error: 'Select at least one opponent' });
                return;
            }

            const requested = Array.from(
                new Set(toSeats.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0 && n <= 3 && n !== auth.seatIndex)),
            );
            if (requested.length === 0) {
                if (typeof callback === 'function') callback({ success: false, error: 'Invalid whisper target seat(s)' });
                return;
            }

            const validTargets: { seat: number; socketId: string; name: string }[] = [];
            for (const seat of requested) {
                const target = auth.room.players[seat];
                if (!target) {
                    if (typeof callback === 'function') callback({ success: false, error: 'Empty seat cannot receive whispers' });
                    return;
                }
                if (target.isAI) {
                    if (typeof callback === 'function') callback({ success: false, error: 'Cannot whisper to AI bots' });
                    return;
                }
                if (!target.connected || !target.socketId) {
                    if (typeof callback === 'function') callback({ success: false, error: `${target.name} is disconnected` });
                    return;
                }
                if (roomManager.isSeatBlockedBetween(auth.room, auth.seatIndex, seat)) {
                    if (typeof callback === 'function') callback({ success: false, error: 'Whisper unavailable because a player block is active' });
                    return;
                }
                validTargets.push({ seat, socketId: target.socketId, name: target.name });
            }

            const buf = extractAudioBuffer(clip);
            if (!buf || buf.byteLength === 0) {
                if (typeof callback === 'function') callback({ success: false, error: 'Invalid whisper audio clip' });
                return;
            }
            if (buf.byteLength > 60_000) {
                if (typeof callback === 'function') callback({ success: false, error: 'Whisper clip exceeds 60KB limit' });
                return;
            }

            const waitMs = roomManager.checkSocialCooldown(auth.room.code, auth.seatIndex, 'whisper', 5000);
            if (waitMs > 0) {
                if (typeof callback === 'function') callback({ success: false, error: 'Please wait before sending another whisper', retryAfterMs: waitMs });
                return;
            }

            const safeMime = sniffMimeFromBuffer(buf, sanitizeAudioMime(mimeType));
            const duration = computeAudioDurationSec(buf, safeMime, 1, 6);
            const timestamp = Date.now();
            const whisperId = `wh_${auth.seatIndex}_${timestamp}_${Math.random().toString(36).slice(2, 6)}`;

            // Relay audio transiently in memory ONLY to selected unblocked recipient socket IDs — never stored on servers
            for (const target of validTargets) {
                io.to(target.socketId).emit('voice:whisper', {
                    id: whisperId,
                    fromSeat: auth.seatIndex,
                    senderName: auth.player.name,
                    senderAvatar: auth.player.avatar,
                    toSeat: target.seat,
                    toSeats: validTargets.map((t) => t.seat),
                    clip: buf,
                    mimeType: safeMime,
                    duration,
                    timestamp,
                });
            }

            // Transparent mode (default): notify unblocked room seats metadata-only (no audio)
            if (!auth.room.secretWhispers) {
                emitToUnblockedRoom(auth.room, auth.seatIndex, 'ludo:whisper_notice', {
                    fromSeat: auth.seatIndex,
                    senderName: auth.player.name,
                    toSeats: validTargets.map((t) => t.seat),
                    targetNames: validTargets.map((t) => t.name),
                    timestamp,
                });
            }

            if (typeof callback === 'function') {
                callback({ success: true, duration, deliveredTo: validTargets.map((t) => t.seat) });
            }
        },
    );

    socket.on(
        'ludo:block_player',
        (data: { roomCode: string; sessionToken?: string; token?: string; targetSeat: number; blocked: boolean }, callback) => {
            const { roomCode, sessionToken, token, targetSeat, blocked } = data || {};
            const res = roomManager.setSeatBlocked(roomCode, sessionToken || token || '', socket.id, targetSeat, !!blocked);
            if (typeof callback === 'function') {
                callback(res.ok ? { success: true, blocked: res.blocked, blockedSeats: res.blockedSeats } : { success: false, error: res.error });
            }
        },
    );

    socket.on(
        'ludo:report_player',
        (data: { roomCode: string; sessionToken?: string; token?: string; targetSeat: number; reason: string; details?: string }, callback) => {
            const { roomCode, sessionToken, token, targetSeat, reason, details } = data || {};
            const res = roomManager.submitPlayerReport(roomCode, sessionToken || token || '', socket.id, targetSeat, reason, details);
            if (typeof callback === 'function') {
                callback(res.ok ? { success: true, reportId: res.reportId } : { success: false, error: res.error });
            }
        },
    );

    socket.on(
        'ludo:toggle_secret_whispers',
        (data: { roomCode: string; sessionToken?: string; token?: string; secretWhispers?: boolean }, callback) => {
            const { roomCode, sessionToken, token, secretWhispers } = data || {};
            const res = roomManager.toggleSecretWhispers(roomCode, sessionToken || token || '', socket.id, secretWhispers);
            if (res.ok && res.room) {
                io.to(`ludo:${res.room.code}`).emit('ludo:secret_whispers_changed', {
                    secretWhispers: !!res.secretWhispers,
                });
                if (typeof callback === 'function') callback({ success: true, secretWhispers: !!res.secretWhispers });
            } else if (typeof callback === 'function') {
                callback({ success: false, error: res.error || 'Failed to toggle secret whispers' });
            }
        },
    );

    socket.on('vote_rematch', (data: { roomCode: string; sessionToken: string }, callback) => {
        const { roomCode, sessionToken } = data || {};
        const res = roomManager.voteRematch(roomCode, sessionToken);
        if (typeof callback === 'function') callback(res);
    });

    socket.on('sync_state', (data: { roomCode: string; sessionToken: string }, callback) => {
        const cleanCode = String(data?.roomCode || '').trim().toUpperCase();
        const room = roomManager.getRoom(cleanCode);
        if (room && typeof callback === 'function') {
            callback({ ok: true, roomState: roomManager.getClientRoomState(room) });
        } else if (typeof callback === 'function') {
            callback({ ok: false, error: 'Room not found' });
        }
    });

    socket.on('leave_room', (data: { roomCode: string; sessionToken: string }, callback) => {
        const { roomCode, sessionToken } = data || {};
        const clean = String(roomCode || '').trim().toUpperCase();
        if (clean) {
            socket.leave(clean);
            socket.leave(`ludo:${clean}`);
        }
        const ok = roomManager.leaveRoom(clean, sessionToken);
        if (typeof callback === 'function') callback({ ok });
    });

    socket.on('disconnect', () => {
        roomManager.handleSocketDisconnect(socket.id);
    });
});

server.on('error', (err: any) => {
    console.error('Server listen error:', err);
});

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception in server process:', err);
});

process.on('unhandledRejection', (reason) => {
    console.error('Unhandled Rejection in server process:', reason);
});

const handleGracefulShutdown = (signal: string) => {
    console.log(`[Server] Received ${signal}, saving room snapshots...`);
    roomManager.shutdown();
    process.exit(0);
};
process.once('SIGINT', () => handleGracefulShutdown('SIGINT'));
process.once('SIGTERM', () => handleGracefulShutdown('SIGTERM'));

// Vite dev middleware or static dist file serving
async function startServer() {
    // Listen immediately so port 3000 and /api/health respond within milliseconds
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`  VITE v6 ready in dev server`);
        console.log(`  ➜  Local:   http://localhost:${PORT}/`);
        console.log(`  ➜  Network: http://0.0.0.0:${PORT}/`);
        console.log(`Ludo Dethroned Multiplayer Server running on http://0.0.0.0:${PORT}`);
    });

    if (!isProduction) {
        const vite = await createViteServer({
            server: { middlewareMode: true, host: '0.0.0.0', hmr: false },
            appType: 'spa',
        });
        app.use(vite.middlewares);
        // Fallback for SPA routing in dev mode
        app.use(async (req, res, next) => {
            if (req.method !== 'GET') return next();
            const url = req.originalUrl;
            try {
                const indexPath = path.resolve(__dirname, 'index.html');
                let template = await fs.promises.readFile(indexPath, 'utf-8');
                template = await vite.transformIndexHtml(url, template);
                res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
            } catch (e) {
                next(e);
            }
        });
    } else {
        const distPath = path.resolve(__dirname, 'dist');
        app.use(express.static(distPath));
        app.use((_req, res) => {
            res.sendFile(path.join(distPath, 'index.html'));
        });
    }
}

void startServer();
