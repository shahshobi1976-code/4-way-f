import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { store, useStore } from '../state/store';
import {
    DEV_PIXI_PERF_MODES,
    DEV_RECORD_PRESETS,
    bus,
    getActiveDevRecordingCanvas,
    getDevActiveScrollPanel,
    getDevHowToAutoPlayMode,
    getDevPixiPerfMode,
    getDevPixiPopupTest,
    getDevRecordPresetId,
    getDevRecordingMode,
    getDevUiScaleFilenameTag,
    getNextLowerDevRecordPreset,
    isDevAutoPlayHeld,
    notifyDevRecorderStateChange,
    registerDevRecorderBridge,
    resetDevLessonUserExitOrSkip,
    wasDevLessonUserExitOrSkipRequested,
    setDevAutoPlayHold,
    setDevPixiPerfMode,
    setDevPixiPopupTest,
    setDevPostRenderHook,
    setDevRecordPresetId,
    setDevRecordingMode,
    subscribeDevRecordPresetId,
    subscribeDevRecordingMode,
    triggerDevRecordingRenderFrame,
    type DevPixiPerfMode,
    type DevRecordPresetConfig,
    type DevRecordPresetId,
    type DevRecorderStateSnapshot,
} from '../game/bus';
import { beginDevWatchdog, finishDevWatchdog, recordDevConsoleError } from '../game/devDiagnostics';
import { RoundBtn, U } from './kit';
import { UniversalAudioCapture, requestMicrophonePermission, type AudioCaptureResult } from '../game/audioCapture';
import { isRewardedAdsEnabled, preloadRewardedAd, showRewardedAd } from '../sdk/adService';
import { DevPopupTestMenu } from '../dev/DevPopupTestMenu';
import { waitForActiveCoachAudioEnd } from '../game/coachVoice';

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

        const rewardedAdsOn = isRewardedAdsEnabled();
        const titleText = wishConsumedThisMatch
            ? 'Wish already used — no more Wish for this match'
            : isReadyToRoll
            ? `Wish (${wishNums![0]}, ${wishNums![1]}) Ready! Tap to Roll Wish or Change Wish.`
            : wishNums
            ? `Wish (${wishNums[0]}, ${wishNums[1]}) usable after ${wishRollsRemaining} roll(s). Tap to view options.`
            : rewardedAdsOn
            ? 'Tap to Set Lucky Wish (Watch Ad • usable after 4 rolls)'
            : 'Tap to Set Lucky Wish (Free • usable after 4 rolls)';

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
                                ? 'border-[#0297DE]/20 bg-[#02070A]/80 text-[#94a3b8]/55 cursor-not-allowed'
                                : isReadyToRoll
                                ? 'pulse-wish btn-cta-orange scale-105 active:scale-95 cursor-pointer'
                                : wishNums
                                ? 'border-[#0297DE]/75 bg-[#02070A]/90 text-[#38bdf8] hover:border-[#FC734D] cursor-pointer'
                                : 'border-[#FC734D]/60 bg-[#02070A]/90 text-[#FC734D] hover:bg-[#05121d] cursor-pointer'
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
                            title={rewardedAdsOn ? 'Change Lucky Wish (Watch Ad • resets 4-roll delay)' : 'Change Lucky Wish (Free • resets 4-roll delay)'}
                            className="flex items-center justify-center rounded-full border border-[#0297DE]/65 bg-[#02070A]/90 text-[#38bdf8] hover:bg-[#081f30] font-black leading-none cursor-pointer shadow"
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
                        className="pointer-events-auto fixed inset-0 z-55 flex items-center justify-center bg-[#02070A]/82 backdrop-blur-sm p-4 select-none"
                        onClick={() => setWishPromptOpen(false)}
                    >
                        <div
                            className="frost-box pop relative z-10 w-full max-w-sm rounded-3xl border-2 border-[#0297DE]/75 p-5 text-center shadow-[0_0_55px_rgba(2,151,222,0.35)]"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="text-3xl mb-1.5">✨</div>
                            <div className="font-black text-[#FC734D] text-lg tracking-wide">
                                {wishNums ? `Lucky Wish (${wishNums[0]}, ${wishNums[1]})` : 'Lucky Wish'}
                            </div>
                            <p className="text-[#f8fafc]/85 text-xs sm:text-sm mt-1.5 leading-relaxed">
                                {wishNums
                                    ? isReadyToRoll
                                        ? rewardedAdsOn
                                            ? `Your Wish (${wishNums[0]}, ${wishNums[1]}) is ready! Watch an Ad to Roll the Wish (one-time use—no more Wish after rolling), or Change the Wish.`
                                            : `Your Wish (${wishNums[0]}, ${wishNums[1]}) is ready! Roll the Wish now (one-time use—no more Wish after rolling), or Change the Wish.`
                                        : wishRollsRemaining > 0
                                        ? `Wish (${wishNums[0]}, ${wishNums[1]}) can be used after ${wishRollsRemaining} more dice roll(s). Changing the Wish restarts the 4-roll wait.`
                                        : rewardedAdsOn
                                        ? `Wish (${wishNums[0]}, ${wishNums[1]}) is ready on your next turn to roll. You can also watch an Ad to Change the Wish.`
                                        : `Wish (${wishNums[0]}, ${wishNums[1]}) is ready on your next turn to roll, or you can Change the Wish.`
                                    : rewardedAdsOn
                                    ? 'Watch an Ad to Set the Wish. Once saved, it can be rolled after 4 dice rolls (1x per match).'
                                    : 'Set your Lucky Wish for free. Once saved, it can be rolled after 4 dice rolls (1x per match).'}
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
                                                    ? 'btn-cta-orange active:scale-95 cursor-pointer'
                                                    : 'bg-[#05121d] border border-[#0297DE]/25 text-[#94a3b8]/60 cursor-not-allowed'
                                            }`}
                                        >
                                            {isReadyToRoll
                                                ? rewardedAdsOn
                                                    ? `🎬 Roll the Wish (${wishNums[0]}, ${wishNums[1]}) • Watch Ad`
                                                    : `✨ Roll the Wish (${wishNums[0]}, ${wishNums[1]})`
                                                : wishRollsRemaining > 0
                                                ? `⏳ Roll the Wish (Ready after ${wishRollsRemaining} roll${wishRollsRemaining === 1 ? '' : 's'})`
                                                : '⏳ Roll the Wish (Wait for your turn)'}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => watchAdForWishPicker('wish_change')}
                                            className="btn-sec-blue w-full rounded-2xl active:scale-95 font-black py-2.5 px-4 text-xs sm:text-sm cursor-pointer"
                                        >
                                            {rewardedAdsOn
                                                ? '🎬 Change the Wish (Watch Ad • 4-Roll Wait)'
                                                : '✎ Change the Wish (Free • 4-Roll Wait)'}
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => watchAdForWishPicker('wish_set')}
                                        className="btn-cta-orange w-full rounded-2xl active:scale-95 font-black py-2.5 px-4 text-xs sm:text-sm cursor-pointer"
                                    >
                                        {rewardedAdsOn ? '🎬 Set the Wish (Watch Ad)' : '✨ Set the Wish (Free)'}
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setWishPromptOpen(false)}
                                    className="w-full rounded-2xl bg-[#05121d] hover:bg-[#081f30] border border-[#0297DE]/35 text-[#f8fafc] font-bold py-2 px-4 text-xs cursor-pointer"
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
                    className={chatOpen ? "!border-[#38bdf8] !bg-[#0297DE]/30 text-[#f8fafc] ring-2 ring-[#0297DE]/50" : ""}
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
        if (micPermission !== 'granted') return;
        e.preventDefault();
        pressDownAtRef.current = Date.now();
        if (recording) {
            stopRec(false);
        } else {
            startRec();
        }
    };

    const onPointerUp = () => {
        if (micPermission !== 'granted') return;
        // Hold-to-talk: only auto-stop if capture already started (never cancel a pending permission prompt)
        if (recording && capRef.current?.isActive() && pressDownAtRef.current > 0 && Date.now() - pressDownAtRef.current > 380) {
            stopRec(false);
        }
    };

    const onClickMic = async () => {
        if (micPermission === 'granted') return;
        const res = await requestMicrophonePermission();
        if (res.ok) {
            multiplayerClient.showToast(`🎤 Microphone connected (${res.deviceLabel || 'Ready'}) • Tap or hold to record`, 'info');
        } else {
            store.patch({ modal: 'mic' });
        }
    };

    const secText = (elapsedMs / 1000).toFixed(1);

    return (
        <div className="relative flex items-center">
            {recording && (
                <div
                    className={`absolute z-40 px-2.5 py-1 rounded-full bg-[#02070A]/95 border border-[#ff1e42] text-[#f8fafc] shadow-xl flex items-center gap-1.5 whitespace-nowrap select-none ${
                        pillBelow ? 'top-full left-0 mt-2' : 'bottom-full right-0 mb-2'
                    }`}
                    style={{ fontSize: U(11) }}
                >
                    <span className="w-2 h-2 rounded-full bg-[#ff1e42] animate-ping" />
                    <span className="font-mono font-black text-[#ff8866]">{secText}s / 6.5s</span>
                    <div className="w-8 h-1.5 bg-[#05121d] rounded-full overflow-hidden border border-[#0297DE]/30">
                        <div className="h-full bg-[#00ff66] transition-[width] duration-75" style={{ width: `${Math.round(level * 100)}%` }} />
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
                onClick={() => {
                    if (micPermission !== 'granted') void onClickMic();
                }}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerCancel={() => {
                    if (capRef.current?.isActive()) stopRec(true);
                }}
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
                        ? '!border-[#ff1e42] !bg-[#ff1e42]/85 text-white ring-2 ring-[#ff1e42]/70 animate-pulse'
                        : sending
                        ? '!border-[#ffb703] !bg-[#ffb703]/25 text-[#ffb703] opacity-85'
                        : micPermission === 'granted'
                        ? 'text-[#00ff66] !border-[#00ff66]/60'
                        : micPermission === 'denied'
                        ? 'text-[#ff8866] !border-[#FC734D]/65'
                        : 'text-[#38bdf8]'
                }
            >
                {sending ? '⏳' : recording ? '⏹' : '🎤'}
            </RoundBtn>
            {!recording && !sending && (
                <span
                    className={`pointer-events-none absolute -top-0.5 -right-0.5 rounded-full border border-[#02070A] ${
                        size >= 40 ? 'w-3 h-3' : 'w-2 h-2'
                    } ${
                        micPermission === 'granted'
                            ? 'bg-[#00ff66]'
                            : micPermission === 'denied'
                            ? 'bg-[#ff1e42]'
                            : 'bg-[#FC734D] animate-pulse'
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
function pickSupportedAvMimeType(): string | undefined {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
        return undefined;
    }
    const candidates = [
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=h264,opus',
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/webm;codecs=vp9,opus',
        'video/mp4',
        'video/webm',
    ];
    return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

interface DevTrackStats {
    frames: number;
    avgFps: number;
    longestGapSec: number;
    gapsOver02s: number;
    measuredBy: 'rvfc' | 'mstp' | 'webaudio' | 'pump';
}

interface DevSlowWarning {
    message: string;
    suggestion: string | null;
}

interface DevRecordingStats {
    presetName: string;
    presetId: DevRecordPresetId;
    presetDesc: string;
    targetFps: number;
    mimeType: string;
    encodedFrames: number;
    encodedFps: number;
    durationSec: number;
    width: number;
    height: number;
    resolution: number;
    video: DevTrackStats;
    audio: DevTrackStats | null;
    longTasks: number;
    maxLongTaskMs: number;
    slowWarning: DevSlowWarning | null;
}

interface DevBenchmarkEntry {
    mode: DevPixiPerfMode;
    label: string;
    avgFps: number;
    frames: number;
    longestFrameMs: number;
    longTasks: number;
    maxLongTaskMs: number;
    durationMs: number;
}

interface DevBenchmarkReport {
    results: DevBenchmarkEntry[];
    fastestMode: DevPixiPerfMode;
    fastestLabel: string;
    landscape: boolean;
}

function createTrackGapTracker(startMs: number) {
    let frames = 0;
    let lastMs = 0;
    let maxGapMs = 0;
    let gapsOver02s = 0;
    return {
        record(nowMs: number) {
            frames++;
            const gap = frames === 1 ? Math.max(0, nowMs - startMs) : Math.max(0, nowMs - lastMs);
            if (gap > maxGapMs) maxGapMs = gap;
            if (gap > 200) gapsOver02s++;
            lastMs = nowMs;
        },
        count: () => frames,
        finalize(stopMs: number, measuredBy: DevTrackStats['measuredBy']): DevTrackStats {
            const durationSec = Math.max(0.001, (stopMs - startMs) / 1000);
            const endGapMs = frames > 0 ? Math.max(0, stopMs - lastMs) : Math.max(0, stopMs - startMs);
            const longestGapMs = Math.max(maxGapMs, endGapMs);
            const finalGapsOver02s = gapsOver02s + (endGapMs > 200 ? 1 : 0);
            return {
                frames,
                avgFps: frames / durationSec,
                longestGapSec: longestGapMs / 1000,
                gapsOver02s: finalGapsOver02s,
                measuredBy,
            };
        },
    };
}

/**
 * Lightweight streaming EBML/WebM parser to count actual encoded video frames written
 * by MediaRecorder into WebM chunks in real time.
 */
function createWebmFrameCounter() {
    let tail = new Uint8Array(0);
    let supported = true;
    let headerChecked = false;
    let curTrackNum = 0;
    let curTrackType = 0;
    const videoTracks = new Set<number>();
    const audioTracks = new Set<number>();
    let videoFrames = 0;
    let audioFrames = 0;
    let pendingQueue: Promise<void> = Promise.resolve();

    const readVintId = (buf: Uint8Array, pos: number): { id: number; len: number } | null => {
        if (pos >= buf.length) return null;
        const first = buf[pos];
        if (first === 0) return null;
        let len = 1;
        let mask = 0x80;
        while (len <= 4 && (first & mask) === 0) {
            len++;
            mask >>= 1;
        }
        if (len > 4 || pos + len > buf.length) return null;
        let id = 0;
        for (let i = 0; i < len; i++) {
            id = id * 256 + buf[pos + i];
        }
        return { id, len };
    };

    const readVintSize = (
        buf: Uint8Array,
        pos: number,
    ): { val: number | null; len: number } | null => {
        if (pos >= buf.length) return null;
        const first = buf[pos];
        if (first === 0) return null;
        let len = 1;
        let mask = 0x80;
        while (len <= 8 && (first & mask) === 0) {
            len++;
            mask >>= 1;
        }
        if (len > 8 || pos + len > buf.length) return null;
        const firstMask = 0xff >>> len;
        let val = first & firstMask;
        let allOnes = val === firstMask;
        for (let i = 1; i < len; i++) {
            const c = buf[pos + i];
            if (c !== 0xff) allOnes = false;
            val = val * 256 + c;
        }
        return { val: allOnes ? null : val, len };
    };

    const registerTrackIfReady = () => {
        if (curTrackNum > 0 && curTrackType > 0) {
            if (curTrackType === 1) videoTracks.add(curTrackNum);
            else if (curTrackType === 2) audioTracks.add(curTrackNum);
        }
    };

    const processBytes = (chunk: Uint8Array) => {
        if (!supported || chunk.length === 0) return;
        let buf: Uint8Array;
        if (tail.length > 0) {
            buf = new Uint8Array(tail.length + chunk.length);
            buf.set(tail, 0);
            buf.set(chunk, tail.length);
            tail = new Uint8Array(0);
        } else {
            buf = chunk;
        }

        if (!headerChecked) {
            if (buf.length < 4) {
                tail = buf.slice();
                return;
            }
            headerChecked = true;
            // EBML magic 0x1A45DFA3
            if (buf[0] !== 0x1a || buf[1] !== 0x45 || buf[2] !== 0xdf || buf[3] !== 0xa3) {
                supported = false;
                return;
            }
        }

        let pos = 0;
        while (pos < buf.length) {
            const elemStart = pos;
            const idInfo = readVintId(buf, pos);
            if (!idInfo) {
                tail = buf.slice(elemStart);
                return;
            }
            pos += idInfo.len;
            const sizeInfo = readVintSize(buf, pos);
            if (!sizeInfo) {
                tail = buf.slice(elemStart);
                return;
            }
            pos += sizeInfo.len;
            const id = idInfo.id;

            // Master containers we walk directly into
            if (
                id === 0x18538067 || // Segment
                id === 0x1654ae6b || // Tracks
                id === 0xae || // TrackEntry
                id === 0x1f43b675 || // Cluster
                id === 0xa0 // BlockGroup
            ) {
                if (id === 0xae) {
                    curTrackNum = 0;
                    curTrackType = 0;
                }
                continue;
            }

            if (sizeInfo.val === null) {
                // Unknown size on non-master element; stop safely
                return;
            }
            const dataEnd = pos + sizeInfo.val;
            if (dataEnd > buf.length) {
                tail = buf.slice(elemStart);
                return;
            }

            if (id === 0xd7) {
                let n = 0;
                for (let i = pos; i < dataEnd; i++) n = n * 256 + buf[i];
                curTrackNum = n;
                registerTrackIfReady();
            } else if (id === 0x83) {
                let t = 0;
                for (let i = pos; i < dataEnd; i++) t = t * 256 + buf[i];
                curTrackType = t;
                registerTrackIfReady();
            } else if (id === 0xa3 || id === 0xa1) {
                const trk = readVintSize(buf, pos);
                if (trk && trk.val !== null) {
                    if (videoTracks.has(trk.val)) videoFrames++;
                    else if (audioTracks.has(trk.val)) audioFrames++;
                }
            }
            pos = dataEnd;
        }
    };

    return {
        pushBlob(blob: Blob) {
            if (!supported) return;
            pendingQueue = pendingQueue.then(async () => {
                if (!supported) return;
                try {
                    const ab = await blob.arrayBuffer();
                    processBytes(new Uint8Array(ab));
                } catch {}
            });
        },
        flush: () => pendingQueue,
        isSupported: () => supported && videoTracks.size > 0,
        getVideoFrames: () => videoFrames,
        getAudioFrames: () => audioFrames,
    };
}

/** Lesson recordings (Settings Tour, How to Play, etc.) must never stop at 180s; cap at 30 min (>= 15 min). */
export const LESSON_RECORDING_MAX_SEC = 1800;

/** Temporary developer-only Pixi canvas + WebAudio (SFX, music, /api/tts) capture button. */
function DevRecordTestButton({ landscape }: { landscape: boolean }) {
    const [recording, setRecording] = useState(false);
    const [benchmarking, setBenchmarking] = useState<string | null>(null);
    const [presetId, setPresetId] = useState<DevRecordPresetId>(() => getDevRecordPresetId());
    const [elapsedSec, setElapsedSec] = useState(0);
    const [slowWarning, setSlowWarning] = useState<DevSlowWarning | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [lastStats, setLastStats] = useState<DevRecordingStats | null>(null);
    const [benchReport, setBenchReport] = useState<DevBenchmarkReport | null>(null);
    const recorderRef = useRef<MediaRecorder | null>(null);
    const videoStreamRef = useRef<MediaStream | null>(null);
    const stopAudioKeepaliveRef = useRef<(() => void) | null>(null);
    const stopFramePumpRef = useRef<(() => void) | null>(null);
    const finalizeStatsRef = useRef<(() => Promise<DevRecordingStats | null>) | null>(null);
    const startLandscapeRef = useRef<boolean>(landscape);
    const startingRef = useRef(false);
    const unmountedRef = useRef(false);
    const chunksRef = useRef<BlobPart[]>([]);
    const stopWaitersRef = useRef<Array<(ok: boolean) => void>>([]);
    const activeMaxDurationSecRef = useRef<number | null>(null);
    const activeLessonModeRef = useRef<boolean>(false);
    const recStartPerfMsRef = useRef<number>(0);
    const lessonGuardTimerRef = useRef<number>(0);
    const stateSnapshotRef = useRef<DevRecorderStateSnapshot>({
        recording: false,
        benchmarking: null,
        elapsedSec: 0,
        presetId: getDevRecordPresetId(),
        slowWarning: null,
        errorMsg: null,
    });

    stateSnapshotRef.current = {
        recording,
        benchmarking,
        elapsedSec,
        presetId,
        slowWarning,
        errorMsg,
    };

    useEffect(() => {
        notifyDevRecorderStateChange();
    }, [recording, benchmarking, elapsedSec, presetId, slowWarning, errorMsg]);

    useEffect(() => {
        return subscribeDevRecordPresetId(() => {
            setPresetId(getDevRecordPresetId());
        });
    }, []);

    useEffect(() => {
        if (!recording) return;
        const id = window.setInterval(() => {
            setElapsedSec((prev) => {
                const next = prev + 1;
                const maxSec = activeMaxDurationSecRef.current;
                if (maxSec !== null && next >= maxSec) {
                    stopAndDownloadRef.current();
                }
                return next;
            });
        }, 1000);
        return () => window.clearInterval(id);
    }, [recording]);

    const resolveStopWaiters = (ok: boolean) => {
        const waiters = stopWaitersRef.current.splice(0, stopWaitersRef.current.length);
        waiters.forEach((cb) => cb(ok));
    };

    const clearLessonGuardTimer = () => {
        if (lessonGuardTimerRef.current) {
            window.clearTimeout(lessonGuardTimerRef.current);
            lessonGuardTimerRef.current = 0;
        }
    };

    const releaseRecordingResources = () => {
        clearLessonGuardTimer();
        activeLessonModeRef.current = false;
        stopFramePumpRef.current?.();
        stopFramePumpRef.current = null;
        finalizeStatsRef.current = null;
        setDevPostRenderHook(null);
        videoStreamRef.current?.getTracks().forEach((track) => track.stop());
        videoStreamRef.current = null;
        stopAudioKeepaliveRef.current?.();
        stopAudioKeepaliveRef.current = null;
        recorderRef.current = null;
        setDevRecordingMode({ active: false });
    };

    const stopAndDownload = (opts?: { userAction?: boolean }) => {
        const rec = recorderRef.current;
        if (
            !opts?.userAction &&
            activeLessonModeRef.current &&
            !wasDevLessonUserExitOrSkipRequested() &&
            rec &&
            rec.state !== 'inactive'
        ) {
            const elapsedMs = performance.now() - recStartPerfMsRef.current;
            if (elapsedMs < 2000) {
                if (!lessonGuardTimerRef.current) {
                    const schedulePoll = () => {
                        if (unmountedRef.current) {
                            lessonGuardTimerRef.current = 0;
                            return;
                        }
                        const remMs = 2000 - (performance.now() - recStartPerfMsRef.current);
                        if (remMs <= 0 || wasDevLessonUserExitOrSkipRequested()) {
                            lessonGuardTimerRef.current = 0;
                            stopAndDownload({ userAction: true });
                            return;
                        }
                        lessonGuardTimerRef.current = window.setTimeout(schedulePoll, Math.min(50, remMs));
                    };
                    lessonGuardTimerRef.current = window.setTimeout(schedulePoll, Math.min(50, 2000 - elapsedMs));
                }
                return;
            }
        }
        clearLessonGuardTimer();
        // Stop pumping new frames before halting MediaRecorder so post-close board frames are never captured
        stopFramePumpRef.current?.();
        if (rec && rec.state !== 'inactive') {
            rec.stop();
        } else {
            releaseRecordingResources();
            if (!unmountedRef.current) {
                setRecording(false);
                setElapsedSec(0);
            }
            resolveStopWaiters(false);
        }
    };

    const stopRecordingAndWait = async (opts?: { userAction?: boolean }): Promise<boolean> => {
        if (!opts?.userAction && activeLessonModeRef.current && !wasDevLessonUserExitOrSkipRequested()) {
            await waitForActiveCoachAudioEnd(15000);
            while (
                !unmountedRef.current &&
                !wasDevLessonUserExitOrSkipRequested() &&
                recorderRef.current &&
                recorderRef.current.state !== 'inactive' &&
                performance.now() - recStartPerfMsRef.current < 2000
            ) {
                await new Promise<void>((r) => window.setTimeout(r, 50));
            }
        }
        clearLessonGuardTimer();
        stopFramePumpRef.current?.();
        const rec = recorderRef.current;
        if (!rec || rec.state === 'inactive') {
            stopAndDownload({ userAction: true });
            return Promise.resolve(false);
        }
        return new Promise<boolean>((resolve) => {
            stopWaitersRef.current.push(resolve);
            try {
                rec.stop();
            } catch {
                stopAndDownload({ userAction: true });
            }
        });
    };

    useEffect(() => {
        if (!recording) return;
        const checkOrientationChange = () => {
            if (
                activeLessonModeRef.current &&
                !wasDevLessonUserExitOrSkipRequested() &&
                performance.now() - recStartPerfMsRef.current < 2000
            ) {
                return;
            }
            const vw = Math.max(1, window.visualViewport?.width || window.innerWidth || 1);
            const vh = Math.max(1, window.visualViewport?.height || window.innerHeight || 1);
            const curLandscape = vw >= vh;
            if (curLandscape !== startLandscapeRef.current) {
                stopAndDownload();
            }
        };
        window.addEventListener('resize', checkOrientationChange);
        window.addEventListener('orientationchange', checkOrientationChange);
        window.visualViewport?.addEventListener('resize', checkOrientationChange);
        let ro: ResizeObserver | null = null;
        try {
            if (typeof ResizeObserver !== 'undefined' && document.documentElement) {
                ro = new ResizeObserver(checkOrientationChange);
                ro.observe(document.documentElement);
            }
        } catch {}
        let mql: MediaQueryList | null = null;
        try {
            mql = window.matchMedia('(orientation: landscape)');
            mql.addEventListener?.('change', checkOrientationChange);
        } catch {}
        try {
            (screen.orientation as any)?.addEventListener?.('change', checkOrientationChange);
        } catch {}
        return () => {
            window.removeEventListener('resize', checkOrientationChange);
            window.removeEventListener('orientationchange', checkOrientationChange);
            window.visualViewport?.removeEventListener('resize', checkOrientationChange);
            try {
                ro?.disconnect();
            } catch {}
            try {
                mql?.removeEventListener?.('change', checkOrientationChange);
            } catch {}
            try {
                (screen.orientation as any)?.removeEventListener?.('change', checkOrientationChange);
            } catch {}
        };
    }, [recording]);

    const attachSession = async (
        canvas: HTMLCanvasElement,
        preset: DevRecordPresetConfig,
        curLandscape: boolean,
        saveClip: boolean,
        onFinished?: (stats: DevRecordingStats | null) => void,
        filenameTag?: string,
    ): Promise<MediaRecorder> => {
        const stageW = preset.stageWidth(curLandscape);
        const stageH = preset.stageHeight(curLandscape);
        const outW = preset.outWidth(curLandscape);
        const outH = preset.outHeight(curLandscape);
        setDevRecordingMode({
            active: true,
            width: stageW,
            height: stageH,
            resolution: preset.resolution,
            landscape: curLandscape,
        });
        await new Promise<void>((resolve) => {
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => resolve());
            });
        });

        if (unmountedRef.current) {
            setDevRecordingMode({ active: false });
            throw new Error('Unmounted');
        }

        // Explicitly use captureStream(0) + manual requestFrame() after each Pixi render at preset targetFps
        const videoStream = canvas.captureStream(0);
        videoStreamRef.current = videoStream;
        const videoTrack = videoStream.getVideoTracks()[0] as
            | (MediaStreamTrack & { requestFrame?: () => void })
            | undefined;

        const audioStream = sfx.getRecordingAudioStream();
        stopAudioKeepaliveRef.current = sfx.startRecordingAudioKeepalive();
        await sfx.ensureAudioContextRunning(300);

        if (unmountedRef.current) {
            releaseRecordingResources();
            throw new Error('Unmounted');
        }

        const audioTracks = audioStream ? audioStream.getAudioTracks() : [];
        audioTracks.forEach((t) => {
            try {
                t.enabled = true;
            } catch {}
        });

        const combinedTracks: MediaStreamTrack[] = [
            ...videoStream.getVideoTracks(),
            ...audioTracks,
        ];
        const combinedStream = new MediaStream(combinedTracks);
        const preferredMime = pickSupportedAvMimeType();
        const recOptions: MediaRecorderOptions = {
            videoBitsPerSecond: preset.videoBitsPerSecond,
            ...(preferredMime ? { mimeType: preferredMime } : {}),
        };
        let recorder: MediaRecorder;
        try {
            recorder = new MediaRecorder(combinedStream, recOptions);
        } catch {
            recorder = preferredMime
                ? new MediaRecorder(combinedStream, { mimeType: preferredMime })
                : new MediaRecorder(combinedStream);
        }
        const resolvedMimeType = recorder.mimeType || preferredMime || 'video/webm';

        const recStartPerfMs = performance.now();
        recStartPerfMsRef.current = recStartPerfMs;
        const rvfcTracker = createTrackGapTracker(recStartPerfMs);
        const pumpTracker = createTrackGapTracker(recStartPerfMs);
        const audioTracker = createTrackGapTracker(recStartPerfMs);
        const webmCounter = createWebmFrameCounter();
        let rvfcActive = false;
        let audioMeasuredBy: DevTrackStats['measuredBy'] | null = null;
        let longTasks = 0;
        let maxLongTaskMs = 0;
        let detectedSlowWarning: DevSlowWarning | null = null;

        let perfObs: PerformanceObserver | null = null;
        try {
            if (typeof PerformanceObserver !== 'undefined') {
                perfObs = new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                        longTasks++;
                        if (entry.duration > maxLongTaskMs) {
                            maxLongTaskMs = entry.duration;
                        }
                    }
                });
                perfObs.observe({ entryTypes: ['longtask'] });
            }
        } catch {}

        let probeVideo: HTMLVideoElement | null = null;
        let probeRvfcId: number | null = null;
        let audioReader: ReadableStreamDefaultReader<any> | null = null;
        let audioScriptProc: ScriptProcessorNode | null = null;
        let audioScriptSrc: MediaStreamAudioSourceNode | null = null;
        let audioScriptZero: GainNode | null = null;
        let pumpStopped = false;
        let watchdogId = 0;
        let slowCheckTimerId = 0;

        const evaluateSlowDevice = (elapsedSecNow: number, framesNow: number) => {
            if (detectedSlowWarning) return;
            const thresholdFps = preset.targetFps * 0.8;
            const fpsNow = framesNow / Math.max(0.5, elapsedSecNow);
            if (fpsNow < thresholdFps) {
                const lower = getNextLowerDevRecordPreset(preset.id);
                const warning: DevSlowWarning = {
                    message: 'This device is too slow for this quality',
                    suggestion: lower
                        ? `Suggested: ${lower.name} (${lower.describe(curLandscape)})`
                        : 'Already at the lowest quality preset (Light)',
                };
                detectedSlowWarning = warning;
                if (saveClip && !unmountedRef.current) {
                    setSlowWarning(warning);
                }
            }
        };

        const stopProbesAndPump = () => {
            pumpStopped = true;
            setDevPostRenderHook(null);
            if (watchdogId) {
                window.clearInterval(watchdogId);
                watchdogId = 0;
            }
            if (slowCheckTimerId) {
                window.clearInterval(slowCheckTimerId);
                slowCheckTimerId = 0;
            }
            try {
                perfObs?.disconnect();
            } catch {}
            perfObs = null;
            if (probeVideo) {
                try {
                    if (probeRvfcId !== null && typeof (probeVideo as any).cancelVideoFrameCallback === 'function') {
                        (probeVideo as any).cancelVideoFrameCallback(probeRvfcId);
                    }
                } catch {}
                probeRvfcId = null;
                try {
                    probeVideo.pause();
                    probeVideo.srcObject = null;
                    probeVideo.remove();
                } catch {}
                probeVideo = null;
            }
            if (audioReader) {
                try {
                    void audioReader.cancel().catch(() => {});
                } catch {}
                audioReader = null;
            }
            if (audioScriptProc) {
                try {
                    audioScriptProc.onaudioprocess = null;
                    audioScriptProc.disconnect();
                } catch {}
                audioScriptProc = null;
            }
            if (audioScriptSrc) {
                try {
                    audioScriptSrc.disconnect();
                } catch {}
                audioScriptSrc = null;
            }
            if (audioScriptZero) {
                try {
                    audioScriptZero.disconnect();
                } catch {}
                audioScriptZero = null;
            }
        };
        stopFramePumpRef.current = stopProbesAndPump;

        const getCurrentEncodedFrames = () => {
            if (webmCounter.isSupported() && webmCounter.getVideoFrames() > 0) {
                return webmCounter.getVideoFrames();
            }
            if (rvfcActive && rvfcTracker.count() > 0) {
                return rvfcTracker.count();
            }
            return pumpTracker.count();
        };

        finalizeStatsRef.current = async () => {
            const stopMs = performance.now();
            await webmCounter.flush();
            const durationSec = Math.max(0.001, (stopMs - recStartPerfMs) / 1000);
            const videoStats =
                rvfcActive && rvfcTracker.count() > 0
                    ? rvfcTracker.finalize(stopMs, 'rvfc')
                    : pumpTracker.finalize(stopMs, 'pump');
            const encodedFrames = getCurrentEncodedFrames();
            const encodedFps = encodedFrames / durationSec;
            // Also check slow-device if clip ended inside the 2.5s..5.5s window
            if (!detectedSlowWarning && durationSec >= 2.5 && durationSec <= 5.5) {
                evaluateSlowDevice(durationSec, encodedFrames);
            }
            const audioStats =
                audioMeasuredBy !== null ? audioTracker.finalize(stopMs, audioMeasuredBy) : null;
            return {
                presetName: preset.name,
                presetId: preset.id,
                presetDesc: preset.describe(curLandscape),
                targetFps: preset.targetFps,
                mimeType: resolvedMimeType,
                encodedFrames,
                encodedFps,
                durationSec,
                width: outW,
                height: outH,
                resolution: preset.resolution,
                video: videoStats,
                audio: audioStats,
                longTasks,
                maxLongTaskMs,
                slowWarning: detectedSlowWarning,
            };
        };

        if (videoTrack && typeof document !== 'undefined' && typeof (HTMLVideoElement.prototype as any).requestVideoFrameCallback === 'function') {
            try {
                const pv = document.createElement('video');
                pv.muted = true;
                pv.playsInline = true;
                pv.autoplay = true;
                pv.style.cssText =
                    'position:fixed;left:-9999px;top:-9999px;width:2px;height:2px;opacity:0;pointer-events:none;';
                pv.srcObject = new MediaStream([videoTrack]);
                document.body.appendChild(pv);
                probeVideo = pv;
                const scheduleRvfc = () => {
                    if (pumpStopped || !probeVideo) return;
                    probeRvfcId = (probeVideo as any).requestVideoFrameCallback(() => {
                        if (pumpStopped) return;
                        rvfcActive = true;
                        rvfcTracker.record(performance.now());
                        scheduleRvfc();
                    });
                };
                scheduleRvfc();
                void pv.play().catch(() => {});
            } catch {}
        }

        // Audio track frame/gap probe (MediaStreamTrackProcessor in Chromium, silent WebAudio fallback elsewhere)
        const primaryAudioTrack = audioTracks[0];
        const MstpCtor = typeof window !== 'undefined' ? (window as any).MediaStreamTrackProcessor : undefined;
        if (primaryAudioTrack && typeof MstpCtor === 'function') {
            try {
                const processor = new MstpCtor({ track: primaryAudioTrack });
                const reader = processor.readable.getReader();
                audioReader = reader;
                audioMeasuredBy = 'mstp';
                void (async () => {
                    try {
                        while (!pumpStopped) {
                            const res = await reader.read();
                            if (res.done || pumpStopped) {
                                try { res.value?.close?.(); } catch {}
                                break;
                            }
                            audioTracker.record(performance.now());
                            try { res.value?.close?.(); } catch {}
                        }
                    } catch {
                        // Ignore stream close on stop
                    }
                })();
            } catch {
                audioReader = null;
                audioMeasuredBy = null;
            }
        }
        if (audioMeasuredBy === null && audioStream) {
            const a = sfx.audio();
            if (a && typeof a.c.createMediaStreamSource === 'function' && typeof a.c.createScriptProcessor === 'function') {
                try {
                    const src = a.c.createMediaStreamSource(audioStream);
                    const proc = a.c.createScriptProcessor(1024, 1, 1);
                    const zero = a.c.createGain();
                    zero.gain.value = 0;
                    proc.onaudioprocess = () => {
                        if (!pumpStopped) {
                            audioTracker.record(performance.now());
                        }
                    };
                    src.connect(proc);
                    proc.connect(zero);
                    zero.connect(a.c.destination);
                    audioScriptSrc = src;
                    audioScriptProc = proc;
                    audioScriptZero = zero;
                    audioMeasuredBy = 'webaudio';
                } catch {}
            }
        }

        // Emit frame right after Pixi renders via app.ticker post-render hook, paced to preset.targetFps
        const FRAME_INTERVAL_MS = 1000 / preset.targetFps;
        let nextDueMs = recStartPerfMs;
        let lastEmitWallMs = recStartPerfMs;
        const onPostRender = (nowMs: number) => {
            if (pumpStopped) return;
            if (nowMs + 1.5 < nextDueMs) return;
            nextDueMs =
                nowMs - nextDueMs > FRAME_INTERVAL_MS * 3
                    ? nowMs + FRAME_INTERVAL_MS
                    : nextDueMs + FRAME_INTERVAL_MS;
            try {
                videoTrack?.requestFrame?.();
            } catch {}
            lastEmitWallMs = nowMs;
            pumpTracker.record(nowMs);
        };
        setDevPostRenderHook(onPostRender);
        triggerDevRecordingRenderFrame();
        // Watchdog only fires if rAF/ticker stalled > 65ms (e.g., backgrounded tab)
        watchdogId = window.setInterval(() => {
            if (!pumpStopped && performance.now() - lastEmitWallMs > 65) {
                triggerDevRecordingRenderFrame();
            }
        }, 50);

        if (saveClip) {
            // Check encoded fps during the first 5 seconds (3.2s..5.2s window); warn once and suggest next lower preset
            slowCheckTimerId = window.setInterval(() => {
                if (pumpStopped || detectedSlowWarning) return;
                const elapsedNowSec = (performance.now() - recStartPerfMs) / 1000;
                if (elapsedNowSec >= 3.2 && elapsedNowSec <= 5.5) {
                    void webmCounter.flush().then(() => {
                        if (!pumpStopped && !detectedSlowWarning) {
                            evaluateSlowDevice(elapsedNowSec, getCurrentEncodedFrames());
                        }
                    });
                } else if (elapsedNowSec > 5.5 && slowCheckTimerId) {
                    window.clearInterval(slowCheckTimerId);
                    slowCheckTimerId = 0;
                }
            }, 600);
        }

        chunksRef.current = [];
        recorderRef.current = recorder;

        recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) {
                chunksRef.current.push(ev.data);
                webmCounter.pushBlob(ev.data);
            }
        };

        recorder.onerror = () => {
            if (!unmountedRef.current && saveClip) {
                setErrorMsg('Recording error');
            }
            if (recorder.state !== 'inactive') {
                try {
                    recorder.stop();
                    return;
                } catch {}
            }
            releaseRecordingResources();
            if (!unmountedRef.current) {
                setRecording(false);
                setElapsedSec(0);
            }
            resolveStopWaiters(false);
            onFinished?.(null);
        };

        recorder.onstop = () => {
            const finalizePromise = finalizeStatsRef.current ? finalizeStatsRef.current() : Promise.resolve(null);
            const resolvedType = recorder.mimeType || preferredMime || 'video/webm';
            const ext = resolvedType.includes('mp4') ? 'mp4' : 'webm';
            const blob = new Blob(chunksRef.current, { type: resolvedType });
            chunksRef.current = [];

            void finalizePromise.then((stats) => {
                releaseRecordingResources();
                if (!unmountedRef.current) {
                    setRecording(false);
                    setElapsedSec(0);
                    if (saveClip && stats) setLastStats(stats);
                }

                let downloaded = false;
                if (saveClip && blob.size > 0) {
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    const uiScaleTag = getDevUiScaleFilenameTag();
                    const filename = filenameTag
                        ? `${filenameTag}-${preset.id}-${uiScaleTag}.${ext}`
                        : `pixi-record-${preset.id}-${outW}x${outH}-${uiScaleTag}-${Date.now()}.${ext}`;
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    downloaded = true;
                    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
                }
                resolveStopWaiters(downloaded);
                onFinished?.(stats);
            });
        };

        // Use 1000ms timeslice to avoid 4x/sec WebM muxer flushes on the main thread
        recorder.start(1000);
        return recorder;
    };

    const startRecording = async (opts?: {
        filenameTag?: string;
        lessonMode?: boolean;
        maxDurationSec?: number | null;
    }): Promise<boolean> => {
        if (recording || startingRef.current || benchmarking) return false;
        setErrorMsg(null);
        setLastStats(null);
        setSlowWarning(null);
        const canvas = getActiveDevRecordingCanvas();
        if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
            recordDevConsoleError('Recording unavailable: open a match board or a Pixi popup');
            setErrorMsg('Open a match board or a Pixi popup to record this screen');
            return false;
        }
        resetDevLessonUserExitOrSkip();
        activeLessonModeRef.current = Boolean(opts?.lessonMode);
        activeMaxDurationSecRef.current =
            opts?.maxDurationSec !== undefined
                ? opts.maxDurationSec
                : opts?.lessonMode
                ? LESSON_RECORDING_MAX_SEC
                : null;
        startingRef.current = true;
        const recWatchdogToken = beginDevWatchdog('recording_start', {
            label: opts?.filenameTag || (opts?.lessonMode ? 'lesson_recording' : 'screen_recording'),
        });
        const holdOwnedByStart = !isDevAutoPlayHeld() && getDevHowToAutoPlayMode() === 'playing';
        if (holdOwnedByStart) {
            setDevAutoPlayHold(true);
        }
        try {
            const vw = Math.max(1, window.visualViewport?.width || window.innerWidth || 1);
            const vh = Math.max(1, window.visualViewport?.height || window.innerHeight || 1);
            const startLandscape = vw >= vh;
            startLandscapeRef.current = startLandscape;
            const currentPresetId = getDevRecordPresetId();
            const activePreset = DEV_RECORD_PRESETS.find((p) => p.id === currentPresetId) ?? DEV_RECORD_PRESETS[0];

            await attachSession(canvas, activePreset, startLandscape, true, undefined, opts?.filenameTag);
            recStartPerfMsRef.current = performance.now();
            finishDevWatchdog('recording_start', recWatchdogToken);
            setElapsedSec(0);
            setRecording(true);
            return true;
        } catch (err: any) {
            finishDevWatchdog('recording_start', recWatchdogToken);
            recordDevConsoleError(err);
            activeLessonModeRef.current = false;
            activeMaxDurationSecRef.current = null;
            releaseRecordingResources();
            if (!unmountedRef.current) {
                setRecording(false);
                setErrorMsg(err?.message || 'Failed to start recording');
            }
            return false;
        } finally {
            if (holdOwnedByStart) {
                setDevAutoPlayHold(false);
            }
            startingRef.current = false;
        }
    };

    const startRecordingRef = useRef(startRecording);
    startRecordingRef.current = startRecording;
    const stopAndDownloadRef = useRef(stopAndDownload);
    stopAndDownloadRef.current = stopAndDownload;
    const stopRecordingAndWaitRef = useRef(stopRecordingAndWait);
    stopRecordingAndWaitRef.current = stopRecordingAndWait;
    const runFpsBenchmarkRef = useRef<() => Promise<void>>(async () => {});

    useEffect(() => {
        unmountedRef.current = false;
        registerDevRecorderBridge({
            startRecording: (opts) => startRecordingRef.current(opts),
            stopRecording: (opts) => stopAndDownloadRef.current(opts),
            stopRecordingAndWait: (opts) => stopRecordingAndWaitRef.current(opts),
            runFpsBenchmark: () => runFpsBenchmarkRef.current(),
            getState: () => stateSnapshotRef.current,
        });
        return () => {
            unmountedRef.current = true;
            registerDevRecorderBridge(null);
            try {
                if (recorderRef.current && recorderRef.current.state !== 'inactive') {
                    recorderRef.current.stop();
                }
            } catch {}
            releaseRecordingResources();
            resolveStopWaiters(false);
        };
    }, []);

    const runFpsBenchmark = async () => {
        if (recording || startingRef.current || benchmarking) return;
        setErrorMsg(null);
        setBenchReport(null);
        startingRef.current = true;

        const prevPerfMode = getDevPixiPerfMode();
        const prevModal = store.get().modal;
        const prevDevPopup = getDevPixiPopupTest();

        const waitFrames = (count: number) =>
            new Promise<void>((resolve) => {
                let left = Math.max(1, count);
                const step = () => {
                    if (unmountedRef.current || --left <= 0) {
                        resolve();
                        return;
                    }
                    window.requestAnimationFrame(step);
                };
                window.requestAnimationFrame(step);
            });

        const waitMs = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

        const awaitSettingsPanel = async () => {
            const deadline = performance.now() + 1800;
            while (!unmountedRef.current && performance.now() < deadline) {
                const panel = getDevActiveScrollPanel('settings');
                if (panel && panel.getMaxScrollY() >= 0) return panel;
                await waitFrames(1);
            }
            return getDevActiveScrollPanel('settings');
        };

        const runAutoScrollPass = async (
            panel: NonNullable<ReturnType<typeof getDevActiveScrollPanel>>,
            targetY: number,
            durationMs: number,
        ) => {
            await new Promise<void>((resolve) => {
                let done = false;
                const finish = () => {
                    if (done) return;
                    done = true;
                    resolve();
                };
                const timer = window.setTimeout(finish, durationMs + 700);
                panel.scrollTo(targetY, durationMs, 'linear', () => {
                    window.clearTimeout(timer);
                    finish();
                });
            });
        };

        try {
            const vw = Math.max(1, window.visualViewport?.width || window.innerWidth || 1);
            const vh = Math.max(1, window.visualViewport?.height || window.innerHeight || 1);
            const curLandscape = vw >= vh;

            // Open Settings (sample mode) so saved user preferences/gems remain untouched
            store.patch({ modal: null });
            setDevPixiPopupTest('settings_modal');
            const panel = await awaitSettingsPanel();
            if (!panel || unmountedRef.current) {
                setErrorMsg('Could not open Settings panel for benchmark');
                return;
            }

            const results: DevBenchmarkEntry[] = [];
            for (let i = 0; i < DEV_PIXI_PERF_MODES.length; i++) {
                if (unmountedRef.current) break;
                const mode = DEV_PIXI_PERF_MODES[i];
                setBenchmarking(`Testing Settings ${mode.shortLabel} (${i + 1}/${DEV_PIXI_PERF_MODES.length})...`);
                setDevPixiPerfMode(mode.id);
                panel.scrollTo(0, 0);
                await waitFrames(4);

                let frames = 0;
                let longestFrameMs = 0;
                let longTasks = 0;
                let maxLongTaskMs = 0;
                let measuring = true;
                let lastRafTs = performance.now();
                const startTs = lastRafTs;
                let rafId = 0;

                let perfObs: PerformanceObserver | null = null;
                try {
                    if (typeof PerformanceObserver !== 'undefined') {
                        perfObs = new PerformanceObserver((list) => {
                            for (const entry of list.getEntries()) {
                                longTasks++;
                                if (entry.duration > maxLongTaskMs) {
                                    maxLongTaskMs = entry.duration;
                                }
                            }
                        });
                        perfObs.observe({ entryTypes: ['longtask'] });
                    }
                } catch {}

                const tickMeasure = (now: number) => {
                    if (!measuring || unmountedRef.current) return;
                    const dt = now - lastRafTs;
                    lastRafTs = now;
                    frames++;
                    if (dt > longestFrameMs) {
                        longestFrameMs = dt;
                    }
                    rafId = window.requestAnimationFrame(tickMeasure);
                };
                rafId = window.requestAnimationFrame(tickMeasure);

                const maxY = Math.max(1, panel.getMaxScrollY());
                await runAutoScrollPass(panel, maxY, 1100);
                await waitMs(120);
                await runAutoScrollPass(panel, 0, 1100);
                await waitFrames(2);

                measuring = false;
                if (rafId) window.cancelAnimationFrame(rafId);
                try {
                    perfObs?.disconnect();
                } catch {}

                const durationMs = Math.max(1, performance.now() - startTs);
                const avgFps = frames > 0 ? (frames * 1000) / durationMs : 0;
                results.push({
                    mode: mode.id,
                    label: mode.label,
                    avgFps,
                    frames,
                    longestFrameMs,
                    longTasks,
                    maxLongTaskMs,
                    durationMs,
                });
            }

            if (!unmountedRef.current && results.length > 0) {
                const sorted = [...results].sort((a, b) => {
                    const fpsDiff = b.avgFps - a.avgFps;
                    if (Math.abs(fpsDiff) > 0.5) return fpsDiff;
                    const ltDiff = a.longTasks - b.longTasks;
                    if (ltDiff !== 0) return ltDiff;
                    return a.longestFrameMs - b.longestFrameMs;
                });
                const fastest = sorted[0];
                setBenchReport({
                    results,
                    fastestMode: fastest.mode,
                    fastestLabel: fastest.label,
                    landscape: curLandscape,
                });
            }
        } catch (err: any) {
            if (!unmountedRef.current) {
                setErrorMsg(err?.message || 'Settings FPS benchmark failed');
            }
        } finally {
            setDevPixiPerfMode(prevPerfMode);
            setDevPixiPopupTest(prevDevPopup);
            store.patch({ modal: prevModal });
            if (!unmountedRef.current) {
                setBenchmarking(null);
            }
            startingRef.current = false;
        }
    };

    runFpsBenchmarkRef.current = runFpsBenchmark;

    // Unified collapsible Dev Control bar lives in DevPopupTestMenu (z-[100]) above all popups/menus.
    // Here we only surface post-recording stats, slow warnings, FPS benchmark reports, or errors cleanly in the bottom corner.
    if (recording || (!benchReport && !lastStats && !errorMsg)) {
        return null;
    }

    return (
        <div
            className="pointer-events-auto fixed bottom-2 right-2 z-[101] flex flex-col items-end gap-1 max-w-[calc(100vw-16px)] select-none"
        >
            {benchReport && (
                <div
                    id="dev-record-bench-stats"
                    className="flex flex-col gap-1 px-3 py-2 rounded-lg bg-[#02070A]/95 border border-[#38bdf8]/75 text-[#f8fafc] text-[10px] font-bold shadow-xl"
                >
                    <div className="flex items-center justify-between gap-3 text-[#38bdf8]">
                        <span>Settings Scroll FPS • Fastest: {benchReport.fastestLabel}</span>
                        <button
                            type="button"
                            onClick={() => setBenchReport(null)}
                            aria-label="Dismiss benchmark report"
                            className="text-slate-400 hover:text-white cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>
                    {benchReport.results.map((r) => (
                        <div
                            key={r.mode}
                            className={`flex items-center justify-between gap-3 font-mono ${
                                r.mode === benchReport.fastestMode ? 'text-[#00ff66]' : 'text-slate-200'
                            }`}
                        >
                            <span>{r.label}</span>
                            <span>
                                {r.avgFps.toFixed(1)} fps • max {r.longestFrameMs.toFixed(0)}ms • long tasks: {r.longTasks}
                                {r.longTasks > 0 ? ` (${r.maxLongTaskMs.toFixed(0)}ms)` : ''}
                            </span>
                        </div>
                    ))}
                </div>
            )}
            {lastStats && (
                <div
                    id="dev-record-test-stats"
                    className="flex flex-col gap-0.5 px-2.5 py-1.5 rounded-lg bg-[#02070A]/95 border border-[#00ff66]/65 text-[#f8fafc] text-[10px] font-bold shadow-md whitespace-nowrap max-w-full overflow-x-auto"
                >
                    <div className="flex items-center justify-between gap-2 text-[#94a3b8]">
                        <span>
                            📊 Preset: {lastStats.presetName} ({lastStats.presetDesc}) • {lastStats.durationSec.toFixed(1)}s
                        </span>
                        <button
                            type="button"
                            onClick={() => setLastStats(null)}
                            aria-label="Dismiss recording stats"
                            className="ml-1 text-slate-400 hover:text-white cursor-pointer"
                        >
                            ✕
                        </button>
                    </div>
                    <div className="text-[#fde68a]">
                        📦 mimeType: {lastStats.mimeType} • Encoded: {lastStats.encodedFps.toFixed(1)} fps ({lastStats.encodedFrames} frames)
                    </div>
                    {lastStats.slowWarning && (
                        <div className="text-[#ffb703]">
                            ⚠ {lastStats.slowWarning.message}
                            {lastStats.slowWarning.suggestion ? ` — ${lastStats.slowWarning.suggestion}` : ''}
                        </div>
                    )}
                    <div className="text-[#00ff66]">
                        🎬 Video track: {lastStats.video.frames} frames • {lastStats.video.avgFps.toFixed(1)} fps • max gap {lastStats.video.longestGapSec.toFixed(2)}s • gaps&gt;0.2s: {lastStats.video.gapsOver02s}
                    </div>
                    <div className="text-[#38bdf8]">
                        {lastStats.audio
                            ? `🔊 Audio track: ${lastStats.audio.frames} frames • ${lastStats.audio.avgFps.toFixed(1)} fps • max gap ${lastStats.audio.longestGapSec.toFixed(2)}s • gaps>0.2s: ${lastStats.audio.gapsOver02s}`
                            : '🔊 Audio track: unavailable'}
                    </div>
                    <div className="text-slate-400">
                        ⏱ Long tasks (&gt;50ms): {lastStats.longTasks}{lastStats.longTasks > 0 ? ` (max ${lastStats.maxLongTaskMs.toFixed(0)}ms)` : ''}
                    </div>
                </div>
            )}
            {errorMsg && (
                <div className="flex items-center gap-2 px-2.5 py-1 rounded bg-[#02070A]/95 border border-[#ff1e42]/70 text-[#ff8866] text-[10px] font-bold shadow-lg">
                    <span>{errorMsg}</span>
                    <button
                        type="button"
                        onClick={() => setErrorMsg(null)}
                        aria-label="Dismiss error"
                        className="text-slate-400 hover:text-white cursor-pointer"
                    >
                        ✕
                    </button>
                </div>
            )}
        </div>
    );
}

export function FloatingControls() {
    const phase = useStore((s) => s.phase);
    const fs = useStore((s) => s.fullscreen);
    const chatOpen = useStore((s) => s.chatOpen);
    const aiMute = useStore((s) => s.settings.aiMute);
    const landscape = useStore((s) => s.landscape);
    const [, setNetTick] = useState(0);
    const [devRecording, setDevRecording] = useState(() => getDevRecordingMode().active);
    useEffect(() => multiplayerClient.subscribe(() => setNetTick((t) => t + 1)), []);
    useEffect(() => {
        return subscribeDevRecordingMode(() => {
            setDevRecording(getDevRecordingMode().active);
        });
    }, []);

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
            {/* Temporary developer-only Pixi canvas video capture bridge & unified collapsible Dev corner panel */}
            {import.meta.env.DEV && <DevRecordTestButton landscape={landscape} />}
            {import.meta.env.DEV && <DevPopupTestMenu landscape={landscape} isPlaying={isPlaying} />}

            {/* Landscape Top-Left Game Controls (alongside Turn Timer): Fullscreen, AI Mute, Voice Record, Msg */}
            {!devRecording && isPlaying && landscape && (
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
                        className={aiMute ? '!border-[#FC734D] !bg-[#05121d] text-[#FC734D] ring-2 ring-[#FC734D]/55' : ''}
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
                        className={chatOpen ? '!border-[#38bdf8] !bg-[#0297DE]/35 text-[#f8fafc] ring-2 ring-[#0297DE]/60' : ''}
                    >
                        💬
                    </RoundBtn>
                </div>
            )}

            {/* Portrait Bottom-Left Controls (3 icons flanking click-to-roll dice): Fullscreen, AI Mute, Voice Record */}
            {!devRecording && isPlaying && !landscape && (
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
                        className={aiMute ? '!border-[#FC734D] !bg-[#05121d] text-[#FC734D] ring-2 ring-[#FC734D]/55' : ''}
                    >
                        {aiMute ? '🔇' : '🎙️'}
                    </RoundBtn>

                    <VoiceNoteButton size={iconSize} pillBelow={false} />
                </div>
            )}

            {/* Bottom-Right Controls: Portrait playing has 3 icons ([Msg] [Music] [Settings]), Landscape & Menu have [Music] [Settings] in ONE line */}
            {!devRecording && (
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
                            className={chatOpen ? '!border-[#38bdf8] !bg-[#0297DE]/35 text-[#f8fafc] ring-2 ring-[#0297DE]/60' : ''}
                        >
                            💬
                        </RoundBtn>
                    )}
                    <RoundBtn size={iconSize} label="Music" onClick={() => store.patch({ modal: 'music' })}>🎵</RoundBtn>
                    <RoundBtn size={iconSize} label="Settings" onClick={() => store.patch({ modal: 'settings' })}>⚙️</RoundBtn>
                </div>
            )}

            {/* In-Game Wish Pill (between board bottom nameplates) OR Menu Bottom-Left Fullscreen */}
            {!devRecording && <ScreenButtons gap={6} />}
        </>
    );
}
