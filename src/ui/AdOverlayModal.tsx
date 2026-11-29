import { useSyncExternalStore } from 'react';
import {
    dismissActiveAd,
    getActiveAdSession,
    subscribeAdService,
} from '../ads/adService';

export function AdOverlayModal() {
    const session = useSyncExternalStore(
        subscribeAdService,
        getActiveAdSession,
        getActiveAdSession,
    );

    if (!session) return null;

    const elapsed = Math.max(0, session.totalSec - session.secondsLeft);
    const pct = Math.min(100, Math.round((elapsed / Math.max(1, session.totalSec)) * 100));
    const isRewarded = session.kind === 'rewarded';

    return (
        <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 select-none"
            role="dialog"
            aria-modal="true"
            aria-label={session.title}
        >
            <div className="w-full max-w-md rounded-3xl border-2 border-cyan-400/60 bg-gradient-to-b from-[#131b3f] via-[#0a0f26] to-[#050816] p-5 text-white shadow-[0_0_55px_rgba(34,211,238,0.35)] flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[10px] tracking-widest uppercase">
                            {isRewarded ? 'REWARDED AD' : 'SPONSORED BREAK'}
                        </span>
                        <span className="text-[11px] font-mono text-cyan-300/80 uppercase">
                            {session.secondsLeft > 0 ? `${session.secondsLeft}s` : 'Ready'}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={dismissActiveAd}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-black border transition-all cursor-pointer ${
                            isRewarded && session.secondsLeft > 0
                                ? 'border-white/20 bg-white/5 text-white/60 hover:bg-red-500/20 hover:text-red-200 hover:border-red-400/50'
                                : 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/35'
                        }`}
                        title={isRewarded && session.secondsLeft > 0 ? 'Closing early cancels reward' : 'Skip / Close'}
                    >
                        {isRewarded && session.secondsLeft > 0 ? '✕ Cancel' : 'Skip ✕'}
                    </button>
                </div>

                {/* Ad Preview Stage */}
                <div className="relative rounded-2xl border border-white/15 bg-gradient-to-br from-indigo-950/90 via-slate-900/95 to-cyan-950/80 p-6 flex flex-col items-center text-center gap-2 overflow-hidden">
                    <div className="text-4xl">{isRewarded ? '🎁' : '🎮'}</div>
                    <div className="text-base font-black text-amber-300 tracking-wide">
                        {session.title}
                    </div>
                    <div className="text-xs text-cyan-100/85 max-w-xs">
                        {session.rewardLabel}
                    </div>
                    <div className="mt-2 px-3 py-1 rounded-full bg-black/50 border border-white/15 text-[11px] font-bold text-slate-300">
                        {isRewarded
                            ? session.secondsLeft > 0
                                ? `Granting reward in ${session.secondsLeft}s...`
                                : 'Reward Unlocked!'
                            : session.secondsLeft > 0
                            ? `Continuing in ${session.secondsLeft}s...`
                            : 'Continuing...'}
                    </div>
                </div>

                {/* Progress Bar */}
                <div className="flex flex-col gap-1">
                    <div className="w-full h-2.5 rounded-full bg-black/60 border border-white/15 overflow-hidden">
                        <div
                            className={`h-full transition-[width] duration-700 ease-linear ${
                                isRewarded
                                    ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400'
                                    : 'bg-gradient-to-r from-cyan-400 to-indigo-400'
                            }`}
                            style={{ width: `${pct}%` }}
                        />
                    </div>
                    <div className="flex justify-between text-[10px] text-white/50 font-semibold">
                        <span>{isRewarded ? 'Stay until timer finishes to unlock' : '35s ad-free grace starts after this'}</span>
                        <span className="font-mono">{pct}%</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
