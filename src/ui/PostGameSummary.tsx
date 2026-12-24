import { colorName, tr } from '../i18n';
import { COLORS } from '../game/rules';
import type { PlayerCfg } from '../state/store';
import { getAiAdaptationSummary, useAdaptiveAiProfile } from '../state/aiAdaptiveProfile';

export interface SummaryLeaderboardRow {
    idx: number;
    pct: number;
    captures: number;
    timesCaptured: number;
    penalties: number;
    isActive: boolean;
    rankIdx: number;
    purse?: number;
}

export interface PostGameSummaryProps {
    rows: SummaryLeaderboardRow[];
    winnerIdx: number;
    matchDurationSec: number | null;
    players: PlayerCfg[];
    lang: string;
    isMultiplayer: boolean;
    mySeatIdx: number | null;
    onWatchFireworks: () => void;
    onMainMenu: () => void;
    onPlayAgain: () => void;
}

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

function cleanPlayerName(raw: string): string {
    if (!raw) return '';
    return raw.replace(/\s*#[a-zA-Z0-9_-]+$/, '').trim();
}

export function formatMatchDuration(sec: number | null): string {
    if (sec === null || !Number.isFinite(sec) || sec < 0) return '00:00';
    const whole = Math.max(0, Math.round(sec));
    const mins = Math.floor(whole / 60);
    const secs = whole % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PostGameSummary({
    rows,
    winnerIdx,
    matchDurationSec,
    players,
    lang,
    isMultiplayer,
    mySeatIdx,
    onWatchFireworks,
    onMainMenu,
    onPlayAgain,
}: PostGameSummaryProps) {
    const nm = (i: number) => {
        const raw = (players[i]?.name || '').trim();
        const n = cleanPlayerName(raw);
        return !n || ['red', 'green', 'yellow', 'cyan', 'blue'].includes(n.toLowerCase()) ? colorName(lang, i) : n;
    };

    const totalCaptures = rows.reduce((sum, r) => sum + (r.captures || 0), 0);
    const showPurse = rows.some((r) => typeof r.purse === 'number');
    const aiProfile = useAdaptiveAiProfile();
    const aiSummary = getAiAdaptationSummary(aiProfile);
    const hasLocalAi = !isMultiplayer && rows.some((r) => r.isActive && players[r.idx]?.ai);

    const personalSeat = (() => {
        if (isMultiplayer && mySeatIdx !== null && mySeatIdx >= 0 && mySeatIdx <= 3) return mySeatIdx;
        const firstHuman = rows.find((r) => r.isActive && !players[r.idx]?.ai);
        return firstHuman ? firstHuman.idx : winnerIdx;
    })();
    const personalRow = rows.find((r) => r.idx === personalSeat) ?? rows[0];
    const personalWon = personalRow.idx === winnerIdx;

    const podiumCandidates = rows.filter((r) => r.isActive).slice(0, 3);
    const podiumStyles = [
        {
            medal: '1st',
            icon: '🥇',
            cardCls: 'border-[#ffb703]/70 bg-[#05121d]',
            textCls: 'text-[#ffb703]',
        },
        {
            medal: '2nd',
            icon: '🥈',
            cardCls: 'border-[#e2e8f0]/45 bg-[#05121d]',
            textCls: 'text-[#e2e8f0]',
        },
        {
            medal: '3rd',
            icon: '🥉',
            cardCls: 'border-[#FC734D]/60 bg-[#05121d]',
            textCls: 'text-[#FC734D]',
        },
    ];

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#02070A]/84 backdrop-blur-sm overflow-y-auto p-3 sm:p-5 select-none"
            role="dialog"
            aria-modal="true"
            aria-label="Post-game summary leaderboard"
        >
            <div className="frost-box winner-card-enter relative w-full max-w-2xl my-auto rounded-2xl border border-[#0297DE]/65 text-[#f8fafc] shadow-[0_24px_80px_rgba(2,7,10,0.85)] overflow-hidden">
                {/* Champion Header */}
                <div className="px-4 sm:px-6 pt-5 pb-4 border-b border-[#0297DE]/30 bg-[#05121d]/90">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <div
                                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 border border-[#0297DE]/50 shadow-inner"
                                style={{ backgroundColor: `${hex(COLORS[winnerIdx])}33` }}
                            >
                                <span>{players[winnerIdx]?.avatar || '👑'}</span>
                            </div>
                            <div className="min-w-0">
                                <div className="text-[11px] font-black uppercase tracking-[0.18em] text-[#FC734D]">
                                    Match Complete • Champion
                                </div>
                                <h2 className="text-xl sm:text-2xl font-black text-[#f8fafc] truncate flex items-center gap-2">
                                    <span>👑 {nm(winnerIdx)} Wins!</span>
                                    <span
                                        className="inline-block w-2.5 h-2.5 rounded-sm shrink-0 border border-white/50"
                                        style={{ backgroundColor: hex(COLORS[winnerIdx]) }}
                                        aria-hidden="true"
                                    />
                                </h2>
                                <p className="text-xs sm:text-sm font-semibold text-[#38bdf8] mt-0.5">
                                    {personalWon
                                        ? `You finished #1 — Victory! (${personalRow.captures} captures)`
                                        : `Your finish: #${personalRow.rankIdx + 1} (${nm(personalRow.idx)} • ${personalRow.pct}%)`}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 shrink-0">
                            <div className="rounded-xl border border-[#0297DE]/35 bg-[#02070A]/80 px-3 py-2 text-center">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
                                    Match Time
                                </div>
                                <div className="text-base sm:text-lg font-black font-mono tabular-nums text-[#ffb703]">
                                    {formatMatchDuration(matchDurationSec)}
                                </div>
                            </div>
                            <div className="rounded-xl border border-[#0297DE]/35 bg-[#02070A]/80 px-3 py-2 text-center">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
                                    Total Captures
                                </div>
                                <div className="text-base sm:text-lg font-black font-mono tabular-nums text-[#00ff66]">
                                    {totalCaptures}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="px-4 sm:px-6 py-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0297DE]/35 bg-[#05121d]/85 px-3 py-1.5 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-black uppercase tracking-wider text-[#38bdf8]">
                            <span className="px-1.5 py-0.5 rounded bg-[#0297DE]/20 border border-[#0297DE]/50 text-[#f8fafc] text-[10px]">
                                CASUAL
                            </span>
                            <span>Casual Match Standings (Unverified)</span>
                        </span>
                        <span className="text-slate-300 font-semibold text-[10px]">
                            Virtual scores only • No buying, cash-out, or prizes
                        </span>
                        {hasLocalAi && (
                            <span
                                className="w-full sm:w-auto text-[10px] font-bold text-[#38bdf8] flex items-center gap-1"
                                title="AI learns only on your device (localStorage)"
                            >
                                <span>🧠</span>
                                <span>
                                    Device AI Lv.{aiSummary.level}/10 ({aiSummary.tierName} • {aiSummary.styleTag})
                                </span>
                            </span>
                        )}
                    </div>

                    {/* Top-3 Podium Strip */}
                    {podiumCandidates.length > 0 && (
                        <section aria-label="Top 3 podium">
                            <div
                                className={`grid gap-2.5 ${
                                    podiumCandidates.length === 1
                                        ? 'grid-cols-1'
                                        : podiumCandidates.length === 2
                                        ? 'grid-cols-2'
                                        : 'grid-cols-3'
                                }`}
                            >
                                {podiumCandidates.map((r, idx) => {
                                    const st = podiumStyles[idx] ?? podiumStyles[2];
                                    return (
                                        <div
                                            key={r.idx}
                                            className={`rounded-xl border px-3 py-2.5 flex flex-col justify-between ${st.cardCls}`}
                                        >
                                            <div className="flex items-center justify-between gap-1.5">
                                                <span className={`text-xs font-black uppercase tracking-wider ${st.textCls}`}>
                                                    {st.icon} {st.medal}
                                                </span>
                                                <span
                                                    className="w-2.5 h-2.5 rounded-sm border border-white/50 shrink-0"
                                                    style={{ backgroundColor: hex(COLORS[r.idx]) }}
                                                    aria-hidden="true"
                                                />
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-1.5 min-w-0">
                                                <span className="text-lg shrink-0">{players[r.idx]?.avatar || '🎲'}</span>
                                                <span className="font-bold text-xs sm:text-sm text-white truncate">
                                                    {nm(r.idx)}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-[11px] font-semibold text-white/75 mt-1.5 tabular-nums">
                                                <span>{r.pct}%</span>
                                                <span>⚔️ {r.captures}</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </section>
                    )}

                    {/* Full 4-Player Leaderboard Table */}
                    <section aria-label="4-player standings table">
                        <div className="overflow-x-auto rounded-xl border border-white/12 bg-black/30">
                            <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                <thead>
                                    <tr className="border-b border-white/12 bg-white/[0.04] text-[11px] uppercase tracking-wider text-slate-300 font-bold">
                                        <th scope="col" className="py-2.5 px-3">Position (Casual)</th>
                                        <th scope="col" className="py-2.5 px-3">Player</th>
                                        <th scope="col" className="py-2.5 px-3 text-right">Captures</th>
                                        <th scope="col" className="py-2.5 px-3 text-right">Captured (by opp.)</th>
                                        {showPurse && (
                                            <th scope="col" className="py-2.5 px-3 text-right">Casual Score</th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/8">
                                    {rows.map((r) => {
                                        const isWinnerRow = r.rankIdx === 0;
                                        const isPersonalRow = r.idx === personalSeat && r.isActive;
                                        return (
                                            <tr
                                                key={r.idx}
                                                className={`${
                                                    isWinnerRow
                                                        ? 'bg-amber-500/12'
                                                        : isPersonalRow
                                                        ? 'bg-cyan-500/10'
                                                        : !r.isActive
                                                        ? 'opacity-50'
                                                        : 'hover:bg-white/[0.03]'
                                                }`}
                                            >
                                                <td className="py-2.5 px-3 font-black tabular-nums whitespace-nowrap">
                                                    <span className={isWinnerRow ? 'text-amber-300' : 'text-slate-200'}>
                                                        #{r.rankIdx + 1}
                                                    </span>
                                                </td>
                                                <td className="py-2.5 px-3">
                                                    <div className="flex items-center gap-2 min-w-[140px]">
                                                        <span
                                                            className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/50"
                                                            style={{ backgroundColor: hex(COLORS[r.idx]) }}
                                                            aria-hidden="true"
                                                        />
                                                        <span className="text-base shrink-0">{players[r.idx]?.avatar || '🎲'}</span>
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="font-bold text-white truncate max-w-[120px] sm:max-w-[165px]">
                                                                    {nm(r.idx)}
                                                                </span>
                                                                {isPersonalRow && (
                                                                    <span className="text-[10px] font-bold uppercase tracking-wide text-cyan-300">
                                                                        (You)
                                                                    </span>
                                                                )}
                                                                {!r.isActive && (
                                                                    <span className="text-[10px] font-semibold text-slate-400">
                                                                        (Inactive)
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-2 mt-1">
                                                                <div className="flex-1 h-1.5 rounded-sm bg-white/10 overflow-hidden">
                                                                    <div
                                                                        className="h-full rounded-sm transition-[width] duration-500 ease-out"
                                                                        style={{
                                                                            width: `${r.pct}%`,
                                                                            backgroundColor: hex(COLORS[r.idx]),
                                                                        }}
                                                                    />
                                                                </div>
                                                                <span className="text-[11px] font-bold font-mono tabular-nums text-white/80 w-9 text-right">
                                                                    {r.pct}%
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-emerald-300">
                                                    {r.isActive ? r.captures : '—'}
                                                </td>
                                                <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-rose-300">
                                                    {r.isActive ? r.timesCaptured : '—'}
                                                </td>
                                                {showPurse && (
                                                    <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-amber-300">
                                                        {typeof r.purse === 'number' ? `${r.purse} pts` : '—'}
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Action Buttons: Watch Fireworks, Main Menu, Play Again */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                        <button
                            type="button"
                            onClick={onWatchFireworks}
                            className="dice-silver-badge min-h-[44px] px-4 py-2.5 rounded-xl active:scale-[0.98] font-black text-sm transition-all cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-[#38bdf8] focus-visible:outline-offset-2"
                        >
                            <span>🎆</span>
                            <span>Watch Fireworks</span>
                        </button>

                        <button
                            type="button"
                            onClick={onMainMenu}
                            className="btn-sec-blue min-h-[44px] px-4 py-2.5 rounded-xl active:scale-[0.98] font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-[#38bdf8] focus-visible:outline-offset-2"
                        >
                            <span>🏠</span>
                            <span>Main Menu</span>
                        </button>

                        <button
                            type="button"
                            onClick={onPlayAgain}
                            className="btn-cta-orange min-h-[44px] px-4 py-2.5 rounded-xl active:scale-[0.98] font-black text-sm transition-all cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
                        >
                            <span>🔄</span>
                            <span>{isMultiplayer ? 'Play Again' : tr(lang, 'again') || 'Play Again'}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
