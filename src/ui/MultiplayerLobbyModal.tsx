import { useState, useEffect, useRef } from 'react';
import { multiplayerClient } from '../network/multiplayerClient';
import { Modal } from './kit';
import { safeStorage } from '../state/storage';
import { store, useStore } from '../state/store';
import { tr } from '../i18n';
import { UniversalAudioCapture, requestMicrophonePermission, type AudioCaptureResult } from '../game/audioCapture';
import { AI_PERSONALITIES, type AIPersonality } from '../game/banter';

const AVATARS = ['👑', '🦁', '⚡', '💎', '🦅', '⚔️', '🔥', '🐉', '🎯', '🛡️'];

const SEAT_COLORS = [
    {
        name: 'Crimson',
        badge: 'bg-[#ff1e42]/20 text-[#ff8866] border-[#ff1e42]/45',
        card: 'border-[#ff1e42]/45 bg-gradient-to-r from-[#ff1e42]/15 via-[#05121d] to-[#02070A]',
        glow: 'shadow-[0_0_10px_rgba(255,30,66,0.18)]',
        text: 'text-[#ff1e42]',
    },
    {
        name: 'Emerald',
        badge: 'bg-[#00ff66]/15 text-[#00ff66] border-[#00ff66]/45',
        card: 'border-[#00ff66]/40 bg-gradient-to-r from-[#00ff66]/12 via-[#05121d] to-[#02070A]',
        glow: 'shadow-[0_0_10px_rgba(0,255,102,0.15)]',
        text: 'text-[#00ff66]',
    },
    {
        name: 'Gold',
        badge: 'bg-[#ffb703]/20 text-[#ffb703] border-[#ffb703]/45',
        card: 'border-[#ffb703]/40 bg-gradient-to-r from-[#ffb703]/14 via-[#05121d] to-[#02070A]',
        glow: 'shadow-[0_0_10px_rgba(255,183,3,0.15)]',
        text: 'text-[#ffb703]',
    },
    {
        name: 'Sapphire',
        badge: 'bg-[#0297DE]/20 text-[#38bdf8] border-[#0297DE]/50',
        card: 'border-[#0297DE]/50 bg-gradient-to-r from-[#0297DE]/16 via-[#05121d] to-[#02070A]',
        glow: 'shadow-[0_0_10px_rgba(2,151,222,0.2)]',
        text: 'text-[#38bdf8]',
    },
];

interface Props {
    onClose: () => void;
    initialRoomCode?: string;
}

function extractRoomCode(raw: string): string {
    const text = (raw || '').trim();
    if (text.includes('room=') || text.includes('invite=')) {
        try {
            const u = new URL(text);
            const r = u.searchParams.get('room') || u.searchParams.get('invite');
            if (r) return r.trim().toUpperCase().slice(0, 8);
        } catch {
            const m = text.match(/(?:room|invite)=([a-zA-Z0-9]+)/);
            if (m && m[1]) return m[1].trim().toUpperCase().slice(0, 8);
        }
    }
    return text.replace(/[^a-zA-Z0-9]/g, '').trim().toUpperCase().slice(0, 8);
}

function LuckyWishPicker({
    dieA,
    dieB,
    onSave,
    title = "✨ Lucky Wish Numbers",
}: {
    dieA: number;
    dieB: number;
    onSave: (a: number, b: number) => void;
    title?: string;
}) {
    return (
        <div className="bg-[#05121d] px-2 py-1 rounded-xl border border-[#FC734D]/45 flex items-center justify-between gap-1 shadow">
            <div className="flex items-center gap-1 shrink-0">
                <span className="text-[10px] font-black text-[#FC734D]">
                    {title}:
                </span>
                <span className="font-mono font-black text-[11px] text-[#ffb703] bg-[#02070A] px-1.5 py-0.2 rounded border border-[#FC734D]/45 shadow">
                    ({dieA}, {dieB})
                </span>
            </div>

            <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-0.5">
                    <span className="text-[8px] font-bold text-slate-300 mr-0.5">D1:</span>
                    {[1, 2, 3, 4, 5, 6].map((num) => (
                        <button
                            key={num}
                            type="button"
                            onClick={() => onSave(num, dieB)}
                            className={`w-5 h-5 rounded text-[10px] font-black transition-all cursor-pointer ${
                                dieA === num
                                    ? 'bg-[#FC734D] text-[#02070A] shadow ring-1 ring-[#ff8866] font-black'
                                    : 'bg-[#02070A] border border-[#0297DE]/25 text-[#f8fafc] hover:bg-[#081f30]'
                            }`}
                        >
                            {num}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-0.5">
                    <span className="text-[8px] font-bold text-slate-300 mr-0.5">D2:</span>
                    {[1, 2, 3, 4, 5, 6].map((num) => (
                        <button
                            key={num}
                            type="button"
                            onClick={() => onSave(dieA, num)}
                            className={`w-5 h-5 rounded text-[10px] font-black transition-all cursor-pointer ${
                                dieB === num
                                    ? 'bg-[#FC734D] text-[#02070A] shadow ring-1 ring-[#ff8866] font-black'
                                    : 'bg-[#02070A] border border-[#0297DE]/25 text-[#f8fafc] hover:bg-[#081f30]'
                            }`}
                        >
                            {num}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

const LOBBY_EMOJIS = ['👍', '😂', '🎲', '🔥', '👋'];

function LobbyChatVoiceBar() {
    const [text, setText] = useState('');
    const [recording, setRecording] = useState(false);
    const [sending, setSending] = useState(false);
    const [elapsedMs, setElapsedMs] = useState(0);
    const [statusNote, setStatusNote] = useState<string | null>(null);
    const capRef = useRef<UniversalAudioCapture | null>(null);
    const listRef = useRef<HTMLDivElement | null>(null);
    const chatLog = multiplayerClient.chatLog;
    const blockedSeats = useStore((s) => s.blockedSeats);
    const mySeat = multiplayerClient.myPlayerIndex ?? 0;
    const visibleChatLog = chatLog.filter(
        (entry) =>
            entry.kind === 'system' ||
            (!blockedSeats.includes(entry.seatIndex) && !multiplayerClient.isSeatBlocked(entry.seatIndex)),
    );

    useEffect(() => {
        if (listRef.current) {
            listRef.current.scrollTop = listRef.current.scrollHeight;
        }
    }, [visibleChatLog.length]);

    useEffect(() => {
        return () => {
            capRef.current?.cancelPendingOrActive();
            capRef.current = null;
        };
    }, []);

    const handleVoiceResult = async (res: AudioCaptureResult) => {
        setRecording(false);
        setElapsedMs(0);
        if (!res.ok || !res.bytes) {
            if (res.errorCode === 'NO_SOUND') setStatusNote('No microphone sound detected');
            else if (res.error && res.errorCode !== 'CANCELLED') setStatusNote(res.error);
            return;
        }
        setStatusNote(null);
        setSending(true);
        const ack = await multiplayerClient.sendVoiceNote(res.bytes, res.mimeType || 'audio/wav');
        setSending(false);
        if (!ack.success && ack.error) setStatusNote(ack.error);
    };

    const toggleLobbyRec = () => {
        if (recording) {
            const cap = capRef.current;
            capRef.current = null;
            if (cap) void cap.stop(false).then((r) => void handleVoiceResult(r));
            return;
        }
        if (sending) return;
        setStatusNote(null);
        const cap = new UniversalAudioCapture({
            maxBytes: 80_000,
            maxMs: 6500,
            onProgress: (ms) => setElapsedMs(ms),
            onAutoStop: (res) => {
                capRef.current = null;
                void handleVoiceResult(res);
            },
        });
        capRef.current = cap;
        setRecording(true);
        setElapsedMs(0);
        void cap.start().then((r) => {
            if (!r.ok) {
                if (capRef.current === cap) capRef.current = null;
                setRecording(false);
                if (r.error && r.error !== 'Recording cancelled') setStatusNote(r.error);
            }
        });
    };

    const sendLobbyMsg = () => {
        const clean = text.trim();
        if (!clean) return;
        setText('');
        void multiplayerClient.sendLudoChat(clean).then((res) => {
            if (!res.success && res.error) setStatusNote(res.error);
        });
    };

    return (
        <div className="px-2 py-1.5 bg-[#02070A] rounded-lg border border-[#0297DE]/30 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1">
                <span className="text-[9px] font-black uppercase tracking-wider text-[#38bdf8]">
                    Lobby Chat & Voice
                </span>
                <div className="flex items-center gap-1">
                    {LOBBY_EMOJIS.map((em) => (
                        <button
                            key={em}
                            type="button"
                            onClick={() => void multiplayerClient.sendLudoChat('', em)}
                            className="w-5 h-5 rounded bg-[#05121d] hover:bg-[#081f30] border border-[#0297DE]/20 text-[11px] flex items-center justify-center cursor-pointer active:scale-90"
                        >
                            {em}
                        </button>
                    ))}
                </div>
            </div>

            {visibleChatLog.length > 0 && (
                <div ref={listRef} className="max-h-20 overflow-y-auto flex flex-col gap-0.5 pr-1">
                    {visibleChatLog.slice(-15).map((entry) => {
                        const hasClip = (entry.kind === 'voice' || entry.kind === 'whisper_in' || entry.kind === 'whisper_out') && !!entry.payload;
                        const canBlock = entry.kind !== 'system' && entry.seatIndex !== mySeat && entry.seatIndex >= 0 && entry.seatIndex <= 3;
                        return (
                            <div key={entry.id} className="flex items-center justify-between gap-1 text-[10px] text-slate-200 bg-[#05121d] px-1.5 py-0.5 rounded">
                                <span className="truncate">
                                    <span className="font-black text-[#38bdf8] mr-1">{entry.sender}:</span>
                                    {entry.emoji ? `${entry.emoji} ` : ''}
                                    {entry.text}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                    {hasClip && (
                                        <button
                                            type="button"
                                            onClick={() => multiplayerClient.playClipById(entry.id)}
                                            className="px-1.5 py-0.2 rounded bg-[#00ff66]/15 border border-[#00ff66]/50 text-[#00ff66] text-[9px] font-black cursor-pointer"
                                        >
                                            ▶ {entry.duration || 1}s
                                        </button>
                                    )}
                                    {canBlock && (
                                        <button
                                            type="button"
                                            onClick={() => void multiplayerClient.toggleSeatBlock(entry.seatIndex, true)}
                                            title={`Block ${entry.sender}`}
                                            className="px-1 py-0.2 rounded bg-[#02070A] border border-[#ff1e42]/45 text-[#ff8866] text-[8px] font-black cursor-pointer hover:bg-[#ff1e42]/20"
                                        >
                                            🚫
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {statusNote && (
                <div className="text-[9px] font-bold text-[#FC734D]">⚠️ {statusNote}</div>
            )}

            <div className="flex items-center gap-1">
                <input
                    type="text"
                    maxLength={120}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendLobbyMsg()}
                    placeholder="Say hi or chat..."
                    className="flex-1 min-w-0 bg-[#05121d] border border-[#0297DE]/35 rounded-md px-2 py-1 text-[10px] text-[#f8fafc] outline-none focus:border-[#38bdf8]"
                />
                <button
                    type="button"
                    onClick={sendLobbyMsg}
                    className="btn-sec-blue px-2 py-1 rounded-md text-[10px] cursor-pointer shrink-0"
                >
                    Send
                </button>
                <button
                    type="button"
                    disabled={sending}
                    onClick={toggleLobbyRec}
                    title={recording ? 'Tap to send voice note' : 'Record Voice Note (Max 6.5s)'}
                    className={`px-2 py-1 rounded-md text-[10px] font-black cursor-pointer shrink-0 border ${
                        recording
                            ? 'bg-[#ff1e42] border-[#ff8866] text-white animate-pulse'
                            : 'bg-[#05121d] hover:bg-[#081f30] border-[#0297DE]/35 text-[#38bdf8]'
                    }`}
                >
                    {sending ? '⏳' : recording ? `⏹ ${(elapsedMs / 1000).toFixed(1)}s` : '🎤'}
                </button>
            </div>
        </div>
    );
}

export function MultiplayerLobbyModal({ onClose, initialRoomCode }: Props) {
    const [, setTick] = useState(0);

    const isDirectGuestInvite = Boolean(initialRoomCode && initialRoomCode.trim());
    const [tab, setTab] = useState<'create' | 'join'>(() => (isDirectGuestInvite ? 'join' : 'create'));
    const [name, setName] = useState(() => safeStorage.getItem('ludo_player_name') || (isDirectGuestInvite ? 'Guest Warrior' : 'King'));
    const [avatar, setAvatar] = useState(() => safeStorage.getItem('ludo_player_avatar') || (isDirectGuestInvite ? '⚔️' : '👑'));
    const [showAvatarPicker, setShowAvatarPicker] = useState(false);
    const [timerSec, setTimerSec] = useState<number>(() => {
        const val = safeStorage.getItem('ludo_room_timer');
        return val !== null ? Number(val) : 90;
    });
    const [joinCode, setJoinCode] = useState(() => extractRoomCode(initialRoomCode || ''));
    const [copied, setCopied] = useState(false);
    const [codeCopied, setCodeCopied] = useState(false);
    const [pastedNotice, setPastedNotice] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(() => {
        const err = multiplayerClient.initialInviteError;
        multiplayerClient.initialInviteError = null;
        return err || null;
    });
    const [loading, setLoading] = useState(false);

    // Wish numbers state for current player (Host or Guest)
    const [wishDieA, setWishDieA] = useState<number>(6);
    const [wishDieB, setWishDieB] = useState<number>(5);
    const [reportSeat, setReportSeat] = useState<number | null>(null);
    const [reportReason, setReportReason] = useState('Abusive Voice / Audio');
    const [reportDetails, setReportDetails] = useState('');
    const [reportAlsoBlock, setReportAlsoBlock] = useState(true);
    const blockedSeats = useStore((s) => s.blockedSeats);
    const micPermission = useStore((s) => s.micPermission);
    const micChecking = micPermission === 'checking';
    const micGranted = micPermission === 'granted';

    useEffect(() => {
        const unsub = multiplayerClient.subscribe(() => {
            setTick((t) => t + 1);
        });
        return unsub;
    }, []);

    useEffect(() => {
        safeStorage.setItem('ludo_player_name', name);
    }, [name]);

    useEffect(() => {
        safeStorage.setItem('ludo_player_avatar', avatar);
    }, [avatar]);

    useEffect(() => {
        safeStorage.setItem('ludo_room_timer', String(timerSec));
    }, [timerSec]);

    useEffect(() => {
        if (initialRoomCode) {
            const clean = extractRoomCode(initialRoomCode);
            setJoinCode(clean);
            setTab('join');
        }
    }, [initialRoomCode]);

    const roomState = multiplayerClient.roomState;
    const roomCode = multiplayerClient.roomCode;
    const isHost = multiplayerClient.isHost;
    const myPlayerIndex = multiplayerClient.myPlayerIndex;

    // Sync current player's wish from room state if present
    useEffect(() => {
        if (roomState && myPlayerIndex !== null) {
            const myPlayer = roomState.players[myPlayerIndex];
            if (myPlayer?.wish) {
                setWishDieA(myPlayer.wish[0]);
                setWishDieB(myPlayer.wish[1]);
            }
        }
    }, [roomState, myPlayerIndex]);

    const handleCreateRoom = async () => {
        setLoading(true);
        setErrorMsg(null);
        const res = await multiplayerClient.createRoom(name, avatar, timerSec, 4);
        setLoading(false);
        if (!res.ok) {
            setErrorMsg(res.error || 'Failed to create room.');
        } else {
            // Apply default or selected wish
            multiplayerClient.setWish([wishDieA, wishDieB]);
        }
    };

    const handleJoinRoom = async (codeToUse?: string) => {
        const code = (codeToUse || joinCode).trim().toUpperCase();
        if (!code) {
            setErrorMsg('Please enter or paste a valid room code.');
            return;
        }
        setLoading(true);
        setErrorMsg(null);
        const res = await multiplayerClient.joinRoom(code, name, avatar);
        setLoading(false);
        if (!res.ok) {
            setErrorMsg(res.error || 'Could not join room. Check code.');
        } else {
            // Apply default or selected wish
            multiplayerClient.setWish([wishDieA, wishDieB]);
        }
    };

    const handleSaveWish = (a: number, b: number) => {
        if (a === 6 && b === 6) {
            setErrorMsg('6 & 6 is not allowed as a wish pair.');
            return;
        }
        setErrorMsg(null);
        setWishDieA(a);
        setWishDieB(b);
        multiplayerClient.setWish([a, b]);
    };

    const handlePasteFromClipboard = async (autoJoin = false) => {
        setErrorMsg(null);
        try {
            if (navigator.clipboard?.readText) {
                const clipText = await navigator.clipboard.readText();
                const code = extractRoomCode(clipText);
                if (code) {
                    setJoinCode(code);
                    setPastedNotice(true);
                    setTimeout(() => setPastedNotice(false), 2000);
                    if (autoJoin) {
                        void handleJoinRoom(code);
                    }
                } else {
                    setErrorMsg('Clipboard does not contain a valid room code.');
                }
            } else {
                setErrorMsg('Direct clipboard reading unavailable. Please paste manually.');
            }
        } catch {
            setErrorMsg('Clipboard access denied. Please paste manually into the code field.');
        }
    };

    const handleCopyCodeOnly = () => {
        if (!roomCode) return;
        void navigator.clipboard?.writeText(roomCode).then(() => {
            setCodeCopied(true);
            setTimeout(() => setCodeCopied(false), 2000);
        });
    };

    const buildInviteUrl = (code: string) => {
        const url = new URL(window.location.href);
        url.searchParams.delete('invite');
        url.searchParams.set('room', code);
        return url.toString();
    };

    const handleCopyInvite = () => {
        if (!roomCode) return;
        const link = buildInviteUrl(roomCode);
        void navigator.clipboard?.writeText(link).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        });
    };

    const handleShare = () => {
        if (!roomCode) return;
        const link = buildInviteUrl(roomCode);
        if (navigator.share) {
            void navigator.share({
                title: 'Ludo Dethroned Match Invite',
                text: `Join my private Ludo arena match! Code: ${roomCode}`,
                url: link,
            }).catch(() => {});
        } else {
            handleCopyInvite();
        }
    };

    const handleStartGame = async () => {
        setLoading(true);
        setErrorMsg(null);
        const res = await multiplayerClient.startGame();
        setLoading(false);
        if (!res.ok) {
            setErrorMsg(res.error || 'Cannot start match yet.');
        }
    };

    const handleGoBackToMainMenu = () => {
        if (roomCode) {
            multiplayerClient.leaveRoom();
        }
        onClose();
        store.patch({ phase: 'menu', modal: null });
    };

    const lang = useStore((s) => s.settings.lang);

    // Always show all 4 slots for 4-Way Ludo Dethroned Arena (unfilled seats auto-fill with AI Bots on start)
    const effectiveMax = 4;
    const visibleSlots = [0, 1, 2, 3];

    return (
        <Modal
            title={tr(lang, isDirectGuestInvite ? 'arenaInviteTitle' : roomCode ? 'arenaHostTitle' : 'arenaTitle')}
            onClose={handleGoBackToMainMenu}
            slim
        >
            {!roomCode || !roomState ? (
                isDirectGuestInvite ? (
                    /* SPECIAL CLEAN GUEST JOIN SCREEN: No Create tabs, No Paste buttons! Just Name + Avatar + ENTER THE ARENA */
                    <div className="flex flex-col gap-2.5 text-[#f8fafc]">
                        {/* Invitation Header Card */}
                        <div className="frost-card p-2.5 rounded-xl !border-[#FC734D]/60 text-center flex flex-col items-center gap-1 shadow">
                            <span className="text-2xl">⚔️</span>
                            <div className="text-[10px] uppercase font-black text-[#FC734D] tracking-wider">
                                You Were Invited to Arena Battle
                            </div>
                            <div className="text-xl font-mono font-black text-[#38bdf8] tracking-widest bg-[#02070A] px-3 py-1 rounded-lg border border-[#0297DE]/60">
                                {joinCode}
                            </div>
                        </div>

                        {/* Guest Profile Details */}
                        <div className="flex flex-col gap-1.5 bg-[#05121d] p-2.5 rounded-xl border border-[#0297DE]/30">
                            <span className="text-[11px] font-bold text-slate-300">Your Name & Character Icon:</span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowAvatarPicker((p) => !p)}
                                    title="Choose Icon"
                                    className="w-9 h-9 shrink-0 text-xl bg-[#02070A] rounded-lg border border-[#0297DE]/55 flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow cursor-pointer"
                                >
                                    {avatar}
                                </button>
                                <input
                                    type="text"
                                    maxLength={16}
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter your name"
                                    className="flex-1 min-w-0 bg-[#02070A] border border-[#0297DE]/40 rounded-lg px-2.5 py-1.5 text-[#f8fafc] font-bold text-xs outline-none focus:border-[#38bdf8] placeholder:text-slate-500"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowAvatarPicker((p) => !p)}
                                    className="btn-sec-blue text-[10px] px-2 py-1 rounded-md shrink-0 cursor-pointer"
                                >
                                    {showAvatarPicker ? 'Done' : 'Change Icon'}
                                </button>
                            </div>

                            {/* Collapsible Avatar Picker row */}
                            {showAvatarPicker && (
                                <div className="flex flex-wrap gap-1.5 pt-1.5 border-t border-[#0297DE]/25">
                                    {AVATARS.map((av) => (
                                        <button
                                            key={av}
                                            type="button"
                                            onClick={() => {
                                                setAvatar(av);
                                                setShowAvatarPicker(false);
                                            }}
                                            className={`w-7 h-7 text-sm rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                                                avatar === av
                                                    ? 'border-[#38bdf8] bg-[#0297DE]/30 shadow'
                                                    : 'border-[#0297DE]/20 bg-[#02070A] hover:bg-[#081f30]'
                                            }`}
                                        >
                                            {av}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Guest Lucky Wish Selector */}
                        <LuckyWishPicker
                            dieA={wishDieA}
                            dieB={wishDieB}
                            onSave={handleSaveWish}
                            title="✨ Guest Lucky Wish Numbers"
                        />

                        {/* Error Notice */}
                        {errorMsg && (
                            <div className="p-1.5 bg-[#05121d] border border-[#ff1e42]/60 text-[#ff8866] rounded-lg text-xs font-bold flex items-center gap-1.5 shadow">
                                <span>⚠️</span>
                                <span className="truncate">{errorMsg}</span>
                            </div>
                        )}

                        {/* Direct Action Button: ENTER THE ARENA */}
                        <button
                            type="button"
                            onClick={() => handleJoinRoom(joinCode)}
                            disabled={loading}
                            className="btn-cta-orange w-full py-3 rounded-xl text-sm uppercase tracking-wider transition-all disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer"
                        >
                            {loading ? (
                                <>
                                    <span className="w-4 h-4 border-2 border-[#02070A] border-t-transparent rounded-full animate-spin" />
                                    <span>Entering Arena...</span>
                                </>
                            ) : (
                                <>
                                    <span>🚀</span>
                                    <span>ENTER THE ARENA</span>
                                </>
                            )}
                        </button>

                        {/* Option to return to Main Menu */}
                        <button
                            type="button"
                            onClick={handleGoBackToMainMenu}
                            className="btn-sec-blue w-full py-1.5 rounded-xl text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                        >
                            <span>←</span>
                            <span>Return to Main Window</span>
                        </button>
                    </div>
                ) : (
                    /* NORMAL TAB VIEW: CREATE OR JOIN */
                    <div className="flex flex-col gap-2 text-[#f8fafc]">
                        {/* Compact Profile Header Bar */}
                        <div className="flex flex-col gap-1.5 bg-[#05121d] p-2 rounded-xl border border-[#0297DE]/30">
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowAvatarPicker((p) => !p)}
                                    title="Click to change icon"
                                    className="w-8 h-8 shrink-0 text-lg bg-[#02070A] rounded-lg border border-[#FC734D]/60 flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow cursor-pointer"
                                >
                                    {avatar}
                                </button>
                                <input
                                    type="text"
                                    maxLength={16}
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Your name"
                                    className="flex-1 min-w-0 bg-[#02070A] border border-[#0297DE]/40 rounded-lg px-2.5 py-1 text-[#f8fafc] font-bold text-xs outline-none focus:border-[#38bdf8] placeholder:text-slate-500"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowAvatarPicker((p) => !p)}
                                    className="btn-sec-blue text-[10px] px-2 py-1 rounded-md shrink-0 cursor-pointer"
                                >
                                    {showAvatarPicker ? 'Done' : 'Change Icon'}
                                </button>
                            </div>

                            {/* Collapsible Avatar Picker row */}
                            {showAvatarPicker && (
                                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#0297DE]/25">
                                    {AVATARS.map((av) => (
                                        <button
                                            key={av}
                                            type="button"
                                            onClick={() => {
                                                setAvatar(av);
                                                setShowAvatarPicker(false);
                                            }}
                                            className={`w-7 h-7 text-sm rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                                                avatar === av
                                                    ? 'border-[#FC734D] bg-[#FC734D]/25 shadow'
                                                    : 'border-[#0297DE]/20 bg-[#02070A] hover:bg-[#081f30]'
                                            }`}
                                        >
                                            {av}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Slim Segmented Navigation Tabs */}
                        <div className="flex rounded-xl bg-[#02070A] p-0.5 border border-[#0297DE]/35">
                            <button
                                type="button"
                                onClick={() => { setTab('create'); setErrorMsg(null); }}
                                className={`flex-1 py-1.5 px-2 rounded-lg font-black transition-all text-xs tracking-wider uppercase flex items-center justify-center cursor-pointer ${
                                    tab === 'create'
                                        ? 'bg-gradient-to-r from-[#FC734D] to-[#ff8866] text-[#02070A] shadow font-black'
                                        : 'text-slate-300 hover:text-white'
                                }`}
                            >
                                <span>Create Arena</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => { setTab('join'); setErrorMsg(null); }}
                                className={`flex-1 py-1.5 px-2 rounded-lg font-black transition-all text-xs tracking-wider uppercase flex items-center justify-center cursor-pointer ${
                                    tab === 'join'
                                        ? 'bg-gradient-to-r from-[#0297DE] to-[#38bdf8] text-[#02070A] shadow font-black'
                                        : 'text-slate-300 hover:text-white'
                                }`}
                            >
                                <span>Join with Code</span>
                            </button>
                        </div>

                        {/* Error Notice */}
                        {errorMsg && (
                            <div className="p-1.5 bg-[#05121d] border border-[#ff1e42]/60 text-[#ff8866] rounded-lg text-xs font-bold flex items-center gap-1.5 shadow">
                                <span>⚠️</span>
                                <span className="truncate">{errorMsg}</span>
                            </div>
                        )}

                        {/* TAB 1: CREATE ARENA */}
                        {tab === 'create' && (
                            <div className="flex flex-col gap-1.5">
                                {/* Mode & Turn Time in one compact bar */}
                                <div className="bg-[#05121d] px-2 py-1.5 rounded-xl border border-[#0297DE]/30 flex items-center justify-between gap-1 text-[11px]">
                                    <div className="flex items-center gap-1">
                                        <span className="font-bold text-slate-300">Mode:</span>
                                        <span className="text-[10px] font-black text-[#38bdf8] bg-[#02070A] px-1.5 py-0.5 rounded border border-[#0297DE]/50">
                                            4-Way Battle
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <span className="font-bold text-slate-300 text-[10px]">Timer:</span>
                                        <div className="flex gap-0.5">
                                            <button
                                                type="button"
                                                onClick={() => setTimerSec(0)}
                                                className={`px-1.5 py-0.5 text-[10px] font-black rounded border transition-all cursor-pointer ${
                                                    timerSec === 0
                                                        ? 'bg-[#0297DE] border-[#38bdf8] text-[#02070A]'
                                                        : 'border-[#0297DE]/25 bg-[#02070A] text-slate-300'
                                                }`}
                                            >
                                                Off
                                            </button>
                                            {([60, 90, 120] as const).map((sec) => (
                                                <button
                                                    key={sec}
                                                    type="button"
                                                    onClick={() => setTimerSec(sec)}
                                                    className={`px-1.5 py-0.5 text-[10px] font-black rounded border transition-all cursor-pointer ${
                                                        timerSec === sec
                                                            ? 'bg-[#0297DE] border-[#38bdf8] text-[#02070A]'
                                                            : 'border-[#0297DE]/25 bg-[#02070A] text-slate-300'
                                                    }`}
                                                >
                                                    {sec}s
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Host Lucky Wish Selector */}
                                <LuckyWishPicker
                                    dieA={wishDieA}
                                    dieB={wishDieB}
                                    onSave={handleSaveWish}
                                    title="Host Lucky Wish"
                                />

                                {/* Create Button */}
                                <button
                                    type="button"
                                    onClick={handleCreateRoom}
                                    disabled={loading}
                                    className="btn-cta-orange w-full py-2.5 rounded-xl text-xs tracking-wider uppercase transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    {loading ? (
                                        <>
                                            <span className="w-3.5 h-3.5 border-2 border-[#02070A] border-t-transparent rounded-full animate-spin" />
                                            <span>Creating Arena...</span>
                                        </>
                                    ) : (
                                        <span>Create & Invite Friends (4-Way Arena)</span>
                                    )}
                                </button>
                            </div>
                        )}

                        {/* TAB 2: JOIN ARENA */}
                        {tab === 'join' && (
                            <div className="flex flex-col gap-1.5">
                                <div className="bg-[#05121d] p-2 rounded-xl border border-[#0297DE]/30 flex flex-col gap-1">
                                    <div className="flex items-center justify-between text-[11px]">
                                        <label className="text-slate-300 font-extrabold">
                                            Arena Room Code
                                        </label>
                                        {pastedNotice && (
                                            <span className="text-[#00ff66] font-bold bg-[#00ff66]/15 border border-[#00ff66]/40 px-1.5 py-0.5 rounded text-[10px]">
                                                ✓ Pasted!
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex gap-1.5 items-stretch">
                                        <input
                                            type="text"
                                            maxLength={8}
                                            value={joinCode}
                                            onChange={(e) => {
                                                const v = e.target.value;
                                                setJoinCode(v.includes('room=') || v.includes('invite=') ? extractRoomCode(v) : v.toUpperCase());
                                            }}
                                            onPaste={(e) => {
                                                const pasted = e.clipboardData?.getData('text');
                                                if (pasted) {
                                                    e.preventDefault();
                                                    setJoinCode(
                                                        pasted.includes('room=') || pasted.includes('invite=')
                                                            ? extractRoomCode(pasted)
                                                            : pasted.trim().toUpperCase().slice(0, 8),
                                                    );
                                                }
                                            }}
                                            onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
                                            placeholder="ROOM CODE"
                                            className="flex-1 min-w-0 bg-[#02070A] border border-[#0297DE]/55 rounded-lg px-2.5 py-1 text-center font-mono font-black text-sm tracking-widest text-[#38bdf8] uppercase outline-none focus:border-[#38bdf8] placeholder:text-slate-600"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => handlePasteFromClipboard(false)}
                                            className="btn-sec-blue px-2.5 rounded-lg text-xs transition-all flex items-center gap-1 active:scale-95 shrink-0 cursor-pointer"
                                            title="Paste from clipboard"
                                        >
                                            <span>📋</span>
                                            <span className="hidden sm:inline">Paste</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Guest Lucky Wish Selector */}
                                <LuckyWishPicker
                                    dieA={wishDieA}
                                    dieB={wishDieB}
                                    onSave={handleSaveWish}
                                    title="Guest Lucky Wish"
                                />

                                {/* Dual Instant Join Action Bar */}
                                <div className="grid grid-cols-2 gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => handlePasteFromClipboard(true)}
                                        className="btn-sec-blue py-2 rounded-xl text-xs uppercase tracking-wider transition-all active:scale-[0.98] flex items-center justify-center gap-1 cursor-pointer"
                                        title="Paste and join in one tap"
                                    >
                                        <span>⚡</span>
                                        <span>Paste & Join</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleJoinRoom()}
                                        disabled={loading || !joinCode.trim()}
                                        className="btn-cta-orange py-2 rounded-xl text-xs uppercase tracking-wider transition-all disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                        {loading ? (
                                            <>
                                                <span className="w-3.5 h-3.5 border-2 border-[#02070A] border-t-transparent rounded-full animate-spin" />
                                                <span>Joining...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>🚀</span>
                                                <span>Enter Arena</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Prominent Option to Go Back to Main Window */}
                        <div className="pt-1 border-t border-[#0297DE]/25">
                            <button
                                type="button"
                                onClick={handleGoBackToMainMenu}
                                className="btn-sec-blue w-full py-1.5 rounded-xl text-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                            >
                                <span>←</span>
                                <span>Return to Main Window</span>
                            </button>
                        </div>
                    </div>
                )
            ) : (
                /* IN-ROOM TOURNAMENT LOBBY VIEW */
                <div className="flex flex-col gap-1.5 text-[#f8fafc]">
                    {/* Slim Arena Code Banner with CODE: {roomCode}, COPY LINK, Code, and Share */}
                    <div className="frost-card flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg !border-[#FC734D]/55 shadow">
                        <div className="min-w-0">
                            <div className="text-[8px] uppercase tracking-wider text-[#FC734D] font-black">
                                Arena Lobby ({effectiveMax} Players)
                            </div>
                            <div className="text-sm sm:text-base font-black tracking-widest font-mono text-[#ffb703] leading-none">
                                CODE: {roomCode}
                            </div>
                        </div>

                        {/* Instant Copy and Share Buttons */}
                        <div className="flex gap-1 shrink-0">
                            <button
                                type="button"
                                onClick={handleCopyCodeOnly}
                                className="btn-sec-blue px-2 py-1 rounded-md text-[10px] transition-all flex items-center gap-1 active:scale-95 shadow cursor-pointer"
                                title="Copy room code"
                            >
                                <span>{codeCopied ? '✓' : '📋'}</span>
                                <span className="hidden sm:inline">{codeCopied ? 'COPIED' : 'CODE'}</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleCopyInvite}
                                className="btn-sec-blue px-2 py-1 rounded-md text-[10px] transition-all flex items-center gap-1 active:scale-95 shadow cursor-pointer"
                                title="Copy invite link"
                            >
                                <span>{copied ? '✓' : '🔗'}</span>
                                <span>{copied ? 'COPIED' : 'COPY LINK'}</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleShare}
                                className="px-1.5 py-1 bg-[#00ff66]/15 hover:bg-[#00ff66]/25 border border-[#00ff66]/55 rounded-md text-[10px] font-black text-[#00ff66] transition-all flex items-center gap-1 active:scale-95 shadow cursor-pointer"
                                title="Share"
                            >
                                <span>📤</span>
                            </button>
                        </div>
                    </div>

                    {/* Player Seats: 4 seats (2x2 grid) */}
                    <div className="grid grid-cols-2 gap-1">
                        {visibleSlots.map((slotIdx) => {
                            const p = roomState.players[slotIdx];
                            const seat = SEAT_COLORS[slotIdx];
                            const isMe = myPlayerIndex === slotIdx;

                            return (
                                <div
                                    key={slotIdx}
                                    className={`relative p-1.5 rounded-lg border ${seat.card} ${seat.glow} flex flex-col justify-between gap-0.5 backdrop-blur-md transition-all`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-1 min-w-0">
                                            <div className="relative shrink-0">
                                                <div className="text-xs w-6 h-6 rounded-md bg-[#02070A] border border-[#0297DE]/30 flex items-center justify-center">
                                                    {p ? p.avatar : '🤝'}
                                                </div>
                                                <div
                                                    className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full border border-[#02070A] ${
                                                        p?.connected
                                                            ? 'bg-[#00ff66] animate-pulse'
                                                            : p?.disconnectTime
                                                            ? 'bg-[#FC734D]'
                                                            : 'bg-slate-600'
                                                    }`}
                                                />
                                            </div>

                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1">
                                                    <span className={`text-[8px] font-black uppercase ${seat.text}`}>
                                                        {seat.name}
                                                    </span>
                                                    {isMe && (
                                                        <span className="dice-silver-badge text-[7px] px-1 rounded">
                                                            YOU
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="font-black text-[10px] text-[#f8fafc] truncate max-w-[65px] sm:max-w-[90px]">
                                                    {p ? p.name : <span className="text-slate-300 font-normal italic">Open (Bot)</span>}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Status Badge + Per-Seat Mute / Block / Report Controls */}
                                        <div className="shrink-0 flex items-center gap-0.5 text-right">
                                            {p && !isMe && !p.isAI && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => multiplayerClient.toggleSeatMute(slotIdx)}
                                                        title={multiplayerClient.isSeatMuted(slotIdx) ? 'Unmute Player' : 'Mute Player Chat & Voice'}
                                                        className={`w-5 h-5 rounded-md border flex items-center justify-center text-[10px] cursor-pointer transition-all ${
                                                            multiplayerClient.isSeatMuted(slotIdx)
                                                                ? 'bg-[#02070A] border-[#ff1e42]/70 text-[#ff8866]'
                                                                : 'bg-[#02070A] border-[#0297DE]/45 text-slate-200 hover:border-[#38bdf8]'
                                                        }`}
                                                    >
                                                        {multiplayerClient.isSeatMuted(slotIdx) ? '🔇' : '🔊'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => void multiplayerClient.toggleSeatBlock(slotIdx)}
                                                        title={
                                                            blockedSeats.includes(slotIdx) || multiplayerClient.isSeatBlocked(slotIdx)
                                                                ? `Unblock ${p.name}`
                                                                : `Block ${p.name}`
                                                        }
                                                        className={`w-5 h-5 rounded-md border flex items-center justify-center text-[9px] cursor-pointer transition-all ${
                                                            blockedSeats.includes(slotIdx) || multiplayerClient.isSeatBlocked(slotIdx)
                                                                ? 'bg-[#ff1e42]/25 border-[#ff1e42] text-[#ff8866]'
                                                                : 'bg-[#02070A] border-[#ff1e42]/35 text-[#ff8866]/80 hover:border-[#ff1e42]'
                                                        }`}
                                                    >
                                                        🚫
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setReportSeat((cur) => (cur === slotIdx ? null : slotIdx))}
                                                        title={`Report ${p.name}`}
                                                        className={`w-5 h-5 rounded-md border flex items-center justify-center text-[9px] cursor-pointer transition-all ${
                                                            reportSeat === slotIdx
                                                                ? 'bg-[#FC734D]/25 border-[#FC734D] text-[#FC734D]'
                                                                : 'bg-[#02070A] border-[#FC734D]/35 text-[#FC734D]/85 hover:border-[#FC734D]'
                                                        }`}
                                                    >
                                                        🚩
                                                    </button>
                                                </>
                                            )}
                                            {p ? (
                                                p.isHost ? (
                                                    <span className="text-[7px] font-extrabold text-[#FC734D] bg-[#02070A] px-1 py-0.2 rounded border border-[#FC734D]/50">
                                                        Host
                                                    </span>
                                                ) : p.isAI ? (
                                                    <span className="text-[7px] font-extrabold text-slate-300 bg-[#02070A] px-1 py-0.2 rounded border border-[#0297DE]/30">
                                                        AI
                                                    </span>
                                                ) : p.isReady ? (
                                                    <span className="text-[7px] font-black text-[#00ff66] bg-[#00ff66]/15 px-1 py-0.2 rounded border border-[#00ff66]/50">
                                                        READY ✓
                                                    </span>
                                                ) : (
                                                    <span className="text-[7px] font-bold text-[#38bdf8] bg-[#02070A] px-1 py-0.2 rounded border border-[#0297DE]/35">
                                                        Joined
                                                    </span>
                                                )
                                            ) : (
                                                <span className="text-[7px] text-[#ffb703] bg-[#02070A] px-1 py-0.2 rounded font-extrabold border border-[#ffb703]/30">
                                                    Auto-Bot
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Wish Number / Bot Personality display for this player seat */}
                                    <div className="flex items-center justify-between gap-1 pt-0.5 border-t border-[#0297DE]/20 text-[9px]">
                                        {(!p || p.isAI) ? (
                                            <>
                                                <span className="text-[#38bdf8] font-bold shrink-0">🤖 Persona:</span>
                                                {isHost ? (
                                                    <select
                                                        aria-label={`Seat ${slotIdx + 1} AI Personality`}
                                                        value={p?.personality || roomState.botPersonalities?.[slotIdx] || AI_PERSONALITIES[slotIdx % 4]}
                                                        onChange={(e) => multiplayerClient.setSeatPersonality(slotIdx, e.target.value as AIPersonality)}
                                                        className="rounded border border-[#0297DE]/45 bg-[#02070A] text-[#38bdf8] px-1 py-0 text-[9px] font-bold outline-none cursor-pointer"
                                                    >
                                                        {AI_PERSONALITIES.map((per) => (
                                                            <option key={per} value={per}>{per}</option>
                                                        ))}
                                                    </select>
                                                ) : (
                                                    <span className="font-bold text-[#38bdf8] truncate">
                                                        {p?.personality || roomState.botPersonalities?.[slotIdx] || AI_PERSONALITIES[slotIdx % 4]}
                                                    </span>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <span className="text-[#FC734D] font-bold flex items-center gap-0.5">
                                                    <span>✨ Wish:</span>
                                                </span>
                                                <span className="font-mono font-black text-[#ffb703]">
                                                    {p?.wish ? `(${p.wish[0]}, ${p.wish[1]})` : isMe ? `(${wishDieA}, ${wishDieB})` : '(Set)'}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {reportSeat !== null && roomState.players[reportSeat] && (
                        <div className="p-2 rounded-lg bg-[#05121d] border border-[#FC734D]/60 flex flex-col gap-1.5 text-[10px]">
                            <div className="flex items-center justify-between">
                                <span className="font-black text-[#FC734D]">
                                    🚩 Report {roomState.players[reportSeat]!.name}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setReportSeat(null)}
                                    className="text-slate-300 hover:text-white font-black cursor-pointer"
                                >
                                    ✕
                                </button>
                            </div>
                            <div className="flex gap-1">
                                <select
                                    aria-label="Report reason"
                                    value={reportReason}
                                    onChange={(e) => setReportReason(e.target.value)}
                                    className="flex-1 bg-[#02070A] border border-[#0297DE]/40 rounded px-1.5 py-1 text-[10px] text-[#f8fafc] outline-none"
                                >
                                    <option value="Abusive Voice / Audio">Abusive Voice / Audio</option>
                                    <option value="Harassment / Bullying">Harassment / Bullying</option>
                                    <option value="Inappropriate Chat">Inappropriate Chat</option>
                                    <option value="Spam / Disruptive">Spam / Disruptive</option>
                                </select>
                                <input
                                    type="text"
                                    maxLength={120}
                                    value={reportDetails}
                                    onChange={(e) => setReportDetails(e.target.value)}
                                    placeholder="Details (optional)"
                                    className="flex-1 bg-[#02070A] border border-[#0297DE]/40 rounded px-1.5 py-1 text-[10px] text-[#f8fafc] outline-none"
                                />
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <label className="flex items-center gap-1 text-[9px] text-slate-300 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={reportAlsoBlock}
                                        onChange={(e) => setReportAlsoBlock(e.target.checked)}
                                    />
                                    <span>Also block &amp; mute player</span>
                                </label>
                                <button
                                    type="button"
                                    onClick={() => {
                                        void multiplayerClient
                                            .reportPlayer(reportSeat, reportReason, reportDetails, reportAlsoBlock)
                                            .then(() => {
                                                setReportDetails('');
                                                setReportSeat(null);
                                            });
                                    }}
                                    className="px-2.5 py-0.5 rounded bg-[#FC734D] text-[#02070A] font-black text-[10px] cursor-pointer hover:brightness-110"
                                >
                                    Submit Report
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Lucky Wish Selector & Editor for Host and Guest */}
                    <LuckyWishPicker
                        dieA={wishDieA}
                        dieB={wishDieB}
                        onSave={handleSaveWish}
                        title="Your Lucky Wish"
                    />

                    {/* Single Clean Turn Timer & Host Settings Bar (Bots + Secret Whispers) */}
                    <div className="px-2 py-1 bg-[#02070A] rounded-lg border border-[#0297DE]/30 flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                        <div className="flex items-center gap-1 text-slate-300 font-bold">
                            <span>⏱️ Timer:</span>
                            <span className="text-[#38bdf8] font-extrabold">
                                {(roomState.turnTimeSec ?? 90) > 0 ? `${roomState.turnTimeSec ?? 90}s` : 'Off'}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            {isHost ? (
                                <div className="flex gap-1 items-center">
                                    <span className="text-[9px] text-slate-300">🤫 Whispers:</span>
                                    <button
                                        type="button"
                                        onClick={() => void multiplayerClient.toggleSecretWhispers(!roomState.secretWhispers)}
                                        title={
                                            roomState.secretWhispers
                                                ? 'Hidden: Only recipients know about whispers (RAM-only relay, not stored)'
                                                : 'Transparent (Default): Room sees who whispered to whom (RAM-only relay, not stored)'
                                        }
                                        className={`px-1.5 py-0.2 text-[9px] font-black rounded border cursor-pointer ${
                                            roomState.secretWhispers
                                                ? 'bg-[#c026ff]/25 border-[#c026ff] text-[#f8fafc]'
                                                : 'bg-[#05121d] border-[#0297DE]/45 text-[#38bdf8]'
                                        }`}
                                    >
                                        {roomState.secretWhispers ? 'Hidden' : 'Transparent (Default)'}
                                    </button>
                                </div>
                            ) : (
                                <span className="text-[9px] text-[#38bdf8] font-bold">
                                    🤫 {roomState.secretWhispers ? 'Hidden' : 'Transparent (Default)'}
                                </span>
                            )}
                            {isHost ? (
                                <div className="flex gap-1 items-center">
                                    <span className="text-[9px] text-slate-300">🤖 Bots:</span>
                                    <button
                                        type="button"
                                        onClick={() => multiplayerClient.toggleFillBots(!roomState.fillBots)}
                                        className={`px-1.5 py-0.2 text-[9px] font-black rounded border cursor-pointer ${
                                            roomState.fillBots
                                                ? 'bg-[#0297DE]/25 border-[#0297DE] text-[#38bdf8]'
                                                : 'bg-[#05121d] border-[#081f30] text-slate-400'
                                        }`}
                                    >
                                        {roomState.fillBots ? 'On' : 'Off'}
                                    </button>
                                </div>
                            ) : null}
                        </div>
                    </div>

                    {/* Pre-Match Microphone Connection Status */}
                    <div className="px-2 py-1 bg-[#02070A] rounded-lg border border-[#0297DE]/30 flex items-center justify-between gap-2 text-[10px]">
                        <span className={`font-bold truncate ${micGranted ? 'text-[#00ff66]' : micPermission === 'denied' ? 'text-[#ff8866]' : 'text-[#FC734D]'}`}>
                            🎤 {micGranted ? 'Microphone Connected for Voice & Whispers' : micPermission === 'denied' ? 'Microphone Permission Denied' : 'Microphone Not Connected Yet'}
                        </span>
                        <button
                            type="button"
                            disabled={micChecking || micPermission === 'unsupported'}
                            onClick={() => void requestMicrophonePermission()}
                            className={`px-2 py-0.5 rounded font-black text-[9px] cursor-pointer shrink-0 ${
                                micGranted
                                    ? 'bg-[#00ff66]/15 border border-[#00ff66]/55 text-[#00ff66]'
                                    : 'btn-sec-blue'
                            }`}
                        >
                            {micChecking ? 'Checking...' : micGranted ? '✓ Connected' : 'Allow Mic'}
                        </button>
                    </div>

                    {/* Live Lobby Chat & Voice Notes Panel */}
                    <LobbyChatVoiceBar />

                    <div className="px-2 py-1 rounded-lg bg-[#05121d] border border-[#0297DE]/25 flex items-center justify-between gap-2 text-[9px] text-slate-300">
                        <span className="truncate">
                            🔒 Recorded voice notes &amp; whispers relay in RAM only (not stored). Use 🔇 Mute, 🚫 Block, or 🚩 Report anytime.
                        </span>
                        <button
                            type="button"
                            onClick={() => store.openChildModal('privacy')}
                            className="shrink-0 font-black text-[#38bdf8] hover:text-white underline cursor-pointer"
                        >
                            Privacy &amp; Audio Rules
                        </button>
                    </div>

                    {/* Error Banner */}
                    {errorMsg && (
                        <div className="p-1 bg-[#05121d] border border-[#ff1e42]/60 text-[#ff8866] rounded-md text-[10px] font-bold flex items-center gap-1 shadow">
                            <span>⚠️</span>
                            <span className="truncate">{errorMsg}</span>
                        </div>
                    )}

                    {/* Main Arena Action Controls & Option to Go Back */}
                    <div className="flex gap-1 pt-0.5">
                        {!isHost && myPlayerIndex !== null && (
                            <button
                                type="button"
                                onClick={() => multiplayerClient.toggleReady()}
                                className={`flex-1 py-1.5 rounded-lg font-black text-xs uppercase tracking-wider transition-all shadow active:scale-[0.98] cursor-pointer ${
                                    roomState.players[myPlayerIndex]?.isReady
                                        ? 'btn-sec-blue'
                                        : 'btn-cta-orange'
                                }`}
                            >
                                {roomState.players[myPlayerIndex]?.isReady ? 'Cancel Ready' : '✓ Ready'}
                            </button>
                        )}

                        {isHost && (
                            <button
                                type="button"
                                onClick={handleStartGame}
                                disabled={loading}
                                className="btn-cta-orange flex-1 py-1.5 rounded-lg text-xs uppercase tracking-wider transition-all disabled:opacity-50 flex items-center justify-center gap-1 cursor-pointer"
                            >
                                {loading ? (
                                    <>
                                        <span className="w-3 h-3 border-2 border-[#02070A] border-t-transparent rounded-full animate-spin" />
                                        <span>Launching...</span>
                                    </>
                                ) : (
                                    <span>Launch Arena Match</span>
                                )}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={handleGoBackToMainMenu}
                            className="px-2.5 py-1.5 rounded-lg bg-[#ff1e42]/20 border border-[#ff1e42]/55 text-[#ff8866] font-black hover:bg-[#ff1e42]/35 transition-all text-xs tracking-wider uppercase active:scale-95 shadow cursor-pointer shrink-0"
                            title="Leave and return to Main Menu"
                        >
                            ← Leave
                        </button>
                    </div>
                </div>
            )}
        </Modal>
    );
}
