import { useSyncExternalStore } from 'react';
import { readDevice, readLocal, write } from '../sdk/runSdk';
import type { AdBannerBound, NameplateBound } from '../game/bus';
import { getAILineWithIndex, type AIPersonality, type BanterEvent, type RivalryCalloutKind } from '../game/banter';
import { COLORS, createEmptyGrudges, type GrudgeEntry, type RivalryState } from '../game/rules';
import { resolveBoardTheme, type BoardThemeId, type DiceStyleId } from '../game/themes';
import {
    normalizeTokenStyleId,
    resolveMatchSeatTokenKind,
    type HumanGenderMode,
    type ResolvedTokenKind,
    type TokenStyleId,
} from '../game/tokens';
import { getTokenDisplayBadge } from '../game/tokenCanvasPreview';
import { ensureEquippedUnlocked } from '../sdk/progression';
import { preloadInterstitialAd, showInterstitialAd, showRewardedAd } from '../sdk/adService';

export type Phase = 'loading' | 'menu' | 'setup' | 'playing';
export type ModalId =
    | null
    | 'settings'
    | 'music'
    | 'howto'
    | 'invite'
    | 'multiplayer'
    | 'tournament'
    | 'history'
    | 'missions'
    | 'mic'
    | `wish:${number}`
    | `profile:${number}`;

export type MicPermissionState = 'unknown' | 'prompt' | 'checking' | 'granted' | 'denied' | 'unsupported';

export type CaptureWarningMode = 'first3' | 'always' | 'off';

export interface Settings {
    rotate: boolean;
    tilt: number; // camera elevation in degrees, 20 (low) .. 90 (top view)
    sound: boolean;
    music: boolean;
    aiMute: boolean; // Mute AI talking/speech only
    bgmTrack: string; // bundled MP3 soundtrack id
    bg: number; // 0..16 background arena
    boardTheme: BoardThemeId;
    diceStyle: DiceStyleId;
    tokenStyle: TokenStyleId;
    humanGenderMode: HumanGenderMode;
    lang: string;
    songName: string | null;
    timerEnabled: boolean; // Turn timer optional
    timerSec: 60 | 90 | 120; // 60s, 90s, 120s
    captureWarningMode: CaptureWarningMode;
}

export interface PlayerCfg {
    name: string;
    ai: boolean;
    avatar: string;
    wish: [number, number] | null;
    personality?: AIPersonality;
    gender?: 'male' | 'female';
}

export interface Popup {
    kind: 'lucky' | 'penalty' | 'info';
    title: string;
    sub: string;
}

export interface RankRow {
    idx: number;
    pct: number;
    captures?: number;
    timesCaptured?: number;
    penalties?: number;
    rank?: number;
    purse?: number;
}

export interface GulPrompt {
    p: number;
    tokenIndex: number;
    dieIndex: number;
    value: number;
}

export interface TokenCelebrationState {
    id: number;
    seatIdx: number;
    playerName: string;
    colorHex: string;
    charId: ResolvedTokenKind;
    gender: 'girl' | 'boy';
    kind: 'center_home' | 'victory';
    tokenEmoji: string;
    tokenTitle: string;
    until: number;
}

export interface AppState {
    phase: Phase;
    loadProgress: number;
    paused: boolean;
    settings: Settings;
    players: PlayerCfg[]; // indexed by colour: 0 red, 1 green, 2 yellow, 3 blue
    mode: 4 | 2;
    gender: 'male' | 'female';
    gameId: number;
    modal: ModalId;
    // live game info (written by the Pixi scene)
    progress: number[];
    active: boolean[];
    current: number;
    popup: Popup | null;
    result: RankRow[] | null;
    matchOver: boolean;
    winner: number | null;
    winAnimationCompleted: boolean;
    matchStartedAt: number | null;
    matchDurationSec: number | null;
    wishNums: [number, number] | null;
    wishUsable: boolean;
    wishRollsRemaining: number;
    wishConsumedThisMatch: boolean;
    pauseReason: 'manual' | 'ad' | null;
    saveTokenPrompt: { seat: number; tokenIndex: number; attackerSeat: number; expiresAt: number } | null;
    fullscreen: boolean;
    landscape: boolean;
    turnSecondsLeft: number;
    turnTotalSec: number;
    timerActive: boolean;
    isWaitingRoll: boolean;
    gulPrompt: GulPrompt | null;
    activeSpeechBalloon: { idx: number; text: string } | null;
    speakingSeat: number | null;
    mutedSeats: number[];
    captureNotice: string | null;
    skipCapturePrompt: { seat?: number; message: string; requireAd?: boolean; usesRemaining?: number } | null;
    penaltySaveUsedThisMatch: number[];
    rivalry: RivalryState | null;
    grudges: (GrudgeEntry | null)[];
    rivalryBanner: {
        id: number;
        kind: RivalryCalloutKind;
        icon: string;
        title: string;
        message: string;
        targetSeat: number;
        actorSeat: number;
        leaderPct: number;
        until: number;
    } | null;
    tokenCelebration: TokenCelebrationState | null;
    localReactions: Record<number, { seatIndex: number; emoji: string; until: number; key: number }>;
    chatOpen: boolean;
    nameplateBounds: NameplateBound[];
    adBannerBound: AdBannerBound | null;
    micPermission: MicPermissionState;
    micDeviceLabel: string | null;
    micError: string | null;
    micPromptDismissed: boolean;
}

const DEFAULT_SETTINGS: Settings = {
    rotate: true,
    tilt: 55,
    sound: true,
    music: true,
    aiMute: false,
    bgmTrack: 'afro-reggaeton',
    bg: 0,
    boardTheme: 'classic',
    diceStyle: 'classic',
    tokenStyle: 'default',
    humanGenderMode: 'auto',
    lang: 'en',
    songName: null,
    timerEnabled: true,
    timerSec: 90,
    captureWarningMode: 'first3',
};

export function shouldShowCaptureWarning(mode: CaptureWarningMode | undefined, matchCount: number): boolean {
    const effectiveMode = mode || 'first3';
    if (effectiveMode === 'always') return true;
    if (effectiveMode === 'off') return false;
    return matchCount <= 3;
}

function loadSettings(): Settings {
    try {
        const raw = readLocal();
        if (raw) {
            const parsed = JSON.parse(raw);
            const loaded: Settings = {
                ...DEFAULT_SETTINGS,
                ...parsed,
                boardTheme: resolveBoardTheme(parsed.boardTheme).id,
                tokenStyle: normalizeTokenStyleId(parsed.tokenStyle),
                humanGenderMode:
                    parsed.humanGenderMode === 'girl' || parsed.humanGenderMode === 'boy' || parsed.humanGenderMode === 'auto'
                        ? parsed.humanGenderMode
                        : DEFAULT_SETTINGS.humanGenderMode,
                bgmTrack: typeof parsed.bgmTrack === 'string' && parsed.bgmTrack ? parsed.bgmTrack : DEFAULT_SETTINGS.bgmTrack,
                songName: null,
            };
            ensureEquippedUnlocked({
                tokenStyle: loaded.tokenStyle,
                bg: loaded.bg,
                boardTheme: loaded.boardTheme,
                diceStyle: loaded.diceStyle,
            });
            return loaded;
        }
    } catch {
        /* unreadable/corrupt save: use defaults */
    }
    return DEFAULT_SETTINGS;
}

export const DEFAULT_PLAYERS: PlayerCfg[] = [
    { name: 'Shahbaz', ai: false, avatar: '🤴', wish: null, personality: 'Strategist', gender: 'male' },
    { name: 'Mughal', ai: true, avatar: '🦁', wish: null, personality: 'Confidante', gender: 'male' },
    { name: 'Zoi', ai: true, avatar: '🌟', wish: null, personality: 'Rival', gender: 'female' },
    { name: 'Kajal', ai: true, avatar: '💎', wish: null, personality: 'Rideordie', gender: 'female' },
];

let state: AppState = {
    phase: 'loading',
    loadProgress: 0,
    paused: false,
    settings: loadSettings(),
    players: DEFAULT_PLAYERS.map((p) => ({ ...p })),
    mode: 4,
    gender: 'male',
    gameId: 0,
    modal: null,
    progress: [0, 0, 0, 0],
    active: [true, true, true, true],
    current: 0,
    popup: null,
    result: null,
    matchOver: false,
    winner: null,
    winAnimationCompleted: false,
    matchStartedAt: null,
    matchDurationSec: null,
    wishNums: null,
    wishUsable: false,
    wishRollsRemaining: 0,
    wishConsumedThisMatch: false,
    pauseReason: null,
    saveTokenPrompt: null,
    fullscreen: false,
    landscape: false,
    turnSecondsLeft: 90,
    turnTotalSec: 90,
    timerActive: false,
    isWaitingRoll: false,
    gulPrompt: null,
    activeSpeechBalloon: null,
    speakingSeat: null,
    mutedSeats: [],
    captureNotice: null,
    skipCapturePrompt: null,
    penaltySaveUsedThisMatch: [0, 0, 0, 0],
    rivalry: null,
    grudges: createEmptyGrudges(),
    rivalryBanner: null,
    tokenCelebration: null,
    localReactions: {},
    chatOpen: false,
    nameplateBounds: [],
    adBannerBound: null,
    micPermission: 'unknown',
    micDeviceLabel: null,
    micError: null,
    micPromptDismissed: false,
};

export interface SceneTurnHandlers {
    onGulDecision?: (decision: 'gul' | 'pass') => void;
    onSkipCaptureDecision?: (decision: 'continue' | 'back' | 'save_ad') => void;
    onSaveTokenDecision?: (decision: 'save' | 'capture') => void;
    onToast?: (msg: string, level?: 'info' | 'warn') => void;
}

let sceneTurnHandlers: SceneTurnHandlers = {};

const listeners = new Set<() => void>();

export const store = {
    get: () => state,
    subscribe(cb: () => void) {
        listeners.add(cb);
        return () => {
            listeners.delete(cb);
        };
    },
    patch(p: Partial<AppState>) {
        state = { ...state, ...p };
        listeners.forEach((l) => l());
    },
    patchSettings(p: Partial<Settings>) {
        state = { ...state, settings: { ...state.settings, ...p } };
        write(JSON.stringify(state.settings));
        listeners.forEach((l) => l());
    },
    patchPlayer(i: number, p: Partial<PlayerCfg>) {
        const players = state.players.map((pl, k) => (k === i ? { ...pl, ...p } : pl));
        state = { ...state, players };
        listeners.forEach((l) => l());
    },
    registerSceneTurnHandlers(handlers: SceneTurnHandlers) {
        sceneTurnHandlers = { ...sceneTurnHandlers, ...handlers };
    },
    clearSceneTurnHandlers() {
        sceneTurnHandlers = {};
    },
    pauseLocalMatch() {
        void preloadInterstitialAd('timer_resume');
        store.patch({ paused: true, pauseReason: 'manual' });
    },
    resumeLocalMatch(onResumed?: () => void) {
        const finish = () => {
            store.patch({ paused: false, pauseReason: null });
            onResumed?.();
        };
        showInterstitialAd({
            placement: 'timer_resume',
            title: 'Resuming Match',
            rewardLabel: 'Your match resumes immediately after this brief break',
            respectGracePeriod: true,
            onAdComplete: finish,
            onAdError: finish,
        });
    },
    confirmGulChoice(decision: 'gul' | 'pass') {
        const handler = sceneTurnHandlers.onGulDecision;
        sceneTurnHandlers.onGulDecision = undefined;
        store.patch({ gulPrompt: null });
        handler?.(decision);
    },
    resolveSaveToken(decision: 'save' | 'capture') {
        const handler = sceneTurnHandlers.onSaveTokenDecision;
        sceneTurnHandlers.onSaveTokenDecision = undefined;
        store.patch({ saveTokenPrompt: null });
        handler?.(decision);
    },
    watchSaveTokenAd() {
        showRewardedAd({
            placement: 'save_token',
            title: 'Shield Your Token',
            rewardLabel: 'Complete video to protect this token (1x per match)',
            onAdComplete: () => store.resolveSaveToken('save'),
            onAdError: () => store.resolveSaveToken('capture'),
        });
    },
    resolvePenaltySave(choice: 'save_ad' | 'continue' | 'back') {
        const prompt = state.skipCapturePrompt;
        const finish = (decision: 'save_ad' | 'continue' | 'back') => {
            const handler = sceneTurnHandlers.onSkipCaptureDecision;
            sceneTurnHandlers.onSkipCaptureDecision = undefined;
            if (decision === 'save_ad') {
                const seat = typeof prompt?.seat === 'number' ? prompt.seat : state.current;
                const nextCounts = [...state.penaltySaveUsedThisMatch];
                nextCounts[seat] = Math.min(2, (nextCounts[seat] ?? 0) + 1);
                store.patch({
                    penaltySaveUsedThisMatch: nextCounts,
                    skipCapturePrompt: null,
                });
            } else {
                store.patch({ skipCapturePrompt: null });
            }
            handler?.(decision);
        };

        if (choice === 'save_ad') {
            showRewardedAd({
                placement: 'penalty_save',
                title: 'Save Yourself From Penalty',
                rewardLabel: 'Watch ad to save yourself from penalty and pick another token',
                onAdComplete: () => finish('save_ad'),
                onAdError: (reason) => {
                    sceneTurnHandlers.onToast?.(
                        reason || 'Watch full ad to save yourself from penalty',
                        'warn',
                    );
                },
            });
            return;
        }

        finish(choice);
    },
    setWinAnimationCompleted(completed: boolean) {
        if (state.winAnimationCompleted === completed) return;
        store.patch({ winAnimationCompleted: completed });
    },
    setSpeakingSeat(seat: number | null) {
        if (state.speakingSeat === seat) return;
        store.patch({ speakingSeat: seat });
    },
    toggleSeatMute(seat: number) {
        if (seat < 0 || seat > 3) return;
        const exists = state.mutedSeats.includes(seat);
        const nextMuted = exists
            ? state.mutedSeats.filter((s) => s !== seat)
            : [...state.mutedSeats, seat];
        store.patch({
            mutedSeats: nextMuted,
            speakingSeat: !exists && state.speakingSeat === seat ? null : state.speakingSeat,
        });
    },
    setSeatMuted(seat: number, muted: boolean) {
        if (seat < 0 || seat > 3) return;
        const exists = state.mutedSeats.includes(seat);
        if (exists === muted) return;
        const nextMuted = muted
            ? [...state.mutedSeats, seat]
            : state.mutedSeats.filter((s) => s !== seat);
        store.patch({
            mutedSeats: nextMuted,
            speakingSeat: muted && state.speakingSeat === seat ? null : state.speakingSeat,
        });
    },
    triggerTokenCelebration(seatIdx: number, kind: 'center_home' | 'victory') {
        const s = ((seatIdx % 4) + 4) % 4;
        const pl = state.players[s] || DEFAULT_PLAYERS[s];
        const charId = resolveMatchSeatTokenKind(
            state.settings.tokenStyle,
            s,
            state.players.map((p) => !!p.ai),
            state.gameId,
        );
        const rawGenderMode = state.settings.humanGenderMode || 'auto';
        const seatGender = resolveSeatGender(s);
        const gender: 'girl' | 'boy' =
            rawGenderMode === 'girl' || rawGenderMode === 'boy'
                ? rawGenderMode
                : seatGender === 'female'
                    ? 'girl'
                    : 'boy';
        const badge = getTokenDisplayBadge(charId);
        const colorNum = COLORS[s] ?? 0xfacc15;
        const colorHex = `#${colorNum.toString(16).padStart(6, '0')}`;
        const rawName = (pl?.name || '').replace(/\s*#[a-zA-Z0-9_-]+$/, '').trim();
        const seatFallbacks = ['Red', 'Green', 'Yellow', 'Cyan'];
        const playerName = rawName || seatFallbacks[s] || 'Player';
        const durationMs = kind === 'victory' ? 4000 : 2200;
        store.patch({
            tokenCelebration: {
                id: Date.now() + s,
                seatIdx: s,
                playerName,
                colorHex,
                charId,
                gender,
                kind,
                tokenEmoji: badge.emoji,
                tokenTitle: badge.title,
                until: Date.now() + durationMs,
            },
        });
    },
    clearTokenCelebration() {
        if (!state.tokenCelebration) return;
        store.patch({ tokenCelebration: null });
    },
};

export function useStore<T>(selector: (s: AppState) => T): T {
    return useSyncExternalStore(store.subscribe, () => selector(state));
}

function resolveSeatGender(seatIdx: number): 'male' | 'female' {
    const safeSeat = ((seatIdx % 4) + 4) % 4;
    const pl = state.players[safeSeat];
    if (pl?.gender === 'male' || pl?.gender === 'female') return pl.gender;
    if (pl?.avatar === '👸') return 'female';
    if (pl?.avatar === '🤴') return 'male';
    return DEFAULT_PLAYERS[safeSeat]?.gender || state.gender || 'male';
}

export async function playLocalAiDialogue(
    event: BanterEvent,
    seatIdx: number,
    vars?: Record<string, string>,
): Promise<void> {
    const safeSeat = ((seatIdx % 4) + 4) % 4;
    const lang = state.settings.lang || 'en';
    const gender = resolveSeatGender(safeSeat);
    const { text, alt } = getAILineWithIndex(event, lang, safeSeat, vars, undefined, gender);
    if (!text) return;
    const { speak } = await import('../game/sfx');
    await speak({ text, altText: alt, altLang: 'hi', lang, player: safeSeat, gender });
}

export async function playSyncedAiDialogue(
    event: BanterEvent,
    seatIdx: number,
    lineIdx: number,
    vars?: Record<string, string>,
): Promise<void> {
    const safeSeat = ((seatIdx % 4) + 4) % 4;
    const lang = state.settings.lang || 'en';
    const gender = resolveSeatGender(safeSeat);
    const { text, alt } = getAILineWithIndex(event, lang, safeSeat, vars, lineIdx, gender);
    if (!text) return;
    const { speak } = await import('../game/sfx');
    await speak({ text, altText: alt, altLang: 'hi', lang, player: safeSeat, gender });
}

/**
 * Merge in the host-backed settings once the SDK is ready (the initial state
 * read only the synchronous browser copy). Runs before React mounts, so the
 * first paint already reflects the player's real settings.
 */
export async function hydrateSettings(): Promise<void> {
    const raw = await readDevice();
    if (!raw) return;
    try {
        const saved = JSON.parse(raw) as Partial<Settings>;
        state = {
            ...state,
            settings: {
                ...state.settings,
                ...saved,
                boardTheme: resolveBoardTheme(saved.boardTheme ?? state.settings.boardTheme).id,
                tokenStyle: normalizeTokenStyleId(saved.tokenStyle ?? state.settings.tokenStyle),
                humanGenderMode:
                    saved.humanGenderMode === 'girl' || saved.humanGenderMode === 'boy' || saved.humanGenderMode === 'auto'
                        ? saved.humanGenderMode
                        : state.settings.humanGenderMode,
                songName: state.settings.songName,
            },
        };
        ensureEquippedUnlocked({
            tokenStyle: state.settings.tokenStyle,
            bg: state.settings.bg,
            boardTheme: state.settings.boardTheme,
            diceStyle: state.settings.diceStyle,
        });
        listeners.forEach((l) => l());
    } catch {
        /* corrupt host save: keep what we already have */
    }
}
