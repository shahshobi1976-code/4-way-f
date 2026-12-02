import { useSyncExternalStore } from 'react';
import {
    dismissActiveAd,
    getActiveAdSession,
    subscribeAdService,
} from '../sdk/adService';

export function AdOverlay() {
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
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#02070A]/92 backdrop-blur-md p-4 select-none"
            role="dialog"
            aria-modal="true"
            aria-label={session.title}
        >
            <div className="frost-box w-full max-w-md rounded-3xl border-2 border-[#0297DE]/70 p-5 text-[#f8fafc] shadow-[0_0_55px_rgba(2,151,222,0.35)] flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="dice-silver-badge px-2 py-0.5 rounded font-black text-[10px] tracking-widest uppercase">
                            {isRewarded ? 'REWARDED AD' : 'SPONSORED BREAK'}
                        </span>
                        <span className="text-[11px] font-mono text-[#38bdf8] uppercase">
                            {session.secondsLeft > 0 ? `${session.secondsLeft}s` : 'Ready'}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={dismissActiveAd}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-black border transition-all cursor-pointer ${
                            isRewarded && session.secondsLeft > 0
                                ? 'border-[#94a3b8]/35 bg-[#05121d] text-[#94a3b8] hover:bg-[#FC734D]/20 hover:text-[#FC734D] hover:border-[#FC734D]/60'
                                : 'btn-sec-blue'
                        }`}
                        title={isRewarded && session.secondsLeft > 0 ? 'Closing early cancels reward' : 'Skip / Close'}
                    >
                        {isRewarded && session.secondsLeft > 0 ? '✕ Cancel' : 'Skip ✕'}
                    </button>
                </div>

                {/* Ad Preview Stage */}
                <div className="relative rounded-2xl border border-[#0297DE]/35 bg-[#05121d] p-6 flex flex-col items-center text-center gap-2 overflow-hidden">
                    <div className="text-4xl">{isRewarded ? '🎁' : '🎮'}</div>
                    <div className="text-base font-black text-[#FC734D] tracking-wide">
                        {session.title}
                    </div>
                    <div className="text-xs text-[#94a3b8] max-w-xs">
                        {session.rewardLabel}
                    </div>
                    <div className="mt-2 px-3 py-1 rounded-full bg-[#02070A]/80 border border-[#0297DE]/35 text-[11px] font-bold text-[#f8fafc]">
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
                    <div className="w-full h-2.5 rounded-full bg-[#02070A] border border-[#0297DE]/35 overflow-hidden">
                        <div
                            className={`h-full transition-[width] duration-700 ease-linear ${
                                isRewarded
                                    ? 'bg-gradient-to-r from-[#FC734D] via-[#ffb703] to-[#00ff66]'
                                    : 'bg-gradient-to-r from-[#0297DE] to-[#38bdf8]'
                            }`}
                            style={{ width: `${pct}%` }}
                        />
                    </div>
                    <div className="flex justify-between text-[10px] text-[#94a3b8] font-semibold">
                        <span>{isRewarded ? 'Stay until timer finishes to unlock' : '35s ad-free grace starts after this'}</span>
                        <span className="font-mono">{pct}%</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
