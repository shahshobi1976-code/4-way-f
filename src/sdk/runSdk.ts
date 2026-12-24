// RUN.game SDK glue & host/local persistence bridge.
// Every call is guarded: the game must boot and play in a plain browser without the host.
import { isDemo } from '../game/demoMode';
import { safeStorage } from '../state/storage';

let api: any = null;
let ready = false;

const SETTINGS_KEY = 'ludo-dethroned-settings';
export const LUDO_MATCHES_KEY = 'ludo_matches_played';

/** Cached SDK device cache, or null while the host is unavailable. */
let device: { getItem(k: string): Promise<unknown>; setItem(k: string, v: unknown): Promise<unknown> } | null = null;

/** Called once the SDK is initialised; enables host-backed persistence. */
export function attachDeviceCache(sdkApi: unknown): void {
    const dc = (sdkApi as { deviceCache?: unknown } | null)?.deviceCache as typeof device;
    if (dc && typeof dc.getItem === 'function' && typeof dc.setItem === 'function') device = dc;
}

export const deviceCacheAvailable = () => device !== null;

/** Synchronous best-effort read from browser storage (standalone play). */
export function readLocal(): string | null {
    return safeStorage.getItem(SETTINGS_KEY);
}

/** Write through to whichever storage layer this environment provides. */
export function write(raw: string): void {
    if (isDemo()) return;
    try {
        if (device) {
            void device.setItem(SETTINGS_KEY, raw);
            return;
        }
        safeStorage.setItem(SETTINGS_KEY, raw);
    } catch {
        /* ignore: settings are a nicety, never a hard requirement */
    }
}

/** Read the host-backed copy once the SDK is ready. */
export async function readDevice(): Promise<string | null> {
    if (!device) return null;
    try {
        const v = await device.getItem(SETTINGS_KEY);
        if (typeof v === 'string') return v;
        if (v && typeof v === 'object') return JSON.stringify(v);
    } catch {
        /* ignore: fall back to the local copy */
    }
    return null;
}

export function getMatchCount(): number {
    const val = safeStorage.getItem(LUDO_MATCHES_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
}

export function recordMatchStarted(): number {
    const current = getMatchCount();
    if (isDemo()) return current;
    const next = current + 1;
    safeStorage.setItem(LUDO_MATCHES_KEY, String(next));
    return next;
}

/**
 * How long to wait for the SDK before giving up. The SDK's own module body
 * awaits a host handshake at top level, so where there is no RUN host the
 * dynamic import below never settles. On its own that would stall the whole
 * boot forever, so every step here is raced against a timeout.
 */
const hasRunHost = typeof window !== 'undefined' && (!!(window as any).__rundotConfig || !!(globalThis as any).RundotGameAPI);
const HANDSHAKE_MS = hasRunHost ? 4000 : 150;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(`RUN SDK timed out after ${ms}ms`)), ms);
        p.then(
            (v) => {
                clearTimeout(t);
                resolve(v);
            },
            (e) => {
                clearTimeout(t);
                reject(e);
            },
        );
    });
}

export async function initSdk(): Promise<void> {
    const globalApi = (): any => (globalThis as any).RundotGameAPI ?? null;

    try {
        const mod: any = await withTimeout(import('@series-inc/rundot-game-sdk'), HANDSHAKE_MS);
        api = mod.default ?? mod.RundotGameAPI ?? mod;
    } catch (e) {
        api = globalApi();
        console.warn('RUN SDK import did not settle, running stand-alone', e);
    }

    if (api && typeof api.initializeAsync === 'function' && !api.__initialized) {
        try {
            await withTimeout(Promise.resolve(api.initializeAsync()), HANDSHAKE_MS);
            api.__initialized = true;
        } catch (e) {
            console.warn('RUN SDK not ready, running stand-alone', e);
        }
    }

    try {
        attachDeviceCache(api);
    } catch {
        /* ignore: persistence falls back to browser storage */
    }
    ready = !!api;
}

export const sdkReady = () => ready;

export function log(...args: unknown[]) {
    try {
        if (api && typeof api.log === 'function') api.log(...args);
        else console.log(...args);
    } catch {
        /* ignore */
    }
}

export interface Lifecycles {
    onPause?: () => void;
    onResume?: () => void;
    onSleep?: () => void;
    onAwake?: () => void;
    onQuit?: () => void;
    onShow?: () => void;
}

/** Registers every host hook the SDK exposes. Never fire fresh SDK RPCs from sleep/quit handlers. */
export function registerLifecycles(h: Lifecycles) {
    try {
        const lc = api?.lifecycles;
        if (!lc) return;
        (Object.keys(h) as (keyof Lifecycles)[]).forEach((k) => {
            const fn = h[k];
            if (fn && typeof lc[k] === 'function') lc[k](fn);
        });
    } catch (e) {
        console.warn('lifecycle registration failed', e);
    }
}
