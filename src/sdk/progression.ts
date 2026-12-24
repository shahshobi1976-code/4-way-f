import { useSyncExternalStore } from 'react';
import { safeStorage } from '../state/storage';
import { BG_NAMES } from '../game/draw';
import {
    BOARD_THEME_LIST,
    DICE_STYLE_LIST,
    type BoardThemeId,
    type DiceStyleId,
} from '../game/themes';
import { TOKEN_STYLE_LIST, type TokenStyleId } from '../game/tokens';
import { isDemo } from '../game/demoMode';

const PROGRESSION_KEY = 'ludo-dethroned-progression-v1';

export type UnlockCategory = 'token' | 'bg' | 'board' | 'dice';

export const DAILY_ROTATION: readonly UnlockCategory[] = ['token', 'bg', 'board', 'dice'];
export const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const BONUS_PROGRESS_GOAL = 3;

export const CATEGORY_META: Record<
    UnlockCategory,
    { label: string; icon: string; dayLabel: string }
> = {
    token: { label: 'Token Skin', icon: '🎭', dayLabel: 'Token' },
    bg: { label: 'Board Background', icon: '🖼️', dayLabel: 'Background' },
    board: { label: 'Board Layout', icon: '🏁', dayLabel: 'Board Layout' },
    dice: { label: 'Dice Layout', icon: '🎲', dayLabel: 'Dice Layout' },
};

export interface UnlockedRewardResult {
    category: UnlockCategory;
    itemId: string | number;
    itemName: string;
    itemIcon: string;
    allUnlocked?: boolean;
}

export type DailyMissionTaskId =
    | 'win_match'
    | 'capture_tokens'
    | 'roll_lucky7'
    | 'center_home'
    | 'play_matches';

export type DailyMissionEvent = 'win' | 'capture' | 'lucky7' | 'center_home' | 'play';

export interface DailyMissionTask {
    id: DailyMissionTaskId;
    title: string;
    icon: string;
    event: DailyMissionEvent;
    progress: number;
    target: number;
    rewardGems: number;
}

export interface DailyMissionsState {
    dateKey: string;
    tasks: DailyMissionTask[];
    claimedAll: boolean;
}

export interface DailyStreakState {
    count: number;
    lastCompletedDateKey: string | null;
    streakCurrency: number;
}

export interface DailyChestClaimResult {
    ok: boolean;
    alreadyClaimed?: boolean;
    incomplete?: boolean;
    gemsAwarded: number;
    streakCount: number;
    streakCurrency: number;
    bonusUnlockedReward: UnlockedRewardResult | null;
}

export interface GemUnlockResult {
    ok: boolean;
    cost: number;
    remainingCurrency: number;
    reward?: UnlockedRewardResult;
    reason?: string;
}

export interface ProgressionState {
    unlockedTokens: TokenStyleId[];
    unlockedBgs: number[];
    unlockedBoardThemes: BoardThemeId[];
    unlockedDiceStyles: DiceStyleId[];
    dailyClaimCount: number;
    lastDailyClaimAt: number;
    bonusProgress: number; // 0..2; reaching 3 grants 1 bonus unlock from rotation & resets to 0
    lastRewardSummary: UnlockedRewardResult | null;
    dailyMissions: DailyMissionsState;
    dailyStreak: DailyStreakState;
    recordedMissionMatchKeys: string[];
}

export const DAILY_CHEST_BASE_GEMS = 50;

export const DAILY_MISSION_POOL: readonly Omit<DailyMissionTask, 'progress'>[] = [
    { id: 'win_match', title: 'Win 1 match', icon: '🏆', event: 'win', target: 1, rewardGems: 30 },
    { id: 'capture_tokens', title: 'Capture 2 opponent tokens', icon: '⚔️', event: 'capture', target: 2, rewardGems: 25 },
    { id: 'roll_lucky7', title: 'Roll a Lucky 7', icon: '✨', event: 'lucky7', target: 1, rewardGems: 25 },
    { id: 'center_home', title: 'Move 1 token to Center Home', icon: '🏠', event: 'center_home', target: 1, rewardGems: 25 },
    { id: 'play_matches', title: 'Play 2 matches', icon: '🎲', event: 'play', target: 2, rewardGems: 20 },
];

export function getLocalDateKey(now = Date.now()): string {
    const d = new Date(now);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

export function getPreviousLocalDateKey(dateKey: string): string {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y || 2026, (m || 1) - 1, d || 1);
    dt.setDate(dt.getDate() - 1);
    return getLocalDateKey(dt.getTime());
}

export function getMsUntilLocalMidnight(now = Date.now()): number {
    const d = new Date(now);
    const nextMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
    return Math.max(0, nextMidnight.getTime() - now);
}

export function generateDailyMissionsForDate(dateKey: string): DailyMissionTask[] {
    let hash = 0;
    for (let i = 0; i < dateKey.length; i++) {
        hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
    }
    const pool = DAILY_MISSION_POOL.slice();
    // Deterministic Fisher-Yates shuffle keyed by calendar date so every day offers a fresh 3-task mix
    for (let i = pool.length - 1; i > 0; i--) {
        hash = (hash * 1664525 + 1013904223) >>> 0;
        const j = hash % (i + 1);
        const tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
    }
    return pool.slice(0, 3).map((t) => ({ ...t, progress: 0 }));
}

function defaultDailyMissions(now = Date.now()): DailyMissionsState {
    const dateKey = getLocalDateKey(now);
    return {
        dateKey,
        tasks: generateDailyMissionsForDate(dateKey),
        claimedAll: false,
    };
}

function defaultDailyStreak(): DailyStreakState {
    return {
        count: 0,
        lastCompletedDateKey: null,
        streakCurrency: 0,
    };
}

const VALID_TOKEN_IDS = new Set<string>(TOKEN_STYLE_LIST.map((t) => t.id));
const VALID_BOARD_IDS = new Set<string>(BOARD_THEME_LIST.map((b) => b.id));
const VALID_DICE_IDS = new Set<string>(DICE_STYLE_LIST.map((d) => d.id));
const VALID_MISSION_IDS = new Set<string>(DAILY_MISSION_POOL.map((m) => m.id));

function defaultProgression(now = Date.now()): ProgressionState {
    return {
        unlockedTokens: ['default'],
        unlockedBgs: [0],
        unlockedBoardThemes: ['classic'],
        unlockedDiceStyles: ['classic'],
        dailyClaimCount: 0,
        lastDailyClaimAt: 0,
        bonusProgress: 0,
        lastRewardSummary: null,
        dailyMissions: defaultDailyMissions(now),
        dailyStreak: defaultDailyStreak(),
        recordedMissionMatchKeys: [],
    };
}

function sanitizeDailyMissions(raw: unknown, now = Date.now()): DailyMissionsState {
    const todayKey = getLocalDateKey(now);
    if (!raw || typeof raw !== 'object') return defaultDailyMissions(now);
    const obj = raw as Partial<DailyMissionsState>;
    const dateKey = typeof obj.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.dateKey) ? obj.dateKey : todayKey;
    if (dateKey !== todayKey) {
        return defaultDailyMissions(now);
    }
    const rawTasks = Array.isArray(obj.tasks) ? obj.tasks : [];
    const byId = new Map<string, DailyMissionTask>();
    for (const rt of rawTasks) {
        if (!rt || typeof rt !== 'object') continue;
        const id = (rt as Partial<DailyMissionTask>).id;
        if (typeof id !== 'string' || !VALID_MISSION_IDS.has(id)) continue;
        const template = DAILY_MISSION_POOL.find((m) => m.id === id)!;
        const prog =
            typeof (rt as Partial<DailyMissionTask>).progress === 'number' && Number.isFinite((rt as Partial<DailyMissionTask>).progress)
                ? Math.max(0, Math.min(template.target, Math.floor((rt as Partial<DailyMissionTask>).progress!)))
                : 0;
        byId.set(id, { ...template, progress: prog });
    }
    const tasks =
        byId.size === 3
            ? Array.from(byId.values())
            : generateDailyMissionsForDate(todayKey).map((t) => byId.get(t.id) ?? t);

    return {
        dateKey: todayKey,
        tasks,
        claimedAll: !!obj.claimedAll,
    };
}

function sanitizeDailyStreak(raw: unknown): DailyStreakState {
    if (!raw || typeof raw !== 'object') return defaultDailyStreak();
    const obj = raw as Partial<DailyStreakState>;
    return {
        count: typeof obj.count === 'number' && Number.isFinite(obj.count) && obj.count >= 0 ? Math.floor(obj.count) : 0,
        lastCompletedDateKey:
            typeof obj.lastCompletedDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.lastCompletedDateKey)
                ? obj.lastCompletedDateKey
                : null,
        streakCurrency:
            typeof obj.streakCurrency === 'number' && Number.isFinite(obj.streakCurrency) && obj.streakCurrency >= 0
                ? Math.floor(obj.streakCurrency)
                : 0,
    };
}

function sanitizeProgression(raw: unknown, now = Date.now()): ProgressionState {
    const def = defaultProgression(now);
    if (!raw || typeof raw !== 'object') return def;
    const obj = raw as Partial<ProgressionState>;

    const tokens = Array.isArray(obj.unlockedTokens)
        ? obj.unlockedTokens.filter((id): id is TokenStyleId => typeof id === 'string' && VALID_TOKEN_IDS.has(id))
        : [];
    if (!tokens.includes('default')) tokens.unshift('default');

    const bgs = Array.isArray(obj.unlockedBgs)
        ? obj.unlockedBgs.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < BG_NAMES.length)
        : [];
    if (!bgs.includes(0)) bgs.unshift(0);

    const boards = Array.isArray(obj.unlockedBoardThemes)
        ? obj.unlockedBoardThemes.filter((id): id is BoardThemeId => typeof id === 'string' && VALID_BOARD_IDS.has(id))
        : [];
    if (!boards.includes('classic')) boards.unshift('classic');

    const dices = Array.isArray(obj.unlockedDiceStyles)
        ? obj.unlockedDiceStyles.filter((id): id is DiceStyleId => typeof id === 'string' && VALID_DICE_IDS.has(id))
        : [];
    if (!dices.includes('classic')) dices.unshift('classic');

    const matchKeys = Array.isArray(obj.recordedMissionMatchKeys)
        ? obj.recordedMissionMatchKeys.filter((k): k is string => typeof k === 'string' && k.length > 0).slice(-60)
        : [];

    return {
        unlockedTokens: Array.from(new Set(tokens)),
        unlockedBgs: Array.from(new Set(bgs)),
        unlockedBoardThemes: Array.from(new Set(boards)),
        unlockedDiceStyles: Array.from(new Set(dices)),
        dailyClaimCount: typeof obj.dailyClaimCount === 'number' && obj.dailyClaimCount >= 0 ? Math.floor(obj.dailyClaimCount) : 0,
        lastDailyClaimAt: typeof obj.lastDailyClaimAt === 'number' && obj.lastDailyClaimAt >= 0 ? obj.lastDailyClaimAt : 0,
        bonusProgress:
            typeof obj.bonusProgress === 'number' && obj.bonusProgress >= 0
                ? Math.min(BONUS_PROGRESS_GOAL - 1, Math.floor(obj.bonusProgress))
                : 0,
        lastRewardSummary: obj.lastRewardSummary && typeof obj.lastRewardSummary === 'object' ? obj.lastRewardSummary : null,
        dailyMissions: sanitizeDailyMissions(obj.dailyMissions, now),
        dailyStreak: sanitizeDailyStreak(obj.dailyStreak),
        recordedMissionMatchKeys: matchKeys,
    };
}

function loadProgression(): ProgressionState {
    try {
        const raw = safeStorage.getItem(PROGRESSION_KEY);
        if (raw) return sanitizeProgression(JSON.parse(raw));
    } catch {
        /* ignore corrupt storage */
    }
    return defaultProgression();
}

let progState: ProgressionState = loadProgression();
const listeners = new Set<() => void>();

function saveAndNotify() {
    if (isDemo()) return;
    try {
        safeStorage.setItem(PROGRESSION_KEY, JSON.stringify(progState));
    } catch {
        /* ignore */
    }
    listeners.forEach((fn) => fn());
}

export function subscribeProgression(cb: () => void): () => void {
    listeners.add(cb);
    return () => {
        listeners.delete(cb);
    };
}

export function ensureDailyMissionsCurrent(now = Date.now(), notify = true): ProgressionState {
    if (isDemo()) return progState;
    const todayKey = getLocalDateKey(now);
    if (progState.dailyMissions.dateKey !== todayKey) {
        progState = {
            ...progState,
            dailyMissions: defaultDailyMissions(now),
        };
        if (notify) saveAndNotify();
        else {
            try {
                safeStorage.setItem(PROGRESSION_KEY, JSON.stringify(progState));
            } catch {
                /* ignore */
            }
        }
    }
    return progState;
}

export function getProgression(): ProgressionState {
    return progState;
}

export function useProgression(): ProgressionState {
    return useSyncExternalStore(subscribeProgression, getProgression, getProgression);
}

/** Keep currently equipped items from pre-existing user saves unlocked so upgrades never lock active skins */
export function ensureEquippedUnlocked(equipped: {
    tokenStyle?: TokenStyleId;
    bg?: number;
    boardTheme?: BoardThemeId;
    diceStyle?: DiceStyleId;
}): void {
    if (isDemo()) return;
    let changed = false;
    const next = { ...progState };
    if (equipped.tokenStyle && VALID_TOKEN_IDS.has(equipped.tokenStyle) && !next.unlockedTokens.includes(equipped.tokenStyle)) {
        next.unlockedTokens = [...next.unlockedTokens, equipped.tokenStyle];
        changed = true;
    }
    if (
        typeof equipped.bg === 'number' &&
        equipped.bg >= 0 &&
        equipped.bg < BG_NAMES.length &&
        !next.unlockedBgs.includes(equipped.bg)
    ) {
        next.unlockedBgs = [...next.unlockedBgs, equipped.bg];
        changed = true;
    }
    if (equipped.boardTheme && VALID_BOARD_IDS.has(equipped.boardTheme) && !next.unlockedBoardThemes.includes(equipped.boardTheme)) {
        next.unlockedBoardThemes = [...next.unlockedBoardThemes, equipped.boardTheme];
        changed = true;
    }
    if (equipped.diceStyle && VALID_DICE_IDS.has(equipped.diceStyle) && !next.unlockedDiceStyles.includes(equipped.diceStyle)) {
        next.unlockedDiceStyles = [...next.unlockedDiceStyles, equipped.diceStyle];
        changed = true;
    }
    if (changed) {
        progState = next;
        saveAndNotify();
    }
}

export function isTokenUnlocked(id: TokenStyleId): boolean {
    return progState.unlockedTokens.includes(id);
}

export function isBgUnlocked(idx: number): boolean {
    return progState.unlockedBgs.includes(idx);
}

export function isBoardThemeUnlocked(id: BoardThemeId): boolean {
    return progState.unlockedBoardThemes.includes(id);
}

export function isDiceStyleUnlocked(id: DiceStyleId): boolean {
    return progState.unlockedDiceStyles.includes(id);
}

export function getDailyCooldownMs(now = Date.now()): number {
    if (!progState.lastDailyClaimAt) return 0;
    return Math.max(0, DAILY_COOLDOWN_MS - (now - progState.lastDailyClaimAt));
}

export function canClaimDailyBonus(now = Date.now()): boolean {
    return getDailyCooldownMs(now) === 0;
}

export function getTodayCategory(): UnlockCategory {
    return DAILY_ROTATION[progState.dailyClaimCount % DAILY_ROTATION.length];
}

function getNextLockedForCategory(category: UnlockCategory): UnlockedRewardResult | null {
    if (category === 'token') {
        const item = TOKEN_STYLE_LIST.find((t) => !progState.unlockedTokens.includes(t.id));
        if (!item) return null;
        return { category, itemId: item.id, itemName: item.name, itemIcon: item.icon };
    }
    if (category === 'bg') {
        const idx = BG_NAMES.findIndex((_, i) => !progState.unlockedBgs.includes(i));
        if (idx === -1) return null;
        return { category, itemId: idx, itemName: BG_NAMES[idx], itemIcon: '🖼️' };
    }
    if (category === 'board') {
        const item = BOARD_THEME_LIST.find((b) => !progState.unlockedBoardThemes.includes(b.id));
        if (!item) return null;
        return { category, itemId: item.id, itemName: item.name, itemIcon: item.icon };
    }
    const item = DICE_STYLE_LIST.find((d) => !progState.unlockedDiceStyles.includes(d.id));
    if (!item) return null;
    return { category, itemId: item.id, itemName: item.name, itemIcon: '🎲' };
}

/** Preview what today's category & reward will be */
export function getDailyRewardPreview(): {
    category: UnlockCategory;
    nextItem: UnlockedRewardResult | null;
    allUnlocked: boolean;
} {
    const startIdx = progState.dailyClaimCount % DAILY_ROTATION.length;
    for (let offset = 0; offset < DAILY_ROTATION.length; offset++) {
        const cat = DAILY_ROTATION[(startIdx + offset) % DAILY_ROTATION.length];
        const candidate = getNextLockedForCategory(cat);
        if (candidate) {
            return { category: cat, nextItem: candidate, allUnlocked: false };
        }
    }
    return { category: DAILY_ROTATION[startIdx], nextItem: null, allUnlocked: true };
}

function applyUnlock(category: UnlockCategory, itemId: string | number): void {
    if (category === 'token') {
        const id = itemId as TokenStyleId;
        if (!progState.unlockedTokens.includes(id)) {
            progState = { ...progState, unlockedTokens: [...progState.unlockedTokens, id] };
        }
    } else if (category === 'bg') {
        const idx = Number(itemId);
        if (!progState.unlockedBgs.includes(idx)) {
            progState = { ...progState, unlockedBgs: [...progState.unlockedBgs, idx] };
        }
    } else if (category === 'board') {
        const id = itemId as BoardThemeId;
        if (!progState.unlockedBoardThemes.includes(id)) {
            progState = { ...progState, unlockedBoardThemes: [...progState.unlockedBoardThemes, id] };
        }
    } else {
        const id = itemId as DiceStyleId;
        if (!progState.unlockedDiceStyles.includes(id)) {
            progState = { ...progState, unlockedDiceStyles: [...progState.unlockedDiceStyles, id] };
        }
    }
}

/** Claim 1 daily unlock rotating across Token -> Board Background -> Board Layout -> Dice Layout */
export function claimDailyBonus(now = Date.now()): UnlockedRewardResult {
    if (isDemo()) {
        return {
            category: getTodayCategory(),
            itemId: '',
            itemName: 'Demo Mode',
            itemIcon: '🎓',
        };
    }
    if (!canClaimDailyBonus(now)) {
        return (
            progState.lastRewardSummary || {
                category: getTodayCategory(),
                itemId: '',
                itemName: 'Already Claimed Today',
                itemIcon: '⏳',
            }
        );
    }

    const preview = getDailyRewardPreview();
    if (preview.nextItem) {
        applyUnlock(preview.nextItem.category, preview.nextItem.itemId);
        const result = preview.nextItem;
        progState = {
            ...progState,
            dailyClaimCount: progState.dailyClaimCount + 1,
            lastDailyClaimAt: now,
            lastRewardSummary: result,
        };
        saveAndNotify();
        return result;
    }

    const fallback: UnlockedRewardResult = {
        category: getTodayCategory(),
        itemId: 'all',
        itemName: 'All Rewards Unlocked!',
        itemIcon: '👑',
        allUnlocked: true,
    };
    progState = {
        ...progState,
        dailyClaimCount: progState.dailyClaimCount + 1,
        lastDailyClaimAt: now,
        lastRewardSummary: fallback,
    };
    saveAndNotify();
    return fallback;
}

/** Advance bonus unlock meter via Rewarded Ad (every 3 bonus watches unlocks 1 extra item in rotation) */
export function recordBonusAdProgress(): {
    progress: number;
    goal: number;
    unlockedReward: UnlockedRewardResult | null;
} {
    if (isDemo()) {
        return { progress: progState.bonusProgress, goal: BONUS_PROGRESS_GOAL, unlockedReward: null };
    }
    const nextProg = progState.bonusProgress + 1;
    if (nextProg >= BONUS_PROGRESS_GOAL) {
        const preview = getDailyRewardPreview();
        let reward: UnlockedRewardResult | null = null;
        if (preview.nextItem) {
            applyUnlock(preview.nextItem.category, preview.nextItem.itemId);
            reward = preview.nextItem;
        }
        progState = {
            ...progState,
            bonusProgress: 0,
            lastRewardSummary: reward || progState.lastRewardSummary,
        };
        saveAndNotify();
        return { progress: 0, goal: BONUS_PROGRESS_GOAL, unlockedReward: reward };
    }
    progState = {
        ...progState,
        bonusProgress: nextProg,
    };
    saveAndNotify();
    return { progress: nextProg, goal: BONUS_PROGRESS_GOAL, unlockedReward: null };
}

/** Unlock a specific item immediately (called from Settings "Unlock (Watch Ad)") */
export function unlockSpecificItem(category: UnlockCategory, itemId: string | number): UnlockedRewardResult {
    if (isDemo()) {
        return { category, itemId, itemName: String(itemId), itemIcon: CATEGORY_META[category].icon };
    }
    applyUnlock(category, itemId);
    let itemName = String(itemId);
    let itemIcon = CATEGORY_META[category].icon;
    if (category === 'token') {
        const found = TOKEN_STYLE_LIST.find((t) => t.id === itemId);
        if (found) {
            itemName = found.name;
            itemIcon = found.icon;
        }
    } else if (category === 'bg') {
        const idx = Number(itemId);
        itemName = BG_NAMES[idx] || `Arena ${idx + 1}`;
    } else if (category === 'board') {
        const found = BOARD_THEME_LIST.find((b) => b.id === itemId);
        if (found) {
            itemName = found.name;
            itemIcon = found.icon;
        }
    } else {
        const found = DICE_STYLE_LIST.find((d) => d.id === itemId);
        if (found) {
            itemName = found.name;
            itemIcon = '🎲';
        }
    }
    const summary: UnlockedRewardResult = { category, itemId, itemName, itemIcon };
    progState = {
        ...progState,
        lastRewardSummary: summary,
    };
    saveAndNotify();
    return summary;
}

export function getEffectiveStreakCount(now = Date.now()): number {
    const todayKey = getLocalDateKey(now);
    const yesterdayKey = getPreviousLocalDateKey(todayKey);
    const last = progState.dailyStreak.lastCompletedDateKey;
    if (!last || (last !== todayKey && last !== yesterdayKey)) {
        return 0;
    }
    return progState.dailyStreak.count;
}

export function areAllDailyMissionsComplete(missions = progState.dailyMissions): boolean {
    return missions.tasks.length > 0 && missions.tasks.every((t) => t.progress >= t.target);
}

/** Advance today's matching mission(s) cleanly and cap at target */
export function recordMissionEvent(
    event: DailyMissionEvent,
    amount = 1,
    now = Date.now(),
): { updated: boolean; tasks: DailyMissionTask[] } {
    if (isDemo()) return { updated: false, tasks: progState.dailyMissions.tasks };
    const safeAmount = Math.max(0, Math.floor(amount));
    if (safeAmount <= 0) return { updated: false, tasks: progState.dailyMissions.tasks };

    ensureDailyMissionsCurrent(now, false);
    let updated = false;
    const nextTasks = progState.dailyMissions.tasks.map((task) => {
        if (task.event !== event || task.progress >= task.target) return task;
        updated = true;
        return {
            ...task,
            progress: Math.min(task.target, task.progress + safeAmount),
        };
    });

    if (updated) {
        progState = {
            ...progState,
            dailyMissions: {
                ...progState.dailyMissions,
                tasks: nextTasks,
            },
        };
        saveAndNotify();
    }
    return { updated, tasks: progState.dailyMissions.tasks };
}

/** Record match completion once per matchKey (immune to online resyncs) */
export function recordMissionMatchCompleted(opts: {
    matchKey: string;
    won: boolean;
    now?: number;
}): boolean {
    if (isDemo()) return false;
    if (!opts.matchKey) return false;
    const now = opts.now ?? Date.now();
    ensureDailyMissionsCurrent(now, false);
    if (progState.recordedMissionMatchKeys.includes(opts.matchKey)) {
        return false;
    }
    const nextKeys = [...progState.recordedMissionMatchKeys, opts.matchKey].slice(-60);
    let updated = false;
    const nextTasks = progState.dailyMissions.tasks.map((task) => {
        const shouldInc = task.event === 'play' || (opts.won && task.event === 'win');
        if (!shouldInc || task.progress >= task.target) return task;
        updated = true;
        return {
            ...task,
            progress: Math.min(task.target, task.progress + 1),
        };
    });

    progState = {
        ...progState,
        recordedMissionMatchKeys: nextKeys,
        dailyMissions: updated
            ? {
                  ...progState.dailyMissions,
                  tasks: nextTasks,
              }
            : progState.dailyMissions,
    };
    saveAndNotify();
    return true;
}

/** Claim the Daily Chest once all 3 tasks are complete: updates streak, grants Gems, and advances bonus unlock progress */
export function claimDailyMissionChest(now = Date.now()): DailyChestClaimResult {
    if (isDemo()) {
        return {
            ok: false,
            gemsAwarded: 0,
            streakCount: progState.dailyStreak.count,
            streakCurrency: progState.dailyStreak.streakCurrency,
            bonusUnlockedReward: null,
        };
    }
    ensureDailyMissionsCurrent(now, false);
    if (progState.dailyMissions.claimedAll) {
        return {
            ok: false,
            alreadyClaimed: true,
            gemsAwarded: 0,
            streakCount: progState.dailyStreak.count,
            streakCurrency: progState.dailyStreak.streakCurrency,
            bonusUnlockedReward: null,
        };
    }
    if (!areAllDailyMissionsComplete(progState.dailyMissions)) {
        return {
            ok: false,
            incomplete: true,
            gemsAwarded: 0,
            streakCount: getEffectiveStreakCount(now),
            streakCurrency: progState.dailyStreak.streakCurrency,
            bonusUnlockedReward: null,
        };
    }

    const todayKey = getLocalDateKey(now);
    const yesterdayKey = getPreviousLocalDateKey(todayKey);
    const prevLast = progState.dailyStreak.lastCompletedDateKey;
    const nextStreakCount =
        prevLast === todayKey
            ? Math.max(1, progState.dailyStreak.count)
            : prevLast === yesterdayKey
            ? progState.dailyStreak.count + 1
            : 1;

    const taskGemSum = progState.dailyMissions.tasks.reduce((sum, t) => sum + t.rewardGems, 0);
    const streakBonus = Math.min(50, nextStreakCount * 10);
    const gemsAwarded = DAILY_CHEST_BASE_GEMS + taskGemSum + streakBonus;
    const nextCurrency = progState.dailyStreak.streakCurrency + gemsAwarded;

    // Advance existing bonusProgress meter toward a free catalog unlock
    const nextBonus = progState.bonusProgress + 1;
    let unlockedReward: UnlockedRewardResult | null = null;
    let finalBonusProgress = nextBonus;
    if (nextBonus >= BONUS_PROGRESS_GOAL) {
        const preview = getDailyRewardPreview();
        if (preview.nextItem) {
            applyUnlock(preview.nextItem.category, preview.nextItem.itemId);
            unlockedReward = preview.nextItem;
        }
        finalBonusProgress = 0;
    }

    progState = {
        ...progState,
        bonusProgress: finalBonusProgress,
        lastRewardSummary: unlockedReward || progState.lastRewardSummary,
        dailyMissions: {
            ...progState.dailyMissions,
            claimedAll: true,
        },
        dailyStreak: {
            count: nextStreakCount,
            lastCompletedDateKey: todayKey,
            streakCurrency: nextCurrency,
        },
    };
    saveAndNotify();
    return {
        ok: true,
        gemsAwarded,
        streakCount: nextStreakCount,
        streakCurrency: nextCurrency,
        bonusUnlockedReward: unlockedReward,
    };
}

export function getUnlockGemCost(category: UnlockCategory, itemId: string | number): number {
    if (category === 'bg') return 60;
    if (category === 'dice') return 65;
    if (category === 'board') return 75;
    const id = String(itemId);
    if (id === 'hero_mix') return 120;
    if (id.startsWith('hero_')) return 95;
    return 80;
}

function isItemUnlocked(category: UnlockCategory, itemId: string | number): boolean {
    if (category === 'token') return progState.unlockedTokens.includes(itemId as TokenStyleId);
    if (category === 'bg') return progState.unlockedBgs.includes(Number(itemId));
    if (category === 'board') return progState.unlockedBoardThemes.includes(itemId as BoardThemeId);
    return progState.unlockedDiceStyles.includes(itemId as DiceStyleId);
}

/** Spend Streak Gems to directly unlock any locked catalog item */
export function unlockWithStreakCurrency(category: UnlockCategory, itemId: string | number): GemUnlockResult {
    const cost = getUnlockGemCost(category, itemId);
    if (isDemo()) {
        return {
            ok: false,
            cost,
            remainingCurrency: progState.dailyStreak.streakCurrency,
            reason: 'Disabled in demo mode',
        };
    }
    if (isItemUnlocked(category, itemId)) {
        return {
            ok: false,
            cost,
            remainingCurrency: progState.dailyStreak.streakCurrency,
            reason: 'Already unlocked',
        };
    }
    if (progState.dailyStreak.streakCurrency < cost) {
        const needed = cost - progState.dailyStreak.streakCurrency;
        return {
            ok: false,
            cost,
            remainingCurrency: progState.dailyStreak.streakCurrency,
            reason: `Need ${needed} more 💎 Gems`,
        };
    }
    progState = {
        ...progState,
        dailyStreak: {
            ...progState.dailyStreak,
            streakCurrency: progState.dailyStreak.streakCurrency - cost,
        },
    };
    const reward = unlockSpecificItem(category, itemId);
    return {
        ok: true,
        cost,
        remainingCurrency: progState.dailyStreak.streakCurrency,
        reward,
    };
}

export function resetProgressionForTest(now = Date.now()): void {
    progState = defaultProgression(now);
    saveAndNotify();
}
