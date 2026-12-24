// The Ludo Dethroned game scene: tilted/rotating pseudo-3D board, 3D-style pawns, two dice,
// computer players that gang up on the leader, penalties, Lucky Seven, talk and sound.
import { Application, Circle, Container, Graphics, Rectangle, Sprite, Text, Texture, type FederatedPointerEvent } from 'pixi.js';
import type { Stage } from './stage';
import { DEFAULT_PLAYERS, store, shouldShowCaptureWarning, type PlayerCfg } from '../state/store';
import { recordCompletedMatch, resolvePersonalSeat } from '../state/matchHistory';
import {
    getAdaptiveAiTuning,
    recordAdaptiveHumanMove,
    recordAdaptiveMatchOutcome,
    recordAdaptiveWishChoice,
} from '../state/aiAdaptiveProfile';
import { multiplayerClient } from '../network/multiplayerClient';
import { recordMatchStarted } from '../sdk/runSdk';
import { recordMissionEvent, recordMissionMatchCompleted } from '../sdk/progression';
import { getActiveAdSession, isRewardedAdsEnabled, preloadRewardedAd, subscribeAdService } from '../sdk/adService';
import {
    bus,
    getDevHowToAutoPlay,
    getDevHowToCardIndex,
    getDevPixiPopupTest,
    getDevRecordingMode,
    getDevSettingsTourEndStep,
    getDevSettingsTourStep,
    getDevUiScaleSetting,
    isModalDevPixiPopupTest,
    setDevHowToAutoPlay,
    setDevHowToAutoPlayMode,
    setDevHowToCardIndex,
    setDevLessonReady,
    setDevPixiPopupTest,
    setDevSettingsTourStep,
    subscribeDevHowToAutoPlay,
    subscribeDevHowToAutoPlayResume,
    subscribeDevHowToCardIndex,
    subscribeDevCoachLessonActive,
    subscribeDevPixiPopupTest,
    subscribeDevRecordingMode,
    subscribeDevSettingsTourStep,
    subscribeDevUiScaleSetting,
    type DevPixiPopupTestKind,
    type NameplateBound,
} from './bus';
import { finishDevWatchdog, runWithDevUiScaleFallback } from './devDiagnostics';
import { tr, colorName, isRtlLang } from '../i18n';
import { POPUP_FONT_FAMILY, createPixiHowToPopup, createPixiNotices, createPixiPopup, formatBidiText, type PixiNoticesState } from './pixiPopup';
import {
    createPixiDailyMissionsPopup,
    createPixiMatchHistoryPopup,
    createPixiPrivacySafetyPopup,
} from './pixiInfoModals';
import { createPixiMusicPopup, createPixiSettingsPopup } from './pixiSettingsModal';
import { createPixiSettingsTourPopup } from './pixiSettingsTour';
import {
    BASE_CENTER, BASE_SPOTS, CENTER_HOME_POS, COLORED_PATH_START_POS, COLORS, HOME, HOME_COL, IN_BASE, LAST_TRACK, PATH_START, SAFE, STAR_IDX, START_IDX, TRACK,
    boardPos, createEmptyGrudges, decrementSeatGrudge, evaluateCaptureObligation, evaluateRivalryState, findAbandonedContestedTokens, findCombinedSprintMove, fineProgress, getFinalOutsideRunnerIdx, getTokenPathWorldDir,
    globalIdx, hasWon, isLoneTokenOnTrack, isLuckySum, legalCombinedSprintMoves, legalMovesForTurn, luckySevenAllowed, newTokens, offendingTokensForPenalty, percent,
    pickBestAIMove, randDie, recordCaptureGrudge, resolveAutoPlayGulAction, resolvePawnTapMove, shouldPromptGulChoice, applyMidTurnCaptureObligation, evaluateRemainingSecondCaptureCandidates, type AbandonedPairCapture, type CaptureObligation, type Move, type Tokens,
} from './rules';
import { BG_BASE, drawBackground, drawBoardDie3D, drawDie, drawPawn, mix, shade } from './draw';
import { resolveBoardTheme } from './themes';
import { drawThemedBoardFX, drawThemedBoardSurface } from './boardThemesRender';
import {
    computeCrowdedSquareSlots,
    drawAnimalGroundAura,
    drawMovableArrow3D,
    drawToken3D,
    getTokenHeadClearance,
    getTokenLocomotion,
    getTokenVisualCenterNorm,
    isHumanTokenKind,
    resolveMatchSeatTokenKind,
    type LocomotionMode,
    type ResolvedTokenKind,
} from './tokens';
import {
    MARVEL_HERO_TOKENS,
    buildHeroVictoryPalette,
    drawMarvelHeroGroundAura,
    isMarvelHeroKind,
} from './marvelTokens';
import { TOKEN_URLS_BY_PLAYER, getCachedPawnTexture, loadPawnTexture } from './tokenAssets';
import { preloadCharacterPortraits } from './tokenPortraitAssets';
import * as sfx from './sfx';
import * as banter from './banter';
import type { AIPersonality, BanterEvent, Cat, RivalryCalloutKind } from './banter';
import {
    BANTER_HIGH_PRIORITY_COOLDOWN_MS,
    BANTER_ROUTINE_COOLDOWN_MS,
    HIGH_PRIORITY_BANTER_EVENTS,
    getPersonalityEmote,
    getPersonalityForSeat,
    getRivalryCalloutLine,
    pickBanterLine,
    preloadDialoguePack,
} from './banter';

import {
    ACTIVE_DEMO_LESSONS,
    cloneTokens,
    type ActiveDemoLessonId,
    type DemoScriptMove,
    type DemoStepEffect,
    type DemoStepSpec,
} from './demoLessonData';
import { getDemoSeatColorName, getDemoStepNoticeText, getDemoUiText } from './demoLessonText';
import {
    DEMO_RTL_CHECK_LANGS,
    resolveBoardBidiText,
    resolveBoardWrappedText,
    resolveDemoBoardBidiText,
    resolveDemoBoardWrappedText,
    verifyRenderedRtlNameplateText,
} from './demoBidi';
import { getDemoPreviewLang, setDemoAudioFlags } from './demoMode';
import { computeDemoHudMetrics, computeTargetUiScale, resolvePixiCanvasResolution } from './devUiScale';
import type { PixiCoachRect } from './pixiCoach';

export interface SceneStateSync {
    matchOver?: boolean;
    winner?: number | null;
    paused?: boolean;
    gameStarted?: boolean;
    aiVoiceMuted?: boolean;
    mutedSeats?: number[];
    speakingSeat?: number | null;
}
export interface SceneOpts {
    players: PlayerCfg[];
    active: boolean[];
    lang: string;
    onWinAnimationComplete?: () => void;
    onTokenHomeCelebration?: (seatIdx: number, kind: 'center_home') => void;
    demoSession?: { lessonId: ActiveDemoLessonId };
    onDemoOverlayChange?: () => void;
}
export interface Scene {
    destroy(): void;
    syncState(next: SceneStateSync): void;
    retriggerVictoryFireworks?: () => void;
    applyDemoStep?(stepIndex: number, opts?: { instant?: boolean }, onReady?: () => void): void;
    settleDemoStepAction?(): void;
    startDemoStepAction?(stepIndex: number, onActionDone: () => void): void;
    resolveBoardTargetRect?(targetId: string): PixiCoachRect | null;
    resolveDemoAvoidRects?(targetId: string, extraAvoidIds?: string[]): PixiCoachRect[];
    resolveDemoHardAvoidRects?(targetId: string, extraAvoidIds?: string[]): PixiCoachRect[];
    isDemoBoardRotating?(): boolean;
    setDemoLang?(nextLang: string): void;
    verifyDemoRtlNameplates?(): {
        ok: boolean;
        langs: Record<'ur' | 'ar' | 'fa', boolean>;
        details: string[];
    };
}

const F = 34; // perspective focal distance in board units
const SPEED = 0.5; // whole game runs at half speed (as requested)
const BOARD_SPEED = 0.8; // camera turns/tilts at 0.8x
const YAW_FOR = [-90, 180, 90, 0]; // rotate board so colour c sits bottom-left
const DEFAULT_NAMES = ['red', 'green', 'yellow', 'cyan'];
const TOKEN_SIZE_SCALE = 0.75; // token size scaled to 0.75x

interface Tween {
    tok: TokView;
    pts: [number, number][];
    seg: number;
    u: number;
    stepMs: number;
    hop: number;
    mode: LocomotionMode;
    isBurnoutSprint?: boolean;
    lastSfxSeg: number;
    done: () => void;
}
interface BurnoutParticle {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    r: number;
    grow: number;
    life: number;
    maxLife: number;
    color: number;
    alpha: number;
    kind: 'smoke' | 'spark' | 'dust';
}
interface TokView {
    p: number;
    t: number;
    c: Container;
    body: Graphics;
    fxG: Graphics;
    sprite?: Sprite;
    charSprite: Sprite;
    shadow: Graphics;
    ring: Graphics;
    arrowG: Graphics;
    badgeC: Container;
    badgeBg: Graphics;
    badgeTxt: Text;
    collapsed: boolean;
    badgeCount: number;
    crowdScale: number;
    vx: number;
    vy: number;
    vz: number;
    renderX: number;
    renderY: number;
    prevRenderX: number;
    prevRenderY: number;
    travelPhase: number;
    speedNorm: number;
    facingRad: number;
    dirX: number;
    dirY: number;
    worldDirX: number;
    worldDirY: number;
    burnoutPhase: 'none' | 'rev' | 'sprint';
    burnoutStartedAt: number;
    burnoutRevDurationMs: number;
    burnoutEmitAccumMs: number;
    skidLean: number;
    celebrateUntil: number;
    tween: Tween | null;
    movable: boolean;
    flash: number; // ms of red penalty ring left
    ringMode?: 'classic' | 'custom' | 'flash' | 'pedestal';
    phase: number;
}

const rad = (d: number) => (d * Math.PI) / 180;
const wrap180 = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

export function createLudoScene(app: Application, stage: Stage, opts: SceneOpts): Scene {
    const isDemoSandbox = Boolean(opts.demoSession);
    let lang = (isDemoSandbox ? getDemoPreviewLang() : null) || opts.lang; // follows the Settings language live (or demo preview lang)
    void preloadDialoguePack(lang);
    const active = opts.active.slice();
    const cfgs = opts.players;
    const root = stage.root;
    let dead = false;

    // ---------------------------------------------------------------- layers
    const bgFill = new Graphics();
    let lastBgFillKey = '';
    const syncBgFill = (bgIdx: number, w: number, h: number) => {
        if (dead || bgFill.destroyed) return;
        const key = `${bgIdx}|${w.toFixed(0)}|${h.toFixed(0)}`;
        if (key === lastBgFillKey) return;
        lastBgFillKey = key;
        bgFill.clear().rect(-80, -80, w + 160, h + 160).fill(BG_BASE[bgIdx]);
    };
    const bgG = new Graphics();
    const boardG = new Graphics();
    const boardFxG = new Graphics();
    boardFxG.eventMode = 'none';
    const boardHomeLayer = new Container();
    boardHomeLayer.eventMode = 'none';
    boardHomeLayer.interactiveChildren = false;
    const shadowLayer = new Container();
    const burnoutLayer = new Graphics();
    burnoutLayer.eventMode = 'none';
    const tokenLayer = new Container();
    tokenLayer.sortableChildren = true;
    const plateLayer = new Container();
    const flyLayer = new Container();
    flyLayer.eventMode = 'none';
    flyLayer.interactiveChildren = false;
    const uiLayer = new Container();
    const fxLayer = new Container();
    fxLayer.eventMode = 'none';
    fxLayer.interactiveChildren = false;
    const fireworkGfx = new Graphics();
    fireworkGfx.eventMode = 'none';
    fxLayer.addChild(fireworkGfx);
    const speechLayer = new Container();
    speechLayer.eventMode = 'none';
    speechLayer.interactiveChildren = false;
    const handLayer = new Container();
    root.addChild(bgFill, bgG, boardG, boardFxG, boardHomeLayer, shadowLayer, burnoutLayer, tokenLayer, plateLayer, flyLayer, uiLayer, fxLayer, speechLayer, handLayer);

    // Topmost screen-pixel layers (not scaled by Stage, above speechLayer & handLayer)
    // noticeLayer sits below popupLayer and never blocks touches on board/dice/buttons.
    const demoHudLayer = new Container();
    demoHudLayer.eventMode = 'none';
    demoHudLayer.interactiveChildren = false;
    demoHudLayer.visible = isDemoSandbox;
    app.stage.addChild(demoHudLayer);

    const noticeLayer = new Container();
    noticeLayer.eventMode = 'none';
    noticeLayer.interactiveChildren = false;
    app.stage.addChild(noticeLayer);
    const pixiNotices = createPixiNotices(app, noticeLayer);

    const popupLayer = new Container();
    app.stage.addChild(popupLayer);
    const pixiPopup = createPixiPopup(app, popupLayer);
    const pixiHowTo = createPixiHowToPopup(app, popupLayer);
    const pixiHistory = createPixiMatchHistoryPopup(app, popupLayer);
    const pixiMissions = createPixiDailyMissionsPopup(app, popupLayer);
    const pixiPrivacy = createPixiPrivacySafetyPopup(app, popupLayer);
    const pixiSettings = createPixiSettingsPopup(app, popupLayer);
    const pixiSettingsTour = createPixiSettingsTourPopup(app, popupLayer);
    const pixiMusic = createPixiMusicPopup(app, popupLayer);

    const popupSeatName = (activeLang: string, playersList: PlayerCfg[], seatIdx: number): string => {
        const raw = (playersList[seatIdx]?.name || '').replace(/\s*#[a-zA-Z0-9_-]+$/, '').trim();
        return !raw || ['red', 'green', 'yellow', 'cyan', 'blue'].includes(raw.toLowerCase())
            ? colorName(activeLang, seatIdx)
            : raw;
    };

    let lastPopupKey = '';
    let lastHowToKey = '';
    let lastHowToLang = '';
    let lastInfoModalKey = '';
    let lastInfoModalLang = '';
    let lastSettingsModalKey = '';
    let lastSettingsModalLang = '';
    let lastSettingsTourKey = '';
    let lastSettingsTourLang = '';
    let lastMusicModalKey = '';
    let lastMusicModalLang = '';
    let activeSaveTokenKey = '';
    let saveTokenLeftMs = 12000;
    let saveTokenLastTs = 0;
    let saveTokenLastSec = 12;
    let saveTokenInterval: number | null = null;
    let lastPreloadedSkipKey = '';
    let devSaveTokenInterval: number | null = null;
    let devSaveTokenSec = 12;
    let lastSceneAutoPlayRunId = import.meta.env.DEV ? getDevHowToAutoPlay().runId : 0;

    const clearSaveTokenTimer = () => {
        if (saveTokenInterval !== null) {
            window.clearInterval(saveTokenInterval);
            saveTokenInterval = null;
        }
        activeSaveTokenKey = '';
    };

    const clearDevSaveTokenTimer = () => {
        if (devSaveTokenInterval !== null) {
            window.clearInterval(devSaveTokenInterval);
            devSaveTokenInterval = null;
        }
    };

    const buildDevSampleConfig = (kind: DevPixiPopupTestKind, activeLang: string) => {
        const rtl = isRtlLang(activeLang);
        const closeDev = () => setDevPixiPopupTest(null);
        if (kind === 'pause') {
            return {
                icon: '⏸️',
                title: tr(activeLang, 'pausedTitle'),
                body: tr(activeLang, 'pausedSub'),
                rtl,
                borderColor: 0x0297de,
                titleColor: 0xf8fafc,
                backdropAlpha: 0.86,
                buttons: [
                    { id: 'resume', icon: '▶', label: tr(activeLang, 'resumeMatch'), variant: 'primary' as const, onClick: closeDev },
                    { id: 'settings', icon: '⚙️', label: tr(activeLang, 'pausedSettings'), variant: 'secondary' as const, onClick: closeDev },
                ],
            };
        }
        if (kind === 'gul') {
            return {
                icon: '🏰',
                title: tr(activeLang, 'gulTitle'),
                subtitle: tr(activeLang, 'gulSub'),
                body: tr(activeLang, 'gulDesc'),
                rtl,
                borderColor: 0xffb703,
                titleColor: 0xffb703,
                backdropAlpha: 0.84,
                maxWidth: 540,
                buttonLayout: 'responsive' as const,
                buttons: [
                    { id: 'gul', icon: '🏆', label: tr(activeLang, 'gulEnter'), sublabel: tr(activeLang, 'gulEnterSub'), variant: 'primary' as const, onClick: closeDev },
                    { id: 'pass', icon: '🛑', label: tr(activeLang, 'gulPass'), sublabel: tr(activeLang, 'gulPassSub'), variant: 'secondary' as const, onClick: closeDev },
                ],
            };
        }
        if (kind === 'skip_save_ad' || kind === 'skip_save_free') {
            const adMode = kind === 'skip_save_ad';
            return {
                icon: '🛡️',
                title: tr(activeLang, 'skipSaveTitle'),
                badgeText: tr(activeLang, 'skipSavesLeft', { n: '2' }),
                badgeColor: 0x00ff66,
                body: tr(activeLang, adMode ? 'skipSaveBodyAd' : 'skipSaveBodyFree'),
                rtl,
                borderColor: 0x00ff66,
                titleColor: 0xfc734d,
                backdropAlpha: 0.84,
                maxWidth: 500,
                buttonLayout: 'responsive' as const,
                buttons: [
                    { id: 'save_ad', icon: adMode ? '🎬' : '🛡️', label: tr(activeLang, adMode ? 'skipSaveBtnAd' : 'skipSaveBtnFree'), variant: 'primary' as const, onClick: closeDev },
                    { id: 'continue', icon: '⚠️', label: tr(activeLang, 'skipAcceptPenalty'), variant: 'danger' as const, onClick: closeDev },
                ],
            };
        }
        if (kind === 'skip_warn') {
            return {
                icon: '⚠️',
                title: tr(activeLang, 'skipWarnTitle'),
                body: tr(activeLang, 'skipWarnBody'),
                rtl,
                borderColor: 0xfc734d,
                titleColor: 0xfc734d,
                backdropAlpha: 0.84,
                maxWidth: 500,
                buttonLayout: 'responsive' as const,
                buttons: [
                    { id: 'back', icon: '↩️', label: tr(activeLang, 'skipGoBack'), variant: 'secondary' as const, onClick: closeDev },
                    { id: 'continue', icon: '⚠️', label: tr(activeLang, 'skipContinue'), variant: 'danger' as const, onClick: closeDev },
                ],
            };
        }
        const adTokenMode = kind === 'save_token_ad';
        return {
            icon: '🛡️',
            title: tr(activeLang, 'saveTokenTitle'),
            badgeText: tr(activeLang, 'saveTokenUsesLeft', { n: '2' }),
            badgeColor: 0x00ff66,
            body: tr(activeLang, adTokenMode ? 'saveTokenBodyAd' : 'saveTokenBodyFree', {
                attacker: colorName(activeLang, 1),
                victim: colorName(activeLang, 0),
            }),
            countdownText: tr(activeLang, 'saveAutoCaptureIn', { s: String(devSaveTokenSec) }),
            rtl,
            borderColor: 0x00ff66,
            titleColor: 0x00ff66,
            backdropAlpha: 0.84,
            maxWidth: 480,
            buttonLayout: 'responsive' as const,
            buttons: [
                { id: 'save', icon: adTokenMode ? '🎬' : '🛡️', label: tr(activeLang, adTokenMode ? 'saveTokenBtnAd' : 'saveTokenBtnFree'), variant: 'primary' as const, onClick: closeDev },
                { id: 'capture', label: tr(activeLang, 'saveAcceptCapture'), variant: 'secondary' as const, onClick: closeDev },
            ],
        };
    };

    const syncActivePixiPopupInner = () => {
        if (dead || popupLayer.destroyed) return;
        const snap = store.get();
        const activeLang = snap.settings.lang || 'en';
        const rtl = isRtlLang(activeLang);
        const adSession = getActiveAdSession();

        // Sync Save Your Token 12s countdown timer & preload across modal interruptions (matches prior React effect)
        const activeSavePrompt = !isOnline() && snap.phase === 'playing' ? snap.saveTokenPrompt : null;
        if (activeSavePrompt) {
            const stKey = `${activeSavePrompt.seat}:${activeSavePrompt.tokenIndex}:${activeSavePrompt.attackerSeat}:${activeSavePrompt.expiresAt}`;
            if (activeSaveTokenKey !== stKey) {
                clearSaveTokenTimer();
                activeSaveTokenKey = stKey;
                void preloadRewardedAd('save_token');
                saveTokenLeftMs = Math.max(1000, activeSavePrompt.expiresAt - Date.now());
                saveTokenLastTs = Date.now();
                saveTokenLastSec = Math.ceil(saveTokenLeftMs / 1000);
                saveTokenInterval = window.setInterval(() => {
                    if (dead) return;
                    const nowTs = Date.now();
                    if (getActiveAdSession()) {
                        saveTokenLastTs = nowTs;
                        return;
                    }
                    saveTokenLeftMs = Math.max(0, saveTokenLeftMs - Math.max(0, nowTs - saveTokenLastTs));
                    saveTokenLastTs = nowTs;
                    const sec = Math.ceil(saveTokenLeftMs / 1000);
                    if (sec !== saveTokenLastSec) {
                        saveTokenLastSec = sec;
                        if (pixiPopup.isVisible() && lastPopupKey.startsWith('saveToken:')) {
                            const curLang = store.get().settings.lang || 'en';
                            pixiPopup.updateCountdown(tr(curLang, 'saveAutoCaptureIn', { s: String(sec) }));
                        }
                    }
                    if (saveTokenLeftMs <= 0) {
                        clearSaveTokenTimer();
                        store.resolveSaveToken('capture');
                    }
                }, 250);
            }
        } else {
            clearSaveTokenTimer();
        }

        // Preload penalty_save rewarded ad when Save Yourself prompt opens
        if (snap.skipCapturePrompt?.requireAd) {
            const skipPreKey = `${snap.skipCapturePrompt.seat}:${snap.skipCapturePrompt.usesRemaining}`;
            if (lastPreloadedSkipKey !== skipPreKey) {
                lastPreloadedSkipKey = skipPreKey;
                void preloadRewardedAd('penalty_save');
            }
        } else {
            lastPreloadedSkipKey = '';
        }

        const hideAllInfoModals = (except?: 'history' | 'missions' | 'privacy' | 'settings' | 'settings_tour' | 'music') => {
            if (except !== 'history' && pixiHistory.isVisible()) pixiHistory.hide();
            if (except !== 'missions' && pixiMissions.isVisible()) pixiMissions.hide();
            if (except !== 'privacy' && pixiPrivacy.isVisible()) pixiPrivacy.hide();
            if (except !== 'settings' && pixiSettings.isVisible()) pixiSettings.hide();
            if (except !== 'settings_tour' && pixiSettingsTour.isVisible()) pixiSettingsTour.hide();
            if (except !== 'music' && pixiMusic.isVisible()) pixiMusic.hide();
            if (!except) {
                lastInfoModalKey = '';
                lastInfoModalLang = '';
                lastSettingsModalKey = '';
                lastSettingsModalLang = '';
                lastSettingsTourKey = '';
                lastSettingsTourLang = '';
                lastMusicModalKey = '';
                lastMusicModalLang = '';
            }
        };

        // 1. Developer-only How to Play / Rules Guide preview OR active modal === 'howto'
        const devKind = import.meta.env.DEV ? getDevPixiPopupTest() : null;
        const isDevHowTo = devKind === 'howto_modal' && !snap.modal && !adSession;
        const isLiveHowTo = snap.modal === 'howto' && !adSession && snap.phase === 'playing';
        if (isDevHowTo || isLiveHowTo) {
            clearDevSaveTokenTimer();
            hideAllInfoModals();
            if (lastPopupKey !== '') {
                lastPopupKey = '';
                pixiPopup.hide();
            }
            const ap = import.meta.env.DEV ? getDevHowToAutoPlay() : { enabled: false, speed: 'normal' as const, runId: 0 };
            const nextHowToKey = isDevHowTo
                ? `dev_howto:${ap.enabled ? ap.runId : 'manual'}`
                : `howto`;
            if (nextHowToKey !== lastHowToKey || !pixiHowTo.isVisible()) {
                lastHowToKey = nextHowToKey;
                lastHowToLang = activeLang;
                lastSceneAutoPlayRunId = ap.runId;
                pixiHowTo.show({
                    lang: activeLang,
                    initialCard: isDevHowTo ? getDevHowToCardIndex() : undefined,
                    autoPlay: isDevHowTo ? ap.enabled : false,
                    autoPlaySpeed: ap.speed,
                    onReady: () => {
                        if (import.meta.env.DEV && isDevHowTo) {
                            setDevLessonReady('howto_modal');
                        }
                    },
                    onClose: () => {
                        if (import.meta.env.DEV) {
                            setDevHowToAutoPlay({ enabled: false });
                            setDevLessonReady(null);
                        }
                        if (isDevHowTo) setDevPixiPopupTest(null);
                        else store.closeModal();
                    },
                    onCardChange: (idx) => {
                        if (import.meta.env.DEV) setDevHowToCardIndex(idx);
                    },
                    onAutoPlayChange: (mode) => {
                        if (import.meta.env.DEV) {
                            setDevHowToAutoPlayMode(mode);
                            if (mode === 'off') {
                                setDevHowToAutoPlay({ enabled: false });
                            }
                        }
                    },
                });
            } else {
                if (lastHowToLang !== activeLang) {
                    lastHowToLang = activeLang;
                    pixiHowTo.setLang(activeLang);
                }
                if (import.meta.env.DEV) {
                    pixiHowTo.setAutoPlaySpeed(ap.speed);
                    if (!ap.enabled && pixiHowTo.getAutoPlayMode() !== 'off') {
                        pixiHowTo.setAutoPlay(false);
                    }
                }
            }
            return;
        }
        if (lastHowToKey !== '' || pixiHowTo.isVisible()) {
            lastHowToKey = '';
            lastHowToLang = '';
            pixiHowTo.hide();
        }

        // 1a. Developer-only sample or live Match History / Daily Missions / Privacy Safety Pixi modals
        const devInfoKind =
            devKind === 'history_modal'
                ? 'history'
                : devKind === 'missions_modal'
                ? 'missions'
                : devKind === 'privacy_modal'
                ? 'privacy'
                : null;
        const liveInfoKind =
            snap.phase === 'playing' &&
            (snap.modal === 'history' || snap.modal === 'missions' || snap.modal === 'privacy')
                ? snap.modal
                : null;
        const activeInfoKind = !adSession ? (liveInfoKind ?? (!snap.modal ? devInfoKind : null)) : null;
        const isDevInfoModal = Boolean(!snap.modal && !liveInfoKind && devInfoKind && !adSession);
        if (activeInfoKind) {
            clearDevSaveTokenTimer();
            if (lastPopupKey !== '') {
                lastPopupKey = '';
                pixiPopup.hide();
            }
            hideAllInfoModals(activeInfoKind);
            const targetCtrl =
                activeInfoKind === 'history'
                    ? pixiHistory
                    : activeInfoKind === 'missions'
                    ? pixiMissions
                    : pixiPrivacy;
            const ap = import.meta.env.DEV ? getDevHowToAutoPlay() : { enabled: false, speed: 'normal' as const, runId: 0 };
            const nextInfoKey = isDevInfoModal
                ? `dev_${activeInfoKind}:${ap.enabled ? ap.runId : 'manual'}`
                : `live_${activeInfoKind}`;
            if (nextInfoKey !== lastInfoModalKey || !targetCtrl.isVisible()) {
                lastInfoModalKey = nextInfoKey;
                lastInfoModalLang = activeLang;
                targetCtrl.show({
                    lang: activeLang,
                    sampleMode: isDevInfoModal,
                    autoPlay: isDevInfoModal ? ap.enabled : false,
                    autoPlaySpeed: ap.speed,
                    onClose: () => {
                        if (import.meta.env.DEV) setDevHowToAutoPlay({ enabled: false });
                        if (isDevInfoModal) setDevPixiPopupTest(null);
                        else store.closeModal();
                    },
                    onAutoPlayChange: (mode) => {
                        if (import.meta.env.DEV) {
                            setDevHowToAutoPlayMode(mode);
                            if (mode === 'off') {
                                setDevHowToAutoPlay({ enabled: false });
                            }
                        }
                    },
                });
            } else {
                if (lastInfoModalLang !== activeLang) {
                    lastInfoModalLang = activeLang;
                    targetCtrl.setLang(activeLang);
                }
                if (import.meta.env.DEV) {
                    targetCtrl.setAutoPlaySpeed(ap.speed);
                    if (!ap.enabled && targetCtrl.getAutoPlayMode() !== 'off') {
                        targetCtrl.setAutoPlay(false);
                    }
                }
            }
            return;
        }

        // 1b. Live in-match Settings OR Developer-only sample Settings (Pixi)
        const liveSettingsActive = snap.phase === 'playing' && snap.modal === 'settings' && !adSession;
        const devSettingsActive = Boolean(devKind === 'settings_modal' && !snap.modal && !adSession);
        if (liveSettingsActive || devSettingsActive) {
            const isDevSettings = !liveSettingsActive && devSettingsActive;
            clearDevSaveTokenTimer();
            if (lastPopupKey !== '') {
                lastPopupKey = '';
                pixiPopup.hide();
            }
            hideAllInfoModals('settings');
            const ap = import.meta.env.DEV ? getDevHowToAutoPlay() : { enabled: false, speed: 'normal' as const, runId: 0 };
            const nextSettingsKey = isDevSettings
                ? `dev_settings:${ap.enabled ? ap.runId : 'manual'}`
                : 'live_settings';
            if (nextSettingsKey !== lastSettingsModalKey || !pixiSettings.isVisible()) {
                lastSettingsModalKey = nextSettingsKey;
                lastSettingsModalLang = activeLang;
                pixiSettings.show({
                    lang: activeLang,
                    sampleMode: isDevSettings,
                    autoPlay: isDevSettings ? ap.enabled : false,
                    autoPlaySpeed: ap.speed,
                    onClose: () => {
                        if (import.meta.env.DEV) setDevHowToAutoPlay({ enabled: false });
                        if (isDevSettings) setDevPixiPopupTest(null);
                        else store.closeModal();
                    },
                    onAutoPlayChange: (mode) => {
                        if (import.meta.env.DEV) {
                            setDevHowToAutoPlayMode(mode);
                            if (mode === 'off') {
                                setDevHowToAutoPlay({ enabled: false });
                            }
                        }
                    },
                });
            } else {
                if (lastSettingsModalLang !== activeLang) {
                    lastSettingsModalLang = activeLang;
                    pixiSettings.setLang(activeLang);
                }
                if (import.meta.env.DEV) {
                    pixiSettings.setAutoPlaySpeed(ap.speed);
                    if (!ap.enabled && pixiSettings.getAutoPlayMode() !== 'off') {
                        pixiSettings.setAutoPlay(false);
                    }
                }
            }
            return;
        }

        // 1c. Live in-match Music Picker OR Developer-only sample Music Picker (Pixi)
        const liveMusicActive = snap.phase === 'playing' && snap.modal === 'music' && !adSession;
        const devMusicActive = Boolean(devKind === 'music_modal' && !snap.modal && !adSession);
        if (liveMusicActive || devMusicActive) {
            const isDevMusic = !liveMusicActive && devMusicActive;
            clearDevSaveTokenTimer();
            if (lastPopupKey !== '') {
                lastPopupKey = '';
                pixiPopup.hide();
            }
            hideAllInfoModals('music');
            const nextMusicKey = isDevMusic ? 'dev_music' : 'live_music';
            if (nextMusicKey !== lastMusicModalKey || !pixiMusic.isVisible()) {
                lastMusicModalKey = nextMusicKey;
                lastMusicModalLang = activeLang;
                pixiMusic.show({
                    lang: activeLang,
                    sampleMode: isDevMusic,
                    onClose: () => {
                        if (isDevMusic) setDevPixiPopupTest(null);
                        else store.closeModal();
                    },
                });
            } else if (lastMusicModalLang !== activeLang) {
                lastMusicModalLang = activeLang;
                pixiMusic.setLang(activeLang);
            }
            return;
        }

        // 1d. Live in-match Settings Tour OR Developer-only Settings Tour (Coach + sample Settings)
        const liveSettingsTourActive = snap.phase === 'playing' && snap.modal === 'settings_tour' && !adSession;
        const devSettingsTourActive = Boolean(devKind === 'settings_tour' && !snap.modal && !adSession);
        if (liveSettingsTourActive || devSettingsTourActive) {
            const isDevTour = !liveSettingsTourActive && devSettingsTourActive;
            clearDevSaveTokenTimer();
            if (lastPopupKey !== '') {
                lastPopupKey = '';
                pixiPopup.hide();
            }
            hideAllInfoModals('settings_tour');
            const ap = import.meta.env.DEV ? getDevHowToAutoPlay() : { enabled: true, speed: 'normal' as const, runId: 0 };
            const nextTourKey = isDevTour
                ? `dev_settings_tour:${ap.enabled ? ap.runId : 'manual'}`
                : 'live_settings_tour';
            if (nextTourKey !== lastSettingsTourKey || !pixiSettingsTour.isVisible()) {
                lastSettingsTourKey = nextTourKey;
                lastSettingsTourLang = activeLang;
                lastSceneAutoPlayRunId = ap.runId;
                pixiSettingsTour.show({
                    lang: activeLang,
                    sampleMode: true,
                    startStep: isDevTour ? getDevSettingsTourStep() : 0,
                    endStep: isDevTour ? (getDevSettingsTourEndStep() ?? undefined) : undefined,
                    autoPlay: isDevTour ? ap.enabled : true,
                    autoPlaySpeed: ap.speed,
                    onReady: () => {
                        if (import.meta.env.DEV && isDevTour) {
                            setDevLessonReady('settings_tour');
                        }
                    },
                    onClose: () => {
                        if (import.meta.env.DEV) {
                            setDevHowToAutoPlay({ enabled: false });
                            setDevLessonReady(null);
                        }
                        if (isDevTour) setDevPixiPopupTest(null);
                        else store.closeModal();
                    },
                    onStepChange: (stepIdx) => {
                        if (import.meta.env.DEV) setDevSettingsTourStep(stepIdx);
                    },
                    onAutoPlayChange: (mode) => {
                        if (import.meta.env.DEV) {
                            setDevHowToAutoPlayMode(mode);
                            if (mode === 'off') {
                                setDevHowToAutoPlay({ enabled: false });
                            }
                        }
                    },
                });
            } else {
                if (lastSettingsTourLang !== activeLang) {
                    lastSettingsTourLang = activeLang;
                    pixiSettingsTour.setLang(activeLang);
                }
                if (import.meta.env.DEV) {
                    pixiSettingsTour.setAutoPlaySpeed(ap.speed);
                    if (!ap.enabled && pixiSettingsTour.getAutoPlayMode() !== 'off') {
                        pixiSettingsTour.setAutoPlay(false);
                    }
                }
            }
            return;
        }
        hideAllInfoModals();

        // 1b. Developer-only non-mutating sample Pixi popup preview
        if (devKind && isModalDevPixiPopupTest(devKind) && !snap.modal && !adSession) {
            if (devKind === 'save_token_ad' || devKind === 'save_token_free') {
                if (devSaveTokenInterval === null) {
                    devSaveTokenSec = 12;
                    devSaveTokenInterval = window.setInterval(() => {
                        if (dead) return;
                        devSaveTokenSec = Math.max(0, devSaveTokenSec - 1);
                        if (devSaveTokenSec <= 0) {
                            clearDevSaveTokenTimer();
                            setDevPixiPopupTest(null);
                            return;
                        }
                        if (pixiPopup.isVisible() && lastPopupKey.startsWith(`dev:${devKind}:`)) {
                            const curLang = store.get().settings.lang || 'en';
                            pixiPopup.updateCountdown(tr(curLang, 'saveAutoCaptureIn', { s: String(devSaveTokenSec) }));
                        }
                    }, 1000);
                }
            } else {
                clearDevSaveTokenTimer();
            }
            const devKey = `dev:${devKind}:${activeLang}`;
            if (devKey === lastPopupKey && pixiPopup.isVisible()) return;
            lastPopupKey = devKey;
            pixiPopup.show(buildDevSampleConfig(devKind, activeLang));
            return;
        }
        clearDevSaveTokenTimer();

        if (snap.modal || adSession || snap.phase !== 'playing') {
            if (lastPopupKey !== '') {
                lastPopupKey = '';
                pixiPopup.hide();
            }
            return;
        }

        // 2. Game Paused (manual pause, local modes only)
        const showPause =
            !isOnline() &&
            snap.paused &&
            snap.pauseReason === 'manual' &&
            !snap.matchOver &&
            winner < 0;
        if (showPause) {
            const nextKey = `pause:${activeLang}:${snap.paused}:${snap.pauseReason}`;
            if (nextKey === lastPopupKey && pixiPopup.isVisible()) return;
            lastPopupKey = nextKey;
            pixiPopup.show({
                icon: '⏸️',
                title: tr(activeLang, 'pausedTitle'),
                body: tr(activeLang, 'pausedSub'),
                rtl,
                borderColor: 0x0297de,
                titleColor: 0xf8fafc,
                backdropAlpha: 0.86,
                buttons: [
                    {
                        id: 'resume',
                        icon: '▶',
                        label: tr(activeLang, 'resumeMatch'),
                        variant: 'primary',
                        onClick: () => {
                            sfx.tap();
                            store.resumeLocalMatch();
                        },
                    },
                    {
                        id: 'settings',
                        icon: '⚙️',
                        label: tr(activeLang, 'pausedSettings'),
                        variant: 'secondary',
                        onClick: () => {
                            sfx.tap();
                            store.patch({ modal: 'settings' });
                        },
                    },
                ],
            });
            return;
        }

        // 3. Save Your Token (2x/match capture shield with 12s countdown, Local / VS Bot only)
        if (activeSavePrompt) {
            const rewardedAdsOn = isRewardedAdsEnabled();
            const usesRem = typeof activeSavePrompt.usesRemaining === 'number' ? activeSavePrompt.usesRemaining : 2;
            const nextKey = `saveToken:${activeLang}:${activeSavePrompt.seat}:${activeSavePrompt.tokenIndex}:${activeSavePrompt.attackerSeat}:${activeSavePrompt.expiresAt}:${usesRem}:${rewardedAdsOn}`;
            if (nextKey === lastPopupKey && pixiPopup.isVisible()) return;
            lastPopupKey = nextKey;
            const attacker = popupSeatName(activeLang, snap.players, activeSavePrompt.attackerSeat);
            const victim = popupSeatName(activeLang, snap.players, activeSavePrompt.seat);
            pixiPopup.show({
                icon: '🛡️',
                title: tr(activeLang, 'saveTokenTitle'),
                badgeText: tr(activeLang, 'saveTokenUsesLeft', { n: String(usesRem) }),
                badgeColor: 0x00ff66,
                body: tr(activeLang, rewardedAdsOn ? 'saveTokenBodyAd' : 'saveTokenBodyFree', { attacker, victim }),
                countdownText: tr(activeLang, 'saveAutoCaptureIn', { s: String(Math.max(1, saveTokenLastSec)) }),
                rtl,
                borderColor: 0x00ff66,
                titleColor: 0x00ff66,
                backdropAlpha: 0.84,
                maxWidth: 480,
                buttonLayout: 'responsive',
                buttons: [
                    {
                        id: 'save',
                        icon: rewardedAdsOn ? '🎬' : '🛡️',
                        label: tr(activeLang, rewardedAdsOn ? 'saveTokenBtnAd' : 'saveTokenBtnFree'),
                        variant: 'primary',
                        onClick: () => store.watchSaveTokenAd(),
                    },
                    {
                        id: 'capture',
                        label: tr(activeLang, 'saveAcceptCapture'),
                        variant: 'secondary',
                        onClick: () => store.resolveSaveToken('capture'),
                    },
                ],
            });
            return;
        }

        // 4. Gul or Pass?
        if (snap.gulPrompt) {
            const gp = snap.gulPrompt;
            const nextKey = `gul:${activeLang}:${gp.p}:${gp.tokenIndex}:${gp.dieIndex}:${gp.value}`;
            if (nextKey === lastPopupKey && pixiPopup.isVisible()) return;
            lastPopupKey = nextKey;
            pixiPopup.show({
                icon: '🏰',
                title: tr(activeLang, 'gulTitle'),
                subtitle: tr(activeLang, 'gulSub'),
                body: tr(activeLang, 'gulDesc'),
                rtl,
                borderColor: 0xffb703,
                titleColor: 0xffb703,
                backdropAlpha: 0.82,
                maxWidth: 540,
                buttonLayout: 'responsive',
                buttons: [
                    {
                        id: 'gul',
                        icon: '🏆',
                        label: tr(activeLang, 'gulEnter'),
                        sublabel: tr(activeLang, 'gulEnterSub'),
                        variant: 'primary',
                        onClick: () => store.confirmGulChoice('gul'),
                    },
                    {
                        id: 'pass',
                        icon: '🛑',
                        label: tr(activeLang, 'gulPass'),
                        sublabel: tr(activeLang, 'gulPassSub'),
                        variant: 'secondary',
                        onClick: () => store.confirmGulChoice('pass'),
                    },
                ],
            });
            return;
        }

        // 5. Missed Capture Warning / Save Yourself
        if (snap.skipCapturePrompt) {
            const sp = snap.skipCapturePrompt;
            const isAdSave = Boolean(sp.requireAd);
            const rewardedAdsOn = isRewardedAdsEnabled();
            const nextKey = `skip:${activeLang}:${sp.seat}:${isAdSave}:${sp.usesRemaining}:${rewardedAdsOn}`;
            if (nextKey === lastPopupKey && pixiPopup.isVisible()) return;
            lastPopupKey = nextKey;
            pixiPopup.show({
                icon: isAdSave ? '🛡️' : '⚠️',
                title: tr(activeLang, isAdSave ? 'skipSaveTitle' : 'skipWarnTitle'),
                badgeText:
                    isAdSave && typeof sp.usesRemaining === 'number'
                        ? tr(activeLang, 'skipSavesLeft', { n: String(sp.usesRemaining) })
                        : undefined,
                badgeColor: 0x00ff66,
                body: isAdSave
                    ? tr(activeLang, rewardedAdsOn ? 'skipSaveBodyAd' : 'skipSaveBodyFree')
                    : tr(activeLang, 'skipWarnBody'),
                rtl,
                borderColor: isAdSave ? 0x00ff66 : 0xfc734d,
                titleColor: 0xfc734d,
                backdropAlpha: 0.82,
                maxWidth: 500,
                buttonLayout: 'responsive',
                buttons: [
                    isAdSave
                        ? {
                              id: 'save_ad',
                              icon: rewardedAdsOn ? '🎬' : '🛡️',
                              label: tr(activeLang, rewardedAdsOn ? 'skipSaveBtnAd' : 'skipSaveBtnFree'),
                              variant: 'primary',
                              onClick: () => store.resolvePenaltySave('save_ad'),
                          }
                        : {
                              id: 'back',
                              icon: '↩️',
                              label: tr(activeLang, 'skipGoBack'),
                              variant: 'secondary',
                              onClick: () => store.resolvePenaltySave('back'),
                          },
                    {
                        id: 'continue',
                        icon: '⚠️',
                        label: tr(activeLang, isAdSave ? 'skipAcceptPenalty' : 'skipContinue'),
                        variant: 'danger',
                        onClick: () => store.resolvePenaltySave('continue'),
                    },
                ],
            });
            return;
        }

        if (lastPopupKey !== '') {
            lastPopupKey = '';
            pixiPopup.hide();
        }
    };

    let activeDemoStepSpec: DemoStepSpec | null = null;
    let sandboxCaptureNotice: string | null = null;
    let sandboxToastNotice: { id: number; kind: 'info' | 'warn' | 'error'; message: string } | null = null;
    let sandboxRivalryBanner: {
        kind: 'dethrone_alert' | 'leader_hit' | 'grudge_hit';
        icon: string;
        title: string;
        message: string;
    } | null = null;
    let sandboxNoticeSeq = 1;
    const applyDemoStepNotices = (step: DemoStepSpec | null, activeLang: string) => {
        const localized = step ? getDemoStepNoticeText(step.id, activeLang, step.noticeBanner) : undefined;
        sandboxCaptureNotice = localized?.captureNotice ?? null;
        sandboxRivalryBanner = localized?.rivalryBanner ?? null;
        sandboxToastNotice = localized?.toastMessage
            ? {
                  id: ++sandboxNoticeSeq,
                  kind: localized.toastKind || 'info',
                  message: localized.toastMessage,
              }
            : null;
    };
    let sandboxHudState: {
        showProgress: boolean;
        timerSec: number | null;
        timerTotalSec: number;
        timerPhase: 'green' | 'amber' | 'red' | 'auto' | null;
        wishNums: [number, number] | null;
        wishState: 'cooldown' | 'ready' | 'used' | null;
        wishCooldown: number;
        rivalry: { leaderSeat: number; leaderPct: number; tier: 'normal' | 'heat' | 'dethrone' } | null;
    } = {
        showProgress: false,
        timerSec: null,
        timerTotalSec: 60,
        timerPhase: null,
        wishNums: null,
        wishState: null,
        wishCooldown: 0,
        rivalry: null,
    };
    let sandboxTimerTickAccumMs = 0;
    let sandboxTimerDisplaySec: number | null = null;
    let sandboxTimerFlashOn = false;
    const demoHudBounds: Partial<Record<'hud_progress' | 'hud_timer' | 'hud_wish' | 'hud_rivalry', PixiCoachRect>> = {};
    const plateBoundsCss: Record<number, PixiCoachRect> = {};

    const getDemoHudMetrics = (stageUnit = 1, baseCssPx = 13) => {
        const sw = Math.max(1, app.screen.width);
        const sh = Math.max(1, app.screen.height);
        const recMode = getDevRecordingMode();
        const uiRes = resolvePixiCanvasResolution(app, recMode.active, recMode.resolution);
        return computeDemoHudMetrics({
            sw,
            sh,
            resolution: uiRes,
            setting: getDevUiScaleSetting(),
            stageUnit,
            baseCssPx,
            maxAutoScale: 2.5,
        });
    };

    const getDemoHudScaleInfo = () => getDemoHudMetrics(1, 13).resolved;

    const syncDemoHud = () => {
        if (!isDemoSandbox || dead || demoHudLayer.destroyed) return;
        for (const child of demoHudLayer.removeChildren()) {
            try { child.destroy({ children: true }); } catch {}
        }
        delete demoHudBounds.hud_progress;
        delete demoHudBounds.hud_timer;
        delete demoHudBounds.hud_wish;
        delete demoHudBounds.hud_rivalry;
        const {
            showProgress,
            timerSec,
            timerTotalSec,
            timerPhase,
            wishNums,
            wishState,
            wishCooldown,
            rivalry,
        } = sandboxHudState;
        if (!showProgress && timerSec == null && !wishNums && !rivalry) return;
        const sw = Math.max(1, app.screen.width);
        const sh = Math.max(1, app.screen.height);
        const metrics = getDemoHudMetrics(1, 13);
        const resolved = metrics.resolved;
        const scale = resolved.scale;
        const padX = Math.max(10, Math.round(12 * scale));
        const padY = Math.max(5, Math.round(6 * scale));
        const pillH = Math.max(Math.round(resolved.mins.minButtonH * 0.85), Math.round(30 * scale));
        const fontPx = metrics.stageCssFontPx;
        const activeHudLang = lang || 'en';
        const hudRtl = isRtlLang(activeHudLang);
        const makePill = (
            key: 'hud_progress' | 'hud_timer' | 'hud_wish' | 'hud_rivalry',
            textStr: string,
            bgCol: number,
            strokeCol: number,
            px: number | 'center',
            py: number,
            textCol = 0xf8fafc,
        ) => {
            const label = new Text({
                text: formatBidiText(textStr, hudRtl),
                style: {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: fontPx,
                    fontWeight: '800',
                    fill: textCol,
                },
            });
            label.anchor.set(0.5);
            const w = Math.min(sw - 16, Math.round(Math.max(88 * scale, label.width + padX * 2)));
            const h = Math.max(pillH, Math.round(label.height + padY * 2));
            const rawX = px === 'center' ? sw / 2 - w / 2 : px;
            const clampedX = Math.max(8, Math.min(sw - w - 8, Math.round(rawX)));
            const clampedY = Math.max(8, Math.min(sh - h - 8, Math.round(py)));
            const g = new Graphics();
            g.roundRect(clampedX, clampedY, w, h, Math.round(h / 2))
                .fill({ color: bgCol, alpha: 0.94 })
                .stroke({ width: Math.max(1.5, 2 * scale), color: strokeCol, alpha: 0.95 });
            if (label.width > w - 14) {
                label.scale.set(Math.max(0.7, (w - 14) / label.width));
            }
            label.position.set(clampedX + w / 2, clampedY + h / 2);
            demoHudLayer.addChild(g, label);
            demoHudBounds[key] = { x: clampedX, y: clampedY, width: w, height: h };
        };
        if (showProgress) {
            makePill('hud_progress', getDemoUiText('bonusTurnReady', activeHudLang), 0x1e293b, 0x38bdf8, 12, 12);
        }
        if (timerSec != null) {
            const shownSec = sandboxTimerDisplaySec ?? timerSec;
            const total = Math.max(1, timerTotalSec || 60);
            const frac = Math.max(0, Math.min(1, shownSec / total));
            const effectivePhase =
                timerPhase === 'green'
                    ? 'green'
                    : timerPhase === 'amber'
                    ? 'amber'
                    : timerPhase === 'red'
                    ? (shownSec <= 10 ? 'red' : 'amber')
                    : (shownSec <= 10 ? 'red' : shownSec <= 25 ? 'amber' : 'green');
            const ringColor =
                effectivePhase === 'red'
                    ? (sandboxTimerFlashOn ? 0xff4d6d : 0xff1e42)
                    : effectivePhase === 'amber'
                    ? 0xf59e0b
                    : 0x22c55e;
            const ringR = Math.max(24, Math.round(24 * Math.min(1.65, scale)));
            const ringW = Math.max(4, Math.round(5 * Math.min(1.5, scale)));
            const badgeText = effectivePhase === 'red' ? `${shownSec}s!` : `${shownSec}s`;
            const label = new Text({
                text: badgeText,
                style: {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: fontPx,
                    fontWeight: '900',
                    fill: effectivePhase === 'red' && sandboxTimerFlashOn ? 0xffccd5 : 0xf8fafc,
                },
            });
            label.anchor.set(0.5);
            const cx = Math.round(sw / 2);
            const cy = Math.max(ringR + 10, Math.round(16 + ringR));
            const g = new Graphics();
            if (effectivePhase === 'red') {
                g.circle(cx, cy, ringR + (sandboxTimerFlashOn ? 7 : 3))
                    .fill({ color: 0xff1e42, alpha: sandboxTimerFlashOn ? 0.34 : 0.14 });
            }
            g.circle(cx, cy, ringR + 2).fill({ color: 0x0f172a, alpha: 0.94 });
            g.circle(cx, cy, ringR).stroke({ width: ringW, color: 0x334155, alpha: 0.95 });
            if (frac > 0.01) {
                const startA = -Math.PI / 2;
                const endA = startA + Math.PI * 2 * frac;
                g.arc(cx, cy, ringR, startA, endA).stroke({ width: ringW, color: ringColor, cap: 'round' });
            }
            label.position.set(cx, cy);
            const phaseKey = effectivePhase === 'red' ? 'timerRed' : effectivePhase === 'amber' ? 'timerAmber' : 'timerGreen';
            const phaseTxt = new Text({
                text: formatBidiText(getDemoUiText(phaseKey, activeHudLang), hudRtl),
                style: {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.max(fontPx, 12),
                    fontWeight: '800',
                    fill: ringColor,
                },
            });
            phaseTxt.anchor.set(0.5);
            const tagW = Math.round(phaseTxt.width + padX * 1.4);
            const tagH = Math.max(Math.round(fontPx + 8), Math.round(phaseTxt.height + 6));
            const tagY = cy + ringR + 6;
            g.roundRect(cx - tagW / 2, tagY, tagW, tagH, Math.round(tagH / 2))
                .fill({ color: 0x0f172a, alpha: 0.92 })
                .stroke({ width: 1.5, color: ringColor, alpha: 0.9 });
            phaseTxt.position.set(cx, tagY + tagH / 2);
            demoHudLayer.addChild(g, label, phaseTxt);
            const left = Math.max(4, Math.min(cx - ringR - 6, cx - tagW / 2));
            const top = Math.max(4, cy - ringR - 6);
            const right = Math.min(sw - 4, Math.max(cx + ringR + 6, cx + tagW / 2));
            const bot = Math.min(sh - 4, tagY + tagH + 4);
            demoHudBounds.hud_timer = { x: left, y: top, width: Math.max(48, right - left), height: Math.max(48, bot - top) };
        }
        if (wishNums) {
            const py = sh - pillH - 14;
            if (wishState === 'used') {
                makePill('hud_wish', getDemoUiText('noMoreWish', activeHudLang), 0x0f172a, 0x64748b, 'center', py, 0x94a3b8);
            } else if (wishState === 'ready') {
                makePill('hud_wish', getDemoUiText('wishReady', activeHudLang, { a: wishNums[0], b: wishNums[1] }), 0x2c1404, 0xfc734d, 'center', py, 0xffedd5);
            } else if (wishState === 'cooldown') {
                const cd = Math.max(1, wishCooldown || 4);
                makePill('hud_wish', getDemoUiText('wishWait', activeHudLang, { a: wishNums[0], b: wishNums[1], cd }), 0x1e1b4b, 0xa855f7, 'center', py, 0xe9d5ff);
            } else {
                makePill('hud_wish', getDemoUiText('wishLabel', activeHudLang, { a: wishNums[0], b: wishNums[1] }), 0x1e293b, 0xa855f7, 'center', py);
            }
        }
        if (rivalry) {
            const leaderName = nameOf(rivalry.leaderSeat);
            const pct = Math.max(0, Math.min(100, Math.round(rivalry.leaderPct)));
            const isDethrone = rivalry.tier === 'dethrone';
            const tierKey = isDethrone ? 'tierDethrone' : rivalry.tier === 'heat' ? 'tierHeat' : 'tierRace';
            const tierLabel = getDemoUiText(tierKey, activeHudLang);
            const barColor = isDethrone ? 0xff1e42 : rivalry.tier === 'heat' ? 0xf59e0b : 0x38bdf8;
            const titleTxt = new Text({
                text: formatBidiText(`${isDethrone ? '🚨' : '🔥'} ${leaderName} ${pct}% • ${tierLabel}`, hudRtl),
                style: {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: fontPx,
                    fontWeight: '900',
                    fill: 0xf8fafc,
                },
            });
            titleTxt.anchor.set(0.5, 0);
            const barW = Math.min(sw - 24, Math.max(Math.round(210 * Math.min(1.6, scale)), Math.round(titleTxt.width + padX * 2)));
            const trackH = Math.max(8, Math.round(10 * Math.min(1.4, scale)));
            const boxH = Math.round(titleTxt.height + trackH + padY * 2 + 6);
            const bx = Math.max(8, Math.min(sw - barW - 8, Math.round(12)));
            const by = Math.max(8, 12);
            const g = new Graphics();
            g.roundRect(bx, by, barW, boxH, 12)
                .fill({ color: 0x0f172a, alpha: 0.94 })
                .stroke({ width: 2, color: barColor, alpha: 0.95 });
            titleTxt.position.set(bx + barW / 2, by + padY);
            const trackX = bx + padX;
            const trackW = Math.max(40, barW - padX * 2);
            const trackY = by + padY + titleTxt.height + 5;
            g.roundRect(trackX, trackY, trackW, trackH, Math.round(trackH / 2)).fill({ color: 0x334155, alpha: 0.95 });
            if (pct > 0) {
                const fillW = Math.max(trackH, Math.round((trackW * pct) / 100));
                g.roundRect(trackX, trackY, Math.min(trackW, fillW), trackH, Math.round(trackH / 2)).fill({ color: barColor, alpha: 0.98 });
            }
            demoHudLayer.addChild(g, titleTxt);
            demoHudBounds.hud_rivalry = { x: bx, y: by, width: barW, height: boxH };
        }
    };

    const syncActivePixiPopup = () => {
        if (isDemoSandbox) return;
        runWithDevUiScaleFallback(
            'ludoScene.syncActivePixiPopup',
            syncActivePixiPopupInner,
            { language: store.get().settings.lang || 'en' },
        );
        if (
            pixiPopup.isVisible() ||
            pixiHowTo.isVisible() ||
            pixiHistory.isVisible() ||
            pixiMissions.isVisible() ||
            pixiPrivacy.isVisible() ||
            pixiSettings.isVisible() ||
            pixiSettingsTour.isVisible() ||
            pixiMusic.isVisible()
        ) {
            finishDevWatchdog('popup_open');
        }
    };

    const syncActivePixiNotices = () => {
        if (dead || noticeLayer.destroyed) return;
        if (isDemoSandbox) {
            const rtl = isRtlLang(lang || 'en');
            pixiNotices.update({
                rtl,
                adBannerBottomPx: null,
                captureNotice: sandboxCaptureNotice,
                rivalryBanner: sandboxRivalryBanner,
                toastNotice: sandboxToastNotice,
                offlineNotice: null,
            });
            return;
        }
        const snap = store.get();
        const activeLang = snap.settings.lang || 'en';
        const rtl = isRtlLang(activeLang);
        const adSession = getActiveAdSession();
        const adBannerBottomPx =
            !stage.landscape() && snap.adBannerBound?.visible
                ? snap.adBannerBound.y + snap.adBannerBound.h
                : null;

        const devKind = import.meta.env.DEV ? getDevPixiPopupTest() : null;
        if (devKind && !isModalDevPixiPopupTest(devKind) && !snap.modal && !adSession) {
            const devState: PixiNoticesState = {
                rtl,
                adBannerBottomPx,
                captureNotice: devKind === 'capture_notice' ? tr(activeLang, 'captureNoticeSingle') : null,
                rivalryBanner:
                    devKind === 'rivalry_banner'
                        ? {
                              kind: 'dethrone_alert',
                              icon: '🚨',
                              title: tr(activeLang, 'rivalryTitleDethrone', {
                                  target: colorName(activeLang, 0).toUpperCase(),
                                  pct: '78',
                              }),
                              message: `${colorName(activeLang, 0)} is at 78%! Stop the leader before they win!`,
                          }
                        : null,
                toastNotice:
                    devKind === 'toast_notice'
                        ? {
                              id: 1,
                              kind: 'warn',
                              message: 'Sample Toast: Capture warning & ad reward status',
                          }
                        : null,
                offlineNotice: devKind === 'offline_notice' ? tr(activeLang, 'offlineNoticeText') : null,
            };
            pixiNotices.update(devState);
            return;
        }

        const rb =
            snap.rivalryBanner && !snap.modal && !snap.captureNotice && !snap.skipCapturePrompt
                ? {
                      kind: snap.rivalryBanner.kind,
                      icon: snap.rivalryBanner.icon,
                      title: snap.rivalryBanner.title,
                      message: snap.rivalryBanner.message,
                  }
                : null;
        const mpToast = multiplayerClient.toastNotice
            ? {
                  id: multiplayerClient.toastNotice.id,
                  kind: multiplayerClient.toastNotice.kind,
                  message: multiplayerClient.toastNotice.message,
              }
            : null;
        const mpOffline =
            multiplayerClient.roomCode && multiplayerClient.offlineNotice
                ? multiplayerClient.offlineNotice
                : null;

        pixiNotices.update({
            rtl,
            adBannerBottomPx,
            captureNotice: !snap.modal && !snap.skipCapturePrompt ? snap.captureNotice : null,
            rivalryBanner: rb,
            toastNotice: mpToast,
            offlineNotice: mpOffline,
        });
    };

    preloadCharacterPortraits();

    const isOnline = () => {
        if (isDemoSandbox) return false;
        return Boolean(
            multiplayerClient.roomCode &&
            multiplayerClient.roomState &&
            multiplayerClient.roomState.phase === 'playing'
        );
    };

    // ---------------------------------------------------------------- game state
    const initialDemoLesson = opts.demoSession ? ACTIVE_DEMO_LESSONS[opts.demoSession.lessonId] : null;
    const tokens: Tokens = initialDemoLesson
        ? cloneTokens(initialDemoLesson.initialState.tokens)
        : (isOnline() && multiplayerClient.roomState?.tokens)
        ? multiplayerClient.roomState.tokens.map((r) => r.slice())
        : newTokens();
    const prevTokenPos: number[][] = tokens.map((r) => r.slice());
    let current = initialDemoLesson
        ? initialDemoLesson.initialState.current
        : (isOnline() && multiplayerClient.roomState?.currentTurn !== undefined)
        ? multiplayerClient.roomState.currentTurn
        : active.findIndex((a) => a);
    let winner = -1;
    let ranking: { idx: number; pct: number; captures: number; timesCaptured: number; penalties: number; rank: number }[] = [];
    const capturesMade = [0, 0, 0, 0];
    const timesCaptured = [0, 0, 0, 0];
    const penalties = [0, 0, 0, 0];
    const wishUsed = [false, false, false, false];
    const wishRollsRemaining: number[] = cfgs.map((c) => (c?.wish ? 4 : 0));
    const MAX_SAVE_TOKEN_USES = 2;
    const saveTokenUsedCount: [number, number, number, number] = [0, 0, 0, 0];
    const penaltySaveUsed = [0, 0, 0, 0];
    if (!isDemoSandbox) {
        store.patch({ penaltySaveUsedThisMatch: [0, 0, 0, 0] });
        store.registerSceneTurnHandlers({
            onToast: (msg, level) => multiplayerClient.showToast(msg, level),
        });
    }

    // Track matches played locally for Newcomers (first 3 matches) vs Always/Off setting
    const matchCount = isDemoSandbox ? 1 : recordMatchStarted();
    const captureWarningActive = () => !isDemoSandbox && shouldShowCaptureWarning(store.get().settings.captureWarningMode, matchCount);
    if (!isDemoSandbox && matchCount > 3) void preloadRewardedAd('penalty_save');
    let turnCapturePromise = 0;
    let turnCapturesTaken = 0;
    let turnObligation: CaptureObligation | null = null;
    let turnInitialTokens: Tokens | null = null;
    const turnTokensCaptured = new Set<number>();
    const turnMovedToSquare = new Map<number, string>();
    const grudges = createEmptyGrudges();
    const dethroneAlertedLeaders = new Set<number>();
    let rivalryBannerTimer: ReturnType<typeof setTimeout> | null = null;
    let localReactionsTimer: ReturnType<typeof setTimeout> | null = null;

    let dice: [number, number] = [5, 2];
    let diceUsed: [boolean, boolean] = [true, true];
    let selDie = 0;
    // humans pick the die explicitly; dieConfirmed is true once they have, and
    // dieFlash briefly highlights the dice when they try to skip that step
    let dieConfirmed = false;
    let dieFlash = 0;
    let diceColor = COLORS[current];
    let waitRoll: ((forced?: [number, number]) => void) | null = null;
    let waitRollTarget = -1;
    let waitChoice: ((m?: Move) => void) | null = null;
    let localTurnAutoPlay = false;
    let optionsNow: Move[] = [];
    let turnChangeResolver: ((newTurn: number) => void) | null = null;
    let statusText = '';

    const cleanPlayerName = (raw: string): string => {
        if (!raw) return '';
        return raw.replace(/\s*#[a-zA-Z0-9_-]+$/, '').trim();
    };

    const nameOf = (p: number): string => {
        if (isDemoSandbox) return getDemoSeatColorName(lang, p);
        const raw = (cfgs[p]?.name || '').trim();
        const n = cleanPlayerName(raw);
        if (!n || DEFAULT_NAMES.includes(n.toLowerCase()) || n === colorName(lang, p)) return colorName(lang, p);
        return n;
    };
    const plateName = (p: number) => nameOf(p).toUpperCase();
    const avatarOf = (p: number) => cfgs[p]?.avatar || '🎲';
    const genderOf = (p: number): 'male' | 'female' => {
        const explicit = cfgs[p]?.gender || store.get().players[p]?.gender;
        if (explicit === 'female' || explicit === 'male') return explicit;
        const av = avatarOf(p);
        if (av === '👸') return 'female';
        if (av === '🤴') return 'male';
        return DEFAULT_PLAYERS[p]?.gender || 'male';
    };

    const isAI = (p: number) => {
        if (isDemoSandbox) return !!cfgs[p]?.ai;
        if (isOnline()) {
            return !!multiplayerClient.roomState?.players[p]?.isAI;
        }
        return !!cfgs[p]?.ai || !!store.get().players[p]?.ai;
    };
    const personalityOf = (p: number): AIPersonality => {
        if (isOnline()) {
            const netP = multiplayerClient.roomState?.players[p]?.personality;
            if (netP) return netP;
            const botP = multiplayerClient.roomState?.botPersonalities?.[p];
            if (botP) return botP;
        }
        return store.get().players[p]?.personality || cfgs[p]?.personality || getPersonalityForSeat(p);
    };
    const nextActive = (p: number) => {
        for (let i = 1; i <= 4; i++) {
            const q = (p + i) % 4;
            if (active[q]) return q;
        }
        return p;
    };

    // ---------------------------------------------------------------- victory & home fireworks
    interface FireworkParticle {
        kind: 'spark' | 'confetti' | 'ring';
        x: number;
        y: number;
        px: number;
        py: number;
        vx: number;
        vy: number;
        size: number;
        rot: number;
        vrot: number;
        wobble: number;
        wobbleSpeed: number;
        color: number;
        life: number;
        maxLife: number;
        gravity: number;
        drag: number;
        maxRadius: number;
    }
    interface PendingBurst {
        fireAtMs: number;
        sx: number;
        sy: number;
        colors: number[];
        scale: number;
        playSfx: boolean;
        confettiCount?: number;
    }
    const MAX_FIREWORK_PARTICLES = 480;
    const fireworkParticles: FireworkParticle[] = [];
    const pendingBursts: PendingBurst[] = [];
    let lastWinnerTriggered = -1;
    let winAnimationPending = false;
    let winAnimationStartMs = 0;
    let scenePaused = isDemoSandbox ? false : store.get().paused;
    let pausedAtMs = scenePaused ? Date.now() : 0;
    const sceneStartedAt = store.get().matchStartedAt ?? Date.now();
    if (!isDemoSandbox && !store.get().matchStartedAt) {
        store.patch({ matchStartedAt: sceneStartedAt });
    }

    const prefersReducedMotion = () =>
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function pushFireworkParticle(pt: FireworkParticle) {
        if (fireworkParticles.length >= MAX_FIREWORK_PARTICLES) {
            fireworkParticles.shift();
        }
        fireworkParticles.push(pt);
    }

    function spawnFireworkBurstAt(
        sx: number,
        sy: number,
        colors: number[],
        scale = 1,
        confettiCount = 16,
        sparkCount = 26,
    ) {
        const ringColor = colors[0] ?? 0xfacc15;
        pushFireworkParticle({
            kind: 'ring',
            x: sx,
            y: sy,
            px: sx,
            py: sy,
            vx: 0,
            vy: 0,
            size: 2.5 * scale,
            rot: 0,
            vrot: 0,
            wobble: 0,
            wobbleSpeed: 0,
            color: ringColor,
            life: 0,
            maxLife: 380,
            gravity: 0,
            drag: 1,
            maxRadius: 48 * scale,
        });

        const totalSparks = Math.round(sparkCount * scale);
        for (let i = 0; i < totalSparks; i++) {
            const angle = (i / Math.max(1, totalSparks)) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
            const spd = (95 + Math.random() * 195) * scale;
            const color = i % 5 === 0 ? 0xffffff : colors[i % colors.length];
            pushFireworkParticle({
                kind: 'spark',
                x: sx,
                y: sy,
                px: sx,
                py: sy,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd - 36 * scale,
                size: (2.0 + Math.random() * 2.2) * Math.max(0.85, scale * 0.9),
                rot: 0,
                vrot: 0,
                wobble: 0,
                wobbleSpeed: 0,
                color,
                life: 0,
                maxLife: 480 + Math.random() * 420,
                gravity: 195,
                drag: 0.975,
                maxRadius: 0,
            });
        }

        const totalConfetti = Math.round(confettiCount * scale);
        for (let i = 0; i < totalConfetti; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = (65 + Math.random() * 155) * scale;
            const color = colors[(i + 1) % colors.length];
            pushFireworkParticle({
                kind: 'confetti',
                x: sx,
                y: sy,
                px: sx,
                py: sy,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd - 60 * scale,
                size: (4.2 + Math.random() * 4.2) * Math.max(0.85, scale * 0.9),
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 9,
                wobble: Math.random() * Math.PI * 2,
                wobbleSpeed: 6 + Math.random() * 5,
                color,
                life: 0,
                maxLife: 880 + Math.random() * 620,
                gravity: 145,
                drag: 0.985,
                maxRadius: 0,
            });
        }
    }

    function triggerHomeEntryBurst(seatIdx: number, sx: number, sy: number) {
        if (dead) return;
        const seatColor = COLORS[seatIdx] ?? 0xfacc15;
        const reduced = prefersReducedMotion();
        spawnFireworkBurstAt(
            sx,
            sy,
            [seatColor, 0xfacc15, 0xffffff],
            reduced ? 0.65 : 0.88,
            reduced ? 4 : 10,
            reduced ? 10 : 22,
        );
        // Trailing gold sparkle shower above Center Home (kept silent so character voices remain clear)
        const goldCount = reduced ? 4 : 12;
        for (let i = 0; i < goldCount; i++) {
            const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
            const spd = 70 + Math.random() * 110;
            pushFireworkParticle({
                kind: 'spark',
                x: sx + (Math.random() - 0.5) * 14,
                y: sy + (Math.random() - 0.5) * 10,
                px: sx,
                py: sy,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                size: 2.3 + Math.random() * 1.4,
                rot: 0,
                vrot: 0,
                wobble: 0,
                wobbleSpeed: 0,
                color: i % 2 === 0 ? 0xfacc15 : 0xfef08a,
                life: 0,
                maxLife: 560 + Math.random() * 340,
                gravity: 120,
                drag: 0.98,
                maxRadius: 0,
            });
        }
    }

    function triggerVictoryFireworks(winnerIdx: number, charId?: ResolvedTokenKind) {
        if (dead) return;
        pendingBursts.length = 0;
        const seatColor = COLORS[winnerIdx] ?? 0xfacc15;
        const resolvedCharId = charId ?? seatTokenKind(winnerIdx);
        const heroMeta = isMarvelHeroKind(resolvedCharId) ? MARVEL_HERO_TOKENS[resolvedCharId] : undefined;
        const heroAccent = heroMeta?.accentHex;
        const palette = buildHeroVictoryPalette(seatColor, heroAccent);
        const flankPalette =
            typeof heroAccent === 'number'
                ? [heroAccent, seatColor, 0xfacc15, 0xffffff]
                : palette;
        const boost = 1.18;
        const hub = P(7.5, 7.5, 0.45);
        const [bx, by] = BASE_CENTER[winnerIdx] ?? [7.5, 7.5];
        const basePt = P(bx, by, 0.45);
        const W = stage.designWidth();
        const H = stage.designHeight();
        const c0 = P(0, 0), c1 = P(15, 0), c2 = P(15, 15), c3 = P(0, 15);
        const boardTopY = Math.min(c0.y, c1.y, c2.y, c3.y);
        const skyY = Math.max(54, Math.min(H * 0.32, boardTopY - 24));
        const clampX = (x: number) => Math.max(54, Math.min(W - 54, x));
        const baseNow = Date.now();

        if (prefersReducedMotion()) {
            spawnFireworkBurstAt(hub.x, hub.y, palette, 0.9 * boost, isMarvelHeroKind(resolvedCharId) ? 0 : 10, 16);
            return;
        }

        const salvo: { offsetMs: number; sx: number; sy: number; scale: number; colors?: number[] }[] = [
            { offsetMs: 0, sx: hub.x, sy: hub.y, scale: 1.25 * boost },
            { offsetMs: 140, sx: clampX(W * 0.16), sy: Math.max(52, H * 0.34), scale: 1.08 * boost, colors: flankPalette },
            { offsetMs: 180, sx: clampX(W * 0.84), sy: Math.max(52, H * 0.34), scale: 1.08 * boost, colors: flankPalette },
            { offsetMs: 260, sx: basePt.x, sy: basePt.y, scale: 1.1 * boost },
            { offsetMs: 460, sx: clampX(OX - S * 3.6), sy: skyY, scale: 1.02 * boost },
            { offsetMs: 690, sx: clampX(OX + S * 3.6), sy: skyY + 12, scale: 1.06 * boost },
            { offsetMs: 950, sx: clampX(OX), sy: Math.max(44, skyY - 26), scale: 1.3 * boost },
            { offsetMs: 1240, sx: hub.x, sy: hub.y - 16, scale: 1.2 * boost },
            { offsetMs: 1520, sx: basePt.x, sy: basePt.y - 12, scale: 1.1 * boost },
        ];

        const marvelConfettiOverride = isMarvelHeroKind(resolvedCharId) ? 0 : undefined;
        for (const item of salvo) {
            pendingBursts.push({
                fireAtMs: baseNow + item.offsetMs,
                sx: item.sx,
                sy: item.sy,
                colors: item.colors ?? palette,
                scale: item.scale,
                playSfx: true,
                ...(marvelConfettiOverride !== undefined ? { confettiCount: marvelConfettiOverride } : {}),
            });
        }
    }

    function clearCelebrationEffects() {
        pendingBursts.length = 0;
        fireworkParticles.length = 0;
        if (fireworkGfx && !fireworkGfx.destroyed) {
            fireworkGfx.clear();
        }
        winAnimationPending = false;
        winAnimationStartMs = 0;
        lastWinnerTriggered = -1;
    }

    function checkHomeEntryBursts() {
        if (dead) return;
        for (let p = 0; p < 4; p++) {
            for (let t = 0; t < 4; t++) {
                const cur = tokens[p][t];
                const prev = prevTokenPos[p][t];
                if (active[p] && prev < CENTER_HOME_POS && cur >= CENTER_HOME_POS) {
                    const [hx, hy] = boardPos(p, CENTER_HOME_POS, t);
                    const pt = P(hx, hy, 0.38);
                    triggerHomeEntryBurst(p, pt.x, pt.y);
                    if (winner < 0 && !hasWon(tokens, p)) {
                        opts.onTokenHomeCelebration?.(p, 'center_home');
                    }
                }
                prevTokenPos[p][t] = cur;
            }
        }
    }

    function updateFireworks(dt: number) {
        if (!fireworkGfx || fireworkGfx.destroyed) return;
        const nowWall = Date.now();

        if (!scenePaused) {
            for (let i = pendingBursts.length - 1; i >= 0; i--) {
                if (nowWall >= pendingBursts[i].fireAtMs) {
                    const b = pendingBursts.splice(i, 1)[0];
                    spawnFireworkBurstAt(b.sx, b.sy, b.colors, b.scale, b.confettiCount);
                    if (b.playSfx) {
                        sfx.playFireworkBurst(b.scale);
                    }
                }
            }
        }

        fireworkGfx.clear();
        const dtSec = Math.max(0.001, dt / 1000);
        for (let i = fireworkParticles.length - 1; i >= 0; i--) {
            const pt = fireworkParticles[i];
            pt.life += dt;
            if (pt.life >= pt.maxLife) {
                fireworkParticles.splice(i, 1);
                continue;
            }
            const t = pt.life / pt.maxLife;
            const alpha = Math.max(0, 1 - t * t);

            if (pt.kind === 'ring') {
                const radNow = 4 + pt.maxRadius * (1 - Math.pow(1 - t, 2.2));
                const lw = Math.max(1, pt.size * (1 - t * 0.7));
                fireworkGfx
                    .circle(pt.x, pt.y, radNow)
                    .stroke({ width: lw, color: pt.color, alpha: alpha * 0.85 });
                continue;
            }

            pt.px = pt.x;
            pt.py = pt.y;
            const dragPow = Math.pow(pt.drag, dt / 16.67);
            pt.vx *= dragPow;
            pt.vy = pt.vy * dragPow + pt.gravity * dtSec;
            pt.x += pt.vx * dtSec;
            pt.y += pt.vy * dtSec;

            if (pt.kind === 'spark') {
                fireworkGfx
                    .moveTo(pt.px, pt.py)
                    .lineTo(pt.x, pt.y)
                    .stroke({ width: Math.max(1.2, pt.size * (1 - t * 0.4)), color: pt.color, alpha: alpha * 0.92 });
                fireworkGfx
                    .circle(pt.x, pt.y, Math.max(1, pt.size * 0.65 * (1 - t * 0.35)))
                    .fill({ color: pt.color, alpha });
            } else {
                pt.rot += pt.vrot * dtSec;
                pt.wobble += pt.wobbleSpeed * dtSec;
                const w = pt.size;
                const h = Math.max(1.4, pt.size * Math.abs(Math.cos(pt.wobble)) * 0.72);
                const c = Math.cos(pt.rot);
                const s = Math.sin(pt.rot);
                const hw = w * 0.5;
                const hh = h * 0.5;
                fireworkGfx
                    .poly([
                        pt.x + (-hw * c - -hh * s), pt.y + (-hw * s + -hh * c),
                        pt.x + (hw * c - -hh * s), pt.y + (hw * s + -hh * c),
                        pt.x + (hw * c - hh * s), pt.y + (hw * s + hh * c),
                        pt.x + (-hw * c - hh * s), pt.y + (-hw * s + hh * c),
                    ])
                    .fill({ color: pt.color, alpha: alpha * 0.95 });
            }
        }

        if (winAnimationPending && !scenePaused) {
            const elapsed = nowWall - winAnimationStartMs;
            const targetMinMs = prefersReducedMotion() ? 240 : 2150;
            const settleMaxMs = prefersReducedMotion() ? 260 : 2600;
            const done =
                pendingBursts.length === 0 &&
                ((elapsed >= targetMinMs && fireworkParticles.length <= 16) || elapsed >= settleMaxMs);
            if (done) {
                winAnimationPending = false;
                opts.onWinAnimationComplete?.();
            }
        }
    }

    function setPaused(paused: boolean) {
        if (paused === scenePaused) return;
        scenePaused = paused;
        if (paused) {
            pausedAtMs = Date.now();
        } else {
            if (pausedAtMs > 0) {
                const pausedDelta = Math.max(0, Date.now() - pausedAtMs);
                for (const b of pendingBursts) {
                    b.fireAtMs += pausedDelta;
                }
                if (winAnimationPending && winAnimationStartMs > 0) {
                    winAnimationStartMs += pausedDelta;
                }
            }
            pausedAtMs = 0;
        }
    }

    function syncState(next: SceneStateSync) {
        if (dead) return;
        if (typeof next.paused === 'boolean') {
            setPaused(next.paused);
        }
        if (next.aiVoiceMuted && activeSpeechBubble && isAI(activeSpeechBubble.playerIdx)) {
            hideSpeechBubble(activeSpeechBubble.playerIdx);
        }
        if (Array.isArray(next.mutedSeats) && activeSpeechBubble && next.mutedSeats.includes(activeSpeechBubble.playerIdx)) {
            hideSpeechBubble(activeSpeechBubble.playerIdx);
        }
        const gameStarted = next.gameStarted ?? true;
        let inferredWinner =
            typeof next.winner === 'number' && next.winner >= 0
                ? next.winner
                : winner >= 0
                ? winner
                : -1;
        if (inferredWinner < 0) {
            for (let p = 0; p < 4; p++) {
                if (active[p] && hasWon(tokens, p)) {
                    inferredWinner = p;
                    break;
                }
            }
        }
        if (next.matchOver === false && typeof next.winner !== 'number') {
            lastWinnerTriggered = -1;
            winAnimationPending = false;
            return;
        }
        if (gameStarted && inferredWinner >= 0 && lastWinnerTriggered !== inferredWinner) {
            lastWinnerTriggered = inferredWinner;
            if (winner < 0) winner = inferredWinner;
            const winnerCharId = seatTokenKind(inferredWinner);
            const winnerGender = resolveHumanGender(inferredWinner);
            if (!scenePaused && !store.get().paused) {
                sfx.playVictoryCelebration();
                if (winnerCharId !== 'default') {
                    sfx.playCharacterAction(winnerCharId, winnerGender, 'center_home');
                }
            }
            opts.onTokenHomeCelebration?.(inferredWinner, 'center_home');
            triggerVictoryFireworks(inferredWinner, winnerCharId);
            winAnimationPending = true;
            winAnimationStartMs = Date.now();
        }
    }

    function publish() {
        if (isDemoSandbox) return;
        const rivalry = evaluateRivalryState(tokens, -1, active);
        store.patch({
            progress: [0, 1, 2, 3].map((p) => (active[p] ? percent(tokens, p) : 0)),
            current,
            rivalry,
            grudges: grudges.map((g) => (g ? { ...g } : null)),
        });
    }

    // ---------------------------------------------------------------- timers / tweens (ticker clock + abort-safe)
    let clock = 0;
    const timers: { t: number; cb: () => void }[] = [];
    let pendingTapState: { tok: number; timer: ReturnType<typeof setTimeout>; epoch: number } | null = null;
    function clearPendingTap() {
        if (pendingTapState) {
            clearTimeout(pendingTapState.timer);
            pendingTapState = null;
        }
    }
    const turnAbortCallbacks = new Set<() => void>();
    const bumpTurnEpoch = () => {
        clearPendingTap();
        turnEpoch++;
        const cbs = Array.from(turnAbortCallbacks);
        turnAbortCallbacks.clear();
        for (const cb of cbs) {
            try { cb(); } catch {}
        }
    };
    const delay = (ms: number, abortOnTurnChange = false) => new Promise<void>((res) => {
        let done = false;
        let wallTimer: ReturnType<typeof setTimeout> | null = null;
        const finishDelay = () => {
            if (done) return;
            done = true;
            if (wallTimer !== null) {
                clearTimeout(wallTimer);
                wallTimer = null;
            }
            turnAbortCallbacks.delete(finishDelay);
            res();
        };
        if (abortOnTurnChange) {
            turnAbortCallbacks.add(finishDelay);
        }
        // In online mode (or when tab is hidden/ticker stopped), wall-clock setTimeout prevents permanent freezes
        if (isOnline() || (typeof document !== 'undefined' && document.hidden)) {
            wallTimer = setTimeout(finishDelay, ms);
        } else {
            timers.push({ t: clock + ms, cb: finishDelay });
        }
    });
    const tweens: Tween[] = [];

    // ---------------------------------------------------------------- camera / projection
    let yaw = 0;
    let pitch = store.get().settings.tilt;
    let targetYaw = store.get().settings.rotate ? YAW_FOR[Math.max(0, opts.active.findIndex((a) => a))] : 0;
    yaw = targetYaw;
    let S = 40, OX = 360, OY = 300;
    let lastSig = '';
    let outline = COLORS[current];
    let platesAlpha = 1;
    let moving = false;
    let shakeMag = 0;

    const getPitchRad = () => rad(pitch);

    const P = (x: number, y: number, z = 0) => {
        const bx = x - 7.5, by = y - 7.5;
        const a = rad(yaw), ca = Math.cos(a), sa = Math.sin(a);
        const rx = bx * ca - by * sa;
        const ry = bx * sa + by * ca;
        const el = getPitchRad(), se = Math.sin(el), ce = Math.cos(el);
        const Y = ry * se - z * ce;
        const D = -ry * ce - z * se;
        const k = F / (F + D);
        return { x: OX + rx * k * S, y: OY + Y * k * S, k, d: D };
    };
    const worldToScreen = (wx: number, wy: number, wz = 0) => P(wx, wy, wz);
    const getCenterOfBase = (playerIdx: number) => {
        const safeIdx = ((playerIdx % 4) + 4) % 4;
        return worldToScreen(BASE_CENTER[safeIdx][0], BASE_CENTER[safeIdx][1], 0);
    };

    const invP = (sx: number, sy: number) => {
        const safeS = Math.max(1e-3, S);
        const nx = (sx - OX) / safeS;
        const ny = (sy - OY) / safeS;
        const el = rad(pitch), se = Math.sin(el), ce = Math.cos(el);
        const denom = se * F + ny * ce;
        if (denom <= 1.2) return { x: 7.5, y: 7.5, ok: false };
        const ry = (ny * F) / denom;
        const fPlusD = F - ry * ce;
        if (fPlusD <= 1.2) return { x: 7.5, y: 7.5, ok: false };
        const rx = (nx * fPlusD) / F;
        const a = rad(yaw), ca = Math.cos(a), sa = Math.sin(a);
        const bx = rx * ca + ry * sa;
        const by = -rx * sa + ry * ca;
        return { x: 7.5 + bx, y: 7.5 + by, ok: true };
    };

    // layout rectangles (design units)
    let boardRect = { x: 10, y: 196, w: 700, h: 420 };
    let diceCY = 890, diceSize = 54;
    let diceCX = [260, 460];
    let turnY = 960, chatY = 1000;
    let colX = 20, colW = 680;
    let portraitCenterMaxW = 260;
    let adRect = { x: 20, y: 700, w: 680, h: 160 };

    function fitBoard(scaleMultiplier = 1.0) {
        const el = rad(pitch), se = Math.sin(el), ce = Math.cos(el);
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        for (const [x, y, z] of [[0, 0, 0], [15, 0, 0], [15, 15, 0], [0, 15, 0], [0, 15, -0.7], [15, 15, -0.7]]) {
            const bx = x - 7.5, by = y - 7.5;
            const Y = by * se - z * ce;
            const D = -by * ce - z * se;
            const k = F / (F + D);
            minX = Math.min(minX, bx * k); maxX = Math.max(maxX, bx * k);
            minY = Math.min(minY, Y * k); maxY = Math.max(maxY, Y * k);
        }
        const baseS = Math.min(boardRect.w / (maxX - minX), boardRect.h / (maxY - minY));
        S = baseS * scaleMultiplier;
        OX = boardRect.x + boardRect.w / 2 - ((minX + maxX) / 2) * S;
        OY = boardRect.y - minY * S;
    }

    function layout() {
        const W = stage.designWidth(), H = stage.designHeight();
        const sw = Math.max(1, app.screen.width);
        const sh = Math.max(1, app.screen.height);
        const u = Math.max(0.01, stage.unit());
        syncBgFill(store.get().settings.bg, W, H);
        let adVisible = false;

        const minGap150 = Math.ceil(150 / u);

        let portraitTimerTopPx = 280;
        let wishTopPx = Math.round(sh - 140);
        let landBoardLeftPx = 120;
        let landBoardTopPx = 150;
        let landBoardHPx = 480;

        if (stage.landscape()) {
            const cssU = Math.max(0.65, Math.min(sh / 680, sw / 960));
            const cssToDesign = cssU / u;
            const minLeftGutter = Math.round(52 * cssToDesign);
            const bx = Math.max(minLeftGutter, 58);
            const bw = Math.min(W * 0.54, 760);
            // Board pushed right for left vertical heading & down generously for top nameplates + top-left HUD icons
            boardRect = { x: bx, y: 136, w: bw, h: H - 136 - 56 };
            colX = bx + bw + 32;
            colW = W - colX - 24;

            fitBoard(1.0);

            // 1. Bottom-Right single-row [Music (48)] [Settings (48)] footprint (~118U); anchor 0.75x dice cleanly to its LEFT
            const rightIconsLeftX = W - 122 * cssToDesign;
            const trayGapFromIcons = 14;
            const trayRightEdge = rightIconsLeftX - trayGapFromIcons;
            const availW = Math.max(150, trayRightEdge - colX);

            const baseDiceSize = Math.round(Math.min(82, colW * 0.26) * 0.75);
            diceSize = Math.max(38, Math.min(baseDiceSize, Math.floor(availW / 4.65)));
            const trayW = diceSize * 4.64;
            const trayCenterX = Math.round(trayRightEdge - trayW / 2);

            diceCY = Math.round(H - 14 * cssToDesign - Math.max(diceSize * 0.9, 38 * cssToDesign));
            diceCX = [trayCenterX - diceSize * 1.22, trayCenterX + diceSize * 1.22];

            // 2. Roll hint / turn text positioned cleanly above the bottom-right dice
            turnY = Math.round(diceCY - diceSize * 0.9 - 14);
            chatY = turnY - 26;

            // 3. Measure actual rendered board bounds for left vertical heading & bottom Wish pill alignment
            const c0 = P(0, 0), c1 = P(15, 0), c2 = P(15, 15), c3 = P(0, 15);
            const actualLeft = Math.min(c0.x, c1.x, c2.x, c3.x);
            const actualRight = Math.max(c0.x, c1.x, c2.x, c3.x);
            const actualTop = Math.min(c0.y, c1.y, c2.y, c3.y);
            const rawBottom = Math.max(P(0, 15, -0.7).y, P(15, 15, -0.7).y, c0.y, c1.y, c2.y, c3.y);
            landBoardLeftPx = Math.round(actualLeft * u);
            landBoardTopPx = Math.round(actualTop * u);
            landBoardHPx = Math.max(120, Math.round((rawBottom - actualTop) * u));
            wishTopPx = Math.min(Math.round(sh - 6 - 12 * cssU), Math.round((rawBottom + 28) * u));

            // 4. Policy-compliant Ad Banner on upper-right beneath non-clickable #ai-judge-bar (>=150px clearance from board, nameplates, dice, roll hint, and music/settings buttons)
            const isCompactLand = sh <= 540;
            const targetAdW = isCompactLand ? 176 : 184;
            const targetAdH = isCompactLand ? 328 : 358;
            const topBarBottomDesign = Math.ceil((20 + 30 * cssU + 4) / u);
            const adTop = Math.max(56, topBarBottomDesign);
            const maxAdBottom = Math.round(turnY - 12 - minGap150);
            const adH = Math.max(0, Math.min(targetAdH, maxAdBottom - adTop));
            const plateRight = Math.min(W - 80, boardRect.x + boardRect.w / 2 + 4.5 * S) + 66;
            const boardSafeRight = Math.max(actualRight + 10, plateRight) + minGap150;
            const availAdW = Math.floor(W - 20 - boardSafeRight);
            const adW = Math.min(targetAdW, Math.max(0, availAdW));
            const adX = W - 20 - adW;
            adRect = { x: adX, y: adTop, w: adW, h: adH };
            adVisible = adW >= 120 && adH >= 120;
        } else {
            // Vertical mobile & tablet:
            // - Top 80px edge-to-edge #ad-banner
            // - Non-clickable #ai-judge-bar directly below banner
            // - >=160px clear gap to clickable top nameplates & Timer centered between top two nameplates
            // - Expanded Board filling full mobile width & freed vertical space
            // - Wish pill centered between the bottom two nameplates
            // - Bottom row: 3 icons left (size 38) + Click-to-roll & Dice center + 3 icons right (size 38)
            const frameW = sw;
            const cssU = Math.max(0.65, Math.min(frameW / 420, sh / 740));
            const cssToDesign = cssU / u;
            const sideMarginDesign = 136 * cssToDesign; // 8U + 3*38U + 2*4U = 130U per side + margin
            const centerFreeW = Math.max(150, W - 2 * sideMarginDesign);
            portraitCenterMaxW = Math.max(140, centerFreeW - 8);

            // 1. Dice centered vertically alongside left/right 38U icons (14U + 19U = 33U from bottom)
            diceSize = Math.max(36, Math.min(Math.round(68 * 0.75), Math.round(36 * cssToDesign), Math.floor(centerFreeW / 4.2)));
            const diceSep = Math.round(diceSize * 1.28);
            diceCY = Math.round(H - 33 * cssToDesign);
            diceCX = [Math.round(W / 2 - diceSep), Math.round(W / 2 + diceSep)];

            // 2. Clickable roll hint / turn text positioned cleanly right above the bottom-center dice
            turnY = Math.round(diceCY - diceSize * 0.5 - 14);
            chatY = Math.round(turnY - 24);

            // 3. Top 80px edge-to-edge ad banner (y=0) -> >=160px clear to top nameplates & non-clickable #ai-judge-bar above them
            const adH = Math.round(80 / u);
            const adW = W;
            const adBottomPx = Math.round(adH * u);
            const minGap160 = Math.ceil(160 / u);
            const topHudBarBotDesign = Math.ceil((adBottomPx + 8 + 30 * cssU + 6) / u);
            const minBoardTopFromAd = adH + minGap160 + 42;
            const minBoardTopFromHud = topHudBarBotDesign + 44;
            const baseBoardTop = Math.max(minBoardTopFromAd, minBoardTopFromHud);

            const bottomCtrlTop = H - (14 + 38) * cssToDesign;
            const bottomClickableTop = Math.min(bottomCtrlTop, diceCY - Math.round(diceSize * 0.72), turnY - 12);
            const availBoardH = Math.max(200, Math.floor(bottomClickableTop - 50 - baseBoardTop));

            // Bigger board across vertical mobile & tablet
            const boardW = Math.min(W - 10, 740);
            const maxBoardH = Math.min(Math.round(boardW * 0.96), availBoardH);
            boardRect = { x: Math.round((W - boardW) / 2), y: baseBoardTop, w: boardW, h: maxBoardH };
            colX = 16;
            colW = W - 32;

            fitBoard(1.0);

            // Center board nicely within available vertical space while preserving clean bottom & >=160px top clearances
            const c0 = P(0, 0), c1 = P(15, 0), c2 = P(15, 15), c3 = P(0, 15);
            const rawBottom = Math.max(P(0, 15, -0.7).y, P(15, 15, -0.7).y, c0.y, c1.y, c2.y, c3.y);
            const extraVert = Math.max(0, bottomClickableTop - 50 - rawBottom);
            if (extraVert > 16) {
                const shiftY = Math.round(extraVert * 0.40);
                boardRect.y = baseBoardTop + shiftY;
                fitBoard(1.0);
            }

            // Compute exact final top/bottom nameplate vertical centers for Timer (above board) & Wish (below board)
            const f0 = P(0, 0), f1 = P(15, 0), f2 = P(15, 15), f3 = P(0, 15);
            const finalTop = Math.min(f0.y, f1.y, f2.y, f3.y);
            const finalBottom = Math.max(P(0, 15, -0.7).y, P(15, 15, -0.7).y, f0.y, f1.y, f2.y, f3.y);
            portraitTimerTopPx = Math.round((finalTop - 22) * u);
            wishTopPx = Math.round((finalBottom + 28) * u);

            adRect = { x: 0, y: 0, w: adW, h: adH };
            adVisible = (bottomClickableTop - (baseBoardTop + 48)) >= 180;
        }
        if (!isDemoSandbox) {
            const frameEl = document.getElementById('app-frame');
            frameEl?.style.setProperty('--colx', String(colX));
            frameEl?.style.setProperty('--colw', String(colW));
            frameEl?.style.setProperty('--board-cx', `${Math.round((boardRect.x + boardRect.w / 2) * u)}px`);
            frameEl?.style.setProperty('--land-board-left', `${landBoardLeftPx}px`);
            frameEl?.style.setProperty('--land-board-top', `${landBoardTopPx}px`);
            frameEl?.style.setProperty('--land-board-h', `${landBoardHPx}px`);
            frameEl?.style.setProperty('--portrait-timer-top', `${portraitTimerTopPx}px`);
            frameEl?.style.setProperty('--wish-top', `${wishTopPx}px`);
            store.patch({
                adBannerBound: {
                    x: Math.round(adRect.x * u),
                    y: Math.round(adRect.y * u),
                    w: Math.round(adRect.w * u),
                    h: Math.round(adRect.h * u),
                    visible: adVisible,
                },
            });
        }
        buildUi();
        if (isDemoSandbox) syncDemoHud();
        lastSig = '';
    }

    // ---------------------------------------------------------------- board drawing
    function poly(g: Graphics, pts: [number, number][], z: number, fill: number, alpha = 1, stroke?: { w: number; c: number; a?: number }) {
        const flat: number[] = [];
        for (const [x, y] of pts) {
            const q = P(x, y, z);
            flat.push(q.x, q.y);
        }
        g.poly(flat).fill({ color: fill, alpha });
        if (stroke) g.stroke({ width: stroke.w, color: stroke.c, alpha: stroke.a ?? 1 });
    }
    const sq = (x: number, y: number, w: number, h: number): [number, number][] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

    function drawBoard() {
        const st = store.get().settings;
        const bt = resolveBoardTheme(st.boardTheme);
        bgG.clear();
        drawBackground(bgG, (x, y, z) => P(x, y, z ?? 0), st.bg, S, {
            w: stage.designWidth(),
            h: stage.designHeight(),
            invP,
        });
        drawThemedBoardSurface(boardG, (x, y, z = 0) => P(x, y, z), bt, active, S, outline);
        if (homeCenterTxt && !homeCenterTxt.destroyed) {
            homeCenterTxt.style.fill = bt.homeTextFill;
            homeCenterTxt.style.stroke = { color: bt.homeTextStroke, width: 4 };
        }
    }

    // ---------------------------------------------------------------- tokens
    const views: TokView[][] = [[], [], [], []];
    const seatTokenKind = (p: number): ResolvedTokenKind => {
        const st = store.get();
        return resolveMatchSeatTokenKind(
            st.settings.tokenStyle,
            p,
            isDemoSandbox ? cfgs.map((pl) => !!pl.ai) : st.players.map((pl) => !!pl.ai),
            isDemoSandbox ? 0 : st.gameId,
        );
    };

    const resolveHumanGender = (p: number): 'girl' | 'boy' => {
        const mode = store.get().settings.humanGenderMode;
        if (mode === 'girl' || mode === 'boy') return mode;
        return genderOf(p) === 'female' ? 'girl' : 'boy';
    };

    const paintTokenShadow = (shG: Graphics, _seatIdx: number, kind: ResolvedTokenKind) => {
        shG.clear();
        // Pure neutral dark shadow beneath the token — seat colors remain strictly anchored on the board square
        const rx = kind === 'default' ? 0.38 : 0.44;
        const ry = kind === 'default' ? 0.15 : 0.18;
        shG.ellipse(0, 0, rx, ry).fill({ color: 0x000000, alpha: 0.38 });
    };

    const paintTurnRing = (ringG: Graphics, seatIdx: number, mode: 'classic' | 'custom' | 'flash' | 'pedestal', movable = false) => {
        ringG.clear();
        if (mode === 'flash') {
            ringG.ellipse(0, 0, 0.62, 0.26).stroke({ width: 0.08, color: 0xff2a2a, alpha: 0.96 });
        } else if (mode === 'pedestal') {
            const seatColor = COLORS[seatIdx];
            const brightSeat = mix(seatColor, 0xffffff, 0.44);
            const rx = movable ? 0.60 : 0.54;
            const ry = rx * 0.43;
            ringG.ellipse(0, 0, rx, ry)
                .fill({ color: seatColor, alpha: movable ? 0.38 : 0.30 })
                .stroke({ width: movable ? 0.075 : 0.058, color: brightSeat, alpha: 0.96 });
            ringG.ellipse(0, 0, rx * 0.72, ry * 0.72)
                .stroke({ width: 0.03, color: shade(seatColor, 0.42), alpha: 0.78 });
        } else if (mode === 'custom') {
            const seatColor = COLORS[seatIdx];
            const brightSeat = mix(seatColor, 0xffffff, 0.38);
            const rx = movable ? 0.68 : 0.58;
            const ry = rx * 0.44;
            // Seat-colored diamond/square tile marker staying anchored ON THE SQUARE (never carried by tokens!)
            ringG.poly([-rx, 0, 0, -ry, rx, 0, 0, ry]).fill({ color: seatColor, alpha: movable ? 0.30 : 0.22 });
            ringG.poly([-rx * 0.84, 0, 0, -ry * 0.84, rx * 0.84, 0, 0, ry * 0.84])
                .fill({ color: seatColor, alpha: movable ? 0.42 : 0.30 })
                .stroke({ width: movable ? 0.08 : 0.055, color: brightSeat, alpha: movable ? 0.98 : 0.86 });
        } else {
            const seatColor = COLORS[seatIdx];
            ringG.ellipse(0, 0, 0.62, 0.26)
                .fill({ color: seatColor, alpha: 0.26 })
                .stroke({ width: 0.08, color: 0xffffff, alpha: 0.95 });
        }
        ringG.tint = 0xffffff;
    };

    let lastRenderedTokenSig = '';

    /**
     * Canonical world-plane path direction [wx, wy] for token in every state:
     * - Base Yard (pos < 0): face from pawn base slot toward seat entry tile (path[0])
     * - Moving Tween: follow segment (with smooth corner blend near tile completion) or send-home return vector
     * - Entering / Inside Center Home: face inward toward center hub [7.5, 7.5]
     * - Track & Home Stretch: current tile -> next tile
     */
    const computeTokenWorldDir = (
        seatP: number,
        posR: number,
        tokIdx: number,
        tw: Tween | null,
    ): [number, number] => {
        if (tw && tw.pts.length > tw.seg + 1) {
            const aPt = tw.pts[tw.seg];
            const bPt = tw.pts[tw.seg + 1];
            const dx = bPt[0] - aPt[0];
            const dy = bPt[1] - aPt[1];
            const dLen = Math.hypot(dx, dy);
            if (dLen > 1e-4) {
                let wx = dx / dLen;
                let wy = dy / dLen;
                // Smoothly turn across corners near segment completion so 90°/72° turns don't snap
                if (tw.pts.length > tw.seg + 2 && tw.u > 0.65) {
                    const cPt = tw.pts[tw.seg + 2];
                    const ndx = cPt[0] - bPt[0];
                    const ndy = cPt[1] - bPt[1];
                    const ndLen = Math.hypot(ndx, ndy);
                    if (ndLen > 1e-4) {
                        const blend = Math.min(1, Math.max(0, (tw.u - 0.65) / 0.35));
                        const ang0 = Math.atan2(wy, wx);
                        const ang1 = Math.atan2(ndy / ndLen, ndx / ndLen);
                        const diff = Math.atan2(Math.sin(ang1 - ang0), Math.cos(ang1 - ang0));
                        const ang = ang0 + diff * blend;
                        wx = Math.cos(ang);
                        wy = Math.sin(ang);
                    }
                }
                return [wx, wy];
            }
        }
        if (posR < 0) {
            const from = boardPos(seatP, IN_BASE, tokIdx);
            const to = boardPos(seatP, 0, tokIdx);
            const dx = to[0] - from[0];
            const dy = to[1] - from[1];
            const len = Math.hypot(dx, dy);
            if (len > 1e-4) return [dx / len, dy / len];
        } else if (posR >= HOME - 1) {
            const from = boardPos(seatP, posR, tokIdx);
            const dx = 7.5 - from[0];
            const dy = 7.5 - from[1];
            const len = Math.hypot(dx, dy);
            if (len > 1e-4) return [dx / len, dy / len];
        }
        return getTokenPathWorldDir(seatP, posR, tokIdx);
    };

    const projectTokenScreenFacing = (
        worldX: number,
        worldY: number,
        wx: number,
        wy: number,
    ): { dirX: number; dirY: number; facingRad: number } => {
        const pDir0 = P(worldX, worldY, 0);
        const pDir1 = P(worldX + wx * 0.35, worldY + wy * 0.35, 0);
        const scrDx = pDir1.x - pDir0.x;
        const scrDy = pDir1.y - pDir0.y;
        const scrLen = Math.hypot(scrDx, scrDy) || 1;
        const dirX = scrDx / scrLen;
        const dirY = scrDy / scrLen;
        return { dirX, dirY, facingRad: Math.atan2(dirY, dirX) };
    };

    for (let p = 0; p < 4; p++) {
        const tokenUrl = TOKEN_URLS_BY_PLAYER[p];
        const initKind = seatTokenKind(p);
        const initRingMode: 'classic' | 'custom' = initKind === 'default' ? 'classic' : 'custom';
        for (let t = 0; t < 4; t++) {
            const c = new Container();
            const fxG = new Graphics();
            fxG.eventMode = 'none';
            const body = new Graphics();
            drawPawn(body, COLORS[p]);
            const charSprite = new Sprite(Texture.EMPTY);
            charSprite.anchor.set(0.5, 0.94);
            charSprite.eventMode = 'none';
            charSprite.visible = false;
            c.addChild(fxG, body, charSprite);
            c.eventMode = 'static';
            c.cursor = 'pointer';
            c.interactiveChildren = false; // hitArea receives taps directly without child interception
            c.hitArea = new Circle(0, getTokenVisualCenterNorm(initKind), 0.62);
            const shadow = new Graphics();
            paintTokenShadow(shadow, p, initKind);
            const ring = new Graphics();
            paintTurnRing(ring, p, initRingMode, false);
            ring.visible = false;
            const arrowG = new Graphics();
            arrowG.eventMode = 'none';
            arrowG.visible = false;
            const badgeC = new Container();
            badgeC.eventMode = 'none';
            badgeC.interactiveChildren = false;
            badgeC.visible = false;
            const badgeBg = new Graphics();
            const badgeTxt = new Text({
                text: '×2',
                style: {
                    fontFamily: 'Arial Black, Impact, system-ui, sans-serif',
                    fontSize: 12,
                    fontWeight: '900',
                    fill: 0xffffff,
                    stroke: { color: 0x0f172a, width: 2.5 },
                },
            });
            badgeTxt.anchor.set(0.5);
            badgeC.addChild(badgeBg, badgeTxt);
            const [bx, by] = boardPos(p, IN_BASE, t);
            const [initWx, initWy] = computeTokenWorldDir(p, tokens[p][t], t, null);
            const initProj = projectTokenScreenFacing(bx, by, initWx, initWy);
            const v: TokView = {
                p,
                t,
                c,
                body,
                fxG,
                charSprite,
                shadow,
                ring,
                arrowG,
                badgeC,
                badgeBg,
                badgeTxt,
                collapsed: false,
                badgeCount: 1,
                crowdScale: 1,
                vx: bx,
                vy: by,
                vz: 0,
                renderX: bx,
                renderY: by,
                prevRenderX: bx,
                prevRenderY: by,
                travelPhase: Math.random() * 6,
                speedNorm: 0,
                facingRad: initProj.facingRad,
                dirX: initProj.dirX,
                dirY: initProj.dirY,
                worldDirX: initWx,
                worldDirY: initWy,
                burnoutPhase: 'none',
                burnoutStartedAt: 0,
                burnoutRevDurationMs: 450,
                burnoutEmitAccumMs: 0,
                skidLean: 0,
                celebrateUntil: 0,
                tween: null,
                movable: false,
                flash: 0,
                ringMode: initRingMode,
                phase: Math.random() * 6,
            };

            const attachSprite = (tex: any) => {
                if (dead || c.destroyed || !tex) return;
                const natW = (tex.source as any)?.naturalWidth || tex.width || 200;
                if (!natW || isNaN(natW) || natW <= 0) return;

                if (v.sprite && !v.sprite.destroyed) {
                    v.sprite.texture = tex;
                    return;
                }
                const sp = new Sprite(tex);
                sp.anchor.set(0.5, 0.94);
                const targetW = 0.78;
                const scale = targetW / natW;
                sp.scale.set(scale, scale);
                sp.eventMode = 'none';
                if (seatTokenKind(p) === 'default') {
                    body.visible = false;
                    sp.visible = true;
                } else {
                    sp.visible = false;
                    body.visible = true;
                }
                c.addChild(sp);
                v.sprite = sp;
            };

            const cached = getCachedPawnTexture(tokenUrl);
            if (cached) {
                attachSprite(cached);
            } else {
                void loadPawnTexture(tokenUrl).then((tex) => {
                    attachSprite(tex);
                }).catch(() => {
                    // Fallback to body Graphics
                });
            }

            c.visible = shadow.visible = active[p];
            c.on('pointertap', (ev) => onTokenTap(resolveTappedPlayerToken(v, ev)));
            shadowLayer.addChild(shadow, ring);
            tokenLayer.addChild(c, badgeC, arrowG);
            views[p].push(v);
        }
    }

    const MAX_BURNOUT_PARTICLES = 90;
    const burnoutParticles: BurnoutParticle[] = [];
    const SMOKE_COLORS = [0xe5e7eb, 0xd1d5db, 0x9ca3af, 0xf3f4f6];
    const SPARK_COLORS = [0xff8c00, 0xfacc15, 0xff4500, 0xfdba74];
    const DUST_COLORS = [0xf1f5f9, 0xe2e8f0, 0xcbd5e1];

    function spawnBurnoutParticle(pt: BurnoutParticle) {
        while (burnoutParticles.length >= MAX_BURNOUT_PARTICLES) {
            burnoutParticles.shift();
        }
        burnoutParticles.push(pt);
    }

    function emitRevBurnoutPuff(v: TokView, revProg: number) {
        const bx = -v.worldDirX;
        const by = -v.worldDirY;
        const px = -by;
        const py = bx;
        const smokeCount = revProg > 0.45 ? 3 : 2;
        for (let k = 0; k < smokeCount; k++) {
            const spread = (Math.random() - 0.5) * 0.48;
            const speed = 1.4 + revProg * 1.9 + Math.random() * 0.9;
            spawnBurnoutParticle({
                x: v.renderX + bx * (0.22 + Math.random() * 0.14) + px * spread * 0.45,
                y: v.renderY + by * (0.22 + Math.random() * 0.14) + py * spread * 0.45,
                z: 0.06 + Math.random() * 0.08,
                vx: bx * speed + px * spread * 1.4,
                vy: by * speed + py * spread * 1.4,
                vz: 0.45 + Math.random() * 0.65,
                r: 0.14 + revProg * 0.09 + Math.random() * 0.07,
                grow: 0.42 + revProg * 0.35,
                life: 0,
                maxLife: 420 + Math.random() * 240,
                color: SMOKE_COLORS[Math.floor(Math.random() * SMOKE_COLORS.length)],
                alpha: 0.52 + revProg * 0.24,
                kind: 'smoke',
            });
        }
        if (Math.random() < 0.55 + revProg * 0.35) {
            const spSpread = (Math.random() - 0.5) * 0.7;
            const spSpeed = 2.6 + Math.random() * 2.2;
            spawnBurnoutParticle({
                x: v.renderX + bx * 0.2 + px * spSpread * 0.3,
                y: v.renderY + by * 0.2 + py * spSpread * 0.3,
                z: 0.05 + Math.random() * 0.06,
                vx: bx * spSpeed + px * spSpread * 1.6,
                vy: by * spSpeed + py * spSpread * 1.6,
                vz: 0.7 + Math.random() * 0.9,
                r: 0.055 + Math.random() * 0.035,
                grow: -0.05,
                life: 0,
                maxLife: 180 + Math.random() * 140,
                color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
                alpha: 0.95,
                kind: 'spark',
            });
        }
    }

    function emitSkidTrail(v: TokView, heavy: boolean) {
        const bx = -v.worldDirX;
        const by = -v.worldDirY;
        const px = -by;
        const py = bx;
        const spread = (Math.random() - 0.5) * (heavy ? 0.34 : 0.24);
        if (heavy) {
            spawnBurnoutParticle({
                x: v.renderX + bx * 0.2 + px * spread * 0.4,
                y: v.renderY + by * 0.2 + py * spread * 0.4,
                z: 0.05 + Math.random() * 0.05,
                vx: bx * (1.1 + Math.random() * 0.8) + px * spread,
                vy: by * (1.1 + Math.random() * 0.8) + py * spread,
                vz: 0.35 + Math.random() * 0.45,
                r: 0.14 + Math.random() * 0.08,
                grow: 0.36,
                life: 0,
                maxLife: 340 + Math.random() * 180,
                color: SMOKE_COLORS[Math.floor(Math.random() * SMOKE_COLORS.length)],
                alpha: 0.52,
                kind: 'smoke',
            });
            if (Math.random() < 0.35) {
                spawnBurnoutParticle({
                    x: v.renderX + bx * 0.18,
                    y: v.renderY + by * 0.18,
                    z: 0.04,
                    vx: bx * 2.2 + px * spread * 1.8,
                    vy: by * 2.2 + py * spread * 1.8,
                    vz: 0.55,
                    r: 0.045,
                    grow: -0.04,
                    life: 0,
                    maxLife: 160,
                    color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
                    alpha: 0.9,
                    kind: 'spark',
                });
            }
        } else {
            spawnBurnoutParticle({
                x: v.renderX + bx * 0.18 + px * spread * 0.35,
                y: v.renderY + by * 0.18 + py * spread * 0.35,
                z: 0.03,
                vx: bx * (0.45 + Math.random() * 0.35) + px * spread * 0.8,
                vy: by * (0.45 + Math.random() * 0.35) + py * spread * 0.8,
                vz: 0.18 + Math.random() * 0.2,
                r: 0.085 + Math.random() * 0.045,
                grow: 0.18,
                life: 0,
                maxLife: 240 + Math.random() * 120,
                color: DUST_COLORS[Math.floor(Math.random() * DUST_COLORS.length)],
                alpha: 0.34,
                kind: 'dust',
            });
        }
    }

    function emitBrakeBurst(v: TokView) {
        const count = 11;
        for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
            const spd = 1.0 + Math.random() * 1.25;
            spawnBurnoutParticle({
                x: v.renderX + Math.cos(ang) * 0.14 + v.worldDirX * 0.16,
                y: v.renderY + Math.sin(ang) * 0.14 + v.worldDirY * 0.16,
                z: 0.05 + Math.random() * 0.05,
                vx: Math.cos(ang) * spd + v.worldDirX * 0.55,
                vy: Math.sin(ang) * spd + v.worldDirY * 0.55,
                vz: 0.38 + Math.random() * 0.42,
                r: 0.12 + Math.random() * 0.07,
                grow: 0.34,
                life: 0,
                maxLife: 320 + Math.random() * 160,
                color: SMOKE_COLORS[Math.floor(Math.random() * SMOKE_COLORS.length)],
                alpha: 0.54,
                kind: 'smoke',
            });
        }
    }

    function clearBurnoutEffects() {
        burnoutParticles.length = 0;
        if (burnoutLayer && !burnoutLayer.destroyed) {
            burnoutLayer.clear();
        }
        for (const row of views) {
            for (const v of row) {
                v.burnoutPhase = 'none';
                v.burnoutEmitAccumMs = 0;
                v.skidLean = 0;
                if (v.c && !v.c.destroyed) {
                    v.c.rotation = 0;
                    if (v.c.skew) v.c.skew.set(0, 0);
                }
            }
        }
    }

    function updateBurnoutParticles(dt: number, nowMs: number) {
        if (!burnoutLayer || burnoutLayer.destroyed) return;
        burnoutLayer.clear();
        const dtSec = Math.max(0.001, dt / 1000);

        for (let p = 0; p < 4; p++) {
            if (!active[p]) continue;
            if (seatTokenKind(p) !== 'default') continue;
            for (const v of views[p]) {
                if (v.burnoutPhase === 'rev') {
                    const revProg = Math.min(1, Math.max(0, (nowMs - v.burnoutStartedAt) / Math.max(1, v.burnoutRevDurationMs)));
                    const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.048);
                    const ringR = 0.52 + 0.13 * revProg + 0.07 * pulse;
                    const ringPts: number[] = [];
                    for (let k = 0; k < 14; k++) {
                        const a = (k / 14) * Math.PI * 2;
                        const gp = P(v.renderX + Math.cos(a) * ringR, v.renderY + Math.sin(a) * ringR, 0.015);
                        ringPts.push(gp.x, gp.y);
                    }
                    burnoutLayer
                        .poly(ringPts)
                        .fill({ color: 0xff7a00, alpha: 0.16 + 0.20 * revProg })
                        .stroke({ width: Math.max(2, S * 0.095), color: pulse > 0.45 ? 0xfbbf24 : 0xff6b00, alpha: 0.62 + 0.34 * revProg });

                    v.burnoutEmitAccumMs += dt;
                    if (v.burnoutEmitAccumMs >= 32) {
                        v.burnoutEmitAccumMs = 0;
                        emitRevBurnoutPuff(v, revProg);
                    }
                } else if (v.tween && v.tween.mode === 'skid') {
                    const heavy = !!v.tween.isBurnoutSprint;
                    v.burnoutEmitAccumMs += dt;
                    const interval = heavy ? 22 : 52;
                    if (v.burnoutEmitAccumMs >= interval) {
                        v.burnoutEmitAccumMs = 0;
                        emitSkidTrail(v, heavy);
                    }
                }
            }
        }

        for (let i = burnoutParticles.length - 1; i >= 0; i--) {
            const pt = burnoutParticles[i];
            pt.life += dt;
            if (pt.life >= pt.maxLife) {
                burnoutParticles.splice(i, 1);
                continue;
            }
            const drag = pt.kind === 'spark' ? 0.90 : 0.94;
            const dragPow = Math.pow(drag, dt / 16.67);
            pt.vx *= dragPow;
            pt.vy *= dragPow;
            if (pt.kind === 'spark') pt.vz -= 2.4 * dtSec;
            pt.x += pt.vx * dtSec;
            pt.y += pt.vy * dtSec;
            pt.z = Math.max(0.01, pt.z + pt.vz * dtSec);

            const age = pt.life / pt.maxLife;
            const curR = Math.max(0.015, pt.r + pt.grow * age);
            const fade = pt.kind === 'spark' ? (1 - age) : Math.pow(1 - age, 1.25);
            const pr = P(pt.x, pt.y, pt.z);
            const screenR = Math.max(1.2, curR * S * pr.k);
            burnoutLayer.circle(pr.x, pr.y, screenR).fill({ color: pt.color, alpha: pt.alpha * fade });
        }
    }

    function tween(
        tok: TokView,
        pts: [number, number][],
        stepMs: number,
        hop: number,
        expectedEpoch?: number,
        mode: LocomotionMode = 'hop',
        isBurnoutSprint = false,
    ): Promise<void> {
        return new Promise<void>((res) => {
            if (dead || pts.length < 2 || (typeof document !== 'undefined' && document.hidden) || (expectedEpoch !== undefined && isOnline() && turnEpoch !== expectedEpoch)) {
                const lastPt = pts[pts.length - 1];
                if (lastPt) {
                    tok.vx = lastPt[0];
                    tok.vy = lastPt[1];
                }
                tok.vz = 0;
                tok.tween = null;
                res();
                return;
            }
            let settled = false;
            let safetyTimer: ReturnType<typeof setTimeout> | null = null;
            const finishTween = () => {
                if (settled) return;
                settled = true;
                if (safetyTimer !== null) {
                    clearTimeout(safetyTimer);
                    safetyTimer = null;
                }
                turnAbortCallbacks.delete(abortFinish);
                const idx = tweens.indexOf(tw);
                if (idx !== -1) tweens.splice(idx, 1);
                tok.tween = null;
                res();
            };
            const abortFinish = () => {
                const lastPt = pts[pts.length - 1];
                if (lastPt) {
                    tok.vx = lastPt[0];
                    tok.vy = lastPt[1];
                }
                tok.vz = 0;
                finishTween();
            };
            const tw: Tween = { tok, pts, seg: 0, u: 0, stepMs, hop, mode, isBurnoutSprint, lastSfxSeg: -1, done: finishTween };
            tok.tween = tw;
            tweens.push(tw);
            if (isOnline()) {
                turnAbortCallbacks.add(abortFinish);
                // Wall-clock cap ensures tween never freezes if browser throttles/pauses requestAnimationFrame
                const maxMs = Math.max(400, (pts.length - 1) * stepMs + 600);
                safetyTimer = setTimeout(abortFinish, maxMs);
            }
        });
    }

    function updateTweens(dt: number) {
        for (let i = tweens.length - 1; i >= 0; i--) {
            const tw = tweens[i];
            const totalSegs = Math.max(1, tw.pts.length - 1);
            const approxU = Math.min(1, (tw.seg + Math.min(1, tw.u)) / totalSegs);
            const sprintMult = tw.isBurnoutSprint
                ? (approxU > 0.85 ? 0.78 + (1 - approxU) * 3.0 : 0.95 + Math.sin(approxU * Math.PI) * 0.55)
                : 1.0;
            tw.u += (dt * sprintMult) / tw.stepMs;
            while (tw.u >= 1 && tw.seg < tw.pts.length - 2) {
                tw.u -= 1;
                tw.seg++;
            }
            const kind = seatTokenKind(tw.tok.p);
            if (kind !== 'default' && tw.seg !== tw.lastSfxSeg) {
                tw.lastSfxSeg = tw.seg;
                sfx.playTokenStepSfx(kind, tw.seg, totalSegs);
            }
            const last = tw.seg >= tw.pts.length - 2 && tw.u >= 1;
            const u = Math.min(1, tw.u);
            const a = tw.pts[tw.seg], b = tw.pts[tw.seg + 1];
            const baseX = a[0] + (b[0] - a[0]) * u;
            const baseY = a[1] + (b[1] - a[1]) * u;
            const totalU = Math.min(1, (tw.seg + u) / totalSegs);

            if (tw.mode === 'skid') {
                // Grounded smooth glide from square to square along the 4-way path with zero vertical jump
                tw.tok.vx = baseX;
                tw.tok.vy = baseY;
                tw.tok.vz = 0;
            } else if (tw.mode === 'slither') {
                // Grounded sinusoidal S-wave path glide along the board surface with zero vertical jump
                const sdx = b[0] - a[0];
                const sdy = b[1] - a[1];
                const len = Math.hypot(sdx, sdy) || 1;
                const perpX = -sdy / len;
                const perpY = sdx / len;
                const env = Math.sin(Math.min(1, totalU * 5) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - totalU) * 5) * Math.PI * 0.5);
                const wave = Math.sin(totalU * totalSegs * Math.PI * 2) * 0.14 * env;
                tw.tok.vx = baseX + perpX * wave;
                tw.tok.vy = baseY + perpY * wave;
                tw.tok.vz = 0;
            } else if (tw.mode === 'fly') {
                // Sustained aerial soar over intermediate squares, landing cleanly at destination
                const env = Math.pow(Math.sin(Math.PI * totalU), 0.58);
                const cruise = Math.min(1, totalU * 4) * Math.min(1, (1 - totalU) * 4);
                const hoverWave = Math.sin(totalU * totalSegs * Math.PI) * 0.04 * cruise;
                tw.tok.vx = baseX;
                tw.tok.vy = baseY;
                tw.tok.vz = tw.hop * env + hoverWave;
            } else if (tw.mode === 'swing') {
                // Spider-Man acrobatic web-swing: 1 wide arc for short moves, 2 sweeping skyscraper arcs for long moves
                const swings = totalSegs >= 5 ? 2 : 1;
                const arc = Math.abs(Math.sin(Math.PI * totalU * swings));
                const dip = swings === 2 && totalU > 0.35 && totalU < 0.65 ? 0.28 : 0;
                tw.tok.vx = baseX;
                tw.tok.vy = baseY;
                tw.tok.vz = tw.hop * Math.max(dip, Math.pow(arc, 0.72));
            } else if (tw.mode === 'leap') {
                // Hulk heavy stomp on 1-step moves, single towering Gamma Smash leap on multi-step moves
                if (totalSegs <= 1) {
                    tw.tok.vx = baseX;
                    tw.tok.vy = baseY;
                    tw.tok.vz = Math.sin(Math.PI * u) * 0.24;
                } else {
                    const leapArc = Math.pow(Math.sin(Math.PI * totalU), 0.64);
                    tw.tok.vx = baseX;
                    tw.tok.vy = baseY;
                    tw.tok.vz = tw.hop * leapArc;
                }
            } else if (tw.mode === 'walk') {
                // Smooth grounded sprint/walk with zero tile-by-tile hop on track
                tw.tok.vx = baseX;
                tw.tok.vy = baseY;
                tw.tok.vz = Math.sin(Math.PI * u) * tw.hop;
            } else {
                // True jumping/hopping arc per step (frog, kangaroo, climber, gymnast)
                tw.tok.vx = baseX;
                tw.tok.vy = baseY;
                tw.tok.vz = Math.sin(Math.PI * u) * tw.hop;
            }

            if (last) {
                tw.tok.tween = null;
                tweens.splice(i, 1);
                tw.done();
            }
        }
    }

    function updateTokens(now: number, dt: number) {
        const stSnap = store.get();
        const stSettings = stSnap.settings;
        const aiSig = stSnap.players.map((pl) => (pl.ai ? '1' : '0')).join('');
        const tokenSig = `${stSettings.tokenStyle}|${stSettings.humanGenderMode}|${stSnap.gameId}|${aiSig}`;
        const styleSwitched = tokenSig !== lastRenderedTokenSig;
        if (styleSwitched) lastRenderedTokenSig = tokenSig;

        // Screen-aligned staggered stacking offsets & overcrowded multi-seat collapsing
        const groups = new Map<string, TokView[]>();
        for (let p = 0; p < 4; p++) {
            if (!active[p]) continue;
            for (const v of views[p]) {
                v.collapsed = false;
                v.badgeCount = 1;
                v.crowdScale = 1;
                if (v.tween) continue;
                const [x, y] = boardPos(p, tokens[p][v.t], v.t);
                v.vx = x;
                v.vy = y;
                v.vz = 0;
                if (tokens[p][v.t] >= 0 && tokens[p][v.t] < HOME) {
                    const key = `${Math.round(x * 10)},${Math.round(y * 10)}`;
                    const arr = groups.get(key) || [];
                    arr.push(v);
                    groups.set(key, arr);
                }
            }
        }
        interface SlotAssignment {
            worldOffX: number;
            worldOffY: number;
            scale: number;
            collapsed: boolean;
            badgeCount: number;
            groupVisibleCount: number;
        }
        const slotMap = new Map<TokView, SlotAssignment>();
        groups.forEach((arr) => {
            if (arr.length <= 1) return;
            const slots = computeCrowdedSquareSlots(
                arr.map((v) => ({ seat: v.p, tok: v.t, movable: v.movable })),
                current,
                yaw,
            );
            let groupVisibleCount = 0;
            for (const s of slots) if (!s.collapsed) groupVisibleCount++;
            arr.forEach((v, i) => {
                const s = slots[i];
                slotMap.set(v, {
                    worldOffX: s.worldOffX,
                    worldOffY: s.worldOffY,
                    scale: s.scale,
                    collapsed: s.collapsed,
                    badgeCount: s.badgeCount,
                    groupVisibleCount,
                });
            });
        });

        const dtSec = Math.max(0.001, dt / 1000);
        const timeSec = now / 1000;
        const settleRate = 1 - Math.exp(-12 * dtSec);

        for (let p = 0; p < 4; p++) {
            if (!active[p]) {
                for (const v of views[p]) {
                    v.c.visible = false;
                    v.shadow.visible = false;
                    v.ring.visible = false;
                    v.arrowG.visible = false;
                    v.badgeC.visible = false;
                }
                continue;
            }
            const seatKind = seatTokenKind(p);
            const seatGender = resolveHumanGender(p);
            const seatIsHuman = isHumanTokenKind(seatKind);
            const hitCenterY = getTokenVisualCenterNorm(seatKind);

            for (const v of views[p]) {
                const slot = !v.tween ? slotMap.get(v) : undefined;
                v.collapsed = !!slot?.collapsed;
                v.badgeCount = slot ? slot.badgeCount : 1;
                const crowd = slot ? slot.scale : 1;
                v.crowdScale = crowd;
                const targetX = v.vx + (slot ? slot.worldOffX : 0);
                const targetY = v.vy + (slot ? slot.worldOffY : 0);

                if (v.tween) {
                    v.renderX = targetX;
                    v.renderY = targetY;
                } else {
                    // Smoothly walk/settle into staggered offset positions so animals/humans step rather than snap!
                    v.renderX += (targetX - v.renderX) * settleRate;
                    v.renderY += (targetY - v.renderY) * settleRate;
                }

                const dxWorld = v.renderX - v.prevRenderX;
                const dyWorld = v.renderY - v.prevRenderY;
                const distWorld = Math.hypot(dxWorld, dyWorld);
                v.prevRenderX = v.renderX;
                v.prevRenderY = v.renderY;

                const instSpeed = Math.min(1, (distWorld / dtSec) / 3.2);
                v.speedNorm += (instSpeed - v.speedNorm) * Math.min(1, dtSec * 14);
                if (v.speedNorm > 0.04) {
                    v.travelPhase += dtSec * (7.5 + v.speedNorm * 8.5);
                }

                // Always compute 3D-tilted & rotated screen-space forward direction (dirX, dirY)
                const [wx, wy] = computeTokenWorldDir(p, tokens[p][v.t], v.t, v.tween);
                v.worldDirX = wx;
                v.worldDirY = wy;
                const projDir = projectTokenScreenFacing(v.renderX, v.renderY, wx, wy);
                v.dirX = projDir.dirX;
                v.dirY = projDir.dirY;

                const targetFacingRad = projDir.facingRad;
                const angDiff = Math.atan2(Math.sin(targetFacingRad - v.facingRad), Math.cos(targetFacingRad - v.facingRad));
                if (styleSwitched) {
                    v.facingRad = targetFacingRad;
                } else {
                    const turnLerp = Math.min(1, dtSec * (moving ? 22 : 16));
                    v.facingRad = Math.atan2(
                        Math.sin(v.facingRad + angDiff * turnLerp),
                        Math.cos(v.facingRad + angDiff * turnLerp),
                    );
                }

                if (v.collapsed) {
                    v.c.visible = false;
                    v.shadow.visible = false;
                    v.ring.visible = false;
                    v.arrowG.visible = false;
                    v.badgeC.visible = false;
                    continue;
                }
                v.c.visible = true;
                v.shadow.visible = true;

                // Tighten hitArea on crowded squares so front pawns don't capture back-token clicks
                if (v.c.hitArea instanceof Circle) {
                    v.c.hitArea.y = hitCenterY;
                    v.c.hitArea.radius = crowd < 1 ? 0.44 : 0.60;
                }

                const pr = P(v.renderX, v.renderY, v.vz);
                const gr = P(v.renderX, v.renderY, 0);
                const isCustom = seatKind !== 'default';
                const isCelebrating = v.celebrateUntil > now;
                const celebratePhase = isCelebrating ? Math.min(1, 1 - (v.celebrateUntil - now) / 1100) : 0;
                const isMovingTok = !!v.tween || v.speedNorm > 0.06;
                const loco = getTokenLocomotion(seatKind);

                if (styleSwitched) {
                    paintTokenShadow(v.shadow, p, seatKind);
                    if (isCustom) {
                        if (v.sprite && !v.sprite.destroyed) v.sprite.visible = false;
                    } else if (v.sprite && !v.sprite.destroyed) {
                        v.sprite.visible = true;
                        v.body.visible = false;
                        v.charSprite.visible = false;
                        v.fxG.clear();
                    } else {
                        drawPawn(v.body, COLORS[p]);
                        v.body.visible = true;
                        v.charSprite.visible = false;
                        v.fxG.clear();
                    }
                }

                if (isCustom) {
                    // Use true 360° articulated 3D token rig on the board so every hero, human, and animal
                    // rotates seamlessly along its path direction in 3D space!
                    v.charSprite.visible = false;
                    v.body.visible = true;
                    v.fxG.clear();
                    const ux = Math.cos(v.facingRad);
                    const uy = Math.sin(v.facingRad);

                    if (seatKind === 'hero_iron' && (isMovingTok || isCelebrating || v.vz > 0.04)) {
                        const flame = 0.24 + (isMovingTok ? 0.28 : 0.1) + Math.abs(Math.sin(timeSec * 26)) * 0.12;
                        v.fxG.moveTo(-ux * 0.14, -0.30 - uy * 0.10)
                            .lineTo(-ux * (0.34 + flame), -0.14 - uy * (0.16 + flame * 0.45))
                            .stroke({ width: 0.11, color: 0x38bdf8, alpha: 0.88, cap: 'round' });
                        v.fxG.circle(-ux * 0.14, -0.30 - uy * 0.10, 0.09).fill({ color: 0xfef08a, alpha: 0.9 });
                    } else if (seatKind === 'hero_thor' && (isMovingTok || isCelebrating)) {
                        const boltAng = Math.floor(timeSec * 14) * 1.1;
                        v.fxG.moveTo(ux * 0.12, -1.22 + uy * 0.08)
                            .lineTo(ux * 0.22 + Math.cos(boltAng) * 0.34, -0.95 + Math.sin(boltAng) * 0.16)
                            .lineTo(ux * 0.18 + Math.cos(boltAng + 1.2) * 0.24, -0.68)
                            .stroke({ width: 0.055, color: 0x67e8f9, alpha: 0.92, cap: 'round' });
                    } else if (seatKind === 'hero_strange' || seatKind === 'hero_scarlet') {
                        const magicCol = seatKind === 'hero_strange' ? 0xfbbf24 : 0xf43f5e;
                        const ringA = isMovingTok || isCelebrating ? 0.85 : 0.38;
                        v.fxG.ellipse(0, 0.02, 0.62, 0.26).stroke({ width: 0.048, color: magicCol, alpha: ringA });
                        if (isMovingTok || isCelebrating) {
                            const orbX = -ux * 0.36;
                            const orbY = -0.58 - uy * 0.18;
                            v.fxG.circle(orbX, orbY, 0.11).fill({ color: magicCol, alpha: 0.62 });
                        }
                    } else if (seatKind === 'hero_spidey' && (isMovingTok || v.vz > 0.05)) {
                        const handX = ux * 0.22;
                        const handY = -0.92 + uy * 0.08;
                        const anchorX = ux * 0.92;
                        const anchorY = -2.95 + uy * 0.22;
                        v.fxG.moveTo(handX, handY).lineTo(anchorX, anchorY).stroke({ width: 0.042, color: 0xffffff, alpha: 0.92, cap: 'round' });
                        v.fxG.circle(handX, handY, 0.055).fill({ color: 0xe2e8f0, alpha: 0.9 });
                    } else if (seatKind === 'hero_hulk' && isMovingTok && v.vz < 0.08) {
                        v.fxG.ellipse(0, 0.02, 0.72, 0.28).stroke({ width: 0.065, color: 0x4ade80, alpha: 0.72 });
                    } else if (seatKind === 'ninja' && isMovingTok) {
                        const puff = 0.5 + 0.5 * Math.sin(timeSec * 18 + v.phase);
                        v.fxG.circle(-ux * (0.28 + puff * 0.22), -0.18 - uy * 0.14, 0.13 + puff * 0.06).fill({ color: 0x94a3b8, alpha: 0.42 });
                        v.fxG.circle(-ux * (0.45 + puff * 0.18), -0.26 - uy * 0.18, 0.10).fill({ color: 0x64748b, alpha: 0.28 });
                    } else if (seatKind === 'model' && (isMovingTok || isCelebrating)) {
                        const flashPhase = (timeSec * 3.5 + v.phase) % 1;
                        if (flashPhase < 0.22) {
                            v.fxG.circle(ux * 0.48, -0.98 + uy * 0.15, 0.14).fill({ color: 0xfef08a, alpha: 0.75 });
                        }
                    }

                    if (isCelebrating) {
                        v.fxG.circle(0, -0.78, 0.62).stroke({ width: 0.045, color: 0xfacc15, alpha: 0.78 });
                    }

                    drawToken3D(v.body, seatKind, COLORS[p], {
                        timeSec,
                        travelPhase: v.travelPhase,
                        speedNorm: v.speedNorm,
                        hopZ: v.vz,
                        facingRad: v.facingRad,
                        gender: seatGender,
                        animState: isCelebrating ? 'celebrate' : (isMovingTok ? 'move' : 'idle'),
                        celebratePhase,
                    });
                }

                const bounce = v.movable && loco.movableBounce > 0
                    ? Math.abs(Math.sin(timeSec * 6 + v.phase)) * loco.movableBounce
                    : 0;
                const baseScale = S * pr.k * crowd * TOKEN_SIZE_SCALE;
                let offX = 0;
                let offY = 0;
                let sxMult = 1;
                let syMult = 1;
                let targetSkidLean = 0;

                if (seatKind === 'default') {
                    if (v.burnoutPhase === 'rev') {
                        const revProg = Math.min(1, Math.max(0, (now - v.burnoutStartedAt) / Math.max(1, v.burnoutRevDurationMs)));
                        const vibAmp = (0.03 + 0.035 * revProg) * S * pr.k;
                        const creep = (0.035 + 0.065 * revProg) * S * pr.k;
                        offX = v.dirX * creep + Math.sin(now * 0.21 + v.phase) * vibAmp;
                        offY = v.dirY * creep + Math.cos(now * 0.27 + v.phase) * vibAmp * 0.55;
                        sxMult = 1.13 + 0.03 * Math.sin(now * 0.14);
                        syMult = 0.84 - 0.04 * Math.sin(now * 0.14);
                        const leanDir = Math.abs(v.dirX) > 0.18 ? Math.sign(v.dirX) : 1;
                        targetSkidLean = -leanDir * (0.14 + 0.06 * revProg);
                    } else if (v.tween && loco.mode === 'skid') {
                        const heavy = !!v.tween.isBurnoutSprint;
                        const leanDir = Math.abs(v.dirX) > 0.12 ? v.dirX : (v.dirY < 0 ? 0.28 : -0.28);
                        targetSkidLean = leanDir * (heavy ? 0.28 : 0.17);
                        sxMult = heavy ? 1.04 : 1.01;
                        syMult = heavy ? 0.94 : 0.98;
                    }
                    v.skidLean += (targetSkidLean - v.skidLean) * Math.min(1, dtSec * 18);
                } else {
                    v.skidLean = 0;
                }

                if (v.c?.position) v.c.position.set(pr.x + offX, pr.y - bounce * S * pr.k + offY);
                if (v.c?.scale) v.c.scale.set(baseScale * sxMult, baseScale * syMult);
                if (v.c) {
                    v.c.rotation = seatKind === 'default' ? v.skidLean : 0;
                    if (v.c.skew) {
                        v.c.skew.set(seatKind === 'default' ? v.skidLean * 0.35 : 0, 0);
                    }
                    const groupBias = slot && slot.groupVisibleCount > 1 && p === current && v.movable ? 6 : 0;
                    v.c.zIndex = -gr.d * 100 + (v.tween ? 500 : 0) + groupBias;
                }
                if (v.shadow?.position) v.shadow.position.set(gr.x + offX * 0.5, gr.y + offY * 0.5);
                const shAirScale = isCustom
                    ? Math.max(0.62, 1 - Math.min(0.38, v.vz * 0.24))
                    : (1 - Math.min(0.5, v.vz * 0.25));
                if (v.shadow?.scale) v.shadow.scale.set(S * gr.k * crowd * TOKEN_SIZE_SCALE * shAirScale * sxMult, S * gr.k * crowd * TOKEN_SIZE_SCALE * shAirScale);

                // Seat color indicator + pedestal ring + 360° directional path chevron anchored ON THE BOARD SQUARE
                const isMarvel = isCustom && isMarvelHeroKind(seatKind);
                const onTile = tokens[p][v.t] >= 0 && tokens[p][v.t] < HOME;
                const onSquarePad = isCustom && tokens[p][v.t] < HOME;
                const classicCrowdedPedestal = !isCustom && onTile && crowd < 1;
                const sqAnchorX = v.tween && v.tween.pts.length > 0 ? v.tween.pts[0][0] : targetX;
                const sqAnchorY = v.tween && v.tween.pts.length > 0 ? v.tween.pts[0][1] : targetY;
                const sqGr = P(sqAnchorX, sqAnchorY, 0);
                const marvelAuraActive = isMarvel && v.flash <= 0 && (v.movable || onSquarePad);
                const customPadActive = isCustom && !isMarvel && v.flash <= 0 && (v.movable || onSquarePad);
                const targetRingMode: 'classic' | 'custom' | 'flash' | 'pedestal' =
                    v.flash > 0 ? 'flash' : (isCustom ? 'custom' : (classicCrowdedPedestal && !v.movable ? 'pedestal' : 'classic'));
                if (marvelAuraActive) {
                    drawMarvelHeroGroundAura(v.ring, COLORS[p], timeSec, v.movable, false, v.facingRad);
                    v.ring.tint = 0xffffff;
                    v.ringMode = undefined;
                } else if (customPadActive) {
                    drawAnimalGroundAura(v.ring, COLORS[p], v.facingRad, v.movable, seatIsHuman);
                    v.ring.tint = 0xffffff;
                    v.ringMode = undefined;
                } else if (v.ringMode !== targetRingMode || styleSwitched || targetRingMode === 'pedestal') {
                    paintTurnRing(v.ring, p, targetRingMode, v.movable);
                    v.ringMode = targetRingMode;
                }
                const ringPulse = 0.5 + 0.5 * Math.sin(now / 160);
                const baseRingScale = S * sqGr.k * crowd * TOKEN_SIZE_SCALE;
                const ringScale = marvelAuraActive || customPadActive
                    ? baseRingScale
                    : targetRingMode === 'custom'
                        ? baseRingScale * (v.movable ? 0.98 + 0.06 * ringPulse : 1)
                        : baseRingScale;
                if (v.ring?.position) v.ring.position.set(sqGr.x, sqGr.y);
                if (v.ring?.scale) v.ring.scale.set(ringScale);
                v.ring.visible = v.movable || v.flash > 0 || onSquarePad || classicCrowdedPedestal;
                if (v.flash > 0) {
                    v.ring.alpha = 0.5 + 0.5 * Math.sin(now / 90);
                } else if (marvelAuraActive || customPadActive) {
                    v.ring.alpha = v.movable ? 0.88 + 0.12 * ringPulse : 0.72;
                } else if (targetRingMode === 'custom') {
                    v.ring.alpha = v.movable ? 0.74 + 0.26 * ringPulse : 0.72;
                } else if (targetRingMode === 'pedestal') {
                    v.ring.alpha = 0.86;
                } else {
                    v.ring.alpha = 0.6 + 0.4 * Math.sin(now / 160);
                }

                // Crisp seat-colored "×N" badge on overcrowded multi-seat representative token
                const showBadge = v.badgeCount >= 2 && !v.tween;
                if (showBadge) {
                    const label = `×${v.badgeCount}`;
                    if (v.badgeTxt.text !== label) v.badgeTxt.text = label;
                    const sc = Math.max(0.75, Math.min(1.25, (S * pr.k) / 36));
                    const chipW = Math.round(22 * sc);
                    const chipH = Math.round(15 * sc);
                    const fontPx = Math.max(10, Math.round(11 * sc));
                    if (v.badgeTxt.style.fontSize !== fontPx) {
                        v.badgeTxt.style.fontSize = fontPx;
                    }
                    v.badgeBg.clear()
                        .roundRect(-chipW / 2, -chipH / 2, chipW, chipH, Math.round(chipH / 2))
                        .fill({ color: shade(COLORS[p], 0.32), alpha: 0.96 })
                        .stroke({ width: Math.max(1.5, 1.8 * sc), color: mix(COLORS[p], 0xffffff, 0.52), alpha: 0.98 });
                    v.badgeC.position.set(
                        pr.x + baseScale * 0.34,
                        pr.y - baseScale * 0.86 - bounce * S * pr.k,
                    );
                    v.badgeC.zIndex = v.c.zIndex + 7;
                    v.badgeC.visible = true;
                } else {
                    v.badgeC.visible = false;
                }

                // Watertight extruded studio-lit 3D beveled downward-pointing arrow above EVERY movable token
                const showArrow = v.movable && !v.tween && p === current && !isAI(p);
                if (showArrow) {
                    const hoverBob = 0.08 * Math.sin(timeSec * 4.4 + v.phase);
                    const arrowZ = v.vz + getTokenHeadClearance(seatKind) + bounce + hoverBob;
                    const ap = P(v.renderX, v.renderY, arrowZ);
                    const arrowScale = S * ap.k * TOKEN_SIZE_SCALE * (0.86 + 0.14 * crowd);
                    drawMovableArrow3D(v.arrowG, COLORS[p], timeSec, v.phase);
                    v.arrowG.position.set(ap.x, ap.y);
                    v.arrowG.scale.set(arrowScale);
                    v.arrowG.zIndex = v.c.zIndex + 9;
                    v.arrowG.visible = true;
                } else {
                    v.arrowG.visible = false;
                }
            }
        }
    }

    // ---------------------------------------------------------------- name plates (above / below the board)
    interface Plate { c: Container; g: Graphics; txt: Text }
    const plates: Plate[] = [];
    for (let p = 0; p < 4; p++) {
        const c = new Container();
        const g = new Graphics();
        // 0.75x name font size (19 instead of 25) with stroke
        const txt = new Text({
            text: '',
            style: {
                fontFamily: isDemoSandbox ? POPUP_FONT_FAMILY : 'Arial Black, Impact, sans-serif',
                fontSize: 19,
                fontWeight: '900',
                fill: 0xffffff,
                stroke: { color: 0x1a1a1a, width: 4 },
                letterSpacing: 0.75,
            },
        });
        txt.anchor.set(0.5);
        c.addChild(g, txt);
        c.eventMode = isDemoSandbox ? 'none' : 'static';
        c.cursor = isDemoSandbox ? 'default' : 'pointer';
        c.on('pointertap', () => {
            if (!isDemoSandbox && platesAlpha > 0.7) store.patch({ modal: `profile:${p}` as const });
        });
        c.visible = active[p];
        plateLayer.addChild(c);
        plates.push({ c, g, txt });
    }
    function drawPlate(p: number, w: number, h = 34.5) {
        const { g } = plates[p];
        g.clear();
        const scaleRatio = h / 34.5;
        const cornerR = Math.round(9 * Math.min(1.5, scaleRatio));
        const shadowOffset = Math.round(5.25 * Math.min(1.5, scaleRatio) * 100) / 100;
        g.roundRect(-w / 2, -h / 2 + shadowOffset, w, h, cornerR).fill(shade(COLORS[p], 0.45));
        g.roundRect(-w / 2, -h / 2, w, h, cornerR).fill(COLORS[p]).stroke({ width: 2.25 * Math.min(1.4, scaleRatio), color: shade(COLORS[p], 0.6) });
        g.roundRect(-w / 2 + 5, -h / 2 + 3, Math.max(8, w - 10), Math.round(9 * Math.min(1.5, scaleRatio)), 4.5).fill({ color: 0xffffff, alpha: 0.25 });
    }
    interface PlateMeta {
        seatIdx: number;
        wx: number;
        wy: number;
        x: number;
        y: number;
        w: number;
        h: number;
        above: boolean;
    }
    const plateMetas: PlateMeta[] = [];

    function getNameplateScreenInfo(playerIdx: number): { x: number; y: number; h: number } {
        const meta = plateMetas.find((m) => m.seatIdx === playerIdx);
        if (meta) {
            const pitchRad = getPitchRad();
            const bx = meta.wx - 7.5;
            const by = meta.wy - 7.5;
            const a = rad(yaw), ca = Math.cos(a), sa = Math.sin(a);
            const _rx = bx * ca - by * sa;
            const ry = bx * sa + by * ca;
            const D = -ry * Math.cos(pitchRad);
            if (F + D > 1.2) {
                const proj = worldToScreen(meta.wx, meta.wy, 0);
                const livePlate = plates[playerIdx]?.c;
                // Preserve exact nameplate alignment when horizontally/vertically clamped around board edges
                if (livePlate && Math.abs(proj.x - livePlate.x) > 10) {
                    return { x: livePlate.x, y: livePlate.y, h: meta.h };
                }
                if (livePlate && Math.abs(proj.y - livePlate.y) > 10) {
                    return { x: proj.x, y: livePlate.y, h: meta.h };
                }
                return { x: proj.x, y: proj.y, h: meta.h };
            }
            if (plates[playerIdx]?.c) {
                return { x: plates[playerIdx].c.x, y: plates[playerIdx].c.y, h: meta.h };
            }
            return { x: meta.x, y: meta.y, h: meta.h };
        }
        const base = getCenterOfBase(playerIdx);
        return { x: base.x, y: base.y, h: 34.5 };
    }

    let lastPublishedPlatesSig = '';
    function updatePlates(dt: number) {
        const target = moving ? 0 : 1;
        platesAlpha += (target - platesAlpha) * Math.min(1, dt / 160);
        const c0 = P(0, 0), c1 = P(15, 0), c2 = P(15, 15), c3 = P(0, 15);
        const top = Math.min(c0.y, c1.y, c2.y, c3.y);
        const bottom = Math.max(P(0, 15, -0.7).y, P(15, 15, -0.7).y, c0.y, c1.y, c2.y, c3.y);
        const midY = (top + bottom) / 2;
        const u = Math.max(0.01, stage.unit());
        const demoHudScale = isDemoSandbox ? getDemoHudScaleInfo() : null;
        const nextBounds: NameplateBound[] = [];
        plateMetas.length = 0;
        for (let p = 0; p < 4; p++) {
            const pl = plates[p];
            if (!active[p] || !pl.txt || pl.txt.destroyed) continue;
            const name = plateName(p);
            const plateFmt = isDemoSandbox
                ? resolveDemoBoardBidiText(name, lang, 0.75)
                : resolveBoardBidiText(name, lang, 0.75, 'Arial Black, Impact, sans-serif');
            if (pl.txt.text !== plateFmt.text) {
                pl.txt.text = plateFmt.text;
            }
            if (pl.txt.style.letterSpacing !== plateFmt.letterSpacing) {
                pl.txt.style.letterSpacing = plateFmt.letterSpacing;
            }
            if (pl.txt.style.fontFamily !== plateFmt.fontFamily) {
                pl.txt.style.fontFamily = plateFmt.fontFamily;
            }
            // 0.75x name size: 14 / 16 / 19 instead of 18 / 21 / 25
            const baseSize = Math.round((name.length > 10 ? 18 : name.length > 7 ? 21 : 25) * 0.75);
            let size = baseSize;
            let w = 132;
            let h = 34.5;
            if (demoHudScale) {
                const pm = getDemoHudMetrics(u, baseSize);
                size = pm.designFontPx;
                const strokeW = Math.max(4, Math.round(size * 0.22));
                pl.txt.style.stroke = { color: 0x1a1a1a, width: strokeW };
            }
            if (pl.txt.style.fontSize !== size) pl.txt.style.fontSize = size;
            if (demoHudScale) {
                h = Math.max(34.5, Math.round(size * 1.85));
                w = Math.max(132, Math.round(pl.txt.width + Math.max(24, size * 1.15)));
            } else if (plateFmt.hasRtl) {
                const maxInnerW = w - 12;
                const rawW = pl.txt.scale.x > 0 ? pl.txt.width / pl.txt.scale.x : pl.txt.width;
                const fitScale = rawW > maxInnerW ? Math.max(0.55, maxInnerW / rawW) : 1;
                if (Math.abs(pl.txt.scale.x - fitScale) > 0.01) {
                    pl.txt.scale.set(fitScale);
                }
            } else if (pl.txt.scale.x !== 1 || pl.txt.scale.y !== 1) {
                pl.txt.scale.set(1);
            }
            const b = P(BASE_CENTER[p][0], BASE_CENTER[p][1]);
            const above = b.y < midY;
            const padX = Math.max(stage.landscape() ? 80 : 92, Math.round(w / 2 + 8));
            const px = Math.max(padX, Math.min(stage.designWidth() - padX, b.x));
            const rawPy = above ? top - Math.max(stage.landscape() ? 26 : 22, Math.round(h * 0.76)) : bottom + Math.max(28, Math.round(h * 0.8));
            const py = isDemoSandbox
                ? Math.max(h / 2 + 6, Math.min(stage.designHeight() - h / 2 - 6, rawPy))
                : rawPy;
            if (pl.c?.position) {
                pl.c.position.set(px, py);
            }
            const invPlate = invP(px, py);
            plateMetas.push({
                seatIdx: p,
                wx: invPlate.ok ? invPlate.x : BASE_CENTER[p][0],
                wy: invPlate.ok ? invPlate.y : BASE_CENTER[p][1],
                x: px,
                y: py,
                w,
                h,
                above,
            });
            drawPlate(p, w, h);
            pl.c.alpha = platesAlpha;
            if (platesAlpha > 0.7) {
                const bx = Math.round((px - w / 2) * u);
                const by = Math.round((py - h / 2) * u);
                const bw = Math.round(w * u);
                const bh = Math.round(h * u);
                plateBoundsCss[p] = { x: bx, y: by, width: bw, height: bh };
                nextBounds.push({
                    seatIdx: p,
                    x: bx,
                    y: by,
                    w: bw,
                    h: bh,
                    angleDeg: 0,
                });
            }
        }
        const sig = nextBounds.map((nb) => `${nb.seatIdx}:${Math.round(nb.x / 2)},${Math.round(nb.y / 2)},${Math.round(nb.w / 2)},${Math.round(nb.h / 2)}`).join('|');
        if (!isDemoSandbox && sig !== lastPublishedPlatesSig) {
            lastPublishedPlatesSig = sig;
            store.patch({ nameplateBounds: nextBounds });
        }
    }

    // ---------------------------------------------------------------- dice (under the board) + status text + chat + ad
    const dieC: Container[] = [];
    const dieG: Graphics[] = [];
    let turnTxt: Text;
    let homeCenterTxt: Text | null = null;
    const chatTxt: Text[] = [];
    let adC: Container;
    let uiBuilt = false;
    let adG: Graphics;
    let diceTrayC: Container;
    let diceTrayG: Graphics;

    function buildUi() {
        if (!uiBuilt) {
            uiBuilt = true;
            uiLayer.removeChildren();
            dieC.length = 0;
            dieG.length = 0;
            let lastDieTap = 0;
            const triggerDieTap = (dieIdx: number) => {
                if (isDemoSandbox) return;
                const t = performance.now();
                if (t - lastDieTap < 200) return;
                lastDieTap = t;
                onDieTap(dieIdx);
            };
            if (!isDemoSandbox) bus.roll = () => triggerDieTap(0);

            // Generous clickable tray beneath both dice
            diceTrayC = new Container();
            diceTrayG = new Graphics();
            diceTrayG.eventMode = 'none';
            diceTrayC.addChild(diceTrayG);
            diceTrayC.eventMode = 'static';
            diceTrayC.cursor = 'pointer';
            diceTrayC.on('pointertap', () => triggerDieTap(0));
            uiLayer.addChild(diceTrayC);

            for (let i = 0; i < 2; i++) {
                const c = new Container();
                const g = new Graphics();
                g.eventMode = 'none';
                c.addChild(g);
                c.position.set(diceCX[i], diceCY);
                c.eventMode = 'static';
                c.cursor = 'pointer';
                c.hitArea = new Circle(0, 0, diceSize * 1.35);
                c.on('pointertap', () => triggerDieTap(i));
                uiLayer.addChild(c);
                dieC.push(c);
                dieG.push(g);
            }
            // Central HOME text on board surface layer (strictly UNDER board dice & tokens!)
            boardHomeLayer.removeChildren();
            homeCenterTxt = new Text({
                text: 'HOME',
                style: {
                    fontFamily: 'Arial Black, Impact, sans-serif',
                    fontSize: 16,
                    fontWeight: '900',
                    fill: 0xffffff,
                    stroke: { color: 0x0f172a, width: 4 },
                    letterSpacing: 1.5,
                },
            });
            homeCenterTxt.anchor.set(0.5);
            homeCenterTxt.eventMode = 'none';
            boardHomeLayer.addChild(homeCenterTxt);

            // 0.75x roll hint text
            turnTxt = new Text({ text: '', style: { fontFamily: 'Arial, sans-serif', fontSize: 13, fontWeight: '800', fill: 0xffffff, stroke: { color: 0x000000, width: 2.5 } } });
            turnTxt.anchor.set(0.5);
            turnTxt.eventMode = 'static';
            turnTxt.cursor = 'pointer';
            turnTxt.on('pointertap', () => triggerDieTap(0));
            turnTxt.position.set(diceCX[0] / 2 + diceCX[1] / 2, turnY);
            uiLayer.addChild(turnTxt);
            chatTxt.length = 0;
            // AI banter text lines removed from board per user instruction
            // Legacy Pixi ad banner slot disabled (policy-compliant #ad-banner is rendered in DOM Hud)
            adC = new Container();
            adG = new Graphics();
            adC.visible = false;
            adC.eventMode = 'none';
            uiLayer.addChild(adC);
        }

        // On every layout, seamlessly reposition and redraw without destroying Text textures
        const isLand = stage.landscape();
        if (diceTrayC) {
            const rawTrayW = Math.abs(diceCX[1] - diceCX[0]) + diceSize * (isLand ? 2.2 : 1.55);
            const trayW = isLand ? rawTrayW : Math.min(portraitCenterMaxW, rawTrayW);
            const trayH = diceSize * (isLand ? 1.78 : 1.5);
            diceTrayC.position.set((diceCX[0] + diceCX[1]) / 2, diceCY);
            diceTrayC.hitArea = new Rectangle(-trayW / 2, -trayH / 2, trayW, trayH);
        }
        for (let i = 0; i < 2; i++) {
            if (dieC[i]) {
                dieC[i].position.set(diceCX[i], diceCY);
                dieC[i].hitArea = new Circle(0, 0, diceSize * (isLand ? 1.35 : 0.88));
            }
        }
        if (turnTxt && !turnTxt.destroyed) {
            let ty = turnY;
            if (isDemoSandbox) {
                const u = Math.max(0.01, stage.unit());
                const tm = getDemoHudMetrics(u, 13);
                const designFont = tm.designFontPx;
                if (turnTxt.style.fontSize !== designFont) {
                    turnTxt.style.fontSize = designFont;
                    turnTxt.style.stroke = { color: 0x000000, width: Math.max(2.5, Math.round(designFont * 0.22)) };
                }
                turnTxt.style.wordWrap = true;
                turnTxt.style.wordWrapWidth = Math.max(140, stage.designWidth() - 28);
                turnTxt.style.align = 'center';
                const extraGap = Math.max(0, Math.round((designFont - 13) * 0.72));
                ty = Math.max(designFont, turnY - extraGap);
            }
            const tx = Math.max(80, Math.min(stage.designWidth() - 80, diceCX[0] / 2 + diceCX[1] / 2));
            turnTxt.position.set(tx, ty);
        }
        for (let i = 0; i < 2; i++) {
            const t = chatTxt[i];
            if (t && !t.destroyed) {
                t.position.set(colX + colW / 2, chatY + i * 24);
                t.style.wordWrapWidth = Math.max(100, colW - 20);
            }
        }
        if (adC) {
            adC.visible = false;
        }
        if (adG) {
            adG.clear();
        }
        pixiPopup.resize();
    }

    function drawDice(now: number) {
        if (dead) return;
        const isMyTurn = isOnline() ? multiplayerClient.myPlayerIndex === current : !isAI(current);
        const rollingIdle = !!waitRoll && isMyTurn;

        // Keep surrounding dice box completely transparent while preserving diceTrayC tap hitArea
        if (diceTrayG) {
            diceTrayG.clear();
        }

        const combinedAvail =
            !!waitChoice &&
            !diceUsed[0] &&
            !diceUsed[1] &&
            legalCombinedSprintMoves(tokens, current, dice, diceUsed, active).length > 0;

        for (let i = 0; i < 2; i++) {
            const used = diceUsed[i];
            const hasLegalForDie = !waitChoice || optionsNow.some((m) => m.die === i) || (!used && combinedAvail);
            const choosingDie = !!waitChoice && !used && hasLegalForDie && !dieConfirmed && isMyTurn;
            const pulse = (rollingIdle || dieFlash > 0 ? 1 + 0.08 * Math.sin(now / 160) : 1) * (choosingDie ? 1 + 0.04 * Math.sin(now / 220) : 1);
            const sel = !used && hasLegalForDie && (selDie === i || selDie === 2 || (combinedAvail && !dieConfirmed)) && !!waitChoice;
            const dimDice = !isMyTurn || (used && !waitRoll) || (!!waitChoice && !used && !hasLegalForDie);
            if (dieG[i]) {
                drawDie(dieG[i], diceSize, dice[i], diceColor, current === 2 ? 0x2a2a2a : 0xffffff, {
                    dim: dimDice,
                    glow: sel || rollingIdle,
                    styleId: store.get().settings.diceStyle,
                });
            }
            if (dieC[i]?.scale) {
                dieC[i].scale.set(pulse);
            }
        }
        if (dieFlash > 0) dieFlash = Math.max(0, dieFlash - 16);
    }

    // ---------------------------------------------------------------- guiding hand
    // A hand pointing DOWN at the thing to tap. The 👇 glyph is used (NOT 👆,
    // which points up and away from the target -- that was the original bug), and
    // the offset is derived from the measured glyph box so the fingertip lands
    // just above whatever it is aiming at, on any device that has the font.
    const hand = new Text({
        text: '👇',
        style: { fontFamily: 'Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif', fontSize: 58 },
    });
    hand.anchor.set(0.5);
    hand.alpha = 0;
    hand.visible = false;
    hand.eventMode = 'none';
    handLayer.addChild(hand);
    /** Distance from the glyph's centre down to roughly its fingertip. */
    const handTipDrop = () => (hand?.height ? hand.height * 0.34 : 20);
    let handTarget: { x: number; y: number } | null = null;
    /** Clear space between the fingertip and the target's centre. */
    let handGap = 22;

    function dieCenter(i: number) {
        const cx = dieC[i]?.position?.x ?? diceCX[i];
        const cy = dieC[i]?.position?.y ?? diceCY;
        return { x: cx, y: cy };
    }
    function syncHand() {
        if (isDemoSandbox || dead || (isOnline() && multiplayerClient.myPlayerIndex !== current) || isAI(current) || winner >= 0) {
            handTarget = null;
        } else if (waitRoll) {
            handTarget = dieCenter(0); // any die starts the roll
            handGap = 24;
        } else if (waitChoice) {
            const usable = optionsNow.filter((m) => m.die === selDie);
            const targetDieIdx = selDie === 2 ? 0 : selDie;
            const onlyCombined = selDie === 2 && !optionsNow.some((m) => m.die === 0 || m.die === 1);
            if (!dieConfirmed && !onlyCombined) {
                handTarget = dieCenter(targetDieIdx); // step 1: which number
                handGap = 24;
            } else if (usable.length && views[current]?.[usable[0].tok]?.c?.position) {
                // step 2: point down at the piece to move (follows the board)
                const vc = views[current][usable[0].tok].c;
                handTarget = { x: vc.position.x, y: vc.position.y };
                handGap = 16;
            } else {
                handTarget = dieCenter(targetDieIdx);
                handGap = 24;
            }
        } else {
            handTarget = null;
        }
        if (hand && !hand.destroyed) {
            hand.visible = !dead && !!handTarget;
        }
    }
    function updateHand(dt: number) {
        if (dead || !hand || hand.destroyed || !hand.position) return;
        const want = handTarget ? 0.95 : 0;
        hand.alpha += (want - hand.alpha) * Math.min(1, dt / 160);
        hand.visible = hand.alpha > 0.02;
        if (!handTarget || typeof handTarget.x !== 'number' || typeof handTarget.y !== 'number' || isNaN(handTarget.x) || isNaN(handTarget.y)) return;
        // The hand sits so its fingertip hovers just above the target, then taps
        // gently downwards: the glyph centre is (tipDrop + gap) above the target.
        const gap = handGap;
        const bob = Math.abs(Math.sin(clock / 300)) * 8;
        hand.position.set(handTarget.x, handTarget.y - handTipDrop() - gap + bob);
    }

    function setStatus(s: string) {
        statusText = s;
    }
    function refreshTurnText() {
        if (!turnTxt || turnTxt.destroyed) return;
        if (isDemoSandbox) {
            const u = Math.max(0.01, stage.unit());
            const tm = getDemoHudMetrics(u, 13);
            const designFont = tm.designFontPx;
            if (turnTxt.style.fontSize !== designFont) {
                turnTxt.style.fontSize = designFont;
                turnTxt.style.stroke = { color: 0x000000, width: Math.max(2.5, Math.round(designFont * 0.22)) };
            }
            const rawTurn = statusText || `${avatarOf(current)} ${tr(lang, 'turn', { n: nameOf(current) })}`;
            const wrapW = Math.max(140, stage.designWidth() - 28);
            const wrappedTurn = resolveDemoBoardWrappedText(rawTurn, lang, {
                fontSize: designFont,
                fontWeight: '800',
                wordWrap: true,
                wordWrapWidth: wrapW,
                align: 'center',
            });
            turnTxt.style.fontFamily = wrappedTurn.fontFamily;
            turnTxt.style.letterSpacing = wrappedTurn.letterSpacing;
            turnTxt.style.wordWrap = wrappedTurn.wordWrap;
            turnTxt.style.wordWrapWidth = wrapW;
            turnTxt.style.align = 'center';
            turnTxt.text = wrappedTurn.text;
            turnTxt.style.fill = statusText ? 0xffffff : mix(COLORS[current], 0xffffff, 0.25);
            turnTxt.scale.set(1);
            return;
        }
        const applyTurnText = (rawTurn: string, fillCol: number) => {
            const fmt = resolveBoardWrappedText(
                rawTurn,
                lang,
                {
                    fontSize: Number(turnTxt.style.fontSize) || 13,
                    fontWeight: '800',
                    wordWrap: Boolean(turnTxt.style.wordWrap),
                    wordWrapWidth: Number(turnTxt.style.wordWrapWidth) || Math.max(140, stage.designWidth() - 28),
                    align: 'center',
                },
                'Arial, sans-serif',
            );
            if (turnTxt.style.fontFamily !== fmt.fontFamily) turnTxt.style.fontFamily = fmt.fontFamily;
            if (turnTxt.style.letterSpacing !== fmt.letterSpacing) turnTxt.style.letterSpacing = fmt.letterSpacing;
            if (turnTxt.style.wordWrap !== fmt.wordWrap) turnTxt.style.wordWrap = fmt.wordWrap;
            if (turnTxt.text !== fmt.text) turnTxt.text = fmt.text;
            turnTxt.style.fill = fillCol;
        };
        if (isOnline()) {
            const isMe = multiplayerClient.myPlayerIndex === current;
            if (isMe) {
                applyTurnText(
                    waitRoll ? '🎯 Your Turn' : '🎲 Pick a die & move your token',
                    0x22c55e,
                );
            } else {
                applyTurnText(
                    `⏳ Waiting for ${avatarOf(current)} ${nameOf(current)}...`,
                    0xfacc15,
                );
            }
            return;
        }
        if (isAI(current)) {
            applyTurnText(`🤖 ${avatarOf(current)} ${nameOf(current)} is rolling...`, 0x93c5fd);
            return;
        }
        applyTurnText(
            statusText || (waitRoll ? `🎯 ${avatarOf(current)} ${nameOf(current)}` : `${avatarOf(current)} ${tr(lang, 'turn', { n: nameOf(current) })}`),
            statusText ? 0xffffff : (waitRoll ? 0x22c55e : mix(COLORS[current], 0xffffff, 0.25)),
        );
    }

    // ---------------------------------------------------------------- real 3D dice on the board
    const BOARD_DIE_HALF = 0.42 * 1.2; // 1.2x bigger 3D board dice
    const BOARD_REST_SPOTS: [[number, number], [number, number]] = [[6.2, 7.75], [8.8, 7.25]];
    const BOARD_REST_ROT_Z: [number, number] = [-0.24, 0.28];
    const boardDieSh = [new Graphics(), new Graphics()];
    const boardDieG = [new Graphics(), new Graphics()];
    for (const sh of boardDieSh) {
        sh.eventMode = 'none';
        flyLayer.addChild(sh);
    }
    for (const g of boardDieG) {
        g.eventMode = 'none';
        flyLayer.addChild(g);
    }

    interface Fly {
        fromX: number;
        fromY: number;
        toX: number;
        toY: number;
        endRotZ: number;
        spinX: number;
        spinY: number;
        spinZ: number;
        tumbleFace: number;
        nextFaceT: number;
    }
    let flying: Fly[] = [];
    let flyT = -1;
    let flyDur = 0;
    let flyFinal: [number, number] = [1, 1];
    let flyColor = 0xffffff;
    let flySeat = current;
    let flyHoldingResult = false;
    let flyBounceStage = 0;

    function startFly(p: number, a: number, b: number, dur: number) {
        flyDur = dur;
        flyT = 0;
        flyFinal = [a, b];
        flySeat = p;
        flyColor = COLORS[p];
        flyHoldingResult = true;
        flyBounceStage = 0;
        const bc = BASE_CENTER[p];
        const startX = bc[0] + (7.5 - bc[0]) * 0.22;
        const startY = bc[1] + (7.5 - bc[1]) * 0.22;
        flying = [0, 1].map((i) => ({
            fromX: startX + (i ? 0.55 : -0.55),
            fromY: startY + (i ? 0.28 : -0.28),
            toX: BOARD_REST_SPOTS[i][0],
            toY: BOARD_REST_SPOTS[i][1],
            endRotZ: BOARD_REST_ROT_Z[i],
            spinX: (i ? -1 : 1) * (4.4 + Math.random() * 1.6),
            spinY: (i ? 1 : -1) * (4.8 + Math.random() * 1.6),
            spinZ: (i ? -1 : 1) * (Math.PI * 3.5 + Math.random() * 1.5),
            tumbleFace: 1 + Math.floor(Math.random() * 6),
            nextFaceT: 70,
        }));
    }

    function updateFly(dt: number, nowMs: number) {
        if (dead) return;
        if (winner >= 0) {
            flyLayer.visible = false;
            return;
        }
        flyLayer.visible = true;
        const styleId = store.get().settings.diceStyle;

        if (flyT >= 0 && flying.length === 2) {
            flyT += dt;
            const u = Math.min(1, flyT / Math.max(1, flyDur));
            const easePos = 1 - Math.pow(1 - Math.min(1, u / 0.92), 2.4);
            const pipColor = flySeat === 2 ? 0x2a2a2a : 0xffffff;

            const prevStage = flyBounceStage;
            if (flyBounceStage < 1 && u >= 0.62) {
                flyBounceStage = 1;
                sfx.diceHit(1.0);
                sfx.diceRoll((1 - 0.62) * flyDur + 150);
            }
            if (flyBounceStage < 2 && u >= 0.84) {
                flyBounceStage = 2;
                if (prevStage === 1) sfx.diceHit(0.55);
            }
            if (flyBounceStage < 3 && u >= 1) {
                flyBounceStage = 3;
                if (prevStage === 2) sfx.diceHit(0.32);
            }

            for (let i = 0; i < 2; i++) {
                const f = flying[i];
                const cx = f.fromX + (f.toX - f.fromX) * easePos;
                const cy = f.fromY + (f.toY - f.fromY) * easePos;
                let cz = 0;
                if (u < 0.62) {
                    cz = Math.sin((u / 0.62) * Math.PI) * 3.4;
                } else if (u < 0.84) {
                    cz = Math.sin(((u - 0.62) / 0.22) * Math.PI) * 1.1;
                } else if (u < 1) {
                    cz = Math.sin(((u - 0.84) / 0.16) * Math.PI) * 0.35;
                }

                const settle = u > 0.78 ? (u - 0.78) / 0.22 : 0;
                const spinScale = Math.pow(1 - settle, 2);
                const rotX = f.spinX * spinScale * Math.sin(u * Math.PI * 3.2);
                const rotY = f.spinY * spinScale * Math.cos(u * Math.PI * 2.8);
                const rotZ = f.spinZ * (1 - settle) + f.endRotZ * settle;

                if (u < 0.78 && flyT >= f.nextFaceT) {
                    f.tumbleFace = 1 + ((f.tumbleFace + Math.floor(Math.random() * 5)) % 6);
                    f.nextFaceT = flyT + 75;
                }
                const face = u >= 0.78 ? flyFinal[i] : f.tumbleFace;

                drawBoardDie3D(
                    boardDieG[i],
                    boardDieSh[i],
                    (x, y, z = 0) => P(x, y, z),
                    cx,
                    cy,
                    cz,
                    BOARD_DIE_HALF,
                    face,
                    flyColor,
                    pipColor,
                    {
                        rotX,
                        rotY,
                        rotZ,
                        styleId,
                    },
                );
            }

            if (u >= 1) {
                flyT = -1;
                flying = [];
            }
            return;
        }

        // Resting 3D dice on the board surface between rolls and during move selection
        const isMyTurn = isOnline() ? multiplayerClient.myPlayerIndex === current : !isAI(current);
        const pipColor = (flyHoldingResult ? flySeat : current) === 2 ? 0x2a2a2a : 0xffffff;
        const activeColor = flyHoldingResult ? flyColor : diceColor;
        const combinedAvail =
            !flyHoldingResult &&
            !!waitChoice &&
            !diceUsed[0] &&
            !diceUsed[1] &&
            legalCombinedSprintMoves(tokens, current, dice, diceUsed, active).length > 0;
        for (let i = 0; i < 2; i++) {
            const used = !flyHoldingResult && diceUsed[i];
            const waitingIdle = !flyHoldingResult && !!waitRoll && isMyTurn;
            const hasLegalForDie = !waitChoice || optionsNow.some((m) => m.die === i) || (!used && combinedAvail);
            const selectedGlow = (!flyHoldingResult && !used && hasLegalForDie && (selDie === i || selDie === 2 || (combinedAvail && !dieConfirmed)) && !!waitChoice && isMyTurn) || waitingIdle;
            const dimDie = !flyHoldingResult && !!waitChoice && (used || !hasLegalForDie);
            const cz = waitingIdle ? 0.04 + Math.abs(Math.sin(nowMs / 360 + i * 1.1)) * 0.08 : 0;
            const rotZ = BOARD_REST_ROT_Z[i] + (waitingIdle ? Math.sin(nowMs / 420 + i) * 0.06 : 0);
            const shownVal = flyHoldingResult ? flyFinal[i] : dice[i];

            drawBoardDie3D(
                boardDieG[i],
                boardDieSh[i],
                (x, y, z = 0) => P(x, y, z),
                BOARD_REST_SPOTS[i][0],
                BOARD_REST_SPOTS[i][1],
                cz,
                BOARD_DIE_HALF,
                shownVal,
                activeColor,
                pipColor,
                {
                    dim: dimDie,
                    glow: selectedGlow,
                    rotZ,
                    styleId,
                },
            );
        }
    }

    // ---------------------------------------------------------------- nameplate speech bubbles + floating emoji reactions + AI banter
    interface ChatItem { idx: number; text: string; alt?: string; priority?: boolean; voice: boolean; clipId?: string }
    const queue: ChatItem[] = [];
    const lines: { idx: number; text: string; born: number }[] = [];
    let pumping = false;

    interface ActiveSpeechBubble {
        playerIdx: number;
        text: string;
        node: Container;
        cardG: Graphics;
        tailDown: Graphics;
        tailUp: Graphics;
        w: number;
        h: number;
        elapsedMs: number;
        durationMs: number;
        closing: boolean;
    }
    let activeSpeechBubble: ActiveSpeechBubble | null = null;

    function destroyActiveBubbleNode() {
        if (!activeSpeechBubble) return;
        const { node } = activeSpeechBubble;
        activeSpeechBubble = null;
        if (node && !node.destroyed) {
            try {
                speechLayer.removeChild(node);
                node.destroy({ children: true });
            } catch {
                /* ignore */
            }
        }
    }

    function positionSpeechBubble(b: ActiveSpeechBubble) {
        const logicalW = stage.designWidth();
        const logicalH = stage.designHeight();
        const isLandscape = logicalW >= logicalH;
        const plate = getNameplateScreenInfo(b.playerIdx);
        const halfW = b.w / 2;
        const halfH = b.h / 2;

        const sw = Math.max(1, app.screen.width);
        const sh = Math.max(1, app.screen.height);
        const u = Math.max(0.01, stage.unit());
        const cssU = Math.max(
            0.65,
            isLandscape ? Math.min(sh / 680, sw / 960) : Math.min(sw / 420, sh / 740),
        );
        const cssToDesign = cssU / u;

        let targetY: number;
        if (isLandscape) {
            // Landscape: bubble ABOVE nameplate with downward pointer tail
            targetY = plate.y - plate.h / 2 - halfH - 14;
            b.tailDown.visible = true;
            b.tailUp.visible = false;
        } else {
            // Vertical / Portrait: bubble BELOW nameplate with upward pointer tail
            targetY = plate.y + plate.h / 2 + halfH + 14;
            b.tailDown.visible = false;
            b.tailUp.visible = true;
        }

        const topHudBottom = isLandscape
            ? Math.ceil(56 * cssToDesign)
            : Math.max(
                  adRect.w > 0 && adRect.h > 0 ? adRect.y + adRect.h : 0,
                  Math.ceil(64 * cssToDesign),
              );
        const minY = halfH + Math.max(14, topHudBottom + 8);
        const bottomClearTop = Math.min(
            turnY - 12,
            logicalH - Math.ceil(68 * cssToDesign),
        );
        const maxY = Math.max(minY + 4, bottomClearTop - halfH - 10);

        const finalX = Math.max(halfW + 14, Math.min(logicalW - halfW - 14, plate.x));
        const finalY = Math.max(minY, Math.min(maxY, targetY));

        b.node.position.set(finalX, finalY);
        const tailOffsetX = Math.max(-halfW + 18, Math.min(halfW - 18, plate.x - finalX));
        b.tailDown.x = tailOffsetX;
        b.tailUp.x = tailOffsetX;
    }

    function showSpeechBubble(playerIdx: number, rawText: string, durationMs = 3600) {
        if (dead || playerIdx < 0 || playerIdx > 3 || !active[playerIdx]) return;
        const cleanText = banter.removeHahahaOnly(rawText);
        if (!cleanText) return;
        if (multiplayerClient.isSeatMuted(playerIdx)) return;

        destroyActiveBubbleNode();

        const logicalW = stage.designWidth();
        const maxCardW = Math.min(280, Math.max(196, logicalW * 0.42));
        const seatColor = COLORS[playerIdx];
        const headerColor = mix(seatColor, 0xffffff, 0.52);

        const node = new Container();
        node.eventMode = 'none';
        node.interactiveChildren = false;

        const cardG = new Graphics();
        const tailDown = new Graphics();
        const tailUp = new Graphics();

        const rawHeader = `🗣️ ${nameOf(playerIdx)}`;
        const headerFmt = isDemoSandbox
            ? resolveDemoBoardBidiText(rawHeader, lang, 0.4)
            : resolveBoardBidiText(rawHeader, lang, 0.4, 'Arial, sans-serif');
        const headerTxt = new Text({
            text: headerFmt.text,
            style: {
                fontFamily: headerFmt.fontFamily,
                fontSize: 12,
                fontWeight: '900',
                fill: headerColor,
                stroke: { color: 0x050811, width: 2.5 },
                letterSpacing: headerFmt.letterSpacing,
            },
        });
        headerTxt.anchor.set(0, 0);

        const bodyStyleOpts = {
            fontSize: 13.5,
            fontWeight: '700' as const,
            wordWrap: true,
            wordWrapWidth: maxCardW - 26,
            lineHeight: 17,
        };
        const bodyFmt = isDemoSandbox
            ? resolveDemoBoardWrappedText(cleanText, lang, bodyStyleOpts)
            : resolveBoardWrappedText(cleanText, lang, bodyStyleOpts, 'Arial, sans-serif');
        const bodyTxt = new Text({
            text: bodyFmt.text,
            style: {
                fontFamily: bodyFmt.fontFamily,
                fontSize: 13.5,
                fontWeight: '700',
                fill: 0xf8fafc,
                stroke: { color: 0x050811, width: 2.2 },
                wordWrap: bodyFmt.wordWrap,
                wordWrapWidth: maxCardW - 26,
                lineHeight: 17,
                letterSpacing: bodyFmt.letterSpacing,
            },
        });
        bodyTxt.anchor.set(0, 0);

        const w = Math.min(maxCardW, Math.max(134, Math.ceil(Math.max(headerTxt.width, bodyTxt.width)) + 26));
        const h = Math.max(48, Math.ceil(10 + headerTxt.height + 4 + bodyTxt.height + 10));
        const halfW = w / 2;
        const halfH = h / 2;

        // Light-black smoked mirror-glass card (no overlapping center shadow so board stays visible behind)
        cardG
            .roundRect(-halfW - 1, -halfH + 2, w + 2, h + 2, 14)
            .stroke({ width: 3, color: 0x000000, alpha: 0.24 });
        cardG
            .roundRect(-halfW, -halfH, w, h, 13)
            .fill({ color: 0x0b0f17, alpha: 0.48 })
            .stroke({ width: 2, color: seatColor, alpha: 0.96 });
        // Diagonal subtle smoked-mirror reflection sweep
        cardG
            .poly([
                -halfW + 10, -halfH + 2,
                -halfW + Math.min(w * 0.48, 96), -halfH + 2,
                -halfW + Math.min(w * 0.28, 54), halfH - 2,
                -halfW + 4, halfH - 2,
            ])
            .fill({ color: 0xffffff, alpha: 0.06 });
        // Subtle inner glass rim
        cardG
            .roundRect(-halfW + 1.5, -halfH + 1.5, w - 3, h - 3, 11.5)
            .stroke({ width: 1, color: 0xffffff, alpha: 0.20 });
        // Top mirror sheen highlight
        cardG
            .roundRect(-halfW + 4, -halfH + 3, w - 8, Math.min(13, h * 0.3), 9)
            .fill({ color: 0xffffff, alpha: 0.16 });
        // Bottom mirror sheen highlight + subtle seat reflection
        cardG
            .roundRect(-halfW + 6, halfH - 7, w - 12, 4, 2)
            .fill({ color: 0xffffff, alpha: 0.08 });
        cardG
            .roundRect(-halfW + 10, halfH - 3.5, w - 20, 1.5, 1)
            .fill({ color: seatColor, alpha: 0.46 });

        // Downward pointer tail (Landscape: bubble above nameplate)
        tailDown
            .poly([-8, 0, 8, 0, 0, 10])
            .fill({ color: 0x0b0f17, alpha: 0.48 })
            .moveTo(-8, 0)
            .lineTo(0, 10)
            .lineTo(8, 0)
            .stroke({ width: 2, color: seatColor, alpha: 0.96 })
            .moveTo(-6, 1)
            .lineTo(0, 8.2)
            .lineTo(6, 1)
            .stroke({ width: 0.9, color: 0xffffff, alpha: 0.18 });
        tailDown.y = halfH - 1;

        // Upward pointer tail (Portrait: bubble below nameplate)
        tailUp
            .poly([-8, 0, 8, 0, 0, -10])
            .fill({ color: 0x0b0f17, alpha: 0.48 })
            .moveTo(-8, 0)
            .lineTo(0, -10)
            .lineTo(8, 0)
            .stroke({ width: 2, color: seatColor, alpha: 0.96 })
            .moveTo(-6, -1)
            .lineTo(0, -8.2)
            .lineTo(6, -1)
            .stroke({ width: 0.9, color: 0xffffff, alpha: 0.18 });
        tailUp.y = -halfH + 1;

        headerTxt.position.set(-halfW + 13, -halfH + 8);
        bodyTxt.position.set(-halfW + 13, -halfH + 8 + headerTxt.height + 4);

        node.addChild(cardG, tailDown, tailUp, headerTxt, bodyTxt);
        node.alpha = 0;
        speechLayer.addChild(node);

        activeSpeechBubble = {
            playerIdx,
            text: cleanText,
            node,
            cardG,
            tailDown,
            tailUp,
            w,
            h,
            elapsedMs: 0,
            durationMs: Math.max(1200, durationMs),
            closing: false,
        };
        positionSpeechBubble(activeSpeechBubble);
    }

    function hideSpeechBubble(playerIdx?: number) {
        if (!activeSpeechBubble) return;
        if (typeof playerIdx === 'number' && playerIdx >= 0 && activeSpeechBubble.playerIdx !== playerIdx) return;
        activeSpeechBubble.closing = true;
        activeSpeechBubble.durationMs = Math.min(
            activeSpeechBubble.durationMs,
            activeSpeechBubble.elapsedMs + 220,
        );
    }

    function updateSpeechBubble(dt: number) {
        if (!activeSpeechBubble) return;
        positionSpeechBubble(activeSpeechBubble);
        if (!scenePaused) {
            activeSpeechBubble.elapsedMs += dt;
        }
        const { elapsedMs, durationMs } = activeSpeechBubble;
        if (elapsedMs >= durationMs) {
            destroyActiveBubbleNode();
            return;
        }
        const fadeIn = Math.min(1, elapsedMs / 130);
        const fadeOutStart = Math.max(130, durationMs - 260);
        const fadeOut = elapsedMs > fadeOutStart ? Math.max(0, 1 - (elapsedMs - fadeOutStart) / 260) : 1;
        activeSpeechBubble.node.alpha = Math.min(fadeIn, fadeOut);
    }

    interface ReactionParticle {
        node: Text;
        x: number;
        y: number;
        vx: number;
        vy: number;
        gravity: number;
        life: number;
        maxLife: number;
        baseScale: number;
    }
    const MAX_REACTION_PARTICLES = 36;
    const reactionParticles: ReactionParticle[] = [];

    function clearReactionParticles() {
        for (const rp of reactionParticles) {
            if (rp.node && !rp.node.destroyed) {
                try {
                    fxLayer.removeChild(rp.node);
                    rp.node.destroy();
                } catch {
                    /* ignore */
                }
            }
        }
        reactionParticles.length = 0;
    }

    function spawnReaction(playerIdx: number, emoji: string) {
        if (dead || playerIdx < 0 || playerIdx > 3 || !active[playerIdx]) return;
        const cleanEmoji = (emoji || '').trim();
        if (!cleanEmoji) return;
        if (multiplayerClient.isSeatMuted(playerIdx)) return;

        const plate = getNameplateScreenInfo(playerIdx);
        for (let i = 0; i < 3; i++) {
            while (reactionParticles.length >= MAX_REACTION_PARTICLES) {
                const oldest = reactionParticles.shift();
                if (oldest?.node && !oldest.node.destroyed) {
                    try {
                        fxLayer.removeChild(oldest.node);
                        oldest.node.destroy();
                    } catch {
                        /* ignore */
                    }
                }
            }
            const node = new Text({
                text: cleanEmoji,
                style: {
                    fontFamily: 'Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif',
                    fontSize: 24,
                },
            });
            node.anchor.set(0.5);
            node.eventMode = 'none';
            const spread = i - 1;
            const startX = plate.x + spread * 18 + (Math.random() - 0.5) * 10;
            const startY = plate.y - plate.h * 0.25 + (Math.random() - 0.5) * 6;
            node.position.set(startX, startY);
            fxLayer.addChild(node);

            reactionParticles.push({
                node,
                x: startX,
                y: startY,
                vx: spread * 26 + (Math.random() - 0.5) * 18,
                vy: -(68 + Math.random() * 28),
                gravity: 42,
                life: 0,
                maxLife: 1180 + Math.random() * 240,
                baseScale: 0.92 + Math.random() * 0.24,
            });
        }
    }

    function updateReactions(dt: number) {
        if (!reactionParticles.length || scenePaused) return;
        const dtSec = Math.max(0.001, dt / 1000);
        for (let i = reactionParticles.length - 1; i >= 0; i--) {
            const rp = reactionParticles[i];
            rp.life += dt;
            if (rp.life >= rp.maxLife || !rp.node || rp.node.destroyed) {
                if (rp.node && !rp.node.destroyed) {
                    try {
                        fxLayer.removeChild(rp.node);
                        rp.node.destroy();
                    } catch {
                        /* ignore */
                    }
                }
                reactionParticles.splice(i, 1);
                continue;
            }
            const t = rp.life / rp.maxLife;
            rp.vy += rp.gravity * dtSec;
            rp.x += rp.vx * dtSec;
            rp.y += rp.vy * dtSec;
            rp.node.position.set(rp.x, rp.y);
            const popScale = t < 0.16 ? 0.65 + (t / 0.16) * 0.45 : 1.1 - t * 0.18;
            rp.node.scale.set(rp.baseScale * popScale);
            rp.node.alpha = t > 0.62 ? Math.max(0, 1 - (t - 0.62) / 0.38) : 1;
        }
    }

    function updateChat(dt: number) {
        updateSpeechBubble(dt);
        updateReactions(dt);
    }

    async function pump() {
        if (pumping) return;
        pumping = true;
        while (queue.length && !dead) {
            const it = queue.shift()!;
            lines.push({ idx: it.idx, text: it.text, born: clock });
            if (lines.length > 6) lines.shift();
            if (it.voice) {
                await sfx.speak({ text: it.text, altText: it.alt, altLang: 'hi', lang, player: it.idx, gender: genderOf(it.idx), clipId: it.clipId });
            } else {
                const durMs = Math.max(2400, Math.min(4400, 1400 + it.text.length * 45));
                showSpeechBubble(it.idx, it.text, durMs);
                await delay(1400);
            }
            await delay(450);
        }
        pumping = false;
    }

    function enqueue(item: ChatItem, front = false) {
        item.text = banter.removeHahahaOnly(item.text);
        if (item.alt) item.alt = banter.removeHahahaOnly(item.alt);
        if (!item.text) return;
        if (queue.length > 5 && !front) return; // never flood
        if (front) queue.unshift(item);
        else queue.push(item);
        void pump();
    }

    // Equitable round-robin cycle across all AI players (Shahbaz, Mughal, Zoi, Kajal)
    let aiRoundRobinIndex = 0;
    function getNextRoundRobinAI(exclude: number = -1): number | null {
        const aiPool = [0, 1, 2, 3].filter((q) => q !== exclude && active[q] && isAI(q));
        if (!aiPool.length) return null;
        const selected = aiPool[aiRoundRobinIndex % aiPool.length];
        aiRoundRobinIndex = (aiRoundRobinIndex + 1) % aiPool.length;
        return selected;
    }

    const lastBanterMs = [0, 0, 0, 0];

    function canSpeakBanter(seatIdx: number, event: BanterEvent): boolean {
        if (store.get().settings.aiMute) return false;
        if (multiplayerClient.isSeatMuted(seatIdx)) return false;
        const nowMs = Date.now();
        const isHigh = HIGH_PRIORITY_BANTER_EVENTS.has(event);
        const minGap = isHigh ? BANTER_HIGH_PRIORITY_COOLDOWN_MS : BANTER_ROUTINE_COOLDOWN_MS;
        return nowMs - lastBanterMs[seatIdx] >= minGap;
    }

    /** Emit a personality-flavored local AI banter event with priority cooldown, emote reaction & per-seat mute gating. */
    function emitLocalBanter(
        event: BanterEvent,
        idx: number,
        vars?: Record<string, string>,
        chance = 1,
        forcedLineIdx?: number,
        personalityOverride?: AIPersonality,
    ) {
        if (idx < 0 || idx > 3 || !active[idx]) return;
        if (forcedLineIdx === undefined && !isAI(idx)) return;
        if (Math.random() > chance) return;
        if (!canSpeakBanter(idx, event)) return;
        const activePersonality = personalityOverride || personalityOf(idx);
        const line = pickBanterLine(
            event,
            lang,
            idx,
            vars,
            forcedLineIdx,
            activePersonality,
            genderOf(idx),
        );
        if (!line) return;
        lastBanterMs[idx] = Date.now();
        lastSpoke[idx] = clock;
        const emote = getPersonalityEmote(activePersonality, event);
        if (emote && (HIGH_PRIORITY_BANTER_EVENTS.has(event) || Math.random() < 0.45)) {
            spawnReaction(idx, emote);
        }
        enqueue({
            idx,
            text: line.text,
            alt: line.alt,
            priority: HIGH_PRIORITY_BANTER_EVENTS.has(event),
            voice: true,
            clipId: line.clipId,
        }, HIGH_PRIORITY_BANTER_EVENTS.has(event));
    }

    function emitRoundRobinBanter(event: BanterEvent, exclude = -1, vars?: Record<string, string>, chance = 1) {
        const nextAI = getNextRoundRobinAI(exclude);
        if (nextAI === null) return;
        emitLocalBanter(event, nextAI, vars, chance);
    }

    /** A computer player says something (if it's not a human seat). */
    function ai(cat: Cat, idx: number, vars?: Record<string, string>, chance = 1) {
        if (!active[idx] || !isAI(idx) || Math.random() > chance) return;
        if (store.get().settings.aiMute || multiplayerClient.isSeatMuted(idx)) return;
        const catToEvent: Partial<Record<Cat, BanterEvent>> = {
            capture: 'capture',
            victim: 'captured',
            lucky: 'lucky7',
            sixes: 'lucky_roll',
            double: 'lucky_roll',
            home: 'pawn_home',
            threat: 'home_stretch',
            escape: 'home_stretch',
            excuse: 'penalty',
            laughAt: 'penalty',
            win: 'win',
            praise: 'loss',
            sore: 'loss',
            leave: 'turn',
            ones: 'roll',
            advice: 'roll',
        };
        const mappedEvent = catToEvent[cat] || 'banter';
        if (!canSpeakBanter(idx, mappedEvent)) return;
        const l = pickBanterLine(mappedEvent, lang, idx, vars, undefined, personalityOf(idx), genderOf(idx));
        if (l) {
            lastBanterMs[idx] = Date.now();
            lastSpoke[idx] = clock;
            enqueue({ idx, text: l.text, alt: l.alt, priority: HIGH_PRIORITY_BANTER_EVENTS.has(mappedEvent), voice: true, clipId: l.clipId });
        }
    }

    /** Banter and event speech triggers use an equitable round-robin cycle across all AI players. */
    function anyAI(cat: Cat, not: number, vars?: Record<string, string>, chance = 1) {
        const nextAI = getNextRoundRobinAI(not);
        if (nextAI === null) return;
        ai(cat, nextAI, vars, chance);
    }
    const lastSpoke = [-1e9, -1e9, -1e9, -1e9];
    /** After every turn, the next AI in the round-robin cycle chips in with contextual dialogue. */
    function chatterAfterTurn(actor: number) {
        if (Math.random() < 0.55) {
            emitRoundRobinBanter('banter', actor, undefined, 1);
        }
    }

    function emitRivalryEvent(
        kind: RivalryCalloutKind,
        actorSeat: number,
        targetSeat: number,
        leaderPct: number,
        forcedLineIdx?: number,
    ) {
        if (dead || targetSeat < 0 || targetSeat > 3) return;
        const targetName = nameOf(targetSeat);
        const actorName = actorSeat >= 0 && actorSeat <= 3 ? nameOf(actorSeat) : '';
        const speakerSeat =
            actorSeat >= 0 && isAI(actorSeat)
                ? actorSeat
                : [0, 1, 2, 3].find((s) => s !== targetSeat && active[s] && isAI(s)) ?? -1;
        const speakerPersonality = speakerSeat >= 0 ? personalityOf(speakerSeat) : 'Strategist';
        const callout = getRivalryCalloutLine(speakerPersonality, kind, targetName, leaderPct, forcedLineIdx);

        // Local observer AI emoji reactions (online mode handles synced reactions via multiplayerClient)
        if (!isOnline()) {
            const emojiSets: Record<RivalryCalloutKind, string[]> = {
                dethrone_alert: ['🎯', '🚨', '😱', '🎯'],
                leader_hit: ['🔥', '🎯', '🚨', '🔥'],
                grudge_hit: ['🔥', '😱', '🎯', '🔥'],
            };
            const pool = emojiSets[kind] || emojiSets.dethrone_alert;
            const until = Date.now() + 2800;
            const nextReactions: Record<number, { seatIndex: number; emoji: string; until: number; key: number }> = {
                ...store.get().localReactions,
            };
            let added = false;
            for (let s = 0; s < 4; s++) {
                if (!active[s] || !isAI(s) || s === targetSeat || multiplayerClient.isSeatMuted(s)) continue;
                if (kind !== 'dethrone_alert' && s === actorSeat) continue;
                const emoji = pool[s % pool.length];
                nextReactions[s] = {
                    seatIndex: s,
                    emoji,
                    until,
                    key: Date.now() + s * 17 + Math.random(),
                };
                spawnReaction(s, emoji);
                added = true;
            }
            if (added) {
                store.patch({ localReactions: nextReactions });
                if (localReactionsTimer) clearTimeout(localReactionsTimer);
                localReactionsTimer = setTimeout(() => {
                    localReactionsTimer = null;
                    if (dead) return;
                    const nowMs = Date.now();
                    const kept: Record<number, { seatIndex: number; emoji: string; until: number; key: number }> = {};
                    for (const [k, v] of Object.entries(store.get().localReactions)) {
                        if (v.until > nowMs) kept[Number(k)] = v;
                    }
                    store.patch({ localReactions: kept });
                }, 2900);
            }
        }

        const icon = kind === 'dethrone_alert' ? '🚨' : kind === 'leader_hit' ? '🎯' : '🔥';
        const activeLang = store.get().settings.lang || lang;
        const targetLabel = targetName.toUpperCase();
        const actorLabel = (actorName || tr(activeLang, 'rivalryDefaultActor')).toUpperCase();
        const title =
            kind === 'dethrone_alert'
                ? tr(activeLang, 'rivalryTitleDethrone', { target: targetLabel, pct: String(Math.round(leaderPct)) })
                : kind === 'leader_hit'
                ? tr(activeLang, 'rivalryTitleLeaderHit', { actor: actorLabel, target: targetLabel })
                : tr(activeLang, 'rivalryTitleGrudge', { actor: actorLabel, target: targetLabel });

        const bannerId = Date.now();
        store.patch({
            rivalryBanner: {
                id: bannerId,
                kind,
                icon,
                title,
                message: callout,
                targetSeat,
                actorSeat,
                leaderPct: Math.round(leaderPct),
                until: bannerId + 4200,
            },
        });
        if (rivalryBannerTimer) clearTimeout(rivalryBannerTimer);
        rivalryBannerTimer = setTimeout(() => {
            rivalryBannerTimer = null;
            if (!dead && store.get().rivalryBanner?.id === bannerId) {
                store.patch({ rivalryBanner: null });
            }
        }, 4300);

        if (
            speakerSeat >= 0 &&
            isAI(speakerSeat) &&
            !store.get().settings.aiMute &&
            !multiplayerClient.isSeatMuted(speakerSeat)
        ) {
            lastBanterMs[speakerSeat] = Date.now();
            lastSpoke[speakerSeat] = clock;
            enqueue({ idx: speakerSeat, text: callout, priority: true, voice: true }, true);
        }
    }

    if (!isDemoSandbox) {
        bus.onRemoteAiBanter = (data) => {
            if (dead || !isOnline()) return;
            const ev = (data.event || 'banter') as BanterEvent;
            emitLocalBanter(
                ev,
                data.seatIndex,
                data.vars,
                1,
                data.lineIdx,
                data.personality as AIPersonality | undefined,
            );
        };

        bus.onRemoteRivalryEvent = (data) => {
            if (dead || !isOnline()) return;
            emitRivalryEvent(data.kind, data.actorSeat, data.targetSeat, data.leaderPct, data.lineIdx);
        };

        bus.react = (idx, emoji) => {
            if (dead || !active[idx]) return;
            spawnReaction(idx, emoji);
        };

        bus.onRemoteReaction = (idx, emoji) => {
            if (dead || !active[idx]) return;
            spawnReaction(idx, emoji);
        };

        bus.onSpeechStart = (idx, text, durationMs) => {
            if (dead || !active[idx]) return;
            showSpeechBubble(idx, text, durationMs ?? 3800);
        };

        bus.onSpeechEnd = (idx) => {
            if (dead) return;
            hideSpeechBubble(idx >= 0 ? idx : undefined);
        };

        bus.chat = (idx, text, o) => {
            if (!active[idx] || multiplayerClient.isSeatMuted(idx)) return;
            const trimmed = (text || '').trim();
            if (!trimmed) return;
            if (o?.voice === false && trimmed.length <= 4 && !/[a-zA-Z0-9\u0600-\u06FF\u0900-\u097F]/.test(trimmed)) {
                spawnReaction(idx, trimmed);
                return;
            }
            enqueue({ idx, text: trimmed, voice: o?.voice !== false }, true);
        };
    }

    let pendingRemoteRoll: { p: number; dice: [number, number] } | null = null;
    const pendingRemoteMoves: { p: number; dieIndex: number; tokenIndex: number; to: number; captures: { p: number; t: number }[]; reachedHome: boolean; passed?: boolean }[] = [];
    const pendingLocalMoves: { dieIndex: number; tokenIndex: number }[] = [];
    let latestRemoteTurn: number | null = null;
    let latestRemoteExtraTurn = false;
    let remoteTurnChangedPending = false;
    let turnEpoch = 0;

    function syncTokensFromServer() {
        if (!multiplayerClient.roomState?.tokens) return;
        for (let pl = 0; pl < 4; pl++) {
            if (multiplayerClient.roomState.tokens[pl]) {
                tokens[pl] = multiplayerClient.roomState.tokens[pl].slice();
            }
        }
    }

    function buildMoveFromServer(rp: number, dieIndex: number, tokenIndex: number, to: number, captures: { p: number; t: number }[], reachedHome: boolean, passed?: boolean): Move {
        const moveVal = dieIndex === 2 ? (dice[0] || 0) + (dice[1] || 0) : (dice[dieIndex] || 0);
        if (passed) {
            return { tok: tokenIndex, die: dieIndex, value: moveVal, to: tokens[rp][tokenIndex], captures: [], fromBase: false, reachesHome: false, combined: dieIndex === 2, passed: true } as any;
        }
        return optionsNow.find((o) => o.die === dieIndex && o.tok === tokenIndex)
            || legalMovesForTurn(tokens, rp, dice, diceUsed, active).find((o) => o.die === dieIndex && o.tok === tokenIndex)
            || (dieIndex === 2 ? findCombinedSprintMove(tokens, rp, tokenIndex, dice, diceUsed, active) : undefined)
            || {
                tok: tokenIndex,
                to,
                die: dieIndex,
                value: moveVal,
                captures: captures || [],
                fromBase: tokens[rp][tokenIndex] === IN_BASE,
                reachesHome: !!reachedHome,
                combined: dieIndex === 2,
            };
    }

    if (!isDemoSandbox) {
        bus.onRemoteDiceRolled = (rp, rolledDice, lucky, _streakForfeited) => {
        if (lucky) {
            popup('lucky', 'LUCKY 7!', `${nameOf(rp)} rolled Lucky 7 (counts as 6+6)!`, 2500);
            sfx.fanfare();
        }

        // If current was desynced from active roller, abort stale turn cleanly and align to rp
        if (current !== rp) {
            latestRemoteTurn = rp;
            remoteTurnChangedPending = true;
            bumpTurnEpoch();
            if (waitRoll) {
                const r = waitRoll;
                waitRoll = null;
                waitRollTarget = -1;
                r(undefined);
            }
            if (waitChoice) {
                const c = waitChoice;
                waitChoice = null;
                c(undefined as any);
            }
            current = rp;
            diceColor = COLORS[rp];
            targetYaw = store.get().settings.rotate ? YAW_FOR[rp] : 0;
            publish();
        }

        // Resolve waiter if it belongs to this player
        if (waitRoll && (waitRollTarget === rp || waitRollTarget === -1 || current === rp)) {
            const r = waitRoll;
            waitRoll = null;
            waitRollTarget = -1;
            r([rolledDice[0], rolledDice[1]]);
        } else {
            pendingRemoteRoll = { p: rp, dice: [rolledDice[0], rolledDice[1]] };
        }
        refreshTurnText();
        syncHand();
    };

    bus.onRemotePawnMoved = (rp, dieIndex, tokenIndex, to, captures, reachedHome, passed) => {
        // Echo filter: if this is our own local tap already applied optimistically, skip it!
        // (If NOT in pendingLocalMoves, the server auto-played it on timeout — animate it normally.)
        if (isOnline() && rp === multiplayerClient.myPlayerIndex) {
            const locIdx = pendingLocalMoves.findIndex((pm) => pm.dieIndex === dieIndex && pm.tokenIndex === tokenIndex);
            if (locIdx !== -1) {
                pendingLocalMoves.splice(locIdx, 1);
                return;
            }
        }

        if (current !== rp && !remoteTurnChangedPending) {
            current = rp;
            diceColor = COLORS[rp];
            publish();
        }
        if (rp === multiplayerClient.myPlayerIndex) {
            bus.onGulDecision = undefined;
            store.patch({ gulPrompt: null, captureNotice: null, skipCapturePrompt: null });
        }
        if (passed) {
            diceUsed = [true, true];
            popup('info', 'PASSED', `${nameOf(rp)} passed the turn!`, 2000);
            if (waitChoice && current === rp) {
                const r = waitChoice;
                waitChoice = null;
                r(buildMoveFromServer(rp, dieIndex, tokenIndex, to, captures, reachedHome, true));
                return;
            }
            pendingRemoteMoves.push({ p: rp, dieIndex, tokenIndex, to, captures, reachedHome, passed: true });
            return;
        }
        if (waitChoice && current === rp) {
            const m = buildMoveFromServer(rp, dieIndex, tokenIndex, to, captures, reachedHome, false);
            const r = waitChoice;
            waitChoice = null;
            r(m);
            return;
        }
        pendingRemoteMoves.push({ p: rp, dieIndex, tokenIndex, to, captures, reachedHome, passed: false });
        refreshTurnText();
        syncHand();
    };

    bus.onRemotePenaltyApplied = (rp: number, tokenIndices: number[]) => {
        void penalize(rp, tokenIndices);
    };

    bus.onRemoteAbandonedPairCaptured = (rp: number, captures: AbandonedPairCapture[]) => {
        void applyAbandonedPairCaptures(rp, captures);
    };

    bus.onRemoteGameOver = (remoteWinner: number) => {
        sfx.stopHeartbeat();
        bumpTurnEpoch();
        winner = remoteWinner;
        bus.onGulDecision = undefined;
        store.patch({ gulPrompt: null, captureNotice: null, skipCapturePrompt: null });
        if (waitChoice) {
            const c = waitChoice;
            waitChoice = null;
            c(undefined as any);
        }
        if (waitRoll) {
            const r = waitRoll;
            waitRoll = null;
            waitRollTarget = -1;
            r(undefined);
        }
        if (turnChangeResolver) {
            const res = turnChangeResolver;
            turnChangeResolver = null;
            res(remoteWinner);
        }
        finish();
    };

    bus.onRemoteTurnChanged = (newTurn: number, extraTurn?: boolean) => {
        sfx.stopHeartbeat();
        latestRemoteTurn = newTurn;
        latestRemoteExtraTurn = !!extraTurn;
        remoteTurnChangedPending = true;
        bumpTurnEpoch();
        pendingLocalMoves.length = 0;
        // Purge pending remote moves that belonged to older turns
        for (let i = pendingRemoteMoves.length - 1; i >= 0; i--) {
            if (pendingRemoteMoves[i].p !== newTurn) {
                pendingRemoteMoves.splice(i, 1);
            }
        }
        clearHighlights();
        bus.onGulDecision = undefined;
        store.patch({ gulPrompt: null, captureNotice: null, skipCapturePrompt: null });

        // Every turn_changed starts an unrolled turn (including extra turns for the same player)
        pendingRemoteRoll = null;

        // Resynchronize tokens with authoritative server state
        syncTokensFromServer();

        if (turnChangeResolver) {
            const res = turnChangeResolver;
            turnChangeResolver = null;
            remoteTurnChangedPending = false;
            res(newTurn);
        }

        // Always interrupt active waiters from previous turn even if current was pre-aligned
        if (waitChoice) {
            const c = waitChoice;
            waitChoice = null;
            c(undefined as any);
        }
        if (waitRoll) {
            const r = waitRoll;
            waitRoll = null;
            waitRollTarget = -1;
            r(undefined as any);
        }
        current = newTurn;
        diceColor = COLORS[newTurn];
        flyT = -1;
        flying = [];
        flyHoldingResult = false;
        targetYaw = store.get().settings.rotate ? YAW_FOR[newTurn] : 0;
        publish();
        refreshTurnText();
        syncHand();
    };

    bus.onRoomStateSynced = (state: any) => {
        if (!state || state.phase !== 'playing') return;
        latestRemoteTurn = state.currentTurn;
        latestRemoteExtraTurn = false;
        remoteTurnChangedPending = true;
        bumpTurnEpoch();
        pendingLocalMoves.length = 0;
        pendingRemoteMoves.length = 0;
        clearHighlights();
        bus.onGulDecision = undefined;
        store.patch({ gulPrompt: null, captureNotice: null, skipCapturePrompt: null });

        syncTokensFromServer();
        if (state.dice && state.currentTurn !== undefined) {
            pendingRemoteRoll = { p: state.currentTurn, dice: [state.dice[0], state.dice[1]] };
        } else {
            pendingRemoteRoll = null;
        }

        if (turnChangeResolver) {
            const res = turnChangeResolver;
            turnChangeResolver = null;
            remoteTurnChangedPending = false;
            res(state.currentTurn);
        }
        if (waitChoice) {
            const c = waitChoice;
            waitChoice = null;
            c(undefined as any);
        }
        if (waitRoll) {
            const r = waitRoll;
            waitRoll = null;
            waitRollTarget = -1;
            r(undefined);
        }
        current = state.currentTurn;
        diceColor = COLORS[current];
        flyT = -1;
        flying = [];
        flyHoldingResult = false;
        targetYaw = store.get().settings.rotate ? YAW_FOR[current] : 0;
        publish();
        refreshTurnText();
        syncHand();
        };
    }

    // ---------------------------------------------------------------- input
    // Humans can tap either a die first OR tap a movable token directly.
    // If a token is tapped directly, the game smart-matches the appropriate die instantly!
    function onDieTap(i: number) {
        if (isDemoSandbox) return;
        clearPendingTap();
        if (!isOnline() && localTurnAutoPlay) return;
        if (isOnline()) {
            const myIdx = multiplayerClient.myPlayerIndex;
            const serverTurn = multiplayerClient.roomState?.currentTurn;
            // If server says it is my turn, synchronize current immediately so clicks are never locked out
            if (myIdx !== null && serverTurn === myIdx && current !== myIdx) {
                current = myIdx;
                diceColor = COLORS[myIdx];
                publish();
                refreshTurnText();
            }

            if (myIdx !== current) {
                // Strict turn locking: ignore taps on non-active screens
                return;
            }
            if (waitRoll) {
                const rollEpoch = turnEpoch;
                const currentWaitRoll = waitRoll;
                let rollResolved = false;
                const resolveInFlight = (val?: [number, number]) => {
                    if (rollResolved) return;
                    rollResolved = true;
                    turnAbortCallbacks.delete(abortRoll);
                    currentWaitRoll(val);
                };
                const abortRoll = () => resolveInFlight(undefined);
                turnAbortCallbacks.add(abortRoll);
                waitRoll = null;
                sfx.tap();
                void multiplayerClient.rollDice().then((res) => {
                    if (dead || turnEpoch !== rollEpoch) {
                        resolveInFlight(undefined);
                        return;
                    }
                    if (res?.ok && res.dice) {
                        if (pendingRemoteRoll?.p === myIdx) pendingRemoteRoll = null;
                        syncWish();
                        resolveInFlight(res.dice);
                    } else if (pendingRemoteRoll?.p === myIdx) {
                        const d = pendingRemoteRoll.dice;
                        pendingRemoteRoll = null;
                        syncWish();
                        resolveInFlight(d);
                    } else if (multiplayerClient.roomState?.currentTurn === myIdx && multiplayerClient.roomState?.dice) {
                        pendingRemoteRoll = null;
                        syncWish();
                        resolveInFlight(multiplayerClient.roomState.dice);
                    } else {
                        turnAbortCallbacks.delete(abortRoll);
                        // Restore waitRoll if still our turn and no dice rolled yet
                        if (multiplayerClient.roomState && multiplayerClient.roomState.currentTurn !== myIdx) {
                            current = multiplayerClient.roomState.currentTurn;
                            diceColor = COLORS[current];
                            publish();
                            refreshTurnText();
                            resolveInFlight(undefined);
                        } else if (!rollResolved) {
                            waitRoll = currentWaitRoll;
                            syncWish();
                        }
                        if (res && !res.ok) {
                            console.warn('Roll dice rejected by server:', res.error);
                            void multiplayerClient.syncState();
                        }
                    }
                });
                return;
            }
        }
        if (waitRoll && !isAI(current)) {
            sfx.tap();
            const r = waitRoll;
            waitRoll = null;
            syncWish();
            r();
            return;
        }
        if (waitChoice && (!isOnline() ? !isAI(current) : multiplayerClient.myPlayerIndex === current)) {
            if (i !== 0 && i !== 1) return;
            if (diceUsed[i]) return;
            if (!optionsNow.some((m) => m.die === i)) {
                if (!diceUsed[0] && !diceUsed[1] && legalCombinedSprintMoves(tokens, current, dice, diceUsed, active).length > 0) {
                    const hintTotal = (dice[0] ?? 0) + (dice[1] ?? 0);
                    const hintMsg = tr(lang, 'doubleClickCombinedHint', { total: String(hintTotal) });
                    multiplayerClient.showToast(hintMsg, 'info', 2800);
                    setStatus(hintMsg);
                    flashDies();
                }
                return;
            }
            sfx.tap();
            selDie = i;
            dieConfirmed = true;
            setStatus(tr(lang, 'pickToken'));
            refreshHighlights();
            syncHand();
        }
    }

    function executePlayerMove(m: Move) {
        clearPendingTap();
        if (!waitChoice) return;
        dieConfirmed = true;
        sfx.tap();

        const proceedWithMove = () => {
            sfx.stopHeartbeat();
            if (shouldPromptGulChoice(tokens, current, m.value, m.die, dice, turnInitialTokens, m.tok)) {
                store.patch({
                    gulPrompt: {
                        p: current,
                        tokenIndex: m.tok,
                        dieIndex: m.die,
                        value: m.value,
                    },
                });
                const handleGulDecision = (decision: 'gul' | 'pass') => {
                    if (!isOnline() && localTurnAutoPlay) return;
                    bus.onGulDecision = undefined;
                    if (decision === 'gul') {
                        dieConfirmed = true;
                        sfx.tap();
                        if (isOnline()) {
                            pendingLocalMoves.push({ dieIndex: m.die, tokenIndex: m.tok });
                            void multiplayerClient.movePawn(m.die, m.tok, 'gul').then((res) => {
                                if (res && !res.ok && !dead) {
                                    const idx = pendingLocalMoves.findIndex((pm) => pm.dieIndex === m.die && pm.tokenIndex === m.tok);
                                    if (idx !== -1) pendingLocalMoves.splice(idx, 1);
                                    void multiplayerClient.syncState();
                                }
                            });
                        }
                        const r = waitChoice;
                        waitChoice = null;
                        if (r) r(m);
                    } else {
                        dieConfirmed = true;
                        sfx.tap();
                        if (isOnline()) {
                            pendingLocalMoves.push({ dieIndex: m.die, tokenIndex: m.tok });
                            void multiplayerClient.movePawn(m.die, m.tok, 'pass').then((res) => {
                                if (res && !res.ok && !dead) {
                                    const idx = pendingLocalMoves.findIndex((pm) => pm.dieIndex === m.die && pm.tokenIndex === m.tok);
                                    if (idx !== -1) pendingLocalMoves.splice(idx, 1);
                                    void multiplayerClient.syncState();
                                }
                            });
                        }
                        diceUsed = [true, true];
                        clearHighlights();
                        popup('info', 'PASSED', `${nameOf(current)} passed the turn!`, 2000);
                        const r = waitChoice;
                        waitChoice = null;
                        if (r) r({ ...m, reachesHome: false, to: tokens[current][m.tok], passed: true } as any);
                    }
                };
                bus.onGulDecision = handleGulDecision;
                store.registerSceneTurnHandlers({ onGulDecision: handleGulDecision });
                return;
            }

            if (isOnline()) {
                // Track local move so server echo does not double-move or consume next die
                pendingLocalMoves.push({ dieIndex: m.die, tokenIndex: m.tok });
                void multiplayerClient.movePawn(m.die, m.tok, 'gul').then((res) => {
                    if (res && !res.ok && !dead) {
                        const idx = pendingLocalMoves.findIndex((pm) => pm.dieIndex === m.die && pm.tokenIndex === m.tok);
                        if (idx !== -1) pendingLocalMoves.splice(idx, 1);
                        void multiplayerClient.syncState();
                    }
                });
                // Execute move locally immediately for zero-latency instant response!
                const r = waitChoice;
                waitChoice = null;
                if (r) r(m);
                return;
            }

            const r = waitChoice;
            waitChoice = null;
            if (r) r(m);
        };

        const wouldSkipCaptureMove = (() => {
            if (!turnObligation || turnObligation.required <= 0) return false;
            if (turnCapturesTaken >= turnObligation.required) return false;
            const afterCaps = turnCapturesTaken + (m.captures.length > 0 ? 1 : 0);
            if (afterCaps >= turnObligation.required) return false;
            if (m.combined || m.die === 2) return true;

            // Never warn when playing Step 1 of a valid combinedCaptures or pairCaptures plan (when required === 1)
            if (turnObligation.required === 1 && !diceUsed[0] && !diceUsed[1]) {
                const isStep1OfCombined = turnObligation.combinedCaptures.some(
                    (c) => c.tokenIdx === m.tok && c.diceOrder[0] === m.die,
                );
                if (isStep1OfCombined) return false;

                const destKey = m.to >= 0 && m.to <= LAST_TRACK ? String(globalIdx(current, m.to)) : null;
                if (destKey) {
                    const isStep1OfPair = turnObligation.pairCaptures.some(
                        (pc) =>
                            pc.targetSquareKey === destKey &&
                            ((pc.tokens[0] === m.tok && m.die === 0) || (pc.tokens[1] === m.tok && m.die === 1)),
                    );
                    if (isStep1OfPair) return false;
                }
            }

            const sim = tokens.map((row) => row.slice());
            sim[current][m.tok] = m.to;
            for (const c of m.captures) sim[c.p][c.t] = IN_BASE;
            const nextUsed: [boolean, boolean] = [diceUsed[0], diceUsed[1]];
            nextUsed[m.die] = true;
            if (nextUsed[0] && nextUsed[1]) return true;

            const remOb = evaluateCaptureObligation(sim, current, dice, active, nextUsed);
            return afterCaps + remOb.required < turnObligation.required;
        })();

        if (wouldSkipCaptureMove) {
            const isFreeWarning = captureWarningActive();
            const activeHumanCount = [0, 1, 2, 3].filter((s) => active[s] && !isAI(s)).length;
            const isSoloVsAiOrOnline = isOnline()
                ? multiplayerClient.myPlayerIndex === current
                : activeHumanCount === 1 && !isAI(current);
            const isAdPenaltySave =
                !isFreeWarning &&
                store.get().settings.captureWarningMode !== 'off' &&
                matchCount > 3 &&
                penaltySaveUsed[current] < 2 &&
                isSoloVsAiOrOnline;

            if (isFreeWarning || isAdPenaltySave) {
                sfx.heartbeat();
                store.patch({
                    skipCapturePrompt: {
                        seat: current,
                        requireAd: isAdPenaltySave,
                        usesRemaining: isAdPenaltySave ? 2 - penaltySaveUsed[current] : undefined,
                        message: isAdPenaltySave
                            ? isRewardedAdsEnabled()
                                ? 'A missed-capture penalty is unavoidable if you move this token! Watch an Ad to save yourself from penalty and pick another token.'
                                : 'A missed-capture penalty is unavoidable if you move this token! Use a Free Save (up to 2x per match) to pick another token.'
                            : 'This move leaves your capture requirement unmet. Every candidate token(s) with a capture option that did not capture will go back to base. Continue anyway?',
                    },
                });
                const handleSkipCaptureDecision = (decision: 'continue' | 'back' | 'save_ad') => {
                    bus.onSkipCaptureDecision = undefined;
                    sfx.stopHeartbeat();
                    if (decision === 'save_ad') {
                        penaltySaveUsed[current] = Math.min(2, penaltySaveUsed[current] + 1);
                        return;
                    }
                    if (decision === 'continue') {
                        proceedWithMove();
                    }
                };
                bus.onSkipCaptureDecision = handleSkipCaptureDecision;
                store.registerSceneTurnHandlers({ onSkipCaptureDecision: handleSkipCaptureDecision });
                return;
            }
        }

        proceedWithMove();
    }

    const DOUBLE_TAP_WINDOW_MS = 250;

    function handleLocalCombinedMove(tokIdx: number): boolean {
        if (!waitChoice) return false;
        if (!isOnline() && (localTurnAutoPlay || isAI(current))) return false;
        if (isOnline() && multiplayerClient.myPlayerIndex !== current) return false;
        const stSnap = store.get();
        if (stSnap.gulPrompt || stSnap.skipCapturePrompt) return false;

        const combinedMove = findCombinedSprintMove(tokens, current, tokIdx, dice, diceUsed, active);
        if (!combinedMove) return false;
        selDie = 2;
        executePlayerMove(combinedMove);
        return true;
    }

    function resolveTappedPlayerToken(hitView: TokView, ev?: FederatedPointerEvent): TokView {
        if (!ev?.global || dead || tokenLayer.destroyed) return hitView;
        const pt = tokenLayer.toLocal(ev.global);
        let bestMovable: TokView | null = null;
        let bestMovableDist = Infinity;
        let bestAny: TokView | null = null;
        let bestAnyDist = Infinity;
        const kind = seatTokenKind(current);
        const visualCyNorm = getTokenVisualCenterNorm(kind);
        const playerViews = views[current] || [];
        for (const cand of playerViews) {
            if (!cand?.c || !cand.c.visible || cand.collapsed || cand.c.destroyed) continue;
            const scaleMag = Math.max(8, Math.abs(cand.c.scale.y));
            const isCrowded = cand.crowdScale < 0.99;
            const cx = cand.c.x;
            const cy = cand.c.y + visualCyNorm * scaleMag;
            const dx = (pt.x - cx) / (isCrowded ? 0.62 : 0.74);
            const dy = (pt.y - cy) / (isCrowded ? 0.82 : 0.94);
            const normDist = Math.hypot(dx, dy);
            if (normDist <= scaleMag) {
                const d = Math.hypot(pt.x - cx, pt.y - cy);
                if (cand.movable && d < bestMovableDist) {
                    bestMovable = cand;
                    bestMovableDist = d;
                }
                if (d < bestAnyDist) {
                    bestAny = cand;
                    bestAnyDist = d;
                }
            }
        }
        return bestMovable || bestAny || hitView;
    }

    function onTokenTap(v: TokView) {
        if (isDemoSandbox) return;
        if (!isOnline() && localTurnAutoPlay) return;
        if (!waitChoice) return;
        const stSnap = store.get();
        if (stSnap.gulPrompt || stSnap.skipCapturePrompt) return;
        if (isOnline()) {
            const myIdx = multiplayerClient.myPlayerIndex;
            const serverTurn = multiplayerClient.roomState?.currentTurn;
            if (myIdx !== null && serverTurn === myIdx && current !== myIdx) {
                current = myIdx;
                diceColor = COLORS[myIdx];
                publish();
                refreshTurnText();
            }
            if (myIdx !== current || v.p !== myIdx) {
                return;
            }
        }
        if (!isOnline() && isAI(current)) return;
        if (v.p !== current) return;

        const singleMove = resolvePawnTapMove(
            tokens,
            current,
            v.t,
            optionsNow,
            selDie,
            dieConfirmed,
            dice,
            diceUsed,
        );

        const combinedCandidate = findCombinedSprintMove(tokens, current, v.t, dice, diceUsed, active);
        const eligibleForDoubleTap = !!combinedCandidate && (!dieConfirmed || !singleMove);

        const showSingleClickCombinedHint = () => {
            if (combinedCandidate) {
                const hintTotal = (dice[0] ?? 0) + (dice[1] ?? 0);
                const hintMsg = tr(lang, 'doubleClickCombinedHint', { total: String(hintTotal) });
                multiplayerClient.showToast(hintMsg, 'info', 2800);
                setStatus(hintMsg);
            } else {
                setStatus(tr(lang, 'pieceNeedsOtherDie'));
            }
            flashDies();
        };

        if (!eligibleForDoubleTap) {
            clearPendingTap();
            if (!singleMove) {
                showSingleClickCombinedHint();
                return;
            }
            selDie = singleMove.die;
            executePlayerMove(singleMove);
            return;
        }

        // Second quick tap on the same eligible on-path pawn fires a combined sprint!
        if (pendingTapState && pendingTapState.tok === v.t) {
            clearPendingTap();
            if (!handleLocalCombinedMove(v.t) && singleMove) {
                selDie = singleMove.die;
                executePlayerMove(singleMove);
            }
            return;
        }

        // First tap on an eligible double-tap pawn: wait 250ms only for this case so
        // non-eligible single taps keep 0ms latency. Single tap NEVER executes combined.
        clearPendingTap();
        const savedEpoch = turnEpoch;
        const savedTok = v.t;
        const timer = setTimeout(() => {
            if (pendingTapState && pendingTapState.timer === timer) {
                pendingTapState = null;
            }
            if (dead || !waitChoice || turnEpoch !== savedEpoch) return;
            if (!isOnline() && (localTurnAutoPlay || isAI(current))) return;
            if (isOnline() && multiplayerClient.myPlayerIndex !== current) return;
            if (!singleMove) {
                showSingleClickCombinedHint();
                return;
            }
            selDie = singleMove.die;
            executePlayerMove(singleMove);
        }, DOUBLE_TAP_WINDOW_MS);
        pendingTapState = { tok: savedTok, timer, epoch: savedEpoch };
    }
    function flashDies() {
        dieFlash = 900;
        sfx.tap();
    }
    if (!isDemoSandbox) {
        bus.setWishInGame = (seat: number, wish: [number, number] | null) => {
            if (seat < 0 || seat > 3 || wishUsed[seat]) return;
            const cleanWish: [number, number] | null =
                wish && wish[0] >= 1 && wish[0] <= 6 && wish[1] >= 1 && wish[1] <= 6 && !(wish[0] === 6 && wish[1] === 6)
                    ? [wish[0], wish[1]]
                    : null;
            cfgs[seat] = { ...cfgs[seat], wish: cleanWish };
            wishRollsRemaining[seat] = cleanWish ? 4 : 0;
            store.patchPlayer(seat, { wish: cleanWish });
            if (isOnline()) {
                multiplayerClient.setWish(cleanWish);
            }
            syncWish();
        };
        bus.wish = () => {
        if (!waitRoll || isAI(current)) return;
        const w = cfgs[current]?.wish;
        if (!w || wishUsed[current] || wishRollsRemaining[current] > 0) return;
        if (isOnline()) {
            const myIdx = multiplayerClient.myPlayerIndex;
            if (myIdx !== current) return;
            const wishEpoch = turnEpoch;
            wishUsed[current] = true;
            wishRollsRemaining[current] = 0;
            cfgs[current] = { ...cfgs[current], wish: null };
            const currentWaitRoll = waitRoll;
            let wishResolved = false;
            const resolveWish = (val?: [number, number]) => {
                if (wishResolved) return;
                wishResolved = true;
                turnAbortCallbacks.delete(abortWish);
                currentWaitRoll(val);
            };
            const abortWish = () => resolveWish(undefined);
            turnAbortCallbacks.add(abortWish);
            waitRoll = null;
            syncWish();
            sfx.tap();
            void multiplayerClient.rollDice(true).then((res) => {
                if (dead || turnEpoch !== wishEpoch) {
                    resolveWish(undefined);
                    return;
                }
                if (res?.ok && res.dice) {
                    if (pendingRemoteRoll?.p === myIdx) pendingRemoteRoll = null;
                    syncWish();
                    resolveWish(res.dice);
                } else if (pendingRemoteRoll?.p === myIdx) {
                    const d = pendingRemoteRoll.dice;
                    pendingRemoteRoll = null;
                    syncWish();
                    resolveWish(d);
                } else if (multiplayerClient.roomState?.currentTurn === myIdx && multiplayerClient.roomState?.dice) {
                    pendingRemoteRoll = null;
                    syncWish();
                    resolveWish(multiplayerClient.roomState.dice);
                } else {
                    turnAbortCallbacks.delete(abortWish);
                    wishUsed[current] = false;
                    cfgs[current] = { ...cfgs[current], wish: w };
                    wishRollsRemaining[current] = 0;
                    if (!wishResolved) {
                        waitRoll = currentWaitRoll;
                        syncWish();
                    }
                }
            });
            return;
        }
        wishUsed[current] = true;
        wishRollsRemaining[current] = 0;
        cfgs[current] = { ...cfgs[current], wish: null };
        store.patchPlayer(current, { wish: null });
        if (!isAI(current) && isLocalMissionSeat(current)) {
            recordAdaptiveWishChoice([w[0], w[1]]);
        }
        const r = waitRoll;
        waitRoll = null;
        syncWish();
        r([w[0], w[1]]);
        };
    }
    function syncWish() {
        if (isDemoSandbox) return;
        const viewSeat = isOnline()
            ? (multiplayerClient.myPlayerIndex ?? current)
            : !isAI(current)
            ? current
            : Math.max(0, [0, 1, 2, 3].find((s) => active[s] && !isAI(s)) ?? current);

        if (isOnline() && multiplayerClient.roomState?.players[viewSeat]) {
            const rp = multiplayerClient.roomState.players[viewSeat]!;
            if (typeof rp.wishUsed === 'boolean') wishUsed[viewSeat] = rp.wishUsed;
            if (rp.wish !== undefined) cfgs[viewSeat] = { ...cfgs[viewSeat], wish: rp.wish };
            if (typeof rp.wishRollsRemaining === 'number') wishRollsRemaining[viewSeat] = rp.wishRollsRemaining;
        }

        const consumed = !!wishUsed[viewSeat];
        const w = consumed ? null : (cfgs[viewSeat]?.wish || null);
        const rollsLeft = w ? Math.max(0, wishRollsRemaining[viewSeat] || 0) : 0;
        const usable =
            !consumed &&
            !!w &&
            rollsLeft === 0 &&
            viewSeat === current &&
            !isAI(current) &&
            !!waitRoll;
        store.patch({
            wishNums: w,
            wishUsable: usable,
            wishRollsRemaining: rollsLeft,
            wishConsumedThisMatch: consumed,
            isWaitingRoll: !!waitRoll && (isOnline() ? multiplayerClient.myPlayerIndex === current : !isAI(current)),
        });
    }

    function refreshHighlights() {
        if (isOnline() && multiplayerClient.myPlayerIndex !== current) {
            clearHighlights();
            return;
        }
        const mine = optionsNow.filter((m) => m.die === selDie);
        for (const v of views[current]) v.movable = mine.some((m) => m.tok === v.t);
    }
    function clearHighlights() {
        for (const row of views) for (const v of row) v.movable = false;
    }

    // ---------------------------------------------------------------- announcements
    function popup(kind: 'lucky' | 'penalty' | 'info', title: string, sub: string, ms: number) {
        if (isDemoSandbox) return;
        store.patch({ popup: { kind, title, sub } });
        void delay(ms).then(() => {
            const cur = store.get().popup;
            if (cur && cur.title === title) store.patch({ popup: null });
        });
    }

    const isLocalMissionSeat = (seatIdx: number): boolean => {
        if (isOnline()) {
            return seatIdx === multiplayerClient.myPlayerIndex;
        }
        if (isAI(seatIdx)) return false;
        const st = store.get();
        return seatIdx === resolvePersonalSeat(st.players, active, false, undefined);
    };

    // ---------------------------------------------------------------- the game flow
    async function rollDice(p: number, forced?: [number, number], expectedEpoch?: number): Promise<{ a: number; b: number; lucky: boolean }> {
        clearPendingTap();
        if (!isOnline() && !forced && cfgs[p]?.wish && !wishUsed[p] && wishRollsRemaining[p] > 0) {
            wishRollsRemaining[p] = Math.max(0, wishRollsRemaining[p] - 1);
            syncWish();
        }
        let a = forced ? forced[0] : randDie();
        let b = forced ? forced[1] : randDie();
        const rawRollSum = a + b;
        const lucky = luckySevenAllowed(tokens, p) && isLuckySum(a, b) && !(a === 6 && b === 6);
        if (!isOnline() && isLocalMissionSeat(p) && rawRollSum === 7) {
            recordMissionEvent('lucky7', 1);
        }
        const dur = 850 / SPEED; // the dice tumble twice as long as the original 850 ms
        diceUsed = [true, true];
        diceColor = COLORS[p];
        startFly(p, a, b, dur);
        await delay(dur + 150, expectedEpoch !== undefined);
        flyHoldingResult = false;
        if (expectedEpoch !== undefined && isOnline() && turnEpoch !== expectedEpoch) {
            return { a, b, lucky };
        }
        dice = [a, b];
        diceUsed = [false, false];
        if (lucky) {
            await delay(700, expectedEpoch !== undefined);
            if (expectedEpoch !== undefined && isOnline() && turnEpoch !== expectedEpoch) {
                return { a, b, lucky };
            }
            a = 6;
            b = 6;
            dice = [6, 6];
            sfx.fanfare();
            popup('lucky', tr(lang, 'luckyT'), tr(lang, 'luckyS'), 3600);
            void sfx.speak({ text: tr(lang, 'sayLucky'), lang, player: p, gender: genderOf(p), cancelCurrent: true });
            anyAI('lucky', p, undefined, 0.8);
            await delay(2800, expectedEpoch !== undefined);
        }
        return { a, b, lucky };
    }

    function movesFor(p: number): Move[] {
        return legalMovesForTurn(tokens, p, dice, diceUsed, active);
    }

    async function moveToken(p: number, m: Move, expectedEpoch?: number) {
        const v = views[p][m.tok];
        const from = tokens[p][m.tok];
        const pts: [number, number][] = [boardPos(p, from, m.tok)];
        if (from === IN_BASE) pts.push(boardPos(p, 0, m.tok));
        else for (let r = from + 1; r <= m.to; r++) pts.push(boardPos(p, r, m.tok));
        const kind = seatTokenKind(p);
        const loco = getTokenLocomotion(kind, from === IN_BASE);
        const steps = Math.max(0, pts.length - 1);
        const isBurnoutSprint = kind === 'default' && from >= 0 && !m.fromBase && steps >= 9;

        if (isBurnoutSprint) {
            const revMs = 450;
            v.burnoutPhase = 'rev';
            v.burnoutStartedAt = now;
            v.burnoutRevDurationMs = revMs;
            v.burnoutEmitAccumMs = 0;
            sfx.playBurnoutLaunch(revMs);
            await delay(revMs, expectedEpoch !== undefined);
            if (dead || (expectedEpoch !== undefined && isOnline() && turnEpoch !== expectedEpoch)) {
                v.burnoutPhase = 'none';
                return;
            }
            v.burnoutPhase = 'sprint';
            v.burnoutEmitAccumMs = 0;
            await tween(v, pts, 125, 0, expectedEpoch, 'skid', true);
            v.burnoutPhase = 'none';
            if (!dead && (expectedEpoch === undefined || !isOnline() || turnEpoch === expectedEpoch)) {
                emitBrakeBurst(v);
            }
        } else {
            if (kind === 'default') {
                sfx.carMove(Math.min(2600, steps * loco.stepMs));
            }
            // the token keeps its old logical position until the move ends
            await tween(v, pts, loco.stepMs, loco.hop, expectedEpoch, loco.mode, false);
            if (!dead && !prefersReducedMotion() && (kind === 'hero_hulk' || kind === 'hero_thor' || kind === 'wrestler' || kind === 'weightlifter' || kind === 'elephant' || kind === 'gorilla') && steps >= 2) {
                shakeMag = Math.max(shakeMag, kind === 'hero_hulk' ? 5.5 : 3.5);
            }
        }
        // Never overwrite authoritative synced state if turn already changed mid-animation
        if (expectedEpoch === undefined || !isOnline() || turnEpoch === expectedEpoch) {
            tokens[p][m.tok] = m.to;
        }
    }

    async function sendHome(p: number, t: number, ms: number) {
        const v = views[p][t];
        const from = boardPos(p, tokens[p][t], t);
        const to = boardPos(p, IN_BASE, t);
        const kind = seatTokenKind(p);
        const loco = getTokenLocomotion(kind, false);
        const grounded = loco.mode === 'slither' || loco.mode === 'skid';
        const returnMode =
            loco.mode === 'fly' || loco.mode === 'swing' || loco.mode === 'leap'
                ? loco.mode
                : grounded
                    ? loco.mode
                    : 'hop';
        await tween(
            v,
            [from, to],
            ms,
            grounded ? 0 : 1.8,
            undefined,
            returnMode,
            false,
        );
        tokens[p][t] = IN_BASE;
    }

    async function applyMove(p: number, m: Move, expectedEpoch?: number): Promise<{ captured: boolean; home: boolean }> {
        clearHighlights();
        const prevPos = tokens[p][m.tok];
        const preRivalry = !isOnline() ? evaluateRivalryState(tokens, -1, active) : null;
        await moveToken(p, m, expectedEpoch);
        if (expectedEpoch !== undefined && isOnline() && turnEpoch !== expectedEpoch) {
            return { captured: false, home: false };
        }
        let captured = false;
        let leaderVictim = -1;
        let revengeVictim = -1;
        const kind = seatTokenKind(p);
        const savedCaptureIndices = new Set<number>();

        if (!isOnline() && m.captures.length > 0) {
            for (let ci = 0; ci < m.captures.length; ci++) {
                const c = m.captures[ci];
                if (!isAI(c.p) && saveTokenUsedCount[c.p] < MAX_SAVE_TOKEN_USES) {
                    const remainingBefore = MAX_SAVE_TOKEN_USES - saveTokenUsedCount[c.p];
                    const decision = await new Promise<'save' | 'capture'>((res) => {
                        let settled = false;
                        const finish = (ans: 'save' | 'capture') => {
                            if (settled) return;
                            settled = true;
                            bus.onSaveTokenDecision = undefined;
                            store.patch({ saveTokenPrompt: null });
                            res(ans);
                        };
                        bus.onSaveTokenDecision = finish;
                        store.registerSceneTurnHandlers({ onSaveTokenDecision: finish });
                        store.patch({
                            saveTokenPrompt: {
                                seat: c.p,
                                tokenIndex: c.t,
                                attackerSeat: p,
                                expiresAt: Date.now() + 12000,
                                usesRemaining: remainingBefore,
                                maxUses: MAX_SAVE_TOKEN_USES,
                            },
                        });
                    });
                    if (dead) return { captured: false, home: m.reachesHome };
                    if (decision === 'save') {
                        saveTokenUsedCount[c.p] += 1;
                        const leftAfter = MAX_SAVE_TOKEN_USES - saveTokenUsedCount[c.p];
                        savedCaptureIndices.add(ci);
                        views[c.p][c.t].flash = 1200;
                        sfx.fanfare();
                        popup('lucky', '🛡️ TOKEN SAVED!', `${nameOf(c.p)} protected a token (${leftAfter}/${MAX_SAVE_TOKEN_USES} shields left)!`, 2400);
                    }
                }
            }
        }

        const effectiveCaptureCount = m.captures.length - savedCaptureIndices.size;
        if (effectiveCaptureCount > 0) {
            sfx.capture();
            views[p][m.tok].celebrateUntil = now + 1100;
            sfx.playTokenEventSfx(kind, 'capture');
            if (!prefersReducedMotion() && (kind === 'hero_hulk' || kind === 'hero_thor' || kind === 'wrestler' || kind === 'weightlifter' || kind === 'elephant' || kind === 'gorilla')) {
                shakeMag = Math.max(shakeMag, kind === 'hero_hulk' ? 7.5 : 5.0);
            }
            if (isLocalMissionSeat(p)) {
                recordMissionEvent('capture', effectiveCaptureCount);
            }
        }
        for (let ci = 0; ci < m.captures.length; ci++) {
            if (savedCaptureIndices.has(ci)) continue;
            const c = m.captures[ci];
            // re-check: the victim is still on that square after landing
            captured = true;
            capturesMade[p] += 1;
            const victim = c.p;
            timesCaptured[victim] += 1;
            void sendHome(victim, c.t, 900);
            if (!isOnline()) {
                const { revengeHit } = recordCaptureGrudge(grudges, p, victim);
                if (revengeHit && revengeVictim === -1) revengeVictim = victim;
                if (preRivalry && victim === preRivalry.leaderIdx && preRivalry.leaderPct >= 20 && leaderVictim === -1) {
                    leaderVictim = victim;
                }
                emitLocalBanter('capture', p, { n: nameOf(victim) }, 0.9);
                emitLocalBanter('captured', victim, undefined, 0.9);
            }
        }
        if (captured) await delay(1400, expectedEpoch !== undefined);
        if (expectedEpoch !== undefined && isOnline() && turnEpoch !== expectedEpoch) {
            return { captured, home: m.reachesHome };
        }
        if (m.reachesHome) {
            views[p][m.tok].celebrateUntil = now + 1100;
            if (!captured) sfx.playTokenEventSfx(kind, 'home');
            if (isLocalMissionSeat(p)) {
                recordMissionEvent('center_home', 1);
            }
        } else if (prevPos < COLORED_PATH_START_POS && m.to >= COLORED_PATH_START_POS) {
            views[p][m.tok].celebrateUntil = now + 900;
            if (!captured) sfx.playTokenEventSfx(kind, 'home_stretch');
        }
        if (!isOnline()) {
            if (leaderVictim !== -1 && preRivalry?.tier === 'dethrone') {
                emitRivalryEvent('leader_hit', p, leaderVictim, preRivalry.leaderPct);
            } else if (revengeVictim !== -1) {
                emitRivalryEvent('grudge_hit', p, revengeVictim, percent(tokens, revengeVictim));
            } else if (leaderVictim !== -1 && preRivalry) {
                emitRivalryEvent('leader_hit', p, leaderVictim, preRivalry.leaderPct);
            }

            if (m.reachesHome) {
                emitLocalBanter('pawn_home', p, undefined, 0.75);
            } else if (prevPos < COLORED_PATH_START_POS && m.to >= COLORED_PATH_START_POS) {
                emitLocalBanter('home_stretch', p, undefined, 0.7);
            } else if (m.fromBase) {
                emitLocalBanter('turn', p, undefined, 0.35);
            }
        }
        publish();
        if (!isOnline() && !hasWon(tokens, p)) {
            const postRivalry = evaluateRivalryState(tokens, -1, active);
            if (
                postRivalry.tier === 'dethrone' &&
                postRivalry.leaderIdx >= 0 &&
                !dethroneAlertedLeaders.has(postRivalry.leaderIdx)
            ) {
                dethroneAlertedLeaders.add(postRivalry.leaderIdx);
                const commentator = [0, 1, 2, 3].find((s) => s !== postRivalry.leaderIdx && active[s] && isAI(s)) ?? -1;
                emitRivalryEvent('dethrone_alert', commentator, postRivalry.leaderIdx, postRivalry.leaderPct);
            }
        }
        if (!isOnline() && isLocalMissionSeat(p)) {
            let landedOnSafeOrStack = m.to >= COLORED_PATH_START_POS;
            let wasExposed = false;
            if (m.to >= 0 && m.to <= LAST_TRACK) {
                const g = globalIdx(p, m.to);
                const friendlyStackCount = tokens[p].filter(
                    (pos, idx) => idx !== m.tok && pos >= 0 && pos <= LAST_TRACK && globalIdx(p, pos) === g,
                ).length;
                landedOnSafeOrStack = SAFE.has(g) || friendlyStackCount >= 1;
                if (!landedOnSafeOrStack) {
                    for (let q = 0; q < 4; q++) {
                        if (q === p || !active[q]) continue;
                        for (let u = 0; u < 4; u++) {
                            const oppPos = tokens[q][u];
                            if (oppPos < 0 || oppPos > LAST_TRACK) continue;
                            const dist = (g - globalIdx(q, oppPos) + 52) % 52;
                            if (dist >= 1 && dist <= 6) {
                                wasExposed = true;
                                break;
                            }
                        }
                        if (wasExposed) break;
                    }
                }
            }
            recordAdaptiveHumanMove({
                capturesCount: effectiveCaptureCount,
                landedOnSafeOrStack,
                wasExposed,
            });
        }
        return { captured, home: m.reachesHome };
    }

    let isPenalizing = false;
    async function penalize(p: number, tokenIndices: number[]) {
        if (isPenalizing || tokenIndices.length === 0) return;
        isPenalizing = true;
        try {
            penalties[p] += tokenIndices.length;
            const name = nameOf(p);
            for (const t of tokenIndices) {
                const v = views[p]?.[t];
                if (v) v.flash = 500;
            }
            sfx.buzzer();
            const penSub = tokenIndices.length > 1
                ? `${tr(lang, 'penS', { n: name })} (${tokenIndices.length} token(s))`
                : tr(lang, 'penS', { n: name });
            popup('penalty', tr(lang, 'penT'), penSub, 2500);
            if (turnTxt && !turnTxt.destroyed) {
                const rawPen = tokenIndices.length > 1
                    ? `⚠️ PENALTY: ${name} missed required captures! ${tokenIndices.length} token(s) sent back to base!`
                    : `⚠️ PENALTY: ${name} missed a capture! Token(s) sent back to base!`;
                const fmt = isDemoSandbox
                    ? resolveDemoBoardWrappedText(rawPen, lang, {
                          fontSize: Number(turnTxt.style.fontSize) || 13,
                          fontWeight: '800',
                          wordWrap: true,
                          wordWrapWidth: Math.max(140, stage.designWidth() - 28),
                          align: 'center',
                      })
                    : resolveBoardWrappedText(
                          rawPen,
                          lang,
                          {
                              fontSize: Number(turnTxt.style.fontSize) || 13,
                              fontWeight: '800',
                              wordWrap: Boolean(turnTxt.style.wordWrap),
                              wordWrapWidth: Math.max(140, stage.designWidth() - 28),
                              align: 'center',
                          },
                          'Arial, sans-serif',
                      );
                if (turnTxt.style.fontFamily !== fmt.fontFamily) turnTxt.style.fontFamily = fmt.fontFamily;
                if (turnTxt.style.letterSpacing !== fmt.letterSpacing) turnTxt.style.letterSpacing = fmt.letterSpacing;
                if (turnTxt.style.wordWrap !== fmt.wordWrap) turnTxt.style.wordWrap = fmt.wordWrap;
                turnTxt.text = fmt.text;
            }
            await Promise.all(
                tokenIndices.map(async (t) => {
                    const v = views[p]?.[t];
                    if (v && tokens[p][t] !== IN_BASE) {
                        await sendHome(p, t, 600);
                    }
                    if (v) v.flash = 0;
                    tokens[p][t] = IN_BASE;
                }),
            );
            publish();
            if (!isOnline()) {
                emitLocalBanter('penalty', p, undefined, 0.85);
                emitRoundRobinBanter('banter', p, { n: name }, 0.65);
            }
            await delay(250);
        } finally {
            isPenalizing = false;
        }
    }

    let isApplyingAbandoned = false;
    async function applyAbandonedPairCaptures(p: number, captures: AbandonedPairCapture[]) {
        if (isApplyingAbandoned || !captures || captures.length === 0) return;
        isApplyingAbandoned = true;
        try {
            const name = nameOf(p);
            for (const c of captures) {
                const v = views[p]?.[c.tok];
                if (v) v.flash = 500;
            }
            sfx.buzzer();
            popup('info', tr(lang, 'abandonedT'), tr(lang, 'abandonedS', { n: name }), 2500);
            if (turnTxt && !turnTxt.destroyed) {
                const rawAb = `⚠️ ${tr(lang, 'abandonedS', { n: name })}`;
                const fmt = isDemoSandbox
                    ? resolveDemoBoardWrappedText(rawAb, lang, {
                          fontSize: Number(turnTxt.style.fontSize) || 13,
                          fontWeight: '800',
                          wordWrap: true,
                          wordWrapWidth: Math.max(140, stage.designWidth() - 28),
                          align: 'center',
                      })
                    : resolveBoardWrappedText(
                          rawAb,
                          lang,
                          {
                              fontSize: Number(turnTxt.style.fontSize) || 13,
                              fontWeight: '800',
                              wordWrap: Boolean(turnTxt.style.wordWrap),
                              wordWrapWidth: Math.max(140, stage.designWidth() - 28),
                              align: 'center',
                          },
                          'Arial, sans-serif',
                      );
                if (turnTxt.style.fontFamily !== fmt.fontFamily) turnTxt.style.fontFamily = fmt.fontFamily;
                if (turnTxt.style.letterSpacing !== fmt.letterSpacing) turnTxt.style.letterSpacing = fmt.letterSpacing;
                if (turnTxt.style.wordWrap !== fmt.wordWrap) turnTxt.style.wordWrap = fmt.wordWrap;
                turnTxt.text = fmt.text;
            }
            await Promise.all(
                captures.map(async (c) => {
                    const v = views[p]?.[c.tok];
                    if (v && tokens[p][c.tok] !== IN_BASE) {
                        await sendHome(p, c.tok, 600);
                    }
                    if (v) v.flash = 0;
                    tokens[p][c.tok] = IN_BASE;
                }),
            );
            publish();
            await delay(250);
        } finally {
            isApplyingAbandoned = false;
        }
    }

    async function takeTurn(p: number): Promise<boolean> {
        const myTurnEpoch = turnEpoch;
        const turnAborted = () => dead || winner >= 0 || (isOnline() && turnEpoch !== myTurnEpoch);

        // camera: bring this colour to the bottom-left
        targetYaw = store.get().settings.rotate ? YAW_FOR[p] : 0;
        diceColor = COLORS[p];
        flyT = -1;
        flying = [];
        flyHoldingResult = false;
        current = p;
        localTurnAutoPlay = false;
        diceUsed = [true, true];
        dieConfirmed = false;
        turnInitialTokens = null;
        setStatus('');
        clearHighlights();
        bus.onGulDecision = undefined;
        store.patch({ gulPrompt: null, captureNotice: null, skipCapturePrompt: null });
        if (isOnline() && !pendingRemoteMoves.some((m) => m.p === p)) {
            syncTokensFromServer();
        }
        publish();
        syncWish();

        const settings = store.get().settings;
        const timerEnabled = settings.timerEnabled;
        const timerSec = settings.timerSec || 90;
        let turnTimerInterval: any = null;

        if (isOnline()) {
            // Online multiplayer: timer is authoritative from server & multiplayerClient
            turnTimerInterval = null;
        } else if (timerEnabled) {
            let remainingMs = timerSec * 1000;
            let lastCheckAt = Date.now();
            store.patch({
                turnSecondsLeft: timerSec,
                turnTotalSec: timerSec,
                timerActive: true,
            });

            let lastTickedSecond: number = timerSec;
            turnTimerInterval = setInterval(() => {
                if (dead) return;
                const nowMs = Date.now();
                if (
                    store.get().paused ||
                    !!store.get().saveTokenPrompt ||
                    !!store.get().skipCapturePrompt ||
                    !!getActiveAdSession() ||
                    pixiSettingsTour.isVisible() ||
                    (import.meta.env.DEV && (!!getDevPixiPopupTest() || getDevRecordingMode().active))
                ) {
                    lastCheckAt = nowMs;
                    return;
                }
                remainingMs = Math.max(0, remainingMs - Math.max(0, nowMs - lastCheckAt));
                lastCheckAt = nowMs;
                const left = Math.max(0, Math.ceil(remainingMs / 1000));
                store.patch({ turnSecondsLeft: left });
                if (left > 0 && left <= 5 && left !== lastTickedSecond) {
                    lastTickedSecond = left;
                    sfx.tick();
                }
                if (left <= 0) {
                    clearPendingTap();
                    localTurnAutoPlay = true;
                    if (turnTimerInterval) {
                        clearInterval(turnTimerInterval);
                        turnTimerInterval = null;
                    }
                    // Timeout while "Gul or Pass?" modal is open -> ALWAYS Auto-PASS (never Auto-Gul)
                    if (bus.onGulDecision && waitChoice) {
                        const decide = bus.onGulDecision;
                        bus.onGulDecision = undefined;
                        store.patch({ gulPrompt: null });
                        localTurnAutoPlay = false; // allow decide('pass') internal resolution, then immediately re-lock
                        decide('pass');
                        localTurnAutoPlay = true;
                        sfx.tick();
                        return;
                    }
                    // Offline / singleplayer auto-roll or auto-move
                    if (waitRoll) {
                        const r = waitRoll;
                        waitRoll = null;
                        sfx.tick();
                        r();
                    } else if (waitChoice && optionsNow.length > 0) {
                        bus.onGulDecision = undefined;
                        store.patch({ gulPrompt: null });
                        const r = waitChoice;
                        waitChoice = null;
                        const caps = optionsNow.filter((m) => m.captures.length > 0);
                        const pool = caps.length > 0 ? caps : optionsNow;
                        const autoMove = pickBestAIMove(
                            tokens,
                            p,
                            pool,
                            active,
                            dice,
                            diceUsed,
                            turnObligation,
                            turnCapturesTaken,
                            {
                                personality: personalityOf(p),
                                grudgeTargetIdx: grudges[p]?.targetIdx ?? null,
                                initialTurnTokens: turnInitialTokens,
                            },
                        ).move;
                        sfx.tick();
                        if (resolveAutoPlayGulAction(tokens, p, autoMove, dice, true, turnInitialTokens) === 'pass') {
                            diceUsed = [true, true];
                            clearHighlights();
                            popup('info', 'AUTO-PASSED', `${nameOf(p)} timed out — turn passed!`, 2000);
                            r({ ...autoMove, reachesHome: false, to: tokens[p][autoMove.tok], passed: true } as any);
                        } else {
                            r(autoMove);
                        }
                    }
                }
            }, 250);
        } else {
            store.patch({
                turnSecondsLeft: 0,
                turnTotalSec: 0,
                timerActive: false,
            });
        }

        try {
            if (!isOnline()) {
                await delay(600);
            }
            if (turnAborted()) return false;

            if (!isOnline() && isAI(p) && Math.random() < 0.35) {
                emitLocalBanter('turn', p);
            }

            // --- roll
            let forced: [number, number] | undefined;
            let initialDiceUsedFromServer: [boolean, boolean] | null = null;
            if (isOnline()) {
                if (multiplayerClient.roomState?.currentTurn === p && multiplayerClient.roomState?.dice) {
                    forced = multiplayerClient.roomState.dice;
                    if (multiplayerClient.roomState.diceUsed) {
                        initialDiceUsedFromServer = [
                            !!multiplayerClient.roomState.diceUsed[0],
                            !!multiplayerClient.roomState.diceUsed[1],
                        ];
                    }
                } else if (pendingRemoteRoll && pendingRemoteRoll.p === p) {
                    forced = pendingRemoteRoll.dice;
                    pendingRemoteRoll = null;
                } else if (multiplayerClient.myPlayerIndex !== p) {
                    // Remote player or Bot turn: wait for server dice_rolled or turn change
                    forced = await new Promise<[number, number] | undefined>((res) => {
                        waitRollTarget = p;
                        waitRoll = (f) => res(f);
                    });
                } else {
                    // Local human turn in online mode: wait for tap OR server auto-roll on timeout
                    forced = await new Promise<[number, number] | undefined>((res) => {
                        waitRollTarget = p;
                        waitRoll = (f) => res(f);
                        syncWish();
                    });
                }
                if (!forced || turnAborted()) {
                    return false;
                }
            } else if (isAI(p)) {
                await delay(1200);
            } else {
                forced = await new Promise<[number, number] | undefined>((res) => {
                    waitRollTarget = p;
                    waitRoll = (f) => res(f);
                    syncWish();
                });
            }
            if (turnAborted()) return false;
            syncWish();
            const roll = await rollDice(p, forced, myTurnEpoch);
            if (turnAborted()) return false;
            if (initialDiceUsedFromServer) {
                diceUsed = initialDiceUsedFromServer;
            }
            const double6 = roll.a === 6 && roll.b === 6;
            if (!isOnline() && isAI(p)) {
                if (roll.lucky) emitLocalBanter('lucky7', p, undefined, 0.9);
                else if (double6) emitLocalBanter('lucky_roll', p, undefined, 0.75);
                else emitLocalBanter('roll', p, undefined, 0.3);
            }
            // Double 6 awards an extra turn unconditionally every time
            let extra = double6;

            // --- use each die
            turnInitialTokens = tokens.map((row) => row.slice());
            turnObligation = evaluateCaptureObligation(tokens, p, dice, active, diceUsed);
            let capturePromise = turnObligation.required;
            turnCapturePromise = capturePromise;
            turnCapturesTaken = 0;
            turnTokensCaptured.clear();
            turnMovedToSquare.clear();
            let turnSecondCaptureCandidates: number[] = [];
            let capturesTaken = 0;

            const isLocalHumanTurn = !isAI(p) && (!isOnline() || multiplayerClient.myPlayerIndex === p);
            if (isLocalHumanTurn && capturePromise > 0) {
                sfx.heartbeat();
            }

            const recordMoveCaptureAndUpgrade = (moveChosen: Move, actuallyCaptured = moveChosen.captures.length > 0) => {
                const destKey =
                    moveChosen.to >= 0 && moveChosen.to <= LAST_TRACK
                        ? String(globalIdx(p, moveChosen.to))
                        : null;
                if (moveChosen.captures.length > 0 && actuallyCaptured) {
                    capturesTaken += 1;
                    turnCapturesTaken = capturesTaken;
                    turnTokensCaptured.add(moveChosen.tok);
                    if (destKey) {
                        for (const [partnerTok, partnerKey] of turnMovedToSquare.entries()) {
                            if (partnerTok !== moveChosen.tok && partnerKey === destKey) {
                                turnTokensCaptured.add(partnerTok);
                            }
                        }
                    }
                }
                if (destKey) turnMovedToSquare.set(moveChosen.tok, destKey);
                else turnMovedToSquare.delete(moveChosen.tok);

                // Mid-turn newly unlocked capture check when 1 die remains
                if ((!diceUsed[0] || !diceUsed[1]) && !(diceUsed[0] && diceUsed[1]) && turnObligation) {
                    const updated = applyMidTurnCaptureObligation(
                        turnObligation,
                        tokens,
                        p,
                        dice,
                        active,
                        diceUsed,
                        capturesTaken,
                    );
                    if (updated) {
                        capturePromise = updated.required;
                        turnCapturePromise = capturePromise;
                    }
                    turnSecondCaptureCandidates = evaluateRemainingSecondCaptureCandidates(
                        turnObligation,
                        tokens,
                        p,
                        dice,
                        active,
                        diceUsed,
                        capturesTaken,
                    );
                }
            };

            for (let guard = 0; guard < 4 && (!diceUsed[0] || !diceUsed[1]); guard++) {
                if (turnAborted()) break;
                optionsNow = movesFor(p);
                if (!optionsNow.length) {
                    sfx.stopHeartbeat();
                    store.patch({ captureNotice: null });
                    const noMoveMsg = tr(lang, 'noMoves');
                    setStatus(noMoveMsg);
                    if (guard === 0) {
                        multiplayerClient.showToast(`${nameOf(p)}: ${noMoveMsg}`, 'info', 2200);
                    }
                    await delay(1100, isOnline());
                    setStatus('');
                    break;
                }

                if (isLocalHumanTurn && capturesTaken < capturePromise) {
                    if (guard > 0) sfx.heartbeat();
                    const activeLang = store.get().settings.lang || lang;
                    store.patch({
                        captureNotice:
                            capturePromise >= 2
                                ? tr(activeLang, 'captureNoticeMulti', { n: String(capturePromise) })
                                : tr(activeLang, 'captureNoticeSingle'),
                    });
                } else {
                    store.patch({ captureNotice: null });
                }

                // In online mode, consume any server-received move first (covers remote turns AND timeout auto-play on local seat!)
                const pmIdx = isOnline() ? pendingRemoteMoves.findIndex((item) => item.p === p) : -1;
                if (pmIdx !== -1) {
                    const pm = pendingRemoteMoves.splice(pmIdx, 1)[0];
                    setStatus('');
                    if (pm.dieIndex === 2) diceUsed = [true, true];
                    else diceUsed[pm.dieIndex] = true;
                    if (pm.passed) {
                        optionsNow = [];
                        continue;
                    }
                    const preChosen = buildMoveFromServer(p, pm.dieIndex, pm.tokenIndex, pm.to, pm.captures, pm.reachedHome, false);
                    const res = await applyMove(p, preChosen, myTurnEpoch);
                    if (turnAborted()) break;
                    recordMoveCaptureAndUpgrade(preChosen);
                    if (res.captured || res.home) extra = true;
                    if (hasWon(tokens, p)) {
                        winner = p;
                        return false;
                    }
                    optionsNow = [];
                    continue;
                }

                if (isOnline() && multiplayerClient.myPlayerIndex !== p) {
                    if (turnAborted()) break;
                    // Remote player or Bot turn: wait for socket pawn move event
                    const chosen = await new Promise<Move | undefined>((res) => {
                        waitChoice = (m) => res(m);
                    });
                    if (!chosen || turnAborted()) {
                        break;
                    }
                    setStatus('');
                    if (chosen.die === 2 || chosen.combined) diceUsed = [true, true];
                    else diceUsed[chosen.die] = true;
                    if ((chosen as any).passed) {
                        optionsNow = [];
                        continue;
                    }
                    const res = await applyMove(p, chosen, myTurnEpoch);
                    if (turnAborted()) break;
                    recordMoveCaptureAndUpgrade(chosen);
                    if (res.captured || res.home) extra = true;
                    if (hasWon(tokens, p)) {
                        winner = p;
                        return false;
                    }
                    optionsNow = [];
                    continue;
                }
                if (!isOnline() && isAI(p)) {
                    const { move: chosen } = pickBestAIMove(
                        tokens,
                        p,
                        optionsNow,
                        active,
                        dice,
                        diceUsed,
                        turnObligation,
                        capturesTaken,
                        {
                            personality: personalityOf(p),
                            grudgeTargetIdx: grudges[p]?.targetIdx ?? null,
                            adaptiveTuning: getAdaptiveAiTuning(),
                            initialTurnTokens: turnInitialTokens,
                        },
                    );
                    selDie = chosen.die;
                    refreshHighlights();
                    await delay(900);
                    if (chosen.die === 2 || chosen.combined) diceUsed = [true, true];
                    else diceUsed[chosen.die] = true;
                    const res = await applyMove(p, chosen, myTurnEpoch);
                    recordMoveCaptureAndUpgrade(chosen);
                    if (res.captured || res.home) extra = true;
                    if (hasWon(tokens, p)) {
                        winner = p;
                        return false;
                    }
                    optionsNow = [];
                    continue;
                }

                if (turnAborted()) break;
                if (!isOnline() && localTurnAutoPlay) {
                    const caps = optionsNow.filter((m) => m.captures.length > 0);
                    const pool = caps.length > 0 ? caps : optionsNow;
                    const autoMove = pickBestAIMove(
                        tokens,
                        p,
                        pool,
                        active,
                        dice,
                        diceUsed,
                        turnObligation,
                        capturesTaken,
                        {
                            personality: personalityOf(p),
                            grudgeTargetIdx: grudges[p]?.targetIdx ?? null,
                            initialTurnTokens: turnInitialTokens,
                        },
                    ).move;
                    await delay(650);
                    if (turnAborted()) break;
                    if (resolveAutoPlayGulAction(tokens, p, autoMove, dice, true, turnInitialTokens) === 'pass') {
                        diceUsed = [true, true];
                        clearHighlights();
                        extra = false;
                        popup('info', 'AUTO-PASSED', `${nameOf(p)} timed out — turn passed!`, 2000);
                        optionsNow = [];
                        continue;
                    }
                    if (autoMove.die === 2 || autoMove.combined) diceUsed = [true, true];
                    else diceUsed[autoMove.die] = true;
                    const res = await applyMove(p, autoMove, myTurnEpoch);
                    if (turnAborted()) break;
                    recordMoveCaptureAndUpgrade(autoMove, res.captured);
                    if (res.captured || res.home) extra = true;
                    if (hasWon(tokens, p)) {
                        winner = p;
                        return false;
                    }
                    optionsNow = [];
                    continue;
                }
                // --- human: single-click executes single die only; double-click executes combined total
                dieConfirmed = false;
                setStatus(tr(lang, 'pickDie'));
                const usableDies = [0, 1].filter((i) => !diceUsed[i] && optionsNow.some((m) => m.die === i));
                const hasCombined = !diceUsed[0] && !diceUsed[1] && optionsNow.some((m) => m.die === 2);
                const loneTokIdx = isLoneTokenOnTrack(tokens, p)
                    ? tokens[p].findIndex((r) => r >= 0 && r < CENTER_HOME_POS)
                    : -1;
                const finalOutsideIdx = getFinalOutsideRunnerIdx(tokens, p);
                const combinedRunnerIdx = loneTokIdx >= 0 ? loneTokIdx : finalOutsideIdx;
                const hasSingleDieCaptureOnRunner =
                    combinedRunnerIdx >= 0 &&
                    optionsNow.some(
                        (m) => m.tok === combinedRunnerIdx && (m.die === 0 || m.die === 1) && m.captures.length > 0,
                    );
                if (hasSingleDieCaptureOnRunner) {
                    const capOpt = optionsNow.find(
                        (m) => m.tok === combinedRunnerIdx && (m.die === 0 || m.die === 1) && m.captures.length > 0,
                    );
                    if (capOpt) selDie = capOpt.die;
                } else if (usableDies.length > 0) {
                    if (!usableDies.includes(selDie)) selDie = usableDies[0];
                } else if (hasCombined) {
                    selDie = 2;
                }
                refreshHighlights();
                if (!isOnline() && Math.random() < 0.25) emitRoundRobinBanter('banter', p, undefined, 0.5);
                const chosen = await new Promise<Move | undefined>((res) => {
                    waitChoice = res as any;
                });
                if (!chosen || turnAborted()) {
                    optionsNow = [];
                    break;
                }
                setStatus('');
                if (chosen.die === 2 || chosen.combined) diceUsed = [true, true];
                else diceUsed[chosen.die] = true;
                if ((chosen as any).passed) {
                    extra = false;
                    optionsNow = [];
                    continue;
                }
                const res = await applyMove(p, chosen, myTurnEpoch);
                if (turnAborted()) break;
                recordMoveCaptureAndUpgrade(chosen, res.captured);
                if (res.captured || res.home) extra = true;
                if (hasWon(tokens, p)) {
                    winner = p;
                    return false;
                }
                optionsNow = [];
            }
            sfx.stopHeartbeat();
            store.patch({ captureNotice: null, skipCapturePrompt: null });
            // Settle up: first auto-capture any abandoned contested pair token under an enemy (zero enemy credit / no bonus turn),
            // then check missed-capture penalty. In online multiplayer, server is authoritative and broadcasts both events.
            if (!isOnline() && !hasWon(tokens, p) && turnInitialTokens) {
                const abandoned = findAbandonedContestedTokens(turnInitialTokens, tokens, p, active);
                if (abandoned.length > 0) {
                    await applyAbandonedPairCaptures(p, abandoned);
                }
            }
            if (!isOnline() && !hasWon(tokens, p) && turnObligation && turnObligation.required > 0 && capturesTaken < turnObligation.required) {
                const offending = offendingTokensForPenalty(turnObligation, capturesTaken, turnTokensCaptured, tokens[p], turnSecondCaptureCandidates);
                if (offending.length > 0) {
                    await penalize(p, offending);
                    extra = false;
                }
            }
            turnObligation = null;
            turnInitialTokens = null;
            diceUsed = [true, true];
            clearHighlights();
            return extra;
        } finally {
            clearPendingTap();
            sfx.stopHeartbeat();
            if (turnTimerInterval) {
                clearInterval(turnTimerInterval);
            }
            bus.onGulDecision = undefined;
            bus.onSkipCaptureDecision = undefined;
            if (!isOnline()) {
                store.patch({ timerActive: false, gulPrompt: null, captureNotice: null, skipCapturePrompt: null });
            } else {
                store.patch({ gulPrompt: null, captureNotice: null, skipCapturePrompt: null });
            }
        }
    }

    function finish() {
        clearPendingTap();
        clearBurnoutEffects();
        sfx.stopHeartbeat();
        const remoteRankings = isOnline() ? multiplayerClient.roomState?.rankings : null;
        if (remoteRankings && remoteRankings.length > 0) {
            ranking = remoteRankings.map((r: any, k: number) => ({
                idx: r.playerIndex,
                pct: r.rank === 1 ? 100 : Math.round(r.progress || 0),
                captures: typeof r.capturesMade === 'number' ? r.capturesMade : capturesMade[r.playerIndex] ?? 0,
                timesCaptured: typeof r.timesCaptured === 'number' ? r.timesCaptured : timesCaptured[r.playerIndex] ?? 0,
                penalties: typeof r.penalties === 'number' ? r.penalties : penalties[r.playerIndex] ?? 0,
                rank: typeof r.rank === 'number' ? r.rank : k + 1,
            }));
        } else {
            const rows = [0, 1, 2, 3]
                .filter((p) => active[p])
                .map((p) => ({ idx: p, pct: p === winner ? 100 : percent(tokens, p), fine: fineProgress(tokens, p) }));
            rows.sort((a, b) => (a.idx === winner ? -1 : b.idx === winner ? 1 : b.pct - a.pct || b.fine - a.fine));
            ranking = rows.map((r, k) => ({
                idx: r.idx,
                pct: r.pct,
                captures: capturesMade[r.idx] ?? 0,
                timesCaptured: timesCaptured[r.idx] ?? 0,
                penalties: penalties[r.idx] ?? 0,
                rank: k + 1,
            }));
        }
        publish();
        if (!isOnline()) {
            emitLocalBanter('win', winner, undefined, 1);
            const losingAi = ranking.find((r) => r.idx !== winner && isAI(r.idx));
            if (losingAi) emitLocalBanter('loss', losingAi.idx, undefined, 0.9);
        }
        const startedAt = store.get().matchStartedAt ?? sceneStartedAt;
        const matchDurationSec = startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 1000)) : null;
        if (!isOnline()) {
            const st = store.get();
            const historyRec = recordCompletedMatch({
                matchKey: `local:${st.gameId}:${startedAt ?? sceneStartedAt}`,
                result: ranking,
                winner,
                durationSec: matchDurationSec,
                isOnline: false,
                players: st.players,
                active,
                mode: st.mode,
                lang,
            });
            if (historyRec) {
                recordMissionMatchCompleted({
                    matchKey: historyRec.matchKey,
                    won: historyRec.won,
                });
                const againstAi = [0, 1, 2, 3].some((s) => active[s] && isAI(s));
                if (againstAi) {
                    const aiCaptures = [0, 1, 2, 3].reduce(
                        (sum, s) => (active[s] && isAI(s) ? sum + (capturesMade[s] ?? 0) : sum),
                        0,
                    );
                    recordAdaptiveMatchOutcome({
                        humanWon: historyRec.won,
                        humanCaptures: historyRec.personalCaptures,
                        aiCaptures,
                        againstAi: true,
                    });
                }
            }
        }
        store.patch({
            result: ranking,
            matchOver: true,
            winner,
            winAnimationCompleted: false,
            matchDurationSec,
            popup: null,
            wishUsable: false,
        });
        syncState({ matchOver: true, winner, gameStarted: true });
    }

    async function run() {
        publish();
        await delay(600);
        if (!isOnline()) emitRoundRobinBanter('banter', -1, undefined, 0.8);
        let p = current;
        while (!dead && winner < 0) {
            const extra = await takeTurn(p);
            if (dead) return;
            if (!isOnline()) {
                decrementSeatGrudge(grudges, p);
                publish();
                chatterAfterTurn(p);
            }
            if (isOnline()) {
                // In online multiplayer, server is authoritative on turn order and extra turns.
                // If turn_changed already arrived while we were animating/resolving, consume it immediately:
                if (remoteTurnChangedPending && latestRemoteTurn !== null) {
                    p = latestRemoteTurn;
                    remoteTurnChangedPending = false;
                    latestRemoteTurn = null;
                } else if (latestRemoteTurn !== null) {
                    p = latestRemoteTurn;
                    latestRemoteTurn = null;
                } else {
                    // Wait for server's authoritative turn_changed event
                    p = await new Promise<number>((res) => {
                        let settled = false;
                        const finishWait = (newTurn: number) => {
                            if (settled) return;
                            settled = true;
                            clearTimeout(fallbackTimer);
                            turnChangeResolver = null;
                            res(newTurn);
                        };
                        const fallbackTimer = setTimeout(() => {
                            if (settled) return;
                            void multiplayerClient.syncState().then(() => {
                                // onRoomStateSynced usually resolves turnChangeResolver; only fallback if still unsettled
                                if (!settled) {
                                    finishWait(multiplayerClient.roomState?.currentTurn ?? (extra ? p : nextActive(p)));
                                }
                            });
                        }, 3500);
                        turnChangeResolver = finishWait;
                    });
                }
            } else {
                p = extra ? p : nextActive(p);
            }
        }
        if (!dead && winner >= 0) finish();
    }

    // ---------------------------------------------------------------- ticker
    let now = 0;
    let wasFullModalOpen = false;
    let lastModalVisualKey = '';
    const isFullScreenModalOpen = () =>
        pixiHowTo.isVisible() ||
        pixiHistory.isVisible() ||
        pixiMissions.isVisible() ||
        pixiPrivacy.isVisible() ||
        pixiSettings.isVisible() ||
        pixiSettingsTour.isVisible() ||
        pixiMusic.isVisible() ||
        pixiPopup.isVisible();
    const tick = () => {
        if (dead || !app.renderer || !(app.renderer as any).renderPipes || stage.root.destroyed) return;
        if (!isDemoSandbox && (scenePaused || store.get().paused || !!getActiveAdSession())) return;
        const dt = Math.min(60, app.ticker.deltaMS);
        clock += dt;
        now += dt;
        for (let i = timers.length - 1; i >= 0; i--) {
            if (timers[i].t <= clock) {
                const cb = timers.splice(i, 1)[0].cb;
                cb();
            }
        }
        updateTweens(dt);

        const st = store.get().settings;
        const desiredLang = isDemoSandbox ? (getDemoPreviewLang() || lang) : st.lang;
        if (lang !== desiredLang) {
            lang = desiredLang;
            void preloadDialoguePack(lang);
        }
        if (isDemoSandbox && sandboxHudState.timerPhase === 'red' && sandboxHudState.timerSec != null && sandboxHudState.timerSec > 0) {
            sandboxTimerTickAccumMs += dt;
            const flashStep = Math.floor(sandboxTimerTickAccumMs / 450) % 2 === 1;
            let dirty = false;
            if (flashStep !== sandboxTimerFlashOn) {
                sandboxTimerFlashOn = flashStep;
                dirty = true;
            }
            const elapsedSec = Math.floor(sandboxTimerTickAccumMs / 900);
            const cycleLen = 18;
            const nextSec = cycleLen - (elapsedSec % cycleLen); // 18 -> 1 (amber then flashing red), loops safely without ending lesson
            if (nextSec !== sandboxTimerDisplaySec) {
                sandboxTimerDisplaySec = nextSec;
                dirty = true;
            }
            if (dirty) syncDemoHud();
        }

        const fullModalOpen = isFullScreenModalOpen();
        const modalStaticVisualKey = [
            stage.designWidth().toFixed(0),
            stage.designHeight().toFixed(0),
            st.bg,
            st.boardTheme || 'classic',
            st.diceStyle || 'classic',
            st.tokenStyle,
            st.humanGenderMode || 'auto',
            st.rotate ? 1 : 0,
            Math.round(st.tilt),
        ].join('|');
        const visualSettingsChanged = modalStaticVisualKey !== lastModalVisualKey;

        // While a full-screen Pixi modal covers the scene (0.86 dim backdrop), pause background
        // camera/outline lerps, board FX, tokens, burnout/firework particles, dice, pointing hand,
        // plates, flying rewards, camera shake, turn text, chat, and notices unless visual settings changed.
        const shouldRenderScene =
            !fullModalOpen || !wasFullModalOpen || visualSettingsChanged || moving;
        wasFullModalOpen = fullModalOpen;

        if (shouldRenderScene) {
            for (const row of views) for (const v of row) if (v.flash > 0) v.flash -= dt;

            if (!st.rotate) targetYaw = 0;
            const targetPitch = Math.max(20, Math.min(90, st.tilt));
            const rate = 1 - Math.exp(-(2.0 * BOARD_SPEED * dt) / 1000);
            yaw += wrap180(targetYaw - yaw) * rate;
            pitch += (targetPitch - pitch) * rate;
            moving = Math.abs(wrap180(targetYaw - yaw)) > 0.6 || Math.abs(targetPitch - pitch) > 0.6;
            const tc = COLORS[current];
            outline = mix(outline, tc, Math.min(1, dt / 350));

            fitBoard();
            const sig = [
                yaw.toFixed(1),
                pitch.toFixed(1),
                S.toFixed(1),
                OX.toFixed(0),
                OY.toFixed(0),
                stage.designWidth().toFixed(0),
                stage.designHeight().toFixed(0),
                outline,
                st.bg,
                st.boardTheme || 'classic',
                st.diceStyle || 'classic',
            ].join('|');
            if (sig !== lastSig) {
                lastSig = sig;
                drawBoard();
            }
            bgFill.tint = 0xffffff;

            lastModalVisualKey = modalStaticVisualKey;
            drawThemedBoardFX(boardFxG, (x, y, z = 0) => P(x, y, z), resolveBoardTheme(st.boardTheme), now, S);
            updateTokens(now, dt);
            updateBurnoutParticles(dt, now);
            updatePlates(dt);
            if (homeCenterTxt?.position && homeCenterTxt?.scale && !homeCenterTxt.destroyed) {
                const midP = P(7.5, 7.5, 0.05);
                homeCenterTxt.position.set(midP.x, midP.y);
                homeCenterTxt.scale.set(Math.max(0.7, S * 0.024));
            }
            updateFly(dt, now);
            checkHomeEntryBursts();
            updateFireworks(dt);
            if (shakeMag > 0.05) {
                shakeMag = Math.max(0, shakeMag - dt * 0.032);
                const sx = (Math.random() - 0.5) * 2 * shakeMag;
                const sy = (Math.random() - 0.5) * 2 * shakeMag;
                root.position.set(sx, sy);
            } else if (root.position.x !== 0 || root.position.y !== 0) {
                shakeMag = 0;
                root.position.set(0, 0);
            }
            drawDice(now);
            syncHand();
            updateHand(dt);
            refreshTurnText();
            updateChat(dt);
        }
        if (!fullModalOpen) {
            pixiNotices.tick(now);
        }
    };

    layout();
    const offResize = stage.onResize(() => {
        layout();
        if (pixiPopup.isVisible()) {
            pixiPopup.resize();
        }
        if (pixiHowTo.isVisible()) {
            pixiHowTo.resize();
        }
        if (pixiHistory.isVisible()) {
            pixiHistory.resize();
        }
        if (pixiMissions.isVisible()) {
            pixiMissions.resize();
        }
        if (pixiPrivacy.isVisible()) {
            pixiPrivacy.resize();
        }
        if (pixiSettings.isVisible()) {
            pixiSettings.resize();
        }
        if (pixiSettingsTour.isVisible()) {
            pixiSettingsTour.resize();
        }
        if (pixiMusic.isVisible()) {
            pixiMusic.resize();
        }
        pixiNotices.resize();
        syncActivePixiNotices();
    });
    syncBgFill(store.get().settings.bg, stage.designWidth(), stage.designHeight());
    // keep the page background & Pixi popups/notices in step with store
    const unsubStore = isDemoSandbox
        ? () => {}
        : store.subscribe(() => {
              if (dead || bgFill.destroyed) return;
              const snap = store.get();
              if (snap.settings.lang && snap.settings.lang !== lang) {
                  lang = snap.settings.lang;
                  void preloadDialoguePack(lang);
                  refreshTurnText();
              }
              syncBgFill(snap.settings.bg, stage.designWidth(), stage.designHeight());
              setPaused(snap.paused);
              syncActivePixiPopup();
              syncActivePixiNotices();
          });
    const unsubAdService = isDemoSandbox
        ? () => {}
        : subscribeAdService(() => {
              syncActivePixiPopup();
              syncActivePixiNotices();
          });
    const unsubMpNotices = isDemoSandbox
        ? () => {}
        : multiplayerClient.subscribe(() => {
              syncActivePixiNotices();
          });
    const unsubDevPopupTest = import.meta.env.DEV && !isDemoSandbox
        ? subscribeDevPixiPopupTest(() => {
              syncActivePixiPopup();
              syncActivePixiNotices();
          })
        : () => {};
    const unsubDevHowToCard = import.meta.env.DEV
        ? subscribeDevHowToCardIndex(() => {
              if (!dead && pixiHowTo.isVisible()) {
                  pixiHowTo.goToCard(getDevHowToCardIndex());
              }
          })
        : () => {};
    const unsubDevTourStep = import.meta.env.DEV
        ? subscribeDevSettingsTourStep(() => {
              if (!dead && pixiSettingsTour.isVisible()) {
                  const nextStep = getDevSettingsTourStep();
                  if (pixiSettingsTour.getCurrentStepIndex() !== nextStep) {
                      pixiSettingsTour.goToStep(nextStep, { manual: false });
                  }
              }
          })
        : () => {};
    const unsubDevHowToAutoPlay = import.meta.env.DEV
        ? subscribeDevHowToAutoPlay(() => {
              if (dead) return;
              const activeAutoCtrl = pixiSettingsTour.isVisible()
                  ? pixiSettingsTour
                  : pixiHowTo.isVisible()
                  ? pixiHowTo
                  : pixiHistory.isVisible()
                  ? pixiHistory
                  : pixiMissions.isVisible()
                  ? pixiMissions
                  : pixiPrivacy.isVisible()
                  ? pixiPrivacy
                  : pixiSettings.isVisible()
                  ? pixiSettings
                  : null;
              if (!activeAutoCtrl) return;
              const ap = getDevHowToAutoPlay();
              activeAutoCtrl.setAutoPlaySpeed(ap.speed);
              if (ap.runId !== lastSceneAutoPlayRunId) {
                  lastSceneAutoPlayRunId = ap.runId;
                  activeAutoCtrl.setAutoPlay(ap.enabled, ap.speed);
              } else if (!ap.enabled && activeAutoCtrl.getAutoPlayMode() !== 'off') {
                  activeAutoCtrl.setAutoPlay(false);
              }
          })
        : () => {};
    const unsubDevAutoPlayResume = import.meta.env.DEV
        ? subscribeDevHowToAutoPlayResume(() => {
              if (dead) return;
              const activeAutoCtrl = pixiSettingsTour.isVisible()
                  ? pixiSettingsTour
                  : pixiHowTo.isVisible()
                  ? pixiHowTo
                  : pixiHistory.isVisible()
                  ? pixiHistory
                  : pixiMissions.isVisible()
                  ? pixiMissions
                  : pixiPrivacy.isVisible()
                  ? pixiPrivacy
                  : pixiSettings.isVisible()
                  ? pixiSettings
                  : null;
              activeAutoCtrl?.resumeAutoPlay();
          })
        : () => {};
    let resizingActiveUi = false;
    const resizeActivePixiUi = () => {
        if (dead || resizingActiveUi) return;
        resizingActiveUi = true;
        try {
            runWithDevUiScaleFallback(
                'ludoScene.resizeActivePixiUi',
                () => {
                    if (isDemoSandbox) {
                        layout();
                        syncDemoHud();
                        updatePlates(16);
                        refreshTurnText();
                        drawBoard();
                        drawDice(now);
                    }
                    if (pixiPopup.isVisible()) pixiPopup.resize();
                    if (pixiHowTo.isVisible()) pixiHowTo.resize();
                    if (pixiHistory.isVisible()) pixiHistory.resize();
                    if (pixiMissions.isVisible()) pixiMissions.resize();
                    if (pixiPrivacy.isVisible()) pixiPrivacy.resize();
                    if (pixiSettings.isVisible()) pixiSettings.resize();
                    if (pixiSettingsTour.isVisible()) pixiSettingsTour.resize();
                    if (pixiMusic.isVisible()) pixiMusic.resize();
                    pixiNotices.resize();
                },
                { language: store.get().settings.lang || 'en' },
            );
        } finally {
            resizingActiveUi = false;
        }
    };
    const unsubDevUiScale = import.meta.env.DEV ? subscribeDevUiScaleSetting(resizeActivePixiUi) : () => {};
    const unsubDevCoachLesson = subscribeDevCoachLessonActive(resizeActivePixiUi);
    const unsubDevRecording = import.meta.env.DEV ? subscribeDevRecordingMode(resizeActivePixiUi) : () => {};
    if (!isDemoSandbox) {
        syncActivePixiPopup();
        syncActivePixiNotices();
    }
    const onVisibilityChange = () => {
        if (dead) return;
        if (!document.hidden && isOnline()) {
            void multiplayerClient.syncState();
        }
    };
    if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', onVisibilityChange);
    }

    // ---------------------------------------------------------------- demo sandbox runner & target resolver
    let demoRunToken = 0;
    let activeDemoEffect: DemoStepEffect | null = null;

    const computeDemoPopupReservePx = (): number => {
        const sw = Math.max(260, app.screen.width);
        const sh = Math.max(240, app.screen.height);
        const isPortrait = sw < sh;
        return Math.round(
            isPortrait
                ? Math.min(sh * 0.50, Math.max(220, sh * 0.45))
                : sh <= 420
                ? sh * 0.55
                : sh <= 580
                ? sh * 0.45
                : Math.max(190, sh * 0.40),
        );
    };

    const isPopupTargetIdForActiveEffect = (targetId: string): boolean => {
        if (targetId === 'popup_card' || targetId.startsWith('popup_btn_')) return true;
        if (!pixiPopup.isVisible()) return false;
        if (activeDemoEffect === 'show_demo_win_banner' && targetId === 'center_home') return true;
        if (activeDemoEffect === 'show_gul_pass_result' && targetId === 'token_0_0') return true;
        return false;
    };

    function openDemoPopupForEffect(effect: DemoStepEffect | null | undefined, activeLang: string): void {
        if (!effect || dead) return;
        const rtl = isRtlLang(activeLang);
        const notifyLayout = () => {
            if (!dead && activeDemoEffect === effect) {
                opts.onDemoOverlayChange?.();
            }
        };
        const handleHide = () => {
            if (activeDemoEffect === effect) {
                activeDemoEffect = null;
            }
            if (!dead) {
                opts.onDemoOverlayChange?.();
            }
        };
        const layoutHooks = {
            getBottomReservePx: computeDemoPopupReservePx,
            onLayoutChange: notifyLayout,
            onHide: handleHide,
        };
        if (effect === 'abandoned_pair_forfeit') {
            activeDemoEffect = effect;
            pixiPopup.show({
                icon: '⚠️',
                title: tr(activeLang, 'abandonedT'),
                body: tr(activeLang, 'abandonedS', { n: nameOf(0) }),
                rtl,
                borderColor: 0xffb703,
                titleColor: 0xfacc15,
                backdropAlpha: 0.72,
                maxWidth: 440,
                ...layoutHooks,
                buttons: [
                    { id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: () => {} },
                ],
            });
        } else if (effect === 'show_skip_warn') {
            // Respect lesson-scoped demoCaptureWarningMode ('always' for Capture Quota lesson) without reading user settings
            const warnMode = initialDemoLesson?.demoCaptureWarningMode ?? 'always';
            if (warnMode === 'off') return;
            activeDemoEffect = effect;
            pixiPopup.show({
                icon: '⚠️',
                title: tr(activeLang, 'skipWarnTitle'),
                body: tr(activeLang, 'skipWarnBody'),
                rtl,
                borderColor: 0xfc734d,
                titleColor: 0xfc734d,
                backdropAlpha: 0.72,
                maxWidth: 440,
                buttonLayout: 'responsive',
                ...layoutHooks,
                buttons: [
                    { id: 'back', icon: '↩️', label: tr(activeLang, 'skipGoBack'), variant: 'secondary', onClick: () => {} },
                    { id: 'continue', icon: '⚠️', label: tr(activeLang, 'skipContinue'), variant: 'danger', onClick: () => {} },
                ],
            });
        } else if (effect === 'penalty_forfeit') {
            activeDemoEffect = effect;
            pixiPopup.show({
                icon: '🚨',
                title: tr(activeLang, 'penT'),
                body: `${tr(activeLang, 'penS', { n: nameOf(0) })} (${getDemoUiText('penaltyTokenCount', activeLang, { n: '2' })})`,
                rtl,
                borderColor: 0xff1e42,
                titleColor: 0xff1e42,
                backdropAlpha: 0.72,
                maxWidth: 440,
                ...layoutHooks,
                buttons: [
                    { id: 'ok', label: tr(activeLang, 'ok'), variant: 'danger', onClick: () => {} },
                ],
            });
        } else if (effect === 'show_save_token_frozen') {
            activeDemoEffect = effect;
            pixiPopup.show({
                icon: '🛡️',
                title: tr(activeLang, 'saveTokenTitle'),
                badgeText: tr(activeLang, 'saveTokenUsesLeft', { n: '2' }),
                badgeColor: 0x00ff66,
                body: tr(activeLang, 'saveTokenBodyFree', {
                    attacker: nameOf(1),
                    victim: nameOf(0),
                }),
                countdownText: tr(activeLang, 'saveAutoCaptureIn', { s: '12' }),
                rtl,
                borderColor: 0x00ff66,
                titleColor: 0x00ff66,
                backdropAlpha: 0.72,
                maxWidth: 460,
                buttonLayout: 'responsive',
                ...layoutHooks,
                buttons: [
                    { id: 'save', icon: '🛡️', label: tr(activeLang, 'saveTokenBtnFree'), variant: 'primary', onClick: () => {} },
                    { id: 'capture', label: tr(activeLang, 'saveAcceptCapture'), variant: 'secondary', onClick: () => {} },
                ],
            });
        } else if (effect === 'show_save_token_saved') {
            activeDemoEffect = effect;
            pixiPopup.show({
                icon: '🛡️',
                title: getDemoUiText('saveSavedTitle', activeLang),
                badgeText: tr(activeLang, 'saveTokenUsesLeft', { n: '1' }),
                badgeColor: 0x00ff66,
                body: getDemoUiText('saveSavedBody', activeLang, {
                    victim: nameOf(0),
                    attacker: nameOf(1),
                }),
                rtl,
                borderColor: 0x00ff66,
                titleColor: 0x00ff66,
                backdropAlpha: 0.72,
                maxWidth: 440,
                ...layoutHooks,
                buttons: [
                    { id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: () => {} },
                ],
            });
        } else if (effect === 'show_gul_prompt') {
            activeDemoEffect = effect;
            pixiPopup.show({
                icon: '🏰',
                title: tr(activeLang, 'gulTitle'),
                subtitle: tr(activeLang, 'gulSub'),
                body: tr(activeLang, 'gulDesc'),
                rtl,
                borderColor: 0xffb703,
                titleColor: 0xffb703,
                backdropAlpha: 0.72,
                maxWidth: 480,
                buttonLayout: 'responsive',
                ...layoutHooks,
                buttons: [
                    { id: 'gul', icon: '🏆', label: tr(activeLang, 'gulEnter'), sublabel: tr(activeLang, 'gulEnterSub'), variant: 'primary', onClick: () => {} },
                    { id: 'pass', icon: '🛑', label: tr(activeLang, 'gulPass'), sublabel: tr(activeLang, 'gulPassSub'), variant: 'secondary', onClick: () => {} },
                ],
            });
        } else if (effect === 'show_gul_pass_result') {
            activeDemoEffect = effect;
            pixiPopup.show({
                icon: '🛑',
                title: getDemoUiText('gulPassedTitle', activeLang),
                body: getDemoUiText('gulPassedBody', activeLang, { n: nameOf(0) }),
                rtl,
                borderColor: 0x0297de,
                titleColor: 0x38bdf8,
                backdropAlpha: 0.68,
                maxWidth: 440,
                ...layoutHooks,
                buttons: [
                    { id: 'ok', label: tr(activeLang, 'ok'), variant: 'secondary', onClick: () => {} },
                ],
            });
        } else if (effect === 'show_lucky7_popup') {
            activeDemoEffect = effect;
            pixiPopup.show({
                icon: '✨7',
                title: tr(activeLang, 'luckyT'),
                subtitle: '4 + 3 → 6 + 6',
                body: tr(activeLang, 'luckyS'),
                rtl,
                borderColor: 0xffb703,
                titleColor: 0xffb703,
                backdropAlpha: 0.72,
                maxWidth: 420,
                ...layoutHooks,
                buttons: [
                    { id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: () => {} },
                ],
            });
        } else if (effect === 'show_colored_path_win_popup') {
            activeDemoEffect = effect;
            pixiPopup.show({
                icon: '🏁',
                title: getDemoUiText('coloredWinTitle', activeLang),
                subtitle: getDemoUiText('coloredWinSub', activeLang, { n: nameOf(0) }),
                body: getDemoUiText('coloredWinBody', activeLang),
                rtl,
                borderColor: 0x22c55e,
                titleColor: 0x4ade80,
                backdropAlpha: 0.64,
                maxWidth: 450,
                ...layoutHooks,
                buttons: [
                    { id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: () => {} },
                ],
            });
        } else if (effect === 'show_demo_win_banner') {
            activeDemoEffect = effect;
            pixiPopup.show({
                icon: '🏆',
                title: getDemoUiText('fourthWinTitle', activeLang),
                subtitle: getDemoUiText('fourthWinSub', activeLang),
                body: getDemoUiText('fourthWinBody', activeLang),
                rtl,
                borderColor: 0x22c55e,
                titleColor: 0x4ade80,
                backdropAlpha: 0.64,
                maxWidth: 450,
                ...layoutHooks,
                buttons: [
                    { id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: () => {} },
                ],
            });
        } else if (effect === 'show_gul_autopass_popup') {
            activeDemoEffect = effect;
            pixiPopup.show({
                icon: '⏳',
                title: getDemoUiText('gulAutoPassTitle', activeLang),
                subtitle: getDemoUiText('gulAutoPassSub', activeLang),
                body: getDemoUiText('gulAutoPassBody', activeLang, { n: nameOf(0) }),
                rtl,
                borderColor: 0xff1e42,
                titleColor: 0xff8866,
                backdropAlpha: 0.72,
                maxWidth: 450,
                ...layoutHooks,
                buttons: [
                    { id: 'ok', label: tr(activeLang, 'ok'), variant: 'secondary', onClick: () => {} },
                ],
            });
        }
    }

    function resolveDemoScriptMove(seat: number, sm: DemoScriptMove): Move | null {
        if (sm.combined || sm.die === 2) {
            return findCombinedSprintMove(tokens, seat, sm.tok, dice, diceUsed, active) ?? null;
        }
        const legal = legalMovesForTurn(tokens, seat, dice, diceUsed, active);
        return legal.find((m) => m.tok === sm.tok && m.die === sm.die) ?? null;
    }

    function applyDemoScriptMoveSync(seat: number, sm: DemoScriptMove): void {
        const m = resolveDemoScriptMove(seat, sm);
        if (!m) return;
        if (m.die === 2 || m.combined) diceUsed = [true, true];
        else diceUsed[m.die] = true;
        if (sm.gulDecision === 'pass') {
            diceUsed = [true, true];
            return;
        }
        tokens[seat][m.tok] = m.to;
        for (const c of m.captures) {
            tokens[c.p][c.t] = IN_BASE;
        }
    }

    function applyDemoStepActionSync(step: DemoStepSpec): void {
        if (step.seedOverride) {
            if (step.seedOverride.tokens) {
                const nextT = cloneTokens(step.seedOverride.tokens);
                for (let p = 0; p < 4; p++) tokens[p] = nextT[p];
            }
            if (typeof step.seedOverride.current === 'number') {
                current = step.seedOverride.current;
            }
            if (step.seedOverride.dice) {
                dice = [step.seedOverride.dice[0], step.seedOverride.dice[1]];
            }
            if (step.seedOverride.diceUsed) {
                diceUsed = [step.seedOverride.diceUsed[0], step.seedOverride.diceUsed[1]];
            }
        }
        const act = step.action;
        if (act.type === 'roll') {
            current = act.seat;
            diceColor = COLORS[act.seat];
            dice = [act.dice[0], act.dice[1]];
            diceUsed = [false, false];
        } else if (act.type === 'move') {
            current = act.seat;
            diceColor = COLORS[act.seat];
            applyDemoScriptMoveSync(act.seat, act.move);
        } else if (act.type === 'sequence') {
            current = act.seat;
            diceColor = COLORS[act.seat];
            for (const mv of act.moves) applyDemoScriptMoveSync(act.seat, mv);
        } else if (act.type === 'roll_and_move') {
            current = act.seat;
            diceColor = COLORS[act.seat];
            dice = [act.dice[0], act.dice[1]];
            diceUsed = [false, false];
            for (const mv of act.moves) applyDemoScriptMoveSync(act.seat, mv);
        } else if (act.type === 'finish_and_bonus_roll') {
            current = act.seat;
            diceColor = COLORS[act.seat];
            for (const mv of act.finishMoves) applyDemoScriptMoveSync(act.seat, mv);
            dice = [act.bonusDice[0], act.bonusDice[1]];
            diceUsed = [false, false];
        }
        if (step.demoEffect === 'abandoned_pair_forfeit') {
            tokens[0][1] = IN_BASE;
        } else if (step.demoEffect === 'penalty_forfeit') {
            tokens[0][0] = IN_BASE;
            tokens[0][1] = IN_BASE;
        }
    }

    function snapAllDemoTokenViews(): void {
        for (let p = 0; p < 4; p++) {
            for (const v of views[p]) {
                v.tween = null;
                v.flash = 0;
                v.burnoutPhase = 'none';
                v.celebrateUntil = 0;
                const [bx, by] = boardPos(p, tokens[p][v.t], v.t);
                v.vx = bx;
                v.vy = by;
                v.vz = 0;
                v.renderX = bx;
                v.renderY = by;
                v.prevRenderX = bx;
                v.prevRenderY = by;
                prevTokenPos[p][v.t] = tokens[p][v.t];
            }
        }
        updateTokens(now, 16);
        // Settle crowded offsets immediately on instant jump
        for (let p = 0; p < 4; p++) {
            for (const v of views[p]) {
                const [bx, by] = boardPos(p, tokens[p][v.t], v.t);
                if (!v.tween && (Math.abs(v.renderX - bx) > 0.001 || Math.abs(v.renderY - by) > 0.001)) {
                    v.prevRenderX = v.renderX;
                    v.prevRenderY = v.renderY;
                }
            }
        }
        for (let k = 0; k < 12; k++) updateTokens(now, 16);
        updatePlates(16);
        refreshTurnText();
        drawBoard();
        drawDice(now);
    }

    async function animateDemoRollAction(seat: number, nextDice: [number, number], runToken: number): Promise<void> {
        if (dead || runToken !== demoRunToken) return;
        current = seat;
        diceUsed = [true, true];
        diceColor = COLORS[seat];
        const dur = 480 / SPEED;
        startFly(seat, nextDice[0], nextDice[1], dur);
        await delay(dur + 120);
        if (dead || runToken !== demoRunToken) return;
        flyHoldingResult = false;
        dice = [nextDice[0], nextDice[1]];
        diceUsed = [false, false];
    }

    async function animateDemoMoveAction(seat: number, sm: DemoScriptMove, runToken: number): Promise<void> {
        if (dead || runToken !== demoRunToken) return;
        const m = resolveDemoScriptMove(seat, sm);
        if (!m) return;
        if (m.die === 2 || m.combined) diceUsed = [true, true];
        else diceUsed[m.die] = true;
        if (sm.gulDecision === 'pass') {
            diceUsed = [true, true];
            return;
        }
        await moveToken(seat, m);
        if (dead || runToken !== demoRunToken) return;
        if (m.captures.length > 0) {
            sfx.capture();
            views[seat][m.tok].celebrateUntil = now + 1000;
            for (const c of m.captures) {
                void sendHome(c.p, c.t, 720);
            }
            await delay(780);
        } else if (m.reachesHome) {
            views[seat][m.tok].celebrateUntil = now + 1000;
        }
    }

    function settleDemoStepAction(): void {
        demoRunToken++;
        tweens.length = 0;
        timers.length = 0;
        flyT = -1;
        flying = [];
        flyHoldingResult = false;
        statusText = '';
        for (const row of views) {
            for (const v of row) {
                v.flash = 0;
            }
        }
        clearBurnoutEffects();
        clearCelebrationEffects();
        activeDemoEffect = null;
        activeDemoStepSpec = null;
        if (isDemoSandbox && pixiPopup.isVisible()) {
            pixiPopup.hide();
        }
    }

    function applyDemoStep(stepIndex: number, stepOpts?: { instant?: boolean }, onReady?: () => void): void {
        if (!isDemoSandbox || !initialDemoLesson || dead) {
            onReady?.();
            return;
        }
        const safeIdx = Math.max(0, Math.min(initialDemoLesson.steps.length - 1, stepIndex));
        const step = initialDemoLesson.steps[safeIdx];
        settleDemoStepAction();

        // Re-seed strictly from lesson initialState + replay steps 0..safeIdx-1 synchronously
        const init = initialDemoLesson.initialState;
        const resetTokens = cloneTokens(init.tokens);
        for (let p = 0; p < 4; p++) tokens[p] = resetTokens[p];
        current = init.current;
        dice = [init.dice[0], init.dice[1]];
        diceUsed = [init.diceUsed[0], init.diceUsed[1]];
        diceColor = COLORS[current];
        for (let i = 0; i < safeIdx; i++) {
            applyDemoStepActionSync(initialDemoLesson.steps[i]);
        }

        // Apply seedOverride for this step (if present) before snapping initial frame
        if (step.seedOverride) {
            if (step.seedOverride.tokens) {
                const nextT = cloneTokens(step.seedOverride.tokens);
                for (let p = 0; p < 4; p++) tokens[p] = nextT[p];
            }
            if (typeof step.seedOverride.current === 'number') {
                current = step.seedOverride.current;
            }
            if (step.seedOverride.dice) {
                dice = [step.seedOverride.dice[0], step.seedOverride.dice[1]];
            }
            if (step.seedOverride.diceUsed) {
                diceUsed = [step.seedOverride.diceUsed[0], step.seedOverride.diceUsed[1]];
            }
        }
        diceColor = COLORS[current];

        const camSeat = typeof step.cameraSeat === 'number' ? step.cameraSeat : current;
        targetYaw = store.get().settings.rotate ? YAW_FOR[camSeat] : 0;
        if (stepOpts?.instant) {
            yaw = targetYaw;
            pitch = Math.max(20, Math.min(90, store.get().settings.tilt));
            moving = false;
        } else {
            const targetPitch = Math.max(20, Math.min(90, store.get().settings.tilt));
            moving =
                Math.abs(wrap180(targetYaw - yaw)) > 0.6 ||
                Math.abs(targetPitch - pitch) > 0.6;
        }

        setDemoAudioFlags({
            allowBanter: Boolean(step.allowBanter),
            allowTts: Boolean(step.allowTts),
        });
        activeDemoStepSpec = step;
        applyDemoStepNotices(step, lang);
        sandboxTimerTickAccumMs = 0;
        sandboxTimerDisplaySec = step.showHudTimerSec ?? null;
        sandboxTimerFlashOn = false;
        sandboxHudState = {
            showProgress: Boolean(step.showHudProgress),
            timerSec: step.showHudTimerSec ?? null,
            timerTotalSec: step.showHudTimerTotalSec ?? 60,
            timerPhase: step.showHudTimerPhase ?? null,
            wishNums: step.showHudWish ?? null,
            wishState: step.showHudWishState ?? null,
            wishCooldown: step.showHudWishCooldown ?? 0,
            rivalry: step.showHudRivalry ?? null,
        };
        syncDemoHud();
        syncActivePixiNotices();

        if (stepOpts?.instant) {
            const noOverrideStep: DemoStepSpec = { ...step, seedOverride: undefined };
            applyDemoStepActionSync(noOverrideStep);
            diceColor = COLORS[current];
            snapAllDemoTokenViews();
            if (step.demoEffect) {
                openDemoPopupForEffect(step.demoEffect, lang);
            }
            onReady?.();
            return;
        }

        // Snap starting board for step N so caption card renders cleanly first before startDemoStepAction runs
        snapAllDemoTokenViews();
        onReady?.();
    }

    function startDemoStepAction(stepIndex: number, onActionDone: () => void): void {
        if (!isDemoSandbox || !initialDemoLesson || dead) {
            onActionDone();
            return;
        }
        const safeIdx = Math.max(0, Math.min(initialDemoLesson.steps.length - 1, stepIndex));
        const step = initialDemoLesson.steps[safeIdx];
        const runToken = demoRunToken;

        void (async () => {
            const act = step.action;
            if (act.type === 'roll') {
                await animateDemoRollAction(act.seat, act.dice, runToken);
            } else if (act.type === 'move') {
                current = act.seat;
                diceColor = COLORS[act.seat];
                await animateDemoMoveAction(act.seat, act.move, runToken);
            } else if (act.type === 'sequence') {
                current = act.seat;
                diceColor = COLORS[act.seat];
                for (const mv of act.moves) {
                    if (dead || runToken !== demoRunToken) return;
                    await animateDemoMoveAction(act.seat, mv, runToken);
                    await delay(140);
                }
            } else if (act.type === 'roll_and_move') {
                await animateDemoRollAction(act.seat, act.dice, runToken);
                if (dead || runToken !== demoRunToken) return;
                await delay(180);
                for (const mv of act.moves) {
                    if (dead || runToken !== demoRunToken) return;
                    await animateDemoMoveAction(act.seat, mv, runToken);
                    await delay(140);
                }
            } else if (act.type === 'finish_and_bonus_roll') {
                current = act.seat;
                diceColor = COLORS[act.seat];
                for (const mv of act.finishMoves) {
                    if (dead || runToken !== demoRunToken) return;
                    await animateDemoMoveAction(act.seat, mv, runToken);
                    await delay(140);
                }
                if (dead || runToken !== demoRunToken) return;
                await animateDemoRollAction(act.seat, act.bonusDice, runToken);
            }

            if (dead || runToken !== demoRunToken) return;

            if (step.demoEffect === 'abandoned_pair_forfeit') {
                if (views[0]?.[1]) views[0][1].flash = 600;
                sfx.buzzer();
                statusText = `⚠️ ${tr(lang, 'abandonedS', { n: nameOf(0) })}`;
                refreshTurnText();
                openDemoPopupForEffect('abandoned_pair_forfeit', lang);
                if (tokens[0][1] !== IN_BASE) {
                    await sendHome(0, 1, 600);
                    if (dead || runToken !== demoRunToken) return;
                }
                if (views[0]?.[1]) views[0][1].flash = 0;
                tokens[0][1] = IN_BASE;
                await delay(260);
            } else if (step.demoEffect === 'show_skip_warn') {
                sfx.heartbeat();
                openDemoPopupForEffect('show_skip_warn', lang);
                await delay(420);
            } else if (step.demoEffect === 'penalty_forfeit') {
                if (views[0]?.[0]) views[0][0].flash = 600;
                if (views[0]?.[1]) views[0][1].flash = 600;
                sfx.buzzer();
                statusText = `⚠️ ${tr(lang, 'penT')}`;
                refreshTurnText();
                openDemoPopupForEffect('penalty_forfeit', lang);
                await Promise.all(
                    [0, 1].map(async (ti) => {
                        if (tokens[0][ti] !== IN_BASE) {
                            await sendHome(0, ti, 600);
                        }
                        if (views[0]?.[ti]) views[0][ti].flash = 0;
                        tokens[0][ti] = IN_BASE;
                    }),
                );
                if (dead || runToken !== demoRunToken) return;
                await delay(260);
            } else if (
                step.demoEffect === 'show_save_token_frozen' ||
                step.demoEffect === 'show_save_token_saved' ||
                step.demoEffect === 'show_gul_prompt' ||
                step.demoEffect === 'show_gul_pass_result' ||
                step.demoEffect === 'show_lucky7_popup' ||
                step.demoEffect === 'show_gul_autopass_popup'
            ) {
                if (step.demoEffect === 'show_save_token_saved' && views[0]?.[0]) {
                    views[0][0].flash = 1200;
                    sfx.fanfare();
                } else if (step.demoEffect === 'show_lucky7_popup') {
                    sfx.fanfare();
                }
                openDemoPopupForEffect(step.demoEffect, lang);
                await delay(320);
            } else if (
                step.demoEffect === 'show_demo_win_banner' ||
                step.demoEffect === 'show_colored_path_win_popup'
            ) {
                const centerPt = P(7.5, 7.5, 0);
                triggerHomeEntryBurst(0, centerPt.x, centerPt.y);
                sfx.fanfare();
                openDemoPopupForEffect(step.demoEffect, lang);
                await delay(460);
            }

            if (dead || runToken !== demoRunToken) return;
            let guard = 0;
            while (!dead && runToken === demoRunToken && (tweens.length > 0 || flyT >= 0 || moving) && guard < 110) {
                guard += 1;
                await delay(32);
            }
            if (dead || runToken !== demoRunToken) return;
            for (let k = 0; k < 6; k++) updateTokens(now, 16);
            updatePlates(16);
            refreshTurnText();
            drawBoard();
            drawDice(now);
            onActionDone();
        })();
    }

    function clampCssRect(r: PixiCoachRect | null): PixiCoachRect | null {
        if (!r || !isFinite(r.x) || !isFinite(r.y) || !isFinite(r.width) || !isFinite(r.height)) return null;
        const sw = Math.max(1, app.screen.width);
        const sh = Math.max(1, app.screen.height);
        const w = Math.max(16, Math.min(sw - 8, r.width));
        const h = Math.max(16, Math.min(sh - 8, r.height));
        const x = Math.max(4, Math.min(sw - w - 4, r.x));
        const y = Math.max(4, Math.min(sh - h - 4, r.y));
        return { x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h) };
    }

    function projectWorldBoxRect(x0: number, y0: number, x1: number, y1: number, z = 0): PixiCoachRect | null {
        const u = Math.max(0.01, stage.unit());
        const corners = [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)];
        const xs = corners.map((c) => c.x * u);
        const ys = corners.map((c) => c.y * u);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        return clampCssRect({
            x: minX,
            y: minY,
            width: Math.max(18, maxX - minX),
            height: Math.max(18, maxY - minY),
        });
    }

    function resolveBoardTargetRect(targetId: string): PixiCoachRect | null {
        if (dead) return null;
        const u = Math.max(0.01, stage.unit());

        // When a Demo popup is open, spotlight the actual rendered popup OK button / card bounds
        // rather than a board square hidden behind the backdrop.
        if (pixiPopup.isVisible()) {
            if (activeDemoEffect === 'show_demo_win_banner' && targetId === 'center_home') {
                const okBtn = pixiPopup.getButtonBounds('ok');
                if (okBtn) return clampCssRect(okBtn);
            }
            if (activeDemoEffect === 'show_gul_pass_result' && targetId === 'token_0_0') {
                const cardB = pixiPopup.getCardBounds();
                if (cardB) return clampCssRect(cardB);
            }
        }

        if (targetId === 'center_home' || targetId === '56') {
            return projectWorldBoxRect(6, 6, 9, 9, 0);
        }
        if (targetId === 'dice_tray') {
            const xLeft = Math.min(diceCX[0], diceCX[1]) - diceSize * 0.95;
            const xRight = Math.max(diceCX[0], diceCX[1]) + diceSize * 0.95;
            const yTop = diceCY - diceSize * 0.85;
            const yBot = diceCY + diceSize * 0.85;
            return clampCssRect({
                x: xLeft * u,
                y: yTop * u,
                width: (xRight - xLeft) * u,
                height: (yBot - yTop) * u,
            });
        }
        if (targetId === 'die_0' || targetId === 'die_1') {
            const idx = targetId === 'die_0' ? 0 : 1;
            const r = diceSize * 0.85;
            return clampCssRect({
                x: (diceCX[idx] - r) * u,
                y: (diceCY - r) * u,
                width: r * 2 * u,
                height: r * 2 * u,
            });
        }
        if (targetId === 'hud_progress' || targetId === 'hud_timer' || targetId === 'hud_wish' || targetId === 'hud_rivalry') {
            return clampCssRect(demoHudBounds[targetId] ?? null);
        }
        if (targetId === 'popup_card') {
            if (!pixiPopup.isVisible()) return null;
            return clampCssRect(pixiPopup.getCardBounds());
        }
        if (targetId.startsWith('popup_btn_')) {
            if (!pixiPopup.isVisible()) return null;
            return clampCssRect(pixiPopup.getButtonBounds(targetId.slice('popup_btn_'.length)));
        }
        if (targetId === 'notice_capture') return clampCssRect(pixiNotices.getNoticeBounds('capture'));
        if (targetId === 'notice_rivalry') return clampCssRect(pixiNotices.getNoticeBounds('rivalry'));
        if (targetId === 'notice_toast') return clampCssRect(pixiNotices.getNoticeBounds('toast'));
        if (targetId === 'notice_offline') return clampCssRect(pixiNotices.getNoticeBounds('offline'));

        let m: RegExpMatchArray | null = null;
        if ((m = targetId.match(/^board_global_(\d+)$/))) {
            const idx = Math.max(0, Math.min(51, Number(m[1])));
            const [c, row] = TRACK[idx];
            return projectWorldBoxRect(c, row, c + 1, row + 1, 0);
        }
        if ((m = targetId.match(/^board_seat_(\d+)_(\d+)$/))) {
            const seat = Math.max(0, Math.min(3, Number(m[1])));
            const rel = Math.max(0, Math.min(50, Number(m[2])));
            const [c, row] = TRACK[globalIdx(seat, rel)];
            return projectWorldBoxRect(c, row, c + 1, row + 1, 0);
        }
        if ((m = targetId.match(/^home_col_(\d+)_(\d+)$/))) {
            const seat = Math.max(0, Math.min(3, Number(m[1])));
            const colIdx = Math.max(0, Math.min(4, Number(m[2])));
            const [c, row] = HOME_COL[seat][colIdx];
            return projectWorldBoxRect(c, row, c + 1, row + 1, 0);
        }
        if ((m = targetId.match(/^base_spot_(\d+)_(\d+)$/))) {
            const p = Math.max(0, Math.min(3, Number(m[1])));
            const t = Math.max(0, Math.min(3, Number(m[2])));
            const [bx, by] = BASE_SPOTS[p][t];
            return projectWorldBoxRect(bx - 0.5, by - 0.5, bx + 0.5, by + 0.5, 0);
        }
        if ((m = targetId.match(/^token_(\d+)_(\d+)$/))) {
            const p = Math.max(0, Math.min(3, Number(m[1])));
            const t = Math.max(0, Math.min(3, Number(m[2])));
            const v = views[p]?.[t];
            if (!v || v.collapsed) {
                const relPos = tokens[p][t];
                const [wx, wy] = boardPos(p, relPos, t);
                return projectWorldBoxRect(wx - 0.45, wy - 0.45, wx + 0.45, wy + 0.45, 0);
            }
            const pr = P(v.renderX, v.renderY, v.vz);
            const baseScale = S * pr.k * v.crowdScale * TOKEN_SIZE_SCALE;
            const headH = Math.max(1.25, getTokenHeadClearance(seatTokenKind(p)));
            return clampCssRect({
                x: (pr.x - 0.55 * baseScale) * u,
                y: (pr.y - headH * baseScale) * u,
                width: 1.1 * baseScale * u,
                height: (headH + 0.18) * baseScale * u,
            });
        }
        if ((m = targetId.match(/^plate_(\d+)$/))) {
            const seat = Math.max(0, Math.min(3, Number(m[1])));
            if (plateBoundsCss[seat]) return clampCssRect(plateBoundsCss[seat]);
            const info = getNameplateScreenInfo(seat);
            return clampCssRect({
                x: (info.x - 66) * u,
                y: (info.y - info.h / 2) * u,
                width: 132 * u,
                height: info.h * u,
            });
        }
        return null;
    }

    function resolveDemoHardAvoidRects(targetId: string, _extraAvoidIds?: string[]): PixiCoachRect[] {
        const out: PixiCoachRect[] = [];
        const hardIds: string[] = [
            'notice_capture',
            'notice_rivalry',
            'notice_toast',
            'notice_offline',
            'hud_progress',
            'hud_timer',
            'hud_wish',
            'hud_rivalry',
        ];
        if (pixiPopup.isVisible() && !isPopupTargetIdForActiveEffect(targetId)) {
            hardIds.push('popup_card');
        }
        for (const id of hardIds) {
            if (id === targetId) continue;
            const r = resolveBoardTargetRect(id);
            if (r) out.push(r);
        }
        return out;
    }

    function resolveDemoAvoidRects(targetId: string, extraAvoidIds?: string[]): PixiCoachRect[] {
        const out: PixiCoachRect[] = [];
        const candidates = new Set<string>(extraAvoidIds || []);
        candidates.add('hud_progress');
        candidates.add('hud_timer');
        candidates.add('hud_wish');
        candidates.add('hud_rivalry');
        candidates.add('notice_capture');
        candidates.add('notice_rivalry');
        candidates.add('notice_toast');
        candidates.add('notice_offline');
        if (pixiPopup.isVisible() && !isPopupTargetIdForActiveEffect(targetId)) {
            candidates.add('popup_card');
        }
        for (const id of candidates) {
            if (id === targetId) continue;
            const r = resolveBoardTargetRect(id);
            if (r) out.push(r);
        }
        return out;
    }

    app.ticker.add(tick);
    if (isDemoSandbox) {
        layout();
        drawBoard();
        updateTokens(0, 16);
        updatePlates(16);
        refreshTurnText();
        drawDice(0);
        syncDemoHud();
        syncActivePixiNotices();
    } else {
        store.patch({ result: null, popup: null, active: active.slice() });
        void run();
    }

    return {
        syncState,
        ...(isDemoSandbox
            ? {
                  applyDemoStep,
                  settleDemoStepAction,
                  startDemoStepAction,
                  resolveBoardTargetRect,
                  resolveDemoAvoidRects,
                  resolveDemoHardAvoidRects,
                  isDemoBoardRotating() {
                      if (!isDemoSandbox || dead) return false;
                      const targetPitch = Math.max(20, Math.min(90, store.get().settings.tilt));
                      return (
                          Math.abs(wrap180(targetYaw - yaw)) > 0.6 ||
                          Math.abs(targetPitch - pitch) > 0.6
                      );
                  },
                  verifyDemoRtlNameplates() {
                      const langs: Record<'ur' | 'ar' | 'fa', boolean> = {
                          ur: true,
                          ar: true,
                          fa: true,
                      };
                      const details: string[] = [];
                      // First check live Pixi Text objects if current lang is one of ur/ar/fa
                      if ((DEMO_RTL_CHECK_LANGS as readonly string[]).includes(lang)) {
                          const cur = lang as 'ur' | 'ar' | 'fa';
                          for (let p = 0; p < 4; p++) {
                              if (!active[p] || !plates[p]?.txt || plates[p].txt.destroyed) continue;
                              const expected = getDemoSeatColorName(cur, p).toUpperCase();
                              const v = verifyRenderedRtlNameplateText(
                                  plates[p].txt.text,
                                  expected,
                                  Number(plates[p].txt.style.letterSpacing ?? 0),
                                  String(plates[p].txt.style.fontFamily ?? ''),
                              );
                              if (!v.ok) {
                                  langs[cur] = false;
                                  details.push(`${cur}[seat ${p}] live: ${v.reason}`);
                              }
                          }
                      }
                      // Also verify the exact formatter path for all 3 RTL languages across all 4 seats
                      for (const rtlCode of DEMO_RTL_CHECK_LANGS) {
                          for (let p = 0; p < 4; p++) {
                              const expected = getDemoSeatColorName(rtlCode, p).toUpperCase();
                              const fmt = resolveDemoBoardBidiText(expected, rtlCode, 0.75);
                              const v = verifyRenderedRtlNameplateText(
                                  fmt.text,
                                  expected,
                                  fmt.letterSpacing,
                                  fmt.fontFamily,
                              );
                              if (!v.ok) {
                                  langs[rtlCode] = false;
                                  details.push(`${rtlCode}[seat ${p}]: ${v.reason}`);
                              }
                          }
                      }
                      return { ok: langs.ur && langs.ar && langs.fa, langs, details };
                  },
                  setDemoLang(nextLang: string) {
                      if (nextLang && nextLang !== lang) {
                          lang = nextLang;
                          void preloadDialoguePack(lang);
                          applyDemoStepNotices(activeDemoStepSpec, lang);
                          syncActivePixiNotices();
                          syncDemoHud();
                          updatePlates(16);
                          refreshTurnText();
                          drawBoard();
                          if (pixiPopup.isVisible() && activeDemoEffect) {
                              openDemoPopupForEffect(activeDemoEffect, lang);
                          }
                      }
                  },
              }
            : {}),
        retriggerVictoryFireworks() {
            const w = winner >= 0 ? winner : (store.get().winner ?? -1);
            if (w >= 0) {
                lastWinnerTriggered = -1;
                if (!scenePaused && !store.get().paused) {
                    sfx.playVictoryCelebration(true);
                }
                syncState({ matchOver: true, winner: w, gameStarted: true });
            }
        },
        destroy() {
            dead = true;
            demoRunToken++;
            try { app.ticker.remove(tick); } catch {}
            clearSaveTokenTimer();
            clearDevSaveTokenTimer();
            clearPendingTap();
            clearBurnoutEffects();
            clearCelebrationEffects();
            destroyActiveBubbleNode();
            clearReactionParticles();
            if (typeof document !== 'undefined') {
                document.removeEventListener('visibilitychange', onVisibilityChange);
            }
            offResize();
            unsubStore();
            unsubAdService();
            unsubMpNotices();
            unsubDevPopupTest();
            unsubDevHowToCard();
            unsubDevTourStep();
            unsubDevHowToAutoPlay();
            unsubDevAutoPlayResume();
            unsubDevUiScale();
            unsubDevCoachLesson();
            unsubDevRecording();
            pixiNotices.destroy();
            pixiHowTo.destroy();
            pixiHistory.destroy();
            pixiMissions.destroy();
            pixiPrivacy.destroy();
            pixiSettings.destroy();
            pixiSettingsTour.destroy();
            pixiMusic.destroy();
            pixiPopup.destroy();
            try {
                demoHudLayer.parent?.removeChild(demoHudLayer);
                demoHudLayer.destroy({ children: true });
            } catch {}
            try {
                noticeLayer.parent?.removeChild(noticeLayer);
                noticeLayer.destroy({ children: true });
            } catch {}
            try {
                popupLayer.parent?.removeChild(popupLayer);
                popupLayer.destroy({ children: true });
            } catch {}
            root.position.set(0, 0);
            if (!isDemoSandbox) {
                bus.chat = undefined;
                bus.react = undefined;
                bus.onRemoteReaction = undefined;
                bus.onSpeechStart = undefined;
                bus.onSpeechEnd = undefined;
                bus.wish = undefined;
                bus.setWishInGame = undefined;
                bus.roll = undefined;
                bus.onRemoteDiceRolled = undefined;
                bus.onRemotePawnMoved = undefined;
                bus.onRemoteTurnChanged = undefined;
                bus.onRemotePenaltyApplied = undefined;
                bus.onRemoteAbandonedPairCaptured = undefined;
                bus.onRemoteGameOver = undefined;
                bus.onRoomStateSynced = undefined;
                bus.onGulDecision = undefined;
                bus.onSkipCaptureDecision = undefined;
                bus.onSaveTokenDecision = undefined;
                store.clearSceneTurnHandlers();
                bus.onRemoteAiBanter = undefined;
                bus.onRemoteRivalryEvent = undefined;
            }
            if (rivalryBannerTimer) {
                clearTimeout(rivalryBannerTimer);
                rivalryBannerTimer = null;
            }
            if (localReactionsTimer) {
                clearTimeout(localReactionsTimer);
                localReactionsTimer = null;
            }
            bumpTurnEpoch();
            // release anything the turn loop is awaiting, so it can unwind cleanly
            if (turnChangeResolver) { const res = turnChangeResolver; turnChangeResolver = null; res(0); }
            if (waitRoll) { const r = waitRoll; waitRoll = null; r(); }
            if (waitChoice) { const c = waitChoice; waitChoice = null; c(optionsNow[0]); }
            handTarget = null;
            sfx.stopHeartbeat();
            sfx.stopSpeech();
            if (isDemoSandbox) {
                setDemoAudioFlags({ allowBanter: false, allowTts: false });
            }
            tweens.length = 0;
            timers.length = 0;
            for (const row of views) {
                for (const v of row) {
                    v.arrowG.visible = false;
                    v.badgeC.visible = false;
                }
            }
            try {
                tokenLayer.parent?.removeChild(tokenLayer);
                tokenLayer.destroy({ children: true });
            } catch {}
            root.removeChildren();
            if (!isDemoSandbox) {
                store.patch({
                    wishNums: null,
                    wishUsable: false,
                    wishRollsRemaining: 0,
                    wishConsumedThisMatch: false,
                    paused: false,
                    pauseReason: null,
                    saveTokenPrompt: null,
                    isWaitingRoll: false,
                    gulPrompt: null,
                    activeSpeechBalloon: null,
                    speakingSeat: null,
                    mutedSeats: [],
                    captureNotice: null,
                    skipCapturePrompt: null,
                    penaltySaveUsedThisMatch: [0, 0, 0, 0],
                    rivalry: null,
                    grudges: createEmptyGrudges(),
                    rivalryBanner: null,
                    tokenCelebration: null,
                    localReactions: {},
                    nameplateBounds: [],
                    adBannerBound: null,
                });
            }
        },
    };
}

// silence "unused" for helpers kept for readability
void PATH_START;
void SAFE;
void globalIdx;
