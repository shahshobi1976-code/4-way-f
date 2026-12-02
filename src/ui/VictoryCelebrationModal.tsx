import { useEffect, useRef, useState } from 'react';
import { store, useStore, type RankRow } from '../state/store';
import { colorName } from '../i18n';
import { COLORS, createEmptyGrudges } from '../game/rules';
import { multiplayerClient } from '../network/multiplayerClient';
import { preloadInterstitialAd, showInterstitialAd } from '../sdk/adService';
import { resolveMatchSeatTokenKind, isMarvelHeroKind, type ResolvedTokenKind } from '../game/tokens';
import { getMarvelHeroAccent } from '../game/marvelTokens';
import { computeMarvelVictoryCameraShake } from '../game/marvelVfxShader';
import { drawFullScreenTokenCelebration, getTokenDisplayBadge } from '../game/tokenCanvasPreview';
import { CelebrationCanvas } from './CelebrationCanvas';
import { PostGameSummary, type SummaryLeaderboardRow } from './PostGameSummary';

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

function cleanPlayerName(raw: string): string {
    if (!raw) return '';
    return raw.replace(/\s*#[a-zA-Z0-9_-]+$/, '').trim();
}

function VictoryTokenStage({
    charId,
    seatColor,
    gender,
}: {
    charId: ResolvedTokenKind;
    seatColor: number;
    gender: 'girl' | 'boy';
}) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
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
        let rafId = 0;

        const renderFrame = (nowPerf: number) => {
            const elapsed = Math.max(0, nowPerf - startedAt);
            const tSec = elapsed / 1000;
            ctx.clearRect(0, 0, width, height);
            ctx.save();
            if (isMarvelHeroKind(charId)) {
                const shake = computeMarvelVictoryCameraShake(charId, tSec, reducedMotion);
                ctx.translate(width * 0.5 + shake.x, height * 0.5 + shake.y);
                ctx.rotate((shake.rotDeg * Math.PI) / 180);
                ctx.translate(-width * 0.5, -height * 0.5);
            }
            drawFullScreenTokenCelebration(ctx, width, height, {
                charId,
                seatColor,
                gender,
                timeSec: tSec,
                progress: Math.min(1, elapsed / 750),
                kind: 'victory',
                reducedMotion,
            });
            ctx.restore();
            rafId = requestAnimationFrame(renderFrame);
        };

        rafId = requestAnimationFrame(renderFrame);
        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('resize', syncSize);
        };
    }, [charId, seatColor, gender]);

    return <canvas ref={canvasRef} className="fixed inset-0 w-full h-full pointer-events-none z-[31]" />;
}

export function VictoryCelebrationModal() {
    const result = useStore((s) => s.result);
    const matchOver = useStore((s) => s.matchOver);
    const winner = useStore((s) => s.winner);
    const winAnimationCompleted = useStore((s) => s.winAnimationCompleted);
    const matchDurationSec = useStore((s) => s.matchDurationSec);
    const players = useStore((s) => s.players);
    const active = useStore((s) => s.active);
    const progress = useStore((s) => s.progress);
    const settings = useStore((s) => s.settings);
    const gameId = useStore((s) => s.gameId);
    const lang = settings.lang;
    const [watchingFireworks, setWatchingFireworks] = useState(false);

    const hasEndState = (matchOver && winner !== null && winner >= 0) || (!!result && result.length > 0);
    const winnerKey = winner ?? result?.[0]?.idx ?? -1;

    useEffect(() => {
        if (!hasEndState) {
            setWatchingFireworks(false);
            return;
        }
        setWatchingFireworks(false);
        void preloadInterstitialAd('replay_restart');
    }, [hasEndState, winnerKey]);

    // Safety fallback timer so PostGameSummary always reveals even if WebGL/Pixi ticker throttles
    useEffect(() => {
        if (!hasEndState || winAnimationCompleted) return;
        const reducedMotion =
            typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const fallbackMs = reducedMotion ? 250 : 3200;
        const timer = window.setTimeout(() => {
            store.setWinAnimationCompleted(true);
        }, fallbackMs);
        return () => window.clearTimeout(timer);
    }, [hasEndState, winAnimationCompleted, winnerKey]);

    if (!hasEndState) return null;

    const isMultiplayer = !!multiplayerClient.roomCode;

    const nm = (i: number) => {
        const raw = (players[i]?.name || '').trim();
        const n = cleanPlayerName(raw);
        return !n || ['red', 'green', 'yellow', 'cyan', 'blue'].includes(n.toLowerCase()) ? colorName(lang, i) : n;
    };

    const handleBackToMenu = () => {
        setWatchingFireworks(false);
        if (isMultiplayer) multiplayerClient.leaveRoom();
        store.patch({
            phase: 'menu',
            result: null,
            matchOver: false,
            winner: null,
            winAnimationCompleted: false,
            matchStartedAt: null,
            matchDurationSec: null,
            popup: null,
            modal: null,
            rivalry: null,
            grudges: createEmptyGrudges(),
            rivalryBanner: null,
            tokenCelebration: null,
            localReactions: {},
        });
    };

    const startRematchAfterAd = async () => {
        setWatchingFireworks(false);
        if (isMultiplayer) {
            await multiplayerClient.voteRematch();
        } else {
            store.patch({
                gameId: store.get().gameId + 1,
                result: null,
                matchOver: false,
                winner: null,
                winAnimationCompleted: false,
                matchStartedAt: Date.now(),
                matchDurationSec: null,
                rivalry: null,
                grudges: createEmptyGrudges(),
                rivalryBanner: null,
                tokenCelebration: null,
                localReactions: {},
            });
        }
    };

    const handleRematchClick = () => {
        showInterstitialAd({
            placement: 'replay_restart',
            title: 'Preparing New Match',
            rewardLabel: 'Next game starts immediately after this short break',
            respectGracePeriod: true,
            onAdComplete: () => {
                void startRematchAfterAd();
            },
            onAdError: () => {
                void startRematchAfterAd();
            },
        });
    };

    const baseRows: RankRow[] =
        result && result.length > 0
            ? result
            : [0, 1, 2, 3]
                  .filter((p) => active[p])
                  .sort((a, b) => (a === winnerKey ? -1 : b === winnerKey ? 1 : (progress[b] ?? 0) - (progress[a] ?? 0)))
                  .map((p, rankIdx) => ({
                      idx: p,
                      pct: rankIdx === 0 ? 100 : Math.round(progress[p] ?? 0),
                      captures: 0,
                      timesCaptured: 0,
                      penalties: 0,
                      rank: rankIdx + 1,
                  }));

    const seen = new Set(baseRows.map((r) => r.idx));
    const allFourRows: SummaryLeaderboardRow[] = [
        ...baseRows.map((r, rankIdx) => ({
            idx: r.idx,
            pct: rankIdx === 0 ? 100 : Math.max(0, Math.min(100, Math.round(r.pct ?? progress[r.idx] ?? 0))),
            captures: r.captures ?? 0,
            timesCaptured: r.timesCaptured ?? 0,
            penalties: r.penalties ?? 0,
            isActive: active[r.idx] ?? true,
            rankIdx,
            purse: r.purse,
        })),
        ...[0, 1, 2, 3]
            .filter((idx) => !seen.has(idx))
            .map((idx, offset) => ({
                idx,
                pct: 0,
                captures: 0,
                timesCaptured: 0,
                penalties: 0,
                isActive: false,
                rankIdx: baseRows.length + offset,
            })),
    ];

    const winnerIdx = allFourRows[0]?.idx ?? 0;
    const winnerTokenKind = resolveMatchSeatTokenKind(
        settings.tokenStyle,
        winnerIdx,
        players.map((pl) => !!pl.ai),
        gameId,
    );
    const winnerTokenBadge = getTokenDisplayBadge(winnerTokenKind);
    const winnerGender: 'girl' | 'boy' =
        settings.humanGenderMode === 'girl' || settings.humanGenderMode === 'boy'
            ? settings.humanGenderMode
            : players[winnerIdx]?.gender === 'female' || players[winnerIdx]?.avatar === '👸'
                ? 'girl'
                : 'boy';

    const winnerSeatHex = COLORS[winnerIdx] ?? 0xfacc15;
    const winnerHeroAccentHex = getMarvelHeroAccent(winnerTokenKind);

    // While PixiJS victory fireworks + Canvas2D character stage are playing (or when user clicks "Watch Fireworks"),
    // render fireworks + huge center-stage equipped token and display the celebration banner cleanly.
    if (!winAnimationCompleted || watchingFireworks) {
        return (
            <>
                <CelebrationCanvas
                    accentHex={winnerSeatHex}
                    heroAccentHex={winnerHeroAccentHex}
                    charId={winnerTokenKind}
                />
                <VictoryTokenStage
                    charId={winnerTokenKind}
                    seatColor={winnerSeatHex}
                    gender={winnerGender}
                />
                <div
                    className="fixed inset-x-0 top-3 sm:top-5 z-40 flex justify-center px-3 pointer-events-none select-none"
                    role="status"
                    aria-live="polite"
                >
                    <div className="winner-card-enter pointer-events-auto flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-amber-400/70 bg-slate-950/88 backdrop-blur-md px-4 py-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.65)]">
                        <div className="flex items-center gap-2.5">
                            <span className="text-2xl" aria-hidden="true">🏆</span>
                            <span className="text-xl" aria-hidden="true">{players[winnerIdx]?.avatar || '👑'}</span>
                            <span
                                className="inline-block w-2.5 h-2.5 rounded-sm border border-white/60 shrink-0"
                                style={{ backgroundColor: hex(COLORS[winnerIdx]) }}
                                aria-hidden="true"
                            />
                            <div className="text-left">
                                <div className="font-black text-sm sm:text-base text-amber-200 leading-tight">
                                    {winnerTokenBadge.emoji} {winnerTokenBadge.title} • {nm(winnerIdx)} Wins!
                                </div>
                                <div className="text-[11px] font-semibold text-white/75 leading-tight">
                                    {watchingFireworks ? 'Enjoy the fireworks show' : 'Victory Celebration'}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {watchingFireworks && (
                                <button
                                    type="button"
                                    onClick={() => window.dispatchEvent(new CustomEvent('launch-jashan'))}
                                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-bold text-xs sm:text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                                >
                                    🎆 Again
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    setWatchingFireworks(false);
                                    store.setWinAnimationCompleted(true);
                                }}
                                className="min-h-[40px] px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 active:scale-[0.98] text-slate-950 font-black text-xs sm:text-sm shadow cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-white"
                            >
                                View Summary
                            </button>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return (
        <PostGameSummary
            rows={allFourRows}
            winnerIdx={winnerIdx}
            matchDurationSec={matchDurationSec}
            players={players}
            lang={lang}
            isMultiplayer={isMultiplayer}
            mySeatIdx={multiplayerClient.myPlayerIndex}
            onWatchFireworks={() => {
                setWatchingFireworks(true);
                window.dispatchEvent(new CustomEvent('launch-jashan'));
            }}
            onMainMenu={handleBackToMenu}
            onPlayAgain={handleRematchClick}
        />
    );
}
