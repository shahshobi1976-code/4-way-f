// Background music using bundled MP3 soundtracks, original synthesized WebAudio Arena Orchestra score, plus optional device song.
import { audio, connectMediaElementToMaster } from './sfx';
import { store } from '../state/store';
import { isMarvelHeroKind } from './marvelTokens';
import { isAnimalTokenKind, isHumanTokenKind, normalizeTokenStyleId } from './tokens';

export interface BgmTrack {
    id: string;
    label: string;
    url: string;
}

export const HEROIC_BGM_TRACK_ID = 'heroic-cinema';

export const BGM_TRACKS: BgmTrack[] = [
    { id: 'afro-reggaeton', label: 'Afro Reggaeton', url: '/audio/bgm-afro-reggaeton.mp3' },
    { id: HEROIC_BGM_TRACK_ID, label: '🎼 Epic Arena Orchestra', url: 'synth:heroic-cinema' },
    { id: 'downtempo', label: 'Downtempo Chill', url: '/audio/bgm-downtempo.mp3' },
    { id: 'guitar-v5', label: 'Acoustic Guitar 1', url: '/audio/bgm-guitar-v5.mp3' },
    { id: 'guitar-v9', label: 'Acoustic Guitar 2', url: '/audio/bgm-guitar-v9.mp3' },
    { id: 'latin', label: 'Latin Groove', url: '/audio/bgm-latin.mp3' },
    { id: 'nature', label: 'Nature Ambient', url: '/audio/bgm-nature.mp3' },
    { id: 'rap', label: 'Urban Beat', url: '/audio/bgm-rap.mp3' },
    { id: 'classic-ludo', label: 'Classic Ludo', url: '/audio/bgm-classic-ludo.mp3' },
    { id: 'royal-ambience', label: 'Royal Ambience', url: '/audio/bgm-royal-ambience.mp3' },
    { id: 'modern-beats', label: 'Modern Chill', url: '/audio/bgm-modern-beats.mp3' },
];

export const DEFAULT_BGM_TRACK = BGM_TRACKS[0].id;

let file: HTMLAudioElement | null = null;
let fileUrl: string | null = null;
let bgmAudio: HTMLAudioElement | null = null;
let currentBgmTrackId: string | null = null;

// ---------------- Synthesized Original Epic Arena Orchestral Engine ----------------
let synthTimer: ReturnType<typeof setInterval> | null = null;
let synthStep = 0;

// 32-step (4 bars x 8 eighth-notes) heroic C-minor -> Ab-major -> F-minor -> G-major progression
const OSTINATO_BASS: number[] = [
    // Bar 1: Cm (C3 / G2 driving pulse)
    130.81, 130.81, 196.0, 130.81, 130.81, 130.81, 196.0, 155.56,
    // Bar 2: Ab (Ab2 / Eb3)
    103.83, 103.83, 155.56, 103.83, 103.83, 103.83, 155.56, 130.81,
    // Bar 3: Fm (F2 / C3)
    87.31, 87.31, 130.81, 87.31, 87.31, 87.31, 130.81, 116.54,
    // Bar 4: G (G2 / D3 heroic lift)
    98.0, 98.0, 146.83, 98.0, 98.0, 110.0, 123.47, 146.83,
];

// Soaring French Horn / Brass melody (0 = rest)
const HERO_BRASS_MELODY: { freq: number; dur: number }[] = [
    // Bar 1
    { freq: 392.0, dur: 0.48 }, { freq: 0, dur: 0 }, { freq: 523.25, dur: 0.35 }, { freq: 587.33, dur: 0.25 },
    { freq: 622.25, dur: 0.55 }, { freq: 0, dur: 0 }, { freq: 587.33, dur: 0.25 }, { freq: 523.25, dur: 0.25 },
    // Bar 2
    { freq: 415.3, dur: 0.55 }, { freq: 0, dur: 0 }, { freq: 392.0, dur: 0.45 }, { freq: 0, dur: 0 },
    { freq: 311.13, dur: 0.48 }, { freq: 0, dur: 0 }, { freq: 392.0, dur: 0.48 }, { freq: 0, dur: 0 },
    // Bar 3
    { freq: 349.23, dur: 0.48 }, { freq: 0, dur: 0 }, { freq: 466.16, dur: 0.36 }, { freq: 523.25, dur: 0.26 },
    { freq: 622.25, dur: 0.55 }, { freq: 0, dur: 0 }, { freq: 587.33, dur: 0.3 }, { freq: 523.25, dur: 0.25 },
    // Bar 4
    { freq: 392.0, dur: 0.65 }, { freq: 0, dur: 0 }, { freq: 0, dur: 0 }, { freq: 493.88, dur: 0.26 },
    { freq: 587.33, dur: 0.3 }, { freq: 0, dur: 0 }, { freq: 783.99, dur: 0.72 }, { freq: 0, dur: 0 },
];

const PAD_CHORDS: Record<number, number[]> = {
    0: [261.63, 311.13, 392.0],  // Cm
    8: [207.65, 261.63, 311.13], // Ab
    16: [174.61, 207.65, 261.63], // Fm
    24: [196.0, 246.94, 293.66],  // G
};

function scheduleHeroicStep() {
    const a = audio();
    if (!a) return;
    const { c, out } = a;
    if (c.state === 'suspended') return;
    const t0 = c.currentTime + 0.02;
    const step = synthStep % 32;
    synthStep++;

    // 1. Deep Driving Contrabass + Low-Passed Cello Ostinato (warm sub + dark analog saw)
    const bassFreq = OSTINATO_BASS[step];
    if (bassFreq > 0) {
        const sub = c.createOscillator();
        const sg = c.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(bassFreq * 0.5, t0);
        sg.gain.setValueAtTime(0.0001, t0);
        sg.gain.linearRampToValueAtTime(0.095, t0 + 0.015);
        sg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
        sub.connect(sg).connect(out);
        sub.start(t0);
        sub.stop(t0 + 0.25);

        const osc = c.createOscillator();
        const lp = c.createBiquadFilter();
        const g = c.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(bassFreq, t0);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(340, t0);
        lp.frequency.exponentialRampToValueAtTime(140, t0 + 0.2);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.072, t0 + 0.018);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.23);
        osc.connect(lp).connect(g).connect(out);
        osc.start(t0);
        osc.stop(t0 + 0.25);
    }

    // 2. Dark Warm Orchestral String Pad on Bar Downbeats (low-passed, deep voicing)
    const chord = PAD_CHORDS[step];
    if (chord) {
        for (const cf of chord) {
            const o = c.createOscillator();
            const lp = c.createBiquadFilter();
            const g = c.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(cf * 0.5, t0);
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(480, t0);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(0.026, t0 + 0.28);
            g.gain.exponentialRampToValueAtTime(0.0008, t0 + 2.0);
            o.connect(lp).connect(g).connect(out);
            o.start(t0);
            o.stop(t0 + 2.05);
        }
    }

    // 3. Cinematic French Horn + Low Brass Section (octave lower, warm filtered brass)
    const lead = HERO_BRASS_MELODY[step];
    if (lead && lead.freq > 0) {
        const hornFreq = lead.freq * 0.5;
        for (const detuneCents of [-8, 8]) {
            const o = c.createOscillator();
            const lp = c.createBiquadFilter();
            const g = c.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(hornFreq, t0);
            o.detune.setValueAtTime(detuneCents, t0);
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(620, t0);
            lp.frequency.linearRampToValueAtTime(1180, t0 + 0.09);
            lp.frequency.exponentialRampToValueAtTime(480, t0 + lead.dur);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.linearRampToValueAtTime(0.052, t0 + 0.05);
            g.gain.exponentialRampToValueAtTime(0.001, t0 + lead.dur);
            o.connect(lp).connect(g).connect(out);
            o.start(t0);
            o.stop(t0 + lead.dur + 0.03);
        }
    }

    // 4. Deep Cinematic Taiko / Sub-Timpani Hits on strong beats
    if (step % 4 === 0 || step === 30 || step === 31) {
        const drum = c.createOscillator();
        const dg = c.createGain();
        drum.type = 'sine';
        const isDownbeat = step % 8 === 0;
        drum.frequency.setValueAtTime(isDownbeat ? 92 : 78, t0);
        drum.frequency.exponentialRampToValueAtTime(30, t0 + 0.24);
        dg.gain.setValueAtTime(isDownbeat ? 0.19 : 0.11, t0);
        dg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
        drum.connect(dg).connect(out);
        drum.start(t0);
        drum.stop(t0 + 0.28);
    }
}

function startHeroicCinemaScore() {
    stopHeroicCinemaScore();
    synthStep = 0;
    scheduleHeroicStep();
    synthTimer = setInterval(scheduleHeroicStep, 255);
}

function stopHeroicCinemaScore() {
    if (synthTimer !== null) {
        clearInterval(synthTimer);
        synthTimer = null;
    }
}

export function isHeroicTrackActive(): boolean {
    const s = store.get().settings;
    return !s.songName && (s.bgmTrack === HEROIC_BGM_TRACK_ID);
}

export function startMusic() {
    stopMusic();
    let s = store.get().settings;
    if (!s.music) return;
    audio();
    if (file) {
        connectMediaElementToMaster(file);
        file.volume = 0.6;
        void file.play().catch(() => {});
        return;
    }
    const isMarvelEquipped = s.tokenStyle === 'hero_mix' || isMarvelHeroKind(s.tokenStyle);
    if (isMarvelEquipped && !s.songName && (!s.bgmTrack || s.bgmTrack === DEFAULT_BGM_TRACK)) {
        try {
            if (!localStorage.getItem('ludo_heroic_migrated_v1')) {
                localStorage.setItem('ludo_heroic_migrated_v1', '1');
                store.patchSettings({ bgmTrack: HEROIC_BGM_TRACK_ID });
                s = store.get().settings;
            }
        } catch {
            // ignore storage failure
        }
    }
    const desiredId = s.bgmTrack || DEFAULT_BGM_TRACK;
    const track = BGM_TRACKS.find((t) => t.id === desiredId) || BGM_TRACKS[0];
    if (track.id === HEROIC_BGM_TRACK_ID) {
        bgmAudio?.pause();
        currentBgmTrackId = track.id;
        startHeroicCinemaScore();
        return;
    }
    if (!bgmAudio || currentBgmTrackId !== track.id) {
        bgmAudio?.pause();
        bgmAudio = new Audio(track.url);
        bgmAudio.loop = true;
        currentBgmTrackId = track.id;
    }
    connectMediaElementToMaster(bgmAudio);
    bgmAudio.volume = 0.45;
    void bgmAudio.play().catch(() => {});
}

export function stopMusic() {
    file?.pause();
    bgmAudio?.pause();
    stopHeroicCinemaScore();
}

export function setBgmTrack(trackId: string) {
    if (file) clearSong(false);
    const valid = BGM_TRACKS.some((t) => t.id === trackId) ? trackId : DEFAULT_BGM_TRACK;
    store.patchSettings({ bgmTrack: valid, music: true, songName: null });
    startMusic();
}

/**
 * Automatically selects a fitting soundtrack for Original Guardians,
 * Animals, and Human Champion characters whenever no custom user song is loaded and the
 * track is still on an auto-theme default.
 */
export function ensureThemeMusicForTokenStyle(styleId: string) {
    const s = store.get().settings;
    if (s.songName) return;
    const autoManagedTracks = new Set([DEFAULT_BGM_TRACK, HEROIC_BGM_TRACK_ID, 'royal-ambience', 'rap']);
    if (s.bgmTrack && !autoManagedTracks.has(s.bgmTrack)) return;

    const normId = normalizeTokenStyleId(styleId);
    const isMarvel = normId === 'hero_mix' || isMarvelHeroKind(normId);
    const isAnimal = normId === 'animal_mix' || isAnimalTokenKind(normId);
    const isHuman = normId === 'human_mix' || isHumanTokenKind(normId);

    let desiredTrack: string | null = null;
    if (isMarvel) desiredTrack = HEROIC_BGM_TRACK_ID;
    else if (isAnimal) desiredTrack = 'royal-ambience';
    else if (isHuman) desiredTrack = 'rap';

    if (desiredTrack && s.bgmTrack !== desiredTrack) {
        store.patchSettings({ bgmTrack: desiredTrack });
        if (s.music) startMusic();
    }
}

export function ensureHeroicMusicIfMarvel(styleId: string) {
    ensureThemeMusicForTokenStyle(styleId);
}

export function setSong(f: File) {
    clearSong(false);
    bgmAudio?.pause();
    stopHeroicCinemaScore();
    currentBgmTrackId = null;
    fileUrl = URL.createObjectURL(f);
    file = new Audio(fileUrl);
    file.loop = true;
    file.volume = 0.6;
    connectMediaElementToMaster(file);
    store.patchSettings({ songName: f.name, music: true });
    startMusic();
}

export function clearSong(restart = true) {
    file?.pause();
    file = null;
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl = null;
    store.patchSettings({ songName: null });
    if (restart) startMusic();
}

export function setMusicOn(on: boolean) {
    store.patchSettings({ music: on });
    if (on) startMusic();
    else stopMusic();
}
