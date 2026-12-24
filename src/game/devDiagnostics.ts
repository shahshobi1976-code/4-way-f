import {
    DEV_RECORD_PRESETS,
    getDevEffectiveUiScale,
    getDevHowToAutoPlayMode,
    getDevHowToCardIndex,
    getDevPixiPopupTest,
    getDevRecordPreset,
    getDevRecordPresetId,
    getDevRecordingMode,
    getDevSettingsTourStep,
    getDevUiScaleSetting,
    isDevCoachLessonActive,
    isDevUiScaleFallback1x,
    notifyDevEffectiveUiScale,
    setDevUiScaleFallback1x,
    type DevRecordPresetId,
} from './bus';
import { formatDevUiScaleReadout } from './devUiScale';
import { SETTINGS_REGISTRY } from './settingsRegistry';

export const DEV_WATCHDOG_TIMEOUT_MS = 5000;
const MAX_CONSOLE_ERRORS = 20;

export type DevWatchdogKind = 'lesson_step' | 'popup_open' | 'recording_start' | 'ui_scale';

export interface DevConsoleErrorEntry {
    ts: number;
    iso: string;
    message: string;
}

export interface DevWatchdogAlert {
    id: number;
    kind: DevWatchdogKind;
    stepId: string;
    uiScale: string;
    language: string;
    preset: string;
    lastError: string;
    message: string;
    timestampIso: string;
}

export interface DevWatchdogMeta {
    stepId?: string;
    language?: string;
    label?: string;
}

const consoleErrors: DevConsoleErrorEntry[] = [];
const alertListeners = new Set<() => void>();
const errorListeners = new Set<() => void>();

let lastCapturedError = '';
let activeWatchdogAlert: DevWatchdogAlert | null = null;
let nextAlertId = 1;
let consoleCaptureInstalled = false;
let resolveLanguageFn: (() => string) | null = null;

interface ActiveOpTimer {
    token: number;
    timerId: number;
    kind: DevWatchdogKind;
    meta: DevWatchdogMeta;
}

const activeOps = new Map<DevWatchdogKind, ActiveOpTimer>();
let nextOpToken = 1;

export function registerDevDiagnosticsLanguageResolver(fn: () => string): void {
    resolveLanguageFn = fn;
}

function resolveCurrentLanguage(override?: string): string {
    if (override) return override;
    try {
        const lang = resolveLanguageFn?.();
        if (lang) return lang;
    } catch {}
    return 'en';
}

function formatErrorValue(err: unknown): string {
    if (err instanceof Error) {
        return err.message ? `${err.name}: ${err.message}` : err.name;
    }
    if (typeof err === 'string') return err;
    try {
        return JSON.stringify(err);
    } catch {
        return String(err);
    }
}

export function formatArgsMessage(args: unknown[]): string {
    return args
        .map((a) => {
            if (a instanceof Error) {
                return a.stack ? a.stack.split('\n')[0] : `${a.name}: ${a.message}`;
            }
            if (typeof a === 'string') return a;
            try {
                return JSON.stringify(a);
            } catch {
                return String(a);
            }
        })
        .join(' ')
        .trim();
}

export function recordDevConsoleError(errOrMsg: unknown): void {
    const raw = typeof errOrMsg === 'string' ? errOrMsg : formatErrorValue(errOrMsg);
    const trimmed = raw.trim();
    if (!trimmed) return;
    lastCapturedError = trimmed;
    const now = Date.now();
    consoleErrors.push({
        ts: now,
        iso: new Date(now).toISOString(),
        message: trimmed.slice(0, 600),
    });
    if (consoleErrors.length > MAX_CONSOLE_ERRORS) {
        consoleErrors.splice(0, consoleErrors.length - MAX_CONSOLE_ERRORS);
    }
    errorListeners.forEach((cb) => {
        try {
            cb();
        } catch {}
    });
}

export function getLast20ConsoleErrors(): DevConsoleErrorEntry[] {
    return consoleErrors.slice(-MAX_CONSOLE_ERRORS);
}

export function getLastDevError(): string {
    return lastCapturedError || 'none';
}

export function clearDevConsoleErrorsForTest(): void {
    consoleErrors.length = 0;
    lastCapturedError = '';
}

let suppressConsoleHookCapture = false;

function logWatchdogConsole(msg: string, detail?: unknown): void {
    suppressConsoleHookCapture = true;
    try {
        if (detail !== undefined) {
            console.error(msg, detail);
        } else {
            console.error(msg);
        }
    } finally {
        suppressConsoleHookCapture = false;
    }
}

export function installDevConsoleErrorCapture(): void {
    if (consoleCaptureInstalled) return;
    consoleCaptureInstalled = true;

    const origError = console.error.bind(console);
    console.error = (...args: unknown[]) => {
        if (!suppressConsoleHookCapture) {
            try {
                const formatted = formatArgsMessage(args);
                if (formatted) recordDevConsoleError(formatted);
            } catch {}
        }
        origError(...args);
    };

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('error', (ev: ErrorEvent) => {
            const msg = ev.error ? formatErrorValue(ev.error) : ev.message || 'Window error';
            recordDevConsoleError(msg);
        });
        window.addEventListener('unhandledrejection', (ev: PromiseRejectionEvent) => {
            recordDevConsoleError(`UnhandledRejection: ${formatErrorValue(ev.reason)}`);
        });
    }
}

function getCurrentStepIdFallback(): string {
    const tourIdx = getDevSettingsTourStep();
    const entry = SETTINGS_REGISTRY[tourIdx];
    const popupKind = getDevPixiPopupTest();
    if (popupKind === 'settings_tour' && entry) return entry.id;
    if (popupKind === 'howto_modal') return `howto.card.${getDevHowToCardIndex() + 1}`;
    if (popupKind) return `popup.${popupKind}`;
    if (isDevCoachLessonActive() && entry) return entry.id;
    return 'none';
}

function formatWatchdogContext(meta: DevWatchdogMeta = {}) {
    const stepId = meta.stepId || getCurrentStepIdFallback();
    const setting = getDevUiScaleSetting();
    const eff = getDevEffectiveUiScale();
    const uiScale = isDevUiScaleFallback1x()
        ? '1.0x (fallback)'
        : eff.active
        ? formatDevUiScaleReadout(eff)
        : setting === 'auto'
        ? 'Auto'
        : `${setting}x`;
    const language = resolveCurrentLanguage(meta.language);
    const presetCfg = getDevRecordPreset();
    const recMode = getDevRecordingMode();
    const preset = `${presetCfg.id} (${presetCfg.describe(recMode.landscape)})`;
    const lastError = getLastDevError();
    return { stepId, uiScale, language, preset, lastError };
}

function emitWatchdogAlert(kind: DevWatchdogKind, meta: DevWatchdogMeta, headline: string): void {
    const ctx = formatWatchdogContext(meta);
    const fullMessage =
        `${headline} | step=${ctx.stepId} | scale=${ctx.uiScale} | lang=${ctx.language} | preset=${ctx.preset} | lastErr=${ctx.lastError}`;
    activeWatchdogAlert = {
        id: nextAlertId++,
        kind,
        stepId: ctx.stepId,
        uiScale: ctx.uiScale,
        language: ctx.language,
        preset: ctx.preset,
        lastError: ctx.lastError,
        message: fullMessage,
        timestampIso: new Date().toISOString(),
    };
    logWatchdogConsole('[DevWatchdog]', {
        kind,
        stepId: ctx.stepId,
        uiScale: ctx.uiScale,
        language: ctx.language,
        preset: ctx.preset,
        lastError: ctx.lastError,
    });
    alertListeners.forEach((cb) => {
        try {
            cb();
        } catch {}
    });
}

export function beginDevWatchdog(
    kind: DevWatchdogKind,
    meta: DevWatchdogMeta = {},
    timeoutMs = DEV_WATCHDOG_TIMEOUT_MS,
): number {
    const prev = activeOps.get(kind);
    if (prev) {
        window.clearTimeout(prev.timerId);
        activeOps.delete(kind);
    }
    const token = nextOpToken++;
    const labelMap: Record<DevWatchdogKind, string> = {
        lesson_step: 'Lesson step stuck (>5s)',
        popup_open: 'Popup open stuck (>5s)',
        recording_start: 'Recording start stuck (>5s)',
        ui_scale: 'UI scale error (fell back to 1.0x)',
    };
    const timerId = window.setTimeout(() => {
        const cur = activeOps.get(kind);
        if (!cur || cur.token !== token) return;
        activeOps.delete(kind);
        const headline = meta.label ? `${labelMap[kind]}: ${meta.label}` : labelMap[kind];
        emitWatchdogAlert(kind, meta, headline);
    }, Math.max(100, timeoutMs));

    activeOps.set(kind, { token, timerId, kind, meta });
    return token;
}

export function finishDevWatchdog(kind: DevWatchdogKind, token?: number): void {
    const cur = activeOps.get(kind);
    if (!cur) return;
    if (token !== undefined && cur.token !== token) return;
    window.clearTimeout(cur.timerId);
    activeOps.delete(kind);
}

export function clearAllDevWatchdogs(): void {
    for (const op of activeOps.values()) {
        window.clearTimeout(op.timerId);
    }
    activeOps.clear();
}

export function clearDevWatchdogAlert(): void {
    if (!activeWatchdogAlert) return;
    activeWatchdogAlert = null;
    alertListeners.forEach((cb) => {
        try {
            cb();
        } catch {}
    });
}

export function getDevWatchdogAlert(): DevWatchdogAlert | null {
    return activeWatchdogAlert;
}

export function subscribeDevWatchdogAlert(cb: () => void): () => void {
    alertListeners.add(cb);
    return () => {
        alertListeners.delete(cb);
    };
}

export function subscribeDevConsoleErrors(cb: () => void): () => void {
    errorListeners.add(cb);
    return () => {
        errorListeners.delete(cb);
    };
}

/**
 * Records a UI-scale layout/render/resize exception, triggers automatic 1.0x fallback,
 * logs to console, and surfaces a small red alert in the recording panel.
 */
export function activateDevUiScaleFallback1x(
    source: string,
    err: unknown,
    meta: DevWatchdogMeta = {},
): void {
    const msg = formatErrorValue(err);
    recordDevConsoleError(`[UI Scale ${source}] ${msg}`);
    setDevUiScaleFallback1x(true);
    notifyDevEffectiveUiScale();
    emitWatchdogAlert('ui_scale', meta, `UI scale failed in ${source} → fallback 1.0x`);
}

export function clearDevUiScaleFallback1x(): void {
    if (setDevUiScaleFallback1x(false)) {
        notifyDevEffectiveUiScale();
    }
    if (activeWatchdogAlert?.kind === 'ui_scale') {
        clearDevWatchdogAlert();
    }
}

/**
 * Runs a UI-scale-sensitive layout/re-render/resize routine safely:
 * if an exception is thrown while scaled, switches to 1.0x fallback, surfaces the error,
 * and immediately retries ONCE at 1.0x instead of freezing or crashing.
 */
export function runWithDevUiScaleFallback<T>(
    source: string,
    fn: () => T,
    meta: DevWatchdogMeta = {},
    onFatalError?: (err: unknown) => T,
): T | undefined {
    try {
        return fn();
    } catch (err) {
        const wasAlready1x = isDevUiScaleFallback1x();
        activateDevUiScaleFallback1x(source, err, meta);
        if (!wasAlready1x) {
            try {
                return fn();
            } catch (retryErr) {
                recordDevConsoleError(`[UI Scale ${source} 1.0x retry] ${formatErrorValue(retryErr)}`);
                emitWatchdogAlert('ui_scale', meta, `UI scale recovery error in ${source}`);
                return onFatalError ? onFatalError(retryErr) : undefined;
            }
        }
        return onFatalError ? onFatalError(err) : undefined;
    }
}

export interface DevDebugInfoInput {
    appState: Record<string, unknown>;
    currentPopup: string | null;
    stepInfo?: {
        stepId?: string;
        stepNumber?: number;
        totalSteps?: number;
        cardNumber?: number;
        totalCards?: number;
        autoPlayMode?: string;
    };
    language?: string;
    presetId?: DevRecordPresetId;
    landscape?: boolean;
    canvas?: HTMLCanvasElement | null;
    pixiScreen?: { width?: number; height?: number; resolution?: number } | null;
}

export function buildDevDebugInfoSnapshot(input: DevDebugInfoInput) {
    const presetCfg =
        DEV_RECORD_PRESETS.find((p) => p.id === (input.presetId ?? getDevRecordPresetId())) ??
        DEV_RECORD_PRESETS[0];
    const recMode = getDevRecordingMode();
    const landscape = input.landscape ?? recMode.landscape;
    const effUi = getDevEffectiveUiScale();
    const canvas =
        input.canvas ??
        (typeof document !== 'undefined' && typeof document.querySelector === 'function'
            ? (document.querySelector('canvas[data-pixi-canvas="1"]') as HTMLCanvasElement | null) ||
              (document.querySelector('canvas') as HTMLCanvasElement | null)
            : null);
    let cssRect: { width: number; height: number } | null = null;
    if (canvas && typeof canvas.getBoundingClientRect === 'function') {
        try {
            const r = canvas.getBoundingClientRect();
            cssRect = { width: Math.round(r.width), height: Math.round(r.height) };
        } catch {}
    }

    return {
        capturedAt: new Date().toISOString(),
        appState: input.appState,
        currentPopup: input.currentPopup,
        step: {
            stepId: input.stepInfo?.stepId ?? getCurrentStepIdFallback(),
            stepNumber: input.stepInfo?.stepNumber ?? getDevSettingsTourStep() + 1,
            totalSteps: input.stepInfo?.totalSteps ?? SETTINGS_REGISTRY.length,
            cardNumber: input.stepInfo?.cardNumber ?? getDevHowToCardIndex() + 1,
            totalCards: input.stepInfo?.totalCards ?? 20,
            autoPlayMode: input.stepInfo?.autoPlayMode ?? getDevHowToAutoPlayMode(),
            lessonActive: isDevCoachLessonActive(),
        },
        language: input.language ?? resolveCurrentLanguage(),
        preset: {
            id: presetCfg.id,
            name: presetCfg.name,
            targetFps: presetCfg.targetFps,
            resolution: presetCfg.resolution,
            stageWidth: presetCfg.stageWidth(landscape),
            stageHeight: presetCfg.stageHeight(landscape),
            outWidth: presetCfg.outWidth(landscape),
            outHeight: presetCfg.outHeight(landscape),
            recordingActive: recMode.active,
        },
        uiScale: {
            setting: getDevUiScaleSetting(),
            effectiveScale: effUi.scale,
            active: effUi.active,
            surfaceKind: effUi.surfaceKind,
            fallback1x: isDevUiScaleFallback1x(),
            readout: formatDevUiScaleReadout(effUi),
        },
        canvasSize: {
            pixelWidth: canvas?.width ?? input.pixiScreen?.width ?? null,
            pixelHeight: canvas?.height ?? input.pixiScreen?.height ?? null,
            cssWidth: cssRect?.width ?? null,
            cssHeight: cssRect?.height ?? null,
            stageWidth: recMode.active ? recMode.width : (input.pixiScreen?.width ?? canvas?.width ?? null),
            stageHeight: recMode.active ? recMode.height : (input.pixiScreen?.height ?? canvas?.height ?? null),
            resolution: recMode.active ? recMode.resolution : (input.pixiScreen?.resolution ?? null),
            devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio : null,
            viewportWidth: typeof window !== 'undefined' ? window.innerWidth : null,
            viewportHeight: typeof window !== 'undefined' ? window.innerHeight : null,
        },
        watchdogAlert: activeWatchdogAlert,
        last20ConsoleErrors: getLast20ConsoleErrors(),
    };
}

export function formatDevDebugInfoText(input: DevDebugInfoInput): string {
    return JSON.stringify(buildDevDebugInfoSnapshot(input), null, 2);
}
