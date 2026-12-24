import { useSyncExternalStore } from 'react';
import { safeStorage } from './storage';
import { colorName } from '../i18n';
import type { PlayerCfg, RankRow } from './store';
import { isDemo } from '../game/demoMode';

export const MATCH_HISTORY_STORAGE_KEY = 'ludo4_match_history_v1';
export const MAX_MATCH_HISTORY_RECORDS = 100;

export interface MatchHistoryPlayerRow {
    idx: number;
    name: string;
    avatar: string;
    ai: boolean;
    isActive: boolean;
    pct: number;
    captures: number;
    timesCaptured: number;
    penalties: number;
    rank: number;
    purse?: number;
}

export interface MatchHistoryRecord {
    id: string;
    matchKey: string;
    playedAt: number;
    mode: 2 | 4;
    isOnline: boolean;
    winnerIdx: number;
    winnerName: string;
    winnerAvatar: string;
    personalSeat: number;
    won: boolean;
    personalCaptures: number;
    personalTimesCaptured: number;
    durationSec: number | null;
    players: MatchHistoryPlayerRow[];
}

export interface MatchHistorySummary {
    totalGames: number;
    wins: number;
    losses: number;
    winRatePct: number;
    totalCapturesMade: number;
    totalTimesCaptured: number;
    minDurationSec: number | null;
    maxDurationSec: number | null;
}

export interface RecordCompletedMatchInput {
    matchKey: string;
    result: RankRow[];
    winner: number;
    durationSec: number | null;
    isOnline: boolean;
    personalSeat?: number | null;
    players?: PlayerCfg[];
    active?: boolean[];
    mode?: 2 | 4;
    lang?: string;
    playedAt?: number;
}

function cleanPlayerName(raw: string): string {
    if (!raw) return '';
    return raw.replace(/\s*#[a-zA-Z0-9_-]+$/, '').trim();
}

function sanitizeNonNegInt(value: unknown): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
    return Math.max(0, Math.round(value));
}

function sanitizeDuration(value: unknown): number | null {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
    return Math.max(1, Math.round(value));
}

function isValidPlayerRow(raw: unknown): raw is MatchHistoryPlayerRow {
    if (!raw || typeof raw !== 'object') return false;
    const r = raw as Partial<MatchHistoryPlayerRow>;
    return (
        typeof r.idx === 'number' &&
        r.idx >= 0 &&
        r.idx <= 3 &&
        typeof r.name === 'string' &&
        typeof r.rank === 'number'
    );
}

function isValidRecord(raw: unknown): raw is MatchHistoryRecord {
    if (!raw || typeof raw !== 'object') return false;
    const r = raw as Partial<MatchHistoryRecord>;
    return (
        typeof r.id === 'string' &&
        typeof r.matchKey === 'string' &&
        typeof r.playedAt === 'number' &&
        Number.isFinite(r.playedAt) &&
        typeof r.winnerIdx === 'number' &&
        typeof r.won === 'boolean' &&
        Array.isArray(r.players) &&
        r.players.every(isValidPlayerRow)
    );
}

let cachedRecords: MatchHistoryRecord[] | null = null;
const recordedKeys = new Set<string>();
const historyListeners = new Set<() => void>();

function notifyListeners(): void {
    historyListeners.forEach((cb) => cb());
}

export function loadMatchHistory(): MatchHistoryRecord[] {
    if (cachedRecords !== null) return cachedRecords;
    try {
        const raw = safeStorage.getItem(MATCH_HISTORY_STORAGE_KEY);
        if (!raw) {
            cachedRecords = [];
            return cachedRecords;
        }
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            cachedRecords = [];
            return cachedRecords;
        }
        const valid = parsed
            .filter(isValidRecord)
            .sort((a, b) => b.playedAt - a.playedAt)
            .slice(0, MAX_MATCH_HISTORY_RECORDS);
        for (const rec of valid) recordedKeys.add(rec.matchKey);
        cachedRecords = valid;
        return cachedRecords;
    } catch {
        cachedRecords = [];
        return cachedRecords;
    }
}

export function subscribeMatchHistory(cb: () => void): () => void {
    historyListeners.add(cb);
    return () => {
        historyListeners.delete(cb);
    };
}

export function useMatchHistory(): MatchHistoryRecord[] {
    return useSyncExternalStore(subscribeMatchHistory, loadMatchHistory);
}

export function resetMatchHistoryCacheForTest(): void {
    cachedRecords = null;
    recordedKeys.clear();
}

export function clearMatchHistory(): void {
    if (isDemo()) return;
    cachedRecords = [];
    recordedKeys.clear();
    safeStorage.removeItem(MATCH_HISTORY_STORAGE_KEY);
    notifyListeners();
}

export function resolvePersonalSeat(
    players: PlayerCfg[] | undefined,
    active: boolean[] | undefined,
    isOnline: boolean,
    explicitSeat: number | null | undefined,
): number {
    if (isOnline && typeof explicitSeat === 'number' && explicitSeat >= 0 && explicitSeat <= 3) {
        return explicitSeat;
    }
    if (players && active) {
        const firstHuman = [0, 1, 2, 3].find((i) => !!active[i] && !players[i]?.ai);
        if (typeof firstHuman === 'number') return firstHuman;
    }
    if (players) {
        const anyHuman = [0, 1, 2, 3].find((i) => !players[i]?.ai);
        if (typeof anyHuman === 'number') return anyHuman;
    }
    if (active) {
        const firstActive = [0, 1, 2, 3].find((i) => !!active[i]);
        if (typeof firstActive === 'number') return firstActive;
    }
    return 0;
}

export function recordCompletedMatch(input: RecordCompletedMatchInput): MatchHistoryRecord | null {
    if (isDemo()) return null;
    const existing = loadMatchHistory();
    if (!input.matchKey || recordedKeys.has(input.matchKey) || existing.some((r) => r.matchKey === input.matchKey)) {
        return null;
    }

    const lang = input.lang || 'en';
    const playersCfg = input.players ?? [];
    const activeFlags = input.active ?? [true, true, true, true];
    const safeWinner = input.winner >= 0 && input.winner <= 3 ? input.winner : input.result[0]?.idx ?? 0;

    const getName = (seatIdx: number): string => {
        const raw = (playersCfg[seatIdx]?.name || '').trim();
        const cleaned = cleanPlayerName(raw);
        if (!cleaned || ['red', 'green', 'yellow', 'cyan', 'blue'].includes(cleaned.toLowerCase())) {
            return colorName(lang, seatIdx);
        }
        return cleaned;
    };

    const bySeat = new Map<number, RankRow>();
    for (const r of input.result) {
        if (r && typeof r.idx === 'number' && r.idx >= 0 && r.idx <= 3) {
            bySeat.set(r.idx, r);
        }
    }

    const orderedRows: MatchHistoryPlayerRow[] = [];
    input.result.forEach((r, k) => {
        if (!r || r.idx < 0 || r.idx > 3) return;
        const cfg = playersCfg[r.idx];
        orderedRows.push({
            idx: r.idx,
            name: getName(r.idx),
            avatar: cfg?.avatar || '🎲',
            ai: !!cfg?.ai,
            isActive: activeFlags[r.idx] ?? true,
            pct: r.idx === safeWinner ? 100 : Math.max(0, Math.min(100, Math.round(r.pct || 0))),
            captures: sanitizeNonNegInt(r.captures),
            timesCaptured: sanitizeNonNegInt(r.timesCaptured),
            penalties: sanitizeNonNegInt(r.penalties),
            rank: typeof r.rank === 'number' && r.rank > 0 ? r.rank : k + 1,
            purse: typeof r.purse === 'number' ? r.purse : undefined,
        });
    });

    for (let seat = 0; seat < 4; seat++) {
        if (bySeat.has(seat)) continue;
        const cfg = playersCfg[seat];
        orderedRows.push({
            idx: seat,
            name: getName(seat),
            avatar: cfg?.avatar || '🎲',
            ai: !!cfg?.ai,
            isActive: false,
            pct: 0,
            captures: 0,
            timesCaptured: 0,
            penalties: 0,
            rank: orderedRows.length + 1,
        });
    }

    const personalSeat = resolvePersonalSeat(playersCfg, activeFlags, input.isOnline, input.personalSeat);
    const personalRow = orderedRows.find((r) => r.idx === personalSeat) ?? orderedRows[0];
    const winnerRow = orderedRows.find((r) => r.idx === safeWinner) ?? orderedRows[0];
    const activeCount = orderedRows.filter((r) => r.isActive).length;
    const mode: 2 | 4 = input.mode === 2 || activeCount <= 2 ? 2 : 4;
    const playedAt = typeof input.playedAt === 'number' && Number.isFinite(input.playedAt) ? input.playedAt : Date.now();

    const record: MatchHistoryRecord = {
        id: `${playedAt}_${Math.random().toString(36).slice(2, 8)}`,
        matchKey: input.matchKey,
        playedAt,
        mode,
        isOnline: input.isOnline,
        winnerIdx: safeWinner,
        winnerName: winnerRow?.name || colorName(lang, safeWinner),
        winnerAvatar: winnerRow?.avatar || '👑',
        personalSeat,
        won: personalSeat === safeWinner,
        personalCaptures: personalRow?.captures ?? 0,
        personalTimesCaptured: personalRow?.timesCaptured ?? 0,
        durationSec: sanitizeDuration(input.durationSec),
        players: orderedRows,
    };

    const next = [record, ...existing].slice(0, MAX_MATCH_HISTORY_RECORDS);
    recordedKeys.add(input.matchKey);
    cachedRecords = next;
    safeStorage.setItem(MATCH_HISTORY_STORAGE_KEY, JSON.stringify(next));
    notifyListeners();
    return record;
}

export function computeMatchHistorySummary(records: MatchHistoryRecord[]): MatchHistorySummary {
    const totalGames = records.length;
    let wins = 0;
    let totalCapturesMade = 0;
    let totalTimesCaptured = 0;
    let minDurationSec: number | null = null;
    let maxDurationSec: number | null = null;

    for (const r of records) {
        if (r.won) wins++;
        totalCapturesMade += sanitizeNonNegInt(r.personalCaptures);
        totalTimesCaptured += sanitizeNonNegInt(r.personalTimesCaptured);
        if (typeof r.durationSec === 'number' && Number.isFinite(r.durationSec) && r.durationSec > 0) {
            minDurationSec = minDurationSec === null ? r.durationSec : Math.min(minDurationSec, r.durationSec);
            maxDurationSec = maxDurationSec === null ? r.durationSec : Math.max(maxDurationSec, r.durationSec);
        }
    }

    const losses = totalGames - wins;
    const winRatePct = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

    return {
        totalGames,
        wins,
        losses,
        winRatePct,
        totalCapturesMade,
        totalTimesCaptured,
        minDurationSec,
        maxDurationSec,
    };
}
