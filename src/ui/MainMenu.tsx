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
            className={`frost-box w-full rounded-xl ${
                compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
            }`}
        >
            <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wide truncate">
                        <span className="dice-silver-badge rounded px-1.5 py-0.2 text-[9px] font-black shrink-0">
                            🎡 DAY {dayNum}
                        </span>
                        <span className="text-[#f8fafc] truncate">Daily Spin</span>
                        <span className="text-[#38bdf8] truncate">• {catMeta.icon} {catMeta.dayLabel}</span>
                    </div>
                    <div className="text-[10px] text-[#94a3b8] truncate font-semibold mt-0.5">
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
                                ? 'btn-cta-orange cursor-pointer active:scale-95'
                                : 'bg-[#05121d] text-[#94a3b8] border border-[#0297DE]/30 cursor-not-allowed font-mono'
                        }`}
                    >
                        {ready ? '🎁 Claim' : `⏳ ${formatCountdown(cooldownMs)}`}
                    </button>

                    <button
                        type="button"
                        onClick={handleWatchBonusAd}
                        title="Watch Rewarded Ad for Bonus Unlock Progress"
                        className="btn-sec-blue rounded-lg font-black text-[10px] px-2 py-1 transition-all cursor-pointer whitespace-nowrap"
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
            className={`frost-box w-full rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2 transition-all cursor-pointer active:scale-[0.99] hover:bg-[#05121d] ${
                chestReady
                    ? '!border-[#FC734D] shadow-[0_0_20px_rgba(252,115,77,0.35)]'
                    : 'hover:!border-[#38bdf8]'
            }`}
        >
            <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs sm:text-sm" aria-hidden="true">🎯</span>
                <span className="font-black text-[11px] sm:text-xs text-[#f8fafc] truncate">
                    Daily Missions
                </span>
                <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-black border ${
                        allDone
                            ? 'bg-[#00ff66]/15 text-[#00ff66] border-[#00ff66]/45'
                            : 'bg-[#081f30] text-[#38bdf8] border-[#0297DE]/45'
                    }`}
                >
                    {doneCount}/{tasks.length}
                </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
                <span className="rounded-md bg-[#FC734D]/15 border border-[#FC734D]/50 px-1.5 py-0.5 text-[10px] font-black text-[#FC734D]">
                    🔥 {streakCount}d
                </span>
                <span className="dice-silver-badge rounded-md px-1.5 py-0.5 text-[10px] font-black">
                    💎 {gems}
                </span>
                {chestReady ? (
                    <span className="btn-cta-orange rounded-md px-1.5 py-0.5 text-[10px] font-black animate-pulse">
                        🎁 Claim
                    </span>
                ) : prog.dailyMissions.claimedAll ? (
                    <span className="text-[10px] font-black text-[#00ff66]">✅</span>
                ) : (
                    <span className="text-[#0297DE] font-bold text-xs">→</span>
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

    const primaryItem = { label: T('pass'), sub: T('passD'), on: () => store.patch({ phase: 'setup' }), isPrimary: true };
    const splitItems = [
        { label: T('tour'), sub: T('tourD'), on: () => store.patch({ modal: 'tournament' }) },
        { label: T('history'), sub: historySub, on: () => store.patch({ modal: 'history' }) },
    ];
    const remainingItems: { label: string; sub: string; on: () => void }[] = [
        { label: T('invite'), sub: T('inviteD'), on: () => store.patch({ modal: 'invite' }) },
        { label: T('how'), sub: T('howD'), on: () => store.patch({ modal: 'howto' }) },
        { label: T('settings'), sub: T('settingsD'), on: () => store.patch({ modal: 'settings' }) },
    ];

    const renderMenuBtn = (it: { label: string; sub: string; on: () => void; isPrimary?: boolean }, compactBtn = false) => {
        if (it.isPrimary) {
            return (
                <button
                    key={it.label}
                    type="button"
                    onClick={it.on}
                    className={`btn-cta-orange flex items-center justify-between rounded-xl ${
                        compactBtn ? 'px-3 py-2 sm:py-2.5' : landscape ? 'px-4 py-2 sm:py-2.5' : 'px-4 py-2.5'
                    } text-left transition-all active:scale-[0.98] cursor-pointer group min-w-0`}
                >
                    <div className="min-w-0 flex-1">
                        <div className="font-black tracking-wide text-[#02070A] text-xs sm:text-sm truncate">
                            ▶ {it.label}
                        </div>
                        <div className="text-[#02070A]/80 font-bold text-[10px] sm:text-xs truncate">
                            {it.sub}
                        </div>
                    </div>
                    <span className="text-[#02070A] font-black text-sm group-hover:translate-x-0.5 transition-all shrink-0 ml-2">
                        →
                    </span>
                </button>
            );
        }

        return (
            <button
                key={it.label}
                type="button"
                onClick={it.on}
                className={`frost-card flex items-center justify-between rounded-xl ${
                    compactBtn ? 'px-3 py-2 sm:py-2.5' : landscape ? 'px-4 py-2 sm:py-2.5' : 'px-4 py-2'
                } text-left transition-all active:scale-[0.98] cursor-pointer group min-w-0`}
            >
                <div className="min-w-0 flex-1">
                    <div className="font-black tracking-wide text-[#f8fafc] group-hover:text-[#38bdf8] text-xs sm:text-sm truncate">
                        {it.label}
                    </div>
                    <div className="text-[#94a3b8] text-[10px] sm:text-xs truncate">
                        {it.sub}
                    </div>
                </div>
                <span className="text-[#0297DE] font-bold text-xs opacity-80 group-hover:opacity-100 group-hover:text-[#38bdf8] group-hover:translate-x-0.5 transition-all shrink-0 ml-2">
                    →
                </span>
            </button>
        );
    };

    if (landscape) {
        /* LANDSCAPE MOBILE & WEB SCREEN ADJUSTMENT: Fits perfectly without crawling */
        return (
            <div className="menu circuit absolute inset-0 flex items-center justify-center p-3 sm:p-6 overflow-hidden select-none">
                <div className="w-full max-w-5xl h-full max-h-[96dvh] grid grid-cols-12 gap-3 sm:gap-6 items-center">
                    {/* Left Column: Branding, Thumbnail, Title & Mode */}
                    <div className="frost-box col-span-5 flex flex-col items-center justify-between text-center p-2.5 sm:p-3 rounded-2xl h-full max-h-[92dvh] overflow-hidden">
                        <div
                            className="flex items-center justify-center relative mb-2 shrink-0 w-full max-w-[190px] aspect-[16/9] rounded-xl overflow-hidden border border-[#0297DE]/65 shadow-[0_0_24px_rgba(2,151,222,0.35)]"
                        >
                            <img
                                src="/assets/aistudio/image_745468f3_92e66563.jpg"
                                alt="Ludo Dethroned Logo"
                                className="w-full h-full object-cover"
                            />
                        </div>

                        <h1 className="glow-title font-black leading-none text-xl sm:text-2xl tracking-tight">
                            <span className="text-[#f8fafc]">LUDO </span>
                            <span className="text-[#FC734D]">DETHRONED</span>
                        </h1>
                        <div className="font-black tracking-[0.3em] text-[#38bdf8] text-[11px] sm:text-xs mt-0.5">
                            3D • 4 WAY
                        </div>

                        <div className="font-semibold text-[#94a3b8] text-[10px] sm:text-xs mt-0.5 line-clamp-1">
                            {T('subtitle')}
                        </div>
                        <div className="font-black text-[#FC734D] text-[10px] sm:text-xs mt-0.5 line-clamp-1">
                            {T('tagline')}
                        </div>

                        {/* Mode Selector */}
                        <div className="flex gap-2 mt-1.5 bg-[#05121d] p-1 rounded-xl border border-[#0297DE]/35">
                            {([4, 2] as const).map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    onClick={() => store.patch({ mode: m })}
                                    className={`px-3 py-0.5 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                                        mode === m
                                            ? 'bg-[#0297DE] text-[#02070A] shadow-[0_0_12px_rgba(2,151,222,0.55)] font-black'
                                            : 'text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#081f30]'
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
                                    className="dice-silver-badge rounded-full font-black text-[9px] px-2 py-0.5"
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
                    <div className="flex items-center justify-center relative shrink-0 w-full max-w-[230px] aspect-[16/9] rounded-2xl overflow-hidden border-2 border-[#0297DE]/70 shadow-[0_0_28px_rgba(2,151,222,0.35)]">
                        <img
                            src="/assets/aistudio/image_745468f3_92e66563.jpg"
                            alt="Ludo Dethroned Logo"
                            className="w-full h-full object-cover"
                        />
                    </div>

                    <div className="text-center">
                        <h1 className="glow-title font-black leading-none text-2xl sm:text-3xl tracking-tight">
                            <span className="text-[#f8fafc]">LUDO </span>
                            <span className="text-[#FC734D]">DETHRONED</span>
                        </h1>
                        <div className="font-black tracking-[0.28em] text-[#38bdf8] text-xs mt-1">
                            3D • 4 WAY
                        </div>
                    </div>
                </div>

                <div className="font-semibold text-[#94a3b8] text-xs mt-1.5 line-clamp-1">
                    {T('subtitle')}
                </div>
                <div className="font-black text-[#FC734D] text-[10px] sm:text-xs mt-0.5 line-clamp-1">
                    {T('tagline')}
                </div>

                {/* Mode Selector & Badges Row */}
                <div className="flex items-center justify-center gap-2 mt-2 flex-wrap">
                    <div className="flex gap-1 bg-[#05121d] p-0.5 rounded-xl border border-[#0297DE]/40 shadow-inner">
                        {([4, 2] as const).map((m) => (
                            <button
                                key={m}
                                type="button"
                                onClick={() => store.patch({ mode: m })}
                                className={`px-2.5 py-1 rounded-lg font-black text-xs transition-all cursor-pointer ${
                                    mode === m
                                        ? 'bg-[#0297DE] text-[#02070A] shadow-[0_0_10px_rgba(2,151,222,0.5)]'
                                        : 'text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#081f30]'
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
                                className="dice-silver-badge rounded-full font-black text-[9px] px-2 py-0.5"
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

            {/* Menu Items: Space removed between them, tightly grouped and centered */}
            <div className="flex-1 flex flex-col justify-center gap-1 sm:gap-1.5 my-auto w-full max-w-[430px] mx-auto min-h-0">
                {renderMenuBtn(primaryItem)}
                <div className="grid grid-cols-2 gap-1 sm:gap-1.5">
                    {splitItems.map((it) => renderMenuBtn(it, true))}
                </div>
                {remainingItems.map((it) => renderMenuBtn(it))}
            </div>

            {/* Bottom subtle status line */}
            <div className="text-center text-[10px] text-[#94a3b8] pb-0.5 shrink-0">
                Ludo Dethroned 3D • Ready to Play
            </div>
        </div>
    );
}
