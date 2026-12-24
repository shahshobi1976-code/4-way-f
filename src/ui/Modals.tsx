import { useEffect, useRef, useState } from 'react';
import { store, useStore } from '../state/store';
import { tr, colorName } from '../i18n';
import { REACTIONS, quickPhrases } from '../game/banter';
import { bus } from '../game/bus';
import { Chip, Modal, U } from './kit';
import { MultiplayerLobbyModal } from './MultiplayerLobbyModal';
import { PixiHowToModal } from './PixiHowToModal';
import { PixiInfoModalHost } from './PixiInfoModalHost';
import { DemoMenuModal } from './DemoMenuModal';
import { multiplayerClient } from '../network/multiplayerClient';
import { isRewardedAdsEnabled } from '../sdk/adService';
import {
    UniversalAudioCapture,
    isInsideIframe,
    probeMicrophoneStatus,
    requestMicrophonePermission,
    type AudioCaptureResult,
} from '../game/audioCapture';

import * as sfx from '../game/sfx';

const close = () => store.closeModal();

function Tournament() {
    const lang = useStore((s) => s.settings.lang);
    return (
        <Modal title={`🏆 ${tr(lang, 'tour')} — Coming soon`} onClose={close} slim>
            <div className="flex flex-col items-center justify-center text-center py-2 px-1">
                <span className="text-4xl mb-1">🏆</span>
                <p className="font-black text-[#FC734D] text-lg sm:text-xl mb-1">Coming soon</p>
                <p className="text-slate-300 text-xs max-w-xs mb-1">
                    Casual arena brackets are coming soon.
                </p>
                <p className="text-[10px] text-[#38bdf8] font-semibold max-w-xs mb-3">
                    Casual &amp; Virtual Only — no buying, cash-out, or real-money prizes.
                </p>
                <button
                    type="button"
                    onClick={close}
                    className="btn-cta-orange w-full max-w-xs py-2 rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                    <span>←</span>
                    <span>Return to Main Window</span>
                </button>
            </div>
        </Modal>
    );
}



function Wish({ idx }: { idx: number }) {
    const players = useStore((s) => s.players);
    const phase = useStore((s) => s.phase);
    const lang = useStore((s) => s.settings.lang);
    const cur = players[idx]?.wish;
    const [a, setA] = useState(cur ? cur[0] : 6);
    const [b, setB] = useState(cur ? cur[1] : 5);
    const bad = a === 6 && b === 6;
    const Sel = ({ v, on }: { v: number; on: (n: number) => void }) => (
        <div className="flex" style={{ gap: U(6) }}>
            {[1, 2, 3, 4, 5, 6].map((n) => <Chip key={n} active={v === n} onClick={() => on(n)} style={{ width: U(58), fontSize: U(28) }}>{n}</Chip>)}
        </div>
    );
    const applyWish = (val: [number, number] | null) => {
        if (phase === 'playing' && bus.setWishInGame) {
            bus.setWishInGame(idx, val);
        } else {
            store.patchPlayer(idx, { wish: val });
        }
        close();
    };
    return (
        <Modal title={`✨ ${colorName(lang, idx)} – ${tr(lang, 'wishSet')}`} onClose={close}>
            <p className="text-slate-300 text-xs sm:text-sm">
                Pick two dice numbers (any pair except 6 &amp; 6). Setting or changing your Wish enters a <strong>4-roll countdown</strong>.{' '}
                {isRewardedAdsEnabled()
                    ? 'Watch an Ad to roll your Wish — once rolled, there is '
                    : 'Roll your saved Wish for free — once rolled, there is '}
                <strong>no more Wish</strong> for the rest of the match.
            </p>
            <div className="text-[#38bdf8] font-bold" style={{ margin: `${U(14)} 0 ${U(6)}` }}>Die 1</div><Sel v={a} on={setA} />
            <div className="text-[#38bdf8] font-bold" style={{ margin: `${U(14)} 0 ${U(6)}` }}>Die 2</div><Sel v={b} on={setB} />
            {bad && <div className="font-bold text-[#ff8866]" style={{ marginTop: U(10) }}>6 &amp; 6 is not allowed.</div>}
            <div className="flex" style={{ gap: U(10), marginTop: U(18) }}>
                <button disabled={bad} onClick={() => applyWish([a, b])} className={`flex-1 rounded-xl font-black cursor-pointer ${bad ? 'bg-[#081f30] text-slate-400 cursor-not-allowed' : 'btn-cta-orange'}`} style={{ padding: U(12) }}>
                    Save ({a}, {b}) • 4 Rolls
                </button>
                <button onClick={() => applyWish(null)} className="btn-sec-blue flex-1 rounded-xl cursor-pointer" style={{ padding: U(12) }}>Clear Wish</button>
            </div>
        </Modal>
    );
}

function Profile({ idx }: { idx: number }) {
    const players = useStore((s) => s.players);
    const lang = useStore((s) => s.settings.lang);
    const p = players[idx];
    const [text, setText] = useState('');
    const [recording, setRecording] = useState(false);
    const [sendingVoice, setSendingVoice] = useState(false);
    const [elapsedMs, setElapsedMs] = useState(0);
    const [err, setErr] = useState('');
    const [reportOpen, setReportOpen] = useState(false);
    const [reportReason, setReportReason] = useState('Abusive Voice / Audio');
    const [reportDetails, setReportDetails] = useState('');
    const [reportAlsoBlock, setReportAlsoBlock] = useState(true);
    const [reportSent, setReportSent] = useState(false);
    const [, setNetTick] = useState(0);
    const capRef = useRef<UniversalAudioCapture | null>(null);

    useEffect(() => multiplayerClient.subscribe(() => setNetTick((t) => t + 1)), []);
    useEffect(() => {
        return () => {
            capRef.current?.cancelPendingOrActive();
            capRef.current = null;
        };
    }, []);

    const isMultiplayer = !!multiplayerClient.roomCode;
    const mySeat = multiplayerClient.myPlayerIndex ?? 0;
    const roomPlayer = multiplayerClient.roomState?.players[idx];
    const mutedSeats = useStore((s) => s.mutedSeats);
    const blockedSeats = useStore((s) => s.blockedSeats);
    const isMe = isMultiplayer ? idx === mySeat : idx === 0;
    const isMuted = isMultiplayer ? multiplayerClient.isSeatMuted(idx) : mutedSeats.includes(idx);
    const isBlocked = isMultiplayer ? multiplayerClient.isSeatBlocked(idx) : blockedSeats.includes(idx);
    const canWhisper = isMultiplayer && !isMe && !isBlocked && !!roomPlayer && !roomPlayer.isAI && roomPlayer.connected;
    const nm = (p.name || '').trim() || colorName(lang, idx);

    const recentClips = isMultiplayer
        ? multiplayerClient.chatLog
              .filter(
                  (c) =>
                      c.seatIndex === idx &&
                      (c.kind === 'voice' || c.kind === 'whisper_in') &&
                      !!c.payload,
              )
              .slice(-4)
        : [];

    const sendTextOrPhrase = (t: string, voice = true) => {
        const clean = t.trim();
        if (!clean) return;
        if (isMultiplayer) {
            void multiplayerClient.sendLudoChat(clean);
        } else {
            bus.chat?.(idx, clean, { voice });
        }
    };

    const sendReactionEmoji = (em: string) => {
        if (isMultiplayer) {
            void multiplayerClient.sendReaction(em);
        } else if (bus.react) {
            bus.react(idx, em);
        } else {
            bus.chat?.(idx, em, { voice: false });
        }
    };

    const handleCaptureDone = async (res: AudioCaptureResult) => {
        setRecording(false);
        setElapsedMs(0);
        if (!res.ok || !res.bytes) {
            if (res.errorCode === 'NO_SOUND') setErr('No microphone sound detected');
            else if (res.error && res.errorCode !== 'CANCELLED') setErr(res.error);
            return;
        }
        setErr('');
        if (isMultiplayer) {
            setSendingVoice(true);
            const ack = await multiplayerClient.sendVoiceNote(res.bytes, res.mimeType || 'audio/wav');
            setSendingVoice(false);
            if (!ack.success && ack.error) setErr(ack.error);
        } else {
            sfx.playAudioClip(`local_${Date.now()}`, res.bytes, res.mimeType || 'audio/wav');
            bus.chat?.(idx, '🎤 Voice message', { voice: false });
        }
    };

    const toggleRec = () => {
        if (recording) {
            const cap = capRef.current;
            capRef.current = null;
            if (cap) void cap.stop(false).then((res) => void handleCaptureDone(res));
            return;
        }
        if (sendingVoice) return;
        setErr('');
        const cap = new UniversalAudioCapture({
            maxBytes: 80_000,
            maxMs: 6500,
            onProgress: (ms) => setElapsedMs(ms),
            onAutoStop: (res) => {
                capRef.current = null;
                void handleCaptureDone(res);
            },
        });
        capRef.current = cap;
        setRecording(true);
        setElapsedMs(0);
        void cap.start().then((r) => {
            if (!r.ok) {
                if (capRef.current === cap) capRef.current = null;
                setRecording(false);
                if (r.error && r.error !== 'Recording cancelled') setErr(r.error);
            }
        });
    };

    return (
        <Modal title={`${p.avatar} ${nm}`} onClose={close}>
            <div className="flex items-center justify-between gap-2">
                <div className="font-bold" style={{ color: p.ai ? '#38bdf8' : '#00ff66' }}>
                    {p.ai ? 'AI • Playing' : roomPlayer && !roomPlayer.connected ? 'Offline • Grace' : '● Online • Playing'}
                </div>

                {!isMe && (
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {canWhisper && (
                            <button
                                type="button"
                                onClick={() => {
                                    close();
                                    bus.openWhisperModal?.([idx]);
                                }}
                                className="px-2 py-1 rounded-lg bg-[#c026ff]/25 hover:bg-[#c026ff]/40 border border-[#c026ff]/65 text-[#f8fafc] font-black text-xs cursor-pointer"
                            >
                                🤫 Whisper
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => {
                                if (isMultiplayer) multiplayerClient.toggleSeatMute(idx);
                                else store.toggleSeatMute(idx);
                            }}
                            className={`px-2 py-1 rounded-lg border font-black text-xs cursor-pointer ${
                                isMuted
                                    ? 'bg-[#05121d] border-[#ff1e42] text-[#ff8866]'
                                    : 'bg-[#05121d] border-[#0297DE]/40 text-slate-200'
                            }`}
                        >
                            {isMuted ? '🔇 Muted' : '🔊 Sound On'}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                if (isMultiplayer) void multiplayerClient.toggleSeatBlock(idx);
                                else store.setSeatBlocked(idx, !isBlocked);
                            }}
                            className={`px-2 py-1 rounded-lg border font-black text-xs cursor-pointer ${
                                isBlocked
                                    ? 'bg-[#ff1e42]/25 border-[#ff1e42] text-[#ff8866]'
                                    : 'bg-[#05121d] border-[#ff1e42]/45 text-[#ff8866] hover:bg-[#ff1e42]/15'
                            }`}
                        >
                            {isBlocked ? '🚫 Blocked' : '🚫 Block'}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setReportOpen((v) => !v);
                                setReportSent(false);
                            }}
                            className="px-2 py-1 rounded-lg border border-[#FC734D]/55 bg-[#05121d] text-[#FC734D] hover:bg-[#FC734D]/20 font-black text-xs cursor-pointer"
                        >
                            🚩 Report
                        </button>
                    </div>
                )}
            </div>

            {!isMe && isBlocked && (
                <div className="mt-2 px-2.5 py-1.5 rounded-xl bg-[#ff1e42]/15 border border-[#ff1e42]/55 text-[#ff8866] text-xs font-bold flex items-center justify-between gap-2">
                    <span>🚫 This player is blocked (chat, whispers, reactions, and voice muted).</span>
                    <button
                        type="button"
                        onClick={() => {
                            if (isMultiplayer) void multiplayerClient.toggleSeatBlock(idx, false);
                            else store.setSeatBlocked(idx, false);
                        }}
                        className="shrink-0 underline text-white cursor-pointer"
                    >
                        Unblock
                    </button>
                </div>
            )}

            {!isMe && reportOpen && (
                <div className="mt-2 p-2.5 rounded-xl bg-[#05121d] border border-[#FC734D]/60 flex flex-col gap-2 text-xs">
                    <div className="font-black text-[#FC734D]">🚩 Report {nm}</div>
                    {reportSent ? (
                        <div className="text-[#00ff66] font-bold">
                            ✅ Report submitted. Thank you for helping keep the game family-safe.
                        </div>
                    ) : (
                        <>
                            <select
                                aria-label="Report reason"
                                value={reportReason}
                                onChange={(e) => setReportReason(e.target.value)}
                                className="rounded-lg border border-[#0297DE]/45 bg-[#02070A] text-[#f8fafc] px-2 py-1 text-xs outline-none"
                            >
                                <option value="Abusive Voice / Audio">Abusive Voice / Audio</option>
                                <option value="Harassment / Bullying">Harassment / Bullying</option>
                                <option value="Inappropriate Chat">Inappropriate Chat</option>
                                <option value="Spam / Disruptive">Spam / Disruptive</option>
                            </select>
                            <input
                                type="text"
                                maxLength={160}
                                value={reportDetails}
                                onChange={(e) => setReportDetails(e.target.value)}
                                placeholder="Optional details (what happened)..."
                                className="rounded-lg border border-[#0297DE]/45 bg-[#02070A] text-[#f8fafc] px-2 py-1 text-xs outline-none"
                            />
                            <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={reportAlsoBlock}
                                    onChange={(e) => setReportAlsoBlock(e.target.checked)}
                                />
                                <span>Also block &amp; mute this player</span>
                            </label>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (isMultiplayer) {
                                            void multiplayerClient
                                                .reportPlayer(idx, reportReason, reportDetails, reportAlsoBlock)
                                                .then(() => {
                                                    setReportSent(true);
                                                    setReportDetails('');
                                                });
                                        } else {
                                            if (reportAlsoBlock) store.setSeatBlocked(idx, true);
                                            setReportSent(true);
                                            setReportDetails('');
                                        }
                                    }}
                                    className="btn-cta-orange flex-1 py-1.5 rounded-lg text-xs cursor-pointer"
                                >
                                    Submit Report
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setReportOpen(false)}
                                    className="btn-sec-blue px-3 py-1.5 rounded-lg text-xs cursor-pointer"
                                >
                                    Cancel
                                </button>
                            </div>
                        </>
                    )}
                </div>
            )}

            {recentClips.length > 0 && !isBlocked && (
                <div className="mt-2 p-2 rounded-xl bg-[#05121d] border border-[#0297DE]/30 flex flex-col gap-1">
                    <div className="text-[11px] font-black uppercase text-[#38bdf8]">Recent Voice Clips</div>
                    <div className="flex flex-wrap gap-1.5">
                        {recentClips.map((c) => (
                            <button
                                key={c.id}
                                type="button"
                                onClick={() => multiplayerClient.playClipById(c.id)}
                                className="px-2 py-1 rounded-lg bg-[#00ff66]/15 border border-[#00ff66]/55 text-[#00ff66] text-xs font-bold cursor-pointer"
                            >
                                {c.kind === 'whisper_in' ? '🤫' : '▶'} {c.duration || 1}s
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-4" style={{ gap: U(8), margin: `${U(12)} 0` }}>
                {REACTIONS.map((r) => (
                    <button key={r} onClick={() => sendReactionEmoji(r)} className="rounded-xl bg-[#05121d] hover:bg-[#081f30] border border-[#0297DE]/25 cursor-pointer" style={{ height: U(56), fontSize: U(30) }}>
                        {r}
                    </button>
                ))}
            </div>
            <div className="flex" style={{ gap: U(8) }}>
                <input
                    value={text}
                    maxLength={isMultiplayer ? 120 : 80}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            sendTextOrPhrase(text);
                            setText('');
                        }
                    }}
                    placeholder="Type a message…"
                    className="min-w-0 flex-1 rounded-xl border border-[#0297DE]/45 bg-[#02070A] text-[#f8fafc] outline-none focus:border-[#38bdf8]"
                    style={{ padding: U(10), fontSize: U(20) }}
                />
                <button
                    onClick={() => {
                        sendTextOrPhrase(text);
                        setText('');
                    }}
                    className="btn-sec-blue rounded-xl cursor-pointer"
                    style={{ padding: `0 ${U(18)}`, fontSize: U(24) }}
                >
                    ➔
                </button>
            </div>
            <button
                onClick={toggleRec}
                disabled={sendingVoice}
                className={`w-full rounded-xl font-bold cursor-pointer ${recording ? 'bg-[#ff1e42] text-white animate-pulse' : 'btn-sec-blue'}`}
                style={{ marginTop: U(10), padding: U(10), fontSize: U(20) }}
            >
                {sendingVoice
                    ? '⏳ Sending Voice...'
                    : recording
                    ? `⏹ Tap to send (${(elapsedMs / 1000).toFixed(1)}s / 6.5s)`
                    : '🎤 VOICE MSG (Max 6.5s)'}
            </button>
            {err && <div className="text-[#ff8866] text-xs font-bold" style={{ marginTop: U(6) }}>⚠️ {err}</div>}
            <div className="grid grid-cols-2" style={{ gap: U(6), marginTop: U(10) }}>
                {quickPhrases(lang).map((q) => (
                    <button key={q.text} onClick={() => sendTextOrPhrase(q.text)} className="rounded-lg bg-[#05121d] hover:bg-[#081f30] border border-[#0297DE]/20 text-left cursor-pointer text-slate-200" style={{ padding: U(8), fontSize: U(15) }}>
                        {q.icon} {q.text}
                    </button>
                ))}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-300/85">
                <span>🔒 Recorded voice notes (max 6.5s) relay in server RAM only — never stored.</span>
                <button
                    type="button"
                    onClick={() => store.openChildModal('privacy')}
                    className="shrink-0 font-bold text-[#38bdf8] hover:text-white underline cursor-pointer"
                >
                    Privacy Policy
                </button>
            </div>
            <button onClick={close} className="btn-sec-blue w-full rounded-xl cursor-pointer" style={{ marginTop: U(10), padding: U(10), fontSize: U(22) }}>CLOSE</button>
        </Modal>
    );
}


function MicPermissionModal({ onDismiss }: { onDismiss: () => void }) {
    const lang = useStore((s) => s.settings.lang);
    const micPermission = useStore((s) => s.micPermission);
    const micDeviceLabel = useStore((s) => s.micDeviceLabel);
    const micError = useStore((s) => s.micError);
    const isChecking = micPermission === 'checking';
    const isGranted = micPermission === 'granted';
    const isDenied = micPermission === 'denied';

    const handleAllow = async () => {
        const res = await requestMicrophonePermission();
        if (res.ok) {
            multiplayerClient.showToast(`🎤 Microphone connected (${res.deviceLabel || 'Ready'})`, 'info');
            onDismiss();
        }
    };

    const handleSkip = () => {
        store.patch({ micPromptDismissed: true });
        onDismiss();
    };

    return (
        <Modal title={`🎤 ${tr(lang, 'micModalTitle')}`} onClose={handleSkip} slim>
            <div className="flex flex-col items-center text-center gap-3 py-1">
                <div
                    className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center text-3xl shadow-lg ${
                        isGranted
                            ? 'bg-[#00ff66]/15 border-[#00ff66] text-[#00ff66]'
                            : isDenied
                            ? 'bg-[#ff1e42]/15 border-[#ff1e42] text-[#ff8866]'
                            : 'bg-[#05121d] border-[#0297DE]/70 text-[#38bdf8]'
                    }`}
                >
                    {isGranted ? '✅' : isDenied ? '🔇' : '🎤'}
                </div>

                <div className="space-y-1">
                    <div className="font-black text-sm text-[#f8fafc]">
                        {isGranted
                            ? 'Microphone Connected!'
                            : isDenied
                            ? 'Microphone Access Needed'
                            : 'Allow Microphone Before Playing'}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
                        {isGranted
                            ? `Ready for voice notes and whispers (${micDeviceLabel || 'Connected'}).`
                            : 'Connect your microphone now so you can send voice notes and whispers cleanly during the match without interruptions.'}
                    </p>
                    <p className="text-[10px] text-[#38bdf8]/90 leading-snug max-w-xs">
                        🔒 Recorded voice notes are relayed in server RAM only (never permanently stored). Default whisper mode is Transparent; Mute, Block &amp; Report tools are always available.{' '}
                        <button
                            type="button"
                            onClick={() => {
                                store.patch({ micPromptDismissed: true, modal: 'privacy', returnModal: null });
                            }}
                            className="underline font-black text-white cursor-pointer"
                        >
                            Privacy &amp; Audio Rules
                        </button>
                    </p>
                </div>

                {micError && (
                    <div className="w-full rounded-xl bg-[#05121d] border border-[#ff1e42]/55 px-3 py-2 text-[11px] font-bold text-[#ff8866] text-left">
                        ⚠️ {micError}
                    </div>
                )}

                <div className="w-full flex flex-col gap-2 pt-1">
                    <button
                        type="button"
                        disabled={isChecking}
                        onClick={() => void handleAllow()}
                        className="btn-cta-orange w-full py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all disabled:opacity-60 cursor-pointer flex items-center justify-center gap-1.5"
                    >
                        {isChecking ? (
                            <>
                                <span className="w-3.5 h-3.5 border-2 border-[#02070A] border-t-transparent rounded-full animate-spin" />
                                <span>Connecting Microphone...</span>
                            </>
                        ) : isDenied ? (
                            <span>🔄 Retry Microphone Permission</span>
                        ) : (
                            <span>🎤 Allow & Connect Microphone</span>
                        )}
                    </button>

                    {isDenied && isInsideIframe() && typeof window !== 'undefined' && (
                        <a
                            href={window.location.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2 rounded-xl text-xs font-black text-center bg-[#05121d] hover:bg-[#081f30] border border-[#0297DE]/65 text-[#38bdf8] transition-colors flex items-center justify-center gap-1.5"
                        >
                            <span>↗</span>
                            <span>Open App Directly in New Tab</span>
                        </a>
                    )}

                    <div className="flex gap-2">
                        {isDenied && (
                            <button
                                type="button"
                                onClick={() => void probeMicrophoneStatus()}
                                className="btn-sec-blue flex-1 py-2 rounded-xl text-xs cursor-pointer"
                            >
                                Re-check
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleSkip}
                            className="btn-sec-blue flex-1 py-2 rounded-xl text-xs cursor-pointer"
                        >
                            Continue Without Mic
                        </button>
                    </div>
                </div>
            </div>
        </Modal>
    );
}

export function Modals() {
    const modal = useStore((s) => s.modal);
    const phase = useStore((s) => s.phase);
    const micPermission = useStore((s) => s.micPermission);
    const micPromptDismissed = useStore((s) => s.micPromptDismissed);

    if (modal === 'mic') return <MicPermissionModal onDismiss={close} />;

    // Ask microphone permission automatically before entering a game if not yet granted/dismissed
    if (
        !modal &&
        phase === 'menu' &&
        !micPromptDismissed &&
        micPermission !== 'unknown' &&
        micPermission !== 'granted' &&
        micPermission !== 'unsupported'
    ) {
        return <MicPermissionModal onDismiss={() => store.patch({ micPromptDismissed: true })} />;
    }

    if (!modal) return null;
    if (modal === 'demo') return <DemoMenuModal onClose={close} />;
    if (modal === 'settings') return phase === 'playing' ? null : <PixiInfoModalHost kind="settings" onClose={close} />;
    if (modal === 'settings_tour') return phase === 'playing' ? null : <PixiInfoModalHost kind="settings_tour" sampleMode onClose={close} />;
    if (modal === 'music') return phase === 'playing' ? null : <PixiInfoModalHost kind="music" onClose={close} />;
    if (modal === 'howto') return phase === 'playing' ? null : <PixiHowToModal onClose={close} />;
    if (modal === 'history') return phase === 'playing' ? null : <PixiInfoModalHost kind="history" onClose={close} />;
    if (modal === 'missions') return phase === 'playing' ? null : <PixiInfoModalHost kind="missions" onClose={close} />;
    if (modal === 'privacy') return phase === 'playing' ? null : <PixiInfoModalHost kind="privacy" onClose={close} />;
    const urlRoom = (() => {
        if (typeof window === 'undefined') return null;
        const params = new URLSearchParams(window.location.search);
        const raw = params.get('room') || params.get('invite');
        const clean = raw ? raw.trim().toUpperCase() : '';
        return clean || null;
    })();
    if (modal === 'invite' || modal === 'multiplayer') return <MultiplayerLobbyModal onClose={close} initialRoomCode={urlRoom || undefined} />;
    if (modal === 'tournament') return <Tournament />;
    if (modal.startsWith('wish:')) return <Wish idx={Number(modal.slice(5))} />;
    if (modal.startsWith('profile:')) return <Profile idx={Number(modal.slice(8))} />;
    return null;
}
