import { useEffect, useRef, useState } from 'react';
import { store, useStore } from '../state/store';
import { LANGS, tr, colorName } from '../i18n';
import { BGM_TRACKS, DEFAULT_BGM_TRACK, ensureThemeMusicForTokenStyle, setBgmTrack, setMusicOn, setSong, clearSong, stopMusic } from '../game/music';
import { BG_NAMES } from '../game/draw';
import { BOARD_THEME_LIST, DICE_STYLE_LIST, resolveBoardTheme } from '../game/themes';
import { TOKEN_STYLE_LIST, normalizeTokenStyleId, resolveSeatTokenKind, type HumanGenderMode, type TokenStyleId } from '../game/tokens';
import { drawFullScreenTokenCelebration } from '../game/tokenCanvasPreview';
import { onPortraitAssetsReady, preloadCharacterPortraits } from '../game/tokenPortraitAssets';
import { REACTIONS, quickPhrases } from '../game/banter';
import { bus } from '../game/bus';
import { Chip, Modal, Toggle, U } from './kit';
import { MultiplayerLobbyModal } from './MultiplayerLobbyModal';
import { TutorialModal } from './TutorialModal';
import { formatMatchDuration } from './PostGameSummary';
import {
    clearMatchHistory,
    computeMatchHistorySummary,
    useMatchHistory,
    type MatchHistoryRecord,
} from '../state/matchHistory';
import { COLORS } from '../game/rules';
import { multiplayerClient } from '../network/multiplayerClient';
import { preloadRewardedAd, showRewardedAd } from '../sdk/adService';
import {
    BONUS_PROGRESS_GOAL,
    areAllDailyMissionsComplete,
    claimDailyMissionChest,
    ensureDailyMissionsCurrent,
    getEffectiveStreakCount,
    getMsUntilLocalMidnight,
    getUnlockGemCost,
    unlockSpecificItem,
    unlockWithStreakCurrency,
    useProgression,
    type DailyChestClaimResult,
    type UnlockCategory,
} from '../sdk/progression';
import {
    UniversalAudioCapture,
    probeMicrophoneStatus,
    requestMicrophonePermission,
    type AudioCaptureResult,
} from '../game/audioCapture';

import * as sfx from '../game/sfx';

const close = () => store.patch({ modal: null });

function TokenMiniPortrait({ tokenStyle, gender }: { tokenStyle: TokenStyleId; gender: HumanGenderMode }) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        preloadCharacterPortraits();
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const charId = resolveSeatTokenKind(tokenStyle, 0);
        const resolvedGender: 'girl' | 'boy' = gender === 'girl' ? 'girl' : 'boy';
        let rafId = 0;
        const started = performance.now();

        const render = (now: number) => {
            const w = 48;
            const h = 48;
            if (canvas.width !== 96 || canvas.height !== 96) {
                canvas.width = 96;
                canvas.height = 96;
            }
            ctx.setTransform(2, 0, 0, 2, 0, 0);
            ctx.clearRect(0, 0, w, h);
            drawFullScreenTokenCelebration(ctx, w, h, {
                charId,
                seatColor: COLORS[0],
                gender: resolvedGender,
                timeSec: (now - started) / 1000,
                progress: 1,
                kind: 'center_home',
            });
            rafId = requestAnimationFrame(render);
        };
        rafId = requestAnimationFrame(render);
        const unsub = onPortraitAssetsReady(() => {
            // next raf picks up decoded sprite texture automatically
        });
        return () => {
            cancelAnimationFrame(rafId);
            unsub();
        };
    }, [tokenStyle, gender]);

    return (
        <canvas
            ref={canvasRef}
            width={96}
            height={96}
            className="w-10 h-10 rounded-xl bg-slate-950/80 border border-white/15 shrink-0"
            aria-hidden="true"
        />
    );
}

function MusicPicker() {
    const s = useStore((st) => st.settings);
    const fileRef = useRef<HTMLInputElement>(null);
    const activeTrackId = s.bgmTrack || DEFAULT_BGM_TRACK;
    return (
        <>
            <Toggle on={s.music} onChange={setMusicOn} label="🎵 Music" />
            <div className="text-[11px] font-bold text-cyan-200 mt-1 mb-1">🎶 Soundtracks</div>
            <div className="grid grid-cols-2" style={{ gap: U(6) }}>
                {BGM_TRACKS.map((track) => (
                    <Chip
                        key={track.id}
                        active={activeTrackId === track.id && !s.songName && s.music}
                        onClick={() => setBgmTrack(track.id)}
                    >
                        🎧 {track.label}
                    </Chip>
                ))}
            </div>
            <input ref={fileRef} type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setSong(f); e.target.value = ''; }} />
            <button onClick={() => fileRef.current?.click()} className="w-full rounded-xl bg-cyan-500/20 font-bold text-cyan-200 cursor-pointer" style={{ marginTop: U(14), padding: U(12), fontSize: U(22) }}>
                📁 Choose a song from my device
            </button>
            {s.songName && (
                <div className="flex items-center justify-between rounded-xl bg-white/5" style={{ marginTop: U(8), padding: U(10), fontSize: U(20) }}>
                    <span className="truncate">🎶 {s.songName}</span>
                    <button onClick={() => clearSong()} className="font-bold text-red-300">Remove my song</button>
                </div>
            )}
            <p className="text-white/50" style={{ fontSize: U(17), marginTop: U(8) }}>Your song is used only while the game is open; it is not uploaded or saved.</p>
        </>
    );
}

function Settings() {
    const s = useStore((st) => st.settings);
    const phase = useStore((st) => st.phase);
    const landscape = useStore((st) => st.landscape);
    const prog = useProgression();
    const activeBoardThemeId = resolveBoardTheme(s.boardTheme).id;
    const activeTokenStyleId = normalizeTokenStyleId(s.tokenStyle);
    const activeGenderMode = s.humanGenderMode || 'auto';
    const previewSeatRef = useRef(0);

    useEffect(() => {
        void preloadRewardedAd('settings_unlock_dice');
    }, []);

    const watchAdUnlock = (
        category: UnlockCategory,
        itemId: string | number,
        itemLabel: string,
        onUnlocked: () => void,
    ) => {
        showRewardedAd({
            placement: `settings_unlock_${category}`,
            title: `Unlock ${itemLabel}`,
            rewardLabel: `Watch ad to unlock & equip ${itemLabel}`,
            onAdComplete: () => {
                unlockSpecificItem(category, itemId);
                onUnlocked();
                multiplayerClient.showToast(`Unlocked: ${itemLabel}!`, 'info');
            },
            onAdError: (reason) => {
                multiplayerClient.showToast(reason || 'Watch full ad to unlock', 'warn');
            },
        });
    };

    const unlockWithGems = (
        category: UnlockCategory,
        itemId: string | number,
        itemLabel: string,
        onUnlocked: () => void,
    ) => {
        const res = unlockWithStreakCurrency(category, itemId);
        if (res.ok) {
            sfx.fanfare();
            onUnlocked();
            multiplayerClient.showToast(`Unlocked with 💎 Gems: ${itemLabel}!`, 'info');
        } else {
            multiplayerClient.showToast(res.reason || 'Complete Daily Missions to earn more 💎 Gems!', 'warn');
        }
    };

    const renderLockedCard = (
        key: string | number,
        category: UnlockCategory,
        itemId: string | number,
        label: string,
        itemLabel: string,
        onUnlocked: () => void,
        amberBorder = false,
    ) => {
        const gemCost = getUnlockGemCost(category, itemId);
        const canAfford = prog.dailyStreak.streakCurrency >= gemCost;
        return (
            <div
                key={key}
                className={`flex items-center justify-between gap-1 rounded-xl border ${
                    amberBorder ? 'border-amber-400/25 bg-slate-900/85' : 'border-white/15 bg-slate-900/80'
                } px-2 py-1.5 text-[11px] font-bold text-white/75`}
            >
                <span className="truncate flex-1 min-w-0">🔒 {label}</span>
                <div className="flex items-center gap-1 shrink-0">
                    <button
                        type="button"
                        onClick={() => unlockWithGems(category, itemId, itemLabel, onUnlocked)}
                        title={`Unlock ${itemLabel} for ${gemCost} Streak Gems`}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-black whitespace-nowrap cursor-pointer transition-all ${
                            canAfford
                                ? 'bg-fuchsia-500/30 hover:bg-fuchsia-500/45 border border-fuchsia-300/60 text-fuchsia-100'
                                : 'bg-white/10 hover:bg-white/15 border border-white/15 text-fuchsia-200/70'
                        }`}
                    >
                        💎 {gemCost}
                    </button>
                    <button
                        type="button"
                        onClick={() => watchAdUnlock(category, itemId, itemLabel, onUnlocked)}
                        title={`Unlock ${itemLabel} (Watch Ad)`}
                        className="px-1.5 py-0.5 rounded bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/40 text-amber-200 text-[9px] font-black whitespace-nowrap cursor-pointer transition-all"
                    >
                        Unlock (Ad)
                    </button>
                </div>
            </div>
        );
    };

    const [tokenCategoryTab, setTokenCategoryTab] = useState<'all' | 'marvel' | 'human' | 'animal'>('all');

    const classicTokens = TOKEN_STYLE_LIST.filter((t) => t.category === 'classic');
    const marvelTokens = TOKEN_STYLE_LIST.filter((t) => t.category === 'marvel');
    const humanTokens = TOKEN_STYLE_LIST.filter((t) => t.category === 'human');
    const animalTokens = TOKEN_STYLE_LIST.filter((t) => t.category === 'animal');

    return (
        <Modal title="⚙️ Settings" onClose={close} wide={landscape}>
            <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-fuchsia-400/35 bg-gradient-to-r from-fuchsia-950/60 via-slate-900/80 to-cyan-950/60 px-2.5 py-1.5">
                <div className="flex items-center gap-2 text-xs font-black text-white">
                    <span>💎 {prog.dailyStreak.streakCurrency} Streak Gems</span>
                    <span className="text-[10px] font-bold text-orange-200">🔥 {getEffectiveStreakCount()}d Streak</span>
                </div>
                <button
                    type="button"
                    onClick={() => store.patch({ modal: 'missions' })}
                    className="rounded-lg bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-400/50 px-2 py-0.5 text-[10px] font-black text-cyan-100 cursor-pointer"
                >
                    🎯 Earn Gems
                </button>
            </div>
            <div className={`text-xs ${landscape ? 'grid grid-cols-2 gap-3 items-start' : 'flex flex-col gap-2'}`}>
                {/* Column 1: Board, Tilt, Timer, Language */}
                <div className="flex flex-col gap-2">
                    <Toggle on={s.rotate} onChange={(v) => store.patchSettings({ rotate: v })} label="Rotate board to player" />
                    
                    <div className="rounded-xl bg-white/5 p-2 flex flex-col gap-1">
                        <div className="flex justify-between font-bold text-white text-xs">
                            <span>Camera tilt</span>
                            <span className="text-cyan-300">{s.tilt}°</span>
                        </div>
                        <input
                            type="range"
                            min={20}
                            max={90}
                            value={s.tilt}
                            onChange={(e) => store.patchSettings({ tilt: Number(e.target.value) })}
                            className="w-full accent-cyan-400 h-1.5 cursor-pointer"
                        />
                        <div className="flex justify-between text-[10px] text-white/50">
                            <span>low angle</span>
                            <span>top view</span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-cyan-200">⏱️ Turn Timer</span>
                            <span className="font-bold text-cyan-300 text-[11px]">
                                {s.timerEnabled ? `⏳ ${s.timerSec}s` : '♾️ Off'}
                            </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                            <Chip active={!s.timerEnabled} onClick={() => store.patchSettings({ timerEnabled: false })}>
                                ♾️ Off
                            </Chip>
                            {([60, 90, 120] as const).map((sec) => (
                                <Chip
                                    key={sec}
                                    active={s.timerEnabled && s.timerSec === sec}
                                    onClick={() => store.patchSettings({ timerEnabled: true, timerSec: sec })}
                                >
                                    {sec}s
                                </Chip>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="font-bold text-cyan-200 shrink-0 text-xs">🌐 Language</span>
                        <select
                            value={s.lang}
                            onChange={(e) => store.patchSettings({ lang: e.target.value })}
                            className="flex-1 rounded-lg border border-cyan-400/50 bg-[#0e1530] text-white px-2 py-1 text-xs outline-none"
                        >
                            {LANGS.map((l) => (
                                <option key={l.code} value={l.code}>
                                    {l.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1 pt-1">
                        <span className="font-bold text-cyan-200 text-xs">⚠️ Capture Warning (Compulsory Rule)</span>
                        <select
                            aria-label="Capture Warning (Compulsory Rule)"
                            value={s.captureWarningMode || 'first3'}
                            onChange={(e) => store.patchSettings({ captureWarningMode: e.target.value as 'first3' | 'always' | 'off' })}
                            className="w-full rounded-lg border border-cyan-400/50 bg-[#0e1530] text-white px-2 py-1.5 text-xs outline-none"
                        >
                            <option value="first3">Newcomers (First 3 Matches per Player)</option>
                            <option value="always">Always ON</option>
                            <option value="off">Off</option>
                        </select>
                    </div>
                </div>

                {/* Column 2: Audio, Backgrounds, Music, Return to Menu */}
                <div className="flex flex-col gap-2">
                    <Toggle on={s.sound} onChange={(v) => store.patchSettings({ sound: v })} label="🔊 Sound Effects" />
                    <Toggle
                        on={!s.aiMute}
                        onChange={(v) => {
                            store.patchSettings({ aiMute: !v });
                            if (!v) sfx.stopSpeech();
                        }}
                        label="🎙️ AI Talking (Mute AI Only)"
                    />

                    <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                            <span className="font-bold text-cyan-200 text-xs">🖼️ Background Arena</span>
                            <span className="text-[10px] font-bold text-amber-300/90">
                                {prog.unlockedBgs.length}/{BG_NAMES.length}
                            </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                            {BG_NAMES.map((n, i) => {
                                const unlocked = prog.unlockedBgs.includes(i);
                                return unlocked ? (
                                    <Chip key={n} active={s.bg === i} onClick={() => store.patchSettings({ bg: i })}>
                                        {n}
                                    </Chip>
                                ) : (
                                    renderLockedCard(n, 'bg', i, n, n, () => store.patchSettings({ bg: i }))
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                            <span className="font-bold text-cyan-200 text-xs">🏁 Board Layout</span>
                            <span className="text-[10px] font-bold text-amber-300/90">
                                {prog.unlockedBoardThemes.length}/{BOARD_THEME_LIST.length}
                            </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                            {BOARD_THEME_LIST.map((theme) => {
                                const unlocked = prog.unlockedBoardThemes.includes(theme.id);
                                return unlocked ? (
                                    <Chip
                                        key={theme.id}
                                        active={activeBoardThemeId === theme.id}
                                        onClick={() => store.patchSettings({ boardTheme: theme.id })}
                                    >
                                        {theme.icon} {theme.name}
                                    </Chip>
                                ) : (
                                    renderLockedCard(
                                        theme.id,
                                        'board',
                                        theme.id,
                                        `${theme.icon} ${theme.name}`,
                                        theme.name,
                                        () => store.patchSettings({ boardTheme: theme.id }),
                                    )
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5 rounded-xl bg-white/5 border border-white/10 p-2">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                                <TokenMiniPortrait tokenStyle={activeTokenStyleId} gender={activeGenderMode} />
                                <span className="font-bold text-cyan-200 text-xs truncate">
                                    🎭 Token Style <span className="text-amber-300/90 text-[10px]">({prog.unlockedTokens.length}/{TOKEN_STYLE_LIST.length})</span>
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    const seat = previewSeatRef.current % 4;
                                    previewSeatRef.current = (previewSeatRef.current + 1) % 4;
                                    sfx.playTokenPreviewSfx(activeTokenStyleId, seat, activeGenderMode);
                                }}
                                className="px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-400/60 text-amber-200 font-extrabold text-[10px] hover:bg-amber-400/35 cursor-pointer shrink-0"
                            >
                                🔊 Preview
                            </button>
                        </div>

                        <div className="grid grid-cols-1 gap-1">
                            {classicTokens.map((tk) => (
                                <Chip
                                    key={tk.id}
                                    active={activeTokenStyleId === tk.id}
                                    onClick={() => store.patchSettings({ tokenStyle: tk.id })}
                                >
                                    {tk.icon} {tk.name}
                                </Chip>
                            ))}
                        </div>

                        <div className="grid grid-cols-4 gap-1 pt-0.5" role="tablist" aria-label="Token categories">
                            {([
                                { id: 'all', label: 'All' },
                                { id: 'marvel', label: '🦸 Marvel' },
                                { id: 'human', label: '🧍 Heroes' },
                                { id: 'animal', label: '🐾 Animals' },
                            ] as const).map((tab) => (
                                <Chip
                                    key={tab.id}
                                    active={tokenCategoryTab === tab.id}
                                    onClick={() => setTokenCategoryTab(tab.id)}
                                >
                                    {tab.label}
                                </Chip>
                            ))}
                        </div>

                        {(tokenCategoryTab === 'all' || tokenCategoryTab === 'marvel') && (
                            <>
                                <div className="text-[10px] font-bold text-amber-300/90 pt-0.5">
                                    Marvel Superheroes
                                </div>
                                <div className="grid grid-cols-2 gap-1">
                                    {marvelTokens.map((tk) => {
                                        const unlocked = prog.unlockedTokens.includes(tk.id);
                                        const equipMarvel = () => {
                                            store.patchSettings({ tokenStyle: tk.id });
                                            ensureThemeMusicForTokenStyle(tk.id);
                                        };
                                        return unlocked ? (
                                            <Chip
                                                key={tk.id}
                                                active={activeTokenStyleId === tk.id}
                                                onClick={equipMarvel}
                                            >
                                                {tk.icon} {tk.name}
                                            </Chip>
                                        ) : (
                                            renderLockedCard(
                                                tk.id,
                                                'token',
                                                tk.id,
                                                `${tk.icon} ${tk.name}`,
                                                tk.name,
                                                equipMarvel,
                                                true,
                                            )
                                        );
                                    })}
                                </div>
                            </>
                        )}

                        {(tokenCategoryTab === 'all' || tokenCategoryTab === 'human') && (
                            <>
                                <div className="flex items-center justify-between gap-1 pt-0.5">
                                    <span className="text-[10px] font-bold text-cyan-200/90">Human Style</span>
                                    <div className="grid grid-cols-3 gap-1">
                                        {(['auto', 'girl', 'boy'] as HumanGenderMode[]).map((gm) => (
                                            <Chip
                                                key={gm}
                                                active={activeGenderMode === gm}
                                                onClick={() => store.patchSettings({ humanGenderMode: gm })}
                                            >
                                                {gm === 'auto' ? 'Auto' : gm === 'girl' ? 'Girl' : 'Boy'}
                                            </Chip>
                                        ))}
                                    </div>
                                </div>

                                <div className="text-[10px] font-bold text-white/60">Human 3D Characters</div>
                                <div className="grid grid-cols-2 gap-1">
                                    {humanTokens.map((tk) => {
                                        const unlocked = prog.unlockedTokens.includes(tk.id);
                                        const equipHuman = () => {
                                            store.patchSettings({ tokenStyle: tk.id });
                                            ensureThemeMusicForTokenStyle(tk.id);
                                        };
                                        return unlocked ? (
                                            <Chip
                                                key={tk.id}
                                                active={activeTokenStyleId === tk.id}
                                                onClick={equipHuman}
                                            >
                                                {tk.icon} {tk.name}
                                            </Chip>
                                        ) : (
                                            renderLockedCard(
                                                tk.id,
                                                'token',
                                                tk.id,
                                                `${tk.icon} ${tk.name}`,
                                                tk.name,
                                                equipHuman,
                                            )
                                        );
                                    })}
                                </div>
                            </>
                        )}

                        {(tokenCategoryTab === 'all' || tokenCategoryTab === 'animal') && (
                            <>
                                <div className="text-[10px] font-bold text-white/60 pt-0.5">Articulated 3D Animals</div>
                                <div className="grid grid-cols-2 gap-1">
                                    {animalTokens.map((tk) => {
                                        const unlocked = prog.unlockedTokens.includes(tk.id);
                                        const equipAnimal = () => {
                                            store.patchSettings({ tokenStyle: tk.id });
                                            ensureThemeMusicForTokenStyle(tk.id);
                                        };
                                        return unlocked ? (
                                            <Chip
                                                key={tk.id}
                                                active={activeTokenStyleId === tk.id}
                                                onClick={equipAnimal}
                                            >
                                                {tk.icon} {tk.name}
                                            </Chip>
                                        ) : (
                                            renderLockedCard(
                                                tk.id,
                                                'token',
                                                tk.id,
                                                `${tk.icon} ${tk.name}`,
                                                tk.name,
                                                equipAnimal,
                                            )
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </div>

                    <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                            <span className="font-bold text-cyan-200 text-xs">🎲 Dice Layout / Skins</span>
                            <span className="text-[10px] font-bold text-amber-300/90">
                                {prog.unlockedDiceStyles.length}/{DICE_STYLE_LIST.length}
                            </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                            {DICE_STYLE_LIST.map((ds) => {
                                const unlocked = prog.unlockedDiceStyles.includes(ds.id);
                                return unlocked ? (
                                    <Chip
                                        key={ds.id}
                                        active={(s.diceStyle || 'classic') === ds.id}
                                        onClick={() => store.patchSettings({ diceStyle: ds.id })}
                                    >
                                        🎲 {ds.name}
                                    </Chip>
                                ) : (
                                    renderLockedCard(
                                        ds.id,
                                        'dice',
                                        ds.id,
                                        ds.name,
                                        ds.name,
                                        () => store.patchSettings({ diceStyle: ds.id }),
                                        true,
                                    )
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex flex-col gap-1">
                        <span className="font-bold text-cyan-200 text-xs">🎤 Microphone</span>
                        <MicrophoneSettingsRow />
                    </div>

                    <div className="flex flex-col gap-1">
                        <MusicPicker />
                    </div>

                    <button
                        type="button"
                        onClick={() => store.patch({ modal: 'history' })}
                        className="w-full min-h-[40px] py-2 px-3 rounded-xl bg-cyan-500/15 border border-cyan-400/40 font-extrabold text-cyan-200 hover:bg-cyan-500/25 transition-colors text-xs cursor-pointer flex items-center justify-center gap-2"
                    >
                        <span>📊</span>
                        <span>Match History &amp; Stats</span>
                    </button>

                    {phase === 'playing' && (
                        <button
                            type="button"
                            onClick={() => {
                                stopMusic();
                                if (multiplayerClient.roomCode) {
                                    multiplayerClient.leaveRoom();
                                }
                                store.patch({
                                    modal: null,
                                    phase: 'menu',
                                    result: null,
                                    matchOver: false,
                                    winner: null,
                                    winAnimationCompleted: false,
                                    matchStartedAt: null,
                                    matchDurationSec: null,
                                    popup: null,
                                    tokenCelebration: null,
                                });
                            }}
                            className="w-full py-2 rounded-xl bg-red-500/25 border border-red-500/40 font-extrabold text-red-200 hover:bg-red-500/40 transition-colors text-xs uppercase tracking-wider mt-1 cursor-pointer"
                        >
                            ← Exit to Main Menu
                        </button>
                    )}
                </div>
            </div>
        </Modal>
    );
}

function HowTo() {
    const rules = [
        'Coloured Path Win: Move your 4 tokens clockwise around the track and onto your coloured home path (or centre home). The first player to get all 4 tokens onto their coloured home path wins immediately!',
        'Two dice are rolled. Tap a die (or tap a glowing token directly) to move. A 6 brings a token out of base.',
        'Unlimited Double 6s (6+6): Rolling 6+6, capturing an opponent, or entering the centre home (Gul) gives you an extra turn with no consecutive limit.',
        'Pair / Stack Protection: Two or more tokens of the same colour on a non-safe square form a protected stack. A capture only succeeds if your tokens on the landing square equal or outnumber the opponent stack (myCount >= otherCount).',
        'Lone Token Full-Total Rule: When you only have 1 active token out on the board, it can only enter its coloured home path or centre home using the full combined total of both dice (partial single-die entry is blocked while 2 dice remain), and it may move by the combined sum when legal.',
        'Gul or Pass: Prompts "Gul or Pass?" when a lone active token reaches centre home (56) on the combined dice total, OR when your only 2 active tokens are inside the coloured path and both reach 56 on one die each. Choosing Pass stays on the path and passes the turn.',
        'Compulsory Capture Penalty: If total (final square) or pair capture options exist, 1 capture is required; otherwise, you must take the maximum independent single-die captures possible. If captures made < required at the end of the turn, every token that had a capture option and did not capture goes back to base. Your first 3 matches warn before skipping.',
        'Lucky 7: Active only when 0 tokens are on the open track and at least 1 token is still in base — rolling 1+6, 2+5, or 3+4 converts to 6+6 and an extra turn.',
        'Optional Turn Timer (60s, 90s, 120s, or Off): Choose your timer before starting; if time expires, the move plays automatically.',
    ];
    return (
        <Modal title="📖 How to play" onClose={close} wide>
            <ol className="list-decimal" style={{ paddingLeft: U(26), display: 'grid', gap: U(10) }}>
                {rules.map((r) => <li key={r}>{r}</li>)}
            </ol>
        </Modal>
    );
}

function Tournament() {
    const lang = useStore((s) => s.settings.lang);
    return (
        <Modal title={`🏆 ${tr(lang, 'tour')}`} onClose={close} slim>
            <div className="flex flex-col items-center justify-center text-center py-2 px-1">
                <span className="text-4xl mb-1">🏆</span>
                <p className="font-black text-amber-300 text-lg sm:text-xl mb-1">{tr(lang, 'soon')}</p>
                <p className="text-white/70 text-xs max-w-xs mb-3">
                    Championship tournament brackets and arena cups are preparing. Check back soon!
                </p>
                <button
                    type="button"
                    onClick={close}
                    className="w-full max-w-xs py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider shadow hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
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
            <p className="text-white/75 text-xs sm:text-sm">
                Pick two dice numbers (any pair except 6 &amp; 6). Setting or changing your Wish enters a <strong>4-roll countdown</strong>. Watch an Ad to roll your Wish — once rolled, there is <strong>no more Wish</strong> for the rest of the match.
            </p>
            <div style={{ margin: `${U(14)} 0 ${U(6)}` }}>Die 1</div><Sel v={a} on={setA} />
            <div style={{ margin: `${U(14)} 0 ${U(6)}` }}>Die 2</div><Sel v={b} on={setB} />
            {bad && <div className="font-bold text-red-300" style={{ marginTop: U(10) }}>6 &amp; 6 is not allowed.</div>}
            <div className="flex" style={{ gap: U(10), marginTop: U(18) }}>
                <button disabled={bad} onClick={() => applyWish([a, b])} className={`flex-1 rounded-xl font-black cursor-pointer ${bad ? 'bg-gray-600 text-gray-400 cursor-not-allowed' : 'bg-amber-400 text-black'}`} style={{ padding: U(12) }}>
                    Save ({a}, {b}) • 4 Rolls
                </button>
                <button onClick={() => applyWish(null)} className="flex-1 rounded-xl bg-white/15 font-bold cursor-pointer" style={{ padding: U(12) }}>Clear Wish</button>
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
    const isMe = isMultiplayer ? idx === mySeat : idx === 0;
    const isMuted = isMultiplayer ? multiplayerClient.isSeatMuted(idx) : mutedSeats.includes(idx);
    const canWhisper = isMultiplayer && !isMe && !!roomPlayer && !roomPlayer.isAI && roomPlayer.connected;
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
                <div className="font-bold" style={{ color: p.ai ? '#9fb0ff' : '#5dff9a' }}>
                    {p.ai ? 'AI • Playing' : roomPlayer && !roomPlayer.connected ? 'Offline • Grace' : '● Online • Playing'}
                </div>

                {!isMe && (
                    <div className="flex items-center gap-1.5">
                        {canWhisper && (
                            <button
                                type="button"
                                onClick={() => {
                                    close();
                                    bus.openWhisperModal?.([idx]);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-purple-500/25 hover:bg-purple-500/40 border border-purple-400/60 text-purple-200 font-black text-xs cursor-pointer"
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
                            className={`px-2.5 py-1 rounded-lg border font-black text-xs cursor-pointer ${
                                isMuted
                                    ? 'bg-red-950/80 border-red-400 text-red-200'
                                    : 'bg-white/10 border-white/20 text-slate-200'
                            }`}
                        >
                            {isMuted ? '🔇 Muted' : '🔊 Sound On'}
                        </button>
                    </div>
                )}
            </div>

            {recentClips.length > 0 && (
                <div className="mt-2 p-2 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-1">
                    <div className="text-[11px] font-black uppercase text-cyan-300">Recent Voice Clips</div>
                    <div className="flex flex-wrap gap-1.5">
                        {recentClips.map((c) => (
                            <button
                                key={c.id}
                                type="button"
                                onClick={() => multiplayerClient.playClipById(c.id)}
                                className="px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold cursor-pointer"
                            >
                                {c.kind === 'whisper_in' ? '🤫' : '▶'} {c.duration || 1}s
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-4" style={{ gap: U(8), margin: `${U(12)} 0` }}>
                {REACTIONS.map((r) => (
                    <button key={r} onClick={() => sendReactionEmoji(r)} className="rounded-xl bg-white/10 cursor-pointer" style={{ height: U(56), fontSize: U(30) }}>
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
                    className="min-w-0 flex-1 rounded-xl border border-white/20 bg-white/10 text-white"
                    style={{ padding: U(10), fontSize: U(20) }}
                />
                <button
                    onClick={() => {
                        sendTextOrPhrase(text);
                        setText('');
                    }}
                    className="rounded-xl bg-cyan-400 font-black text-black cursor-pointer"
                    style={{ padding: `0 ${U(18)}`, fontSize: U(24) }}
                >
                    ➔
                </button>
            </div>
            <button
                onClick={toggleRec}
                disabled={sendingVoice}
                className={`w-full rounded-xl font-bold cursor-pointer ${recording ? 'bg-red-500 animate-pulse' : 'bg-white/15'}`}
                style={{ marginTop: U(10), padding: U(10), fontSize: U(20) }}
            >
                {sendingVoice
                    ? '⏳ Sending Voice...'
                    : recording
                    ? `⏹ Tap to send (${(elapsedMs / 1000).toFixed(1)}s / 6.5s)`
                    : '🎤 VOICE MSG (Max 6.5s)'}
            </button>
            {err && <div className="text-red-300 text-xs font-bold" style={{ marginTop: U(6) }}>⚠️ {err}</div>}
            <div className="grid grid-cols-2" style={{ gap: U(6), marginTop: U(10) }}>
                {quickPhrases(lang).map((q) => (
                    <button key={q.text} onClick={() => sendTextOrPhrase(q.text)} className="rounded-lg bg-white/10 text-left cursor-pointer" style={{ padding: U(8), fontSize: U(15) }}>
                        {q.icon} {q.text}
                    </button>
                ))}
            </div>
            <button onClick={close} className="w-full rounded-xl bg-white/20 font-bold cursor-pointer" style={{ marginTop: U(12), padding: U(10), fontSize: U(22) }}>CLOSE</button>
        </Modal>
    );
}

function MicrophoneSettingsRow() {
    const micPermission = useStore((s) => s.micPermission);
    const micDeviceLabel = useStore((s) => s.micDeviceLabel);
    const micError = useStore((s) => s.micError);
    const isGranted = micPermission === 'granted';
    const isChecking = micPermission === 'checking';

    return (
        <div className="rounded-xl bg-white/5 border border-white/10 p-2 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                    <div className={`text-[11px] font-extrabold truncate ${isGranted ? 'text-emerald-300' : micPermission === 'denied' ? 'text-red-300' : 'text-amber-200'}`}>
                        {isGranted
                            ? `✓ Connected${micDeviceLabel ? `: ${micDeviceLabel}` : ''}`
                            : isChecking
                            ? '⏳ Requesting permission...'
                            : micPermission === 'denied'
                            ? '⚠️ Microphone Blocked'
                            : micPermission === 'unsupported'
                            ? '⚠️ Mic Unavailable'
                            : '🔔 Permission Needed'}
                    </div>
                </div>
                <button
                    type="button"
                    disabled={isChecking || micPermission === 'unsupported'}
                    onClick={() => void requestMicrophonePermission()}
                    className={`shrink-0 px-2.5 py-1 rounded-lg font-black text-[10px] cursor-pointer transition-all disabled:opacity-50 ${
                        isGranted
                            ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/30'
                            : 'bg-cyan-400 text-slate-950 hover:brightness-110'
                    }`}
                >
                    {isChecking ? 'Checking...' : isGranted ? 'Re-test Mic' : 'Connect Mic'}
                </button>
            </div>
            {micError && (
                <div className="text-[10px] text-amber-300 font-semibold leading-snug">
                    {micError}
                </div>
            )}
        </div>
    );
}

function MicPermissionModal({ onDismiss }: { onDismiss: () => void }) {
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
        <Modal title="🎤 Connect Microphone" onClose={handleSkip} slim>
            <div className="flex flex-col items-center text-center gap-3 py-1">
                <div
                    className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center text-3xl shadow-lg ${
                        isGranted
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                            : isDenied
                            ? 'bg-red-500/20 border-red-400 text-red-300'
                            : 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                    }`}
                >
                    {isGranted ? '✅' : isDenied ? '🔇' : '🎤'}
                </div>

                <div className="space-y-1">
                    <div className="font-black text-sm text-white">
                        {isGranted
                            ? 'Microphone Connected!'
                            : isDenied
                            ? 'Microphone Access Needed'
                            : 'Allow Microphone Before Playing'}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
                        {isGranted
                            ? `Ready for voice notes and whispers (${micDeviceLabel || 'Connected'}).`
                            : 'Connect your microphone now so you can send voice notes and private whispers cleanly during the match without interruptions.'}
                    </p>
                </div>

                {micError && (
                    <div className="w-full rounded-xl bg-red-950/70 border border-red-400/50 px-3 py-2 text-[11px] font-bold text-red-200 text-left">
                        ⚠️ {micError}
                    </div>
                )}

                <div className="w-full flex flex-col gap-2 pt-1">
                    <button
                        type="button"
                        disabled={isChecking}
                        onClick={() => void handleAllow()}
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer flex items-center justify-center gap-1.5"
                    >
                        {isChecking ? (
                            <>
                                <span className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                                <span>Connecting Microphone...</span>
                            </>
                        ) : isDenied ? (
                            <span>🔄 Retry Microphone Permission</span>
                        ) : (
                            <span>🎤 Allow & Connect Microphone</span>
                        )}
                    </button>

                    <div className="flex gap-2">
                        {isDenied && (
                            <button
                                type="button"
                                onClick={() => void probeMicrophoneStatus()}
                                className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-cyan-200 font-bold text-xs cursor-pointer"
                            >
                                Re-check
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleSkip}
                            className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 font-bold text-xs cursor-pointer"
                        >
                            Continue Without Mic
                        </button>
                    </div>
                </div>
            </div>
        </Modal>
    );
}

type HistoryFilter = 'all' | 'wins' | 'losses' | 'online';

function formatHistoryDate(ts: number): string {
    try {
        return new Date(ts).toLocaleString(undefined, {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return 'Recent';
    }
}

export function MatchHistoryModal({ onClose }: { onClose: () => void }) {
    const records = useMatchHistory();
    const [filter, setFilter] = useState<HistoryFilter>('all');
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [confirmClear, setConfirmClear] = useState(false);

    const summary = computeMatchHistorySummary(records);
    const filtered = records.filter((r: MatchHistoryRecord) => {
        if (filter === 'wins') return r.won;
        if (filter === 'losses') return !r.won;
        if (filter === 'online') return r.isOnline;
        return true;
    });

    const hexColor = (idx: number) => `#${(COLORS[idx] ?? 0x38bdf8).toString(16).padStart(6, '0')}`;

    return (
        <Modal title="Match History" onClose={onClose} wide>
            <div className="flex flex-col gap-3 text-xs sm:text-sm text-white">
                {/* Career Summary Grid (6 Core Metrics) */}
                <section aria-label="Career summary statistics" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                        <div className="text-[11px] font-semibold text-slate-300">Total Games</div>
                        <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-white mt-0.5">
                            {summary.totalGames}
                        </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                        <div className="text-[11px] font-semibold text-slate-300">Wins / Losses</div>
                        <div className="text-base sm:text-lg font-black font-mono tabular-nums mt-0.5 flex items-baseline gap-1.5">
                            <span className="text-emerald-300">{summary.wins}W</span>
                            <span className="text-slate-500">/</span>
                            <span className="text-rose-300">{summary.losses}L</span>
                            <span className="text-[11px] font-semibold text-cyan-200/80">
                                ({summary.winRatePct}%)
                            </span>
                        </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                        <div className="text-[11px] font-semibold text-slate-300">Captures Made</div>
                        <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-emerald-300 mt-0.5">
                            {summary.totalCapturesMade}
                        </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                        <div className="text-[11px] font-semibold text-slate-300">Times Captured</div>
                        <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-rose-300 mt-0.5">
                            {summary.totalTimesCaptured}
                        </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                        <div className="text-[11px] font-semibold text-slate-300">Fastest Match (Min)</div>
                        <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-amber-200 mt-0.5">
                            {summary.minDurationSec !== null ? formatMatchDuration(summary.minDurationSec) : '—'}
                        </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                        <div className="text-[11px] font-semibold text-slate-300">Longest Match (Max)</div>
                        <div className="text-lg sm:text-xl font-black font-mono tabular-nums text-cyan-200 mt-0.5">
                            {summary.maxDurationSec !== null ? formatMatchDuration(summary.maxDurationSec) : '—'}
                        </div>
                    </div>
                </section>

                {/* Filter Bar + Clear History Action */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-black/35 border border-white/10">
                        {(
                            [
                                { id: 'all', label: `All (${records.length})` },
                                { id: 'wins', label: `Wins (${summary.wins})` },
                                { id: 'losses', label: `Losses (${summary.losses})` },
                                { id: 'online', label: 'Online' },
                            ] as const
                        ).map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setFilter(tab.id)}
                                className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                    filter === tab.id
                                        ? 'bg-cyan-400 text-slate-950'
                                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {records.length > 0 && (
                        <div className="flex items-center gap-1.5">
                            {confirmClear ? (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            clearMatchHistory();
                                            setConfirmClear(false);
                                            setExpandedId(null);
                                        }}
                                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-rose-500 text-white font-bold text-xs hover:bg-rose-400 transition-colors whitespace-nowrap cursor-pointer"
                                    >
                                        Confirm Clear
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmClear(false)}
                                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/10 text-slate-200 font-bold text-xs hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setConfirmClear(true)}
                                    className="min-h-[36px] px-3 py-1.5 rounded-lg border border-rose-400/35 bg-rose-500/10 text-rose-200 font-bold text-xs hover:bg-rose-500/20 transition-colors whitespace-nowrap cursor-pointer"
                                >
                                    Clear History
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Match Records List */}
                {records.length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-8 text-center">
                        <div className="text-base font-bold text-white">No completed matches yet</div>
                        <p className="text-xs text-slate-300 mt-1 max-w-sm mx-auto">
                            Finish a local or online match and your wins, losses, captures, and match durations will appear here.
                        </p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-center text-xs text-slate-300">
                        No matches found for this filter.
                    </div>
                ) : (
                    <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-black/25 overflow-hidden">
                        {filtered.map((rec) => {
                            const isExpanded = expandedId === rec.id;
                            return (
                                <div key={rec.id} className="px-3 py-2.5">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap text-xs">
                                                <span className={`font-black ${rec.won ? 'text-emerald-300' : 'text-rose-300'}`}>
                                                    {rec.won ? 'Win' : 'Loss'}
                                                </span>
                                                <span className="text-slate-500" aria-hidden="true">·</span>
                                                <span className="text-slate-300 font-medium">{rec.mode}-Way</span>
                                                <span className="text-slate-500" aria-hidden="true">·</span>
                                                <span className="text-slate-300 font-medium">{rec.isOnline ? 'Online' : 'Local'}</span>
                                                <span className="text-slate-500" aria-hidden="true">·</span>
                                                <span className="text-slate-400 tabular-nums">{formatHistoryDate(rec.playedAt)}</span>
                                            </div>
                                            <div className="flex items-center gap-2 mt-1 min-w-0">
                                                <span
                                                    className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/40"
                                                    style={{ backgroundColor: hexColor(rec.winnerIdx) }}
                                                    aria-hidden="true"
                                                />
                                                <span className="text-base shrink-0">{rec.winnerAvatar || '👑'}</span>
                                                <span className="font-bold text-white truncate">
                                                    Winner: {rec.winnerName}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                            <div className="flex items-center gap-3 font-mono tabular-nums text-xs">
                                                <div className="text-right">
                                                    <div className="text-[10px] text-slate-400 font-sans">Time</div>
                                                    <div className="font-bold text-amber-200">
                                                        {rec.durationSec !== null ? formatMatchDuration(rec.durationSec) : '—'}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[10px] text-slate-400 font-sans">Captures</div>
                                                    <div className="font-bold text-emerald-300">{rec.personalCaptures}</div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[10px] text-slate-400 font-sans">Captured</div>
                                                    <div className="font-bold text-rose-300">{rec.personalTimesCaptured}</div>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => setExpandedId(isExpanded ? null : rec.id)}
                                                aria-expanded={isExpanded}
                                                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-cyan-200 font-bold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                            >
                                                {isExpanded ? 'Hide' : 'Details'}
                                            </button>
                                        </div>
                                    </div>

                                    {isExpanded && (
                                        <div className="mt-2.5 pt-2 border-t border-white/10 overflow-x-auto">
                                            <table className="w-full text-left border-collapse text-xs">
                                                <thead>
                                                    <tr className="text-[11px] text-slate-400 border-b border-white/10">
                                                        <th scope="col" className="py-1.5 pr-2 font-semibold">Rank</th>
                                                        <th scope="col" className="py-1.5 pr-2 font-semibold">Player</th>
                                                        <th scope="col" className="py-1.5 px-2 text-right font-semibold">Progress</th>
                                                        <th scope="col" className="py-1.5 px-2 text-right font-semibold">Captures</th>
                                                        <th scope="col" className="py-1.5 pl-2 text-right font-semibold">Captured</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-white/5">
                                                    {rec.players.map((pl) => (
                                                        <tr key={pl.idx} className={!pl.isActive ? 'opacity-50' : ''}>
                                                            <td className="py-1.5 pr-2 font-mono font-bold tabular-nums text-slate-200">
                                                                #{pl.rank}
                                                            </td>
                                                            <td className="py-1.5 pr-2">
                                                                <div className="flex items-center gap-1.5 min-w-0">
                                                                    <span
                                                                        className="w-2 h-2 rounded-sm shrink-0"
                                                                        style={{ backgroundColor: hexColor(pl.idx) }}
                                                                        aria-hidden="true"
                                                                    />
                                                                    <span className="shrink-0">{pl.avatar}</span>
                                                                    <span className="font-semibold text-white truncate max-w-[130px]">
                                                                        {pl.name}
                                                                    </span>
                                                                    {pl.idx === rec.personalSeat && (
                                                                        <span className="text-[10px] font-semibold text-cyan-300">(You)</span>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="py-1.5 px-2 text-right font-mono tabular-nums text-slate-200">
                                                                {pl.isActive ? `${pl.pct}%` : '—'}
                                                            </td>
                                                            <td className="py-1.5 px-2 text-right font-mono font-bold tabular-nums text-emerald-300">
                                                                {pl.isActive ? pl.captures : '—'}
                                                            </td>
                                                            <td className="py-1.5 pl-2 text-right font-mono font-bold tabular-nums text-rose-300">
                                                                {pl.isActive ? pl.timesCaptured : '—'}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </Modal>
    );
}

function formatMidnightTimer(ms: number): string {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function DailyMissionsModal({ onClose }: { onClose: () => void }) {
    const prog = useProgression();
    const [nowMs, setNowMs] = useState(() => Date.now());
    const [claimBanner, setClaimBanner] = useState<DailyChestClaimResult | null>(null);

    useEffect(() => {
        ensureDailyMissionsCurrent(Date.now());
        const id = window.setInterval(() => {
            const now = Date.now();
            setNowMs(now);
            ensureDailyMissionsCurrent(now);
        }, 1000);
        return () => window.clearInterval(id);
    }, []);

    const missions = prog.dailyMissions;
    const allComplete = areAllDailyMissionsComplete(missions);
    const claimedToday = missions.claimedAll;
    const streakCount = getEffectiveStreakCount(nowMs);
    const resetCountdown = formatMidnightTimer(getMsUntilLocalMidnight(nowMs));

    const handleClaimChest = () => {
        const res = claimDailyMissionChest(Date.now());
        if (res.ok) {
            sfx.fanfare();
            setClaimBanner(res);
        }
    };

    return (
        <Modal title="🎯 Daily Missions & Streak" onClose={onClose} wide>
            <div className="flex flex-col gap-3 text-xs">
                {/* Summary Bar: Streak, Balance, Reset Countdown */}
                <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl border border-orange-400/40 bg-orange-950/35 px-2.5 py-2 text-center">
                        <div className="text-[10px] font-bold text-orange-200/80 uppercase">Daily Streak</div>
                        <div className="text-sm sm:text-base font-black text-orange-300 mt-0.5">
                            🔥 {streakCount}-Day Streak
                        </div>
                    </div>
                    <div className="rounded-xl border border-fuchsia-400/40 bg-fuchsia-950/35 px-2.5 py-2 text-center">
                        <div className="text-[10px] font-bold text-fuchsia-200/80 uppercase">Streak Gems</div>
                        <div className="text-sm sm:text-base font-black text-fuchsia-200 mt-0.5">
                            💎 {prog.dailyStreak.streakCurrency}
                        </div>
                    </div>
                    <div className="rounded-xl border border-cyan-400/35 bg-cyan-950/35 px-2.5 py-2 text-center">
                        <div className="text-[10px] font-bold text-cyan-200/80 uppercase">Resets In</div>
                        <div className="text-sm sm:text-base font-black font-mono text-cyan-200 mt-0.5">
                            ⏳ {resetCountdown}
                        </div>
                    </div>
                </div>

                {/* 3 Daily Tasks */}
                <div className="flex flex-col gap-2">
                    {missions.tasks.map((task) => {
                        const done = task.progress >= task.target;
                        const pct = Math.min(100, Math.round((task.progress / Math.max(1, task.target)) * 100));
                        return (
                            <div
                                key={task.id}
                                className={`rounded-xl border px-3 py-2 transition-all ${
                                    done
                                        ? 'border-emerald-400/55 bg-emerald-950/35'
                                        : 'border-white/12 bg-white/5'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <span className="text-base" aria-hidden="true">{task.icon}</span>
                                        <span className="font-extrabold text-white truncate">{task.title}</span>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <span className="rounded-md bg-fuchsia-500/20 border border-fuchsia-400/35 px-1.5 py-0.5 text-[10px] font-black text-fuchsia-200">
                                            +{task.rewardGems} 💎
                                        </span>
                                        <span
                                            className={`font-black text-xs ${
                                                done ? 'text-emerald-300' : 'text-cyan-200'
                                            }`}
                                        >
                                            {done ? '✅ Done' : `${task.progress}/${task.target}`}
                                        </span>
                                    </div>
                                </div>
                                <div className="mt-1.5 h-2 w-full rounded-full bg-slate-900/90 overflow-hidden border border-white/10">
                                    <div
                                        className={`h-full rounded-full transition-all duration-300 ${
                                            done
                                                ? 'bg-gradient-to-r from-emerald-400 to-teal-300'
                                                : 'bg-gradient-to-r from-cyan-400 to-amber-400'
                                        }`}
                                        style={{ width: `${pct}%` }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Claim Feedback */}
                {claimBanner && (
                    <div className="rounded-xl border border-amber-300/65 bg-gradient-to-r from-amber-500/25 via-emerald-500/20 to-fuchsia-500/20 px-3 py-2 text-center font-black text-amber-100">
                        🎉 Claimed +{claimBanner.gemsAwarded} 💎 Streak Gems! (🔥 {claimBanner.streakCount}-Day Streak)
                        {claimBanner.bonusUnlockedReward && (
                            <div className="text-emerald-200 text-[11px] mt-0.5">
                                🎁 Bonus Meter Unlocked: {claimBanner.bonusUnlockedReward.itemIcon}{' '}
                                {claimBanner.bonusUnlockedReward.itemName}!
                            </div>
                        )}
                    </div>
                )}

                {/* Claim Daily Chest + Bonus Progress + Spend Gems Link */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">
                    <button
                        type="button"
                        disabled={!allComplete || claimedToday}
                        onClick={handleClaimChest}
                        className={`flex-1 min-h-[42px] rounded-xl font-black text-xs sm:text-sm px-4 py-2 transition-all ${
                            claimedToday
                                ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 cursor-default'
                                : allComplete
                                ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-slate-950 shadow-lg hover:brightness-110 active:scale-[0.98] cursor-pointer'
                                : 'bg-white/10 border border-white/15 text-white/50 cursor-not-allowed'
                        }`}
                    >
                        {claimedToday
                            ? '✅ Daily Chest Claimed Today'
                            : allComplete
                            ? `🎁 Claim Daily Chest (+💎 & +1/${BONUS_PROGRESS_GOAL} Bonus Spin)`
                            : 'Complete all 3 tasks to Claim Daily Chest'}
                    </button>

                    <button
                        type="button"
                        onClick={() => store.patch({ modal: 'settings' })}
                        className="min-h-[42px] rounded-xl border border-fuchsia-400/50 bg-fuchsia-500/20 hover:bg-fuchsia-500/35 px-3 py-2 font-black text-xs text-fuchsia-100 cursor-pointer transition-colors"
                    >
                        🛍️ Spend 💎 Gems
                    </button>
                </div>

                <div className="text-[10px] text-center text-white/55 font-semibold">
                    Daily Chest also advances your Bonus Unlock meter ({prog.bonusProgress}/{BONUS_PROGRESS_GOAL}) alongside Daily Spin.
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
    if (modal === 'settings') return <Settings />;
    if (modal === 'music') return <Modal title="🎵 Music" onClose={close}><MusicPicker /></Modal>;
    if (modal === 'howto') return <TutorialModal onClose={close} />;
    if (modal === 'history') return <MatchHistoryModal onClose={close} />;
    if (modal === 'missions') return <DailyMissionsModal onClose={close} />;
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
