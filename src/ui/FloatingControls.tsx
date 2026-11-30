import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { store, useStore } from '../state/store';
import { bus } from '../game/bus';
import { RoundBtn, U } from './kit';
import { UniversalAudioCapture, type AudioCaptureResult } from '../game/audioCapture';
import { preloadRewardedAd, showRewardedAd } from '../sdk/adService';

/**
 * Ask the browser to lock the screen to landscape. Browsers refuse unless this is
 * called from a user gesture, and some (notably iOS Safari) refuse outright.
 */
/** 'mobile' build offers landscape/portrait choice; 'web' build offers fullscreen only. */
export const IS_MOBILE =
    typeof window !== 'undefined' &&
    ((window as any).__LUDO_TARGET__ === 'mobile' ||
        /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|Mobile/i.test(navigator.userAgent) ||
        (window.matchMedia && window.matchMedia('(pointer: coarse)').matches));

function lockOrientation(kind: 'landscape' | 'portrait') {
    try {
        (screen.orientation as any)?.lock?.(kind)?.catch?.(() => {});
    } catch {
        /* refused (e.g. iOS Safari): the player can just turn the phone */
    }
}
function lockLandscape() {
    lockOrientation('landscape');
}

/** Mobile / Web: pick landscape or portrait. */
export function setOrientation(kind: 'landscape' | 'portrait') {
    const d: any = document;
    const el: any = document.documentElement;
    const inFs = !!(d.fullscreenElement || d.webkitFullscreenElement);
    const frame = document.getElementById('app-frame');

    if (kind === 'landscape') {
        try { (window as any).__USER_ORIENTATION__ = 'landscape'; } catch {}
        if (!inFs) {
            try {
                const p = (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
                if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch {
                /* ignore */
            }
        }
        lockOrientation('landscape');
        store.patch({ landscape: true });
        if (frame) frame.classList.add('land');
        if (!orientationRetry) {
            orientationRetry = onFsChangeForOrientation;
            document.addEventListener('fullscreenchange', orientationRetry);
            document.addEventListener('webkitfullscreenchange', orientationRetry);
        }
    } else {
        try { (window as any).__USER_ORIENTATION__ = 'portrait'; } catch {}
        clearOrientationRetry();
        lockOrientation('portrait');
        store.patch({ landscape: false });
        if (frame) frame.classList.remove('land');
        setTimeout(() => {
            try {
                (screen.orientation as any)?.unlock?.();
            } catch {
                /* ignore */
            }
        }, 300);
    }
}

// ONE shared listener, so repeatedly toggling fullscreen cannot stack handlers
// (each leaving one behind was part of the fullscreen stall).
let orientationRetry: (() => void) | null = null;

function clearOrientationRetry() {
    if (!orientationRetry) return;
    document.removeEventListener('fullscreenchange', orientationRetry);
    document.removeEventListener('webkitfullscreenchange', orientationRetry);
    orientationRetry = null;
}

function onFsChangeForOrientation() {
    lockLandscape();
    clearOrientationRetry();
}

export function toggleFullscreen() {
    try {
        const d: any = document;
        const el: any = document.documentElement;
        if (d.fullscreenElement || d.webkitFullscreenElement) {
            clearOrientationRetry();
            try {
                const p = (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
                if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch { /* ignore */ }
            try { (screen.orientation as any)?.unlock?.(); } catch { /* ignore */ }
        } else {
            try {
                const p = (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
                if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch { /* ignore */ }
            // Ask for landscape SYNCHRONOUSLY, still inside the tap handler: iOS
            // ignores orientation.lock() once the gesture context is gone.
            lockLandscape();
            // Some browsers only honour the lock after fullscreen has landed, so
            // retry once through the shared, self-removing listener.
            if (!orientationRetry) {
                orientationRetry = onFsChangeForOrientation;
                document.addEventListener('fullscreenchange', orientationRetry);
                document.addEventListener('webkitfullscreenchange', orientationRetry);
            }
        }
    } catch {
        /* fullscreen not available */
    }
}

import { multiplayerClient } from '../network/multiplayerClient';
import * as sfx from '../game/sfx';

/** Lucky Wish button + (when on menu) Bottom-Left Fullscreen button */
export function ScreenButtons({ gap = 6 }: { gap?: number }) {
    const fs = useStore((s) => s.fullscreen);
    const wishNums = useStore((s) => s.wishNums);
    const wishUsable = useStore((s) => s.wishUsable);
    const wishRollsRemaining = useStore((s) => s.wishRollsRemaining);
    const wishConsumedThisMatch = useStore((s) => s.wishConsumedThisMatch);
    const current = useStore((s) => s.current);
    const players = useStore((s) => s.players);
    const active = useStore((s) => s.active);
    const phase = useStore((s) => s.phase);
    const chatOpen = useStore((s) => s.chatOpen);
    const landscape = useStore((s) => s.landscape);
    const [wishPromptOpen, setWishPromptOpen] = useState(false);
    const isMultiplayer = !!multiplayerClient.roomCode;
    const isPlaying = phase === 'playing';

    useEffect(() => {
        if (!isPlaying || wishConsumedThisMatch) {
            setWishPromptOpen(false);
            return;
        }
        void preloadRewardedAd(wishNums ? 'wish_roll' : 'wish_set');
    }, [isPlaying, wishConsumedThisMatch, !!wishNums]);

    // Show chat at bottom-left ONLY when not in-game (during play it lives with top-left controls)
    const showBottomChat = !isPlaying && isMultiplayer;

    const toggleChat = () => {
        store.patch({ chatOpen: !chatOpen });
    };

    const targetSeat = isMultiplayer
        ? (multiplayerClient.myPlayerIndex ?? current)
        : !players[current]?.ai
        ? current
        : Math.max(0, [0, 1, 2, 3].find((s) => active[s] && !players[s]?.ai) ?? 0);

    const watchAdForWishPicker = (placement: 'wish_set' | 'wish_change') => {
        if (wishConsumedThisMatch) return;
        setWishPromptOpen(false);
        showRewardedAd({
            placement,
            title: placement === 'wish_change' ? 'Change Lucky Wish' : 'Set Lucky Wish',
            rewardLabel: 'Watch ad to pick your Wish numbers (usable after 4 rolls)',
            onAdComplete: () => {
                store.patch({ modal: `wish:${targetSeat}` });
            },
            onAdError: (reason) => {
                multiplayerClient.showToast(reason || 'Watch full ad to open Wish', 'warn');
            },
        });
    };

    const watchAdToRollWish = () => {
        if (wishConsumedThisMatch || !wishNums || wishRollsRemaining > 0 || !wishUsable) return;
        setWishPromptOpen(false);
        showRewardedAd({
            placement: 'wish_roll',
            title: `Roll Lucky Wish (${wishNums[0]}, ${wishNums[1]})`,
            rewardLabel: 'Watch ad to roll your wished numbers (1x per match)',
            onAdComplete: () => {
                bus.wish?.();
            },
            onAdError: (reason) => {
                multiplayerClient.showToast(reason || 'Watch full ad to roll Wish', 'warn');
            },
        });
    };

    if (isPlaying) {
        const isReadyToRoll = !wishConsumedThisMatch && !!wishNums && wishRollsRemaining === 0 && wishUsable;

        let labelText = 'Wish';
        if (wishConsumedThisMatch) {
            labelText = 'No More Wish';
        } else if (wishNums && wishRollsRemaining === 0) {
            labelText = `${wishNums[0]},${wishNums[1]} • Ready`;
        } else if (wishNums && wishRollsRemaining > 0) {
            labelText = `${wishNums[0]},${wishNums[1]} • ${wishRollsRemaining}⏳`;
        }

        const titleText = wishConsumedThisMatch
            ? 'Wish already used — no more Wish for this match'
            : isReadyToRoll
            ? `Wish (${wishNums![0]}, ${wishNums![1]}) Ready! Tap to Roll Wish or Change Wish.`
            : wishNums
            ? `Wish (${wishNums[0]}, ${wishNums[1]}) usable after ${wishRollsRemaining} roll(s). Tap to view options.`
            : 'Tap to Set Lucky Wish (Watch Ad • usable after 4 rolls)';

        return (
            <>
                <div
                    id="wish-container"
                    className="pointer-events-auto absolute z-30 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1"
                    style={{
                        left: landscape ? 'var(--board-cx, 30%)' : '50%',
                        top: 'var(--wish-top, calc(100% - 140px))',
                    }}
                >
                    <button
                        id="wish-btn"
                        type="button"
                        disabled={wishConsumedThisMatch}
                        onClick={() => {
                            if (!wishConsumedThisMatch) setWishPromptOpen(true);
                        }}
                        aria-label="Lucky Wish"
                        title={titleText}
                        className={`flex items-center justify-center font-black leading-none rounded-full border transition-all select-none shadow-lg whitespace-nowrap ${
                            wishConsumedThisMatch
                                ? 'border-white/15 bg-slate-900/75 text-white/40 cursor-not-allowed'
                                : isReadyToRoll
                                ? 'pulse-wish border-amber-300 bg-gradient-to-r from-amber-400 to-orange-500 text-black scale-105 active:scale-95 cursor-pointer'
                                : wishNums
                                ? 'border-cyan-300/65 bg-slate-900/95 text-cyan-200 hover:border-amber-300 cursor-pointer'
                                : 'border-amber-300/50 bg-slate-900/90 text-amber-200 hover:bg-slate-800 cursor-pointer'
                        }`}
                        style={{
                            height: landscape ? U(23) : U(20),
                            padding: landscape ? `0 ${U(10)}` : `0 ${U(8)}`,
                            gap: U(4),
                            fontSize: landscape ? U(11) : U(10),
                        }}
                    >
                        <span style={{ fontSize: landscape ? U(12) : U(10) }}>{wishConsumedThisMatch ? '✓' : '✨'}</span>
                        <span>{labelText}</span>
                    </button>

                    {!wishConsumedThisMatch && wishNums && (
                        <button
                            type="button"
                            onClick={() => setWishPromptOpen(true)}
                            aria-label="Change Lucky Wish"
                            title="Change Lucky Wish (Watch Ad • resets 4-roll delay)"
                            className="flex items-center justify-center rounded-full border border-cyan-400/60 bg-slate-950/90 text-cyan-200 hover:bg-cyan-500/25 font-black leading-none cursor-pointer shadow"
                            style={{
                                width: landscape ? U(23) : U(20),
                                height: landscape ? U(23) : U(20),
                                fontSize: landscape ? U(11) : U(10),
                            }}
                        >
                            ✎
                        </button>
                    )}
                </div>

                {wishPromptOpen && !wishConsumedThisMatch && (
                    <div
                        className="pointer-events-auto fixed inset-0 z-55 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 select-none"
                        onClick={() => setWishPromptOpen(false)}
                    >
                        <div
                            className="pop relative z-10 w-full max-w-sm rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#171c3d] via-[#0e132c] to-[#070a18] p-5 text-center shadow-[0_0_55px_rgba(245,158,11,0.4)]"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="text-3xl mb-1.5">✨</div>
                            <div className="font-black text-amber-300 text-lg tracking-wide">
                                {wishNums ? `Lucky Wish (${wishNums[0]}, ${wishNums[1]})` : 'Lucky Wish'}
                            </div>
                            <p className="text-white/80 text-xs sm:text-sm mt-1.5 leading-relaxed">
                                {wishNums
                                    ? isReadyToRoll
                                        ? `Your Wish (${wishNums[0]}, ${wishNums[1]}) is ready! Watch an Ad to Roll the Wish (one-time use—no more Wish after rolling), or Change the Wish.`
                                        : wishRollsRemaining > 0
                                        ? `Wish (${wishNums[0]}, ${wishNums[1]}) can be used after ${wishRollsRemaining} more dice roll(s). Changing the Wish restarts the 4-roll wait.`
                                        : `Wish (${wishNums[0]}, ${wishNums[1]}) is ready on your next turn to roll. You can also watch an Ad to Change the Wish.`
                                    : 'Watch an Ad to Set the Wish. Once saved, it can be rolled after 4 dice rolls (1x per match).'}
                            </p>

                            <div className="flex flex-col gap-2 mt-4">
                                {wishNums ? (
                                    <>
                                        <button
                                            type="button"
                                            disabled={!isReadyToRoll}
                                            onClick={watchAdToRollWish}
                                            className={`w-full rounded-2xl font-black py-2.5 px-4 text-xs sm:text-sm transition-all ${
                                                isReadyToRoll
                                                    ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 hover:brightness-110 active:scale-95 text-slate-950 shadow-lg cursor-pointer'
                                                    : 'bg-white/10 border border-white/15 text-white/45 cursor-not-allowed'
                                            }`}
                                        >
                                            {isReadyToRoll
                                                ? `🎬 Roll the Wish (${wishNums[0]}, ${wishNums[1]}) • Watch Ad`
                                                : wishRollsRemaining > 0
                                                ? `⏳ Roll the Wish (Ready after ${wishRollsRemaining} roll${wishRollsRemaining === 1 ? '' : 's'})`
                                                : '⏳ Roll the Wish (Wait for your turn)'}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => watchAdForWishPicker('wish_change')}
                                            className="w-full rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:brightness-110 active:scale-95 text-slate-950 font-black py-2.5 px-4 text-xs sm:text-sm shadow-lg cursor-pointer"
                                        >
                                            🎬 Change the Wish (Watch Ad • 4-Roll Wait)
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => watchAdForWishPicker('wish_set')}
                                        className="w-full rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 hover:brightness-110 active:scale-95 text-slate-950 font-black py-2.5 px-4 text-xs sm:text-sm shadow-lg cursor-pointer"
                                    >
                                        🎬 Set the Wish (Watch Ad)
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setWishPromptOpen(false)}
                                    className="w-full rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold py-2 px-4 text-xs cursor-pointer"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </>
        );
    }

    return (
        <div
            id="bottom-left-actions"
            className="absolute z-30 flex items-center"
            style={{ left: U(12), bottom: U(14), gap: U(gap) }}
        >
            <RoundBtn
                id="ratio-toggle-btn"
                label="Fullscreen"
                size={24}
                onClick={toggleFullscreen}
                title="Toggle Fullscreen"
            >
                {fs ? '⤡' : '⛶'}
            </RoundBtn>

            {showBottomChat && (
                <RoundBtn
                    id="quick-msg-btn"
                    label="Chat & Emoji Reactions"
                    size={24}
                    onClick={toggleChat}
                    title="Chat & Emoji Reactions"
                    className={chatOpen ? "!border-cyan-400 !bg-cyan-500/30 text-cyan-200 ring-2 ring-cyan-400/50" : ""}
                >
                    💬
                </RoundBtn>
            )}
        </div>
    );
}

/**
 * RotateHint is removed per user request (no rotate icons on any screen).
 */
export function RotateHint() {
    return null;
}

/** Voice Note capture button: supports tap-to-start/stop OR hold-to-talk with 6.5s / 80KB WAV pipeline */
function VoiceNoteButton({ size = 48, pillBelow = true }: { size?: number; pillBelow?: boolean }) {
    const [recording, setRecording] = useState(false);
    const [sending, setSending] = useState(false);
    const [elapsedMs, setElapsedMs] = useState(0);
    const [level, setLevel] = useState(0);
    const capRef = useRef<UniversalAudioCapture | null>(null);
    const pressDownAtRef = useRef<number>(0);

    const micPermission = useStore((s) => s.micPermission);
    const isMultiplayer = !!multiplayerClient.roomCode;

    useEffect(() => {
        return () => {
            capRef.current?.cancelPendingOrActive();
            capRef.current = null;
        };
    }, []);

    const handleCaptureResult = async (res: AudioCaptureResult) => {
        setRecording(false);
        setElapsedMs(0);
        setLevel(0);
        if (!res.ok || !res.bytes) {
            if (res.errorCode === 'NO_SOUND') {
                multiplayerClient.showToast('No microphone sound detected', 'warn');
            } else if (res.errorCode && res.errorCode !== 'CANCELLED') {
                multiplayerClient.showToast(res.error || 'Voice note could not be recorded', 'warn');
            }
            return;
        }
        if (multiplayerClient.roomCode) {
            setSending(true);
            await multiplayerClient.sendVoiceNote(res.bytes, res.mimeType || 'audio/wav');
            setSending(false);
        } else {
            const st = store.get();
            const cur = st.current;
            const localSeat = !st.players[cur]?.ai ? cur : Math.max(0, st.players.findIndex((p) => !p.ai));
            sfx.playAudioClip(`local_voice_${Date.now()}`, res.bytes, res.mimeType || 'audio/wav');
            bus.chat?.(localSeat, `🎤 Voice (${res.durationSec || 1}s)`, { voice: false });
        }
    };

    const startRec = () => {
        if (recording || sending) return;
        const cap = new UniversalAudioCapture({
            maxBytes: 80_000,
            maxMs: 6500,
            onProgress: (ms, lvl) => {
                setElapsedMs(ms);
                setLevel(lvl);
            },
            onAutoStop: (res) => {
                capRef.current = null;
                void handleCaptureResult(res);
            },
        });
        capRef.current = cap;
        setRecording(true);
        setElapsedMs(0);
        void cap.start().then((r) => {
            if (!r.ok) {
                if (capRef.current === cap) capRef.current = null;
                setRecording(false);
                if (r.error && r.error !== 'Recording cancelled') {
                    multiplayerClient.showToast(r.error, 'error');
                }
            }
        });
    };

    const stopRec = (cancel = false) => {
        const cap = capRef.current;
        if (!cap) return;
        capRef.current = null;
        void cap.stop(cancel).then((res) => {
            void handleCaptureResult(res);
        });
    };

    const onPointerDown = (e: React.PointerEvent) => {
        e.preventDefault();
        pressDownAtRef.current = Date.now();
        if (recording) {
            stopRec(false);
        } else {
            startRec();
        }
    };

    const onPointerUp = () => {
        // Hold-to-talk: if user held > 380ms before releasing, stop & send immediately; quick tap keeps recording until second tap
        if (recording && pressDownAtRef.current > 0 && Date.now() - pressDownAtRef.current > 380) {
            stopRec(false);
        }
    };

    const secText = (elapsedMs / 1000).toFixed(1);

    return (
        <div className="relative flex items-center">
            {recording && (
                <div
                    className={`absolute z-40 px-2.5 py-1 rounded-full bg-red-950/95 border border-red-400 text-white shadow-xl flex items-center gap-1.5 whitespace-nowrap select-none ${
                        pillBelow ? 'top-full left-0 mt-2' : 'bottom-full right-0 mb-2'
                    }`}
                    style={{ fontSize: U(11) }}
                >
                    <span className="w-2 h-2 rounded-full bg-red-400 animate-ping" />
                    <span className="font-mono font-black text-red-200">{secText}s / 6.5s</span>
                    <div className="w-8 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-400 transition-[width] duration-75" style={{ width: `${Math.round(level * 100)}%` }} />
                    </div>
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            stopRec(true);
                        }}
                        className="ml-0.5 text-slate-300 hover:text-white font-black cursor-pointer"
                        title="Cancel voice note"
                    >
                        ✕
                    </button>
                </div>
            )}
            <RoundBtn
                id="voice-record-btn"
                size={size}
                label={recording ? 'Stop & Send Voice Note' : 'Record Voice Note'}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerCancel={() => stopRec(true)}
                title={
                    recording
                        ? 'Tap to Send Voice Note (Max 6.5s)'
                        : micPermission === 'granted'
                        ? isMultiplayer
                            ? 'Mic Connected • Tap or Hold to Send Voice Note'
                            : 'Mic Connected • Tap or Hold to Record Voice Message'
                        : 'Tap to Connect Microphone & Record Voice'
                }
                className={
                    recording
                        ? '!border-red-400 !bg-red-600/90 text-white ring-2 ring-red-400/70 animate-pulse'
                        : sending
                        ? '!border-amber-400 !bg-amber-500/30 text-amber-200 opacity-80'
                        : micPermission === 'granted'
                        ? 'text-emerald-200 !border-emerald-400/60'
                        : micPermission === 'denied'
                        ? 'text-red-300 !border-red-400/60'
                        : 'text-cyan-200'
                }
            >
                {sending ? '⏳' : recording ? '⏹' : '🎤'}
            </RoundBtn>
            {!recording && !sending && (
                <span
                    className={`pointer-events-none absolute -top-0.5 -right-0.5 rounded-full border border-slate-950 ${
                        size >= 40 ? 'w-3 h-3' : 'w-2 h-2'
                    } ${
                        micPermission === 'granted'
                            ? 'bg-emerald-400'
                            : micPermission === 'denied'
                            ? 'bg-red-500'
                            : 'bg-amber-400 animate-pulse'
                    }`}
                />
            )}
        </div>
    );
}

/**
 * Floating screen buttons:
 * - Game screen (phase === 'playing'): doubled icon size (48)
 *   - Top-left alongside timer: [Fullscreen] [AI Mute] [Voice Record] [Msg]
 *   - Bottom-right in ONE horizontal line: [Music] [Settings]
 *   - Bottom-left: [Lucky Wish] (only when active)
 * - Menu screen: compact size (24) at bottom corners ([Fullscreen] bottom-left, [Music] [Settings] in one line bottom-right)
 */
export function FloatingControls() {
    const phase = useStore((s) => s.phase);
    const fs = useStore((s) => s.fullscreen);
    const chatOpen = useStore((s) => s.chatOpen);
    const aiMute = useStore((s) => s.settings.aiMute);
    const landscape = useStore((s) => s.landscape);
    const [, setNetTick] = useState(0);
    useEffect(() => multiplayerClient.subscribe(() => setNetTick((t) => t + 1)), []);

    const isPlaying = phase === 'playing';
    const iconSize = !isPlaying ? 24 : landscape ? 48 : 38;

    const toggleAiMute = () => {
        const next = !aiMute;
        store.patchSettings({ aiMute: next });
        if (next) {
            sfx.stopSpeech();
        }
    };

    const toggleChat = () => {
        store.patch({ chatOpen: !chatOpen });
    };

    return (
        <>
            {/* Landscape Top-Left Game Controls (alongside Turn Timer): Fullscreen, AI Mute, Voice Record, Msg */}
            {isPlaying && landscape && (
                <div
                    id="top-left-actions"
                    className="absolute z-30 flex items-center"
                    style={{
                        left: U(12),
                        top: U(10),
                        gap: U(5),
                    }}
                >
                    <RoundBtn
                        id="ratio-toggle-btn"
                        label="Fullscreen"
                        size={iconSize}
                        onClick={toggleFullscreen}
                        title="Toggle Fullscreen"
                    >
                        {fs ? '⤡' : '⛶'}
                    </RoundBtn>

                    <RoundBtn
                        id="ai-mute-btn"
                        size={iconSize}
                        label={aiMute ? 'Unmute AI Voice' : 'Mute AI Voice'}
                        onClick={toggleAiMute}
                        title={aiMute ? 'AI Voice is MUTED (Click to Unmute AI Talk)' : 'AI Voice is ACTIVE (Click to Mute AI Talk Only)'}
                        className={aiMute ? '!border-amber-400 !bg-red-950/85 text-amber-300 ring-2 ring-amber-400/50' : ''}
                    >
                        {aiMute ? '🔇' : '🎙️'}
                    </RoundBtn>

                    <VoiceNoteButton size={iconSize} pillBelow />

                    <RoundBtn
                        id="quick-msg-btn"
                        label="Chat & Emoji Reactions"
                        size={iconSize}
                        onClick={toggleChat}
                        title="Chat & Emoji Reactions"
                        className={chatOpen ? '!border-cyan-400 !bg-cyan-500/30 text-cyan-200 ring-2 ring-cyan-400/50' : ''}
                    >
                        💬
                    </RoundBtn>
                </div>
            )}

            {/* Portrait Bottom-Left Controls (3 icons flanking click-to-roll dice): Fullscreen, AI Mute, Voice Record */}
            {isPlaying && !landscape && (
                <div
                    id="bottom-left-play-actions"
                    className="absolute z-30 flex items-center"
                    style={{ left: U(8), bottom: U(14), gap: U(4) }}
                >
                    <RoundBtn
                        id="ratio-toggle-btn"
                        label="Fullscreen"
                        size={iconSize}
                        onClick={toggleFullscreen}
                        title="Toggle Fullscreen"
                    >
                        {fs ? '⤡' : '⛶'}
                    </RoundBtn>

                    <RoundBtn
                        id="ai-mute-btn"
                        size={iconSize}
                        label={aiMute ? 'Unmute AI Voice' : 'Mute AI Voice'}
                        onClick={toggleAiMute}
                        title={aiMute ? 'AI Voice is MUTED (Click to Unmute AI Talk)' : 'AI Voice is ACTIVE (Click to Mute AI Talk Only)'}
                        className={aiMute ? '!border-amber-400 !bg-red-950/85 text-amber-300 ring-2 ring-amber-400/50' : ''}
                    >
                        {aiMute ? '🔇' : '🎙️'}
                    </RoundBtn>

                    <VoiceNoteButton size={iconSize} pillBelow={false} />
                </div>
            )}

            {/* Bottom-Right Controls: Portrait playing has 3 icons ([Msg] [Music] [Settings]), Landscape & Menu have [Music] [Settings] in ONE line */}
            <div
                id="bottom-right-actions"
                className="absolute z-30 flex items-center"
                style={{
                    right: isPlaying && !landscape ? U(8) : U(12),
                    bottom: U(14),
                    gap: isPlaying && !landscape ? U(4) : U(6),
                }}
            >
                {isPlaying && !landscape && (
                    <RoundBtn
                        id="quick-msg-btn"
                        label="Chat & Emoji Reactions"
                        size={iconSize}
                        onClick={toggleChat}
                        title="Chat & Emoji Reactions"
                        className={chatOpen ? '!border-cyan-400 !bg-cyan-500/30 text-cyan-200 ring-2 ring-cyan-400/50' : ''}
                    >
                        💬
                    </RoundBtn>
                )}
                <RoundBtn size={iconSize} label="Music" onClick={() => store.patch({ modal: 'music' })}>🎵</RoundBtn>
                <RoundBtn size={iconSize} label="Settings" onClick={() => store.patch({ modal: 'settings' })}>⚙️</RoundBtn>
            </div>

            {/* In-Game Wish Pill (between board bottom nameplates) OR Menu Bottom-Left Fullscreen */}
            <ScreenButtons gap={6} />
        </>
    );
}
