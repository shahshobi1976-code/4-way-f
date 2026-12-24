// Coach, lesson, tour, How to Play, and AI dialogue pre-recorded audio plumbing.
// Strictly read-only static asset loader (/coach-audio/<lang>/<voice>/<unitId>.mp3 + manifest.json).
// Never writes to storage, never calls /api/*, and never uses speechSynthesis.

export type CoachVoiceSlot = 'man' | 'woman' | 'boy' | 'girl';
export type CoachVoiceSetting = 'off' | CoachVoiceSlot;

export const COACH_VOICE_SLOTS: readonly CoachVoiceSlot[] = ['man', 'woman', 'boy', 'girl'];

export const COACH_VOICE_OPTIONS: ReadonlyArray<{
    id: CoachVoiceSetting;
    label: string;
}> = [
    { id: 'off', label: 'Off' },
    { id: 'man', label: 'Man' },
    { id: 'woman', label: 'Woman' },
    { id: 'boy', label: 'Boy' },
    { id: 'girl', label: 'Girl' },
];

export const AI_PERSONA_COLOR_NAMES: Readonly<Record<0 | 1 | 2 | 3, 'Red' | 'Green' | 'Yellow' | 'Cyan'>> = {
    0: 'Red',
    1: 'Green',
    2: 'Yellow',
    3: 'Cyan',
};

/**
 * Single editable mapping from AI seat persona (0=Red, 1=Green, 2=Yellow, 3=Cyan)
 * to one of the 4 pre-recorded voice slots.
 */
export const AI_PERSONA_VOICE_MAP: Record<0 | 1 | 2 | 3, CoachVoiceSlot> = {
    0: 'man', // Red
    1: 'woman', // Green
    2: 'boy', // Yellow
    3: 'girl', // Cyan
};

export function getVoiceSlotForSeat(seatIdx: number): CoachVoiceSlot {
    const safe = ((((seatIdx % 4) + 4) % 4) as 0 | 1 | 2 | 3);
    return AI_PERSONA_VOICE_MAP[safe];
}

export interface CoachAudioManifestEntry {
    id: string;
    textHash: string;
    durationMs: number;
}

export interface CoachAudioManifestFile {
    lang?: string;
    voice?: CoachVoiceSlot;
    entries: CoachAudioManifestEntry[];
}

export interface CoachAudioStaleWarning {
    lang: string;
    voice: CoachVoiceSlot;
    id: string;
    expectedHash: string;
    manifestHash: string;
}

export interface CoachAudioGraph {
    c: AudioContext;
    out: GainNode;
}

// ---------------------------------------------------------------- In-memory voice selection (no storage writes)

let activeCoachVoice: CoachVoiceSetting = 'off';
const coachVoiceListeners = new Set<() => void>();

export function getCoachVoiceSetting(): CoachVoiceSetting {
    return activeCoachVoice;
}

export function setCoachVoiceSetting(next: CoachVoiceSetting): void {
    if (activeCoachVoice === next) return;
    activeCoachVoice = next;
    stopCoachAudio();
    coachVoiceListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
}

export function subscribeCoachVoiceSetting(cb: () => void): () => void {
    coachVoiceListeners.add(cb);
    return () => {
        coachVoiceListeners.delete(cb);
    };
}

// ---------------------------------------------------------------- Audio graph provider (avoids circular imports with sfx.ts)

let audioGraphProvider: (() => CoachAudioGraph | null) | null = null;

export function registerCoachAudioGraphProvider(fn: (() => CoachAudioGraph | null) | null): void {
    audioGraphProvider = fn;
}

function getAudioGraph(): CoachAudioGraph | null {
    return audioGraphProvider ? audioGraphProvider() : null;
}

// ---------------------------------------------------------------- Text normalization & deterministic hashing

const BIDI_CONTROL_RE = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const HTML_TAG_RE = /<[^>]*>/g;
const EMOJI_RE =
    /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{200D}]/gu;

/**
 * Normalizes UI text into clean plain text suitable for voice synthesis and hashing.
 * Strips emoji, markup, and bidi control characters, and expands common dice math symbols.
 */
export function normalizeSpokenText(raw: string): string {
    if (!raw) return '';
    let s = raw
        .replace(HTML_TAG_RE, ' ')
        .replace(BIDI_CONTROL_RE, '')
        .replace(EMOJI_RE, ' ')
        .replace(/\u200C/g, '\u200C'); // preserve Persian ZWNJ inside words

    // Remove common bullet/UI glyphs that read awkwardly
    s = s.replace(/[•·✓✔✕✖✗▶◀▸▾⏹⏺↻✨⚡👑🎲🔥🤝🛡️⚠🎉👏😭😤😡🤡❤️👍🍿🎯🚀😱🤗💪🐍🛑⏱🧙🔰⚙️🔄✅🏆⭐⏳🏁]/gu, ' ');
    // Expand simple dice equations: "4 + 2 = 6" -> "4 plus 2 equals 6"
    s = s.replace(/(\d+)\s*\+\s*(\d+)\s*=\s*(\d+)/g, '$1 plus $2 equals $3');
    s = s.replace(/(\d+)\s*\+\s*(\d+)/g, '$1 plus $2');
    s = s.replace(/\s*=\s*/g, ' equals ');
    // Clean Step counters like "Step 1 / 5" -> "Step 1 of 5"
    s = s.replace(/(\d+)\s*\/\s*(\d+)/g, '$1 of $2');
    // Normalize dashes/ellipses/brackets into spoken pauses
    s = s.replace(/[—–]+/g, ', ');
    s = s.replace(/\.{3,}|…/g, ', ');
    s = s.replace(/[«»""]/g, '');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
}

/** Deterministic FNV-1a 32-bit hex hash identical in Node export script and browser runtime. */
export function computeTextHash(text: string): string {
    const normalized = normalizeSpokenText(text);
    let h = 0x811c9dc5;
    for (let i = 0; i < normalized.length; i++) {
        h ^= normalized.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
}

/** Computes auto-play step wait duration: max(textBasedMs, audioDurationMs + 1000ms). */
export function computeCoachAutoPlayDurationMs(
    textBasedMs: number,
    audioDurationMs?: number | null,
): number {
    if (typeof audioDurationMs === 'number' && Number.isFinite(audioDurationMs) && audioDurationMs > 0) {
        return Math.max(textBasedMs, Math.ceil(audioDurationMs) + 1000);
    }
    return textBasedMs;
}

export function buildCoachAudioBasePath(lang: string, voice: CoachVoiceSlot): string {
    const cleanLang = (lang || 'en').toLowerCase().trim().split(/[-_]/)[0] || 'en';
    return `/coach-audio/${encodeURIComponent(cleanLang)}/${encodeURIComponent(voice)}`;
}

export function buildCoachAudioUrl(lang: string, voice: CoachVoiceSlot, unitId: string): string {
    return `${buildCoachAudioBasePath(lang, voice)}/${encodeURIComponent(unitId)}.mp3`;
}

export function buildCoachManifestUrl(lang: string, voice: CoachVoiceSlot): string {
    return `${buildCoachAudioBasePath(lang, voice)}/manifest.json`;
}

// ---------------------------------------------------------------- Lazy manifest & AudioBuffer cache

const manifestCache = new Map<string, Map<string, CoachAudioManifestEntry> | null>();
const manifestInflight = new Map<string, Promise<Map<string, CoachAudioManifestEntry> | null>>();
const bufferCache = new Map<string, AudioBuffer>();
const bufferInflight = new Map<string, Promise<AudioBuffer | null>>();
const staleWarnings: CoachAudioStaleWarning[] = [];
const staleWarnedKeys = new Set<string>();

function manifestKey(lang: string, voice: CoachVoiceSlot): string {
    const cleanLang = (lang || 'en').toLowerCase().trim().split(/[-_]/)[0] || 'en';
    return `${cleanLang}/${voice}`;
}

export function parseCoachManifestPayload(payload: unknown): Map<string, CoachAudioManifestEntry> {
    const out = new Map<string, CoachAudioManifestEntry>();
    if (!payload || typeof payload !== 'object') return out;
    const rawEntries = Array.isArray((payload as { entries?: unknown }).entries)
        ? ((payload as { entries: unknown[] }).entries)
        : Array.isArray(payload)
        ? payload
        : Object.entries(payload as Record<string, unknown>).map(([k, v]) => {
              if (v && typeof v === 'object') {
                  return { id: (v as { id?: string }).id ?? (v as { unitId?: string }).unitId ?? k, ...v };
              }
              return null;
          });
    for (const item of rawEntries) {
        if (!item || typeof item !== 'object') continue;
        const rec = item as { id?: unknown; unitId?: unknown; textHash?: unknown; durationMs?: unknown };
        const id = typeof rec.id === 'string' ? rec.id : typeof rec.unitId === 'string' ? rec.unitId : '';
        const textHash = typeof rec.textHash === 'string' ? rec.textHash : '';
        const durationMs = typeof rec.durationMs === 'number' && Number.isFinite(rec.durationMs) ? rec.durationMs : 0;
        if (id && textHash) {
            out.set(id, { id, textHash, durationMs });
        }
    }
    return out;
}

export async function loadCoachManifest(
    lang: string,
    voice: CoachVoiceSlot,
): Promise<Map<string, CoachAudioManifestEntry> | null> {
    const key = manifestKey(lang, voice);
    if (manifestCache.has(key)) {
        return manifestCache.get(key) ?? null;
    }
    if (typeof fetch === 'undefined') return null;
    const pending = manifestInflight.get(key);
    if (pending) return pending;

    const url = buildCoachManifestUrl(lang, voice);
    const p = fetch(url)
        .then(async (res) => {
            if (!res.ok) {
                manifestCache.set(key, null);
                return null;
            }
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (ct.includes('text/html')) {
                manifestCache.set(key, null);
                return null;
            }
            const json = await res.json();
            const parsed = parseCoachManifestPayload(json);
            manifestCache.set(key, parsed);
            return parsed;
        })
        .catch(() => {
            manifestCache.set(key, null);
            return null;
        })
        .finally(() => {
            manifestInflight.delete(key);
        });
    manifestInflight.set(key, p);
    return p;
}

export function getStaleCoachAudioWarnings(): readonly CoachAudioStaleWarning[] {
    return staleWarnings;
}

export async function resolveCoachAudioEntry(
    lang: string,
    voice: CoachVoiceSlot,
    unitId: string,
    expectedRawText?: string,
): Promise<CoachAudioManifestEntry | null> {
    const manifest = await loadCoachManifest(lang, voice);
    if (!manifest) return null;
    const entry = manifest.get(unitId);
    if (!entry) return null;
    if (typeof expectedRawText === 'string' && expectedRawText.trim()) {
        const expectedHash = computeTextHash(expectedRawText);
        if (entry.textHash !== expectedHash) {
            const cleanLang = (lang || 'en').toLowerCase().trim().split(/[-_]/)[0] || 'en';
            const warnKey = `${cleanLang}/${voice}/${unitId}:${entry.textHash}:${expectedHash}`;
            if (!staleWarnedKeys.has(warnKey)) {
                staleWarnedKeys.add(warnKey);
                staleWarnings.push({
                    lang: cleanLang,
                    voice,
                    id: unitId,
                    expectedHash,
                    manifestHash: entry.textHash,
                });
                console.warn(
                    `[coachVoice] Stale audio hash for ${cleanLang}/${voice}/${unitId}: manifest=${entry.textHash} expected=${expectedHash}`,
                );
            }
            return null;
        }
    }
    return entry;
}

export async function loadCoachAudioBuffer(
    lang: string,
    voice: CoachVoiceSlot,
    unitId: string,
    ctx: AudioContext,
): Promise<AudioBuffer | null> {
    const key = `${manifestKey(lang, voice)}/${unitId}`;
    const cached = bufferCache.get(key);
    if (cached) return cached;
    if (typeof fetch === 'undefined') return null;
    const pending = bufferInflight.get(key);
    if (pending) return pending;

    const url = buildCoachAudioUrl(lang, voice, unitId);
    const p = fetch(url)
        .then(async (res) => {
            if (!res.ok) return null;
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (ct.includes('text/html')) return null;
            const bytes = await res.arrayBuffer();
            if (!bytes || bytes.byteLength < 64) return null;
            const decoded = await ctx.decodeAudioData(bytes.slice(0));
            if (bufferCache.size > 48) {
                const oldest = bufferCache.keys().next().value;
                if (oldest) bufferCache.delete(oldest);
            }
            bufferCache.set(key, decoded);
            return decoded;
        })
        .catch(() => null)
        .finally(() => {
            bufferInflight.delete(key);
        });
    bufferInflight.set(key, p);
    return p;
}

export function clearCoachAudioCacheForTest(): void {
    manifestCache.clear();
    bufferCache.clear();
    staleWarnings.length = 0;
    staleWarnedKeys.clear();
}

// ---------------------------------------------------------------- WebAudio playback routed through sfx master -> recordDest

interface ActiveCoachPlayback {
    token: number;
    buffer: AudioBuffer;
    src: AudioBufferSourceNode | null;
    gain: GainNode | null;
    startedAtCtx: number;
    offsetSec: number;
    paused: boolean;
    durationMs: number;
    resolveEnded: () => void;
    endedPromise: Promise<void>;
    onEnded?: () => void;
}

let coachPlayToken = 0;
let activePlayback: ActiveCoachPlayback | null = null;
const playbackStateListeners = new Set<(playing: boolean) => void>();

function notifyPlaybackState(playing: boolean): void {
    playbackStateListeners.forEach((cb) => {
        try { cb(playing); } catch {}
    });
}

export function subscribeCoachAudioPlaying(cb: (playing: boolean) => void): () => void {
    playbackStateListeners.add(cb);
    return () => {
        playbackStateListeners.delete(cb);
    };
}

export function isCoachAudioPlaying(): boolean {
    return Boolean(activePlayback && !activePlayback.paused);
}

export function getActiveCoachAudioDurationMs(): number | null {
    return activePlayback ? activePlayback.durationMs : null;
}

export function waitForActiveCoachAudioEnd(timeoutMs = 20000): Promise<void> {
    const cur = activePlayback;
    if (!cur || cur.paused) return Promise.resolve();
    if (typeof window === 'undefined') return cur.endedPromise;
    return Promise.race([
        cur.endedPromise,
        new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
    ]);
}

function cleanupSourceNodes(p: ActiveCoachPlayback): void {
    if (p.src) {
        p.src.onended = null;
        try { p.src.stop(); } catch {}
        try { p.src.disconnect(); } catch {}
        p.src = null;
    }
    if (p.gain) {
        try { p.gain.disconnect(); } catch {}
        p.gain = null;
    }
}

export function stopCoachAudio(): void {
    coachPlayToken++;
    const cur = activePlayback;
    if (!cur) return;
    activePlayback = null;
    cleanupSourceNodes(cur);
    cur.resolveEnded();
    notifyPlaybackState(false);
}

function startBufferNode(p: ActiveCoachPlayback, graph: CoachAudioGraph, offsetSec: number): void {
    const safeOffset = Math.max(0, Math.min(p.buffer.duration, offsetSec));
    const src = graph.c.createBufferSource();
    src.buffer = p.buffer;
    const gain = graph.c.createGain();
    gain.gain.value = 1;
    // Routed through sfx master (`graph.out`) -> BOTH audible live AND captured by MediaRecorder (`recordDest`)
    src.connect(gain).connect(graph.out);
    p.src = src;
    p.gain = gain;
    p.offsetSec = safeOffset;
    p.startedAtCtx = graph.c.currentTime;
    p.paused = false;

    src.onended = () => {
        if (activePlayback !== p || p.paused) return;
        activePlayback = null;
        cleanupSourceNodes(p);
        p.resolveEnded();
        notifyPlaybackState(false);
        p.onEnded?.();
    };
    src.start(0, safeOffset);
    notifyPlaybackState(true);
}

export function pauseCoachAudio(): void {
    const cur = activePlayback;
    if (!cur || cur.paused) return;
    const graph = getAudioGraph();
    const elapsed = graph ? Math.max(0, graph.c.currentTime - cur.startedAtCtx) : 0;
    cur.offsetSec = Math.min(cur.buffer.duration, cur.offsetSec + elapsed);
    cur.paused = true;
    cleanupSourceNodes(cur);
    notifyPlaybackState(false);
}

export function resumeCoachAudio(): void {
    const cur = activePlayback;
    if (!cur || !cur.paused) return;
    const graph = getAudioGraph();
    if (!graph) return;
    if (graph.c.state === 'suspended' || (graph.c.state as string) === 'interrupted') {
        void graph.c.resume().catch(() => {});
    }
    startBufferNode(cur, graph, cur.offsetSec);
}

export interface PlayCoachUnitResult {
    played: boolean;
    durationMs: number;
    stale: boolean;
}

/**
 * Plays a pre-recorded unit audio clip through sfx master (audible live + captured in recordings).
 * Returns `{ played: false, durationMs: 0 }` silently if slot is off, file missing, or hash stale.
 */
export async function playCoachUnitAudio(opts: {
    lang: string;
    voice?: CoachVoiceSetting;
    unitId: string;
    expectedText?: string;
    onEnded?: () => void;
    onDurationKnown?: (durationMs: number) => void;
}): Promise<PlayCoachUnitResult> {
    const voice = opts.voice ?? activeCoachVoice;
    stopCoachAudio();
    if (voice === 'off') return { played: false, durationMs: 0, stale: false };

    const myToken = coachPlayToken;
    const manifest = await loadCoachManifest(opts.lang, voice);
    if (myToken !== coachPlayToken || !manifest) return { played: false, durationMs: 0, stale: false };

    const entry = manifest.get(opts.unitId);
    if (!entry) return { played: false, durationMs: 0, stale: false };

    if (typeof opts.expectedText === 'string' && opts.expectedText.trim()) {
        const expectedHash = computeTextHash(opts.expectedText);
        if (entry.textHash !== expectedHash) {
            await resolveCoachAudioEntry(opts.lang, voice, opts.unitId, opts.expectedText);
            return { played: false, durationMs: 0, stale: true };
        }
    }

    const graph = getAudioGraph();
    if (!graph) return { played: false, durationMs: entry.durationMs || 0, stale: false };
    if (graph.c.state === 'suspended' || (graph.c.state as string) === 'interrupted') {
        await graph.c.resume().catch(() => {});
    }
    if (myToken !== coachPlayToken) return { played: false, durationMs: 0, stale: false };

    const buffer = await loadCoachAudioBuffer(opts.lang, voice, opts.unitId, graph.c);
    if (myToken !== coachPlayToken || !buffer) return { played: false, durationMs: 0, stale: false };

    const durationMs = Math.max(entry.durationMs || 0, Math.round(buffer.duration * 1000));
    opts.onDurationKnown?.(durationMs);

    let resolveEnded!: () => void;
    const endedPromise = new Promise<void>((resolve) => {
        resolveEnded = resolve;
    });
    const playback: ActiveCoachPlayback = {
        token: myToken,
        buffer,
        src: null,
        gain: null,
        startedAtCtx: 0,
        offsetSec: 0,
        paused: false,
        durationMs,
        resolveEnded,
        endedPromise,
        onEnded: opts.onEnded,
    };
    activePlayback = playback;
    startBufferNode(playback, graph, 0);
    return { played: true, durationMs, stale: false };
}

/**
 * Plays a pre-recorded AI dialogue clip directly through `sfx.audio().out` and resolves when finished.
 * Returns `false` if no valid/non-stale static file exists so caller keeps its exact existing fallback.
 */
export async function playPreRecordedAiDialogue(opts: {
    lang: string;
    seatIdx: number;
    lineId: string;
    expectedText?: string;
    voiceOverride?: CoachVoiceSlot;
    slow?: boolean;
}): Promise<boolean> {
    const voice = opts.voiceOverride ?? getVoiceSlotForSeat(opts.seatIdx);
    const entry = await resolveCoachAudioEntry(opts.lang, voice, opts.lineId, opts.expectedText);
    if (!entry) return false;
    const graph = getAudioGraph();
    if (!graph) return false;
    if (graph.c.state === 'suspended' || (graph.c.state as string) === 'interrupted') {
        await graph.c.resume().catch(() => {});
    }
    const buffer = await loadCoachAudioBuffer(opts.lang, voice, opts.lineId, graph.c);
    if (!buffer) return false;

    return new Promise<boolean>((resolve) => {
        const src = graph.c.createBufferSource();
        src.buffer = buffer;
        src.playbackRate.value = opts.slow ? 0.92 : 1.0;
        const g = graph.c.createGain();
        g.gain.value = 1;
        src.connect(g).connect(graph.out);

        let settled = false;
        const finish = (ok: boolean) => {
            if (settled) return;
            settled = true;
            if (typeof window !== 'undefined' && guard) window.clearTimeout(guard);
            try { src.disconnect(); } catch {}
            try { g.disconnect(); } catch {}
            resolve(ok);
        };
        const maxMs = Math.min(18000, Math.max(1500, Math.ceil((buffer.duration * 1000) / src.playbackRate.value) + 1200));
        const guard = typeof window !== 'undefined' ? window.setTimeout(() => finish(true), maxMs) : 0;
        src.onended = () => finish(true);
        try {
            src.start(0);
        } catch {
            finish(false);
        }
    });
}

export const PLACEHOLDER_VOICE_TEST_IDS: readonly string[] = [
    'howto_basics.basics_base_yard',
    'howto_basics.basics_roll_six',
    'howto_basics.basics_exit_base',
];

/**
 * Dev-only Voice test: plays one of the placeholder beep MP3s through the recorder audio graph.
 */
export async function playCoachVoiceTest(unitId?: string): Promise<{ ok: boolean; unitId: string; durationMs: number; message: string }> {
    const manifest = await loadCoachManifest('en', 'man');
    const chosenId = unitId || (manifest ? Array.from(manifest.keys())[0] : '') || PLACEHOLDER_VOICE_TEST_IDS[0];
    if (!manifest || !manifest.has(chosenId)) {
        return {
            ok: false,
            unitId: chosenId,
            durationMs: 0,
            message: `Missing placeholder clip: /coach-audio/en/man/${chosenId}.mp3`,
        };
    }
    const graph = getAudioGraph();
    if (!graph) {
        return { ok: false, unitId: chosenId, durationMs: 0, message: 'AudioContext unavailable' };
    }
    if (graph.c.state === 'suspended' || (graph.c.state as string) === 'interrupted') {
        await graph.c.resume().catch(() => {});
    }
    stopCoachAudio();
    const buffer = await loadCoachAudioBuffer('en', 'man', chosenId, graph.c);
    if (!buffer) {
        return {
            ok: false,
            unitId: chosenId,
            durationMs: 0,
            message: `Could not decode /coach-audio/en/man/${chosenId}.mp3`,
        };
    }
    const durationMs = Math.round(buffer.duration * 1000);
    let resolveEnded!: () => void;
    const endedPromise = new Promise<void>((resolve) => {
        resolveEnded = resolve;
    });
    const playback: ActiveCoachPlayback = {
        token: coachPlayToken,
        buffer,
        src: null,
        gain: null,
        startedAtCtx: 0,
        offsetSec: 0,
        paused: false,
        durationMs,
        resolveEnded,
        endedPromise,
    };
    activePlayback = playback;
    startBufferNode(playback, graph, 0);
    return { ok: true, unitId: chosenId, durationMs, message: `Playing ${chosenId} (${durationMs} ms)` };
}
