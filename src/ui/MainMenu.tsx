import { useEffect, useState } from 'react';
import { store, useStore } from '../state/store';
import { useMatchHistory } from '../state/matchHistory';
import { tr } from '../i18n';
import { preloadRewardedAd, showRewardedAd } from '../sdk/adService';
import {
    BONUS_PROGRESS_GOAL,
    CATEGORY_META,
    areAllDailyMissionsComplete,
    canClaimDailyBonus,
    claimDailyBonus,
    ensureDailyMissionsCurrent,
    getDailyCooldownMs,
    getDailyRewardPreview,
    getEffectiveStreakCount,
    recordBonusAdProgress,
    useProgression,
    type UnlockedRewardResult,
} from '../sdk/progression';

function formatCountdown(ms: number): string {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function DailyRewardCard({ compact = false }: { compact?: boolean }) {
    const prog = useProgression();
    const [nowMs, setNowMs] = useState(() => Date.now());
    const [flashReward, setFlashReward] = useState<UnlockedRewardResult | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const cooldownMs = getDailyCooldownMs(nowMs);
    const ready = canClaimDailyBonus(nowMs);
    const preview = getDailyRewardPreview();
    const catMeta = CATEGORY_META[preview.category];
    const dayNum = prog.dailyClaimCount + 1;

    useEffect(() => {
        void preloadRewardedAd('daily_bonus_progress');
    }, []);

    useEffect(() => {
        if (ready) return;
        const id = window.setInterval(() => setNowMs(Date.now()), 1000);
        return () => window.clearInterval(id);
    }, [ready]);

    const handleClaimDaily = () => {
        setErrorMsg(null);
        const res = claimDailyBonus(Date.now());
        setNowMs(Date.now());
        setFlashReward(res);
        window.setTimeout(() => setFlashReward(null), 4500);
    };

    const handleWatchBonusAd = () => {
        setErrorMsg(null);
        showRewardedAd({
            placement: 'daily_bonus_progress',
            title: 'Bonus Unlock Progress',
            rewardLabel: `Watch ad to advance bonus unlock (${prog.bonusProgress + 1}/${BONUS_PROGRESS_GOAL})`,
            onAdComplete: () => {
                const res = recordBonusAdProgress();
                if (res.unlockedReward) {
                    setFlashReward(res.unlockedReward);
                    window.setTimeout(() => setFlashReward(null), 4500);
                }
            },
            onAdError: (reason) => {
                setErrorMsg(reason || 'Watch complete ad for bonus progress');
                window.setTimeout(() => setErrorMsg(null), 3000);
            },
        });
    };

    return (
        <div
            id="daily-reward-card"
            className={`w-full rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-950/60 via-slate-950/85 to-cyan-950/60 backdrop-blur-md shadow-lg ${
                compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
            }`}
        >
            <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black text-amber-300 uppercase tracking-wide truncate">
                        <span>🎡 Day {dayNum} Daily Spin</span>
                        <span className="text-cyan-300">• {catMeta.icon} {catMeta.dayLabel}</span>
                    </div>
                    <div className="text-[10px] text-white/75 truncate font-semibold">
                        {flashReward
                            ? `Unlocked: ${flashReward.itemIcon} ${flashReward.itemName}!`
                            : errorMsg
                            ? errorMsg
                            : preview.nextItem
                            ? `Next: ${preview.nextItem.itemIcon} ${preview.nextItem.itemName}`
                            : 'All 4 categories unlocked!'}
                    </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    <button
                        type="button"
                        disabled={!ready}
                        onClick={handleClaimDaily}
                        className={`rounded-lg font-black text-[10px] sm:text-xs px-2.5 py-1 transition-all whitespace-nowrap ${
                            ready
                                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow cursor-pointer hover:brightness-110 active:scale-95'
                                : 'bg-white/10 text-cyan-200/80 border border-white/15 cursor-not-allowed font-mono'
                        }`}
                    >
                        {ready ? '🎁 Claim' : `⏳ ${formatCountdown(cooldownMs)}`}
                    </button>

                    <button
                        type="button"
                        onClick={handleWatchBonusAd}
                        title="Watch Rewarded Ad for Bonus Unlock Progress"
                        className="rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 font-black text-[10px] px-2 py-1 transition-all cursor-pointer whitespace-nowrap"
                    >
                        🎬 +{prog.bonusProgress}/{BONUS_PROGRESS_GOAL}
                    </button>
                </div>
            </div>
        </div>
    );
}

function DailyMissionsPill() {
    const prog = useProgression();
    const [nowMs, setNowMs] = useState(() => Date.now());

    useEffect(() => {
        ensureDailyMissionsCurrent(Date.now());
        const id = window.setInterval(() => {
            const now = Date.now();
            setNowMs(now);
            ensureDailyMissionsCurrent(now);
        }, 15000);
        return () => window.clearInterval(id);
    }, []);

    const tasks = prog.dailyMissions.tasks;
    const doneCount = tasks.filter((t) => t.progress >= t.target).length;
    const allDone = areAllDailyMissionsComplete(prog.dailyMissions);
    const chestReady = allDone && !prog.dailyMissions.claimedAll;
    const streakCount = getEffectiveStreakCount(nowMs);
    const gems = prog.dailyStreak.streakCurrency;

    return (
        <button
            id="daily-missions-pill"
            type="button"
            onClick={() => store.patch({ modal: 'missions' })}
            className={`w-full rounded-xl border px-2.5 py-1.5 flex items-center justify-between gap-2 backdrop-blur-md shadow transition-all cursor-pointer active:scale-[0.99] ${
                chestReady
                    ? 'border-amber-300/80 bg-gradient-to-r from-amber-500/25 via-emerald-950/75 to-cyan-950/75 hover:brightness-110'
                    : 'border-cyan-400/35 bg-slate-950/75 hover:border-cyan-300/65 hover:bg-slate-900/85'
            }`}
        >
            <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs sm:text-sm" aria-hidden="true">🎯</span>
                <span className="font-black text-[11px] sm:text-xs text-white truncate">
                    Daily Missions
                </span>
                <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${
                        allDone ? 'bg-emerald-400/25 text-emerald-200 border border-emerald-400/40' : 'bg-cyan-400/15 text-cyan-200 border border-cyan-400/30'
                    }`}
                >
                    {doneCount}/{tasks.length}
                </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
                <span className="rounded-md bg-orange-500/20 border border-orange-400/40 px-1.5 py-0.5 text-[10px] font-black text-orange-200">
                    🔥 {streakCount}d
                </span>
                <span className="rounded-md bg-fuchsia-500/20 border border-fuchsia-400/40 px-1.5 py-0.5 text-[10px] font-black text-fuchsia-200">
                    💎 {gems}
                </span>
                {chestReady ? (
                    <span className="rounded-md bg-gradient-to-r from-amber-400 to-yellow-300 px-1.5 py-0.5 text-[10px] font-black text-slate-950 animate-pulse">
                        🎁 Claim
                    </span>
                ) : prog.dailyMissions.claimedAll ? (
                    <span className="text-[10px] font-black text-emerald-300">✅</span>
                ) : (
                    <span className="text-cyan-300 font-bold text-xs">→</span>
                )}
            </div>
        </button>
    );
}

export function MainMenu() {
    const lang = useStore((s) => s.settings.lang);
    const mode = useStore((s) => s.mode);
    const landscape = useStore((s) => s.landscape);
    const historyRecords = useMatchHistory();
    const T = (k: string) => tr(lang, k);

    const historySub =
        historyRecords.length > 0
            ? `${historyRecords.length} ${historyRecords.length === 1 ? 'game' : 'games'} · ${T('historyD')}`
            : T('historyD');

    const primaryItem = { label: T('pass'), sub: T('passD'), on: () => store.patch({ phase: 'setup' }) };
    const splitItems = [
        { label: T('tour'), sub: T('tourD'), on: () => store.patch({ modal: 'tournament' }) },
        { label: T('history'), sub: historySub, on: () => store.patch({ modal: 'history' }) },
    ];
    const remainingItems: { label: string; sub: string; on: () => void }[] = [
        { label: T('invite'), sub: T('inviteD'), on: () => store.patch({ modal: 'invite' }) },
        { label: T('how'), sub: T('howD'), on: () => store.patch({ modal: 'howto' }) },
        { label: T('settings'), sub: T('settingsD'), on: () => store.patch({ modal: 'settings' }) },
    ];

    const renderMenuBtn = (it: { label: string; sub: string; on: () => void }, compactBtn = false) => (
        <button
            key={it.label}
            type="button"
            onClick={it.on}
            className={`flex items-center justify-between rounded-xl border border-cyan-300/30 ${
                landscape ? 'bg-black/65 hover:bg-slate-900/80' : 'bg-black/75 hover:bg-slate-900/90'
            } hover:border-cyan-400/60 ${
                compactBtn ? 'px-3 py-2 sm:py-2.5' : landscape ? 'px-4 py-2 sm:py-2.5' : 'px-4 py-2'
            } text-left backdrop-blur transition-all active:scale-[0.98] shadow cursor-pointer group min-w-0`}
        >
            <div className="min-w-0 flex-1">
                <div className="font-black tracking-wide text-white group-hover:text-cyan-200 text-xs sm:text-sm truncate">
                    {it.label}
                </div>
                <div className="text-white/60 text-[10px] sm:text-xs truncate">
                    {it.sub}
                </div>
            </div>
            <span className="text-cyan-400 font-bold text-xs opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0 ml-2">
                →
            </span>
        </button>
    );

    if (landscape) {
        /* LANDSCAPE MOBILE & WEB SCREEN ADJUSTMENT: Fits perfectly without crawling */
        return (
            <div className="menu circuit absolute inset-0 flex items-center justify-center p-3 sm:p-6 overflow-hidden select-none">
                <div className="w-full max-w-5xl h-full max-h-[96dvh] grid grid-cols-12 gap-3 sm:gap-6 items-center">
                    {/* Left Column: Branding, Thumbnail, Title & Mode */}
                    <div className="col-span-5 flex flex-col items-center justify-between text-center p-2.5 sm:p-3 bg-slate-950/60 rounded-2xl border border-cyan-400/30 backdrop-blur-md h-full max-h-[92dvh] overflow-hidden">
                        <div
                            className="flex items-center justify-center relative mb-2 shrink-0 w-full max-w-[190px] aspect-[16/9] rounded-xl overflow-hidden border border-amber-500/50 shadow-lg shadow-amber-950/60"
                        >
                            <img
                                src="/assets/aistudio/image_745468f3_92e66563.jpg"
                                alt="Ludo Dethroned Logo"
                                className="w-full h-full object-cover"
                            />
                        </div>

                        <h1 className="glow-title font-black leading-none text-amber-300 text-xl sm:text-2xl tracking-tight">
                            LUDO DETHRONED
                        </h1>
                        <div className="font-black tracking-[0.3em] text-cyan-300 text-[11px] sm:text-xs mt-0.5">
                            3D • 4 WAY
                        </div>

                        <div className="font-semibold text-cyan-100/90 text-[10px] sm:text-xs mt-0.5 line-clamp-1">
                            {T('subtitle')}
                        </div>
                        <div className="font-black text-red-500 text-[10px] sm:text-xs mt-0.5 line-clamp-1" style={{ textShadow: '0 0 10px rgba(255,40,40,0.8)' }}>
                            {T('tagline')}
                        </div>

                        {/* Mode Selector */}
                        <div className="flex gap-2 mt-1.5">
                            {([4, 2] as const).map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    onClick={() => store.patch({ mode: m })}
                                    className={`px-3 py-0.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                                        mode === m ? 'bg-cyan-400 text-black shadow ring-1 ring-cyan-300 font-black' : 'bg-white/10 text-white hover:bg-white/15'
                                    }`}
                                >
                                    {m === 4 ? T('four') : T('two')}
                                </button>
                            ))}
                        </div>

                        {/* Feature Badges */}
                        <div className="flex flex-wrap justify-center gap-1 mt-1.5">
                            {[`🎲🎲 ${T('badge2')}`, `👥 ${T('badge4')}`, `✨7 ${T('badge7')}`].map((b) => (
                                <span
                                    key={b}
                                    className="rounded-full border border-cyan-300/40 bg-cyan-400/10 font-bold text-cyan-200 text-[9px] px-2 py-0.5"
                                >
                                    {b}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Right Column: Daily Reward Card + Daily Missions Pill + Menu Navigation Items */}
                    <div className="col-span-7 flex flex-col justify-evenly gap-1.5 h-full max-h-[92dvh] overflow-hidden pr-0.5">
                        <DailyRewardCard compact />
                        <DailyMissionsPill />
                        {renderMenuBtn(primaryItem)}
                        <div className="grid grid-cols-2 gap-1.5">
                            {splitItems.map((it) => renderMenuBtn(it, true))}
                        </div>
                        {remainingItems.map((it) => renderMenuBtn(it))}
                    </div>
                </div>
            </div>
        );
    }

    /* PORTRAIT PHONE / VERTICAL SCREEN: Fits all elements cleanly in one screen without scrolling, zero wide gaps */
    return (
        <div className="menu circuit absolute inset-0 flex flex-col justify-between p-2.5 sm:p-4 overflow-hidden select-none h-full max-h-full">
            {/* Top Branding Section */}
            <div className="flex flex-col items-center text-center shrink-0 pt-1">
                <div className="flex flex-col items-center text-center gap-1.5">
                    <div className="flex items-center justify-center relative shrink-0 w-full max-w-[230px] aspect-[16/9] rounded-2xl overflow-hidden border-2 border-amber-500/60 shadow-xl shadow-amber-950/70">
                        <img
                            src="/assets/aistudio/image_745468f3_92e66563.jpg"
                            alt="Ludo Dethroned Logo"
                            className="w-full h-full object-cover"
                        />
                    </div>

                    <div className="text-center">
                        <h1 className="glow-title font-black leading-none text-amber-300 text-2xl sm:text-3xl tracking-tight">
                            LUDO DETHRONED
                        </h1>
                        <div className="font-black tracking-[0.28em] text-cyan-300 text-xs mt-1">
                            3D • 4 WAY
                        </div>
                    </div>
                </div>

                <div className="font-semibold text-cyan-100/90 text-xs mt-1.5 line-clamp-1">
                    {T('subtitle')}
                </div>
                <div
                    className="font-black text-[10px] sm:text-xs mt-0.5 line-clamp-1"
                    style={{ color: '#ed74de', textShadow: '0 0 10px rgba(237,116,222,0.8)' }}
                >
                    {T('tagline')}
                </div>

                {/* Mode Selector & Badges Row */}
                <div className="flex items-center justify-center gap-2 mt-2 flex-wrap">
                    <div className="flex gap-1 bg-slate-950/70 p-0.5 rounded-xl border border-white/10 shadow-inner">
                        {([4, 2] as const).map((m) => (
                            <button
                                key={m}
                                type="button"
                                onClick={() => store.patch({ mode: m })}
                                className={`px-2.5 py-1 rounded-lg font-black text-xs transition-all cursor-pointer ${
                                    mode === m
                                        ? 'bg-cyan-400 text-black shadow ring-1 ring-cyan-300'
                                        : 'text-white/70 hover:text-white hover:bg-white/10'
                                }`}
                            >
                                {m === 4 ? T('four') : T('two')}
                            </button>
                        ))}
                    </div>

                    <div className="flex gap-1">
                        {[`🎲🎲 ${T('badge2')}`, `👥 ${T('badge4')}`, `✨7 ${T('badge7')}`].map((b) => (
                            <span
                                key={b}
                                className="rounded-full border border-cyan-300/40 bg-cyan-400/10 font-bold text-cyan-200 text-[9px] px-2 py-0.5"
                            >
                                {b}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            {/* Compact Daily Reward Card (4-Category Cycle) + Daily Missions & Streak Pill */}
            <div className="w-full max-w-[430px] mx-auto shrink-0 my-1 flex flex-col gap-1">
                <DailyRewardCard compact />
                <DailyMissionsPill />
            </div>

            {/* Menu Items: Space removed between them, tightly grouped and centered, NO icons */}
            <div className="flex-1 flex flex-col justify-center gap-1 sm:gap-1.5 my-auto w-full max-w-[430px] mx-auto min-h-0">
                {renderMenuBtn(primaryItem)}
                <div className="grid grid-cols-2 gap-1 sm:gap-1.5">
                    {splitItems.map((it) => renderMenuBtn(it, true))}
                </div>
                {remainingItems.map((it) => renderMenuBtn(it))}
            </div>

            {/* Bottom subtle status line */}
            <div className="text-center text-[10px] text-white/40 pb-0.5 shrink-0">
                Ludo Dethroned 3D • Ready to Play
            </div>
        </div>
    );
}
