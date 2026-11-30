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

export interface ProgressionState {
    unlockedTokens: TokenStyleId[];
    unlockedBgs: number[];
    unlockedBoardThemes: BoardThemeId[];
    unlockedDiceStyles: DiceStyleId[];
    dailyClaimCount: number;
    lastDailyClaimAt: number;
    bonusProgress: number; // 0..2; reaching 3 grants 1 bonus unlock from rotation & resets to 0
    lastRewardSummary: UnlockedRewardResult | null;
}

const VALID_TOKEN_IDS = new Set<string>(TOKEN_STYLE_LIST.map((t) => t.id));
const VALID_BOARD_IDS = new Set<string>(BOARD_THEME_LIST.map((b) => b.id));
const VALID_DICE_IDS = new Set<string>(DICE_STYLE_LIST.map((d) => d.id));

function defaultProgression(): ProgressionState {
    return {
        unlockedTokens: ['default'],
        unlockedBgs: [0],
        unlockedBoardThemes: ['classic'],
        unlockedDiceStyles: ['classic'],
        dailyClaimCount: 0,
        lastDailyClaimAt: 0,
        bonusProgress: 0,
        lastRewardSummary: null,
    };
}

function sanitizeProgression(raw: unknown): ProgressionState {
    const def = defaultProgression();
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
