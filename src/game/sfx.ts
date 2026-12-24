import { store } from '../state/store';
import { bus } from './bus';
import { removeHahahaOnly } from './banter';
import { binaryPayloadToAudioUrl, binaryPayloadToUint8Array, revokeAudioUrl } from './audioCapture';
import { isDemo, isDemoTtsAllowed } from './demoMode';
import {
    playPreRecordedAiDialogue,
    registerCoachAudioGraphProvider,
    type CoachVoiceSlot,
} from './coachVoice';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let voiceCompressor: DynamicsCompressorNode | null = null;
let voiceGain: GainNode | null = null;
let recordDest: MediaStreamAudioDestinationNode | null = null;
let recordKeepaliveCleanup: (() => void) | null = null;
const attachedMediaEls = new WeakSet<HTMLMediaElement>();

export function audio(): { c: AudioContext; out: GainNode } | null {
    try {
        if (!ctx) {
            const C = window.AudioContext || (window as any).webkitAudioContext;
            if (!C) return null;
            ctx = new C();
            master = ctx.createGain();
            master.gain.value = 0.9;
            master.connect(ctx.destination);
        }
        const st = ctx.state as string;
        if (st === 'suspended' || st === 'interrupted') {
            void ctx.resume().catch(() => {});
        }
        return { c: ctx, out: master! };
    } catch {
        return null;
    }
}

registerCoachAudioGraphProvider(audio);

/**
 * Returns a MediaStream carrying SFX, WebAudio/media music, and /api/tts audio from `master`,
 * leaving speaker playback untouched and excluding human voice notes/whispers.
 */
export function getRecordingAudioStream(): MediaStream | null {
    const a = audio();
    if (!a) return null;
    try {
        if (typeof a.c.createMediaStreamDestination !== 'function') return null;
        if (!recordDest) {
            recordDest = a.c.createMediaStreamDestination();
            a.out.connect(recordDest);
        }
        return recordDest.stream;
    } catch {
        return null;
    }
}

/**
 * Ensures the shared AudioContext is resumed before MediaRecorder starts.
 */
export async function ensureAudioContextRunning(timeoutMs = 200): Promise<void> {
    const a = audio();
    if (!a) return;
    if (a.c.state === 'running') return;
    try {
        await Promise.race([
            a.c.resume().catch(() => {}),
            new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
        ]);
    } catch {
        // ignore
    }
}

/**
 * Connects a silent (gain 0) source directly to `recordDest` (never to speakers/`master`)
 * and keeps `AudioContext` resumed while recording so `MediaStreamAudioDestinationNode`
 * outputs continuous audio frames with no timestamp gaps during silent intervals.
 * Returns a cleanup callback that stops and disconnects the keepalive nodes.
 */
export function startRecordingAudioKeepalive(): (() => void) | null {
    stopRecordingAudioKeepalive();
    const stream = getRecordingAudioStream();
    if (!stream || !ctx || !recordDest) return null;

    const c = ctx;
    const dest = recordDest;

    const onStateChange = () => {
        const st = c.state as string;
        if (st === 'suspended' || st === 'interrupted') {
            void c.resume().catch(() => {});
        }
    };
    if (typeof c.addEventListener === 'function') {
        c.addEventListener('statechange', onStateChange);
    }
    onStateChange();

    let osc: OscillatorNode | null = null;
    let silentGain: GainNode | null = null;
    let constSrc: AudioScheduledSourceNode | null = null;

    try {
        if (typeof c.createOscillator === 'function' && typeof c.createGain === 'function') {
            osc = c.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = 1;
            silentGain = c.createGain();
            silentGain.gain.value = 0;
            osc.connect(silentGain);
            silentGain.connect(dest);
            osc.start();
        } else if (typeof (c as any).createConstantSource === 'function') {
            const cs = (c as any).createConstantSource();
            cs.offset.value = 0;
            cs.connect(dest);
            cs.start();
            constSrc = cs;
        }
    } catch {
        // Keep the statechange resume guard active even if keepalive node creation throws
    }

    const resumeTimer = window.setInterval(onStateChange, 400);

    let cleaned = false;
    const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        window.clearInterval(resumeTimer);
        if (recordKeepaliveCleanup === cleanup) {
            recordKeepaliveCleanup = null;
        }
        if (typeof c.removeEventListener === 'function') {
            c.removeEventListener('statechange', onStateChange);
        }
        if (osc) {
            try { osc.stop(); } catch {}
            try { osc.disconnect(); } catch {}
            osc = null;
        }
        if (silentGain) {
            try { silentGain.disconnect(); } catch {}
            silentGain = null;
        }
        if (constSrc) {
            try { constSrc.stop(); } catch {}
            try { constSrc.disconnect(); } catch {}
            constSrc = null;
        }
    };

    recordKeepaliveCleanup = cleanup;
    return cleanup;
}

export function stopRecordingAudioKeepalive(): void {
    if (recordKeepaliveCleanup) {
        recordKeepaliveCleanup();
        recordKeepaliveCleanup = null;
    }
}

/**
 * Safely routes a same-origin/blob HTMLMediaElement through `master` once so players hear it
 * normally via `ctx.destination` and recordings capture it via `recordDest`.
 */
export function connectMediaElementToMaster(el: HTMLMediaElement | null | undefined): boolean {
    if (!el) return false;
    if (attachedMediaEls.has(el)) return true;
    const a = audio();
    if (!a || typeof a.c.createMediaElementSource !== 'function') return false;
    try {
        const src = a.c.createMediaElementSource(el);
        src.connect(a.out);
        attachedMediaEls.add(el);
        return true;
    } catch {
        return false;
    }
}

const soundOn = () => store.get().settings.sound;

function noiseBuffer(c: AudioContext, seconds: number): AudioBuffer {
    const b = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * seconds)), c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
}

function clack(c: AudioContext, out: AudioNode, t: number, vol: number, freq: number) {
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 0.05);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = 3;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    src.connect(bp).connect(g).connect(out);
    src.start(t);
    // low wooden "tok"
    const o = c.createOscillator();
    const og = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * 0.22, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.12, t + 0.05);
    og.gain.setValueAtTime(vol * 0.7, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(og).connect(out);
    o.start(t);
    o.stop(t + 0.08);
}

const sfxBuffers = new Map<string, AudioBuffer>();
const sfxLoading = new Map<string, Promise<AudioBuffer | null>>();

const BUNDLED_SFX_URLS: Record<string, string> = {
    click: '/audio/click.mp3',
    dice: '/audio/dice-roll.mp3',
    heartbeat: '/audio/heartbeat.mp3',
    notification: '/audio/notification.mp3',
    pawnMove: '/audio/pawn-move.mp3',
    whoosh: '/audio/whoosh.mp3',
};

async function loadSfxBuffer(key: string): Promise<AudioBuffer | null> {
    if (sfxBuffers.has(key)) return sfxBuffers.get(key)!;
    const inflight = sfxLoading.get(key);
    if (inflight) return inflight;
    const url = BUNDLED_SFX_URLS[key];
    if (!url || typeof fetch === 'undefined') return null;

    const p = (async () => {
        try {
            const a = audio();
            if (!a) return null;
            const res = await fetch(url);
            if (!res.ok) return null;
            const ct = res.headers.get('content-type') || '';
            if (ct.includes('text/html')) return null;
            const decoded = await a.c.decodeAudioData(await res.arrayBuffer());
            sfxBuffers.set(key, decoded);
            return decoded;
        } catch {
            return null;
        } finally {
            sfxLoading.delete(key);
        }
    })();

    sfxLoading.set(key, p);
    return p;
}

function playBufferedSfx(
    key: string,
    volume = 0.75,
    maxSec?: number,
    onStopRegister?: (src: AudioBufferSourceNode, gain: GainNode) => void,
    offsetSec = 0,
): boolean {
    const a = audio();
    if (!a) return false;
    const buf = sfxBuffers.get(key);
    if (!buf) {
        void loadSfxBuffer(key);
        return false;
    }
    try {
        const t0 = a.c.currentTime;
        const src = a.c.createBufferSource();
        src.buffer = buf;
        const safeOffset = Math.max(0, Math.min(buf.duration - 0.05, offsetSec));
        const available = Math.max(0.05, buf.duration - safeOffset);
        const dur = maxSec ? Math.min(available, maxSec) : available;
        const g = a.c.createGain();
        g.gain.setValueAtTime(volume, t0);
        if ((maxSec && available > maxSec && dur > 0.15) || dur > 0.25) {
            g.gain.setValueAtTime(volume, t0 + Math.max(0.02, dur - 0.18));
            g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
        }
        src.connect(g).connect(a.out);
        if (onStopRegister) onStopRegister(src, g);
        src.start(t0, safeOffset, maxSec || safeOffset > 0 ? dur : undefined);
        return true;
    } catch {
        return false;
    }
}

/** Wooden dice rattling over a wooden board for `ms` milliseconds, ending with a settling knock. */
export function diceRoll(ms: number) {
    if (!soundOn()) return;
    if (playBufferedSfx('dice', 0.85, Math.max(0.45, ms / 1000), undefined, 0.05)) return;
    const a = audio();
    if (!a) return;
    const t0 = a.c.currentTime;
    const dur = ms / 1000;
    let t = 0;
    let gap = 0.035;
    while (t < dur * 0.9) {
        clack(a.c, a.out, t0 + t, 0.55 * (1 - t / dur) + 0.12, 1100 + Math.random() * 900);
        t += gap * (0.8 + Math.random() * 0.5);
        gap *= 1.07;
    }
    clack(a.c, a.out, t0 + dur * 0.97, 0.7, 900);
    clack(a.c, a.out, t0 + dur * 0.97 + 0.07, 0.4, 1300);
}

/** Tactile wooden-board impact when the dice physically touch/bounce on the board. */
export function diceHit(strength = 1.0) {
    if (!soundOn()) return;
    const a = audio();
    if (!a) return;
    const t0 = a.c.currentTime;
    const s = Math.max(0.15, Math.min(1.2, strength));
    clack(a.c, a.out, t0, 0.72 * s, 980 + Math.random() * 240);
    clack(a.c, a.out, t0 + 0.024, 0.52 * s, 1280 + Math.random() * 280);
}

const activeHeartbeatNodes: { o: AudioScheduledSourceNode; g: GainNode }[] = [];
let heartbeatPlaying = false;

export function stopHeartbeat() {
    heartbeatPlaying = false;
    while (activeHeartbeatNodes.length > 0) {
        const node = activeHeartbeatNodes.pop()!;
        try {
            node.o.stop();
        } catch {
            /* already stopped */
        }
        try {
            node.o.disconnect();
            node.g.disconnect();
        } catch {
            /* ignore */
        }
    }
}

export function heartbeat() {
    if (!soundOn()) return;
    const a = audio();
    if (!a) return;
    stopHeartbeat();
    heartbeatPlaying = true;
    if (
        playBufferedSfx('heartbeat', 0.72, 2.6, (src, g) => {
            const entry = { o: src, g };
            activeHeartbeatNodes.push(entry);
            src.onended = () => {
                const idx = activeHeartbeatNodes.indexOf(entry);
                if (idx !== -1) activeHeartbeatNodes.splice(idx, 1);
                if (activeHeartbeatNodes.length === 0) heartbeatPlaying = false;
            };
        })
    ) {
        return;
    }
    const t0 = a.c.currentTime;
    for (let beat = 0; beat < 3; beat++) {
        for (const [off, f, v] of [[0, 62, 0.9], [0.2, 52, 0.65]] as const) {
            const t = t0 + beat * 0.85 + off;
            const o = a.c.createOscillator();
            const g = a.c.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(f * 1.6, t);
            o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(v, t + 0.015);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
            o.connect(g).connect(a.out);
            o.start(t);
            o.stop(t + 0.25);
            const entry = { o, g };
            activeHeartbeatNodes.push(entry);
            o.onended = () => {
                const idx = activeHeartbeatNodes.indexOf(entry);
                if (idx !== -1) activeHeartbeatNodes.splice(idx, 1);
                if (activeHeartbeatNodes.length === 0) heartbeatPlaying = false;
            };
        }
    }
}

export function isHeartbeatPlaying(): boolean {
    return heartbeatPlaying;
}

let carBuf: AudioBuffer | null = null;
let carTried = false;
async function loadCarFile() {
    if (carTried) return;
    carTried = true;
    try {
        const a = audio();
        if (!a) return;
        // Optional: drop your own clip at public/audio/car.mp3 and it is used instead of the synth engine.
        const res = await fetch('./audio/car.mp3');
        if (!res.ok) return;
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('text/html')) return;
        carBuf = await a.c.decodeAudioData(await res.arrayBuffer());
    } catch {
        /* no custom clip: synth engine stays */
    }
}
export function preloadSounds() {
    void loadCarFile();
    for (const k of Object.keys(BUNDLED_SFX_URLS)) {
        void loadSfxBuffer(k);
    }
}

const CAR_VOL = 0.5; // half volume, as requested

/** Move sound for a token; uses bundled pawn-move MP3 when loaded, else car clip / synth. */
export function carMove(ms: number) {
    if (!soundOn()) return;
    const dur = Math.min(2.6, Math.max(0.25, ms / 1000));
    if (playBufferedSfx('pawnMove', 0.65, dur)) return;
    const a = audio();
    if (!a) return;
    const t0 = a.c.currentTime;
    if (carBuf) {
        const s = a.c.createBufferSource();
        s.buffer = carBuf;
        s.playbackRate.value = 0.8;
        const g = a.c.createGain();
        g.gain.setValueAtTime(CAR_VOL, t0);
        g.gain.setValueAtTime(CAR_VOL, t0 + Math.max(0, dur - 0.3));
        g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
        s.connect(g).connect(a.out);
        s.start(t0, 0, dur);
        return;
    }
    const o = a.c.createOscillator();
    const o2 = a.c.createOscillator();
    const lp = a.c.createBiquadFilter();
    const g = a.c.createGain();
    o.type = 'sawtooth';
    o2.type = 'square';
    o.frequency.setValueAtTime(60, t0);
    o.frequency.exponentialRampToValueAtTime(190, t0 + dur * 0.7);
    o.frequency.exponentialRampToValueAtTime(120, t0 + dur);
    o2.frequency.setValueAtTime(30, t0);
    o2.frequency.exponentialRampToValueAtTime(95, t0 + dur * 0.7);
    o2.frequency.exponentialRampToValueAtTime(60, t0 + dur);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(380, t0);
    lp.frequency.exponentialRampToValueAtTime(1500, t0 + dur * 0.7);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.18 * CAR_VOL * 2, t0 + 0.12);
    g.gain.setValueAtTime(0.18 * CAR_VOL * 2, t0 + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(lp);
    o2.connect(lp);
    lp.connect(g).connect(a.out);
    o.start(t0);
    o2.start(t0);
    o.stop(t0 + dur + 0.05);
    o2.stop(t0 + dur + 0.05);
}

/**
 * Rising turbo engine rev-up (~450ms) + tire burnout hiss + launch whoosh
 * for Classic token 9+ step sprints.
 */
export function playBurnoutLaunch(revMs = 450) {
    if (!soundOn()) return;
    const a = audio();
    if (!a) return;
    try {
        const { c, out } = a;
        const t0 = c.currentTime;
        const revDur = Math.max(0.25, Math.min(0.65, revMs / 1000));

        // 1. Rising twin-oscillator turbo engine rev-up
        const eng1 = c.createOscillator();
        const eng2 = c.createOscillator();
        const engLp = c.createBiquadFilter();
        const engGain = c.createGain();
        eng1.type = 'sawtooth';
        eng2.type = 'triangle';
        eng1.frequency.setValueAtTime(68, t0);
        eng1.frequency.exponentialRampToValueAtTime(245, t0 + revDur);
        eng1.frequency.exponentialRampToValueAtTime(310, t0 + revDur + 0.22);
        eng1.frequency.exponentialRampToValueAtTime(165, t0 + revDur + 0.55);

        eng2.frequency.setValueAtTime(136, t0);
        eng2.frequency.exponentialRampToValueAtTime(490, t0 + revDur);
        eng2.frequency.exponentialRampToValueAtTime(620, t0 + revDur + 0.22);
        eng2.frequency.exponentialRampToValueAtTime(320, t0 + revDur + 0.55);

        engLp.type = 'lowpass';
        engLp.frequency.setValueAtTime(360, t0);
        engLp.frequency.exponentialRampToValueAtTime(2400, t0 + revDur);
        engLp.frequency.exponentialRampToValueAtTime(1100, t0 + revDur + 0.55);

        engGain.gain.setValueAtTime(0.0001, t0);
        engGain.gain.linearRampToValueAtTime(0.24, t0 + 0.06);
        engGain.gain.setValueAtTime(0.26, t0 + revDur);
        engGain.gain.exponentialRampToValueAtTime(0.001, t0 + revDur + 0.58);

        eng1.connect(engLp);
        eng2.connect(engLp);
        engLp.connect(engGain).connect(out);
        eng1.start(t0);
        eng2.start(t0);
        eng1.stop(t0 + revDur + 0.6);
        eng2.stop(t0 + revDur + 0.6);

        // Subtle high-pitched turbo spool whistle during rev-up
        const turbo = c.createOscillator();
        const turboGain = c.createGain();
        turbo.type = 'sine';
        turbo.frequency.setValueAtTime(1350, t0 + 0.04);
        turbo.frequency.exponentialRampToValueAtTime(3350, t0 + revDur);
        turboGain.gain.setValueAtTime(0.0001, t0 + 0.04);
        turboGain.gain.linearRampToValueAtTime(0.055, t0 + revDur * 0.7);
        turboGain.gain.exponentialRampToValueAtTime(0.001, t0 + revDur + 0.14);
        turbo.connect(turboGain).connect(out);
        turbo.start(t0 + 0.04);
        turbo.stop(t0 + revDur + 0.16);

        // 2. Tire burnout hiss (bandpass noise over the rev-up phase)
        const hissSrc = c.createBufferSource();
        hissSrc.buffer = noiseBuffer(c, revDur + 0.12);
        const hissBp = c.createBiquadFilter();
        hissBp.type = 'bandpass';
        hissBp.frequency.setValueAtTime(1600, t0);
        hissBp.frequency.exponentialRampToValueAtTime(2750, t0 + revDur);
        hissBp.Q.value = 1.9;
        const hissGain = c.createGain();
        hissGain.gain.setValueAtTime(0.0001, t0 + 0.03);
        hissGain.gain.linearRampToValueAtTime(0.21, t0 + 0.11);
        hissGain.gain.setValueAtTime(0.19, t0 + revDur * 0.88);
        hissGain.gain.exponentialRampToValueAtTime(0.001, t0 + revDur + 0.08);
        hissSrc.connect(hissBp).connect(hissGain).connect(out);
        hissSrc.start(t0);
        hissSrc.stop(t0 + revDur + 0.1);

        // 3. Launch whoosh + punchy take-off thump right as rev-up releases
        const launchT = t0 + revDur - 0.02;
        const whooshSrc = c.createBufferSource();
        whooshSrc.buffer = noiseBuffer(c, 0.45);
        const whooshBp = c.createBiquadFilter();
        whooshBp.type = 'bandpass';
        whooshBp.frequency.setValueAtTime(2600, launchT);
        whooshBp.frequency.exponentialRampToValueAtTime(480, launchT + 0.38);
        whooshBp.Q.value = 1.3;
        const whooshGain = c.createGain();
        whooshGain.gain.setValueAtTime(0.0001, launchT);
        whooshGain.gain.linearRampToValueAtTime(0.32, launchT + 0.04);
        whooshGain.gain.exponentialRampToValueAtTime(0.001, launchT + 0.42);
        whooshSrc.connect(whooshBp).connect(whooshGain).connect(out);
        whooshSrc.start(launchT);
        whooshSrc.stop(launchT + 0.44);

        const thump = c.createOscillator();
        const thumpGain = c.createGain();
        thump.type = 'triangle';
        thump.frequency.setValueAtTime(148, launchT);
        thump.frequency.exponentialRampToValueAtTime(46, launchT + 0.22);
        thumpGain.gain.setValueAtTime(0.32, launchT);
        thumpGain.gain.exponentialRampToValueAtTime(0.001, launchT + 0.24);
        thump.connect(thumpGain).connect(out);
        thump.start(launchT);
        thump.stop(launchT + 0.26);
    } catch {
        // Ignore audio errors when Web Audio is restricted
    }
}

export function fanfare() {
    if (!soundOn()) return;
    const a = audio();
    if (!a) return;
    const t0 = a.c.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => {
        const t = t0 + i * 0.11;
        const o = a.c.createOscillator();
        const g = a.c.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + (i > 3 ? 0.5 : 0.2));
        o.connect(g).connect(a.out);
        o.start(t);
        o.stop(t + 0.6);
    });
}

function getSfxVolume(): number {
    const st = store.get().settings as unknown as { sound?: boolean; sfxVolume?: number };
    if (st?.sound === false) return 0;
    const v = typeof st?.sfxVolume === 'number' ? st.sfxVolume : 1;
    return Math.max(0, Math.min(1, v));
}

let lastVictoryCelebrationAt = 0;
let lastFireworkBurstAt = 0;

/**
 * Synchronized match victory audio (debounced ~2500ms, respects sfxVolume):
 * - Opening confetti cannon pop at t = 0
 * - Triumphant ascending fanfare with sustained harmony chord
 * - High-register sparkle bells
 */
export function playVictoryCelebration(force = false): void {
    const vol = getSfxVolume();
    if (vol <= 0.005) return;
    const nowMs = Date.now();
    if (!force && nowMs - lastVictoryCelebrationAt < 2500) return;
    lastVictoryCelebrationAt = nowMs;

    const a = audio();
    if (!a) return;
    try {
        const { c, out } = a;
        const t0 = c.currentTime;

        // 1. Opening confetti cannon pop at t=0
        const cannonOsc = c.createOscillator();
        const cannonGain = c.createGain();
        cannonOsc.type = 'sine';
        cannonOsc.frequency.setValueAtTime(165, t0);
        cannonOsc.frequency.exponentialRampToValueAtTime(44, t0 + 0.14);
        cannonGain.gain.setValueAtTime(0.45 * vol, t0);
        cannonGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
        cannonOsc.connect(cannonGain).connect(out);
        cannonOsc.start(t0);
        cannonOsc.stop(t0 + 0.18);

        const popNoise = c.createBufferSource();
        popNoise.buffer = noiseBuffer(c, 0.14);
        const popBp = c.createBiquadFilter();
        popBp.type = 'bandpass';
        popBp.frequency.setValueAtTime(2100, t0);
        popBp.frequency.exponentialRampToValueAtTime(650, t0 + 0.12);
        popBp.Q.value = 1.3;
        const popNg = c.createGain();
        popNg.gain.setValueAtTime(0.32 * vol, t0);
        popNg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
        popNoise.connect(popBp).connect(popNg).connect(out);
        popNoise.start(t0);

        // 2. Triumphant ascending fanfare melody (C5 -> E5 -> G5 -> C6 -> G5 -> C6 -> E6)
        const melody: { f: number; off: number; dur: number; amp: number }[] = [
            { f: 523.25, off: 0.04, dur: 0.14, amp: 0.24 },
            { f: 659.25, off: 0.15, dur: 0.14, amp: 0.25 },
            { f: 783.99, off: 0.26, dur: 0.15, amp: 0.27 },
            { f: 1046.5, off: 0.38, dur: 0.24, amp: 0.3 },
            { f: 783.99, off: 0.56, dur: 0.14, amp: 0.23 },
            { f: 1046.5, off: 0.69, dur: 0.28, amp: 0.31 },
            { f: 1318.51, off: 0.9, dur: 0.72, amp: 0.32 },
        ];
        for (const n of melody) {
            const nt = t0 + n.off;
            const osc = c.createOscillator();
            const lp = c.createBiquadFilter();
            const g = c.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(n.f, nt);
            lp.type = 'lowpass';
            lp.frequency.value = 3800;
            g.gain.setValueAtTime(0.0001, nt);
            g.gain.linearRampToValueAtTime(n.amp * vol, nt + 0.018);
            g.gain.exponentialRampToValueAtTime(0.001, nt + n.dur);
            osc.connect(lp).connect(g).connect(out);
            osc.start(nt);
            osc.stop(nt + n.dur + 0.03);
        }

        // Sustained C-major harmony chord underneath climax
        const chordStart = t0 + 0.88;
        const chordFreqs = [261.63, 392.0, 523.25, 659.25];
        for (const cf of chordFreqs) {
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(cf, chordStart);
            g.gain.setValueAtTime(0.0001, chordStart);
            g.gain.linearRampToValueAtTime(0.11 * vol, chordStart + 0.06);
            g.gain.exponentialRampToValueAtTime(0.0008, chordStart + 1.35);
            osc.connect(g).connect(out);
            osc.start(chordStart);
            osc.stop(chordStart + 1.4);
        }

        // 3. High-register sparkle bells
        const bells = [
            { f: 1567.98, off: 0.52 },
            { f: 2093.0, off: 0.68 },
            { f: 2637.02, off: 0.86 },
            { f: 3135.96, off: 1.04 },
            { f: 2093.0, off: 1.24 },
        ];
        for (const b of bells) {
            const bt = t0 + b.off;
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(b.f, bt);
            g.gain.setValueAtTime(0.0001, bt);
            g.gain.linearRampToValueAtTime(0.13 * vol, bt + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0008, bt + 0.48);
            osc.connect(g).connect(out);
            osc.start(bt);
            osc.stop(bt + 0.5);
        }
    } catch {
        // Ignore restricted Web Audio contexts
    }
}

/**
 * Aerial firework shell audio (debounced ~110ms, respects sfxVolume):
 * - Deep aerial shell thump
 * - Filtered burst crackle
 * - High sparkle fizz
 */
export function playFireworkBurst(scale = 1): void {
    const vol = getSfxVolume();
    if (vol <= 0.005) return;
    const nowMs = Date.now();
    if (nowMs - lastFireworkBurstAt < 110) return;
    lastFireworkBurstAt = nowMs;

    const a = audio();
    if (!a) return;
    try {
        const { c, out } = a;
        const t0 = c.currentTime;
        const s = Math.max(0.5, Math.min(1.4, scale)) * vol;

        // 1. Deep aerial shell thump
        const thump = c.createOscillator();
        const thumpGain = c.createGain();
        thump.type = 'sine';
        thump.frequency.setValueAtTime(132, t0);
        thump.frequency.exponentialRampToValueAtTime(36, t0 + 0.18);
        thumpGain.gain.setValueAtTime(0.28 * s, t0);
        thumpGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
        thump.connect(thumpGain).connect(out);
        thump.start(t0);
        thump.stop(t0 + 0.22);

        // 2. Filtered burst crackle
        const burstSrc = c.createBufferSource();
        burstSrc.buffer = noiseBuffer(c, 0.24);
        const burstBp = c.createBiquadFilter();
        burstBp.type = 'bandpass';
        burstBp.frequency.setValueAtTime(2400, t0);
        burstBp.frequency.exponentialRampToValueAtTime(620, t0 + 0.22);
        burstBp.Q.value = 1.4;
        const burstGain = c.createGain();
        burstGain.gain.setValueAtTime(0.22 * s, t0);
        burstGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.23);
        burstSrc.connect(burstBp).connect(burstGain).connect(out);
        burstSrc.start(t0);

        // Staggered micro-crackle pops
        for (let k = 0; k < 3; k++) {
            const pt = t0 + 0.045 + k * 0.045;
            const popSrc = c.createBufferSource();
            popSrc.buffer = noiseBuffer(c, 0.035);
            const popBp = c.createBiquadFilter();
            popBp.type = 'bandpass';
            popBp.frequency.value = 2600 + k * 700;
            popBp.Q.value = 2.5;
            const popG = c.createGain();
            popG.gain.setValueAtTime(0.11 * s, pt);
            popG.gain.exponentialRampToValueAtTime(0.001, pt + 0.03);
            popSrc.connect(popBp).connect(popG).connect(out);
            popSrc.start(pt);
        }

        // 3. High sparkle fizz
        const fizzSrc = c.createBufferSource();
        fizzSrc.buffer = noiseBuffer(c, 0.28);
        const fizzHp = c.createBiquadFilter();
        fizzHp.type = 'highpass';
        fizzHp.frequency.value = 4200;
        const fizzGain = c.createGain();
        fizzGain.gain.setValueAtTime(0.0001, t0 + 0.02);
        fizzGain.gain.linearRampToValueAtTime(0.09 * s, t0 + 0.06);
        fizzGain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.28);
        fizzSrc.connect(fizzHp).connect(fizzGain).connect(out);
        fizzSrc.start(t0 + 0.02);
    } catch {
        // Ignore restricted Web Audio contexts
    }
}

export function buzzer() {
    if (!soundOn()) return;
    const a = audio();
    if (!a) return;
    const t0 = a.c.currentTime;
    [0, 0.32].forEach((off, i) => {
        const o = a.c.createOscillator();
        const g = a.c.createGain();
        o.type = 'square';
        o.frequency.setValueAtTime(i ? 82 : 110, t0 + off);
        g.gain.setValueAtTime(0.22, t0 + off);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + off + 0.3);
        o.connect(g).connect(a.out);
        o.start(t0 + off);
        o.stop(t0 + off + 0.32);
    });
}

export function tap() {
    if (!soundOn()) return;
    if (playBufferedSfx('click', 0.6)) return;
    const a = audio();
    if (!a) return;
    clack(a.c, a.out, a.c.currentTime, 0.25, 1800);
}

export function notifySfx() {
    if (!soundOn()) return;
    if (playBufferedSfx('notification', 0.65)) return;
    tap();
}

export function whoosh() {
    if (!soundOn()) return;
    if (playBufferedSfx('whoosh', 0.55, 1.15, undefined, 0.48)) return;
    tap();
}

/** Crisp capture impact + knock-back whoosh when sending an opponent token back to base. */
export function capture() {
    if (!soundOn()) return;
    stopHeartbeat();
    const a = audio();
    if (a) {
        const { c, out } = a;
        const now = c.currentTime;

        const osc1 = c.createOscillator();
        const gain1 = c.createGain();
        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(240, now);
        osc1.frequency.exponentialRampToValueAtTime(52, now + 0.28);
        gain1.gain.setValueAtTime(0.45, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc1.connect(gain1).connect(out);
        osc1.start(now);
        osc1.stop(now + 0.32);

        const osc2 = c.createOscillator();
        const gain2 = c.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(660, now + 0.04);
        osc2.frequency.exponentialRampToValueAtTime(160, now + 0.24);
        gain2.gain.setValueAtTime(0.001, now);
        gain2.gain.linearRampToValueAtTime(0.32, now + 0.05);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc2.connect(gain2).connect(out);
        osc2.start(now + 0.03);
        osc2.stop(now + 0.28);
    }
    if (!playBufferedSfx('whoosh', 0.85, 1.15, undefined, 0.48)) {
        void loadSfxBuffer('whoosh').then((buf) => {
            if (buf && soundOn()) {
                playBufferedSfx('whoosh', 0.85, 1.15, undefined, 0.48);
            }
        });
    }
}

/** Subtle clock tick for urgent turn timer warnings (last 5 seconds). */
export function tick() {
    if (!soundOn()) return;
    const a = audio();
    if (!a) return;
    const { c, out } = a;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(880, t);
    o.frequency.exponentialRampToValueAtTime(440, t + 0.04);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.05);
}

function talkBleep(ms: number) {
    const a = audio();
    if (!a) return;
    const t0 = a.c.currentTime;
    const n = Math.max(2, Math.floor(ms / 110));
    for (let i = 0; i < n; i++) {
        const o = a.c.createOscillator();
        const g = a.c.createGain();
        o.type = 'triangle';
        o.frequency.value = 280 + Math.random() * 260;
        const t = t0 + i * 0.11;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        o.connect(g).connect(a.out);
        o.start(t);
        o.stop(t + 0.12);
    }
}

// ---------------------------------------------------------------- speech

const LANG_CODE: Record<string, string> = {
    en: 'en-US', zh: 'zh-CN', hi: 'hi-IN', es: 'es-ES', fr: 'fr-FR',
    ar: 'ar-SA', bn: 'bn-IN', pt: 'pt-BR', ru: 'ru-RU', ur: 'ur-PK',
    id: 'id-ID', de: 'de-DE', ja: 'ja-JP', tr: 'tr-TR', vi: 'vi-VN',
    ko: 'ko-KR', it: 'it-IT', fa: 'fa-IR', ta: 'ta-IN', te: 'te-IN',
};

// Male & female voice pitch/rate styling per seat
const EN_MALE_VOICE: { pitch: number; rate: number }[] = [
    { pitch: 0.88, rate: 0.95 },
    { pitch: 0.94, rate: 0.99 },
    { pitch: 0.82, rate: 0.92 },
    { pitch: 0.91, rate: 0.97 },
];
const EN_FEMALE_VOICE: { pitch: number; rate: number }[] = [
    { pitch: 1.26, rate: 1.0 },
    { pitch: 1.32, rate: 1.04 },
    { pitch: 1.22, rate: 0.98 },
    { pitch: 1.28, rate: 1.02 },
];
// other languages stay closer to natural pitch so pronunciation stays clear while keeping gender distinction
const OTHER_MALE_VOICE: { pitch: number; rate: number }[] = [
    { pitch: 0.92, rate: 0.85 },
    { pitch: 0.96, rate: 0.88 },
    { pitch: 0.88, rate: 0.83 },
    { pitch: 0.94, rate: 0.86 },
];
const OTHER_FEMALE_VOICE: { pitch: number; rate: number }[] = [
    { pitch: 1.14, rate: 0.88 },
    { pitch: 1.18, rate: 0.91 },
    { pitch: 1.12, rate: 0.87 },
    { pitch: 1.16, rate: 0.90 },
];

const FEMALE_VOICE_RE = /female|woman|girl|samantha|victoria|karen|moira|tessa|fiona|veena|lekha|heera|kalpana|zira|hazel|susan|aria|jenny|natasha|sonia|neerja|swara|meera|kyoko|mei|ting|yuna|sora|claire|amelie|alice|paulina|monica|helene|lucia|fatima|salma|laila|zahra|ava|emma|libby|xiaoxiao|xiaoyi|dalia|elvira|ximena|elena|denise|vivienne|eloise|zariyah|rana|nabanita|tanishaa|francisca|thalita|raquel|svetlana|uzma|gul|gadis|tanja|ingrid|leni|nanami|emel|hoaimy|sunhi|elsa|isabella|dilara|pallavi|venba|shruti/i;
const MALE_VOICE_RE = /male|man|boy|daniel|alex|fred|jorge|thomas|oliver|george|ryan|arthur|david|mark|rishi|prabhat|madhur|otoya|hattori|luca|paolo|diego|carlos|maged|tarik|naayf|andrew|brian|guy|yunxi|yunjian|yunxia|alvaro|tomas|gonzalo|henri|remy|jean|shakir|hamed|bassel|pradeep|bashkar|antonio|duarte|dmitry|asad|salman|ardi|christoph|jonas|jan|keita|ahmet|namminh|injoon|hyunsu|giuseppe|farid|valluvar|anbu|mohan/i;

function resolveSpeakerGender(playerIdx: number, explicit?: 'male' | 'female'): 'male' | 'female' {
    if (explicit === 'male' || explicit === 'female') return explicit;
    const st = store.get();
    const pl = st.players[playerIdx];
    if (pl?.gender === 'male' || pl?.gender === 'female') return pl.gender;
    if (pl?.avatar === '👸') return 'female';
    if (pl?.avatar === '🤴') return 'male';
    return st.gender || 'male';
}

function voices(): SpeechSynthesisVoice[] {
    try {
        return window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
    } catch {
        return [];
    }
}

function findVoices(lang: string): SpeechSynthesisVoice[] {
    const code = (LANG_CODE[lang] || 'en-US').toLowerCase();
    const base = code.slice(0, 2);
    const vs = voices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(base));
    // prefer natural / network voices, then the exact region
    return vs.sort((a, b) => {
        const sa = (/natural|google|online|neural/i.test(a.name) ? 2 : 0) + (a.lang.toLowerCase() === code ? 1 : 0);
        const sb = (/natural|google|online|neural/i.test(b.name) ? 2 : 0) + (b.lang.toLowerCase() === code ? 1 : 0);
        return sb - sa;
    });
}

function pickVoiceForGender(
    vs: SpeechSynthesisVoice[],
    gender: 'male' | 'female',
    player: number,
    _lang: string,
): SpeechSynthesisVoice | undefined {
    if (!vs.length) return undefined;
    const matched = vs.filter((v) =>
        gender === 'female'
            ? FEMALE_VOICE_RE.test(v.name)
            : MALE_VOICE_RE.test(v.name) && !FEMALE_VOICE_RE.test(v.name),
    );
    const pool = matched.length > 0 ? matched : vs;
    return pool[Math.abs(player) % pool.length];
}

export function hasVoice(lang: string): boolean {
    return findVoices(lang).length > 0;
}

export interface SpeakOpts {
    text: string;
    /** Alternative text read when the device has no voice for `lang` (Urdu falls back to Hindi script). */
    altText?: string;
    altLang?: string;
    lang: string;
    player: number;
    gender?: 'male' | 'female';
    slow?: boolean;
    cancelCurrent?: boolean;
    /** Optional stable line ID for pre-recorded /coach-audio/<lang>/<voice>/<clipId>.mp3 lookup. */
    clipId?: string;
    /** Optional explicit voice slot override (defaults to AI_PERSONA_VOICE_MAP[player]). */
    voiceOverride?: CoachVoiceSlot;
}

function clean(text: string, lang: string): string {
    let t = text.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
    if (lang !== 'en') t = t.replace(/[…—–]+/g, ', ').replace(/\.\.\./g, ', ');
    return t;
}

const TTS_LANG: Record<string, string> = {
    en: 'en', zh: 'zh-CN', hi: 'hi', es: 'es', fr: 'fr', ar: 'ar', bn: 'bn', pt: 'pt', ru: 'ru', ur: 'ur',
    id: 'id', de: 'de', ja: 'ja', tr: 'tr', vi: 'vi', ko: 'ko', it: 'it', fa: 'fa', ta: 'ta', te: 'te',
};

let activeNeuralAbort: AbortController | null = null;
let activeNeuralAudio: HTMLAudioElement | null = null;
let activeNeuralBufferSrc: AudioBufferSourceNode | null = null;
let activeNeuralResolve: (() => void) | null = null;

function stopActiveNeuralTts() {
    if (activeNeuralAbort) {
        try { activeNeuralAbort.abort(); } catch {}
        activeNeuralAbort = null;
    }
    if (activeNeuralBufferSrc) {
        try { activeNeuralBufferSrc.stop(); } catch {}
        try { activeNeuralBufferSrc.disconnect(); } catch {}
        activeNeuralBufferSrc = null;
    }
    if (activeNeuralAudio) {
        try {
            activeNeuralAudio.pause();
            activeNeuralAudio.currentTime = 0;
        } catch {}
        activeNeuralAudio = null;
    }
    if (activeNeuralResolve) {
        const done = activeNeuralResolve;
        activeNeuralResolve = null;
        try { done(); } catch {}
    }
}

async function playNeuralApiTts(
    text: string,
    lang: string,
    gender: 'male' | 'female',
    player: number,
    slow?: boolean,
): Promise<boolean> {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') {
        return false;
    }
    stopActiveNeuralTts();

    const seat = ((player % 4) + 4) % 4;
    const baseLang = (lang || 'en').toLowerCase().trim().split(/[-_]/)[0] || 'en';
    const url = `/api/tts?text=${encodeURIComponent(text)}&lang=${encodeURIComponent(baseLang)}&gender=${encodeURIComponent(gender)}&seat=${seat}`;

    const abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    activeNeuralAbort = abortCtrl;
    const fetchTimer = window.setTimeout(() => {
        try { abortCtrl?.abort(); } catch {}
    }, 9000);

    let audioBytes: ArrayBuffer;
    let contentType = 'audio/mpeg';
    try {
        const resp = await fetch(url, abortCtrl ? { signal: abortCtrl.signal } : undefined);
        window.clearTimeout(fetchTimer);
        if (!resp.ok) return false;
        const ct = (resp.headers.get('content-type') || '').toLowerCase();
        if (!ct.includes('audio/')) return false;
        contentType = ct;
        audioBytes = await resp.arrayBuffer();
        if (!audioBytes || audioBytes.byteLength < 64) return false;
    } catch {
        window.clearTimeout(fetchTimer);
        return false;
    } finally {
        if (activeNeuralAbort === abortCtrl) activeNeuralAbort = null;
    }

    // Primary WebAudio path: routes through `master` -> speakers AND recording MediaStreamAudioDestinationNode
    const a = audio();
    if (a) {
        try {
            if (a.c.state === 'suspended' || (a.c.state as string) === 'interrupted') {
                await a.c.resume().catch(() => {});
            }
            const decoded = await a.c.decodeAudioData(audioBytes.slice(0));
            return await new Promise<boolean>((resolve) => {
                const src = a.c.createBufferSource();
                src.buffer = decoded;
                src.playbackRate.value = slow ? 0.92 : 1.0;
                const g = a.c.createGain();
                g.gain.value = 1;
                src.connect(g).connect(a.out);
                activeNeuralBufferSrc = src;

                let settled = false;
                const finish = (ok: boolean) => {
                    if (settled) return;
                    settled = true;
                    window.clearTimeout(guard);
                    if (activeNeuralBufferSrc === src) activeNeuralBufferSrc = null;
                    if (activeNeuralResolve) activeNeuralResolve = null;
                    try { src.disconnect(); } catch {}
                    try { g.disconnect(); } catch {}
                    resolve(ok);
                };
                activeNeuralResolve = () => finish(false);
                const maxMs = Math.min(18000, Math.max(4000, Math.ceil((decoded.duration * 1000) / src.playbackRate.value) + 1500));
                const guard = window.setTimeout(() => finish(true), maxMs);
                src.onended = () => finish(true);
                src.start(0);
            });
        } catch {
            // Fall through to HTMLAudioElement path if decodeAudioData fails
        }
    }

    if (typeof Audio === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
        return false;
    }
    const objUrl = URL.createObjectURL(new Blob([audioBytes], { type: contentType }));

    return new Promise<boolean>((resolve) => {
        const au = new Audio(objUrl);
        au.playbackRate = slow ? 0.92 : 1.0;
        au.volume = 1;
        connectMediaElementToMaster(au);
        activeNeuralAudio = au;
        let settled = false;
        const finish = (ok: boolean) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(guard);
            if (activeNeuralAudio === au) activeNeuralAudio = null;
            if (activeNeuralResolve) activeNeuralResolve = null;
            try { URL.revokeObjectURL(objUrl); } catch {}
            resolve(ok);
        };
        activeNeuralResolve = () => finish(false);
        const guard = window.setTimeout(() => finish(true), 14000);
        au.onended = () => finish(true);
        au.onerror = () => finish(false);
        try {
            const p = au.play();
            if (p && typeof p.catch === 'function') {
                p.catch(() => finish(false));
            }
        } catch {
            finish(false);
        }
    });
}

/** Unofficial online text-to-speech fallback (Google Translate voice). May be blocked or stop working. */
async function onlineSpeak(text: string, lang: string, player: number, gender: 'male' | 'female' = 'male'): Promise<boolean> {
    if (typeof Audio === 'undefined') return false;
    const tl = TTS_LANG[lang];
    if (!tl) return false;
    const parts = (text.match(/[^.!?,;।۔]+[.!?,;।۔]*/g) || [text]).map((x) => x.trim()).filter(Boolean);
    const chunks: string[] = [];
    for (const part of parts) {
        if (part.length <= 170) chunks.push(part);
        else for (let i = 0; i < part.length; i += 170) chunks.push(part.slice(i, i + 170));
    }
    let played = false;
    for (const c of chunks) {
        const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(c)}`;
        const ok = await new Promise<boolean>((res) => {
            const au = new Audio(url);
            au.playbackRate = (gender === 'female' ? 1.02 : 0.92) + (player % 4) * 0.03;
            const guard = window.setTimeout(() => res(false), 9000);
            au.onended = () => { window.clearTimeout(guard); res(true); };
            au.onerror = () => { window.clearTimeout(guard); res(false); };
            au.play().catch(() => { window.clearTimeout(guard); res(false); });
        });
        if (!ok) return played;
        played = true;
    }
    return played;
}

/** Raw speech synthesizer for an individual sentence. Resolves when audio ends. */
async function rawSpeak(o: SpeakOpts): Promise<void> {
    const fallbackMs = Math.min(4200, 900 + o.text.length * 55);
    if (!soundOn() || store.get().settings.aiMute) {
        return;
    }

    const speakerGender = resolveSpeakerGender(o.player, o.gender);
    const primaryText = removeHahahaOnly(clean(o.text, o.lang));
    if (!primaryText) {
        return;
    }

    if (o.cancelCurrent) {
        stopActiveNeuralTts();
        try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    }

    // 0. Pre-recorded static AI dialogue file (/coach-audio/<lang>/<voice>/<lineId>.mp3) if present & hash matches.
    // Falls through silently to existing behavior when missing or stale.
    if (o.clipId && (!isDemo() || isDemoTtsAllowed())) {
        const prePlayed = await playPreRecordedAiDialogue({
            lang: o.lang,
            seatIdx: o.player,
            lineId: o.clipId,
            expectedText: primaryText,
            voiceOverride: o.voiceOverride,
            slow: o.slow,
        });
        if (prePlayed) return;
    }

    // 1. Primary path: Human Neural Male & Female voices via /api/tts
    if (typeof Audio !== 'undefined') {
        const neuralPlayed = await playNeuralApiTts(primaryText, o.lang, speakerGender, o.player, o.slow);
        if (neuralPlayed) return;
    }

    // 2. Fallback: Browser speechSynthesis or Google Translate TTS or talkBleep
    await new Promise<void>((resolve) => {
        const synth = (() => {
            try { return window.speechSynthesis; } catch { return undefined; }
        })();
        if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
            talkBleep(fallbackMs);
            window.setTimeout(resolve, fallbackMs);
            return;
        }
        let lang = o.lang;
        let text = primaryText;
        if (!hasVoice(lang) && o.altText && o.altLang && hasVoice(o.altLang)) {
            lang = o.altLang;
            text = removeHahahaOnly(clean(o.altText, lang)) || primaryText;
        }
        const vs = findVoices(lang);
        if (!vs.length && lang !== 'en') {
            void onlineSpeak(text, lang, o.player, speakerGender).then((ok) => {
                if (!ok) talkBleep(fallbackMs);
                resolve();
            });
            return;
        }
        const u = new SpeechSynthesisUtterance(text);
        const pickedVoice = pickVoiceForGender(vs, speakerGender, o.player, lang);
        if (pickedVoice) u.voice = pickedVoice;
        u.lang = LANG_CODE[lang] || 'en-US';
        const prof = (
            lang === 'en'
                ? (speakerGender === 'female' ? EN_FEMALE_VOICE : EN_MALE_VOICE)
                : (speakerGender === 'female' ? OTHER_FEMALE_VOICE : OTHER_MALE_VOICE)
        )[o.player % 4];
        u.pitch = prof.pitch;
        u.rate = prof.rate * (o.slow ? 0.9 : 1);
        u.volume = 1;
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            window.clearTimeout(guard);
            resolve();
        };
        u.onend = finish;
        u.onerror = () => {
            if (!vs.length) talkBleep(fallbackMs);
            finish();
        };
        const guard = window.setTimeout(finish, 9000);
        try {
            synth.speak(u);
        } catch {
            finish();
        }
    });
}

export interface SpeechQueueItem extends SpeakOpts {
    onComplete?: () => void;
}

/** Immediately clears all previous bubbles from the DOM and state whenever a player speaks or finishes a sentence */
export function _removeAllSpeechBalloons() {
    try {
        if (typeof document !== 'undefined') {
            const externalBubbles = document.querySelectorAll('.external-speech-balloon, [data-external-balloon="true"]');
            externalBubbles.forEach((el) => {
                if (el.parentNode) el.parentNode.removeChild(el);
            });
        }
    } catch {
        /* ignore */
    }
    store.patch({ activeSpeechBalloon: null, speakingSeat: null });
}

// Global speech state and atomic single-speaker lock
if (typeof window !== 'undefined') {
    (window as any)._isSpeaking = false;
    (window as any)._currentSpeakerIdx = null;
    (window as any)._aiSpeechQueue = (window as any)._aiSpeechQueue || [];
    (window as any)._removeAllSpeechBalloons = _removeAllSpeechBalloons;
}

let isProcessingSpeechQueue = false;

async function processSpeechQueue() {
    if (typeof window === 'undefined') return;
    if (isProcessingSpeechQueue) return;
    isProcessingSpeechQueue = true;

    while (Array.isArray((window as any)._aiSpeechQueue) && (window as any)._aiSpeechQueue.length > 0) {
        const item: SpeechQueueItem = (window as any)._aiSpeechQueue.shift();
        if (!item) break;

        if (
            store.get().settings.aiMute ||
            store.get().mutedSeats.includes(item.player) ||
            (seatMuteChecker && seatMuteChecker(item.player))
        ) {
            item.onComplete?.();
            continue;
        }

        // Enforce atomic lock: strict single-speaker turn-taking
        (window as any)._isSpeaking = true;
        (window as any)._currentSpeakerIdx = item.player;

        const cleanedText = removeHahahaOnly(item.text);
        const cleanedAlt = item.altText ? removeHahahaOnly(item.altText) : undefined;

        // Balloon display exclusively for the active speaker: clear previous bubbles first
        _removeAllSpeechBalloons();
        if (cleanedText) {
            store.patch({
                activeSpeechBalloon: {
                    idx: item.player,
                    text: cleanedText,
                },
                speakingSeat: item.player,
            });
            const estDurationMs = Math.max(2400, Math.min(5400, 1100 + cleanedText.length * 65));
            bus.onSpeechStart?.(item.player, cleanedText, estDurationMs);
        }

        // Perform speech synthesis for active speaker
        await rawSpeak({
            ...item,
            text: cleanedText,
            altText: cleanedAlt,
        });

        // Clear speech balloon immediately when sentence completes
        bus.onSpeechEnd?.(item.player);
        _removeAllSpeechBalloons();

        // Release atomic lock
        (window as any)._isSpeaking = false;
        (window as any)._currentSpeakerIdx = null;

        if (item.onComplete) {
            item.onComplete();
        }

        // Clean natural pause (350ms) as mandated by spec before next AI in queue speaks
        if (Array.isArray((window as any)._aiSpeechQueue) && (window as any)._aiSpeechQueue.length > 0) {
            await new Promise<void>((r) => setTimeout(r, 350));
        }
    }

    (window as any)._isSpeaking = false;
    (window as any)._currentSpeakerIdx = null;
    isProcessingSpeechQueue = false;
}

// ---------------------------------------------------------------- Human Voice Note & Whisper Playback
const clipBufferCache = new Map<string, AudioBuffer>();
const decodingClipPromises = new Map<string, Promise<AudioBuffer | null>>();
let activeHumanClipCount = 0;
let activeHtmlAudio: HTMLAudioElement | null = null;
let activeBufferSrc: AudioBufferSourceNode | null = null;
const humanPlaybackListeners = new Set<(playing: boolean) => void>();

export function getIsHumanAudioPlaying(): boolean {
    return activeHumanClipCount > 0;
}

export function subscribeHumanAudioPlaying(cb: (playing: boolean) => void): () => void {
    humanPlaybackListeners.add(cb);
    return () => humanPlaybackListeners.delete(cb);
}

function setHumanPlayingDelta(delta: number) {
    const prev = activeHumanClipCount > 0;
    activeHumanClipCount = Math.max(0, activeHumanClipCount + delta);
    const next = activeHumanClipCount > 0;
    if (prev !== next) {
        humanPlaybackListeners.forEach((cb) => {
            try { cb(next); } catch {}
        });
    }
}

function ensureVoiceBus(c: AudioContext, _out: GainNode): GainNode {
    if (!voiceCompressor || !voiceGain) {
        voiceCompressor = c.createDynamicsCompressor();
        voiceCompressor.threshold.value = -18;
        voiceCompressor.knee.value = 18;
        voiceCompressor.ratio.value = 4;
        voiceCompressor.attack.value = 0.005;
        voiceCompressor.release.value = 0.15;

        voiceGain = c.createGain();
        voiceGain.gain.value = 1.25;
        voiceCompressor.connect(voiceGain);
        // Connect straight to hardware destination (bypassing `master`) so voice notes/whispers are never recorded
        voiceGain.connect(c.destination);
    }
    return voiceCompressor as unknown as GainNode;
}

/** Pre-decode an incoming binary voice/whisper clip immediately on receipt for instant playback. */
export function cacheAudioClip(clipId: string, payload: unknown): Promise<AudioBuffer | null> {
    if (!clipId || !payload) return Promise.resolve(null);
    const existing = clipBufferCache.get(clipId);
    if (existing) return Promise.resolve(existing);
    const inflight = decodingClipPromises.get(clipId);
    if (inflight) return inflight;

    const a = audio();
    const bytes = binaryPayloadToUint8Array(payload);
    if (!a || !bytes || bytes.byteLength === 0) return Promise.resolve(null);

    const copy = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(copy).set(bytes);

    const p = a.c
        .decodeAudioData(copy)
        .then((decoded) => {
            if (clipBufferCache.size > 60) {
                const oldestKey = clipBufferCache.keys().next().value;
                if (oldestKey) clipBufferCache.delete(oldestKey);
            }
            clipBufferCache.set(clipId, decoded);
            decodingClipPromises.delete(clipId);
            return decoded;
        })
        .catch(() => {
            decodingClipPromises.delete(clipId);
            return null;
        });

    decodingClipPromises.set(clipId, p);
    return p;
}

export function stopHumanAudio() {
    if (activeBufferSrc) {
        try { activeBufferSrc.stop(); } catch {}
        try { activeBufferSrc.disconnect(); } catch {}
        activeBufferSrc = null;
    }
    if (activeHtmlAudio) {
        try {
            activeHtmlAudio.pause();
            activeHtmlAudio.currentTime = 0;
        } catch {}
        activeHtmlAudio = null;
    }
    if (activeHumanClipCount > 0) {
        activeHumanClipCount = 0;
        humanPlaybackListeners.forEach((cb) => {
            try { cb(false); } catch {}
        });
    }
}

/**
 * Play a human voice note or whisper synchronously inside the call/gesture frame (no `await` before start).
 */
export function playAudioClip(
    clipId: string,
    payload: unknown,
    mimeType?: string,
    opts?: { onEnded?: () => void; onAutoplayBlocked?: () => void },
): { ok: boolean; blockedByAutoplay: boolean } {
    if (!soundOn()) {
        opts?.onEnded?.();
        return { ok: false, blockedByAutoplay: false };
    }

    stopHumanAudio();
    const a = audio();
    const cached = clipBufferCache.get(clipId);

    // Pause routine AI speech while human voice/whisper plays
    try { window.speechSynthesis?.cancel(); } catch {}

    if (a && cached && a.c.state === 'running') {
        try {
            const src = a.c.createBufferSource();
            src.buffer = cached;
            const targetBus = ensureVoiceBus(a.c, a.out);
            src.connect(targetBus);
            activeBufferSrc = src;
            setHumanPlayingDelta(1);
            let ended = false;
            const finish = () => {
                if (ended) return;
                ended = true;
                if (activeBufferSrc === src) activeBufferSrc = null;
                setHumanPlayingDelta(-1);
                opts?.onEnded?.();
            };
            src.onended = finish;
            src.start(0);
            return { ok: true, blockedByAutoplay: false };
        } catch {
            /* fall through to synchronous HTMLAudioElement */
        }
    }

    const media = binaryPayloadToAudioUrl(payload, mimeType);
    if (!media) {
        opts?.onEnded?.();
        return { ok: false, blockedByAutoplay: false };
    }

    const el = new Audio(media.url);
    el.preload = 'auto';
    el.volume = 1;
    activeHtmlAudio = el;
    setHumanPlayingDelta(1);

    let cleaned = false;
    const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        if (activeHtmlAudio === el) activeHtmlAudio = null;
        revokeAudioUrl(media);
        setHumanPlayingDelta(-1);
        opts?.onEnded?.();
    };

    el.onended = cleanup;
    el.onerror = cleanup;

    try {
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch((err: any) => {
                const blocked = err?.name === 'NotAllowedError' || /notallowed|gesture|interact/i.test(String(err?.message || ''));
                cleanup();
                if (blocked) opts?.onAutoplayBlocked?.();
            });
        }
        return { ok: true, blockedByAutoplay: false };
    } catch {
        cleanup();
        opts?.onAutoplayBlocked?.();
        return { ok: false, blockedByAutoplay: true };
    }
}

let seatMuteChecker: ((seatIdx: number) => boolean) | null = null;
export function registerSeatMuteChecker(fn: ((seatIdx: number) => boolean) | null) {
    seatMuteChecker = fn;
}

/** Speak a line; safely queues incoming speech while another AI is speaking, ensuring no overlapping speech. */
export function speak(o: SpeakOpts): Promise<void> {
    return new Promise<void>((resolve) => {
        if (
            (isDemo() && !isDemoTtsAllowed()) ||
            typeof window === 'undefined' ||
            store.get().settings.aiMute ||
            store.get().mutedSeats.includes(o.player) ||
            (seatMuteChecker && seatMuteChecker(o.player)) ||
            activeHumanClipCount > 0
        ) {
            resolve();
            return;
        }

        if (!Array.isArray((window as any)._aiSpeechQueue)) {
            (window as any)._aiSpeechQueue = [];
        }

        (window as any)._aiSpeechQueue.push({
            ...o,
            onComplete: resolve,
        });

        void processSpeechQueue();
    });
}

export function stopSpeech() {
    stopActiveNeuralTts();
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    if (typeof window !== 'undefined') {
        (window as any)._isSpeaking = false;
        (window as any)._currentSpeakerIdx = null;
        if (Array.isArray((window as any)._aiSpeechQueue)) {
            (window as any)._aiSpeechQueue.length = 0;
        }
    }
    bus.onSpeechEnd?.(-1);
    _removeAllSpeechBalloons();
}

// ---------------------------------------------------------------- Procedural Animal Voices & Character SFX
import {
    isAnimalTokenKind,
    isHumanTokenKind,
    isMarvelHeroKind,
    resolveSeatTokenKind,
    type AnimalTokenKind,
    type HumanGenderMode,
    type HumanTokenKind,
    type MarvelHeroKind,
    type ResolvedTokenKind,
    type TokenStyleId,
} from './tokens';

function characterDuckGain(base = 1): number {
    // Duck routine character/animal SFX cleanly while human voice notes or whispers play
    return (activeHumanClipCount > 0 ? 0.24 : 1.0) * base;
}

function playFilteredNoiseBurst(
    c: AudioContext,
    out: AudioNode,
    t0: number,
    dur: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    vol: number,
) {
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, dur + 0.04);
    const flt = c.createBiquadFilter();
    flt.type = filterType;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) flt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.03, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    src.connect(flt).connect(g).connect(out);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
}

function playAnimalVoice(kind: AnimalTokenKind, mode: 'full' | 'step', volScale: number) {
    const a = audio();
    if (!a) return;
    const { c, out } = a;
    const t0 = c.currentTime;
    const v = characterDuckGain(volScale);
    if (v <= 0.01) return;

    switch (kind) {
        case 'lion': {
            if (mode === 'step') {
                clack(c, out, t0, 0.22 * v, 420);
                return;
            }
            const o = c.createOscillator();
            const sub = c.createOscillator();
            const lfo = c.createOscillator();
            const lfoG = c.createGain();
            const lp = c.createBiquadFilter();
            const g = c.createGain();
            o.type = 'sawtooth';
            sub.type = 'triangle';
            o.frequency.setValueAtTime(135, t0);
            o.frequency.exponentialRampToValueAtTime(68, t0 + 0.65);
            sub.frequency.setValueAtTime(72, t0);
            sub.frequency.exponentialRampToValueAtTime(42, t0 + 0.65);
            lfo.frequency.value = 22;
            lfoG.gain.value = 18;
            lfo.connect(lfoG).connect(o.frequency);
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(620, t0);
            lp.frequency.exponentialRampToValueAtTime(240, t0 + 0.65);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(0.38 * v, t0 + 0.08);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.7);
            o.connect(lp);
            sub.connect(lp);
            lp.connect(g).connect(out);
            lfo.start(t0); o.start(t0); sub.start(t0);
            lfo.stop(t0 + 0.72); o.stop(t0 + 0.72); sub.stop(t0 + 0.72);
            playFilteredNoiseBurst(c, out, t0 + 0.04, 0.55, 'bandpass', 420, 190, 2.2, 0.24 * v);
            break;
        }
        case 'elephant': {
            if (mode === 'step') {
                const o = c.createOscillator();
                const g = c.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(86, t0);
                o.frequency.exponentialRampToValueAtTime(42, t0 + 0.14);
                g.gain.setValueAtTime(0.32 * v, t0);
                g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
                o.connect(g).connect(out);
                o.start(t0); o.stop(t0 + 0.16);
                return;
            }
            const o = c.createOscillator();
            const lfo = c.createOscillator();
            const lfoG = c.createGain();
            const bp = c.createBiquadFilter();
            const g = c.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(270, t0);
            o.frequency.exponentialRampToValueAtTime(660, t0 + 0.18);
            o.frequency.exponentialRampToValueAtTime(410, t0 + 0.62);
            lfo.frequency.value = 16;
            lfoG.gain.value = 26;
            lfo.connect(lfoG).connect(o.frequency);
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(900, t0);
            bp.Q.value = 2.4;
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(0.4 * v, t0 + 0.07);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.66);
            o.connect(bp).connect(g).connect(out);
            lfo.start(t0); o.start(t0);
            lfo.stop(t0 + 0.68); o.stop(t0 + 0.68);
            break;
        }
        case 'eagle': {
            if (mode === 'step') {
                playFilteredNoiseBurst(c, out, t0, 0.09, 'bandpass', 720, 420, 1.5, 0.18 * v);
                return;
            }
            const o = c.createOscillator();
            const lfo = c.createOscillator();
            const lfoG = c.createGain();
            const g = c.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(2250, t0);
            o.frequency.exponentialRampToValueAtTime(1180, t0 + 0.45);
            lfo.frequency.value = 28;
            lfoG.gain.value = 95;
            lfo.connect(lfoG).connect(o.frequency);
            const bp = c.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = 2100;
            bp.Q.value = 3.2;
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(0.32 * v, t0 + 0.03);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.48);
            o.connect(bp).connect(g).connect(out);
            lfo.start(t0); o.start(t0);
            lfo.stop(t0 + 0.5); o.stop(t0 + 0.5);
            break;
        }
        case 'horse': {
            // Double hoof clop
            clack(c, out, t0, 0.28 * v, 1150);
            clack(c, out, t0 + 0.065, 0.22 * v, 1420);
            if (mode === 'step') return;
            const o = c.createOscillator();
            const lfo = c.createOscillator();
            const lfoG = c.createGain();
            const bp = c.createBiquadFilter();
            const g = c.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(760, t0 + 0.04);
            o.frequency.exponentialRampToValueAtTime(340, t0 + 0.56);
            lfo.frequency.value = 19;
            lfoG.gain.value = 55;
            lfo.connect(lfoG).connect(o.frequency);
            bp.type = 'bandpass';
            bp.frequency.value = 1100;
            bp.Q.value = 2.0;
            g.gain.setValueAtTime(0.0001, t0 + 0.04);
            g.gain.linearRampToValueAtTime(0.32 * v, t0 + 0.09);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.58);
            o.connect(bp).connect(g).connect(out);
            lfo.start(t0 + 0.04); o.start(t0 + 0.04);
            lfo.stop(t0 + 0.6); o.stop(t0 + 0.6);
            break;
        }
        case 'wolf': {
            if (mode === 'step') {
                clack(c, out, t0, 0.2 * v, 680);
                return;
            }
            const o = c.createOscillator();
            const lfo = c.createOscillator();
            const lfoG = c.createGain();
            const g = c.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(260, t0);
            o.frequency.exponentialRampToValueAtTime(495, t0 + 0.22);
            o.frequency.exponentialRampToValueAtTime(335, t0 + 0.78);
            lfo.frequency.value = 6.5;
            lfoG.gain.value = 14;
            lfo.connect(lfoG).connect(o.frequency);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(0.34 * v, t0 + 0.12);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.8);
            o.connect(g).connect(out);
            lfo.start(t0); o.start(t0);
            lfo.stop(t0 + 0.82); o.stop(t0 + 0.82);
            break;
        }
        case 'frog': {
            const pulses = mode === 'step' ? 1 : 2;
            for (let p = 0; p < pulses; p++) {
                const pt = t0 + p * 0.115;
                const o = c.createOscillator();
                const bp = c.createBiquadFilter();
                const g = c.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(p === 0 ? 190 : 225, pt);
                o.frequency.exponentialRampToValueAtTime(p === 0 ? 330 : 440, pt + 0.075);
                bp.type = 'bandpass';
                bp.frequency.value = 780;
                bp.Q.value = 3.5;
                g.gain.setValueAtTime(0.0001, pt);
                g.gain.linearRampToValueAtTime(0.32 * v, pt + 0.015);
                g.gain.exponentialRampToValueAtTime(0.001, pt + 0.085);
                o.connect(bp).connect(g).connect(out);
                o.start(pt); o.stop(pt + 0.095);
            }
            break;
        }
        case 'cobra': {
            const bursts = mode === 'step' ? 1 : 3;
            for (let b = 0; b < bursts; b++) {
                playFilteredNoiseBurst(
                    c,
                    out,
                    t0 + b * 0.14,
                    mode === 'step' ? 0.08 : 0.11,
                    'bandpass',
                    4400,
                    3200,
                    2.6,
                    0.26 * v,
                );
            }
            break;
        }
        case 'gorilla': {
            const beats = mode === 'step' ? 1 : 3;
            for (let b = 0; b < beats; b++) {
                const bt = t0 + b * 0.11;
                const o = c.createOscillator();
                const g = c.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(105, bt);
                o.frequency.exponentialRampToValueAtTime(48, bt + 0.09);
                g.gain.setValueAtTime(0.38 * v, bt);
                g.gain.exponentialRampToValueAtTime(0.001, bt + 0.1);
                o.connect(g).connect(out);
                o.start(bt); o.stop(bt + 0.11);
            }
            if (mode === 'full') {
                const gr = c.createOscillator();
                const gg = c.createGain();
                gr.type = 'sawtooth';
                gr.frequency.setValueAtTime(118, t0 + 0.34);
                gr.frequency.exponentialRampToValueAtTime(76, t0 + 0.54);
                gg.gain.setValueAtTime(0.22 * v, t0 + 0.34);
                gg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.56);
                gr.connect(gg).connect(out);
                gr.start(t0 + 0.34); gr.stop(t0 + 0.58);
            }
            break;
        }
        case 'kangaroo': {
            const o = c.createOscillator();
            const g = c.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(145, t0);
            o.frequency.exponentialRampToValueAtTime(55, t0 + 0.12);
            g.gain.setValueAtTime(0.34 * v, t0);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
            o.connect(g).connect(out);
            o.start(t0); o.stop(t0 + 0.14);
            if (mode === 'full') {
                const c2 = c.createOscillator();
                const g2 = c.createGain();
                c2.type = 'sawtooth';
                c2.frequency.setValueAtTime(360, t0 + 0.12);
                c2.frequency.exponentialRampToValueAtTime(220, t0 + 0.28);
                g2.gain.setValueAtTime(0.24 * v, t0 + 0.12);
                g2.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
                c2.connect(g2).connect(out);
                c2.start(t0 + 0.12); c2.stop(t0 + 0.32);
            }
            break;
        }
        case 'rooster': {
            if (mode === 'step') {
                clack(c, out, t0, 0.2 * v, 1950);
                return;
            }
            // 4-syllable "cock-a-doodle-doo!"
            const notes = [
                { off: 0, f0: 660, f1: 760, d: 0.08 },
                { off: 0.11, f0: 780, f1: 920, d: 0.08 },
                { off: 0.22, f0: 840, f1: 1020, d: 0.09 },
                { off: 0.35, f0: 1060, f1: 720, d: 0.34 },
            ];
            for (const n of notes) {
                const nt = t0 + n.off;
                const o = c.createOscillator();
                const bp = c.createBiquadFilter();
                const g = c.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(n.f0, nt);
                o.frequency.exponentialRampToValueAtTime(n.f1, nt + n.d);
                bp.type = 'bandpass';
                bp.frequency.value = 1450;
                bp.Q.value = 2.6;
                g.gain.setValueAtTime(0.0001, nt);
                g.gain.linearRampToValueAtTime(0.32 * v, nt + 0.02);
                g.gain.exponentialRampToValueAtTime(0.001, nt + n.d);
                o.connect(bp).connect(g).connect(out);
                o.start(nt); o.stop(nt + n.d + 0.02);
            }
            break;
        }
    }
}

function playHumanSfx(kind: HumanTokenKind, mode: 'full' | 'step', volScale: number) {
    const a = audio();
    if (!a) return;
    const { c, out } = a;
    const t0 = c.currentTime;
    const v = characterDuckGain(volScale);
    if (v <= 0.01) return;

    const thud = (freq0: number, freq1: number, off: number, dur: number, amp = 0.34) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq0, t0 + off);
        o.frequency.exponentialRampToValueAtTime(Math.max(24, freq1), t0 + off + dur);
        g.gain.setValueAtTime(amp * v, t0 + off);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + off + dur);
        o.connect(g).connect(out);
        o.start(t0 + off); o.stop(t0 + off + dur + 0.02);
    };

    switch (kind) {
        case 'belly_dancer':
            // Crisp brass zill finger-cymbal + silk veil rustle (no bright toy chime)
            clack(c, out, t0, 0.24 * v, 3600);
            if (mode === 'full') {
                playFilteredNoiseBurst(c, out, t0 + 0.05, 0.16, 'bandpass', 2400, 3800, 2.8, 0.18 * v);
                clack(c, out, t0 + 0.14, 0.2 * v, 4100);
            }
            break;
        case 'sprinter':
            clack(c, out, t0, 0.26 * v, 880);
            if (mode === 'full') playFilteredNoiseBurst(c, out, t0 + 0.03, 0.22, 'bandpass', 550, 1750, 1.8, 0.26 * v);
            break;
        case 'model':
            // Runway stiletto heel click + DSLR camera shutter double-snap
            clack(c, out, t0, 0.28 * v, 2400);
            if (mode === 'full') {
                playFilteredNoiseBurst(c, out, t0 + 0.09, 0.045, 'highpass', 3200, 5600, 2.2, 0.24 * v);
                playFilteredNoiseBurst(c, out, t0 + 0.14, 0.045, 'highpass', 3600, 6200, 2.2, 0.22 * v);
            }
            break;
        case 'gymnast':
            // Air vault whoosh + padded gymnastics mat landing thud
            playFilteredNoiseBurst(c, out, t0, mode === 'step' ? 0.08 : 0.16, 'bandpass', 700, 1600, 1.6, 0.22 * v);
            if (mode === 'full') thud(120, 42, 0.14, 0.15, 0.34);
            break;
        case 'wrestler':
            thud(118, 36, 0, mode === 'full' ? 0.24 : 0.11, 0.44);
            if (mode === 'full') playFilteredNoiseBurst(c, out, t0 + 0.02, 0.14, 'lowpass', 700, 240, 1.2, 0.24 * v);
            break;
        case 'climber':
            // Taut climbing rope zip + steel carabiner clack
            playFilteredNoiseBurst(c, out, t0, mode === 'step' ? 0.07 : 0.14, 'bandpass', 950, 2400, 2.2, 0.2 * v);
            clack(c, out, t0 + (mode === 'full' ? 0.12 : 0.03), 0.26 * v, 2850);
            break;
        case 'ninja':
            playFilteredNoiseBurst(c, out, t0, mode === 'step' ? 0.08 : 0.18, 'highpass', 1800, 4800, 2.2, 0.28 * v);
            break;
        case 'skateboarder':
            playFilteredNoiseBurst(c, out, t0, 0.09, 'bandpass', 500, 900, 2.0, 0.22 * v);
            if (mode === 'full') clack(c, out, t0 + 0.08, 0.34 * v, 1750);
            break;
        case 'breakdancer':
            // Tight 808 sub kick + crisp turntable scratch/hat snap
            thud(95, 34, 0, 0.14, 0.38);
            if (mode === 'full') {
                playFilteredNoiseBurst(c, out, t0 + 0.09, 0.06, 'highpass', 4800, 5800, 1.2, 0.2 * v);
                thud(110, 42, 0.17, 0.12, 0.3);
            }
            break;
        case 'weightlifter':
            // Heavy cast-iron barbell plate clank + deep floor drop thud
            clack(c, out, t0, 0.32 * v, 640);
            thud(96, 32, 0.03, mode === 'full' ? 0.22 : 0.11, 0.38);
            if (mode === 'full') clack(c, out, t0 + 0.13, 0.34 * v, 420);
            break;
    }
}

function playMarvelHeroSfx(kind: MarvelHeroKind, mode: 'full' | 'step' | 'celebrate', volScale: number) {
    const a = audio();
    if (!a) return;
    const { c, out } = a;
    const t0 = c.currentTime;
    const v = characterDuckGain(volScale);
    if (v <= 0.01) return;

    const tone = (
        freq0: number,
        freq1: number,
        off: number,
        dur: number,
        type: OscillatorType = 'sine',
        amp = 0.25,
    ) => {
        const o = c.createOscillator();
        const lp = c.createBiquadFilter();
        const g = c.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq0, t0 + off);
        if (freq1 !== freq0) o.frequency.exponentialRampToValueAtTime(Math.max(28, freq1), t0 + off + dur);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(type === 'sawtooth' || type === 'square' ? 1400 : 3200, t0 + off);
        g.gain.setValueAtTime(0.0001, t0 + off);
        g.gain.linearRampToValueAtTime(amp * v, t0 + off + Math.min(0.02, dur * 0.2));
        g.gain.exponentialRampToValueAtTime(0.001, t0 + off + dur);
        o.connect(lp).connect(g).connect(out);
        o.start(t0 + off);
        o.stop(t0 + off + dur + 0.02);
    };

    const brassNote = (freq: number, off: number, dur: number, amp = 0.16) => {
        for (const det of [-6, 6]) {
            const o = c.createOscillator();
            const lp = c.createBiquadFilter();
            const g = c.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(freq, t0 + off);
            o.detune.setValueAtTime(det, t0 + off);
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(820, t0 + off);
            lp.frequency.linearRampToValueAtTime(1650, t0 + off + Math.min(0.08, dur * 0.3));
            lp.frequency.exponentialRampToValueAtTime(580, t0 + off + dur);
            g.gain.setValueAtTime(0.0001, t0 + off);
            g.gain.linearRampToValueAtTime(amp * v, t0 + off + 0.03);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + off + dur);
            o.connect(lp).connect(g).connect(out);
            o.start(t0 + off);
            o.stop(t0 + off + dur + 0.03);
        }
    };

    const timpani = (off: number, pitch = 96, amp = 0.36) => {
        tone(pitch, 32, off, 0.28, 'sine', amp);
    };

    // Cinematic heroic brass theme fanfare when landing Center Home ("Gul") / Victory / Preview
    const playHeroFanfare = (notes: { f: number; off: number; dur: number }[], rootBass: number) => {
        timpani(0, 102, 0.38);
        tone(rootBass * 0.5, rootBass * 0.49, 0.02, 0.85, 'sawtooth', 0.12);
        for (const n of notes) {
            brassNote(n.f, n.off, n.dur, 0.14);
        }
        if (mode === 'celebrate') {
            timpani(0.36, 112, 0.34);
            const climax = notes[notes.length - 1];
            if (climax) {
                brassNote(climax.f * 1.5, climax.off + 0.12, 0.72, 0.11);
            }
        }
    };

    const isBig = mode === 'full' || mode === 'celebrate';

    switch (kind) {
        case 'hero_iron':
            // Low thruster hum (weighty turbine glide during flight, big fanfare on guardian actions)
            tone(mode === 'step' ? 195 : 280, mode === 'step' ? 320 : 1240, 0, mode === 'step' ? 0.11 : 0.26, 'sawtooth', 0.16);
            playFilteredNoiseBurst(c, out, t0, mode === 'step' ? 0.09 : 0.24, 'bandpass', 900, 2200, 2.2, 0.18 * v);
            if (isBig) {
                playHeroFanfare([
                    { f: 261.63, off: 0.08, dur: 0.22 },
                    { f: 392.0, off: 0.26, dur: 0.26 },
                    { f: 523.25, off: 0.48, dur: 0.55 },
                ], 130.81);
            }
            break;
        case 'hero_cap':
            // Aegis shield air-whoosh + metallic clang
            playFilteredNoiseBurst(c, out, t0, 0.08, 'bandpass', 1200, 2400, 2.0, 0.2 * v);
            clack(c, out, t0 + 0.015, 0.26 * v, 1450);
            if (isBig) {
                tone(1120, 1080, 0.02, 0.32, 'triangle', 0.2);
                playHeroFanfare([
                    { f: 293.66, off: 0.06, dur: 0.18 },
                    { f: 440.0, off: 0.22, dur: 0.18 },
                    { f: 587.33, off: 0.40, dur: 0.56 },
                ], 146.83);
            }
            break;
        case 'hero_thor':
            // Deep storm thunder rumble + arc crackle
            tone(96, 32, 0, mode === 'step' ? 0.13 : 0.42, 'sawtooth', 0.26);
            playFilteredNoiseBurst(c, out, t0 + 0.02, mode === 'step' ? 0.09 : 0.32, 'lowpass', 1800, 240, 1.4, 0.3 * v);
            if (isBig) {
                playHeroFanfare([
                    { f: 196.0, off: 0.05, dur: 0.24 },
                    { f: 293.66, off: 0.25, dur: 0.24 },
                    { f: 392.0, off: 0.45, dur: 0.62 },
                ], 98.0);
            }
            break;
        case 'hero_hulk':
            // Deep seismic ground smash + heavy low brass roar
            tone(84, 28, 0, mode === 'step' ? 0.14 : 0.38, 'sine', 0.44);
            if (isBig) {
                playFilteredNoiseBurst(c, out, t0 + 0.02, 0.28, 'lowpass', 850, 140, 1.2, 0.32 * v);
                playHeroFanfare([
                    { f: 146.83, off: 0.05, dur: 0.24 },
                    { f: 130.81, off: 0.26, dur: 0.24 },
                    { f: 196.0, off: 0.46, dur: 0.60 },
                ], 73.42);
            }
            break;
        case 'hero_spidey':
            // Crisp grapple-line snap
            playFilteredNoiseBurst(c, out, t0, mode === 'step' ? 0.06 : 0.12, 'bandpass', 2200, 4800, 3.4, 0.28 * v);
            tone(380, 920, 0, 0.07, 'triangle', 0.15);
            if (isBig) {
                playHeroFanfare([
                    { f: 329.63, off: 0.06, dur: 0.16 },
                    { f: 493.88, off: 0.20, dur: 0.18 },
                    { f: 659.25, off: 0.36, dur: 0.52 },
                ], 164.81);
            }
            break;
        case 'hero_panther':
            // Kinetic claw swipe + tribal drum
            playFilteredNoiseBurst(c, out, t0, mode === 'step' ? 0.07 : 0.15, 'highpass', 2600, 5800, 2.5, 0.22 * v);
            tone(175, 115, 0.01, 0.11, 'sine', 0.22);
            if (isBig) {
                tone(240, 145, 0.06, 0.22, 'triangle', 0.26);
                playHeroFanfare([
                    { f: 246.94, off: 0.1, dur: 0.2 },
                    { f: 369.99, off: 0.28, dur: 0.22 },
                    { f: 493.88, off: 0.48, dur: 0.55 },
                ], 123.47);
            }
            break;
        case 'hero_widow':
            // Tight electric pulse snap + boot step
            playFilteredNoiseBurst(c, out, t0, 0.055, 'bandpass', 2600, 4400, 3.2, 0.22 * v);
            clack(c, out, t0 + 0.01, 0.18 * v, 1900);
            if (isBig) {
                playFilteredNoiseBurst(c, out, t0 + 0.09, 0.09, 'bandpass', 3200, 5200, 3.2, 0.24 * v);
                playHeroFanfare([
                    { f: 220.0, off: 0.08, dur: 0.2 },
                    { f: 329.63, off: 0.26, dur: 0.2 },
                    { f: 440.0, off: 0.44, dur: 0.52 },
                ], 110.0);
            }
            break;
        case 'hero_strange':
            // Warm deep astral mystic resonance
            tone(261.63, 258, 0, mode === 'step' ? 0.14 : 0.24, 'sine', 0.2);
            if (isBig) {
                tone(392.0, 392.0, 0.06, 0.26, 'triangle', 0.16);
                tone(523.25, 523.25, 0.12, 0.3, 'sine', 0.16);
                playHeroFanfare([
                    { f: 311.13, off: 0.1, dur: 0.2 },
                    { f: 466.16, off: 0.28, dur: 0.22 },
                    { f: 622.25, off: 0.46, dur: 0.55 },
                ], 155.56);
            }
            break;
        case 'hero_scarlet':
            // Crimson starlight magic sub-swell
            tone(145, 195, 0, mode === 'step' ? 0.12 : 0.34, 'sine', 0.28);
            if (isBig) {
                tone(290, 210, 0.06, 0.32, 'triangle', 0.18);
                playHeroFanfare([
                    { f: 277.18, off: 0.08, dur: 0.22 },
                    { f: 415.3, off: 0.28, dur: 0.24 },
                    { f: 554.37, off: 0.48, dur: 0.58 },
                ], 138.59);
            }
            break;
        case 'hero_wolverine':
            // Triple Adamantium SNIKT metallic scrape
            playFilteredNoiseBurst(c, out, t0, mode === 'step' ? 0.06 : 0.14, 'highpass', 3600, 6800, 3.2, 0.26 * v);
            clack(c, out, t0, 0.22 * v, 3200);
            if (isBig) {
                clack(c, out, t0 + 0.045, 0.22 * v, 3600);
                playHeroFanfare([
                    { f: 164.81, off: 0.08, dur: 0.22 },
                    { f: 246.94, off: 0.26, dur: 0.22 },
                    { f: 329.63, off: 0.44, dur: 0.58 },
                ], 82.41);
            }
            break;
    }
}

export function playTokenStepSfx(kind: ResolvedTokenKind, stepIdx: number, totalSteps: number) {
    if (!soundOn() || kind === 'default') return;
    // Taper rapid footsteps on multi-tile moves to avoid ear fatigue
    if (totalSteps > 4 && stepIdx > 3 && stepIdx % 2 === 1) return;
    const taper = Math.max(0.28, 1 - stepIdx * 0.12);
    if (isMarvelHeroKind(kind)) {
        // Keep step sounds crisp & authentic without repeating the full orchestral fanfare on every tile!
        playMarvelHeroSfx(kind, 'step', (stepIdx === 0 ? 0.78 : 0.46) * taper);
    } else if (isAnimalTokenKind(kind)) {
        playAnimalVoice(kind, stepIdx === 0 ? 'full' : 'step', (stepIdx === 0 ? 0.85 : 0.55) * taper);
    } else if (isHumanTokenKind(kind)) {
        playHumanSfx(kind, stepIdx === 0 ? 'full' : 'step', (stepIdx === 0 ? 0.82 : 0.5) * taper);
    }
}

export function playTokenEventSfx(kind: ResolvedTokenKind, event: 'capture' | 'home_stretch' | 'home') {
    if (!soundOn() || kind === 'default') return;
    const vol = event === 'home' ? 1.0 : event === 'capture' ? 0.95 : 0.82;
    if (isMarvelHeroKind(kind)) {
        playMarvelHeroSfx(kind, event === 'home' ? 'celebrate' : 'full', vol);
    } else if (isAnimalTokenKind(kind)) {
        playAnimalVoice(kind, 'full', vol);
    } else if (isHumanTokenKind(kind)) {
        playHumanSfx(kind, 'full', vol);
    }
}

export function playCharacterAction(
    kind: ResolvedTokenKind,
    _gender: 'girl' | 'boy',
    event: 'capture' | 'home_stretch' | 'home' | 'center_home',
): void {
    playTokenEventSfx(kind, event === 'center_home' ? 'home' : event);
}

export function playTokenPreviewSfx(styleId: TokenStyleId, seatIdx = 0, _genderMode: HumanGenderMode = 'auto') {
    if (!soundOn()) return;
    const kind = resolveSeatTokenKind(styleId, seatIdx);
    if (kind === 'default') {
        tap();
        return;
    }
    if (isMarvelHeroKind(kind)) {
        playMarvelHeroSfx(kind, 'celebrate', 1.0);
    } else if (isAnimalTokenKind(kind)) {
        playAnimalVoice(kind, 'full', 1.0);
    } else if (isHumanTokenKind(kind)) {
        playHumanSfx(kind, 'full', 1.0);
    }
}

