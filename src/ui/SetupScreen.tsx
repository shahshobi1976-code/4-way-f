import { store, updatePrefs, useStore, DEFAULT_PLAYERS } from '../state/store';
import { createEmptyGrudges } from '../game/rules';
import { LANGUAGE_OPTIONS, tr, colorName } from '../i18n';
import { U } from './kit';
import { multiplayerClient } from '../network/multiplayerClient';
import { requestMicrophonePermission } from '../game/audioCapture';
import { AI_PERSONALITIES, getPersonalityForSeat, type AIPersonality } from '../game/banter';

const AVATARS = ['🤴', '👸', '👑', '💎', '🔥', '🏆', '🎩', '🎮', '🌟', '🍀', '🎲'];
const BORDER = ['#e53935', '#43a047', '#fdd835', '#00bcd4'];

export function SetupScreen() {
    const settings = useStore((s) => s.settings);
    const lang = settings.lang;
    const players = useStore((s) => s.players);
    const mode = useStore((s) => s.mode);
    const gender = useStore((s) => s.gender);
    const landscape = useStore((s) => s.landscape);
    const micPermission = useStore((s) => s.micPermission);
    const micDeviceLabel = useStore((s) => s.micDeviceLabel);
    const T = (k: string) => tr(lang, k);
    // 2-player mode: only Green and Cyan sit down
    const seats = mode === 2 ? [1, 3] : [0, 1, 2, 3];

    const micGranted = micPermission === 'granted';
    const micChecking = micPermission === 'checking';
    const connectMic = () => {
        void requestMicrophonePermission().then((res) => {
            if (res.ok) multiplayerClient.showToast(`🎤 Microphone connected`, 'info');
            else if (res.error) multiplayerClient.showToast(res.error, 'warn');
        });
    };

    const setGender = (g: 'male' | 'female') => {
        store.patch({ gender: g });
        players.forEach((p, i) => {
            if (!p.ai) store.patchPlayer(i, { avatar: g === 'male' ? '🤴' : '👸', gender: g });
        });
    };

    const pickAvatar = (i: number, a: string) => {
        if (a === '🤴') store.patchPlayer(i, { avatar: a, gender: 'male' });
        else if (a === '👸') store.patchPlayer(i, { avatar: a, gender: 'female' });
        else store.patchPlayer(i, { avatar: a });
    };

    const toggleSeatGender = (i: number) => {
        const cur = players[i]?.gender || (players[i]?.avatar === '👸' ? 'female' : 'male');
        const next: 'male' | 'female' = cur === 'female' ? 'male' : 'female';
        const patch: Partial<(typeof players)[number]> = { gender: next };
        if (players[i]?.avatar === '🤴' || players[i]?.avatar === '👸') {
            patch.avatar = next === 'female' ? '👸' : '🤴';
        }
        store.patchPlayer(i, patch);
    };

    const start = () => {
        multiplayerClient.leaveRoom();
        const active = mode === 2 ? [false, true, false, true] : [true, true, true, true];
        // make sure at least one human takes a seat: otherwise the first seat becomes human
        if (!seats.some((i) => !players[i].ai)) store.patchPlayer(seats[seats.length - 1], { ai: false });
        store.patch({
            phase: 'playing',
            active,
            gameId: store.get().gameId + 1,
            result: null,
            matchOver: false,
            winner: null,
            winAnimationCompleted: false,
            matchStartedAt: Date.now(),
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

    const goBackToMainMenu = () => {
        store.patch({ phase: 'menu' });
    };

    if (landscape) {
        /* LANDSCAPE & WEB LAYOUT: Streamlined 2-column layout that fits 100% in one window without scrolling */
        return (
            <div className="menu circuit absolute inset-0 flex flex-col overflow-hidden text-[#f8fafc] select-none h-full max-h-full">
                {/* Top Navigation Bar with Return to Main Menu & Start Button */}
                <div className="flex items-center justify-between px-3 sm:px-5 py-1.5 bg-[#02070A]/90 border-b border-[#0297DE]/40 backdrop-blur-md shrink-0 z-20">
                    <button
                        type="button"
                        onClick={goBackToMainMenu}
                        className="btn-sec-blue flex items-center gap-1.5 px-3 py-1 rounded-xl font-extrabold text-xs transition-colors cursor-pointer active:scale-95"
                        title="Return to Main Menu"
                    >
                        <span>←</span>
                        <span>Main Menu</span>
                    </button>

                    <div className="flex items-center gap-2">
                        <img
                            src="/assets/aistudio/image_2573a872.png"
                            alt="Logo"
                            className="w-14 h-6 rounded-md object-cover object-center bg-[#02070A]/70 border border-[#0297DE]/55 px-1 shadow"
                        />
                        <h1 className="glow-title font-black text-[#f8fafc] text-xs sm:text-sm tracking-wide">
                            {T('setupTitle')} <span className="text-[#FC734D]">(Pass &amp; Play)</span>
                        </h1>
                    </div>

                    <button
                        type="button"
                        onClick={start}
                        className="btn-cta-orange px-3.5 py-1 rounded-xl font-black text-xs active:scale-95 transition-all cursor-pointer flex items-center gap-1"
                    >
                        <span>🚀</span>
                        <span>{T('start')}</span>
                    </button>
                </div>

                {/* Main Content Area: 12-col grid that fits within viewport height without any scrolling */}
                <div className="flex-1 p-2 overflow-hidden h-full max-h-[calc(100dvh-40px)]">
                    <div className="mx-auto max-w-5xl grid grid-cols-12 gap-2 h-full items-stretch">
                        {/* Controls Column */}
                        <div className="frost-box col-span-4 flex flex-col justify-between p-2 rounded-xl h-full overflow-hidden">
                            <div className="flex flex-col gap-1.5">
                                {/* Mode (4P vs 2P) */}
                                <div className="flex items-center justify-between gap-1 bg-[#05121d] p-1.5 rounded-lg border border-[#0297DE]/25">
                                    <span className="text-[11px] font-bold text-[#94a3b8]">👥 Mode:</span>
                                    <div className="flex gap-1">
                                        {([4, 2] as const).map((m) => (
                                            <button
                                                key={m}
                                                type="button"
                                                onClick={() => store.patch({ mode: m })}
                                                className={`px-2.5 py-0.5 rounded text-[11px] font-black transition-all cursor-pointer ${
                                                    mode === m
                                                        ? 'bg-[#0297DE] text-[#02070A] shadow ring-1 ring-[#38bdf8]'
                                                        : 'bg-[#081f30] text-[#f8fafc] hover:bg-[#0297DE]/25'
                                                }`}
                                            >
                                                {m === 4 ? T('four') : T('two')}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Gender / Style */}
                                <div className="flex items-center justify-between gap-1 bg-[#05121d] p-1.5 rounded-lg border border-[#0297DE]/25">
                                    <span className="text-[11px] font-bold text-[#94a3b8]">👑 Style:</span>
                                    <div className="flex gap-1">
                                        {(['male', 'female'] as const).map((g) => (
                                            <button
                                                key={g}
                                                type="button"
                                                onClick={() => setGender(g)}
                                                className={`px-2 py-0.5 rounded text-[11px] font-black transition-all cursor-pointer ${
                                                    gender === g
                                                        ? 'bg-[#0297DE] text-[#02070A] shadow ring-1 ring-[#38bdf8]'
                                                        : 'bg-[#081f30] text-[#f8fafc] hover:bg-[#0297DE]/25'
                                                }`}
                                            >
                                                {g === 'male' ? `🤴 ${T('male')}` : `👸 ${T('female')}`}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Turn Timer Selector */}
                                <div className="flex items-center justify-between gap-1 bg-[#05121d] p-1.5 rounded-lg border border-[#0297DE]/25">
                                    <span className="text-[11px] font-bold text-[#94a3b8]">⏱️ Timer:</span>
                                    <div className="flex gap-1">
                                        <button
                                            type="button"
                                            onClick={() => store.patchSettings({ timerEnabled: false })}
                                            className={`px-1.5 py-0.5 text-[10px] font-bold rounded transition-all cursor-pointer ${
                                                !settings.timerEnabled
                                                    ? 'bg-[#0297DE] text-[#02070A] font-black shadow'
                                                    : 'bg-[#081f30] text-[#94a3b8] hover:text-[#f8fafc]'
                                            }`}
                                        >
                                            ♾️ Off
                                        </button>
                                        {([60, 90, 120] as const).map((sec) => (
                                            <button
                                                key={sec}
                                                type="button"
                                                onClick={() => store.patchSettings({ timerEnabled: true, timerSec: sec })}
                                                className={`px-1.5 py-0.5 text-[10px] font-bold rounded transition-all cursor-pointer ${
                                                    settings.timerEnabled && settings.timerSec === sec
                                                        ? 'bg-[#0297DE] text-[#02070A] font-black shadow'
                                                        : 'bg-[#081f30] text-[#94a3b8] hover:text-[#f8fafc]'
                                                }`}
                                            >
                                                ⏳ {sec}s
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Language Selector */}
                                <div className="flex items-center justify-between gap-1 bg-[#05121d] p-1.5 rounded-lg border border-[#0297DE]/25">
                                    <span className="text-[11px] font-bold text-[#94a3b8]">🌐 {T('language')}:</span>
                                    <select
                                        aria-label={T('language')}
                                        value={lang}
                                        onChange={(e) => updatePrefs({ language: e.target.value })}
                                        className="rounded border border-[#0297DE]/55 bg-[#02070A] text-[#f8fafc] px-1.5 py-0.5 text-[11px] font-bold outline-none cursor-pointer"
                                    >
                                        {LANGUAGE_OPTIONS.map((l) => (
                                            <option key={l.code} value={l.code} className="bg-[#05121d] text-[#f8fafc]">
                                                {l.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Microphone Permission & Connection */}
                                <div className="flex items-center justify-between gap-1 bg-[#05121d] p-1.5 rounded-lg border border-[#0297DE]/25">
                                    <span className="text-[11px] font-bold text-[#94a3b8] truncate">
                                        🎤 {micGranted ? (micDeviceLabel || 'Mic Ready') : 'Microphone:'}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={micChecking || micPermission === 'unsupported'}
                                        onClick={connectMic}
                                        className={`px-2 py-0.5 rounded text-[10px] font-black transition-all cursor-pointer shrink-0 ${
                                            micGranted
                                                ? 'bg-[#00ff66]/15 border border-[#00ff66]/60 text-[#00ff66]'
                                                : micPermission === 'denied'
                                                ? 'bg-[#ff1e42]/20 border border-[#ff1e42]/60 text-[#ff8866]'
                                                : 'bg-[#0297DE] text-[#02070A] hover:bg-[#38bdf8]'
                                        }`}
                                    >
                                        {micChecking ? 'Checking...' : micGranted ? '✓ Connected' : micPermission === 'denied' ? 'Retry Mic' : 'Connect Mic'}
                                    </button>
                                </div>
                            </div>

                            {/* Start & Back Controls in left panel */}
                            <div className="flex flex-col gap-1 pt-1.5 border-t border-[#0297DE]/25">
                                <button
                                    type="button"
                                    onClick={start}
                                    className="btn-cta-orange w-full py-1.5 rounded-xl font-black text-xs tracking-wide uppercase active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                                >
                                    <span>🚀</span>
                                    <span>{T('start')}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={goBackToMainMenu}
                                    className="btn-sec-blue w-full py-1 rounded-xl font-bold text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer"
                                >
                                    <span>←</span>
                                    <span>Back to Main Menu</span>
                                </button>
                            </div>
                        </div>

                        {/* Player Setup Cards Column (2x2 Grid) */}
                        <div className="col-span-8 grid grid-cols-2 gap-1.5 h-full overflow-hidden">
                            {seats.map((i) => {
                                const p = players[i];
                                const def = DEFAULT_PLAYERS[i];
                                return (
                                    <div
                                        key={i}
                                        className="rounded-xl bg-[#02070A]/85 p-2 border-2 flex flex-col justify-between shadow-lg backdrop-blur-md overflow-hidden"
                                        style={{ borderColor: `${BORDER[i]}cc` }}
                                    >
                                        <div className="flex items-center gap-1.5">
                                            <div
                                                className="flex shrink-0 items-center justify-center rounded-lg font-bold text-xs w-6 h-6 shadow text-[#02070A]"
                                                style={{ background: BORDER[i] }}
                                            >
                                                {p.avatar}
                                            </div>
                                            <input
                                                value={p.name}
                                                maxLength={14}
                                                placeholder={colorName(lang, i)}
                                                onChange={(e) => store.patchPlayer(i, { name: e.target.value })}
                                                className="min-w-0 flex-1 rounded border border-[#0297DE]/35 bg-[#05121d] px-1.5 py-0.5 font-bold text-[#f8fafc] text-[11px] outline-none placeholder-[#94a3b8]/60 focus:border-[#38bdf8]"
                                            />
                                            <label className="flex items-center gap-1 font-bold text-[#f8fafc] text-[11px] shrink-0 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={p.ai}
                                                    onChange={(e) =>
                                                        store.patchPlayer(i, {
                                                            ai: e.target.checked,
                                                            wish: e.target.checked ? null : p.wish,
                                                        })
                                                    }
                                                    className="w-3.5 h-3.5 rounded accent-[#0297DE]"
                                                />
                                                <span>{T('ai')}</span>
                                            </label>
                                        </div>

                                        {/* Avatar Quick Switch Row */}
                                        <div className="flex gap-1 justify-between my-0.5">
                                            {AVATARS.slice(0, 6).map((a) => (
                                                <button
                                                    key={a}
                                                    type="button"
                                                    onClick={() => pickAvatar(i, a)}
                                                    className={`w-5 h-5 rounded text-[11px] flex items-center justify-center transition-all cursor-pointer ${
                                                        p.avatar === a ? 'bg-[#0297DE] text-[#02070A] ring-1 ring-[#38bdf8] font-bold' : 'bg-[#05121d] hover:bg-[#081f30]'
                                                    }`}
                                                >
                                                    {a}
                                                </button>
                                            ))}
                                        </div>

                                        {!p.ai ? (
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => store.patch({ modal: `wish:${i}` })}
                                                    className="btn-cta-orange flex-1 py-1 px-2 rounded-lg font-black text-[10px] active:scale-95 transition-all text-center cursor-pointer truncate"
                                                >
                                                    ✨ {T('setWish')} {p.wish ? `(${p.wish[0]}, ${p.wish[1]})` : '(6, 5)'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => toggleSeatGender(i)}
                                                    title={`Voice Gender: ${(p.gender || (p.avatar === '👸' ? 'female' : 'male')) === 'female' ? 'Female 👸' : 'Male 🤴'} (Click to switch)`}
                                                    className={`px-1.5 py-1 rounded-lg border text-[10px] font-black cursor-pointer shrink-0 transition-all ${
                                                        (p.gender || (p.avatar === '👸' ? 'female' : 'male')) === 'female'
                                                            ? 'border-[#ff2a85]/70 bg-[#ff2a85]/20 text-[#f8fafc]'
                                                            : 'border-[#0297DE]/60 bg-[#081f30] text-[#38bdf8]'
                                                    }`}
                                                >
                                                    {(p.gender || (p.avatar === '👸' ? 'female' : 'male')) === 'female' ? '👸' : '🤴'}
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center justify-between gap-1 text-[10px] text-[#94a3b8] py-0.5">
                                                <span className="truncate italic">🤖 {def.name}</span>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleSeatGender(i)}
                                                        title={`AI Voice Gender: ${(p.gender || def.gender || 'male') === 'female' ? 'Female 👸' : 'Male 🤴'} (Click to switch)`}
                                                        className={`px-1.5 py-0.5 rounded border text-[10px] font-black cursor-pointer transition-all ${
                                                            (p.gender || def.gender || 'male') === 'female'
                                                                ? 'border-[#ff2a85]/70 bg-[#ff2a85]/20 text-[#f8fafc]'
                                                                : 'border-[#0297DE]/60 bg-[#081f30] text-[#38bdf8]'
                                                        }`}
                                                    >
                                                        {(p.gender || def.gender || 'male') === 'female' ? '👸' : '🤴'}
                                                    </button>
                                                    <select
                                                        aria-label={`AI Personality ${def.name}`}
                                                        value={p.personality || getPersonalityForSeat(i)}
                                                        onChange={(e) => store.patchPlayer(i, { personality: e.target.value as AIPersonality })}
                                                        className="rounded border border-[#0297DE]/45 bg-[#05121d] text-[#38bdf8] px-1 py-0.5 text-[10px] font-bold outline-none cursor-pointer"
                                                    >
                                                        {AI_PERSONALITIES.map((per) => (
                                                            <option key={per} value={per}>{per}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    /* VERTICAL (PORTRAIT) CLASSIC STYLE: Fits all in one screen without scrolling, Back button at bottom */
    return (
        <div className="menu circuit absolute inset-0 flex flex-col justify-between p-2 sm:p-2.5 overflow-hidden text-[#f8fafc] select-none h-full max-h-full">
            {/* Top Bar Header */}
            <div className="frost-box flex items-center justify-between w-full shrink-0 px-2 py-2 rounded-xl">
                <div className="flex items-center gap-2.5">
                    <img
                        src="/assets/aistudio/image_2573a872.png"
                        alt="Logo"
                        className="w-20 h-8 rounded-lg object-cover object-center bg-[#02070A]/70 border border-[#0297DE]/60 px-1 shadow"
                    />
                    <div className="flex flex-col justify-center">
                        <h1 className="glow-title font-black text-[#f8fafc] text-base sm:text-xl tracking-tight leading-tight">
                            {T('setupTitle')}
                        </h1>
                        <span className="text-[10px] sm:text-xs font-black text-[#FC734D] tracking-widest uppercase">
                            Pass &amp; Play Mode
                        </span>
                    </div>
                </div>
                {/* Mode Selector */}
                <div className="flex gap-1 bg-[#05121d] p-1 rounded-xl border border-[#0297DE]/40 shadow-inner">
                    {([4, 2] as const).map((m) => (
                        <button
                            key={m}
                            type="button"
                            onClick={() => store.patch({ mode: m })}
                            className={`px-2.5 py-1 rounded-lg text-xs font-black cursor-pointer transition-all ${
                                mode === m
                                    ? 'bg-[#0297DE] text-[#02070A] shadow-md'
                                    : 'text-[#94a3b8] hover:text-[#f8fafc]'
                            }`}
                        >
                            {m === 4 ? T('four') : T('two')}
                        </button>
                    ))}
                </div>
            </div>

            {/* Quick Settings Bar (Style, Turn Timer, Language) */}
            <div className="grid grid-cols-3 gap-1.5 my-1 shrink-0 text-center">
                {/* Gender / Style */}
                <div className="flex items-center justify-center gap-1 bg-[#05121d]/90 p-1 rounded-lg border border-[#0297DE]/30">
                    {(['male', 'female'] as const).map((g) => (
                        <button
                            key={g}
                            type="button"
                            onClick={() => setGender(g)}
                            className={`flex-1 py-0.5 px-1 rounded text-[10px] sm:text-xs font-black transition-all cursor-pointer ${
                                gender === g ? 'bg-[#0297DE] text-[#02070A] shadow' : 'text-[#94a3b8] hover:bg-[#081f30]'
                            }`}
                        >
                            {g === 'male' ? `🤴 ${T('male')}` : `👸 ${T('female')}`}
                        </button>
                    ))}
                </div>

                {/* Turn Timer */}
                <div className="flex items-center justify-center gap-1 bg-[#05121d]/90 p-1 rounded-lg border border-[#0297DE]/30">
                    <span className="text-[10px] text-[#38bdf8] font-bold shrink-0">⏱️</span>
                    <select
                        value={settings.timerEnabled ? settings.timerSec : 0}
                        onChange={(e) => {
                            const v = Number(e.target.value);
                            if (v === 0) store.patchSettings({ timerEnabled: false });
                            else store.patchSettings({ timerEnabled: true, timerSec: v as 60 | 90 | 120 });
                        }}
                        className="w-full bg-[#02070A] border border-[#0297DE]/40 text-[#f8fafc] rounded px-1 py-0.5 text-[10px] sm:text-xs font-bold outline-none cursor-pointer"
                    >
                        <option value={0}>♾️ Timer: Off</option>
                        <option value={60}>⏳ 60s Limit</option>
                        <option value={90}>⏳ 90s Limit</option>
                        <option value={120}>⏳ 120s Limit</option>
                    </select>
                </div>

                {/* Language */}
                <div className="flex items-center justify-center gap-1 bg-[#05121d]/90 p-1 rounded-lg border border-[#0297DE]/30">
                    <span className="text-[10px] text-[#38bdf8] font-bold shrink-0">🌐</span>
                    <select
                        aria-label={T('language')}
                        value={lang}
                        onChange={(e) => updatePrefs({ language: e.target.value })}
                        className="w-full bg-[#02070A] border border-[#0297DE]/40 text-[#f8fafc] rounded px-1 py-0.5 text-[10px] sm:text-xs font-bold outline-none cursor-pointer"
                    >
                        {LANGUAGE_OPTIONS.map((l) => (
                            <option key={l.code} value={l.code} className="bg-[#05121d] text-[#f8fafc]">
                                {l.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Players Setup: 2x2 Grid */}
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2 my-auto shrink-0 w-full max-w-[500px] mx-auto">
                {seats.map((i) => {
                    const p = players[i];
                    const def = DEFAULT_PLAYERS[i];
                    return (
                        <div
                            key={i}
                            className="rounded-xl bg-[#02070A]/85 p-1 sm:p-1.5 border-2 flex flex-col justify-between shadow-md backdrop-blur-sm overflow-hidden h-[86px] sm:h-[94px]"
                            style={{ borderColor: BORDER[i] }}
                        >
                            {/* Player Row: Avatar, Name & AI checkbox */}
                            <div className="flex items-center gap-1">
                                <div
                                    className="flex shrink-0 items-center justify-center rounded-full font-bold text-[11px] sm:text-xs w-5.5 h-5.5 sm:w-6 sm:h-6 shadow text-[#02070A]"
                                    style={{ background: BORDER[i] }}
                                >
                                    {p.avatar}
                                </div>
                                <input
                                    value={p.name}
                                    maxLength={14}
                                    placeholder={colorName(lang, i)}
                                    onChange={(e) => store.patchPlayer(i, { name: e.target.value })}
                                    className="min-w-0 flex-1 rounded border border-[#0297DE]/35 bg-[#05121d] px-1 py-0.5 font-bold text-[#f8fafc] text-[10px] sm:text-[11px] leading-tight outline-none placeholder-[#94a3b8]/60 focus:border-[#38bdf8]"
                                />
                                <label className="flex items-center gap-0.5 font-bold text-[#f8fafc] text-[9px] sm:text-[10px] shrink-0 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={p.ai}
                                        onChange={(e) =>
                                            store.patchPlayer(i, {
                                                ai: e.target.checked,
                                                wish: e.target.checked ? null : p.wish,
                                            })
                                        }
                                        className="w-3 h-3 rounded accent-[#0297DE]"
                                    />
                                    <span>{T('ai')}</span>
                                </label>
                            </div>

                            {/* Quick Avatar Row */}
                            <div className="flex gap-0.5 justify-between my-0.5">
                                {AVATARS.slice(0, 6).map((a) => (
                                    <button
                                        key={a}
                                        type="button"
                                        onClick={() => pickAvatar(i, a)}
                                        className={`w-5 h-5 rounded text-[10px] flex items-center justify-center transition-all cursor-pointer ${
                                            p.avatar === a ? 'bg-[#0297DE] text-[#02070A] ring-1 ring-[#38bdf8] font-bold' : 'bg-[#05121d] hover:bg-[#081f30]'
                                        }`}
                                    >
                                        {a}
                                    </button>
                                ))}
                            </div>

                            {/* Wish Button or AI status */}
                            {!p.ai ? (
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => store.patch({ modal: `wish:${i}` })}
                                        className="btn-cta-orange flex-1 py-0.5 px-1 rounded-md font-black text-[9px] sm:text-[10px] active:scale-95 transition-all text-center cursor-pointer truncate leading-tight"
                                    >
                                        ✨ {T('setWish')} {p.wish ? `(${p.wish[0]}, ${p.wish[1]})` : '(6, 5)'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => toggleSeatGender(i)}
                                        title={`Voice Gender: ${(p.gender || (p.avatar === '👸' ? 'female' : 'male')) === 'female' ? 'Female 👸' : 'Male 🤴'} (Click to switch)`}
                                        className={`px-1 py-0 rounded border text-[9px] font-black cursor-pointer shrink-0 leading-tight ${
                                            (p.gender || (p.avatar === '👸' ? 'female' : 'male')) === 'female'
                                                ? 'border-[#ff2a85]/70 bg-[#ff2a85]/20 text-[#f8fafc]'
                                                : 'border-[#0297DE]/60 bg-[#081f30] text-[#38bdf8]'
                                        }`}
                                    >
                                        {(p.gender || (p.avatar === '👸' ? 'female' : 'male')) === 'female' ? '👸' : '🤴'}
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] text-[#94a3b8] leading-tight">
                                    <span className="truncate italic">🤖 {def.name}</span>
                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => toggleSeatGender(i)}
                                            title={`AI Voice Gender: ${(p.gender || def.gender || 'male') === 'female' ? 'Female 👸' : 'Male 🤴'} (Click to switch)`}
                                            className={`px-1 py-0 rounded border text-[9px] font-black cursor-pointer leading-tight ${
                                                (p.gender || def.gender || 'male') === 'female'
                                                    ? 'border-[#ff2a85]/70 bg-[#ff2a85]/20 text-[#f8fafc]'
                                                    : 'border-[#0297DE]/60 bg-[#081f30] text-[#38bdf8]'
                                            }`}
                                        >
                                            {(p.gender || def.gender || 'male') === 'female' ? '👸' : '🤴'}
                                        </button>
                                        <select
                                            aria-label={`AI Personality ${def.name}`}
                                            value={p.personality || getPersonalityForSeat(i)}
                                            onChange={(e) => store.patchPlayer(i, { personality: e.target.value as AIPersonality })}
                                            className="rounded border border-[#0297DE]/45 bg-[#05121d] text-[#38bdf8] px-1 py-0 text-[9px] font-bold outline-none cursor-pointer shrink-0"
                                        >
                                            {AI_PERSONALITIES.map((per) => (
                                                <option key={per} value={per}>{per}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Bottom Actions: Mic Connection + Start & Back to Main Menu */}
            <div className="flex flex-col gap-1.5 pt-1.5 border-t border-[#0297DE]/25 shrink-0 w-full max-w-[500px] mx-auto">
                <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-[#05121d] border border-[#0297DE]/30">
                    <span className="text-[11px] font-bold text-[#f8fafc] truncate">
                        🎤 {micGranted ? `Mic Connected (${micDeviceLabel || 'Ready'})` : micPermission === 'denied' ? 'Microphone Blocked' : 'Connect Microphone for Voice'}
                    </span>
                    <button
                        type="button"
                        disabled={micChecking || micPermission === 'unsupported'}
                        onClick={connectMic}
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-black cursor-pointer shrink-0 ${
                            micGranted
                                ? 'bg-[#00ff66]/15 border border-[#00ff66]/60 text-[#00ff66]'
                                : micPermission === 'denied'
                                ? 'bg-[#ff1e42]/20 border border-[#ff1e42]/60 text-[#ff8866]'
                                : 'bg-[#0297DE] text-[#02070A] hover:bg-[#38bdf8]'
                        }`}
                    >
                        {micChecking ? 'Checking...' : micGranted ? '✓ Ready' : micPermission === 'denied' ? 'Retry' : 'Allow Mic'}
                    </button>
                </div>
                <button
                    type="button"
                    onClick={start}
                    className="btn-cta-orange w-full py-2.5 rounded-xl font-black text-xs sm:text-sm tracking-wide uppercase active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                    <span>🚀</span>
                    <span>{T('start')}</span>
                </button>
                <button
                    type="button"
                    onClick={goBackToMainMenu}
                    className="btn-sec-blue w-full py-1.5 rounded-xl font-extrabold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                    title="Return to Main Menu"
                >
                    <span>←</span>
                    <span>Back to Main Menu</span>
                </button>
            </div>
        </div>
    );
}
