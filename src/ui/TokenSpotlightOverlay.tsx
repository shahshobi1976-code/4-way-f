import { useEffect, useRef } from 'react';
import { store, useStore } from '../state/store';
import { COLORS } from '../game/rules';
import { drawFullScreenTokenCelebration } from '../game/tokenCanvasPreview';

export function TokenSpotlightOverlay() {
    const tokenCelebration = useStore((s) => s.tokenCelebration);
    const matchOver = useStore((s) => s.matchOver);
    const modal = useStore((s) => s.modal);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const visible = Boolean(tokenCelebration && !matchOver && modal === null);

    useEffect(() => {
        if (!tokenCelebration) return;
        const remaining = Math.max(0, tokenCelebration.until - Date.now());
        const timer = window.setTimeout(() => {
            if (store.get().tokenCelebration?.id === tokenCelebration.id) {
                store.clearTokenCelebration();
            }
        }, remaining);
        return () => window.clearTimeout(timer);
    }, [tokenCelebration]);

    useEffect(() => {
        if (!visible || !tokenCelebration) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const reducedMotion =
            typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let width = window.innerWidth;
        let height = window.innerHeight;
        const syncSize = () => {
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.max(1, Math.round(width * dpr));
            canvas.height = Math.max(1, Math.round(height * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        syncSize();
        window.addEventListener('resize', syncSize);

        const startedAt = performance.now();
        const totalMs = Math.max(900, tokenCelebration.until - Date.now());
        const seatColor = COLORS[tokenCelebration.seatIdx] ?? 0xfacc15;
        let rafId = 0;

        const renderFrame = (nowPerf: number) => {
            const elapsed = Math.max(0, nowPerf - startedAt);
            const progress = Math.min(1, elapsed / totalMs);
            ctx.clearRect(0, 0, width, height);
            drawFullScreenTokenCelebration(ctx, width, height, {
                charId: tokenCelebration.charId,
                seatColor,
                gender: tokenCelebration.gender,
                timeSec: elapsed / 1000,
                progress,
                kind: tokenCelebration.kind,
                reducedMotion,
            });
            if (progress < 1) {
                rafId = requestAnimationFrame(renderFrame);
            }
        };

        rafId = requestAnimationFrame(renderFrame);
        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('resize', syncSize);
        };
    }, [visible, tokenCelebration]);

    if (!visible || !tokenCelebration) return null;

    return (
        <div
            className="fixed inset-0 pointer-events-none z-[39] select-none overflow-hidden"
            role="status"
            aria-live="polite"
        >
            <canvas ref={canvasRef} className="fixed inset-0 w-full h-full" />
            <div className="fixed inset-x-0 top-14 sm:top-16 flex justify-center px-3">
                <div
                    className="winner-card-enter flex items-center gap-2 rounded-2xl bg-slate-950/82 backdrop-blur-md px-4 py-1.5 border shadow-[0_10px_28px_rgba(0,0,0,0.55)]"
                    style={{ borderColor: tokenCelebration.colorHex }}
                >
                    <span className="text-lg" aria-hidden="true">{tokenCelebration.tokenEmoji}</span>
                    <span className="font-black text-xs sm:text-sm text-white tracking-wide">
                        {tokenCelebration.tokenTitle} · {tokenCelebration.playerName}
                    </span>
                    <span className="text-[11px] font-extrabold text-amber-300 uppercase tracking-wider">
                        Center Home!
                    </span>
                </div>
            </div>
        </div>
    );
}
