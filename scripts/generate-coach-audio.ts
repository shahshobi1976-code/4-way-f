#!/usr/bin/env tsx
/**
 * Resumable local developer script to generate pre-recorded coach/lesson/tour/HowTo
 * and AI dialogue/quick-chat MP3 clips + manifest.json matching src/game/coachVoice.ts.
 *
 * NOT part of the game build or dist/. Run locally with:
 *   npx tsx scripts/generate-coach-audio.ts --provider gemini --lang ur --voice man --limit 5 --dry-run
 *   npx tsx scripts/generate-coach-audio.ts --provider edge --lang ur --voice all --limit 5
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT, type Voice as EdgeVoice } from 'msedge-tts';
import {
    COACH_VOICE_SLOTS,
    computeTextHash,
    type CoachAudioManifestEntry,
    type CoachVoiceSlot,
} from '../src/game/coachVoice';

// ---------------------------------------------------------------- Single-place voice & language configs

export const DEFAULT_GEMINI_TTS_MODEL = 'gemini-3.8-flash-lite-tts';

/** Explicit BCP-47 language code passed to Gemini TTS per game language code. */
export const GEMINI_LANG_CODES: Readonly<Record<string, string>> = {
    en: 'en-US',
    ur: 'ur-PK',
    hi: 'hi-IN',
    es: 'es-ES',
    fr: 'fr-FR',
    pt: 'pt-BR',
    ru: 'ru-RU',
    zh: 'zh-CN',
    ar: 'ar-SA',
    bn: 'bn-BD',
    de: 'de-DE',
    fa: 'fa-IR',
    id: 'id-ID',
    it: 'it-IT',
    ja: 'ja-JP',
    ko: 'ko-KR',
    ta: 'ta-IN',
    te: 'te-IN',
    tr: 'tr-TR',
    vi: 'vi-VN',
};

/** Fixed Gemini prebuilt voice + style hint per voice slot (shared across all languages). */
export const GEMINI_VOICE_CONFIG: Readonly<Record<CoachVoiceSlot, { voice: string; style: string }>> = {
    man: {
        voice: 'Charon',
        style: 'Warm, confident adult male game narrator. Clear, natural pace.',
    },
    woman: {
        voice: 'Kore',
        style: 'Friendly, clear adult female game narrator. Warm and energetic.',
    },
    boy: {
        voice: 'Puck',
        style: 'Upbeat, youthful boy voice. Playful and clear.',
    },
    girl: {
        voice: 'Zephyr',
        style: 'Bright, cheerful girl voice. Clear and friendly.',
    },
};

export interface EdgeSlotPreset {
    voice: string;
    pitch?: string;
    rate?: string;
}

/**
 * Editable Microsoft Edge Neural voice defaults per language (man/boy use male, woman/girl use female).
 * Boy and girl apply subtle pitch/rate shifts so the 4 slots stay distinct even when a language only has 2 voices.
 */
export const EDGE_VOICE_MAP: Readonly<Record<string, { male: string; female: string }>> = {
    en: { male: 'en-US-AndrewNeural', female: 'en-US-EmmaNeural' },
    ur: { male: 'ur-PK-AsadNeural', female: 'ur-PK-UzmaNeural' },
    hi: { male: 'hi-IN-MadhurNeural', female: 'hi-IN-SwaraNeural' },
    es: { male: 'es-ES-AlvaroNeural', female: 'es-ES-ElviraNeural' },
    fr: { male: 'fr-FR-HenriNeural', female: 'fr-FR-DeniseNeural' },
    pt: { male: 'pt-BR-AntonioNeural', female: 'pt-BR-FranciscaNeural' },
    ru: { male: 'ru-RU-DmitryNeural', female: 'ru-RU-SvetlanaNeural' },
    zh: { male: 'zh-CN-YunxiNeural', female: 'zh-CN-XiaoxiaoNeural' },
    ar: { male: 'ar-SA-HamedNeural', female: 'ar-SA-ZariyahNeural' },
    bn: { male: 'bn-BD-PradeepNeural', female: 'bn-BD-NabanitaNeural' },
    de: { male: 'de-DE-ConradNeural', female: 'de-DE-KatjaNeural' },
    fa: { male: 'fa-IR-FaridNeural', female: 'fa-IR-DilaraNeural' },
    id: { male: 'id-ID-ArdiNeural', female: 'id-ID-GadisNeural' },
    it: { male: 'it-IT-DiegoNeural', female: 'it-IT-ElsaNeural' },
    ja: { male: 'ja-JP-KeitaNeural', female: 'ja-JP-NanamiNeural' },
    ko: { male: 'ko-KR-InJoonNeural', female: 'ko-KR-SunHiNeural' },
    ta: { male: 'ta-IN-ValluvarNeural', female: 'ta-IN-PallaviNeural' },
    te: { male: 'te-IN-MohanNeural', female: 'te-IN-ShrutiNeural' },
    tr: { male: 'tr-TR-AhmetNeural', female: 'tr-TR-EmelNeural' },
    vi: { male: 'vi-VN-NamMinhNeural', female: 'vi-VN-HoaiMyNeural' },
};

export const EDGE_SLOT_PROSODY: Readonly<Record<CoachVoiceSlot, { pitch: string; rate: string }>> = {
    man: { pitch: '+0Hz', rate: '+0%' },
    woman: { pitch: '+0Hz', rate: '+0%' },
    boy: { pitch: '+18Hz', rate: '+5%' },
    girl: { pitch: '+16Hz', rate: '+4%' },
};

export function resolveEdgeVoicePreset(lang: string, slot: CoachVoiceSlot): EdgeSlotPreset | null {
    const pair = EDGE_VOICE_MAP[lang];
    if (!pair) return null;
    const isFemale = slot === 'woman' || slot === 'girl';
    return {
        voice: isFemale ? pair.female : pair.male,
        pitch: EDGE_SLOT_PROSODY[slot].pitch,
        rate: EDGE_SLOT_PROSODY[slot].rate,
    };
}

// ---------------------------------------------------------------- Types

export type ProviderKind = 'gemini' | 'edge';
export type GroupFilter = 'ai_dialogues' | 'rules' | 'howto' | 'tour' | 'all';

export interface ExportCoachUnit {
    id: string;
    lang: string;
    group: string;
    spokenText: string;
    charCount: number;
    textHash: string;
}

export interface ExportAiUnit {
    id: string;
    lang: string;
    persona: string;
    voice: CoachVoiceSlot | 'all';
    category: string;
    spokenText: string;
    charCount: number;
    textHash: string;
    source: string;
}

export interface CoachTextsExport {
    coachUnits: ExportCoachUnit[];
    aiDialogueUnits: ExportAiUnit[];
}

export interface GenerationTask {
    id: string;
    lang: string;
    voice: CoachVoiceSlot;
    group: string;
    spokenText: string;
    charCount: number;
    textHash: string;
}

export interface ManifestFile {
    lang: string;
    voice: CoachVoiceSlot;
    entries: CoachAudioManifestEntry[];
}

export interface CliOptions {
    provider: ProviderKind;
    model: string;
    langs: string[] | 'all';
    voices: CoachVoiceSlot[] | 'all';
    group: GroupFilter;
    limit: number | null;
    dryRun: boolean;
    rpm: number;
    rpd: number;
    maxChars: number | null;
    inputPath: string;
    outDir: string;
    failureLogPath: string;
    listEdgeVoices: boolean;
    help: boolean;
}

// ---------------------------------------------------------------- CLI parsing

const VALID_GROUPS = new Set<GroupFilter>(['ai_dialogues', 'rules', 'howto', 'tour', 'all']);
const VALID_VOICES = new Set<CoachVoiceSlot>(COACH_VOICE_SLOTS);

function readArgValue(argv: string[], idx: number, flag: string): { value: string; nextIdx: number } {
    const cur = argv[idx];
    const eqIdx = cur.indexOf('=');
    if (eqIdx >= 0) {
        return { value: cur.slice(eqIdx + 1), nextIdx: idx };
    }
    const next = argv[idx + 1];
    if (next === undefined) {
        throw new Error(`Missing value for ${flag}`);
    }
    return { value: next, nextIdx: idx + 1 };
}

function parsePositiveInt(raw: string, flag: string): number {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0 || Math.floor(n) !== n) {
        throw new Error(`Invalid positive integer for ${flag}: ${raw}`);
    }
    return n;
}

export function parseCliArgs(argv: string[]): CliOptions {
    const opts: CliOptions = {
        provider: 'gemini',
        model: DEFAULT_GEMINI_TTS_MODEL,
        langs: 'all',
        voices: 'all',
        group: 'all',
        limit: null,
        dryRun: false,
        rpm: 3,
        rpd: 10,
        maxChars: null,
        inputPath: path.resolve('exports/coach-texts.json'),
        outDir: path.resolve('public/coach-audio'),
        failureLogPath: path.resolve('logs/coach-audio-failures.jsonl'),
        listEdgeVoices: false,
        help: false,
    };

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        const flag = arg.split('=')[0];
        if (flag === '--help' || flag === '-h') {
            opts.help = true;
        } else if (flag === '--dry-run') {
            opts.dryRun = true;
        } else if (flag === '--list-edge-voices') {
            opts.listEdgeVoices = true;
        } else if (flag === '--provider') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            if (r.value !== 'gemini' && r.value !== 'edge') {
                throw new Error(`Invalid --provider "${r.value}". Use "gemini" or "edge".`);
            }
            opts.provider = r.value;
        } else if (flag === '--model') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            if (!r.value.trim()) throw new Error('Model name cannot be empty');
            opts.model = r.value.trim();
        } else if (flag === '--lang') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            const raw = r.value.trim().toLowerCase();
            opts.langs = raw === 'all' ? 'all' : raw.split(',').map((s) => s.trim()).filter(Boolean);
        } else if (flag === '--voice') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            const raw = r.value.trim().toLowerCase();
            if (raw === 'all') {
                opts.voices = 'all';
            } else {
                const parsed = raw.split(',').map((s) => s.trim()).filter(Boolean) as CoachVoiceSlot[];
                for (const v of parsed) {
                    if (!VALID_VOICES.has(v)) {
                        throw new Error(`Invalid --voice slot "${v}". Use man, woman, boy, girl, or all.`);
                    }
                }
                opts.voices = parsed;
            }
        } else if (flag === '--group') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            const g = r.value.trim().toLowerCase() as GroupFilter;
            if (!VALID_GROUPS.has(g)) {
                throw new Error(`Invalid --group "${r.value}". Use ai_dialogues, rules, howto, tour, or all.`);
            }
            opts.group = g;
        } else if (flag === '--limit') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            opts.limit = parsePositiveInt(r.value, flag);
        } else if (flag === '--rpm') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            opts.rpm = parsePositiveInt(r.value, flag);
        } else if (flag === '--rpd') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            opts.rpd = parsePositiveInt(r.value, flag);
        } else if (flag === '--max-chars') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            opts.maxChars = parsePositiveInt(r.value, flag);
        } else if (flag === '--input') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            opts.inputPath = path.resolve(r.value);
        } else if (flag === '--out') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            opts.outDir = path.resolve(r.value);
        } else if (flag === '--log') {
            const r = readArgValue(argv, i, flag);
            i = r.nextIdx;
            opts.failureLogPath = path.resolve(r.value);
        } else {
            throw new Error(`Unknown option: ${arg}`);
        }
    }

    // Sensible default rpm/rpd for Edge when user didn't pass custom limits
    if (opts.provider === 'edge' && !argv.some((a) => a.startsWith('--rpm'))) {
        opts.rpm = 30;
    }
    if (opts.provider === 'edge' && !argv.some((a) => a.startsWith('--rpd'))) {
        opts.rpd = 50000;
    }

    return opts;
}

// ---------------------------------------------------------------- Unit selection

export function classifyCoachGroup(groupName: string): Exclude<GroupFilter, 'all'> {
    if (groupName === 'settings_tour') return 'tour';
    if (groupName === 'how_to_play') return 'howto';
    return 'rules';
}

export function selectTasks(exportData: CoachTextsExport, opts: Pick<CliOptions, 'langs' | 'voices' | 'group' | 'limit'>): GenerationTask[] {
    const langSet = opts.langs === 'all' ? null : new Set(opts.langs);
    const voiceList: CoachVoiceSlot[] = opts.voices === 'all' ? [...COACH_VOICE_SLOTS] : opts.voices;
    const voiceSet = new Set<CoachVoiceSlot>(voiceList);

    const tasks: GenerationTask[] = [];
    const seen = new Set<string>();

    const pushTask = (task: GenerationTask) => {
        const key = `${task.lang}::${task.voice}::${task.id}`;
        if (seen.has(key)) return;
        seen.add(key);
        tasks.push(task);
    };

    if (opts.group !== 'ai_dialogues') {
        for (const u of exportData.coachUnits || []) {
            if (langSet && !langSet.has(u.lang)) continue;
            const kind = classifyCoachGroup(u.group);
            if (opts.group !== 'all' && kind !== opts.group) continue;
            const spoken = (u.spokenText || '').trim();
            if (!spoken) continue;
            for (const voice of voiceList) {
                pushTask({
                    id: u.id,
                    lang: u.lang,
                    voice,
                    group: kind,
                    spokenText: spoken,
                    charCount: u.charCount || spoken.length,
                    textHash: u.textHash || computeTextHash(spoken),
                });
            }
        }
    }

    if (opts.group === 'all' || opts.group === 'ai_dialogues') {
        for (const u of exportData.aiDialogueUnits || []) {
            if (langSet && !langSet.has(u.lang)) continue;
            const spoken = (u.spokenText || '').trim();
            if (!spoken) continue;
            const targetVoices: CoachVoiceSlot[] = u.voice === 'all' ? voiceList : [u.voice];
            for (const voice of targetVoices) {
                if (!voiceSet.has(voice)) continue;
                pushTask({
                    id: u.id,
                    lang: u.lang,
                    voice,
                    group: 'ai_dialogues',
                    spokenText: spoken,
                    charCount: u.charCount || spoken.length,
                    textHash: u.textHash || computeTextHash(spoken),
                });
            }
        }
    }

    if (opts.limit !== null) {
        return tasks.slice(0, opts.limit);
    }
    return tasks;
}

// ---------------------------------------------------------------- Manifest read/write & skip/resume

export function getClipFilePath(outDir: string, lang: string, voice: CoachVoiceSlot, id: string): string {
    return path.join(outDir, lang, voice, `${id}.mp3`);
}

export function getManifestFilePath(outDir: string, lang: string, voice: CoachVoiceSlot): string {
    return path.join(outDir, lang, voice, 'manifest.json');
}

export function loadManifestFile(manifestPath: string, lang: string, voice: CoachVoiceSlot): ManifestFile {
    if (!fs.existsSync(manifestPath)) {
        return { lang, voice, entries: [] };
    }
    try {
        const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Partial<ManifestFile>;
        const entries = Array.isArray(raw.entries)
            ? raw.entries.filter(
                  (e): e is CoachAudioManifestEntry =>
                      Boolean(e) && typeof e.id === 'string' && typeof e.textHash === 'string' && typeof e.durationMs === 'number',
              )
            : [];
        return { lang: raw.lang || lang, voice: raw.voice || voice, entries };
    } catch {
        return { lang, voice, entries: [] };
    }
}

export function upsertManifestEntry(manifest: ManifestFile, entry: CoachAudioManifestEntry): ManifestFile {
    const idx = manifest.entries.findIndex((e) => e.id === entry.id);
    const nextEntries = [...manifest.entries];
    if (idx >= 0) {
        nextEntries[idx] = entry;
    } else {
        nextEntries.push(entry);
    }
    nextEntries.sort((a, b) => a.id.localeCompare(b.id));
    return { ...manifest, entries: nextEntries };
}

export function saveManifestAtomic(manifestPath: string, manifest: ManifestFile): void {
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    const tmpPath = `${manifestPath}.tmp.${process.pid}`;
    fs.writeFileSync(tmpPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    fs.renameSync(tmpPath, manifestPath);
}

/**
 * Returns true if the unit's MP3 file already exists on disk AND its manifest textHash matches.
 */
export function shouldSkipUnit(
    outDir: string,
    task: Pick<GenerationTask, 'lang' | 'voice' | 'id' | 'textHash'>,
    manifestMap: Map<string, CoachAudioManifestEntry>,
): boolean {
    const entry = manifestMap.get(task.id);
    if (!entry || entry.textHash !== task.textHash) return false;
    const mp3Path = getClipFilePath(outDir, task.lang, task.voice, task.id);
    if (!fs.existsSync(mp3Path)) return false;
    try {
        return fs.statSync(mp3Path).size > 64;
    } catch {
        return false;
    }
}

// ---------------------------------------------------------------- Budget, rate-limit, quota & error helpers

export interface BudgetCheckResult {
    allowed: boolean;
    reason?: 'max_chars' | 'rpd';
}

export function checkBudget(params: {
    nextCharCount: number;
    charsSpent: number;
    maxChars: number | null;
    requestsMade: number;
    rpd: number;
}): BudgetCheckResult {
    if (params.requestsMade >= params.rpd) {
        return { allowed: false, reason: 'rpd' };
    }
    if (params.maxChars !== null && params.charsSpent + params.nextCharCount > params.maxChars) {
        return { allowed: false, reason: 'max_chars' };
    }
    return { allowed: true };
}

export function isDailyQuotaError(status: number, message: string): boolean {
    if (status !== 429 && status !== 403) return false;
    const m = message.toLowerCase();
    return (
        m.includes('perday') ||
        m.includes('per day') ||
        m.includes('daily') ||
        m.includes('requestsperday') ||
        m.includes('quota exceeded for metric') && m.includes('day')
    );
}

export function isRateLimitError(status: number, message: string): boolean {
    if (status === 429) return true;
    const m = message.toLowerCase();
    return m.includes('resource_exhausted') || m.includes('rate limit') || m.includes('too many requests');
}

export function computeBackoffMs(attempt: number, rpm: number): number {
    const minIntervalMs = Math.ceil(60_000 / Math.max(1, rpm));
    return Math.min(120_000, Math.max(minIntervalMs, 2000 * Math.pow(2, attempt)));
}

export function scrubSecret(text: string, secret?: string): string {
    if (!secret || secret.length < 6) return text;
    return text.split(secret).join('[REDACTED_KEY]');
}

export function formatDryRunSummary(params: {
    provider: ProviderKind;
    model: string;
    totalSelected: number;
    alreadyDone: number;
    pending: number;
    pendingChars: number;
    rpm: number;
    rpd: number;
    maxChars: number | null;
}): string {
    const estMinutes = params.pending > 0 ? params.pending / Math.max(1, params.rpm) : 0;
    const estDays = params.pending > 0 ? Math.ceil(params.pending / Math.max(1, params.rpd)) : 0;
    const lines = [
        '=== Coach Audio Dry Run (no API calls made) ===',
        `Provider: ${params.provider}${params.provider === 'gemini' ? ` (model=${params.model})` : ''}`,
        `Selected units: ${params.totalSelected.toLocaleString()}`,
        `Already done (matching file + textHash): ${params.alreadyDone.toLocaleString()}`,
        `Pending to generate: ${params.pending.toLocaleString()} units / ${params.pendingChars.toLocaleString()} chars`,
        `Requests needed: ${params.pending.toLocaleString()}`,
        `Rate limits: ${params.rpm} RPM | ${params.rpd} RPD${params.maxChars !== null ? ` | max-chars=${params.maxChars.toLocaleString()}` : ''}`,
        `Estimated active runtime at ${params.rpm} RPM: ${estMinutes.toFixed(1)} min`,
        `Estimated days at ${params.rpd} RPD: ${estDays} day(s)`,
    ];
    return lines.join('\n');
}

// ---------------------------------------------------------------- Edge voice coverage check

export interface EdgeLanguageVoiceReport {
    lang: string;
    totalVoices: number;
    maleVoices: string[];
    femaleVoices: string[];
    fewerThanFour: boolean;
}

export function analyzeEdgeVoiceCoverage(voices: EdgeVoice[], langs: readonly string[]): EdgeLanguageVoiceReport[] {
    return langs.map((lang) => {
        const prefix = `${lang.toLowerCase()}-`;
        const matching = voices.filter((v) => (v.Locale || '').toLowerCase().startsWith(prefix));
        const maleVoices = matching.filter((v) => /male/i.test(v.Gender || '') && !/female/i.test(v.Gender || '')).map((v) => v.ShortName);
        const femaleVoices = matching.filter((v) => /female/i.test(v.Gender || '')).map((v) => v.ShortName);
        const totalVoices = new Set(matching.map((v) => v.ShortName)).size;
        return {
            lang,
            totalVoices,
            maleVoices,
            femaleVoices,
            fewerThanFour: totalVoices < 4,
        };
    });
}

// ---------------------------------------------------------------- ffmpeg check, transcode & duration probe

export function ensureFfmpegInstalled(): void {
    const res = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    if (res.error || res.status !== 0) {
        console.error(
            [
                'ERROR: ffmpeg is not installed or not on your PATH.',
                'Install ffmpeg first:',
                '  Windows: winget install Gyan.FFmpeg  (then restart your terminal)',
                '  macOS:   brew install ffmpeg',
                '  Linux:   sudo apt install ffmpeg',
            ].join('\n'),
        );
        process.exit(1);
    }
}

export function probeAudioDurationMs(mp3Path: string): number {
    const fp = spawnSync(
        'ffprobe',
        ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', mp3Path],
        { encoding: 'utf8' },
    );
    if (!fp.error && fp.status === 0) {
        const sec = Number((fp.stdout || '').trim());
        if (Number.isFinite(sec) && sec > 0) return Math.round(sec * 1000);
    }
    // Fallback: parse Duration: HH:MM:SS.xx from ffmpeg -i stderr
    const ff = spawnSync('ffmpeg', ['-i', mp3Path], { encoding: 'utf8' });
    const match = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(ff.stderr || '');
    if (match) {
        const sec = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
        if (Number.isFinite(sec) && sec > 0) return Math.round(sec * 1000);
    }
    return 0;
}

/**
 * Converts input audio bytes (WAV, raw PCM, or MP3) into mono 24 kbps MP3,
 * trimming leading/trailing silence (keeping ~120 ms) and normalizing loudness.
 */
export function transcodeToMp3WithFfmpeg(inputPath: string, outputMp3Path: string, inputMime?: string): number {
    fs.mkdirSync(path.dirname(outputMp3Path), { recursive: true });
    const tmpOut = `${outputMp3Path}.tmp.${process.pid}.mp3`;
    const inputArgs = inputMime?.includes('l16')
        ? ['-f', 's16le', '-ar', '24000', '-ac', '1', '-i', inputPath]
        : ['-i', inputPath];

    const filter = [
        'silenceremove=start_periods=1:start_duration=0.04:start_threshold=-42dB:start_silence=0.12',
        'areverse',
        'silenceremove=start_periods=1:start_duration=0.04:start_threshold=-42dB:start_silence=0.12',
        'areverse',
        'loudnorm=I=-16:TP=-1.5:LRA=11',
    ].join(',');

    const args = [
        '-y',
        '-loglevel', 'error',
        ...inputArgs,
        '-af', filter,
        '-ac', '1',
        '-ar', '24000',
        '-codec:a', 'libmp3lame',
        '-b:a', '24k',
        tmpOut,
    ];
    const res = spawnSync('ffmpeg', args, { encoding: 'utf8' });
    if (res.error || res.status !== 0) {
        if (fs.existsSync(tmpOut)) {
            try { fs.unlinkSync(tmpOut); } catch {}
        }
        throw new Error(`ffmpeg transcode failed: ${(res.stderr || res.error?.message || 'unknown error').trim()}`);
    }
    fs.renameSync(tmpOut, outputMp3Path);
    return probeAudioDurationMs(outputMp3Path);
}

// ---------------------------------------------------------------- Providers

class QuotaStopError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'QuotaStopError';
    }
}

async function synthesizeWithGemini(params: {
    apiKey: string;
    model: string;
    task: GenerationTask;
    rpm: number;
}): Promise<{ bytes: Buffer; mimeType: string; ext: string }> {
    const langCode = GEMINI_LANG_CODES[params.task.lang] || params.task.lang;
    const voiceCfg = GEMINI_VOICE_CONFIG[params.task.voice];
    const url = 'https://generativelanguage.googleapis.com/v1beta/interactions';

    const body = {
        model: params.model,
        input: [
            {
                type: 'text',
                text: params.task.spokenText,
                annotations: [
                    {
                        type: 'speech_metadata',
                        style: voiceCfg.style,
                    },
                ],
            },
        ],
        response_format: { type: 'audio' },
        generation_config: {
            speech_config: [
                {
                    language: langCode,
                    voice: voiceCfg.voice,
                },
            ],
        },
        store: false,
    };

    const maxRetries = 3;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const res = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': params.apiKey,
            },
            body: JSON.stringify(body),
        });

        if (!res.ok) {
            const rawErr = await res.text().catch(() => '');
            const cleanErr = scrubSecret(rawErr.slice(0, 400), params.apiKey);
            if (isDailyQuotaError(res.status, cleanErr)) {
                throw new QuotaStopError(`Daily quota reached (HTTP ${res.status}): ${cleanErr}`);
            }
            if (isRateLimitError(res.status, cleanErr) && attempt < maxRetries) {
                const waitMs = computeBackoffMs(attempt, params.rpm);
                console.warn(`  Rate limit (HTTP ${res.status}), waiting ${(waitMs / 1000).toFixed(1)}s before retry ${attempt + 1}/${maxRetries}...`);
                await sleep(waitMs);
                continue;
            }
            throw new Error(`Gemini TTS HTTP ${res.status}: ${cleanErr}`);
        }

        const json = (await res.json()) as {
            output_audio?: { data?: string; mime_type?: string };
        };
        const audioData = json.output_audio?.data;
        if (!audioData) {
            throw new Error('Gemini TTS response contained no output_audio.data');
        }
        const mimeType = (json.output_audio?.mime_type || 'audio/wav').toLowerCase();
        const ext = mimeType.includes('l16') ? '.pcm' : mimeType.includes('mp3') ? '.mp3' : '.wav';
        return { bytes: Buffer.from(audioData, 'base64'), mimeType, ext };
    }
    throw new Error('Gemini TTS exhausted retries');
}

async function synthesizeWithEdge(task: GenerationTask): Promise<{ bytes: Buffer; mimeType: string; ext: string }> {
    const preset = resolveEdgeVoicePreset(task.lang, task.voice);
    if (!preset) {
        throw new Error(`No Edge voice configured for language "${task.lang}"`);
    }
    const tts = new MsEdgeTTS({ connectionTimeoutMs: 15000, synthesisTimeoutMs: 45000 });
    try {
        await tts.setMetadata(preset.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
        const { audioStream } = tts.toStream(task.spokenText, {
            pitch: preset.pitch,
            rate: preset.rate,
        });
        const chunks: Buffer[] = [];
        await new Promise<void>((resolve, reject) => {
            audioStream.on('data', (chunk: Buffer) => chunks.push(chunk));
            audioStream.on('end', () => resolve());
            audioStream.on('error', (err: Error) => reject(err));
        });
        const bytes = Buffer.concat(chunks);
        if (bytes.byteLength < 64) {
            throw new Error('Edge TTS returned empty audio');
        }
        return { bytes, mimeType: 'audio/mpeg', ext: '.mp3' };
    } finally {
        try { tts.close(); } catch {}
    }
}

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function appendFailureLog(logPath: string, entry: {
    provider: ProviderKind;
    lang: string;
    voice: CoachVoiceSlot;
    id: string;
    error: string;
}): void {
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    const line = JSON.stringify({ timestamp: new Date().toISOString(), ...entry }) + '\n';
    fs.appendFileSync(logPath, line, 'utf8');
}

function printUsage(): void {
    console.log(`
Resumable Coach & AI Dialogue Audio Generator
Usage: npx tsx scripts/generate-coach-audio.ts [options]

Options:
  --provider gemini|edge      TTS provider (default: gemini)
  --model <name>              Gemini TTS model (default: ${DEFAULT_GEMINI_TTS_MODEL})
  --lang ur,en|all            Languages to process (default: all)
  --voice man,woman|all       Voice slots: man, woman, boy, girl, or all (default: all)
  --group <name>              ai_dialogues | rules | howto | tour | all (default: all)
  --limit <N>                 Max pending units to process in this run
  --dry-run                   Preview counts, already-done, requests, and ETA (no API calls)
  --rpm <N>                   Requests per minute limit (default: 3 gemini, 30 edge)
  --rpd <N>                   Daily request cap (default: 10 gemini, 50000 edge)
  --max-chars <N>             Hard character budget cap for this run
  --input <path>              Export JSON path (default: exports/coach-texts.json)
  --out <dir>                 Output dir (default: public/coach-audio)
  --log <path>                Failure JSONL log (default: logs/coach-audio-failures.jsonl)
  --list-edge-voices          List Edge Neural voices and report languages with <4 voices
  --help                      Show this help
`.trim());
}

// ---------------------------------------------------------------- Main runner

export async function main(argv = process.argv.slice(2)): Promise<void> {
    const opts = parseCliArgs(argv);
    if (opts.help) {
        printUsage();
        return;
    }

    if (opts.listEdgeVoices) {
        const tts = new MsEdgeTTS({ connectionTimeoutMs: 15000 });
        try {
            const voices = await tts.getVoices();
            const targetLangs = opts.langs === 'all' ? Object.keys(EDGE_VOICE_MAP) : opts.langs;
            const report = analyzeEdgeVoiceCoverage(voices, targetLangs);
            console.log(`=== Edge Neural Voice Coverage (${voices.length} total voices) ===`);
            const underFour: string[] = [];
            for (const row of report) {
                console.log(
                    `  ${row.lang}: total=${row.totalVoices} (male=${row.maleVoices.length}, female=${row.femaleVoices.length})${row.fewerThanFour ? ' [<4 distinct voices]' : ''}`,
                );
                if (row.fewerThanFour) underFour.push(row.lang);
            }
            console.log(`\nLanguages with fewer than 4 distinct voices (${underFour.length}): ${underFour.join(', ') || 'none'}`);
        } finally {
            try { tts.close(); } catch {}
        }
        return;
    }

    if (!fs.existsSync(opts.inputPath)) {
        console.error(`ERROR: Input file not found: ${opts.inputPath}\nRun "npm run export:coach-texts" first.`);
        process.exit(1);
    }

    const exportData = JSON.parse(fs.readFileSync(opts.inputPath, 'utf8')) as CoachTextsExport;
    const selected = selectTasks(exportData, { ...opts, limit: null });

    // Load manifests once per (lang, voice)
    const manifestCache = new Map<string, { path: string; file: ManifestFile; map: Map<string, CoachAudioManifestEntry> }>();
    const getManifest = (lang: string, voice: CoachVoiceSlot) => {
        const key = `${lang}/${voice}`;
        let cached = manifestCache.get(key);
        if (!cached) {
            const mp = getManifestFilePath(opts.outDir, lang, voice);
            const file = loadManifestFile(mp, lang, voice);
            const map = new Map(file.entries.map((e) => [e.id, e]));
            cached = { path: mp, file, map };
            manifestCache.set(key, cached);
        }
        return cached;
    };

    let alreadyDone = 0;
    const pendingAll: GenerationTask[] = [];
    for (const task of selected) {
        const m = getManifest(task.lang, task.voice);
        if (shouldSkipUnit(opts.outDir, task, m.map)) {
            alreadyDone++;
        } else {
            pendingAll.push(task);
        }
    }
    const pending = opts.limit !== null ? pendingAll.slice(0, opts.limit) : pendingAll;
    const pendingChars = pending.reduce((sum, t) => sum + t.charCount, 0);

    if (opts.dryRun) {
        console.log(
            formatDryRunSummary({
                provider: opts.provider,
                model: opts.model,
                totalSelected: selected.length,
                alreadyDone,
                pending: pending.length,
                pendingChars,
                rpm: opts.rpm,
                rpd: opts.rpd,
                maxChars: opts.maxChars,
            }),
        );
        return;
    }

    // Real generation checks
    ensureFfmpegInstalled();

    const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
    if (opts.provider === 'gemini' && !apiKey) {
        console.error(
            'ERROR: GEMINI_API_KEY environment variable is not set.\n' +
                'Set it in your terminal session only (do NOT put it in code or files):\n' +
                '  Windows PowerShell: $env:GEMINI_API_KEY="YOUR_KEY"\n' +
                '  macOS/Linux:        export GEMINI_API_KEY="YOUR_KEY"',
        );
        process.exit(1);
    }

    if (pending.length === 0) {
        console.log(`Nothing to generate — all ${alreadyDone} matching units are already up to date.`);
        return;
    }

    const minSpacingMs = Math.ceil(60_000 / Math.max(1, opts.rpm));
    let requestsMade = 0;
    let charsSpent = 0;
    let succeeded = 0;
    let failed = 0;
    let lastReqAtMs = 0;
    let quotaHit = false;

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coach-audio-'));
    try {
        for (let i = 0; i < pending.length; i++) {
            const task = pending[i];
            const budget = checkBudget({
                nextCharCount: task.charCount,
                charsSpent,
                maxChars: opts.maxChars,
                requestsMade,
                rpd: opts.rpd,
            });
            if (!budget.allowed) {
                if (budget.reason === 'rpd') {
                    console.log(`\nDaily request cap reached (${opts.rpd} RPD). Progress saved (${succeeded} generated).`);
                    console.log('resume tomorrow with the same command');
                    quotaHit = true;
                } else {
                    console.log(
                        `\nCharacter budget cap reached (--max-chars ${opts.maxChars}, spent ${charsSpent}). Progress saved (${succeeded} generated).`,
                    );
                }
                break;
            }

            // Respect --rpm spacing
            const elapsed = Date.now() - lastReqAtMs;
            if (lastReqAtMs > 0 && elapsed < minSpacingMs) {
                await sleep(minSpacingMs - elapsed);
            }
            lastReqAtMs = Date.now();
            requestsMade++;

            const tag = `[${i + 1}/${pending.length}] ${task.lang}/${task.voice}/${task.id} (${task.charCount} chars)`;
            try {
                const rawAudio =
                    opts.provider === 'gemini'
                        ? await synthesizeWithGemini({ apiKey, model: opts.model, task, rpm: opts.rpm })
                        : await synthesizeWithEdge(task);

                const tmpInput = path.join(tmpDir, `${process.pid}-${i}${rawAudio.ext}`);
                fs.writeFileSync(tmpInput, rawAudio.bytes);
                const outMp3 = getClipFilePath(opts.outDir, task.lang, task.voice, task.id);
                const durationMs = transcodeToMp3WithFfmpeg(tmpInput, outMp3, rawAudio.mimeType);
                try { fs.unlinkSync(tmpInput); } catch {}

                // Save manifest immediately after every clip so interruption never loses work
                const m = getManifest(task.lang, task.voice);
                const entry: CoachAudioManifestEntry = {
                    id: task.id,
                    textHash: task.textHash,
                    durationMs,
                };
                m.file = upsertManifestEntry(m.file, entry);
                m.map.set(entry.id, entry);
                saveManifestAtomic(m.path, m.file);

                charsSpent += task.charCount;
                succeeded++;
                console.log(`  OK ${tag} -> ${durationMs} ms`);
            } catch (err) {
                const rawMsg = err instanceof Error ? err.message : String(err);
                const safeMsg = scrubSecret(rawMsg, apiKey);
                if (err instanceof QuotaStopError) {
                    console.log(`\n${safeMsg}`);
                    console.log('resume tomorrow with the same command');
                    appendFailureLog(opts.failureLogPath, {
                        provider: opts.provider,
                        lang: task.lang,
                        voice: task.voice,
                        id: task.id,
                        error: safeMsg,
                    });
                    quotaHit = true;
                    break;
                }
                failed++;
                console.error(`  FAIL ${tag}: ${safeMsg}`);
                appendFailureLog(opts.failureLogPath, {
                    provider: opts.provider,
                    lang: task.lang,
                    voice: task.voice,
                    id: task.id,
                    error: safeMsg,
                });
            }
        }
    } finally {
        try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
    }

    console.log(
        `\nDone. Generated=${succeeded}, Skipped(already done)=${alreadyDone}, Failed=${failed}, Chars=${charsSpent.toLocaleString()}, Requests=${requestsMade}${quotaHit ? ' (stopped at daily quota)' : ''}.`,
    );
    if (failed > 0) {
        console.log(`Failures logged to: ${opts.failureLogPath}`);
    }
}

// Run CLI only when invoked directly (not when imported by unit tests)
const invokedPath = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : '';
if (import.meta.url === invokedPath) {
    main().catch((err) => {
        console.error(scrubSecret(err instanceof Error ? err.message : String(err), process.env.GEMINI_API_KEY));
        process.exit(1);
    });
}
