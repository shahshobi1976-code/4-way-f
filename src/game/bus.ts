import type { RivalryCalloutKind } from './banter';
import type { AbandonedPairCapture } from './rules';
import {
    DEV_UI_SCALE_OPTIONS,
    computeReadableMinimums,
    formatDevUiScaleReadout,
    formatUiScaleFactor,
    isDevUiScaleFallback1x,
    setDevUiScaleFallback1x,
    type DevEffectiveUiScaleInfo,
    type DevUiScaleOption,
    type DevUiScaleSetting,
    type DevUiScaleSurfaceKind,
} from './devUiScale';
export {
    DEV_UI_SCALE_OPTIONS,
    formatDevUiScaleReadout,
    formatUiScaleFactor,
    isDevUiScaleFallback1x,
    setDevUiScaleFallback1x,
    type DevEffectiveUiScaleInfo,
    type DevUiScaleOption,
    type DevUiScaleSetting,
    type DevUiScaleSurfaceKind,
};

export interface NameplateBound {
    seatIdx: number;
    x: number;
    y: number;
    w: number;
    h: number;
    angleDeg: number;
}

export interface AdBannerBound {
    x: number;
    y: number;
    w: number;
    h: number;
    visible: boolean;
}

// Channel between React UI, Multiplayer Client, and running Pixi scene
export const bus: {
    /** Post a chat line as a player (typed message, reaction, quick phrase). */
    chat?: (idx: number, text: string, opts?: { voice?: boolean }) => void;
    /** Use the current human player's pre-set lucky wish for this roll. */
    wish?: () => void;
    /** Set or update a player's Wish in-game (resets 4-roll delay; allowed until 1x match use). */
    setWishInGame?: (seat: number, wish: [number, number] | null) => void;
    /** Trigger dice roll for current player. */
    roll?: () => void;
    /** Remote player rolled dice event */
    onRemoteDiceRolled?: (p: number, dice: [number, number], lucky: boolean, streakForfeited: boolean) => void;
    /** Remote player moved pawn event */
    onRemotePawnMoved?: (p: number, dieIndex: number, tokenIndex: number, to: number, captures: { p: number; t: number }[], reachedHome: boolean, passed?: boolean) => void;
    /** Remote turn change event */
    onRemoteTurnChanged?: (currentTurn: number, extraTurn: boolean) => void;
    /** Remote penalty applied event */
    onRemotePenaltyApplied?: (p: number, tokenIndices: number[], penalties: number) => void;
    /** Remote abandoned contested pair auto-capture event (no enemy credit or bonus turn) */
    onRemoteAbandonedPairCaptured?: (p: number, captures: AbandonedPairCapture[]) => void;
    /** Player decision for Gul or Pass prompt */
    onGulDecision?: (decision: 'gul' | 'pass') => void;
    /** Player decision for Skip Capture confirmation prompt */
    onSkipCaptureDecision?: (decision: 'continue' | 'back' | 'save_ad') => void;
    /** Player decision for 1x/match Save Token (Watch Ad) on capture */
    onSaveTokenDecision?: (decision: 'save' | 'capture') => void;
    /** Remote game over event */
    onRemoteGameOver?: (winner: number, rankings: any[]) => void;
    /** Authoritative room state sync event (reconnect or recovery) */
    onRoomStateSynced?: (state: any) => void;
    /** Open Private Whisper composer targeted at specific seat(s) */
    openWhisperModal?: (preselectSeats?: number[]) => void;
    /** Remote server-synced AI banter line event */
    onRemoteAiBanter?: (data: {
        seatIndex: number;
        event: string;
        personality: string;
        lineIdx: number;
        vars?: Record<string, string>;
    }) => void;
    /** Trigger floating emoji reaction burst on a player's nameplate. */
    react?: (idx: number, emoji: string) => void;
    /** Remote emoji reaction received from multiplayer server. */
    onRemoteReaction?: (idx: number, emoji: string) => void;
    /** Speech playback started for a seat (used to sync nameplate speech bubble). */
    onSpeechStart?: (idx: number, text: string, durationMs?: number) => void;
    /** Speech playback ended or cancelled. */
    onSpeechEnd?: (idx: number) => void;
    /** Authoritative server-synced rivalry event (dethrone alert, leader hit, or grudge hit) */
    onRemoteRivalryEvent?: (data: {
        kind: RivalryCalloutKind;
        actorSeat: number;
        targetSeat: number;
        leaderPct: number;
        lineIdx?: number;
    }) => void;
} = {};

import type { ActiveDemoLessonId } from './demoLessonData';
import type { DemoPlaylistRange } from './demoPlaylist';

export type DevPixiPopupTestKind =
    | 'pause'
    | 'gul'
    | 'skip_warn'
    | 'skip_save_ad'
    | 'skip_save_free'
    | 'save_token_ad'
    | 'save_token_free'
    | 'howto_modal'
    | 'history_modal'
    | 'missions_modal'
    | 'privacy_modal'
    | 'settings_modal'
    | 'settings_tour'
    | 'music_modal'
    | 'demo_howto_basics'
    | 'demo_rule_exit_double6'
    | 'demo_rule_capture_bonus'
    | 'demo_rule_poora_total'
    | 'demo_rule_safe_squares'
    | 'demo_rule_pairs_stacks'
    | 'demo_rule_abandoned_pair'
    | 'demo_rule_capture_quota_penalty'
    | 'demo_rule_save_your_token'
    | 'demo_rule_gul_or_pass'
    | 'demo_rule_lucky7_and_wish'
    | 'demo_rule_colored_path_win'
    | 'demo_rule_rivalry'
    | 'demo_rule_turn_timer'
    | 'demo_strat_safe_opening'
    | 'demo_strat_two_dice_poora'
    | 'demo_strat_captures_targets'
    | 'demo_strat_defence_stacks'
    | 'demo_strat_leader_dethrone'
    | 'demo_strat_penalty_purpose'
    | 'demo_strat_lucky7_wish'
    | 'demo_strat_endgame_gul'
    | 'demo_strat_timer_guide_t20'
    | 'demo_play_all'
    | 'capture_notice'
    | 'toast_notice'
    | 'offline_notice'
    | 'rivalry_banner';

export function isModalDevPixiPopupTest(kind: DevPixiPopupTestKind | null | undefined): boolean {
    return (
        kind === 'pause' ||
        kind === 'gul' ||
        kind === 'skip_warn' ||
        kind === 'skip_save_ad' ||
        kind === 'skip_save_free' ||
        kind === 'save_token_ad' ||
        kind === 'save_token_free' ||
        kind === 'howto_modal' ||
        kind === 'history_modal' ||
        kind === 'missions_modal' ||
        kind === 'privacy_modal' ||
        kind === 'settings_modal' ||
        kind === 'settings_tour' ||
        kind === 'music_modal' ||
        kind === 'demo_howto_basics' ||
        kind === 'demo_rule_exit_double6' ||
        kind === 'demo_rule_capture_bonus' ||
        kind === 'demo_rule_poora_total' ||
        kind === 'demo_rule_safe_squares' ||
        kind === 'demo_rule_pairs_stacks' ||
        kind === 'demo_rule_abandoned_pair' ||
        kind === 'demo_rule_capture_quota_penalty' ||
        kind === 'demo_rule_save_your_token' ||
        kind === 'demo_rule_gul_or_pass' ||
        kind === 'demo_rule_lucky7_and_wish' ||
        kind === 'demo_rule_colored_path_win' ||
        kind === 'demo_rule_rivalry' ||
        kind === 'demo_rule_turn_timer' ||
        kind === 'demo_strat_safe_opening' ||
        kind === 'demo_strat_two_dice_poora' ||
        kind === 'demo_strat_captures_targets' ||
        kind === 'demo_strat_defence_stacks' ||
        kind === 'demo_strat_leader_dethrone' ||
        kind === 'demo_strat_penalty_purpose' ||
        kind === 'demo_strat_lucky7_wish' ||
        kind === 'demo_strat_endgame_gul' ||
        kind === 'demo_strat_timer_guide_t20' ||
        kind === 'demo_play_all'
    );
}

let devPixiPopupTestKind: DevPixiPopupTestKind | null = null;
const devPixiPopupListeners = new Set<() => void>();

export function getDevPixiPopupTest(): DevPixiPopupTestKind | null {
    return devPixiPopupTestKind;
}

export function setDevPixiPopupTest(kind: DevPixiPopupTestKind | null): void {
    if (devPixiPopupTestKind === kind) return;
    devPixiPopupTestKind = kind;
    if (devLessonReadyKind !== kind) {
        devLessonReadyKind = null;
        devLessonReadyListeners.forEach((cb) => cb());
    }
    devPixiPopupListeners.forEach((cb) => cb());
}

export function subscribeDevPixiPopupTest(cb: () => void): () => void {
    devPixiPopupListeners.add(cb);
    return () => {
        devPixiPopupListeners.delete(cb);
    };
}

let devHowToCardIndex = 0;
const devHowToCardListeners = new Set<() => void>();

export function getDevHowToCardIndex(): number {
    return devHowToCardIndex;
}

export function setDevHowToCardIndex(index: number): void {
    const clamped = Math.max(0, Math.min(19, Math.round(index)));
    if (devHowToCardIndex === clamped) return;
    devHowToCardIndex = clamped;
    devHowToCardListeners.forEach((cb) => cb());
}

export function subscribeDevHowToCardIndex(cb: () => void): () => void {
    devHowToCardListeners.add(cb);
    return () => {
        devHowToCardListeners.delete(cb);
    };
}

let devSettingsTourStep = 0;
const devSettingsTourStepListeners = new Set<() => void>();

export function getDevSettingsTourStep(): number {
    return devSettingsTourStep;
}

export function setDevSettingsTourStep(index: number): void {
    const clamped = Math.max(0, Math.round(index));
    if (devSettingsTourStep === clamped) return;
    devSettingsTourStep = clamped;
    devSettingsTourStepListeners.forEach((cb) => cb());
}

export function subscribeDevSettingsTourStep(cb: () => void): () => void {
    devSettingsTourStepListeners.add(cb);
    return () => {
        devSettingsTourStepListeners.delete(cb);
    };
}

let devSettingsTourEndStep: number | null = null;

export function getDevSettingsTourEndStep(): number | null {
    return devSettingsTourEndStep;
}

export function setDevSettingsTourEndStep(index: number | null): void {
    devSettingsTourEndStep =
        typeof index === 'number' && Number.isFinite(index) ? Math.max(0, Math.round(index)) : null;
}

let devLessonReadyKind: DevPixiPopupTestKind | null = null;
const devLessonReadyListeners = new Set<() => void>();

export function getDevLessonReady(): DevPixiPopupTestKind | null {
    return devLessonReadyKind;
}

export function setDevLessonReady(kind: DevPixiPopupTestKind | null): void {
    if (devLessonReadyKind === kind) return;
    devLessonReadyKind = kind;
    devLessonReadyListeners.forEach((cb) => cb());
}

export function subscribeDevLessonReady(cb: () => void): () => void {
    devLessonReadyListeners.add(cb);
    return () => {
        devLessonReadyListeners.delete(cb);
    };
}

let devAutoPlayHeld = false;
const devAutoPlayHoldListeners = new Set<() => void>();

export function isDevAutoPlayHeld(): boolean {
    return devAutoPlayHeld;
}

export function setDevAutoPlayHold(held: boolean): void {
    if (devAutoPlayHeld === held) return;
    devAutoPlayHeld = held;
    devAutoPlayHoldListeners.forEach((cb) => cb());
}

export function subscribeDevAutoPlayHold(cb: () => void): () => void {
    devAutoPlayHoldListeners.add(cb);
    return () => {
        devAutoPlayHoldListeners.delete(cb);
    };
}

let pendingDemoHowToAutoPlay = false;

export function requestDemoAutoPlayHowTo(): void {
    pendingDemoHowToAutoPlay = true;
}

export function consumeDemoAutoPlayHowTo(): boolean {
    const val = pendingDemoHowToAutoPlay;
    pendingDemoHowToAutoPlay = false;
    return val;
}

export type DevHowToAutoPlaySpeed = 'slow' | 'normal' | 'fast';
export type DevHowToAutoPlayMode = 'off' | 'playing' | 'paused';

export interface DevHowToAutoPlayState {
    enabled: boolean;
    speed: DevHowToAutoPlaySpeed;
    runId: number;
}

let devHowToAutoPlayState: DevHowToAutoPlayState = {
    enabled: false,
    speed: 'normal',
    runId: 0,
};
const devHowToAutoPlayListeners = new Set<() => void>();

let devHowToAutoPlayMode: DevHowToAutoPlayMode = 'off';
const devHowToAutoPlayModeListeners = new Set<() => void>();
const devHowToAutoPlayResumeListeners = new Set<() => void>();

export function getDevHowToAutoPlayMode(): DevHowToAutoPlayMode {
    return devHowToAutoPlayMode;
}

export function setDevHowToAutoPlayMode(mode: DevHowToAutoPlayMode): void {
    if (devHowToAutoPlayMode === mode) return;
    devHowToAutoPlayMode = mode;
    devHowToAutoPlayModeListeners.forEach((cb) => cb());
}

export function subscribeDevHowToAutoPlayMode(cb: () => void): () => void {
    devHowToAutoPlayModeListeners.add(cb);
    return () => {
        devHowToAutoPlayModeListeners.delete(cb);
    };
}

export function triggerDevAutoPlayResume(): void {
    devHowToAutoPlayResumeListeners.forEach((cb) => cb());
}

export function subscribeDevHowToAutoPlayResume(cb: () => void): () => void {
    devHowToAutoPlayResumeListeners.add(cb);
    return () => {
        devHowToAutoPlayResumeListeners.delete(cb);
    };
}

export function getDevHowToAutoPlay(): DevHowToAutoPlayState {
    return devHowToAutoPlayState;
}

export function setDevHowToAutoPlay(
    next: Partial<DevHowToAutoPlayState> & { restart?: boolean },
): void {
    const enabled = next.enabled ?? devHowToAutoPlayState.enabled;
    const speed = next.speed ?? devHowToAutoPlayState.speed;
    const bumpRun = next.restart ? devHowToAutoPlayState.runId + 1 : devHowToAutoPlayState.runId;
    if (!enabled && devHowToAutoPlayMode !== 'off') {
        devHowToAutoPlayMode = 'off';
        devHowToAutoPlayModeListeners.forEach((cb) => cb());
    }
    if (
        enabled === devHowToAutoPlayState.enabled &&
        speed === devHowToAutoPlayState.speed &&
        bumpRun === devHowToAutoPlayState.runId
    ) {
        return;
    }
    devHowToAutoPlayState = { enabled, speed, runId: bumpRun };
    devHowToAutoPlayListeners.forEach((cb) => cb());
}

export function subscribeDevHowToAutoPlay(cb: () => void): () => void {
    devHowToAutoPlayListeners.add(cb);
    return () => {
        devHowToAutoPlayListeners.delete(cb);
    };
}

export interface DevRecorderStateSnapshot {
    recording: boolean;
    benchmarking: string | null;
    elapsedSec: number;
    presetId: DevRecordPresetId;
    slowWarning: { message: string; suggestion?: string | null } | null;
    errorMsg: string | null;
}

export interface DevRecorderBridge {
    startRecording: (opts?: {
        filenameTag?: string;
        lessonMode?: boolean;
        maxDurationSec?: number | null;
    }) => Promise<boolean>;
    stopRecording: (opts?: { userAction?: boolean }) => void;
    stopRecordingAndWait: (opts?: { userAction?: boolean }) => Promise<boolean>;
    runFpsBenchmark?: () => Promise<void>;
    getState: () => DevRecorderStateSnapshot;
}

let devRecorderBridge: DevRecorderBridge | null = null;
const devRecorderStateListeners = new Set<() => void>();

export function registerDevRecorderBridge(bridge: DevRecorderBridge | null): void {
    devRecorderBridge = bridge;
    devRecorderStateListeners.forEach((cb) => cb());
}

export function getDevRecorderBridge(): DevRecorderBridge | null {
    return devRecorderBridge;
}

export function notifyDevRecorderStateChange(): void {
    devRecorderStateListeners.forEach((cb) => cb());
}

export function subscribeDevRecorderState(cb: () => void): () => void {
    devRecorderStateListeners.add(cb);
    return () => {
        devRecorderStateListeners.delete(cb);
    };
}

export interface DevRecordingModeState {
    active: boolean;
    width: number;
    height: number;
    resolution: number;
    landscape: boolean;
}

let devRecordingModeState: DevRecordingModeState = {
    active: false,
    width: 1280,
    height: 720,
    resolution: 1,
    landscape: true,
};
const devRecordingModeListeners = new Set<() => void>();

export function getDevRecordingMode(): DevRecordingModeState {
    return devRecordingModeState;
}

export function setDevRecordingMode(next: Partial<DevRecordingModeState>): void {
    const active = next.active ?? devRecordingModeState.active;
    const width = next.width ?? devRecordingModeState.width;
    const height = next.height ?? devRecordingModeState.height;
    const resolution = next.resolution ?? devRecordingModeState.resolution;
    const landscape = next.landscape ?? devRecordingModeState.landscape;
    if (
        active === devRecordingModeState.active &&
        width === devRecordingModeState.width &&
        height === devRecordingModeState.height &&
        resolution === devRecordingModeState.resolution &&
        landscape === devRecordingModeState.landscape
    ) {
        return;
    }
    devRecordingModeState = { active, width, height, resolution, landscape };
    if (!active && devCoachLessonActiveIds.size === 0 && devEffectiveUiScaleState.active) {
        setDevEffectiveUiScale({
            setting: devUiScaleSetting,
            scale: 1,
            active: false,
            surfaceKind: null,
        });
    } else {
        devEffectiveUiScaleListeners.forEach((cb) => {
            try { cb(); } catch {}
        });
    }
    devRecordingModeListeners.forEach((cb) => cb());
}

export function subscribeDevRecordingMode(cb: () => void): () => void {
    devRecordingModeListeners.add(cb);
    return () => {
        devRecordingModeListeners.delete(cb);
    };
}

export interface DevRecordingSurface {
    id: symbol;
    canvas: HTMLCanvasElement;
    renderFrame: () => void;
}

const devRecordingSurfaces: DevRecordingSurface[] = [];
let devRecordingRenderHook: (() => void) | null = null;
let devPostRenderHook: ((nowMs: number) => void) | null = null;

export function registerDevRecordingSurface(
    canvas: HTMLCanvasElement,
    renderFrame: () => void,
): () => void {
    const id = Symbol('devRecordingSurface');
    devRecordingSurfaces.push({ id, canvas, renderFrame });
    devRecordingRenderHook = renderFrame;
    return () => {
        const idx = devRecordingSurfaces.findIndex((s) => s.id === id);
        if (idx >= 0) devRecordingSurfaces.splice(idx, 1);
        const top = devRecordingSurfaces[devRecordingSurfaces.length - 1];
        devRecordingRenderHook = top ? top.renderFrame : null;
    };
}

export function isTopDevRecordingSurface(canvas: HTMLCanvasElement | null | undefined): boolean {
    if (!canvas || devRecordingSurfaces.length === 0) return true;
    return devRecordingSurfaces[devRecordingSurfaces.length - 1].canvas === canvas;
}

export function getActiveDevRecordingCanvas(): HTMLCanvasElement | null {
    for (let i = devRecordingSurfaces.length - 1; i >= 0; i--) {
        const c = devRecordingSurfaces[i].canvas;
        if (c && c.isConnected) return c;
    }
    if (typeof document === 'undefined') return null;
    const all = document.querySelectorAll('canvas[data-pixi-canvas="1"]');
    if (all.length > 0) return all[all.length - 1] as HTMLCanvasElement;
    return document.querySelector('canvas') as HTMLCanvasElement | null;
}

export function setDevRecordingRenderHook(fn: (() => void) | null): void {
    devRecordingRenderHook = fn;
}

export function triggerDevRecordingRenderFrame(): void {
    try {
        const top = devRecordingSurfaces[devRecordingSurfaces.length - 1];
        if (top) {
            top.renderFrame();
            return;
        }
        devRecordingRenderHook?.();
    } catch {
        // Ignore teardown races
    }
}

export function setDevPostRenderHook(fn: ((nowMs: number) => void) | null): void {
    devPostRenderHook = fn;
}

export function notifyDevPostRender(nowMs: number): void {
    try {
        devPostRenderHook?.(nowMs);
    } catch {
        // Ignore teardown races
    }
}

export type DevRecordPresetId = 'high' | 'balanced' | 'light';

export interface DevRecordPresetConfig {
    id: DevRecordPresetId;
    name: string;
    targetFps: number;
    videoBitsPerSecond: number;
    resolution: number;
    outWidth: (landscape: boolean) => number;
    outHeight: (landscape: boolean) => number;
    stageWidth: (landscape: boolean) => number;
    stageHeight: (landscape: boolean) => number;
    describe: (landscape: boolean) => string;
}

export const DEV_RECORD_PRESETS: DevRecordPresetConfig[] = [
    {
        id: 'high',
        name: 'High',
        targetFps: 30,
        videoBitsPerSecond: 4_000_000,
        resolution: 1,
        outWidth: (l) => (l ? 1280 : 720),
        outHeight: (l) => (l ? 720 : 1280),
        stageWidth: (l) => (l ? 1280 : 720),
        stageHeight: (l) => (l ? 720 : 1280),
        describe: (l) => `${l ? '1280×720' : '720×1280'}, 30 fps, 4 Mbps`,
    },
    {
        id: 'balanced',
        name: 'Balanced',
        targetFps: 24,
        videoBitsPerSecond: 2_500_000,
        resolution: 0.75,
        outWidth: (l) => (l ? 960 : 540),
        outHeight: (l) => (l ? 540 : 960),
        stageWidth: (l) => (l ? 1280 : 720),
        stageHeight: (l) => (l ? 720 : 1280),
        describe: (l) => `${l ? '960×540' : '540×960'}, 24 fps, 2.5 Mbps`,
    },
    {
        id: 'light',
        name: 'Light',
        targetFps: 24,
        videoBitsPerSecond: 1_200_000,
        resolution: 0.5,
        outWidth: (l) => (l ? 640 : 360),
        outHeight: (l) => (l ? 360 : 640),
        stageWidth: (l) => (l ? 1280 : 720),
        stageHeight: (l) => (l ? 720 : 1280),
        describe: (l) => `${l ? '640×360' : '360×640'}, 24 fps, 1.2 Mbps`,
    },
];

let devRecordPresetId: DevRecordPresetId = 'high';
const devRecordPresetListeners = new Set<() => void>();

export function getDevRecordPresetId(): DevRecordPresetId {
    return devRecordPresetId;
}

export function getDevRecordPreset(): DevRecordPresetConfig {
    return DEV_RECORD_PRESETS.find((p) => p.id === devRecordPresetId) ?? DEV_RECORD_PRESETS[0];
}

export function getNextLowerDevRecordPreset(id: DevRecordPresetId): DevRecordPresetConfig | null {
    const idx = DEV_RECORD_PRESETS.findIndex((p) => p.id === id);
    if (idx < 0 || idx + 1 >= DEV_RECORD_PRESETS.length) return null;
    return DEV_RECORD_PRESETS[idx + 1];
}

export function setDevRecordPresetId(id: DevRecordPresetId): void {
    if (id === devRecordPresetId) return;
    devRecordPresetId = id;
    devRecordPresetListeners.forEach((cb) => cb());
}

export function subscribeDevRecordPresetId(cb: () => void): () => void {
    devRecordPresetListeners.add(cb);
    return () => {
        devRecordPresetListeners.delete(cb);
    };
}

/**
 * Developer Perf Mode switch for Pixi scroll popups:
 * - 'none':          (a) no viewport culling or cacheAsTexture (DEFAULT everywhere: gameplay, Recording scripts, Record test, Demo)
 * - 'culling':       (b) viewport culling only (developer option)
 * - 'culling_cache': (c) viewport culling + limited budget-capped static section caching (developer option)
 *
 * Real-laptop Test FPS results on Settings auto-scroll showed all three modes within measurement
 * noise (34.9 / 34.5 / 35.6 fps; recording/encoding is the bottleneck), and mode (b) could blank the
 * Settings body for ~4s during recording. Keeping 'none' as the default avoids any blank-body risk.
 */
export type DevPixiPerfMode = 'none' | 'culling' | 'culling_cache';

export const DEV_PIXI_PERF_MODES: ReadonlyArray<{
    id: DevPixiPerfMode;
    shortLabel: string;
    label: string;
}> = [
    { id: 'none', shortLabel: '(a) No cull/cache', label: '(a) No culling or caching (Default)' },
    { id: 'culling', shortLabel: '(b) Culling only', label: '(b) Culling only (Dev)' },
    { id: 'culling_cache', shortLabel: '(c) Cull + limited cache', label: '(c) Culling + limited caching (Dev)' },
];

let devPixiPerfMode: DevPixiPerfMode = 'none';
const devPixiPerfModeListeners = new Set<() => void>();

export function getDevPixiPerfMode(): DevPixiPerfMode {
    return devPixiPerfMode;
}

export function setDevPixiPerfMode(mode: DevPixiPerfMode): void {
    if (mode === devPixiPerfMode) return;
    devPixiPerfMode = mode;
    devPixiPerfModeListeners.forEach((cb) => {
        try {
            cb();
        } catch {}
    });
}

export function subscribeDevPixiPerfMode(cb: () => void): () => void {
    devPixiPerfModeListeners.add(cb);
    return () => {
        devPixiPerfModeListeners.delete(cb);
    };
}

export interface DevScrollPanelHandle {
    getScrollY(): number;
    getMaxScrollY(): number;
    getViewportHeight(): number;
    getContentHeight(): number;
    scrollTo(y: number, durationMs?: number, easing?: 'ease' | 'linear', onComplete?: () => void): void;
    stopAnimation(): void;
}

const activeDevScrollPanels = new Map<string, DevScrollPanelHandle>();

export function registerDevActiveScrollPanel(id: string, handle: DevScrollPanelHandle | null): void {
    if (!handle) {
        activeDevScrollPanels.delete(id);
    } else {
        activeDevScrollPanels.set(id, handle);
    }
}

export function getDevActiveScrollPanel(id: string): DevScrollPanelHandle | null {
    return activeDevScrollPanels.get(id) ?? null;
}

let devUiScaleSetting: DevUiScaleSetting = 'auto';
const devUiScaleListeners = new Set<() => void>();
const devCoachLessonActiveIds = new Set<string>();
const devCoachLessonListeners = new Set<() => void>();

let devEffectiveUiScaleState: DevEffectiveUiScaleInfo = {
    setting: 'auto',
    scale: 1,
    active: false,
    surfaceKind: null,
};
const devEffectiveUiScaleListeners = new Set<() => void>();

export function getDevUiScaleSetting(): DevUiScaleSetting {
    return devUiScaleSetting;
}

export function setDevUiScaleSetting(next: DevUiScaleSetting): void {
    const clearedFallback = setDevUiScaleFallback1x(false);
    if (next === devUiScaleSetting && !clearedFallback) return;
    devUiScaleSetting = next;
    devEffectiveUiScaleState = {
        ...devEffectiveUiScaleState,
        setting: next,
        fallback1x: false,
        ...(next !== 'auto' && devEffectiveUiScaleState.active ? { scale: next } : {}),
    };
    devUiScaleListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
    devEffectiveUiScaleListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
}

export function notifyDevEffectiveUiScale(): void {
    devUiScaleListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
    devEffectiveUiScaleListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
}

export function subscribeDevUiScaleSetting(cb: () => void): () => void {
    devUiScaleListeners.add(cb);
    return () => {
        devUiScaleListeners.delete(cb);
    };
}

export function setDevCoachLessonActive(lessonKey: string, active: boolean): void {
    const had = devCoachLessonActiveIds.has(lessonKey);
    if (active === had) return;
    if (active) {
        devCoachLessonActiveIds.add(lessonKey);
    } else {
        devCoachLessonActiveIds.delete(lessonKey);
    }
    if (!devRecordingModeState.active && devCoachLessonActiveIds.size === 0 && devEffectiveUiScaleState.active) {
        setDevEffectiveUiScale({
            setting: devUiScaleSetting,
            scale: 1,
            active: false,
            surfaceKind: null,
        });
    }
    devCoachLessonListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
}

export function isDevCoachLessonActive(): boolean {
    return devCoachLessonActiveIds.size > 0;
}

export function subscribeDevCoachLessonActive(cb: () => void): () => void {
    devCoachLessonListeners.add(cb);
    return () => {
        devCoachLessonListeners.delete(cb);
    };
}

export function isDevUiScaleEffectivelyActive(): boolean {
    return devRecordingModeState.active || devCoachLessonActiveIds.size > 0;
}

export function setDevEffectiveUiScale(info: DevEffectiveUiScaleInfo): void {
    const fallback1x = info.fallback1x ?? isDevUiScaleFallback1x();
    const resolvedScale = fallback1x ? 1 : info.scale;
    if (
        info.setting === devEffectiveUiScaleState.setting &&
        Math.abs(resolvedScale - devEffectiveUiScaleState.scale) < 0.005 &&
        info.active === devEffectiveUiScaleState.active &&
        info.surfaceKind === devEffectiveUiScaleState.surfaceKind &&
        Boolean(fallback1x) === Boolean(devEffectiveUiScaleState.fallback1x)
    ) {
        return;
    }
    devEffectiveUiScaleState = { ...info, scale: resolvedScale, fallback1x };
    devEffectiveUiScaleListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
}

export function getDevEffectiveUiScale(): DevEffectiveUiScaleInfo {
    const active = isDevUiScaleEffectivelyActive();
    const fallback1x = isDevUiScaleFallback1x();
    if (!active) {
        return {
            setting: devUiScaleSetting,
            scale: 1,
            active: false,
            surfaceKind: null,
            fallback1x,
        };
    }
    if (fallback1x) {
        return {
            setting: devUiScaleSetting,
            scale: 1,
            active: true,
            surfaceKind: devEffectiveUiScaleState.surfaceKind,
            fallback1x: true,
        };
    }
    if (devEffectiveUiScaleState.active) {
        return { ...devEffectiveUiScaleState, fallback1x: false };
    }
    // Baseline fallback estimate from active recording resolution before a popup draws
    const res = devRecordingModeState.active && devRecordingModeState.resolution > 0 ? devRecordingModeState.resolution : 1;
    const estScale =
        devUiScaleSetting !== 'auto'
            ? devUiScaleSetting
            : Math.max(
                  1,
                  Math.round(
                      (computeReadableMinimums(devRecordingModeState.width || 1280, devRecordingModeState.height || 720, res).minBodyPx /
                          12.5) *
                          100,
                  ) / 100,
              );
    return {
        setting: devUiScaleSetting,
        scale: estScale,
        active: true,
        surfaceKind: null,
        fallback1x: false,
    };
}

export function subscribeDevEffectiveUiScale(cb: () => void): () => void {
    devEffectiveUiScaleListeners.add(cb);
    return () => {
        devEffectiveUiScaleListeners.delete(cb);
    };
}

export function getDevUiScaleFilenameTag(info?: DevEffectiveUiScaleInfo): string {
    const cur = info ?? getDevEffectiveUiScale();
    const setting = devUiScaleSetting;
    const scaleStr = formatUiScaleFactor(cur.active ? cur.scale : setting === 'auto' ? 1 : setting);
    return setting === 'auto' ? `auto-${scaleStr}` : `ui${scaleStr}`;
}

let devLessonUserExitOrSkipAt = 0;

export function markDevLessonUserExitOrSkip(): void {
    devLessonUserExitOrSkipAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
}

export function resetDevLessonUserExitOrSkip(): void {
    devLessonUserExitOrSkipAt = 0;
}

export function wasDevLessonUserExitOrSkipRequested(): boolean {
    return devLessonUserExitOrSkipAt > 0;
}

export interface ActiveDemoLessonLaunch {
    lessonId: ActiveDemoLessonId;
    startStep?: number;
    endStep?: number;
    autoPlay?: boolean;
    devKind?: DevPixiPopupTestKind;
    /** When present, DemoLessonHost runs the full Play All playlist over this range. */
    playlistRange?: DemoPlaylistRange;
    /** Optional title card delay in ms (defaults to 1500ms between lessons). */
    playlistTitleMs?: number;
}

let activeDemoLessonLaunch: ActiveDemoLessonLaunch | null = null;
const activeDemoLessonListeners = new Set<() => void>();

export function getActiveDemoLesson(): ActiveDemoLessonLaunch | null {
    return activeDemoLessonLaunch;
}

export function openDemoLesson(launch: ActiveDemoLessonLaunch): void {
    activeDemoLessonLaunch = { ...launch };
    activeDemoLessonListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
}

export function closeDemoLesson(): void {
    if (!activeDemoLessonLaunch) return;
    activeDemoLessonLaunch = null;
    activeDemoLessonListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
}

export function subscribeActiveDemoLesson(cb: () => void): () => void {
    activeDemoLessonListeners.add(cb);
    return () => {
        activeDemoLessonListeners.delete(cb);
    };
}

let devDemoLessonStep = 0;
const devDemoLessonStepListeners = new Set<() => void>();
let devDemoLessonEndStep: number | null = null;

export function getDevDemoLessonStep(): number {
    return devDemoLessonStep;
}

export function setDevDemoLessonStep(index: number): void {
    const clamped = Math.max(0, Math.round(index));
    if (devDemoLessonStep === clamped) return;
    devDemoLessonStep = clamped;
    devDemoLessonStepListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
}

export function subscribeDevDemoLessonStep(cb: () => void): () => void {
    devDemoLessonStepListeners.add(cb);
    return () => {
        devDemoLessonStepListeners.delete(cb);
    };
}

export function getDevDemoLessonEndStep(): number | null {
    return devDemoLessonEndStep;
}

export function setDevDemoLessonEndStep(index: number | null): void {
    devDemoLessonEndStep =
        typeof index === 'number' && Number.isFinite(index) ? Math.max(0, Math.round(index)) : null;
}

export interface DevLessonQaStepProbe {
    lessonId: string;
    stepId: string;
    stepIndex: number;
    captionLength: number;
    targetFound: boolean;
    popupOpen: boolean;
    buttonHeightPx: number;
    minButtonHPx: number;
    bodyFontPx: number;
    minBodyFontPx: number;
    sizeOk: boolean;
    spotlightMatchesTarget?: boolean;
    spotlightMaxDeltaPx?: number;
    rtlNameplateOk?: boolean;
    rtlNameplateLangs?: Record<'ur' | 'ar' | 'fa', boolean>;
    lang?: string;
    viewport?: string;
    uiScale?: string;
    expectedPopup?: boolean;
    status?: 'ok' | 'fail' | 'timeout';
    timeoutError?: string;
    targetRectPx?: { x: number; y: number; width: number; height: number } | null;
    spotlightRectPx?: { x: number; y: number; width: number; height: number } | null;
    updatedAt: number;
}

const devLessonQaProbes = new Map<string, DevLessonQaStepProbe>();
const devLessonQaProbeListeners = new Set<() => void>();

export function recordDevLessonQaProbe(probe: DevLessonQaStepProbe): void {
    const key = `${probe.lessonId}:${probe.stepId}`;
    devLessonQaProbes.set(key, probe);
    devLessonQaProbeListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
}

export function clearDevLessonQaProbes(): void {
    if (devLessonQaProbes.size === 0) return;
    devLessonQaProbes.clear();
    devLessonQaProbeListeners.forEach((cb) => {
        try { cb(); } catch {}
    });
}

export function getDevLessonQaProbe(lessonId: string, stepId: string): DevLessonQaStepProbe | null {
    return devLessonQaProbes.get(`${lessonId}:${stepId}`) ?? null;
}

export function getAllDevLessonQaProbes(): ReadonlyMap<string, DevLessonQaStepProbe> {
    return devLessonQaProbes;
}

export function subscribeDevLessonQaProbes(cb: () => void): () => void {
    devLessonQaProbeListeners.add(cb);
    return () => {
        devLessonQaProbeListeners.delete(cb);
    };
}


