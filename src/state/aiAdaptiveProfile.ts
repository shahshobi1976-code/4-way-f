import { useSyncExternalStore } from 'react';
import { safeSessionStorage, safeStorage } from './storage';
import { isDemo } from '../game/demoMode';

export const AI_PROFILE_STORAGE_KEY = 'ludo_ai_trained_profile_v1';
export const AI_PROFILE_MARKER_KEY = 'ludo_ai_trained_marker_v1';

export const PROTECTED_AI_STORAGE_KEYS = new Set<string>([
    AI_PROFILE_STORAGE_KEY,
    AI_PROFILE_MARKER_KEY,
]);

/** Non-AI app/session keys that can be cleared while keeping the trained AI profile intact */
export const NON_AI_LOCAL_STORAGE_KEYS = [
    'ludo4_match_history_v1',
    'ludo-dethroned-progression-v1',
    'ludo-dethroned-settings',
    'ludo_matches_played',
    'ludo_player_name',
    'ludo_player_avatar',
    'ludo_room_timer',
    'ludo_heroic_migrated_v1',
] as const;

export interface AdaptiveAiWishHabits {
    usesCount: number;
    avgSum: number;
    highRollBias: number; // 0..1
    lastPair: [number, number] | null;
}

export interface AdaptiveAiProfile {
    version: 1;
    skillLevel: number; // 1..100
    aggression: number; // 0..1
    riskTolerance: number; // 0..1
    captureRate: number; // 0..1
    safePlayRate: number; // 0..1
    wishHabits: AdaptiveAiWishHabits;
    gamesPlayed: number;
    winsAgainstAi: number;
    lossesAgainstAi: number;
    totalHumanMoves: number;
    totalHumanCaptures: number;
    totalHumanSafeMoves: number;
    totalHumanExposedMoves: number;
    lastUpdated: number;
}

export interface AdaptiveAiMarker {
    version: 1;
    initializedAt: number;
    lastUpdated: number;
    gamesPlayed: number;
    skillLevel: number;
}

export interface AdaptiveAiTuning {
    skillFactor: number; // -0.10 .. +0.25
    aggressionBias: number; // 0 .. 1
    defenseBias: number; // 0 .. 1
    ambushBias: number; // 0 .. 1
    noiseScale: number; // 2.5 .. 6.0
}

export interface AiAdaptationSummary {
    level: number; // 1..10
    tierName: 'Rookie' | 'Challenger' | 'Tactician' | 'Master' | 'Grandmaster';
    skillLevel: number;
    gamesPlayed: number;
    winsAgainstAi: number;
    styleTag: string;
}

export interface SafeStorageClearResult {
    aiProfilePreserved: boolean;
    aiProfileReset: boolean;
    clearedKeys: string[];
    profile: AdaptiveAiProfile;
}

function clamp(val: number, min: number, max: number, fallback: number): number {
    if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, val));
}

function nonNegInt(val: unknown, fallback = 0): number {
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) return fallback;
    return Math.floor(val);
}

function validDie(val: unknown): number | null {
    if (typeof val !== 'number' || !Number.isInteger(val) || val < 1 || val > 6) return null;
    return val;
}

export function createDefaultAiProfile(now = Date.now()): AdaptiveAiProfile {
    return {
        version: 1,
        skillLevel: 20,
        aggression: 0.35,
        riskTolerance: 0.45,
        captureRate: 0.25,
        safePlayRate: 0.45,
        wishHabits: {
            usesCount: 0,
            avgSum: 8,
            highRollBias: 0.5,
            lastPair: null,
        },
        gamesPlayed: 0,
        winsAgainstAi: 0,
        lossesAgainstAi: 0,
        totalHumanMoves: 0,
        totalHumanCaptures: 0,
        totalHumanSafeMoves: 0,
        totalHumanExposedMoves: 0,
        lastUpdated: now,
    };
}

export function parseAdaptiveAiProfile(raw: string | null | undefined, now = Date.now()): AdaptiveAiProfile {
    const def = createDefaultAiProfile(now);
    if (!raw || typeof raw !== 'string') return def;
    try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return def;
        const p = parsed as Partial<AdaptiveAiProfile>;
        const wh = (p.wishHabits && typeof p.wishHabits === 'object' ? p.wishHabits : {}) as Partial<AdaptiveAiWishHabits>;
        const d0 = Array.isArray(wh.lastPair) ? validDie(wh.lastPair[0]) : null;
        const d1 = Array.isArray(wh.lastPair) ? validDie(wh.lastPair[1]) : null;
        const lastPair: [number, number] | null =
            d0 !== null && d1 !== null && !(d0 === 6 && d1 === 6) ? [d0, d1] : null;

        return {
            version: 1,
            skillLevel: Math.round(clamp(Number(p.skillLevel), 1, 100, def.skillLevel)),
            aggression: Number(clamp(Number(p.aggression), 0, 1, def.aggression).toFixed(4)),
            riskTolerance: Number(clamp(Number(p.riskTolerance), 0, 1, def.riskTolerance).toFixed(4)),
            captureRate: Number(clamp(Number(p.captureRate), 0, 1, def.captureRate).toFixed(4)),
            safePlayRate: Number(clamp(Number(p.safePlayRate), 0, 1, def.safePlayRate).toFixed(4)),
            wishHabits: {
                usesCount: nonNegInt(wh.usesCount, 0),
                avgSum: Number(clamp(Number(wh.avgSum), 2, 12, def.wishHabits.avgSum).toFixed(2)),
                highRollBias: Number(clamp(Number(wh.highRollBias), 0, 1, def.wishHabits.highRollBias).toFixed(4)),
                lastPair,
            },
            gamesPlayed: nonNegInt(p.gamesPlayed, 0),
            winsAgainstAi: nonNegInt(p.winsAgainstAi, 0),
            lossesAgainstAi: nonNegInt(p.lossesAgainstAi, 0),
            totalHumanMoves: nonNegInt(p.totalHumanMoves, 0),
            totalHumanCaptures: nonNegInt(p.totalHumanCaptures, 0),
            totalHumanSafeMoves: nonNegInt(p.totalHumanSafeMoves, 0),
            totalHumanExposedMoves: nonNegInt(p.totalHumanExposedMoves, 0),
            lastUpdated:
                typeof p.lastUpdated === 'number' && Number.isFinite(p.lastUpdated) && p.lastUpdated > 0
                    ? p.lastUpdated
                    : now,
        };
    } catch {
        return def;
    }
}

function readStoredProfile(): AdaptiveAiProfile {
    const raw = safeStorage.getItem(AI_PROFILE_STORAGE_KEY);
    if (!raw) {
        const fresh = createDefaultAiProfile();
        persistProfileAndMarker(fresh);
        return fresh;
    }
    return parseAdaptiveAiProfile(raw);
}

function persistProfileAndMarker(profile: AdaptiveAiProfile): void {
    if (isDemo()) return;
    try {
        safeStorage.setItem(AI_PROFILE_STORAGE_KEY, JSON.stringify(profile));
        let initializedAt = profile.lastUpdated || Date.now();
        const existingMarkerRaw = safeStorage.getItem(AI_PROFILE_MARKER_KEY);
        if (existingMarkerRaw) {
            try {
                const parsedMarker = JSON.parse(existingMarkerRaw) as Partial<AdaptiveAiMarker>;
                if (typeof parsedMarker.initializedAt === 'number' && Number.isFinite(parsedMarker.initializedAt)) {
                    initializedAt = parsedMarker.initializedAt;
                }
            } catch {
                /* ignore corrupt marker */
            }
        }
        const marker: AdaptiveAiMarker = {
            version: 1,
            initializedAt,
            lastUpdated: profile.lastUpdated,
            gamesPlayed: profile.gamesPlayed,
            skillLevel: profile.skillLevel,
        };
        safeStorage.setItem(AI_PROFILE_MARKER_KEY, JSON.stringify(marker));
    } catch {
        /* safeStorage never throws, keep memory state */
    }
}

let cachedProfile: AdaptiveAiProfile = readStoredProfile();
const listeners = new Set<() => void>();

function commitProfile(next: AdaptiveAiProfile): AdaptiveAiProfile {
    if (isDemo()) return cachedProfile;
    cachedProfile = next;
    persistProfileAndMarker(next);
    listeners.forEach((cb) => cb());
    return cachedProfile;
}

export function loadAdaptiveAiProfile(): AdaptiveAiProfile {
    return cachedProfile;
}

export function subscribeAdaptiveAiProfile(cb: () => void): () => void {
    listeners.add(cb);
    return () => {
        listeners.delete(cb);
    };
}

export function useAdaptiveAiProfile(): AdaptiveAiProfile {
    return useSyncExternalStore(subscribeAdaptiveAiProfile, loadAdaptiveAiProfile, loadAdaptiveAiProfile);
}

export function reloadAdaptiveAiProfileFromStorage(): AdaptiveAiProfile {
    cachedProfile = readStoredProfile();
    listeners.forEach((cb) => cb());
    return cachedProfile;
}

/**
 * Updates the device-only AI profile after a local human move.
 * Never called in online multiplayer rooms or synced to Supabase.
 */
export function recordAdaptiveHumanMove(sample: {
    capturesCount: number;
    landedOnSafeOrStack: boolean;
    wasExposed: boolean;
}): AdaptiveAiProfile {
    if (isDemo()) return cachedProfile;
    const cur = cachedProfile;
    const alpha = cur.totalHumanMoves < 20 ? 0.12 : 0.05;
    const didCapture = sample.capturesCount > 0 ? 1 : 0;
    const safeBit = sample.landedOnSafeOrStack ? 1 : 0;
    const riskBit = sample.wasExposed ? 1 : 0;

    const nextCaptureRate = cur.captureRate * (1 - alpha) + didCapture * alpha;
    const nextSafeRate = cur.safePlayRate * (1 - alpha) + safeBit * alpha;
    const nextRiskTolerance = cur.riskTolerance * (1 - alpha) + riskBit * alpha;
    const nextAggression = clamp(
        cur.aggression * (1 - alpha) + (didCapture ? 0.92 : sample.wasExposed ? 0.45 : 0.18) * alpha,
        0,
        1,
        cur.aggression,
    );

    const next: AdaptiveAiProfile = {
        ...cur,
        captureRate: Number(clamp(nextCaptureRate, 0, 1, cur.captureRate).toFixed(4)),
        safePlayRate: Number(clamp(nextSafeRate, 0, 1, cur.safePlayRate).toFixed(4)),
        riskTolerance: Number(clamp(nextRiskTolerance, 0, 1, cur.riskTolerance).toFixed(4)),
        aggression: Number(nextAggression.toFixed(4)),
        totalHumanMoves: cur.totalHumanMoves + 1,
        totalHumanCaptures: cur.totalHumanCaptures + Math.max(0, Math.floor(sample.capturesCount)),
        totalHumanSafeMoves: cur.totalHumanSafeMoves + safeBit,
        totalHumanExposedMoves: cur.totalHumanExposedMoves + riskBit,
        lastUpdated: Date.now(),
    };
    return commitProfile(next);
}

/**
 * Tracks how the local player uses Lucky Wish dice pairs ONLY after they are rolled/revealed (device-only).
 * Never inspects unrevealed/pending Wish selections.
 */
export function recordAdaptiveWishChoice(wish: [number, number] | null): AdaptiveAiProfile {
    if (isDemo()) return cachedProfile;
    if (!wish) return cachedProfile;
    const d0 = validDie(wish[0]);
    const d1 = validDie(wish[1]);
    if (d0 === null || d1 === null || (d0 === 6 && d1 === 6)) return cachedProfile;

    const cur = cachedProfile;
    const sum = d0 + d1;
    const count = cur.wishHabits.usesCount + 1;
    const avgSum = Number(((cur.wishHabits.avgSum * cur.wishHabits.usesCount + sum) / count).toFixed(2));
    const isHigh = sum >= 9 || d0 === 6 || d1 === 6 ? 1 : 0;
    const highRollBias = Number(
        clamp(cur.wishHabits.highRollBias * 0.75 + isHigh * 0.25, 0, 1, 0.5).toFixed(4),
    );

    return commitProfile({
        ...cur,
        wishHabits: {
            usesCount: count,
            avgSum,
            highRollBias,
            lastPair: [d0, d1],
        },
        lastUpdated: Date.now(),
    });
}

/**
 * Updates skillLevel and match counters after a local match vs AI.
 * Keeps AI challenging yet fair and never overwhelming.
 */
export function recordAdaptiveMatchOutcome(outcome: {
    humanWon: boolean;
    humanCaptures: number;
    aiCaptures: number;
    againstAi: boolean;
}): AdaptiveAiProfile {
    if (isDemo()) return cachedProfile;
    if (!outcome.againstAi) return cachedProfile;
    const cur = cachedProfile;
    const captureEdge = clamp((outcome.humanCaptures - outcome.aiCaptures) * 0.75, -3, 4, 0);
    const delta = outcome.humanWon ? 6 + Math.max(0, captureEdge) : -2 + Math.max(0, captureEdge * 0.5);
    const nextSkill = Math.round(clamp(cur.skillLevel + delta, 10, 95, cur.skillLevel));

    return commitProfile({
        ...cur,
        skillLevel: nextSkill,
        gamesPlayed: cur.gamesPlayed + 1,
        winsAgainstAi: cur.winsAgainstAi + (outcome.humanWon ? 1 : 0),
        lossesAgainstAi: cur.lossesAgainstAi + (outcome.humanWon ? 0 : 1),
        lastUpdated: Date.now(),
    });
}

/**
 * Converts the device profile into subtle, bounded tactical multipliers for `scoreMove`.
 * Guarantees legal, fair AI play with zero dice rigging.
 */
export function getAdaptiveAiTuning(profile: AdaptiveAiProfile = cachedProfile): AdaptiveAiTuning {
    const normalizedSkill = clamp((profile.skillLevel - 20) / 80, -0.15, 1, 0);
    const skillFactor = Number((-0.05 + normalizedSkill * 0.28).toFixed(4)); // bounded [-0.05 .. +0.23]
    const aggressionBias = clamp(profile.aggression * 0.65 + profile.captureRate * 0.35, 0, 1, 0.35);
    const defenseBias = clamp(profile.safePlayRate * 0.65 + (1 - profile.riskTolerance) * 0.35, 0, 1, 0.45);
    const ambushBias = clamp(
        normalizedSkill * 0.5 + profile.wishHabits.highRollBias * 0.25 + aggressionBias * 0.25,
        0,
        1,
        0.4,
    );
    const noiseScale = Number(clamp(6.0 - normalizedSkill * 3.2, 2.5, 6.0, 5.0).toFixed(2));

    return {
        skillFactor,
        aggressionBias: Number(aggressionBias.toFixed(4)),
        defenseBias: Number(defenseBias.toFixed(4)),
        ambushBias: Number(ambushBias.toFixed(4)),
        noiseScale,
    };
}

export function getAiAdaptationSummary(profile: AdaptiveAiProfile = cachedProfile): AiAdaptationSummary {
    const level = Math.max(1, Math.min(10, Math.ceil(profile.skillLevel / 10)));
    const tierName: AiAdaptationSummary['tierName'] =
        profile.skillLevel >= 82
            ? 'Grandmaster'
            : profile.skillLevel >= 64
            ? 'Master'
            : profile.skillLevel >= 45
            ? 'Tactician'
            : profile.skillLevel >= 28
            ? 'Challenger'
            : 'Rookie';

    let styleTag = 'Balanced';
    if (profile.aggression >= 0.58) styleTag = 'Aggressive Hunter';
    else if (profile.safePlayRate >= 0.6) styleTag = 'Shield Tactician';
    else if (profile.riskTolerance >= 0.62) styleTag = 'Bold Sprinter';

    return {
        level,
        tierName,
        skillLevel: profile.skillLevel,
        gamesPlayed: profile.gamesPlayed,
        winsAgainstAi: profile.winsAgainstAi,
        styleTag,
    };
}

export function isProtectedAiStorageKey(key: string): boolean {
    return PROTECTED_AI_STORAGE_KEYS.has(key);
}

/**
 * Safely clears local app/session/cache storage with explicit protection for `ludo_ai_trained_profile_v1`.
 * - If `deleteAiProfile === false`: deletes non-AI keys ONLY and keeps the trained AI profile & marker intact.
 * - If `deleteAiProfile === true`: also clears the trained AI profile & marker, then initializes a fresh default profile.
 */
export function clearDeviceStorageSafely(opts: {
    deleteAiProfile: boolean;
    onAfterClear?: (res: SafeStorageClearResult) => void;
}): SafeStorageClearResult {
    if (isDemo()) {
        return {
            aiProfilePreserved: true,
            aiProfileReset: false,
            clearedKeys: [],
            profile: cachedProfile,
        };
    }
    const clearedKeys: string[] = [];
    const preservedAiSnapshot = opts.deleteAiProfile ? null : { ...cachedProfile };

    // 1. Remove known non-AI local keys
    for (const k of NON_AI_LOCAL_STORAGE_KEYS) {
        if (isProtectedAiStorageKey(k)) continue;
        safeStorage.removeItem(k);
        clearedKeys.push(k);
    }

    // 2. Remove any additional temporary/non-AI keys in browser localStorage (never touching protected AI keys when !deleteAiProfile)
    try {
        if (typeof window !== 'undefined' && window.localStorage) {
            const keys: string[] = [];
            for (let i = 0; i < window.localStorage.length; i++) {
                const k = window.localStorage.key(i);
                if (k) keys.push(k);
            }
            for (const k of keys) {
                if (!opts.deleteAiProfile && isProtectedAiStorageKey(k)) continue;
                if (k === AI_PROFILE_STORAGE_KEY || k === AI_PROFILE_MARKER_KEY || k.startsWith('ludo')) {
                    if (!opts.deleteAiProfile && isProtectedAiStorageKey(k)) continue;
                    window.localStorage.removeItem(k);
                    if (!clearedKeys.includes(k)) clearedKeys.push(k);
                }
            }
        }
    } catch {
        /* sandboxed iframe fallback */
    }

    // 3. Clear sessionStorage tokens/temp keys (safeSessionStorage)
    try {
        if (typeof window !== 'undefined' && window.sessionStorage) {
            const sKeys: string[] = [];
            for (let i = 0; i < window.sessionStorage.length; i++) {
                const k = window.sessionStorage.key(i);
                if (k) sKeys.push(k);
            }
            for (const k of sKeys) {
                safeSessionStorage.removeItem(k);
                if (!clearedKeys.includes(`session:${k}`)) clearedKeys.push(`session:${k}`);
            }
        }
    } catch {
        /* ignore */
    }

    // 4. Preserve or freshly re-initialize the AI profile
    let nextProfile: AdaptiveAiProfile;
    if (opts.deleteAiProfile) {
        safeStorage.removeItem(AI_PROFILE_STORAGE_KEY);
        safeStorage.removeItem(AI_PROFILE_MARKER_KEY);
        nextProfile = createDefaultAiProfile();
        commitProfile(nextProfile);
    } else {
        nextProfile = preservedAiSnapshot ?? cachedProfile;
        commitProfile(nextProfile);
    }

    const res: SafeStorageClearResult = {
        aiProfilePreserved: !opts.deleteAiProfile,
        aiProfileReset: opts.deleteAiProfile,
        clearedKeys,
        profile: nextProfile,
    };
    opts.onAfterClear?.(res);
    return res;
}

export function resetAdaptiveAiForTest(): void {
    safeStorage.removeItem(AI_PROFILE_STORAGE_KEY);
    safeStorage.removeItem(AI_PROFILE_MARKER_KEY);
    cachedProfile = createDefaultAiProfile();
    persistProfileAndMarker(cachedProfile);
    listeners.forEach((cb) => cb());
}
