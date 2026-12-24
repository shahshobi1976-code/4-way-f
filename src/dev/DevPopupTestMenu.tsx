import { useEffect, useRef, useState } from 'react';
import { Container, type Application } from 'pixi.js';
import { store, updatePrefs, useStore } from '../state/store';
import { LANGS, colorName, isRtlLang, tr } from '../i18n';
import { bindDevRecordingSurface, createPixiApp } from '../game/pixiApp';
import {
    createPixiHowToPopup,
    createPixiNotices,
    createPixiPopup,
    type PixiHowToController,
    type PixiNoticesController,
    type PixiPopupController,
} from '../game/pixiPopup';
import { buildHowToPlayCards } from '../game/howToPlayData';
import {
    DEV_PIXI_PERF_MODES,
    DEV_RECORD_PRESETS,
    DEV_UI_SCALE_OPTIONS,
    formatDevUiScaleReadout,
    clearDevLessonQaProbes,
    closeDemoLesson,
    getActiveDemoLesson,
    getDevDemoLessonStep,
    getDevEffectiveUiScale,
    getDevHowToAutoPlay,
    getDevHowToAutoPlayMode,
    getDevHowToCardIndex,
    getDevLessonQaProbe,
    getDevLessonReady,
    getDevPixiPerfMode,
    getDevPixiPopupTest,
    getDevRecordPresetId,
    getDevRecorderBridge,
    getDevRecordingMode,
    getDevSettingsTourStep,
    getDevUiScaleFilenameTag,
    getDevUiScaleSetting,
    isModalDevPixiPopupTest,
    openDemoLesson,
    resetDevLessonUserExitOrSkip,
    setDevAutoPlayHold,
    setDevDemoLessonEndStep,
    setDevDemoLessonStep,
    setDevHowToAutoPlay,
    setDevHowToAutoPlayMode,
    setDevHowToCardIndex,
    setDevLessonReady,
    setDevPixiPerfMode,
    setDevPixiPopupTest,
    setDevRecordPresetId,
    setDevRecordingMode,
    setDevSettingsTourEndStep,
    setDevSettingsTourStep,
    setDevUiScaleSetting,
    subscribeActiveDemoLesson,
    subscribeDevDemoLessonStep,
    subscribeDevEffectiveUiScale,
    subscribeDevHowToAutoPlay,
    subscribeDevHowToAutoPlayMode,
    subscribeDevHowToAutoPlayResume,
    subscribeDevHowToCardIndex,
    subscribeDevLessonQaProbes,
    subscribeDevLessonReady,
    subscribeDevPixiPerfMode,
    subscribeDevPixiPopupTest,
    subscribeDevRecordPresetId,
    subscribeDevRecorderState,
    subscribeDevRecordingMode,
    subscribeDevSettingsTourStep,
    subscribeDevUiScaleSetting,
    triggerDevAutoPlayResume,
    triggerDevRecordingRenderFrame,
    wasDevLessonUserExitOrSkipRequested,
    type ActiveDemoLessonLaunch,
    type DevEffectiveUiScaleInfo,
    type DevHowToAutoPlayMode,
    type DevHowToAutoPlaySpeed,
    type DevPixiPerfMode,
    type DevPixiPopupTestKind,
    type DevRecordPresetId,
    type DevRecorderStateSnapshot,
    type DevUiScaleSetting,
} from '../game/bus';
import {
    ACTIVE_DEMO_LESSONS,
    type ActiveDemoLessonId,
} from '../game/demoLessonData';
import {
    getDemoPreviewLang,
    isDemo,
    setDemoPreviewLang,
    subscribeDemoMode,
} from '../game/demoMode';
import {
    beginDevWatchdog,
    clearDevWatchdogAlert,
    finishDevWatchdog,
    formatDevDebugInfoText,
    getDevWatchdogAlert,
    installDevConsoleErrorCapture,
    registerDevDiagnosticsLanguageResolver,
    runWithDevUiScaleFallback,
    subscribeDevWatchdogAlert,
    type DevWatchdogAlert,
} from '../game/devDiagnostics';
import { SETTINGS_REGISTRY } from '../game/settingsRegistry';
import {
    COACH_VOICE_OPTIONS,
    PLACEHOLDER_VOICE_TEST_IDS,
    getCoachVoiceSetting,
    playCoachVoiceTest,
    setCoachVoiceSetting,
    subscribeCoachVoiceSetting,
    type CoachVoiceSetting,
} from '../game/coachVoice';
import { DemoMenuModal } from '../ui/DemoMenuModal';
import { Modal } from '../ui/kit';
import { PixiInfoModalHost } from '../ui/PixiInfoModalHost';
import {
    PIXI_SCRIPT_POPUP_OPTIONS,
    PRESET_RECORDING_SCRIPTS,
    cloneScriptSteps,
    createRecordingStep,
    isAutoPlayablePixiPopup,
    slugifyScriptName,
    type DevRecordingStep,
} from './DevRecordingScripts';
import { DevLessonQaPanel, type QaLangMode } from './DevLessonQaPanel';
import {
    QA_STEP_TIMEOUT_MS,
    buildQaStepTasks,
    runQaBatch,
    type QaBatchDriver,
    type QaRunProgress,
    type QaRunResult,
    type QaStepTask,
} from './devLessonQaRunner';
import { FULL_PLAYLIST_RANGE, PLAY_ALL_CHUNKS } from '../game/demoPlaylist';

type ReactSamplePopupId =
    | 'lucky_board'
    | 'penalty_board'
    | 'info_board'
    | 'live_voice'
    | 'autoplay_voice'
    | 'floating_chat'
    | 'wish_action'
    | 'whisper_composer'
    | 'quick_chat'
    | 'voice_recording_pill'
    | 'nameplate_overlay'
    | 'token_spotlight'
    | 'victory_banner'
    | 'post_game_summary'
    | 'ad_banner'
    | 'ad_overlay'
    | 'demo_menu'
    | 'clear_data_confirm'
    | 'tournament_modal'
    | 'mic_modal'
    | 'wish_picker'
    | 'profile_report'
    | 'multiplayer_lobby';

interface DevPopupCatalogItem {
    id: string;
    label: string;
    badge: 'PIXI' | 'HUD' | 'MODAL' | 'AD';
    pixiKind?: DevPixiPopupTestKind;
    reactId?: ReactSamplePopupId;
}

function demoLessonIdForKind(kind: DevPixiPopupTestKind | null | undefined): ActiveDemoLessonId | null {
    if (kind === 'demo_howto_basics') return 'howto_basics';
    if (kind === 'demo_rule_exit_double6') return 'rule_exit_double6';
    if (kind === 'demo_rule_capture_bonus') return 'rule_capture_bonus';
    if (kind === 'demo_rule_poora_total') return 'rule_poora_total';
    if (kind === 'demo_rule_safe_squares') return 'rule_safe_squares';
    if (kind === 'demo_rule_pairs_stacks') return 'rule_pairs_stacks';
    if (kind === 'demo_rule_abandoned_pair') return 'rule_abandoned_pair';
    if (kind === 'demo_rule_capture_quota_penalty') return 'rule_capture_quota_penalty';
    if (kind === 'demo_rule_save_your_token') return 'rule_save_your_token';
    if (kind === 'demo_rule_gul_or_pass') return 'rule_gul_or_pass';
    if (kind === 'demo_rule_lucky7_and_wish') return 'rule_lucky7_and_wish';
    if (kind === 'demo_rule_colored_path_win') return 'rule_colored_path_win';
    if (kind === 'demo_rule_rivalry') return 'rule_rivalry';
    if (kind === 'demo_rule_turn_timer') return 'rule_turn_timer';
    if (kind === 'demo_strat_safe_opening') return 'strat_safe_opening';
    if (kind === 'demo_strat_two_dice_poora') return 'strat_two_dice_poora';
    if (kind === 'demo_strat_captures_targets') return 'strat_captures_targets';
    if (kind === 'demo_strat_defence_stacks') return 'strat_defence_stacks';
    if (kind === 'demo_strat_leader_dethrone') return 'strat_leader_dethrone';
    if (kind === 'demo_strat_penalty_purpose') return 'strat_penalty_purpose';
    if (kind === 'demo_strat_lucky7_wish') return 'strat_lucky7_wish';
    if (kind === 'demo_strat_endgame_gul') return 'strat_endgame_gul';
    if (kind === 'demo_strat_timer_guide_t20') return 'strat_timer_guide_t20';
    return null;
}

const DEMO_LESSON_JUMP_OPTIONS: { id: ActiveDemoLessonId; devKind: DevPixiPopupTestKind; label: string }[] = [
    { id: 'howto_basics', devKind: 'demo_howto_basics', label: 'How to Play (Basics)' },
    { id: 'rule_exit_double6', devKind: 'demo_rule_exit_double6', label: 'Leaving Base & Double 6' },
    { id: 'rule_capture_bonus', devKind: 'demo_rule_capture_bonus', label: 'Capturing & Bonus Turn' },
    { id: 'rule_poora_total', devKind: 'demo_rule_poora_total', label: 'Complete-Roll ("Poora-Total")' },
    { id: 'rule_safe_squares', devKind: 'demo_rule_safe_squares', label: 'Safe Places (Starts & Stars)' },
    { id: 'rule_pairs_stacks', devKind: 'demo_rule_pairs_stacks', label: 'Protected Pairs & Stacks' },
    { id: 'rule_abandoned_pair', devKind: 'demo_rule_abandoned_pair', label: 'Contested Pair Abandonment' },
    { id: 'rule_capture_quota_penalty', devKind: 'demo_rule_capture_quota_penalty', label: 'Capture Quota & Penalty' },
    { id: 'rule_save_your_token', devKind: 'demo_rule_save_your_token', label: 'Save Your Token Shield' },
    { id: 'rule_gul_or_pass', devKind: 'demo_rule_gul_or_pass', label: 'Centre Home (Gul or Pass?)' },
    { id: 'rule_lucky7_and_wish', devKind: 'demo_rule_lucky7_and_wish', label: 'Lucky 7 & Lucky Wish' },
    { id: 'rule_colored_path_win', devKind: 'demo_rule_colored_path_win', label: 'Coloured Path Win' },
    { id: 'rule_rivalry', devKind: 'demo_rule_rivalry', label: 'Leader Rivalry (Heat & Dethrone)' },
    { id: 'rule_turn_timer', devKind: 'demo_rule_turn_timer', label: 'Turn Timer & Auto-Pass' },
    { id: 'strat_safe_opening', devKind: 'demo_strat_safe_opening', label: 'Strategy: Safe Places & Opening' },
    { id: 'strat_two_dice_poora', devKind: 'demo_strat_two_dice_poora', label: 'Strategy: Two Dice & Poora-Total' },
    { id: 'strat_captures_targets', devKind: 'demo_strat_captures_targets', label: 'Strategy: Captures & Shield' },
    { id: 'strat_defence_stacks', devKind: 'demo_strat_defence_stacks', label: 'Strategy: Defence & Stacks' },
    { id: 'strat_leader_dethrone', devKind: 'demo_strat_leader_dethrone', label: 'Strategy: Leader & Dethrone' },
    { id: 'strat_penalty_purpose', devKind: 'demo_strat_penalty_purpose', label: 'Strategy: Missed Capture Penalty' },
    { id: 'strat_lucky7_wish', devKind: 'demo_strat_lucky7_wish', label: 'Strategy: Lucky 7 & Wish Timing' },
    { id: 'strat_endgame_gul', devKind: 'demo_strat_endgame_gul', label: 'Strategy: Endgame & Gul or Pass' },
    { id: 'strat_timer_guide_t20', devKind: 'demo_strat_timer_guide_t20', label: 'Strategy: Timer, Mistakes & T20' },
];

const POPUP_CATALOG: DevPopupCatalogItem[] = [
    { id: 'demo_menu', label: 'Demo menu', badge: 'MODAL', reactId: 'demo_menu' },
    { id: 'demo_howto_basics', label: 'Demo: How to Play (Basics)', badge: 'PIXI', pixiKind: 'demo_howto_basics' },
    { id: 'demo_rule_exit_double6', label: 'Demo: Leaving Base & Double 6', badge: 'PIXI', pixiKind: 'demo_rule_exit_double6' },
    { id: 'demo_rule_capture_bonus', label: 'Demo: Capturing & Bonus Turn', badge: 'PIXI', pixiKind: 'demo_rule_capture_bonus' },
    { id: 'demo_rule_poora_total', label: 'Demo: Complete-Roll ("Poora-Total")', badge: 'PIXI', pixiKind: 'demo_rule_poora_total' },
    { id: 'demo_rule_safe_squares', label: 'Demo: Safe Places (Starts & Stars)', badge: 'PIXI', pixiKind: 'demo_rule_safe_squares' },
    { id: 'demo_rule_pairs_stacks', label: 'Demo: Protected Pairs & Stacks', badge: 'PIXI', pixiKind: 'demo_rule_pairs_stacks' },
    { id: 'demo_rule_abandoned_pair', label: 'Demo: Contested Pair Abandonment', badge: 'PIXI', pixiKind: 'demo_rule_abandoned_pair' },
    { id: 'demo_rule_capture_quota_penalty', label: 'Demo: Capture Quota & Penalty', badge: 'PIXI', pixiKind: 'demo_rule_capture_quota_penalty' },
    { id: 'demo_rule_save_your_token', label: 'Demo: Save Your Token Shield', badge: 'PIXI', pixiKind: 'demo_rule_save_your_token' },
    { id: 'demo_rule_gul_or_pass', label: 'Demo: Centre Home (Gul or Pass?)', badge: 'PIXI', pixiKind: 'demo_rule_gul_or_pass' },
    { id: 'demo_rule_lucky7_and_wish', label: 'Demo: Lucky 7 & Lucky Wish', badge: 'PIXI', pixiKind: 'demo_rule_lucky7_and_wish' },
    { id: 'demo_rule_colored_path_win', label: 'Demo: Coloured Path Win', badge: 'PIXI', pixiKind: 'demo_rule_colored_path_win' },
    { id: 'demo_rule_rivalry', label: 'Demo: Leader Rivalry (Heat & Dethrone)', badge: 'PIXI', pixiKind: 'demo_rule_rivalry' },
    { id: 'demo_rule_turn_timer', label: 'Demo: Turn Timer & Auto-Pass', badge: 'PIXI', pixiKind: 'demo_rule_turn_timer' },
    { id: 'demo_strat_safe_opening', label: 'Strategy: Safe Places & Opening', badge: 'PIXI', pixiKind: 'demo_strat_safe_opening' },
    { id: 'demo_strat_two_dice_poora', label: 'Strategy: Two Dice & Poora-Total', badge: 'PIXI', pixiKind: 'demo_strat_two_dice_poora' },
    { id: 'demo_strat_captures_targets', label: 'Strategy: Captures & Shield', badge: 'PIXI', pixiKind: 'demo_strat_captures_targets' },
    { id: 'demo_strat_defence_stacks', label: 'Strategy: Defence & Stacks', badge: 'PIXI', pixiKind: 'demo_strat_defence_stacks' },
    { id: 'demo_strat_leader_dethrone', label: 'Strategy: Leader & Dethrone', badge: 'PIXI', pixiKind: 'demo_strat_leader_dethrone' },
    { id: 'demo_strat_penalty_purpose', label: 'Strategy: Missed Capture Penalty', badge: 'PIXI', pixiKind: 'demo_strat_penalty_purpose' },
    { id: 'demo_strat_lucky7_wish', label: 'Strategy: Lucky 7 & Wish Timing', badge: 'PIXI', pixiKind: 'demo_strat_lucky7_wish' },
    { id: 'demo_strat_endgame_gul', label: 'Strategy: Endgame & Gul or Pass', badge: 'PIXI', pixiKind: 'demo_strat_endgame_gul' },
    { id: 'demo_strat_timer_guide_t20', label: 'Strategy: Timer, Mistakes & T20', badge: 'PIXI', pixiKind: 'demo_strat_timer_guide_t20' },
    { id: 'demo_play_all', label: 'Demo: Play All (Playlist)', badge: 'PIXI', pixiKind: 'demo_play_all' },
    { id: 'pixi_settings_tour', label: 'Settings Tour (Coach)', badge: 'PIXI', pixiKind: 'settings_tour' },
    { id: 'pixi_pause', label: 'Game Paused', badge: 'PIXI', pixiKind: 'pause' },
    { id: 'pixi_gul', label: 'Gul or Pass?', badge: 'PIXI', pixiKind: 'gul' },
    { id: 'pixi_skip_warn', label: 'Missed Capture Warning', badge: 'PIXI', pixiKind: 'skip_warn' },
    { id: 'pixi_skip_ad', label: 'Save From Penalty (Ad)', badge: 'PIXI', pixiKind: 'skip_save_ad' },
    { id: 'pixi_skip_free', label: 'Save From Penalty (Free)', badge: 'PIXI', pixiKind: 'skip_save_free' },
    { id: 'pixi_save_ad', label: 'Save Your Token 12s (Ad)', badge: 'PIXI', pixiKind: 'save_token_ad' },
    { id: 'pixi_save_free', label: 'Save Your Token 12s (Free)', badge: 'PIXI', pixiKind: 'save_token_free' },
    { id: 'lucky_board', label: 'Lucky 7 Board Popup', badge: 'HUD', reactId: 'lucky_board' },
    { id: 'penalty_board', label: 'Penalty Board Popup', badge: 'HUD', reactId: 'penalty_board' },
    { id: 'info_board', label: 'Passed / Info Board Popup', badge: 'HUD', reactId: 'info_board' },
    { id: 'rivalry_banner', label: 'Rivalry Dethrone Banner', badge: 'PIXI', pixiKind: 'rivalry_banner' },
    { id: 'capture_notice', label: 'Compulsory Capture Notice', badge: 'PIXI', pixiKind: 'capture_notice' },
    { id: 'toast_notice', label: 'Toast Notice', badge: 'PIXI', pixiKind: 'toast_notice' },
    { id: 'offline_notice', label: 'Offline / Reconnecting Notice', badge: 'PIXI', pixiKind: 'offline_notice' },
    { id: 'live_voice', label: 'Live Voice Playback Pill', badge: 'HUD', reactId: 'live_voice' },
    { id: 'autoplay_voice', label: 'Autoplay Blocked Voice', badge: 'HUD', reactId: 'autoplay_voice' },
    { id: 'floating_chat', label: 'Floating Chat Bubble', badge: 'HUD', reactId: 'floating_chat' },
    { id: 'wish_action', label: 'Lucky Wish Action Prompt', badge: 'HUD', reactId: 'wish_action' },
    { id: 'whisper_composer', label: 'Whisper Composer', badge: 'MODAL', reactId: 'whisper_composer' },
    { id: 'quick_chat', label: 'Quick Chat & Reactions', badge: 'HUD', reactId: 'quick_chat' },
    { id: 'voice_recording_pill', label: 'Voice Note Recording Pill', badge: 'HUD', reactId: 'voice_recording_pill' },
    { id: 'nameplate_overlay', label: 'Nameplate Badges Sample', badge: 'HUD', reactId: 'nameplate_overlay' },
    { id: 'token_spotlight', label: 'Token Spotlight Overlay', badge: 'HUD', reactId: 'token_spotlight' },
    { id: 'victory_banner', label: 'Victory Celebration Banner', badge: 'HUD', reactId: 'victory_banner' },
    { id: 'post_game_summary', label: 'Post-Game Summary', badge: 'MODAL', reactId: 'post_game_summary' },
    { id: 'ad_banner', label: 'Ad Banner (Advertisements)', badge: 'AD', reactId: 'ad_banner' },
    { id: 'ad_overlay', label: 'Full-Screen Ad Overlay', badge: 'AD', reactId: 'ad_overlay' },
    { id: 'settings_pixi', label: 'Settings (Pixi)', badge: 'PIXI', pixiKind: 'settings_modal' },
    { id: 'clear_data_confirm', label: 'Clear Data Confirmation', badge: 'MODAL', reactId: 'clear_data_confirm' },
    { id: 'music_modal', label: 'Music Picker (Pixi)', badge: 'PIXI', pixiKind: 'music_modal' },
    { id: 'howto_modal', label: 'Open How to Play', badge: 'PIXI', pixiKind: 'howto_modal' },
    { id: 'tournament_modal', label: 'Tournament Coming Soon', badge: 'MODAL', reactId: 'tournament_modal' },
    { id: 'history_modal', label: 'Match History & Stats', badge: 'PIXI', pixiKind: 'history_modal' },
    { id: 'missions_modal', label: 'Daily Missions & Streak', badge: 'PIXI', pixiKind: 'missions_modal' },
    { id: 'privacy_modal', label: 'Privacy Policy & Safety', badge: 'PIXI', pixiKind: 'privacy_modal' },
    { id: 'mic_modal', label: 'Mic Permission', badge: 'MODAL', reactId: 'mic_modal' },
    { id: 'wish_picker', label: 'Wish Number Picker', badge: 'MODAL', reactId: 'wish_picker' },
    { id: 'profile_report', label: 'Player Profile & Report', badge: 'MODAL', reactId: 'profile_report' },
    { id: 'multiplayer_lobby', label: 'Multiplayer Arena Lobby', badge: 'MODAL', reactId: 'multiplayer_lobby' },
];

/**
 * Isolated menu-time Pixi popup preview stage used only when clicking a Pixi popup
 * button outside a running match (`phase !== 'playing'`), so `ludoScene` stays untouched.
 */
function StandalonePixiSampleOverlay({
    kind,
    lang,
    onClose,
}: {
    kind: DevPixiPopupTestKind;
    lang: string;
    onClose: () => void;
}) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const isModal = isModalDevPixiPopupTest(kind);

    useEffect(() => {
        let cancelled = false;
        let app: Application | null = null;
        let layer: Container | null = null;
        let popup: PixiPopupController | null = null;
        let howTo: PixiHowToController | null = null;
        let notices: PixiNoticesController | null = null;
        let cdInterval: number | null = null;
        let rafId = 0;
        let cleanupResize: (() => void) | null = null;
        let recSurface: { syncLayout: () => void; syncTicker: () => void; destroy: () => void } | null = null;
        let unsubHowToCard = () => {};
        let unsubHowToAutoPlay = () => {};
        let unsubHowToResume = () => {};

        void (async () => {
            const host = hostRef.current;
            if (!host) return;
            try {
                app = await createPixiApp(host);
            } catch {
                return;
            }
            if (cancelled || !app) {
                try {
                    app?.destroy({ removeView: true, releaseGlobalResources: false }, { children: false });
                } catch {}
                return;
            }
            layer = new Container();
            if (!isModal) {
                layer.eventMode = 'none';
                layer.interactiveChildren = false;
            }
            app.stage.addChild(layer);

            recSurface = bindDevRecordingSurface(app, host, {
                onLayoutChanged: () => {
                    runWithDevUiScaleFallback(
                        `standalonePixi.${kind}.onLayoutChanged`,
                        () => {
                            if (!isModal) notices?.resize();
                            else if (kind === 'howto_modal') howTo?.resize();
                            else popup?.resize();
                        },
                        { stepId: `standalone.${kind}`, language: lang },
                    );
                },
            });

            const rtl = isRtlLang(lang);

            if (!isModal) {
                notices = createPixiNotices(app, layer);
                runWithDevUiScaleFallback(
                    `standaloneNotices.${kind}.update`,
                    () => {
                        notices?.update({
                            rtl,
                            adBannerBottomPx: null,
                            captureNotice: kind === 'capture_notice' ? tr(lang, 'captureNoticeSingle') : null,
                            rivalryBanner:
                                kind === 'rivalry_banner'
                                    ? {
                                          kind: 'dethrone_alert',
                                          icon: '🚨',
                                          title: tr(lang, 'rivalryTitleDethrone', {
                                              target: colorName(lang, 0).toUpperCase(),
                                              pct: '78',
                                          }),
                                          message: `${colorName(lang, 0)} is at 78%! Stop the leader before they win!`,
                                      }
                                    : null,
                            toastNotice:
                                kind === 'toast_notice'
                                    ? {
                                          id: 1,
                                          kind: 'warn',
                                          message: 'Sample Toast: Capture warning & ad reward status',
                                      }
                                    : null,
                            offlineNotice: kind === 'offline_notice' ? tr(lang, 'offlineNoticeText') : null,
                        });
                    },
                    { stepId: `standalone.${kind}`, language: lang },
                );
                finishDevWatchdog('popup_open');

                const tickFrame = (nowMs: number) => {
                    if (cancelled || !notices || !app?.renderer) return;
                    notices.tick(nowMs);
                    try {
                        app.render();
                    } catch {}
                    rafId = window.requestAnimationFrame(tickFrame);
                };
                rafId = window.requestAnimationFrame(tickFrame);

                const onResize = () => {
                    if (!host || !app?.renderer) return;
                    if (getDevRecordingMode().active) {
                        recSurface?.syncLayout();
                        return;
                    }
                    const r = host.getBoundingClientRect();
                    if (r.width > 0 && r.height > 0) {
                        app.renderer.resize(Math.round(r.width), Math.round(r.height));
                        runWithDevUiScaleFallback(
                            `standaloneNotices.${kind}.resize`,
                            () => {
                                notices?.resize();
                            },
                            { stepId: `standalone.${kind}`, language: lang },
                        );
                    }
                };
                window.addEventListener('resize', onResize);
                cleanupResize = () => {
                    window.removeEventListener('resize', onResize);
                };
                return;
            }

            if (kind === 'howto_modal') {
                howTo = createPixiHowToPopup(app, layer);
                const initAp = getDevHowToAutoPlay();
                let lastRunId = initAp.runId;
                howTo.show({
                    lang,
                    initialCard: getDevHowToCardIndex(),
                    autoPlay: initAp.enabled,
                    autoPlaySpeed: initAp.speed,
                    onReady: () => {
                        setDevLessonReady('howto_modal');
                        finishDevWatchdog('popup_open');
                    },
                    onClose: () => {
                        setDevHowToAutoPlay({ enabled: false });
                        setDevLessonReady(null);
                        finishDevWatchdog('popup_open');
                        finishDevWatchdog('lesson_step');
                        onCloseRef.current();
                    },
                    onCardChange: (idx) => setDevHowToCardIndex(idx),
                    onAutoPlayChange: (mode) => {
                        setDevHowToAutoPlayMode(mode);
                        if (mode === 'off') {
                            setDevHowToAutoPlay({ enabled: false });
                        }
                    },
                });
                finishDevWatchdog('popup_open');
                if (import.meta.env.DEV) {
                    (window as any).__devHowTo = howTo;
                }
                unsubHowToCard = subscribeDevHowToCardIndex(() => {
                    if (!cancelled && howTo?.isVisible()) {
                        howTo.goToCard(getDevHowToCardIndex());
                    }
                });
                unsubHowToAutoPlay = subscribeDevHowToAutoPlay(() => {
                    if (cancelled || !howTo?.isVisible()) return;
                    const nextAp = getDevHowToAutoPlay();
                    howTo.setAutoPlaySpeed(nextAp.speed);
                    if (nextAp.runId !== lastRunId) {
                        lastRunId = nextAp.runId;
                        howTo.setAutoPlay(nextAp.enabled, nextAp.speed);
                    } else if (!nextAp.enabled && howTo.getAutoPlayMode() !== 'off') {
                        howTo.setAutoPlay(false);
                    }
                });
                unsubHowToResume = subscribeDevHowToAutoPlayResume(() => {
                    if (!cancelled && howTo?.isVisible()) {
                        howTo.resumeAutoPlay();
                    }
                });
                let fontsDone = false;
                let ro: ResizeObserver | null = null;
                const onResize = () => {
                    if (cancelled || !host || !app?.renderer) return;
                    if (getDevRecordingMode().active) {
                        recSurface?.syncLayout();
                        return;
                    }
                    const r = host.getBoundingClientRect();
                    if (r.width > 0 && r.height > 0) {
                        const rw = Math.round(r.width);
                        const rh = Math.round(r.height);
                        if (app.screen.width !== rw || app.screen.height !== rh) {
                            app.renderer.resize(rw, rh);
                        }
                        runWithDevUiScaleFallback(
                            'standaloneHowTo.resize',
                            () => {
                                howTo?.resize();
                            },
                            { stepId: 'standalone.howto_modal', language: lang },
                        );
                    }
                };
                onResize();
                const rafResize = window.requestAnimationFrame(onResize);
                const tResize = window.setTimeout(onResize, 60);
                try {
                    void document.fonts?.ready?.then(() => {
                        if (!cancelled && !fontsDone) onResize();
                    });
                } catch {}
                if (typeof ResizeObserver !== 'undefined') {
                    ro = new ResizeObserver(onResize);
                    ro.observe(host);
                }
                window.addEventListener('resize', onResize);
                cleanupResize = () => {
                    fontsDone = true;
                    window.cancelAnimationFrame(rafResize);
                    window.clearTimeout(tResize);
                    try { ro?.disconnect(); } catch {}
                    window.removeEventListener('resize', onResize);
                };
                return;
            }

            popup = createPixiPopup(app, layer);

            let sec = 12;
            const showForKind = () => {
                if (!popup) return;
                const handleClose = () => onCloseRef.current();
                if (kind === 'pause') {
                    popup.show({
                        icon: '⏸️',
                        title: tr(lang, 'pausedTitle'),
                        body: tr(lang, 'pausedSub'),
                        rtl,
                        borderColor: 0x0297de,
                        titleColor: 0xf8fafc,
                        backdropAlpha: 0.86,
                        buttons: [
                            { id: 'resume', icon: '▶', label: tr(lang, 'resumeMatch'), variant: 'primary', onClick: handleClose },
                            { id: 'settings', icon: '⚙️', label: tr(lang, 'pausedSettings'), variant: 'secondary', onClick: handleClose },
                        ],
                    });
                } else if (kind === 'gul') {
                    popup.show({
                        icon: '🏰',
                        title: tr(lang, 'gulTitle'),
                        subtitle: tr(lang, 'gulSub'),
                        body: tr(lang, 'gulDesc'),
                        rtl,
                        borderColor: 0xffb703,
                        titleColor: 0xffb703,
                        backdropAlpha: 0.86,
                        maxWidth: 540,
                        buttonLayout: 'responsive',
                        buttons: [
                            { id: 'gul', icon: '🏆', label: tr(lang, 'gulEnter'), sublabel: tr(lang, 'gulEnterSub'), variant: 'primary', onClick: handleClose },
                            { id: 'pass', icon: '🛑', label: tr(lang, 'gulPass'), sublabel: tr(lang, 'gulPassSub'), variant: 'secondary', onClick: handleClose },
                        ],
                    });
                } else if (kind === 'skip_warn') {
                    popup.show({
                        icon: '⚠️',
                        title: tr(lang, 'skipWarnTitle'),
                        body: tr(lang, 'skipWarnBody'),
                        rtl,
                        borderColor: 0xfc734d,
                        titleColor: 0xfc734d,
                        backdropAlpha: 0.86,
                        maxWidth: 500,
                        buttonLayout: 'responsive',
                        buttons: [
                            { id: 'back', icon: '↩️', label: tr(lang, 'skipGoBack'), variant: 'secondary', onClick: handleClose },
                            { id: 'continue', icon: '⚠️', label: tr(lang, 'skipContinue'), variant: 'danger', onClick: handleClose },
                        ],
                    });
                } else if (kind === 'skip_save_ad' || kind === 'skip_save_free') {
                    const adMode = kind === 'skip_save_ad';
                    popup.show({
                        icon: '🛡️',
                        title: tr(lang, 'skipSaveTitle'),
                        badgeText: tr(lang, 'skipSavesLeft', { n: '2' }),
                        badgeColor: 0x00ff66,
                        body: tr(lang, adMode ? 'skipSaveBodyAd' : 'skipSaveBodyFree'),
                        rtl,
                        borderColor: 0x00ff66,
                        titleColor: 0xfc734d,
                        backdropAlpha: 0.86,
                        maxWidth: 500,
                        buttonLayout: 'responsive',
                        buttons: [
                            { id: 'save_ad', icon: adMode ? '🎬' : '🛡️', label: tr(lang, adMode ? 'skipSaveBtnAd' : 'skipSaveBtnFree'), variant: 'primary', onClick: handleClose },
                            { id: 'continue', icon: '⚠️', label: tr(lang, 'skipAcceptPenalty'), variant: 'danger', onClick: handleClose },
                        ],
                    });
                } else {
                    const adMode = kind === 'save_token_ad';
                    popup.show({
                        icon: '🛡️',
                        title: tr(lang, 'saveTokenTitle'),
                        badgeText: tr(lang, 'saveTokenUsesLeft', { n: '2' }),
                        badgeColor: 0x00ff66,
                        body: tr(lang, adMode ? 'saveTokenBodyAd' : 'saveTokenBodyFree', {
                            attacker: colorName(lang, 1),
                            victim: colorName(lang, 0),
                        }),
                        countdownText: tr(lang, 'saveAutoCaptureIn', { s: String(sec) }),
                        rtl,
                        borderColor: 0x00ff66,
                        titleColor: 0x00ff66,
                        backdropAlpha: 0.86,
                        maxWidth: 480,
                        buttonLayout: 'responsive',
                        buttons: [
                            { id: 'save', icon: adMode ? '🎬' : '🛡️', label: tr(lang, adMode ? 'saveTokenBtnAd' : 'saveTokenBtnFree'), variant: 'primary', onClick: handleClose },
                            { id: 'capture', label: tr(lang, 'saveAcceptCapture'), variant: 'secondary', onClick: handleClose },
                        ],
                    });
                }
            };

            runWithDevUiScaleFallback(
                `standalonePopup.${kind}.show`,
                () => {
                    showForKind();
                },
                { stepId: `standalone.${kind}`, language: lang },
            );
            finishDevWatchdog('popup_open');
            if (kind === 'save_token_ad' || kind === 'save_token_free') {
                cdInterval = window.setInterval(() => {
                    sec = Math.max(0, sec - 1);
                    if (sec <= 0) {
                        onCloseRef.current();
                        return;
                    }
                    popup?.updateCountdown(tr(lang, 'saveAutoCaptureIn', { s: String(sec) }));
                }, 1000);
            }

            let fontsDone = false;
            const onResize = () => {
                if (cancelled || !host || !app?.renderer) return;
                if (getDevRecordingMode().active) {
                    recSurface?.syncLayout();
                    return;
                }
                const r = host.getBoundingClientRect();
                if (r.width > 0 && r.height > 0) {
                    const rw = Math.round(r.width);
                    const rh = Math.round(r.height);
                    if (app.screen.width !== rw || app.screen.height !== rh) {
                        app.renderer.resize(rw, rh);
                    }
                    runWithDevUiScaleFallback(
                        `standalonePopup.${kind}.resize`,
                        () => {
                            popup?.resize();
                        },
                        { stepId: `standalone.${kind}`, language: lang },
                    );
                }
            };
            const rafResize = window.requestAnimationFrame(onResize);
            const tResize = window.setTimeout(onResize, 60);
            try {
                void document.fonts?.ready?.then(() => {
                    if (!cancelled && !fontsDone) onResize();
                });
            } catch {}
            window.addEventListener('resize', onResize);
            cleanupResize = () => {
                fontsDone = true;
                window.cancelAnimationFrame(rafResize);
                window.clearTimeout(tResize);
                window.removeEventListener('resize', onResize);
            };
        })();

        return () => {
            cancelled = true;
            unsubHowToCard();
            unsubHowToAutoPlay();
            unsubHowToResume();
            try { recSurface?.destroy(); } catch {}
            if (import.meta.env.DEV && (window as any).__devHowTo === howTo) {
                delete (window as any).__devHowTo;
            }
            cleanupResize?.();
            if (rafId) window.cancelAnimationFrame(rafId);
            if (cdInterval !== null) window.clearInterval(cdInterval);
            try { app?.stop(); } catch {}
            try { notices?.destroy(); } catch {}
            try { howTo?.destroy(); } catch {}
            try { popup?.destroy(); } catch {}
            try { layer?.destroy({ children: true }); } catch {}
            try { app?.destroy({ removeView: true, releaseGlobalResources: false }, { children: false }); } catch {}
        };
    }, [kind, lang, isModal]);

    return (
        <div
            className={isModal ? 'fixed inset-0 z-[75]' : 'fixed inset-0 z-[55] pointer-events-none'}
            style={isModal ? { touchAction: 'none', overscrollBehavior: 'none' } : undefined}
        >
            <div
                ref={hostRef}
                className={isModal ? 'w-full h-full' : 'w-full h-full pointer-events-none'}
                style={isModal ? { touchAction: 'none', overscrollBehavior: 'none' } : undefined}
            />
        </div>
    );
}

/** Pure non-mutating sample previews for every React popup / overlay / modal */
function SampleReactPopupStage({
    id,
    lang,
    onClose,
}: {
    id: ReactSamplePopupId;
    lang: string;
    onClose: () => void;
}) {
    const rtl = isRtlLang(lang);
    const dir = rtl ? 'rtl' : 'ltr';
    useEffect(() => {
        finishDevWatchdog('popup_open');
    }, [id]);

    if (id === 'lucky_board' || id === 'penalty_board' || id === 'info_board') {
        const isPen = id === 'penalty_board';
        const isLucky = id === 'lucky_board';
        return (
            <div
                className="fixed inset-0 z-[75] flex items-center justify-center bg-[#02070A]/65 backdrop-blur-xs p-4"
                onClick={onClose}
            >
                <div
                    dir={dir}
                    onClick={(e) => e.stopPropagation()}
                    className={`frost-box pop rounded-3xl border-2 p-5 text-center max-w-sm w-full ${
                        isPen
                            ? '!border-[#ff1e42]/75 shadow-[0_8px_32px_rgba(255,30,66,0.4)]'
                            : isLucky
                            ? '!border-[#ffb703]/75 shadow-[0_8px_32px_rgba(255,183,3,0.35)]'
                            : '!border-[#0297DE]/75 shadow-[0_8px_32px_rgba(2,151,222,0.35)]'
                    }`}
                >
                    <div
                        className="font-black text-2xl"
                        style={{ color: isPen ? '#ff1e42' : isLucky ? '#ffb703' : '#38bdf8' }}
                    >
                        {isPen
                            ? `🚨 ⚠️ ${tr(lang, 'penT')} ⚠️ 🚨`
                            : isLucky
                            ? `✨7 ${tr(lang, 'luckyT')}`
                            : 'PASSED'}
                    </div>
                    <div className="text-sm font-bold text-[#f8fafc] mt-2">
                        {isPen
                            ? tr(lang, 'penS', { n: colorName(lang, 0) })
                            : isLucky
                            ? tr(lang, 'luckyS')
                            : `${colorName(lang, 1)} passed the turn!`}
                    </div>
                    {isPen && (
                        <div className="inline-block rounded-full bg-[#ff1e42]/20 border border-[#ff1e42]/55 text-[#ff8866] font-bold px-3 py-1 text-xs mt-2">
                            ⚠️ Missed mandatory capture! Token(s) sent back to Base!
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn-sec-blue mt-4 px-6 py-2 rounded-xl font-bold text-sm cursor-pointer"
                    >
                        {tr(lang, 'ok')}
                    </button>
                </div>
            </div>
        );
    }

    if (id === 'live_voice' || id === 'autoplay_voice' || id === 'floating_chat' || id === 'voice_recording_pill') {
        return (
            <div
                className="fixed inset-0 z-[75] flex flex-col items-center justify-center bg-[#02070A]/70 backdrop-blur-xs p-4 gap-4"
                onClick={onClose}
            >
                <div onClick={(e) => e.stopPropagation()} className="max-w-md w-full flex flex-col items-center gap-3">
                    {id === 'live_voice' && (
                        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#02070A]/95 border border-[#00ff66]/70 text-[#00ff66] text-xs font-black shadow-lg">
                            <span className="w-2 h-2 rounded-full bg-[#00ff66] animate-ping" />
                            <span>🔊 {colorName(lang, 1)} (Sample Voice Note)</span>
                        </div>
                    )}
                    {id === 'autoplay_voice' && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-full bg-[#00ff66] text-[#02070A] font-black text-xs shadow-xl border border-white/40 flex items-center gap-1.5 cursor-pointer"
                        >
                            <span>🔊</span>
                            <span>Tap to hear: Green voice note (Sample)</span>
                        </button>
                    )}
                    {id === 'floating_chat' && (
                        <div className="frost-box px-4 py-2.5 rounded-2xl flex items-center gap-3 text-[#f8fafc]">
                            <span className="text-2xl">🦁</span>
                            <div>
                                <div className="text-[10px] uppercase font-bold text-[#38bdf8]">Green</div>
                                <div className="text-sm font-extrabold">🔥 Nice roll!</div>
                            </div>
                        </div>
                    )}
                    {id === 'voice_recording_pill' && (
                        <div className="px-3.5 py-2 rounded-full bg-[#02070A]/95 border border-[#ff1e42] text-[#f8fafc] shadow-xl flex items-center gap-2 text-xs">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#ff1e42] animate-ping" />
                            <span className="font-mono font-black text-[#ff8866]">2.4s / 6.5s</span>
                            <div className="w-12 h-2 bg-[#05121d] rounded-full overflow-hidden border border-[#0297DE]/30">
                                <div className="h-full bg-[#00ff66] w-2/3" />
                            </div>
                            <span className="text-slate-300 font-black">✕</span>
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn-sec-blue px-4 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                    >
                        Close Preview (Zero State Change)
                    </button>
                </div>
            </div>
        );
    }

    if (id === 'wish_action' || id === 'whisper_composer' || id === 'quick_chat' || id === 'nameplate_overlay' || id === 'token_spotlight' || id === 'victory_banner' || id === 'post_game_summary' || id === 'ad_overlay' || id === 'ad_banner' || id === 'clear_data_confirm') {
        const titles: Record<string, string> = {
            wish_action: '✨ Lucky Wish Action Prompt (Sample)',
            whisper_composer: '🤫 Private Voice Whisper (Sample)',
            quick_chat: '💬 Quick Banter & Reactions (Sample)',
            nameplate_overlay: '🏷️ Nameplate Badges Overlay (Sample)',
            token_spotlight: '✨ Token Spotlight Overlay (Sample)',
            victory_banner: '🏆 Victory Celebration Banner (Sample)',
            post_game_summary: '📊 Post-Game Summary (Sample)',
            ad_overlay: '🎬 Full-Screen Ad Session (Sample)',
            ad_banner: '📢 In-Game Ad Banner (Sample)',
            clear_data_confirm: '🧹 Clear Saved Data Confirmation (Sample)',
        };
        const descriptions: Record<string, string> = {
            wish_action: 'Wish (6, 6) ready on your next roll — Set, Change, or Roll Wish (4-roll cooldown • 1x per match). Preview only; does not consume Wish or show real ads.',
            whisper_composer: 'Select online human opponent seats to record a transparent/hidden private whisper (max 5.5s, RAM-only). Preview only.',
            quick_chat: 'Emoji reaction grid, quick phrases, voice/chat feed, and custom message composer. Preview only.',
            nameplate_overlay: 'Per-seat floating reaction burst, muted 🔇 / blocked 🚫 / speaking 🔊 indicators, and tap-to-open profile controls.',
            token_spotlight: 'Full-screen token spotlight canvas banner displayed when a piece reaches Centre Home (Gul). Preview only.',
            victory_banner: 'Winner victory fireworks header, Casual standings table (1st–4th progress & captures), and Continue to Summary CTA.',
            post_game_summary: 'Leaderboard table, match duration, adaptive AI summary, Rematch and Back to Menu actions. Preview only.',
            ad_overlay: 'Sample Rewarded / Sponsored Break interstitial stage with 5s timer bar and Cancel/Skip button (no ad SDK triggered).',
            ad_banner: 'Top/landscape "Advertisements" host container shown only when an external banner ad is loaded.',
            clear_data_confirm: 'Confirmation modal offering "Clear Non-AI Data Only" vs "Delete Everything (Reset AI)" without altering localStorage.',
        };
        return (
            <Modal title={titles[id]} onClose={onClose} slim>
                <div className="flex flex-col gap-3 p-1 text-center">
                    <div className="frost-card rounded-xl p-3 text-xs text-slate-200 leading-relaxed">
                        {descriptions[id]}
                    </div>
                    {id === 'ad_banner' && (
                        <div className="rounded-xl border border-[#0297DE]/50 bg-[#02070A] p-3 flex flex-col items-center gap-1">
                            <span className="text-[9px] font-bold tracking-wider uppercase text-slate-300">
                                Advertisements
                            </span>
                            <div className="text-xs font-bold text-[#38bdf8] py-2">
                                [Sample 320×50 Ad Banner Slot]
                            </div>
                        </div>
                    )}
                    {id === 'clear_data_confirm' && (
                        <div className="flex flex-col gap-2">
                            <button type="button" onClick={onClose} className="btn-sec-blue w-full py-2 rounded-xl text-xs cursor-pointer">
                                Clear Non-AI Data Only (Keep AI)
                            </button>
                            <button type="button" onClick={onClose} className="w-full py-2 rounded-xl bg-[#ff1e42]/80 text-white font-black text-xs cursor-pointer">
                                Delete Everything (Sample Only)
                            </button>
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn-cta-orange w-full py-2 rounded-xl text-xs font-black cursor-pointer"
                    >
                        Close Preview (Zero State Change)
                    </button>
                </div>
            </Modal>
        );
    }

    if (id === 'demo_menu') {
        return <DemoMenuModal onClose={onClose} sampleOnly />;
    }

    const modalSummaries: Record<string, { title: string; body: string }> = {
        tournament_modal: { title: `🏆 ${tr(lang, 'tour')} (Sample)`, body: `${tr(lang, 'soon')} Local Pass & Play and Online Arena matches are available now.` },
        mic_modal: { title: `🎤 ${tr(lang, 'micModalTitle')} (Sample)`, body: 'Microphone status, permissions guide, and test audio level bar for Push-to-Talk Voice Notes.' },
        wish_picker: { title: '✨ Lucky Wish Number Picker (Sample)', body: 'Pick two dice values (1–6, 1–6) for your once-per-match Lucky Wish (4-roll delay).' },
        profile_report: { title: '👤 Player Profile, Mute, Block & Report (Sample)', body: 'Mute AI/voice, block seat, or submit a moderation report without affecting real seats.' },
        multiplayer_lobby: { title: `🌐 ${tr(lang, 'arenaTitle')} (Sample)`, body: 'Create room, join by room code, choose seats/bots, transparent/hidden whisper mode, and start online match.' },
    };
    const info = modalSummaries[id] ?? { title: id, body: 'Sample Popup Preview' };
    return (
        <Modal title={info.title} onClose={onClose} slim>
            <div className="flex flex-col gap-3 p-1 text-center">
                <p className="text-xs text-slate-200 leading-relaxed frost-card rounded-xl p-3">{info.body}</p>
                <button
                    type="button"
                    onClick={onClose}
                    className="btn-cta-orange w-full py-2 rounded-xl text-xs font-black cursor-pointer"
                >
                    Close Preview (Zero State Change)
                </button>
            </div>
        </Modal>
    );
}

interface DevScriptRunState {
    running: boolean;
    scriptName: string;
    langCode: string;
    langIndex: number;
    langTotal: number;
    stepIndex: number;
    stepTotal: number;
    statusText: string;
    error: string | null;
}

const IDLE_SCRIPT_RUN: DevScriptRunState = {
    running: false,
    scriptName: '',
    langCode: '',
    langIndex: 0,
    langTotal: 0,
    stepIndex: 0,
    stepTotal: 0,
    statusText: '',
    error: null,
};

/** Developer-only "Popup Test" button, collapsible recording edge control panel, & Recording Script tool (import.meta.env.DEV only). */
export function DevPopupTestMenu({ landscape, isPlaying }: { landscape: boolean; isPlaying: boolean }) {
    const lang = useStore((s) => s.settings.lang);
    const phase = useStore((s) => s.phase);
    const modal = useStore((s) => s.modal);
    const [menuOpen, setMenuOpen] = useState(false);
    const [menuTab, setMenuTab] = useState<'popups' | 'script' | 'qa'>('popups');
    const [reactPreviewId, setReactPreviewId] = useState<ReactSamplePopupId | null>(null);
    const [standalonePixiKind, setStandalonePixiKind] = useState<DevPixiPopupTestKind | null>(null);
    const [scenePixiKind, setScenePixiKind] = useState<DevPixiPopupTestKind | null>(() => getDevPixiPopupTest());
    const [cardIdx, setCardIdx] = useState<number>(() => getDevHowToCardIndex());
    const [cardInput, setCardInput] = useState<string>(() => String(getDevHowToCardIndex() + 1));
    const [tourStepIdx, setTourStepIdx] = useState<number>(() => getDevSettingsTourStep());
    const [tourStepInput, setTourStepInput] = useState<string>(() => String(getDevSettingsTourStep() + 1));
    const [activeDemoLesson, setActiveDemoLesson] = useState<ActiveDemoLessonLaunch | null>(() => getActiveDemoLesson());
    const [demoStepIdx, setDemoStepIdx] = useState<number>(() => getDevDemoLessonStep());
    const [jumpDemoId, setJumpDemoId] = useState<ActiveDemoLessonId>('howto_basics');
    const [jumpDemoStepInput, setJumpDemoStepInput] = useState<string>('1');
    const [demoPreviewLang, setDemoPreviewLangState] = useState<string | null>(() => getDemoPreviewLang());
    const [autoPlayState, setAutoPlayState] = useState(() => getDevHowToAutoPlay());
    const [autoPlayMode, setAutoPlayMode] = useState<DevHowToAutoPlayMode>(() => getDevHowToAutoPlayMode());
    const [devRecording, setDevRecording] = useState(() => getDevRecordingMode().active);
    const [recordPresetId, setRecordPresetId] = useState<DevRecordPresetId>(() => getDevRecordPresetId());
    const [perfMode, setPerfMode] = useState<DevPixiPerfMode>(() => getDevPixiPerfMode());
    const [uiScaleSetting, setUiScaleSetting] = useState<DevUiScaleSetting>(() => getDevUiScaleSetting());
    const [effectiveUiScale, setEffectiveUiScale] = useState<DevEffectiveUiScaleInfo>(() => getDevEffectiveUiScale());
    const [coachVoice, setCoachVoice] = useState<CoachVoiceSetting>(() => getCoachVoiceSetting());
    const [voiceTestStatus, setVoiceTestStatus] = useState<string>('');
    const voiceTestIdxRef = useRef<number>(0);
    const [recorderState, setRecorderState] = useState<DevRecorderStateSnapshot>(() => {
        const b = getDevRecorderBridge();
        return b
            ? b.getState()
            : {
                  recording: false,
                  benchmarking: null,
                  elapsedSec: 0,
                  presetId: getDevRecordPresetId(),
                  slowWarning: null,
                  errorMsg: null,
              };
    });

    // Corner Dev Control panel state (collapsible in corner above all popups/modals)
    const [panelCollapsed, setPanelCollapsed] = useState(true);
    const [panelEdgeRight, setPanelEdgeRight] = useState(false);
    const [panelPopupFilter, setPanelPopupFilter] = useState<'pixi' | 'all'>('pixi');
    const [watchdogAlert, setWatchdogAlert] = useState<DevWatchdogAlert | null>(() => getDevWatchdogAlert());
    const [debugCopied, setDebugCopied] = useState(false);
    const copyResetTimerRef = useRef<number>(0);

    // Recording script editor & batch runner state
    const [selectedScriptId, setSelectedScriptId] = useState<string>(PRESET_RECORDING_SCRIPTS[0].id);
    const [scriptName, setScriptName] = useState<string>(PRESET_RECORDING_SCRIPTS[0].name);
    const [scriptSteps, setScriptSteps] = useState<DevRecordingStep[]>(() =>
        cloneScriptSteps(PRESET_RECORDING_SCRIPTS[0].steps),
    );
    const [recordAllLanguages, setRecordAllLanguages] = useState(false);
    const [scriptRun, setScriptRun] = useState<DevScriptRunState>(IDLE_SCRIPT_RUN);
    const scriptRunTokenRef = useRef(0);
    const scriptRunningRef = useRef(false);
    const standaloneKindRef = useRef<DevPixiPopupTestKind | null>(standalonePixiKind);
    standaloneKindRef.current = standalonePixiKind;
    const phaseRef = useRef(phase);
    phaseRef.current = phase;
    const scriptStartPhaseRef = useRef<string | null>(null);

    // Lesson QA batch runner state (dev-only, isolated sandbox, no recording or audio)
    const [qaProgress, setQaProgress] = useState<QaRunProgress | null>(null);
    const [qaResults, setQaResults] = useState<QaRunResult[]>([]);
    const [qaRunLangs, setQaRunLangs] = useState<string[]>([]);
    const [qaTourPreviewLang, setQaTourPreviewLang] = useState<string | null>(null);
    const qaAbortRef = useRef<AbortController | null>(null);
    const qaDemoLangRef = useRef<string | null>(null);

    useEffect(() => {
        return () => {
            qaAbortRef.current?.abort();
        };
    }, []);

    const activeLang = activeDemoLesson ? demoPreviewLang || lang : lang;
    const cards = buildHowToPlayCards(activeLang);
    const totalCards = cards.length;
    const clampedInputCard = Math.max(1, Math.min(totalCards, Math.round(Number(cardInput) || 1)));
    const totalTourSteps = SETTINGS_REGISTRY.length;
    const clampedInputTourStep = Math.max(1, Math.min(totalTourSteps, Math.round(Number(tourStepInput) || 1)));
    const jumpDemoTotalSteps = ACTIVE_DEMO_LESSONS[jumpDemoId].steps.length;
    const clampedJumpDemoStep = Math.max(1, Math.min(jumpDemoTotalSteps, Math.round(Number(jumpDemoStepInput) || 1)));
    const activeDemoDef = activeDemoLesson ? ACTIVE_DEMO_LESSONS[activeDemoLesson.lessonId] : null;
    const demoTotalSteps = activeDemoDef ? activeDemoDef.steps.length : 0;

    useEffect(() => {
        return subscribeDevRecordingMode(() => {
            setDevRecording(getDevRecordingMode().active);
        });
    }, []);

    useEffect(() => {
        return subscribeDevRecordPresetId(() => {
            setRecordPresetId(getDevRecordPresetId());
        });
    }, []);

    useEffect(() => {
        return subscribeDevPixiPerfMode(() => {
            setPerfMode(getDevPixiPerfMode());
        });
    }, []);

    useEffect(() => {
        return subscribeDevUiScaleSetting(() => {
            setUiScaleSetting(getDevUiScaleSetting());
        });
    }, []);

    useEffect(() => {
        return subscribeCoachVoiceSetting(() => {
            setCoachVoice(getCoachVoiceSetting());
        });
    }, []);

    useEffect(() => {
        const syncEff = () => setEffectiveUiScale(getDevEffectiveUiScale());
        syncEff();
        const u1 = subscribeDevEffectiveUiScale(syncEff);
        const u2 = subscribeDevRecordingMode(syncEff);
        return () => {
            u1();
            u2();
        };
    }, []);

    useEffect(() => {
        const sync = () => {
            const b = getDevRecorderBridge();
            if (b) {
                setRecorderState(b.getState());
            } else {
                setRecorderState((prev) => ({
                    ...prev,
                    recording: false,
                    elapsedSec: 0,
                    presetId: getDevRecordPresetId(),
                }));
            }
        };
        sync();
        return subscribeDevRecorderState(sync);
    }, []);

    useEffect(() => {
        return subscribeDevPixiPopupTest(() => {
            setScenePixiKind(getDevPixiPopupTest());
        });
    }, []);

    useEffect(() => {
        return subscribeDevHowToCardIndex(() => {
            const idx = getDevHowToCardIndex();
            setCardIdx(idx);
            setCardInput(String(idx + 1));
        });
    }, []);

    useEffect(() => {
        return subscribeDevSettingsTourStep(() => {
            const idx = getDevSettingsTourStep();
            setTourStepIdx(idx);
            setTourStepInput(String(idx + 1));
        });
    }, []);

    useEffect(() => {
        return subscribeDevHowToAutoPlay(() => {
            setAutoPlayState(getDevHowToAutoPlay());
        });
    }, []);

    useEffect(() => {
        installDevConsoleErrorCapture();
        registerDevDiagnosticsLanguageResolver(() => getDemoPreviewLang() || store.get().settings.lang || 'en');
        setWatchdogAlert(getDevWatchdogAlert());
        return subscribeDevWatchdogAlert(() => {
            setWatchdogAlert(getDevWatchdogAlert());
        });
    }, []);

    useEffect(() => {
        setActiveDemoLesson(getActiveDemoLesson());
        return subscribeActiveDemoLesson(() => {
            setActiveDemoLesson(getActiveDemoLesson());
        });
    }, []);

    useEffect(() => {
        return subscribeDevDemoLessonStep(() => {
            const idx = getDevDemoLessonStep();
            setDemoStepIdx(idx);
            if (getActiveDemoLesson()) {
                setJumpDemoStepInput(String(idx + 1));
            }
        });
    }, []);

    useEffect(() => {
        return subscribeDemoMode(() => {
            setDemoPreviewLangState(getDemoPreviewLang());
        });
    }, []);

    useEffect(() => {
        return () => {
            if (copyResetTimerRef.current) {
                window.clearTimeout(copyResetTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        return subscribeDevHowToAutoPlayMode(() => {
            setAutoPlayMode(getDevHowToAutoPlayMode());
        });
    }, []);

    // If match ends / changes phase while script was running from another phase, clean up safely
    useEffect(() => {
        if (phase !== 'playing' && getDevPixiPopupTest()) {
            setDevPixiPopupTest(null);
        }
        if (phase === 'playing' && standalonePixiKind) {
            setStandalonePixiKind(null);
        }
        if (scriptRunningRef.current && scriptStartPhaseRef.current && phase !== scriptStartPhaseRef.current) {
            scriptRunTokenRef.current++;
            scriptRunningRef.current = false;
            scriptStartPhaseRef.current = null;
            setScriptRun(IDLE_SCRIPT_RUN);
        }
    }, [phase, standalonePixiKind]);

    const closeAllPreviews = () => {
        finishDevWatchdog('popup_open');
        finishDevWatchdog('lesson_step');
        setDevAutoPlayHold(false);
        setDevLessonReady(null);
        setDevSettingsTourEndStep(null);
        setDevDemoLessonEndStep(null);
        setDevHowToAutoPlay({ enabled: false });
        setDevPixiPopupTest(null);
        setStandalonePixiKind(null);
        setReactPreviewId(null);
        closeDemoLesson();
    };

    const startDemoLessonFromStep = (
        lessonId: ActiveDemoLessonId,
        stepOneBased: number,
        autoPlayEnabled = true,
    ) => {
        const def = ACTIVE_DEMO_LESSONS[lessonId];
        const total = def.steps.length;
        const clamped = Math.max(1, Math.min(total, Math.round(Number.isFinite(stepOneBased) ? stepOneBased : 1)));
        const devKind =
            DEMO_LESSON_JUMP_OPTIONS.find((o) => o.id === lessonId)?.devKind ?? 'demo_howto_basics';
        setMenuOpen(false);
        setReactPreviewId(null);
        setStandalonePixiKind(null);
        setDevPixiPopupTest(null);
        setJumpDemoId(lessonId);
        setJumpDemoStepInput(String(clamped));
        beginDevWatchdog('popup_open', {
            stepId: def.steps[clamped - 1]?.id || lessonId,
            language: getDemoPreviewLang() || store.get().settings.lang || 'en',
        });
        setDevLessonReady(null);
        setDevSettingsTourEndStep(null);
        setDevDemoLessonEndStep(null);
        setDevDemoLessonStep(clamped - 1);
        setDevHowToAutoPlay({ enabled: autoPlayEnabled, speed: autoPlayState.speed, restart: true });
        openDemoLesson({
            lessonId,
            startStep: clamped - 1,
            autoPlay: autoPlayEnabled,
            devKind,
        });
    };

    const startAutoPlayFromCard = (cardOneBased: number, speedOverride?: DevHowToAutoPlaySpeed) => {
        const clampedOneBased = Math.max(
            1,
            Math.min(totalCards, Math.round(Number.isFinite(cardOneBased) ? cardOneBased : 1)),
        );
        const speed = speedOverride ?? autoPlayState.speed;
        closeDemoLesson();
        setMenuOpen(false);
        setReactPreviewId(null);
        setCardInput(String(clampedOneBased));
        beginDevWatchdog('popup_open', {
            stepId: `howto.card.${clampedOneBased}`,
            language: store.get().settings.lang || 'en',
        });
        setDevHowToCardIndex(clampedOneBased - 1);
        setDevHowToAutoPlay({ enabled: true, speed, restart: true });
        if (phase === 'playing') {
            setStandalonePixiKind(null);
            setDevPixiPopupTest('howto_modal');
        } else {
            setDevPixiPopupTest(null);
            setStandalonePixiKind('howto_modal');
        }
    };

    const jumpToCardNumber = (cardOneBased: number, openIfClosed: boolean) => {
        if (!Number.isFinite(cardOneBased)) return;
        const clampedOneBased = Math.max(1, Math.min(totalCards, Math.round(cardOneBased)));
        const zeroBased = clampedOneBased - 1;
        setCardInput(String(clampedOneBased));
        setDevHowToCardIndex(zeroBased);
        if (openIfClosed) {
            closeDemoLesson();
            setMenuOpen(false);
            setReactPreviewId(null);
            beginDevWatchdog('popup_open', {
                stepId: `howto.card.${clampedOneBased}`,
                language: store.get().settings.lang || 'en',
            });
            if (phase === 'playing') {
                setStandalonePixiKind(null);
                setDevPixiPopupTest('howto_modal');
            } else {
                setDevPixiPopupTest(null);
                setStandalonePixiKind('howto_modal');
            }
        }
    };

    const startSettingsTourFromStep = (stepOneBased: number, autoPlayEnabled = true) => {
        const clamped = Math.max(1, Math.min(totalTourSteps, Math.round(Number.isFinite(stepOneBased) ? stepOneBased : 1)));
        closeDemoLesson();
        setMenuOpen(false);
        setReactPreviewId(null);
        setTourStepInput(String(clamped));
        beginDevWatchdog('popup_open', {
            stepId: SETTINGS_REGISTRY[clamped - 1]?.id || `tour.${clamped}`,
            language: store.get().settings.lang || 'en',
        });
        setDevSettingsTourEndStep(null);
        setDevSettingsTourStep(clamped - 1);
        setDevHowToAutoPlay({ enabled: autoPlayEnabled, speed: autoPlayState.speed, restart: true });
        if (phase === 'playing') {
            setStandalonePixiKind(null);
            setDevPixiPopupTest('settings_tour');
        } else {
            setDevPixiPopupTest(null);
            setStandalonePixiKind('settings_tour');
        }
    };

    const stopLessonQaChecks = () => {
        qaAbortRef.current?.abort();
    };

    const runLessonQaChecks = (mode: QaLangMode) => {
        if (qaProgress?.running || devRecording || scriptRun.running) return;
        const langsToRun = mode === 'all20' ? LANGS.map((l) => l.code) : [activeLang];
        const tasks = buildQaStepTasks();
        const ac = new AbortController();
        qaAbortRef.current = ac;
        qaDemoLangRef.current = null;
        clearDevLessonQaProbes();
        setQaResults([]);
        setQaRunLangs(langsToRun);
        setReactPreviewId(null);
        setDevPixiPopupTest(null);

        const driver: QaBatchDriver = {
            getSnapshotState() {
                return {
                    phase: store.get().phase,
                    lang: store.get().settings.lang || 'en',
                    demoPreviewLang: getDemoPreviewLang(),
                    uiScaleSetting: getDevUiScaleSetting(),
                    hadModal: store.get().modal ?? null,
                };
            },
            setUiScaleAuto() {
                setDevUiScaleSetting('auto');
            },
            setLanguage(targetLang: string) {
                setDemoPreviewLang(targetLang);
                setQaTourPreviewLang(targetLang);
            },
            openAndProbeStep(task: QaStepTask, targetLang: string, signal: AbortSignal) {
                return new Promise((resolve, reject) => {
                    if (signal.aborted) {
                        reject(new Error('ABORTED'));
                        return;
                    }
                    const stepStartedAt = Date.now();
                    let settled = false;
                    let unsub = () => {};
                    const cleanup = () => {
                        try { unsub(); } catch {}
                        signal.removeEventListener('abort', onAbort);
                    };
                    const onAbort = () => {
                        if (settled) return;
                        settled = true;
                        cleanup();
                        reject(new Error('ABORTED'));
                    };
                    const check = () => {
                        if (settled) return;
                        const p = getDevLessonQaProbe(task.lessonId, task.stepId);
                        if (
                            p &&
                            p.updatedAt >= stepStartedAt &&
                            (!p.lang || p.lang === targetLang)
                        ) {
                            settled = true;
                            cleanup();
                            resolve(p);
                        }
                    };
                    signal.addEventListener('abort', onAbort, { once: true });
                    unsub = subscribeDevLessonQaProbes(check);

                    if (task.lessonKind === 'demo_board') {
                        const lessonId = task.lessonId as ActiveDemoLessonId;
                        const devKind =
                            DEMO_LESSON_JUMP_OPTIONS.find((o) => o.id === lessonId)?.devKind ?? 'demo_howto_basics';
                        const curDemo = getActiveDemoLesson();
                        if (curDemo?.lessonId !== lessonId || qaDemoLangRef.current !== targetLang) {
                            qaDemoLangRef.current = targetLang;
                            setStandalonePixiKind(null);
                            setDevSettingsTourEndStep(null);
                            setDevDemoLessonEndStep(null);
                            setDevDemoLessonStep(task.stepIndex);
                            setDevHowToAutoPlay({ enabled: false });
                            openDemoLesson({
                                lessonId,
                                startStep: task.stepIndex,
                                autoPlay: false,
                                devKind,
                            });
                        } else {
                            setDevDemoLessonStep(task.stepIndex);
                        }
                    } else {
                        qaDemoLangRef.current = null;
                        closeDemoLesson();
                        setDevSettingsTourEndStep(null);
                        setDevHowToAutoPlay({ enabled: false });
                        if (standaloneKindRef.current !== 'settings_tour') {
                            setDevSettingsTourStep(task.stepIndex);
                            setStandalonePixiKind('settings_tour');
                        } else {
                            setDevSettingsTourStep(task.stepIndex);
                        }
                    }
                    check();
                });
            },
            restoreState(snapshot) {
                qaDemoLangRef.current = null;
                closeDemoLesson();
                setStandalonePixiKind(null);
                setQaTourPreviewLang(null);
                setDevHowToAutoPlay({ enabled: false });
                setDemoPreviewLang(snapshot.demoPreviewLang);
                setDevUiScaleSetting(snapshot.uiScaleSetting);
                if ((store.get().modal ?? null) !== snapshot.hadModal) {
                    store.patch({ modal: snapshot.hadModal as any });
                }
            },
        };

        void runQaBatch({
            driver,
            tasks,
            langs: langsToRun,
            signal: ac.signal,
            timeoutMs: QA_STEP_TIMEOUT_MS,
            onProgress: (p) => setQaProgress(p),
            onResult: (r) => setQaResults((prev) => [...prev, r]),
        }).finally(() => {
            if (qaAbortRef.current === ac) {
                qaAbortRef.current = null;
            }
        });
    };

    const openCatalogItem = (item: DevPopupCatalogItem, toggleCloseIfActive = false) => {
        if (!devRecording && !scriptRun.running) {
            setMenuOpen(false);
        }
        setReactPreviewId(null);
        if (item.pixiKind) {
            const demoId = demoLessonIdForKind(item.pixiKind);
            if (demoId) {
                const currentlyDemoSame = activeDemoLesson?.lessonId === demoId;
                if (toggleCloseIfActive && currentlyDemoSame) {
                    finishDevWatchdog('popup_open');
                    finishDevWatchdog('lesson_step');
                    setDevHowToAutoPlay({ enabled: false });
                    setDevDemoLessonEndStep(null);
                    closeDemoLesson();
                    return;
                }
                startDemoLessonFromStep(demoId, 1, true);
                return;
            }
            closeDemoLesson();
            const currentlySame =
                phase === 'playing' ? scenePixiKind === item.pixiKind : standalonePixiKind === item.pixiKind;
            if (toggleCloseIfActive && currentlySame) {
                finishDevWatchdog('popup_open');
                finishDevWatchdog('lesson_step');
                setDevHowToAutoPlay({ enabled: false });
                setDevSettingsTourEndStep(null);
                setDevPixiPopupTest(null);
                setStandalonePixiKind(null);
                return;
            }
            beginDevWatchdog('popup_open', {
                stepId:
                    item.pixiKind === 'settings_tour'
                        ? SETTINGS_REGISTRY[0]?.id || 'settings_tour'
                        : `popup.${item.pixiKind}`,
                language: store.get().settings.lang || 'en',
            });
            if (item.pixiKind === 'demo_play_all') {
                setDevSettingsTourEndStep(null);
                setDevDemoLessonEndStep(null);
                setDevDemoLessonStep(0);
                setDevHowToAutoPlay({ enabled: true, speed: autoPlayState.speed, restart: true });
                setDevPixiPopupTest(null);
                setStandalonePixiKind(null);
                openDemoLesson({
                    lessonId: 'howto_basics',
                    startStep: 0,
                    autoPlay: true,
                    devKind: 'demo_play_all',
                    playlistRange: FULL_PLAYLIST_RANGE,
                });
                return;
            }
            if (item.pixiKind === 'settings_tour') {
                setDevSettingsTourEndStep(null);
                setDevSettingsTourStep(0);
                setTourStepInput('1');
                setDevHowToAutoPlay({ enabled: true, speed: autoPlayState.speed, restart: true });
            } else if (
                item.pixiKind === 'howto_modal' ||
                item.pixiKind === 'history_modal' ||
                item.pixiKind === 'missions_modal' ||
                item.pixiKind === 'privacy_modal' ||
                item.pixiKind === 'settings_modal'
            ) {
                setDevHowToAutoPlay({ enabled: false });
                if (item.pixiKind === 'howto_modal') {
                    setDevHowToCardIndex(0);
                }
            }
            if (phase === 'playing') {
                setStandalonePixiKind(null);
                setDevPixiPopupTest(item.pixiKind);
            } else {
                setDevPixiPopupTest(null);
                setStandalonePixiKind(item.pixiKind);
            }
            return;
        }
        closeDemoLesson();
        setDevPixiPopupTest(null);
        setStandalonePixiKind(null);
        if (item.reactId) {
            if (toggleCloseIfActive && reactPreviewId === item.reactId) {
                finishDevWatchdog('popup_open');
                setReactPreviewId(null);
            } else {
                beginDevWatchdog('popup_open', {
                    stepId: `react.${item.reactId}`,
                    language: store.get().settings.lang || 'en',
                });
                setReactPreviewId(item.reactId);
            }
        }
    };

    const stopRecordingOrScript = () => {
        finishDevWatchdog('popup_open');
        finishDevWatchdog('lesson_step');
        finishDevWatchdog('recording_start');
        if (scriptRunningRef.current) {
            scriptRunTokenRef.current++;
            scriptRunningRef.current = false;
            setScriptRun((prev) => ({
                ...prev,
                running: false,
                statusText: 'Stopped',
            }));
        }
        const bridge = getDevRecorderBridge();
        if (bridge && bridge.getState().recording) {
            bridge.stopRecording({ userAction: true });
        }
    };

    const selectPresetScript = (presetId: string) => {
        const found = PRESET_RECORDING_SCRIPTS.find((p) => p.id === presetId);
        if (!found) return;
        setSelectedScriptId(found.id);
        setScriptName(found.name);
        setScriptSteps(cloneScriptSteps(found.steps));
    };

    const updateScriptStep = (stepId: string, patch: Partial<DevRecordingStep>) => {
        setScriptSteps((prev) =>
            prev.map((st) => (st.id === stepId ? { ...st, ...patch } : st)),
        );
    };

    const moveScriptStep = (idx: number, dir: -1 | 1) => {
        setScriptSteps((prev) => {
            const target = idx + dir;
            if (target < 0 || target >= prev.length) return prev;
            const copy = prev.slice();
            const [item] = copy.splice(idx, 1);
            copy.splice(target, 0, item);
            return copy;
        });
    };

    const removeScriptStep = (stepId: string) => {
        setScriptSteps((prev) => prev.filter((st) => st.id !== stepId));
    };

    const addScriptStep = () => {
        setScriptSteps((prev) => [
            ...prev,
            createRecordingStep({
                popup: 'pause',
                autoPlay: false,
                speed: 'normal',
                waitSec: 3,
                closeAfter: true,
            }),
        ]);
    };

    const runRecordingScript = async () => {
        if (scriptRunningRef.current || scriptSteps.length === 0) return;
        const bridge = getDevRecorderBridge();
        if (!bridge) {
            setScriptRun({
                ...IDLE_SCRIPT_RUN,
                error: 'Recorder bridge unavailable on this screen.',
            });
            return;
        }
        if (bridge.getState().recording || bridge.getState().benchmarking) {
            setScriptRun({
                ...IDLE_SCRIPT_RUN,
                error: 'Stop active recording/benchmark before running a script.',
            });
            return;
        }

        const useSceneOverlay = phaseRef.current === 'playing';
        scriptStartPhaseRef.current = phaseRef.current;
        const token = ++scriptRunTokenRef.current;
        scriptRunningRef.current = true;
        const isCancelled = () => token !== scriptRunTokenRef.current;

        const getActivePopupKind = (): DevPixiPopupTestKind | null => {
            const activeDemo = getActiveDemoLesson();
            if (activeDemo?.devKind) return activeDemo.devKind;
            return phaseRef.current === 'playing' ? getDevPixiPopupTest() : standaloneKindRef.current;
        };

        const setActivePopupKind = (kind: DevPixiPopupTestKind | null) => {
            const demoId = demoLessonIdForKind(kind);
            if (demoId) {
                setDevPixiPopupTest(null);
                setStandalonePixiKind(null);
                return;
            }
            closeDemoLesson();
            if (phaseRef.current === 'playing') {
                setStandalonePixiKind(null);
                setDevPixiPopupTest(kind);
            } else {
                setDevPixiPopupTest(null);
                setStandalonePixiKind(kind);
            }
        };

        const waitCancellable = (ms: number): Promise<boolean> => {
            if (ms <= 0) return Promise.resolve(!isCancelled());
            return new Promise<boolean>((resolve) => {
                const start = performance.now();
                const iv = window.setInterval(() => {
                    if (isCancelled()) {
                        window.clearInterval(iv);
                        resolve(false);
                    } else if (performance.now() - start >= ms) {
                        window.clearInterval(iv);
                        resolve(true);
                    }
                }, 60);
            });
        };

        const waitAutoPlayComplete = (expectedPopup: DevPixiPopupTestKind, isLesson: boolean): Promise<boolean> => {
            return new Promise<boolean>((resolve) => {
                let done = false;
                let sawPlaying = getDevHowToAutoPlayMode() === 'playing';
                const startedAt = performance.now();
                let iv = 0;
                const unsubs: Array<() => void> = [];

                const finish = (ok: boolean) => {
                    if (done) return;
                    done = true;
                    if (iv) window.clearInterval(iv);
                    unsubs.forEach((u) => u());
                    resolve(ok);
                };

                const check = () => {
                    if (done) return;
                    if (isCancelled()) {
                        finish(false);
                        return;
                    }
                    const modeNow = getDevHowToAutoPlayMode();
                    const activeKind = getActivePopupKind();
                    if (activeKind !== expectedPopup) {
                        finish(true);
                        return;
                    }
                    if (modeNow === 'playing') {
                        sawPlaying = true;
                        return;
                    }
                    if (modeNow === 'paused') {
                        return;
                    }
                    if (sawPlaying || wasDevLessonUserExitOrSkipRequested() || (!isLesson && performance.now() - startedAt > 900)) {
                        finish(true);
                    }
                };

                unsubs.push(subscribeDevHowToAutoPlayMode(check));
                unsubs.push(subscribeDevPixiPopupTest(check));
                unsubs.push(subscribeDevLessonReady(check));
                unsubs.push(subscribeActiveDemoLesson(check));
                iv = window.setInterval(check, 60);
                check();
            });
        };

        const isLessonKind = (kind: DevPixiPopupTestKind) =>
            kind === 'settings_tour' ||
            kind === 'howto_modal' ||
            kind === 'demo_play_all' ||
            demoLessonIdForKind(kind) !== null;

        const waitLessonReady = (expectedPopup: DevPixiPopupTestKind): Promise<boolean> => {
            return new Promise<boolean>((resolve) => {
                let settled = false;
                let unsub = () => {};
                let iv = 0;
                const startAt = performance.now();
                const cleanup = () => {
                    unsub();
                    if (iv) window.clearInterval(iv);
                };
                const finish = (ok: boolean) => {
                    if (settled) return;
                    settled = true;
                    cleanup();
                    if (!ok || isCancelled()) {
                        resolve(false);
                        return;
                    }
                    finishDevWatchdog('popup_open');
                    // Wait 2 rendered Pixi frames after layout reports ready before MediaRecorder starts
                    triggerDevRecordingRenderFrame();
                    window.requestAnimationFrame(() => {
                        if (isCancelled()) {
                            resolve(false);
                            return;
                        }
                        triggerDevRecordingRenderFrame();
                        window.requestAnimationFrame(() => {
                            triggerDevRecordingRenderFrame();
                            resolve(!isCancelled());
                        });
                    });
                };
                const check = () => {
                    if (isCancelled()) {
                        finish(false);
                    } else if (getDevLessonReady() === expectedPopup) {
                        finish(true);
                    } else if (performance.now() - startAt > 5600) {
                        finish(true);
                    }
                };
                unsub = subscribeDevLessonReady(check);
                iv = window.setInterval(check, 30);
                check();
            });
        };

        const openScriptStep = (step: DevRecordingStep, holdAutoTimer: boolean) => {
            const useAuto = Boolean(step.autoPlay && isAutoPlayablePixiPopup(step.popup));
            setDevAutoPlayHold(holdAutoTimer);
            const demoId = demoLessonIdForKind(step.popup);
            const demoTotal = demoId ? ACTIVE_DEMO_LESSONS[demoId].steps.length : 0;
            const demoStartIdx = demoId
                ? Math.max(0, Math.min(demoTotal - 1, (step.startStep ?? 1) - 1))
                : 0;
            const demoEndIdx =
                demoId && typeof step.endStep === 'number' && Number.isFinite(step.endStep)
                    ? Math.max(demoStartIdx, Math.min(demoTotal - 1, Math.round(step.endStep) - 1))
                    : null;
            const targetStepId =
                demoId
                    ? ACTIVE_DEMO_LESSONS[demoId].steps[demoStartIdx]?.id || step.popup
                    : step.popup === 'settings_tour'
                    ? SETTINGS_REGISTRY[Math.max(0, Math.min(totalTourSteps - 1, (step.startStep ?? 1) - 1))]?.id || 'settings_tour'
                    : step.popup === 'howto_modal'
                    ? `howto.card.${Math.max(1, Math.min(totalCards, step.startCard ?? 1))}`
                    : `popup.${step.popup}`;
            beginDevWatchdog('popup_open', {
                stepId: targetStepId,
                language: getDemoPreviewLang() || store.get().settings.lang || 'en',
            });
            if (isLessonKind(step.popup)) {
                setDevLessonReady(null);
            }
            if (step.popup === 'demo_play_all') {
                const partNum = typeof step.startCard === 'number' && step.startCard >= 1 && step.startCard <= 4
                    ? step.startCard
                    : null;
                const chunkSpec = partNum ? PLAY_ALL_CHUNKS.find((c) => c.part === partNum) : null;
                const range = chunkSpec ? chunkSpec.range : FULL_PLAYLIST_RANGE;
                setDevSettingsTourEndStep(null);
                setDevDemoLessonStep(range.startStep);
                setDevDemoLessonEndStep(null);
                setDevHowToAutoPlay({
                    enabled: useAuto,
                    speed: step.speed,
                    restart: useAuto,
                });
                setDevPixiPopupTest(null);
                setStandalonePixiKind(null);
                openDemoLesson({
                    lessonId: 'howto_basics',
                    startStep: range.startStep,
                    autoPlay: useAuto,
                    devKind: 'demo_play_all',
                    playlistRange: range,
                });
                return;
            }
            if (demoId) {
                setDevSettingsTourEndStep(null);
                setDevDemoLessonStep(demoStartIdx);
                setDevDemoLessonEndStep(demoEndIdx);
                setDevHowToAutoPlay({
                    enabled: useAuto,
                    speed: step.speed,
                    restart: useAuto,
                });
                setDevPixiPopupTest(null);
                setStandalonePixiKind(null);
                openDemoLesson({
                    lessonId: demoId,
                    startStep: demoStartIdx,
                    endStep: demoEndIdx ?? undefined,
                    autoPlay: useAuto,
                    devKind: step.popup,
                });
                return;
            }
            closeDemoLesson();
            setDevDemoLessonEndStep(null);
            if (step.popup === 'howto_modal') {
                setDevSettingsTourEndStep(null);
                setDevHowToCardIndex(Math.max(0, Math.min(totalCards - 1, (step.startCard ?? 1) - 1)));
            } else if (step.popup === 'settings_tour') {
                setDevSettingsTourStep(Math.max(0, Math.min(totalTourSteps - 1, (step.startStep ?? 1) - 1)));
                setDevSettingsTourEndStep(
                    typeof step.endStep === 'number' && Number.isFinite(step.endStep)
                        ? Math.max(0, Math.min(totalTourSteps - 1, Math.round(step.endStep) - 1))
                        : null,
                );
            } else {
                setDevSettingsTourEndStep(null);
            }
            setDevHowToAutoPlay({
                enabled: useAuto,
                speed: step.speed,
                restart: useAuto,
            });
            setActivePopupKind(step.popup);
        };

        const origLang = store.get().settings.lang || 'en';
        const presetMatch = PRESET_RECORDING_SCRIPTS.find(
            (p) => p.id === selectedScriptId && p.name.trim() === scriptName.trim(),
        );
        const scriptSlug = presetMatch ? presetMatch.slug : slugifyScriptName(scriptName);
        const targetLangs = recordAllLanguages ? LANGS.map((l) => l.code) : [origLang];
        const stepsSnapshot = cloneScriptSteps(scriptSteps);
        const firstStepIsLesson = stepsSnapshot.length > 0 && isLessonKind(stepsSnapshot[0].popup);
        const hasLessonStep = stepsSnapshot.some((s) => isLessonKind(s.popup));

        setMenuOpen(false);
        setReactPreviewId(null);
        setStandalonePixiKind(null);
        if (store.get().modal) {
            store.patch({ modal: null });
        }

        try {
            for (let li = 0; li < targetLangs.length; li++) {
                if (isCancelled()) break;
                const targetLang = targetLangs[li];
                const curLangNow = isDemo() ? getDemoPreviewLang() || store.get().settings.lang : store.get().settings.lang;
                if (curLangNow !== targetLang) {
                    setScriptRun({
                        running: true,
                        scriptName,
                        langCode: targetLang,
                        langIndex: li + 1,
                        langTotal: targetLangs.length,
                        stepIndex: 0,
                        stepTotal: stepsSnapshot.length,
                        statusText: `Switching language → ${targetLang}`,
                        error: null,
                    });
                    if (isDemo()) {
                        setDemoPreviewLang(targetLang);
                    } else {
                        updatePrefs({ language: targetLang });
                    }
                    if (!(await waitCancellable(350))) break;
                }

                // For lesson scripts (Settings Tour / How to Play), set recording canvas geometry FIRST,
                // open the lesson and wait 2 rendered frames with step 1 visible BEFORE starting MediaRecorder
                // so zero pre-lesson board frames appear in the recording.
                if (firstStepIsLesson) {
                    const firstStep = stepsSnapshot[0];
                    const vw = Math.max(1, window.visualViewport?.width || window.innerWidth || 1);
                    const vh = Math.max(1, window.visualViewport?.height || window.innerHeight || 1);
                    const curLandscape = vw >= vh;
                    const recPreset =
                        DEV_RECORD_PRESETS.find((p) => p.id === getDevRecordPresetId()) ?? DEV_RECORD_PRESETS[0];
                    setDevRecordingMode({
                        active: true,
                        width: recPreset.stageWidth(curLandscape),
                        height: recPreset.stageHeight(curLandscape),
                        resolution: recPreset.resolution,
                        landscape: curLandscape,
                    });
                    setScriptRun({
                        running: true,
                        scriptName,
                        langCode: targetLang,
                        langIndex: li + 1,
                        langTotal: targetLangs.length,
                        stepIndex: 1,
                        stepTotal: stepsSnapshot.length,
                        statusText: `Opening ${firstStep.popup} (${targetLang})...`,
                        error: null,
                    });
                    openScriptStep(firstStep, true);
                    if (!(await waitLessonReady(firstStep.popup)) || isCancelled()) break;
                } else if (!useSceneOverlay) {
                    // Opening first non-lesson step on Main Menu before attaching canvas recorder
                    openScriptStep(stepsSnapshot[0], false);
                    if (!(await waitCancellable(120)) || isCancelled()) break;
                }

                setScriptRun({
                    running: true,
                    scriptName,
                    langCode: targetLang,
                    langIndex: li + 1,
                    langTotal: targetLangs.length,
                    stepIndex: firstStepIsLesson ? 1 : 0,
                    stepTotal: stepsSnapshot.length,
                    statusText: `Starting recording (${targetLang})...`,
                    error: null,
                });

                const started = await bridge.startRecording({
                    filenameTag: `${scriptSlug}-${targetLang}`,
                    lessonMode: hasLessonStep,
                });
                if (!started || isCancelled()) {
                    setDevAutoPlayHold(false);
                    if (!started && !isCancelled()) {
                        setScriptRun((prev) => ({
                            ...prev,
                            running: false,
                            error: 'Failed to start recording',
                        }));
                    }
                    break;
                }
                if (firstStepIsLesson) {
                    setDevAutoPlayHold(false);
                }

                for (let si = 0; si < stepsSnapshot.length; si++) {
                    if (isCancelled()) break;
                    const step = stepsSnapshot[si];
                    const useAuto = Boolean(step.autoPlay && isAutoPlayablePixiPopup(step.popup));
                    const isLastStep = si === stepsSnapshot.length - 1;
                    setScriptRun({
                        running: true,
                        scriptName,
                        langCode: targetLang,
                        langIndex: li + 1,
                        langTotal: targetLangs.length,
                        stepIndex: si + 1,
                        stepTotal: stepsSnapshot.length,
                        statusText: `Step ${si + 1}/${stepsSnapshot.length}: ${step.popup}`,
                        error: null,
                    });

                    if (!(firstStepIsLesson && si === 0) && !( !useSceneOverlay && !firstStepIsLesson && si === 0)) {
                        openScriptStep(step, false);
                        if (isLessonKind(step.popup)) {
                            if (!(await waitLessonReady(step.popup))) break;
                        }
                    }

                    if (useAuto) {
                        if (!(await waitAutoPlayComplete(step.popup, isLessonKind(step.popup)))) break;
                    }
                    const stillOpen = getActivePopupKind() === step.popup;
                    if (stillOpen && step.waitSec > 0) {
                        if (!(await waitCancellable(Math.round(step.waitSec * 1000)))) break;
                    }
                    if (isLastStep) {
                        // Halt recording immediately right after the last step completes/closes so zero post-lesson board frames appear
                        await bridge.stopRecordingAndWait();
                    }
                    if (step.closeAfter) {
                        setDevHowToAutoPlay({ enabled: false });
                        setDevSettingsTourEndStep(null);
                        if (getActivePopupKind() !== null) {
                            setActivePopupKind(null);
                        }
                        if (!isLastStep && !isLessonKind(step.popup)) {
                            if (!(await waitCancellable(220))) break;
                        }
                    }
                }

                if (bridge.getState().recording) {
                    setScriptRun((prev) => ({
                        ...prev,
                        statusText: `Saving ${scriptSlug}-${targetLang}...`,
                    }));
                    await bridge.stopRecordingAndWait();
                }
                if (isCancelled()) break;

                if (li < targetLangs.length - 1) {
                    if (!(await waitCancellable(450))) break;
                }
            }
        } finally {
            scriptRunningRef.current = false;
            scriptStartPhaseRef.current = null;
            setDevAutoPlayHold(false);
            setDevLessonReady(null);
            setDevSettingsTourEndStep(null);
            setDevDemoLessonEndStep(null);
            closeDemoLesson();
            setDemoPreviewLang(null);
            if (recordAllLanguages && store.get().settings.lang !== origLang) {
                updatePrefs({ language: origLang });
            }
            setDevHowToAutoPlay({ enabled: false });
            setDevPixiPopupTest(null);
            setStandalonePixiKind(null);
            setScriptRun((prev) => ({
                ...IDLE_SCRIPT_RUN,
                error: prev.error,
            }));
        }
    };

    const demoLessonVisibleNow = Boolean(activeDemoLesson);
    const anyPreviewOpen = Boolean(scenePixiKind || standalonePixiKind || reactPreviewId || activeDemoLesson);
    const howToVisibleNow =
        scenePixiKind === 'howto_modal' || standalonePixiKind === 'howto_modal' || modal === 'howto';
    const settingsTourVisibleNow =
        scenePixiKind === 'settings_tour' || standalonePixiKind === 'settings_tour' || modal === 'settings_tour';
    const infoModalVisibleNow =
        scenePixiKind === 'history_modal' ||
        scenePixiKind === 'missions_modal' ||
        scenePixiKind === 'privacy_modal' ||
        scenePixiKind === 'settings_modal' ||
        standalonePixiKind === 'history_modal' ||
        standalonePixiKind === 'missions_modal' ||
        standalonePixiKind === 'privacy_modal' ||
        standalonePixiKind === 'settings_modal' ||
        settingsTourVisibleNow ||
        modal === 'history' ||
        modal === 'missions' ||
        modal === 'privacy' ||
        modal === 'settings';
    const showRecordingEdgePanel = Boolean(devRecording || recorderState.recording || scriptRun.running);

    // Keyboard shortcuts: S stops recording/script, R resumes paused auto-play
    const hotkeyRef = useRef({
        canStop: false,
        canResume: false,
        onStop: stopRecordingOrScript,
        onResume: triggerDevAutoPlayResume,
    });
    hotkeyRef.current = {
        canStop: Boolean(recorderState.recording || devRecording || scriptRunningRef.current),
        canResume: Boolean(autoPlayMode === 'paused' || howToVisibleNow || infoModalVisibleNow || demoLessonVisibleNow),
        onStop: stopRecordingOrScript,
        onResume: triggerDevAutoPlayResume,
    };

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
            const k = e.key.toLowerCase();
            if (k === 's' && hotkeyRef.current.canStop) {
                e.preventDefault();
                hotkeyRef.current.onStop();
            } else if (k === 'r' && hotkeyRef.current.canResume) {
                e.preventDefault();
                hotkeyRef.current.onResume();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const anyPopupOrModalOpen = Boolean(anyPreviewOpen || modal !== null);
    const activePreset =
        DEV_RECORD_PRESETS.find((p) => p.id === recordPresetId) ?? DEV_RECORD_PRESETS[0];
    const filteredEdgeCatalog =
        panelPopupFilter === 'pixi' ? POPUP_CATALOG.filter((item) => item.badge === 'PIXI') : POPUP_CATALOG;
    const activeScriptPreset =
        PRESET_RECORDING_SCRIPTS.find((p) => p.id === selectedScriptId) ?? PRESET_RECORDING_SCRIPTS[0];
    const isBusyRecOrScript = Boolean(devRecording || recorderState.recording || scriptRun.running);

    const handleCopyDebugInfo = () => {
        const currentPopupName =
            activeDemoLesson?.devKind ||
            scenePixiKind ||
            standalonePixiKind ||
            reactPreviewId ||
            (modal ? `modal:${modal}` : null);
        const snap = store.get();
        const stepIdNow = activeDemoDef
            ? activeDemoDef.steps[demoStepIdx]?.id || `${activeDemoDef.id}.${demoStepIdx + 1}`
            : settingsTourVisibleNow
            ? SETTINGS_REGISTRY[tourStepIdx]?.id || `tour.${tourStepIdx + 1}`
            : howToVisibleNow
            ? `howto.card.${cardIdx + 1}`
            : currentPopupName || 'none';
        const text = formatDevDebugInfoText({
            appState: {
                phase: snap.phase,
                modal: snap.modal,
                isPlaying,
                landscape,
                menuOpen,
                anyPreviewOpen,
                devRecording,
                recorderActive: recorderState.recording,
                recorderElapsedSec: recorderState.elapsedSec,
                scriptRunning: scriptRun.running,
                scriptName: scriptRun.running ? scriptRun.scriptName : null,
                scriptStep: scriptRun.running ? `${scriptRun.stepIndex}/${scriptRun.stepTotal}` : null,
                panelCollapsed,
            },
            currentPopup: currentPopupName,
            stepInfo: {
                stepId: stepIdNow,
                stepNumber: demoLessonVisibleNow ? demoStepIdx + 1 : tourStepIdx + 1,
                totalSteps: demoLessonVisibleNow ? demoTotalSteps : totalTourSteps,
                cardNumber: cardIdx + 1,
                totalCards,
                autoPlayMode,
            },
            language: activeLang,
            presetId: recordPresetId,
            landscape,
        });
        const markCopied = () => {
            setDebugCopied(true);
            if (copyResetTimerRef.current) window.clearTimeout(copyResetTimerRef.current);
            copyResetTimerRef.current = window.setTimeout(() => setDebugCopied(false), 2000);
        };
        if (navigator.clipboard?.writeText) {
            void navigator.clipboard.writeText(text).then(markCopied).catch(() => {
                try {
                    const ta = document.createElement('textarea');
                    ta.value = text;
                    ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;';
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    ta.remove();
                    markCopied();
                } catch {}
            });
        } else {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
                markCopied();
            } catch {}
        }
    };

    return (
        <>
            {/* Unified collapsible Dev Record & Script corner control (always above every Pixi popup, Coach lesson & DOM modal, never recorded inside canvas video) */}
            <div
                id="dev-recording-edge-panel"
                className={`pointer-events-auto fixed top-1.5 ${
                    panelEdgeRight ? 'right-1.5' : 'left-1.5'
                } z-[100] flex flex-col gap-1.5 rounded-xl border border-[#38bdf8]/50 bg-[#02070A]/82 backdrop-blur-sm text-[#f8fafc] shadow-2xl select-none transition-all ${
                    panelCollapsed
                        ? 'px-1.5 py-1 max-w-[calc(100vw-12px)]'
                        : 'p-2 w-[274px] sm:w-[296px] max-w-[calc(100vw-12px)] max-h-[calc(100dvh-14px)] overflow-y-auto'
                }`}
            >
                {/* Header Row: Collapse/Expand, Record this screen / Stop [S], Lang select, Presets/Flip */}
                <div className="flex flex-wrap items-center justify-between gap-1">
                    <div className="flex items-center gap-1 flex-wrap">
                        <button
                            type="button"
                            id="dev-rec-panel-collapse-btn"
                            onClick={() => setPanelCollapsed((v) => !v)}
                            title={panelCollapsed ? 'Expand Dev & Recording controls' : 'Collapse Dev & Recording controls'}
                            className="rounded-md border border-white/25 bg-[#05121d]/90 px-1.5 py-0.5 text-[10px] font-black text-slate-200 hover:border-[#38bdf8] cursor-pointer"
                        >
                            {panelCollapsed ? '▸ Rec' : '▾'}
                        </button>

                        {isBusyRecOrScript ? (
                            <button
                                type="button"
                                id="dev-rec-panel-stop-btn"
                                onClick={stopRecordingOrScript}
                                title="Stop recording [Shortcut: S]"
                                className="flex items-center gap-1 rounded-full border border-[#ff1e42] bg-[#ff1e42] px-2.5 py-0.5 text-[10px] font-black text-white shadow cursor-pointer animate-pulse"
                            >
                                <span>⏹</span>
                                <span>
                                    {recorderState.recording
                                        ? `Stop (${recorderState.elapsedSec}s) [S]`
                                        : 'Stop Script [S]'}
                                </span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                id="dev-record-test-btn"
                                disabled={!!recorderState.benchmarking}
                                onClick={() => {
                                    const b = getDevRecorderBridge();
                                    if (!b) return;
                                    void b.startRecording({
                                        lessonMode: Boolean(howToVisibleNow || settingsTourVisibleNow || demoLessonVisibleNow),
                                    });
                                }}
                                title={
                                    anyPopupOrModalOpen
                                        ? `Record currently open screen from its current frame (${activePreset.name})`
                                        : `Record canvas (${activePreset.name}: ${activePreset.describe(landscape)})`
                                }
                                className="flex items-center gap-1 rounded-full border border-[#38bdf8]/75 bg-[#05121d]/95 px-2 py-0.5 text-[10px] font-black text-[#38bdf8] hover:border-[#fc734d] hover:text-[#fc734d] cursor-pointer whitespace-nowrap"
                            >
                                <span>⏺</span>
                                <span>
                                    {recorderState.benchmarking
                                        ? recorderState.benchmarking
                                        : anyPopupOrModalOpen
                                        ? `Record this screen`
                                        : `Record (${activePreset.name})`}
                                </span>
                            </button>
                        )}

                        {autoPlayMode === 'paused' && (
                            <button
                                type="button"
                                onClick={() => triggerDevAutoPlayResume()}
                                title="Resume auto-play [Shortcut: R]"
                                className="rounded-full bg-[#00ff66] px-2 py-0.5 text-[10px] font-black text-[#02070A] cursor-pointer animate-pulse"
                            >
                                ▶ Resume [R]
                            </button>
                        )}

                        {anyPreviewOpen && !isBusyRecOrScript && (
                            <button
                                type="button"
                                onClick={closeAllPreviews}
                                title="Close sample preview"
                                className="rounded-full bg-[#ff1e42] px-1.5 py-0.5 text-[9px] font-black text-white cursor-pointer"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-1">
                        <select
                            id="dev-rec-panel-lang-select"
                            aria-label="Recording language"
                            value={activeLang}
                            onChange={(e) => {
                                if (isDemo()) {
                                    setDemoPreviewLang(e.target.value);
                                } else {
                                    updatePrefs({ language: e.target.value });
                                }
                            }}
                            className="max-w-[78px] rounded bg-[#05121d]/95 border border-[#ffb703]/55 px-1 py-0.5 text-[9px] font-bold text-[#fde68a] outline-none cursor-pointer"
                        >
                            {LANGS.map((l) => (
                                <option key={l.code} value={l.code}>
                                    {l.code.toUpperCase()} — {l.label}
                                </option>
                            ))}
                        </select>
                        {(settingsTourVisibleNow || howToVisibleNow || demoLessonVisibleNow) && (
                            <span
                                title="Current lesson step / card counter"
                                className="rounded bg-[#05121d]/90 border border-[#00ff66]/45 px-1.5 py-0.5 text-[9px] font-mono font-bold text-[#00ff66] whitespace-nowrap"
                            >
                                {demoLessonVisibleNow
                                    ? `${demoStepIdx + 1}/${demoTotalSteps}`
                                    : settingsTourVisibleNow
                                    ? `${tourStepIdx + 1}/${totalTourSteps}`
                                    : `${cardIdx + 1}/${totalCards}`}
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={() => setPanelEdgeRight((v) => !v)}
                            title={panelEdgeRight ? 'Move corner bar to top-left' : 'Move corner bar to top-right'}
                            className="rounded border border-white/15 bg-[#05121d]/80 px-1 py-0.5 text-[9px] font-bold text-slate-300 hover:text-white cursor-pointer"
                        >
                            ⇄
                        </button>
                    </div>
                </div>

                {watchdogAlert && (
                    <div
                        id="dev-watchdog-alert"
                        role="alert"
                        className="rounded-lg bg-[#3b0712]/95 border border-[#ff1e42] px-2 py-1 text-[9px] font-bold text-[#ff8fa3] flex flex-col gap-0.5 max-w-[270px]"
                    >
                        <div className="flex items-start justify-between gap-1">
                            <span className="text-[#ff4d6d] font-black leading-tight">{watchdogAlert.message}</span>
                            <button
                                type="button"
                                onClick={() => clearDevWatchdogAlert()}
                                title="Dismiss alert"
                                className="shrink-0 rounded bg-[#02070A]/70 px-1 text-[8px] font-black text-slate-200 hover:text-white cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="font-mono text-[8px] text-[#ffd6de] break-all leading-tight">
                            step={watchdogAlert.stepId} • scale={watchdogAlert.uiScale} • lang={watchdogAlert.language} • preset={watchdogAlert.preset}
                        </div>
                        <div className="font-mono text-[8px] text-[#ffb3c1] break-words leading-tight">
                            err={watchdogAlert.lastError}
                        </div>
                    </div>
                )}

                {recorderState.errorMsg && (
                    <div className="rounded-lg bg-[#2a0810]/90 border border-[#ff1e42]/70 px-2 py-1 text-[9px] font-bold text-[#ff8866]">
                        {recorderState.errorMsg}
                    </div>
                )}

                {recorderState.slowWarning && (
                    <div
                        id="dev-record-slow-warning"
                        className="rounded-lg bg-[#2a1205]/90 border border-[#ffb703]/70 px-2 py-1 text-[9px] font-bold text-[#fde68a]"
                    >
                        ⚠ {recorderState.slowWarning.message}
                        {recorderState.slowWarning.suggestion ? ` — ${recorderState.slowWarning.suggestion}` : ''}
                    </div>
                )}

                {scriptRun.running && (
                    <div className="rounded-lg bg-[#05121d]/85 border border-[#00ff66]/45 px-2 py-1 text-[9px] font-bold text-[#00ff66]">
                        📜 {scriptRun.scriptName} • {scriptRun.langCode.toUpperCase()} ({scriptRun.langIndex}/{scriptRun.langTotal}) • {scriptRun.statusText}
                    </div>
                )}

                {!panelCollapsed && (
                    <>
                        {/* Recording Preset + Test FPS + Quick Action Tabs */}
                        <div className="flex flex-col gap-1 rounded-lg border border-[#38bdf8]/35 bg-[#05121d]/80 p-1.5">
                            <div className="flex items-center justify-between gap-1 text-[9px] font-black text-[#38bdf8]">
                                <span>QUALITY & TOOLS ({activePreset.outWidth(landscape)}×{activePreset.outHeight(landscape)} {activePreset.targetFps}fps)</span>
                                <span className="font-mono text-slate-300">
                                    {recorderState.recording ? `${recorderState.elapsedSec}s` : 'Idle'}
                                </span>
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                                {DEV_RECORD_PRESETS.map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => setDevRecordPresetId(p.id)}
                                        title={p.describe(landscape)}
                                        className={`rounded px-1 py-0.5 text-[9px] font-bold border cursor-pointer transition-colors ${
                                            recordPresetId === p.id
                                                ? 'border-[#00ff66] bg-[#00ff66]/18 text-[#00ff66]'
                                                : 'border-white/15 bg-[#02070A]/80 text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        {p.name}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center justify-between gap-1 pt-0.5 text-[9px] font-black text-[#ffb703]">
                                <span>UI SCALE</span>
                                <span
                                    id="dev-rec-panel-uiscale-readout"
                                    className="font-mono text-[9px] text-[#00ff66]"
                                >
                                    {formatDevUiScaleReadout(effectiveUiScale)}
                                </span>
                            </div>
                            <div
                                id="dev-rec-panel-uiscale"
                                className="grid grid-cols-5 gap-1"
                                role="group"
                                aria-label="Recording and lesson UI scale"
                            >
                                {DEV_UI_SCALE_OPTIONS.map((opt) => (
                                    <button
                                        key={String(opt.id)}
                                        type="button"
                                        onClick={() => setDevUiScaleSetting(opt.id)}
                                        title={opt.label}
                                        className={`rounded px-1 py-0.5 text-[9px] font-bold border cursor-pointer transition-colors ${
                                            uiScaleSetting === opt.id
                                                ? 'border-[#00ff66] bg-[#00ff66]/18 text-[#00ff66]'
                                                : 'border-white/15 bg-[#02070A]/80 text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        {opt.shortLabel}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center justify-between gap-1 pt-0.5 text-[9px] font-black text-[#c084fc]">
                                <span>VOICE (MEMORY ONLY)</span>
                                <span id="dev-rec-panel-voice-readout" className="font-mono text-[9px] text-slate-300 uppercase">
                                    {coachVoice}
                                </span>
                            </div>
                            <div
                                id="dev-rec-panel-voice"
                                className="grid grid-cols-5 gap-1"
                                role="group"
                                aria-label="Coach voice slot"
                            >
                                {COACH_VOICE_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setCoachVoiceSetting(opt.id)}
                                        title={`Coach voice: ${opt.label} (in memory only, no storage writes)`}
                                        className={`rounded px-1 py-0.5 text-[9px] font-bold border cursor-pointer transition-colors ${
                                            coachVoice === opt.id
                                                ? 'border-[#c084fc] bg-[#c084fc]/20 text-[#e9d5ff]'
                                                : 'border-white/15 bg-[#02070A]/80 text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center gap-1 pt-0.5">
                                <button
                                    type="button"
                                    id="dev-voice-test-btn"
                                    onClick={() => {
                                        const idx = voiceTestIdxRef.current % PLACEHOLDER_VOICE_TEST_IDS.length;
                                        voiceTestIdxRef.current = idx + 1;
                                        const targetId = PLACEHOLDER_VOICE_TEST_IDS[idx];
                                        setVoiceTestStatus(`Loading ${targetId}…`);
                                        void playCoachVoiceTest(targetId).then((res) => {
                                            setVoiceTestStatus(res.message);
                                        });
                                    }}
                                    title="Play a placeholder MP3 clip through the recorder audio graph"
                                    className="rounded-md border border-[#c084fc]/65 bg-[#02070A]/90 px-2 py-0.5 text-[9px] font-black text-[#e9d5ff] hover:border-[#00ff66] cursor-pointer whitespace-nowrap"
                                >
                                    🔊 Voice test
                                </button>
                                {voiceTestStatus && (
                                    <span
                                        id="dev-voice-test-status"
                                        className="truncate text-[8px] font-mono text-slate-300"
                                        title={voiceTestStatus}
                                    >
                                        {voiceTestStatus}
                                    </span>
                                )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                <button
                                    type="button"
                                    id="dev-popup-test-btn"
                                    onClick={() => {
                                        setMenuTab('popups');
                                        setMenuOpen((v) => !v);
                                    }}
                                    title="Open full Popup Test & Card/Step Jump modal"
                                    className="rounded-md border border-[#ffb703]/65 bg-[#02070A]/90 px-2 py-0.5 text-[9px] font-black text-[#ffb703] hover:border-[#fc734d] cursor-pointer"
                                >
                                    🧪 Popup Menu
                                </button>
                                <button
                                    type="button"
                                    id="dev-recording-script-btn"
                                    onClick={() => {
                                        setMenuTab('script');
                                        setMenuOpen(true);
                                    }}
                                    title="Open full Recording Script Editor"
                                    className="rounded-md border border-[#00ff66]/65 bg-[#02070A]/90 px-2 py-0.5 text-[9px] font-black text-[#00ff66] hover:border-[#38bdf8] cursor-pointer"
                                >
                                    📜 Script Editor
                                </button>
                                {!isBusyRecOrScript && (
                                    <button
                                        type="button"
                                        id="dev-record-bench-btn"
                                        onClick={() => {
                                            void getDevRecorderBridge()?.runFpsBenchmark?.();
                                        }}
                                        disabled={!!recorderState.benchmarking}
                                        title="Open Settings and auto-scroll top-to-bottom-to-top across all 3 Perf modes"
                                        className="rounded-md border border-[#38bdf8]/45 bg-[#02070A]/90 px-2 py-0.5 text-[9px] font-bold text-[#94a3b8] hover:text-white hover:border-[#38bdf8] cursor-pointer"
                                    >
                                        Test FPS
                                    </button>
                                )}
                                <button
                                    type="button"
                                    id="dev-rec-copy-debug-btn"
                                    onClick={handleCopyDebugInfo}
                                    title="Copy app state, popup, step, language, preset, UI scale, canvas size, and last 20 console errors"
                                    className={`rounded-md border px-2 py-0.5 text-[9px] font-bold cursor-pointer transition-colors ${
                                        debugCopied
                                            ? 'border-[#00ff66] bg-[#00ff66]/20 text-[#00ff66]'
                                            : 'border-[#ff8866]/55 bg-[#02070A]/90 text-[#ff8866] hover:border-[#ff1e42] hover:text-white'
                                    }`}
                                >
                                    {debugCopied ? '✓ Copied Debug' : '📋 Copy debug info'}
                                </button>
                            </div>
                        </div>

                        {/* Quick Script Picker & 1-Tap Run */}
                        <div className="flex flex-col gap-1 rounded-lg border border-[#00ff66]/35 bg-[#05121d]/80 p-1.5">
                            <div className="flex items-center justify-between gap-1 text-[9px] font-black text-[#00ff66]">
                                <span>RECORDING SCRIPTS ({PRESET_RECORDING_SCRIPTS.length})</span>
                                <span className="truncate max-w-[115px] text-slate-300 font-normal">
                                    {activeScriptPreset.name}
                                </span>
                            </div>
                            <div className="flex items-center gap-1">
                                <select
                                    aria-label="Choose recording script"
                                    value={selectedScriptId}
                                    onChange={(e) => selectPresetScript(e.target.value)}
                                    className="min-w-0 flex-1 rounded bg-[#02070A]/95 border border-[#0297DE]/50 px-1.5 py-1 text-[9px] font-bold text-[#f8fafc] outline-none"
                                >
                                    {PRESET_RECORDING_SCRIPTS.map((ps) => (
                                        <option key={ps.id} value={ps.id}>
                                            {ps.name}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="button"
                                    disabled={isBusyRecOrScript || !!recorderState.benchmarking}
                                    onClick={() => {
                                        void runRecordingScript();
                                    }}
                                    className="shrink-0 rounded bg-[#00ff66] hover:brightness-110 disabled:opacity-40 px-2 py-1 text-[9px] font-black text-[#02070A] cursor-pointer"
                                >
                                    ▶ Run
                                </button>
                            </div>
                        </div>

                        {/* Auto-play controls (start card/step, speed, Auto/Stop, Resume) */}
                        <div className="flex flex-col gap-1 rounded-lg border border-[#00ff66]/35 bg-[#05121d]/75 p-1.5">
                            <div className="flex items-center justify-between gap-1 text-[9px] font-black text-[#00ff66]">
                                <span>AUTO-PLAY & STEP</span>
                                <span className="text-slate-300">
                                    {demoLessonVisibleNow
                                        ? `Demo #${demoStepIdx + 1}/${demoTotalSteps} • ${autoPlayMode}`
                                        : settingsTourVisibleNow
                                        ? `Tour #${tourStepIdx + 1}/${totalTourSteps} • ${autoPlayMode}`
                                        : howToVisibleNow
                                        ? `Card #${cardIdx + 1}/${totalCards} • ${autoPlayMode}`
                                        : `State: ${autoPlayMode}`}
                                </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1">
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        if (demoLessonVisibleNow && activeDemoLesson) {
                                            startDemoLessonFromStep(
                                                activeDemoLesson.lessonId,
                                                Number(jumpDemoStepInput),
                                                autoPlayState.enabled,
                                            );
                                        } else if (settingsTourVisibleNow) {
                                            startSettingsTourFromStep(Number(tourStepInput), autoPlayState.enabled);
                                        } else {
                                            jumpToCardNumber(Number(cardInput), true);
                                        }
                                    }}
                                    className="flex items-center gap-1"
                                >
                                    <span className="text-[9px] font-bold text-slate-300">
                                        {demoLessonVisibleNow || settingsTourVisibleNow ? 'Step' : 'Card'}
                                    </span>
                                    <input
                                        type="number"
                                        min={1}
                                        max={
                                            demoLessonVisibleNow
                                                ? demoTotalSteps
                                                : settingsTourVisibleNow
                                                ? totalTourSteps
                                                : totalCards
                                        }
                                        value={
                                            demoLessonVisibleNow
                                                ? jumpDemoStepInput
                                                : settingsTourVisibleNow
                                                ? tourStepInput
                                                : cardInput
                                        }
                                        onChange={(e) =>
                                            demoLessonVisibleNow
                                                ? setJumpDemoStepInput(e.target.value)
                                                : settingsTourVisibleNow
                                                ? setTourStepInput(e.target.value)
                                                : setCardInput(e.target.value)
                                        }
                                        aria-label={
                                            demoLessonVisibleNow || settingsTourVisibleNow
                                                ? 'Start step number'
                                                : 'Start card number'
                                        }
                                        className="w-11 rounded bg-[#02070A]/90 border border-[#0297DE]/50 px-1 py-0.5 text-center text-[10px] font-black text-white outline-none"
                                    />
                                    <button
                                        type="submit"
                                        className="rounded bg-[#0297DE] px-1.5 py-0.5 text-[9px] font-black text-[#02070A] cursor-pointer"
                                    >
                                        Go
                                    </button>
                                </form>
                                <button
                                    type="button"
                                    onClick={() =>
                                        autoPlayState.enabled && (howToVisibleNow || infoModalVisibleNow || demoLessonVisibleNow)
                                            ? setDevHowToAutoPlay({ enabled: false })
                                            : demoLessonVisibleNow && activeDemoLesson
                                            ? startDemoLessonFromStep(activeDemoLesson.lessonId, Number(jumpDemoStepInput), true)
                                            : settingsTourVisibleNow
                                            ? startSettingsTourFromStep(Number(tourStepInput), true)
                                            : infoModalVisibleNow
                                            ? setDevHowToAutoPlay({ enabled: true, speed: autoPlayState.speed, restart: true })
                                            : startAutoPlayFromCard(Number(cardInput))
                                    }
                                    className={`rounded px-2 py-0.5 text-[9px] font-black cursor-pointer ${
                                        autoPlayState.enabled && (howToVisibleNow || infoModalVisibleNow || demoLessonVisibleNow)
                                            ? 'bg-[#fc734d] text-[#02070A]'
                                            : 'bg-[#ffb703] text-[#02070A]'
                                    }`}
                                >
                                    {autoPlayState.enabled && (howToVisibleNow || infoModalVisibleNow || demoLessonVisibleNow)
                                        ? '■ Stop Auto'
                                        : demoLessonVisibleNow
                                        ? `▶ Demo #${Math.max(1, Math.min(demoTotalSteps || 1, Math.round(Number(jumpDemoStepInput) || 1)))}`
                                        : settingsTourVisibleNow
                                        ? `▶ Tour #${clampedInputTourStep}`
                                        : `▶ Auto${infoModalVisibleNow ? '' : ` #${clampedInputCard}`}`}
                                </button>
                            </div>
                            <div className="flex items-center justify-between gap-1">
                                <div className="flex items-center gap-0.5">
                                    {(['slow', 'normal', 'fast'] as const).map((sp) => (
                                        <button
                                            key={sp}
                                            type="button"
                                            onClick={() => setDevHowToAutoPlay({ speed: sp })}
                                            className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase cursor-pointer ${
                                                autoPlayState.speed === sp
                                                    ? 'bg-[#00ff66] text-[#02070A]'
                                                    : 'bg-[#02070A]/75 text-slate-300 hover:text-white'
                                            }`}
                                        >
                                            {sp}
                                        </button>
                                    ))}
                                </div>
                                <button
                                    type="button"
                                    id="dev-rec-panel-resume-btn"
                                    disabled={autoPlayMode !== 'paused'}
                                    onClick={() => triggerDevAutoPlayResume()}
                                    title="Resume paused auto-play [Shortcut: R]"
                                    className={`rounded px-2 py-0.5 text-[9px] font-black transition-all ${
                                        autoPlayMode === 'paused'
                                            ? 'bg-[#00ff66] text-[#02070A] cursor-pointer shadow'
                                            : 'bg-[#02070A]/60 text-slate-500 border border-white/10 cursor-not-allowed'
                                    }`}
                                >
                                    ▶ Resume [R]
                                </button>
                            </div>
                        </div>

                        {/* Perf mode 3-way switch for Pixi scroll popups */}
                        <div className="flex flex-col gap-1 rounded-lg border border-[#38bdf8]/35 bg-[#05121d]/75 p-1.5">
                            <span className="text-[9px] font-black text-[#38bdf8]">PERF MODE</span>
                            <div className="grid grid-cols-3 gap-1" role="group" aria-label="Perf mode">
                                {DEV_PIXI_PERF_MODES.map((m) => (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => setDevPixiPerfMode(m.id)}
                                        title={m.label}
                                        className={`truncate rounded px-1 py-0.5 text-[8px] font-bold border cursor-pointer transition-colors ${
                                            perfMode === m.id
                                                ? 'border-[#00ff66] bg-[#00ff66]/18 text-[#00ff66]'
                                                : 'border-[#0297DE]/30 bg-[#02070A]/80 text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        {m.shortLabel}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Popup Test controls (open and close each popup directly) */}
                        <div className="flex flex-col gap-1 rounded-lg border border-[#ffb703]/35 bg-[#05121d]/75 p-1.5">
                            <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] font-black text-[#ffb703]">POPUP TEST BUTTONS</span>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setPanelPopupFilter((f) => (f === 'pixi' ? 'all' : 'pixi'))
                                        }
                                        className="rounded border border-white/15 bg-[#02070A]/80 px-1.5 py-0.5 text-[8px] font-bold text-slate-300 hover:text-white cursor-pointer"
                                    >
                                        {panelPopupFilter === 'pixi' ? 'Pixi Only' : 'All'}
                                    </button>
                                    {anyPreviewOpen && (
                                        <button
                                            type="button"
                                            onClick={closeAllPreviews}
                                            className="rounded bg-[#ff1e42] px-1.5 py-0.5 text-[9px] font-black text-white cursor-pointer"
                                        >
                                            ✕ Close
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-1 max-h-[170px] overflow-y-auto pr-0.5">
                                {filteredEdgeCatalog.map((item) => {
                                    const demoIdForCatalog = demoLessonIdForKind(item.pixiKind);
                                    const isOpen = Boolean(
                                        (demoIdForCatalog && activeDemoLesson?.lessonId === demoIdForCatalog) ||
                                            (!demoIdForCatalog &&
                                                item.pixiKind &&
                                                (phase === 'playing'
                                                    ? scenePixiKind === item.pixiKind
                                                    : standalonePixiKind === item.pixiKind)) ||
                                            (item.reactId && reactPreviewId === item.reactId),
                                    );
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => openCatalogItem(item, true)}
                                            title={isOpen ? `Close ${item.label}` : `Open ${item.label}`}
                                            className={`truncate rounded-md border px-1.5 py-1 text-left text-[9px] font-bold cursor-pointer transition-colors ${
                                                isOpen
                                                    ? 'border-[#00ff66] bg-[#00ff66]/20 text-[#00ff66]'
                                                    : 'border-[#0297DE]/30 bg-[#02070A]/80 text-slate-200 hover:border-[#ffb703] hover:text-white'
                                            }`}
                                        >
                                            {isOpen ? `✕ ${item.label}` : item.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </>
                )}
            </div>

            {menuOpen && !showRecordingEdgePanel && (
                <Modal title="🧪 Popup Test & Recording Script (Dev Only)" onClose={() => setMenuOpen(false)} wide zClassName="z-[95]">
                    <div className="flex flex-col gap-2.5">
                        {/* Tabs + Active Language indicator */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#0297DE]/35 px-3 py-2">
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setMenuTab('popups')}
                                    className={`rounded-lg px-3 py-1 text-xs font-black cursor-pointer transition-all ${
                                        menuTab === 'popups'
                                            ? 'bg-[#ffb703] text-[#02070A]'
                                            : 'bg-[#02070A] text-slate-300 border border-[#0297DE]/35 hover:text-white'
                                    }`}
                                >
                                    🧪 Popups & Card Jump
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMenuTab('script')}
                                    className={`rounded-lg px-3 py-1 text-xs font-black cursor-pointer transition-all ${
                                        menuTab === 'script'
                                            ? 'bg-[#00ff66] text-[#02070A]'
                                            : 'bg-[#02070A] text-slate-300 border border-[#0297DE]/35 hover:text-white'
                                    }`}
                                >
                                    📜 Recording Script (1-Click)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMenuTab('qa')}
                                    className={`rounded-lg px-3 py-1 text-xs font-black cursor-pointer transition-all ${
                                        menuTab === 'qa'
                                            ? 'bg-[#38bdf8] text-[#02070A]'
                                            : 'bg-[#02070A] text-slate-300 border border-[#0297DE]/35 hover:text-white'
                                    }`}
                                >
                                    ✅ Lesson QA
                                </button>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                                <span>Lang:</span>
                                <select
                                    aria-label="Preview language"
                                    value={activeLang}
                                    onChange={(e) => {
                                        if (isDemo()) {
                                            setDemoPreviewLang(e.target.value);
                                        } else {
                                            updatePrefs({ language: e.target.value });
                                        }
                                    }}
                                    className="rounded-lg bg-[#02070A] border border-[#ffb703]/50 px-2 py-0.5 text-[11px] font-bold text-[#ffb703] outline-none cursor-pointer"
                                >
                                    {LANGS.map((l) => (
                                        <option key={l.code} value={l.code}>
                                            {l.code.toUpperCase()} — {l.label}
                                        </option>
                                    ))}
                                </select>
                                <span>• Hotkeys: <code className="text-[#38bdf8]">S</code> Stop, <code className="text-[#00ff66]">R</code> Resume</span>
                            </div>
                        </div>

                        {/* Developer-only Record test quality presets (shared by manual & script recording) */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#38bdf8]/40 px-3 py-2">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#f8fafc]">
                                <span>🎥</span>
                                <span>Record Quality Preset:</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Record test quality preset">
                                {DEV_RECORD_PRESETS.map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => setDevRecordPresetId(p.id)}
                                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border cursor-pointer transition-all ${
                                            recordPresetId === p.id
                                                ? 'border-[#00ff66] bg-[#00ff66]/15 text-[#00ff66]'
                                                : 'border-[#0297DE]/35 bg-[#02070A] text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        {p.name} ({p.describe(landscape)})
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Developer-only Pixi Scroll Perf mode selector */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#0297DE]/40 px-3 py-2">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#f8fafc]">
                                <span>⚡</span>
                                <span>Perf mode:</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Perf mode">
                                {DEV_PIXI_PERF_MODES.map((m) => (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => setDevPixiPerfMode(m.id)}
                                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border cursor-pointer transition-all ${
                                            perfMode === m.id
                                                ? 'border-[#00ff66] bg-[#00ff66]/15 text-[#00ff66]'
                                                : 'border-[#0297DE]/35 bg-[#02070A] text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        {m.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Developer-only Recording / Lesson UI scale selector */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#ffb703]/40 px-3 py-2">
                            <div className="flex items-center gap-2 text-xs font-bold text-[#f8fafc]">
                                <span>🔍</span>
                                <span>UI scale:</span>
                                <span className="font-mono text-[11px] text-[#00ff66]">
                                    {formatDevUiScaleReadout(effectiveUiScale)}
                                </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="UI scale">
                                {DEV_UI_SCALE_OPTIONS.map((opt) => (
                                    <button
                                        key={String(opt.id)}
                                        type="button"
                                        onClick={() => setDevUiScaleSetting(opt.id)}
                                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border cursor-pointer transition-all ${
                                            uiScaleSetting === opt.id
                                                ? 'border-[#00ff66] bg-[#00ff66]/15 text-[#00ff66]'
                                                : 'border-[#0297DE]/35 bg-[#02070A] text-slate-300 hover:text-white'
                                        }`}
                                    >
                                        {opt.shortLabel}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {menuTab === 'popups' ? (
                            <>
                                {/* Developer-only direct card jump control for How to Play / Rules Guide */}
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        jumpToCardNumber(Number(cardInput), true);
                                    }}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#00ff66]/40 px-3 py-2"
                                >
                                    <div className="flex items-center gap-2 text-xs font-bold text-[#f8fafc]">
                                        <span>📖</span>
                                        <span>How to Play Jump to Card (1–{totalCards}):</span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <select
                                            value={cardInput}
                                            onChange={(e) => {
                                                setCardInput(e.target.value);
                                                jumpToCardNumber(Number(e.target.value), true);
                                            }}
                                            aria-label="Select card to jump to"
                                            className="max-w-[200px] rounded-lg bg-[#02070A] border border-[#0297DE]/45 px-2 py-1 text-[11px] font-bold text-[#f8fafc] outline-none focus:border-[#00ff66]"
                                        >
                                            {cards.map((c, idx) => (
                                                <option key={idx} value={String(idx + 1)}>
                                                    #{idx + 1} — {c.part === 'walkthrough' ? `W${c.stepNumber}` : `G${c.guideNumber}`}: {c.title}
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="number"
                                            min={1}
                                            max={totalCards}
                                            value={cardInput}
                                            onChange={(e) => setCardInput(e.target.value)}
                                            aria-label="Card number"
                                            className="w-14 rounded-lg bg-[#02070A] border border-[#0297DE]/45 px-2 py-1 text-center text-xs font-black text-[#f8fafc] outline-none focus:border-[#00ff66]"
                                        />
                                        <button
                                            type="submit"
                                            className="rounded-lg bg-[#00ff66] hover:brightness-110 text-[#02070A] px-3 py-1 text-xs font-black cursor-pointer"
                                        >
                                            Open Card
                                        </button>
                                    </div>
                                </form>

                                {/* Auto-play How to Play (from card N) + Speed setting (slow / normal / fast) */}
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#ffb703]/45 px-3 py-2">
                                    <div className="flex items-center gap-2 text-xs font-bold text-[#f8fafc]">
                                        <span>🎬</span>
                                        <span>Auto-play Speed & Start:</span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <div className="flex items-center rounded-lg bg-[#02070A] border border-[#0297DE]/45 p-0.5" role="group" aria-label="Auto-play speed">
                                            {(['slow', 'normal', 'fast'] as const).map((sp) => (
                                                <button
                                                    key={sp}
                                                    type="button"
                                                    onClick={() => setDevHowToAutoPlay({ speed: sp })}
                                                    className={`rounded-md px-2.5 py-1 text-[11px] font-black capitalize cursor-pointer transition-all ${
                                                        autoPlayState.speed === sp
                                                            ? 'bg-[#0297DE] text-[#02070A]'
                                                            : 'text-slate-300 hover:text-white'
                                                    }`}
                                                >
                                                    {sp}
                                                </button>
                                            ))}
                                        </div>
                                        <input
                                            type="number"
                                            min={1}
                                            max={totalCards}
                                            value={cardInput}
                                            onChange={(e) => setCardInput(e.target.value)}
                                            aria-label="Auto-play start card number"
                                            className="w-14 rounded-lg bg-[#02070A] border border-[#ffb703]/45 px-2 py-1 text-center text-xs font-black text-[#f8fafc] outline-none focus:border-[#ffb703]"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => startAutoPlayFromCard(Number(cardInput))}
                                            className="rounded-lg bg-[#ffb703] hover:brightness-110 text-[#02070A] px-3 py-1 text-xs font-black cursor-pointer"
                                        >
                                            Auto-play How to Play (from card {clampedInputCard})
                                        </button>
                                    </div>
                                </div>

                                {/* Settings Tour (from step N) */}
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        startSettingsTourFromStep(Number(tourStepInput), true);
                                    }}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#38bdf8]/45 px-3 py-2"
                                >
                                    <div className="flex items-center gap-2 text-xs font-bold text-[#f8fafc]">
                                        <span>⚙️</span>
                                        <span>Settings Tour (from step N, 1–{totalTourSteps}):</span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <select
                                            value={tourStepInput}
                                            onChange={(e) => {
                                                setTourStepInput(e.target.value);
                                                startSettingsTourFromStep(Number(e.target.value), true);
                                            }}
                                            aria-label="Select Settings Tour step"
                                            className="max-w-[200px] rounded-lg bg-[#02070A] border border-[#0297DE]/45 px-2 py-1 text-[11px] font-bold text-[#f8fafc] outline-none focus:border-[#38bdf8]"
                                        >
                                            {SETTINGS_REGISTRY.map((entry, idx) => (
                                                <option key={entry.id} value={String(idx + 1)}>
                                                    #{idx + 1} — {entry.id}
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="number"
                                            min={1}
                                            max={totalTourSteps}
                                            value={tourStepInput}
                                            onChange={(e) => setTourStepInput(e.target.value)}
                                            aria-label="Settings Tour step number"
                                            className="w-14 rounded-lg bg-[#02070A] border border-[#0297DE]/45 px-2 py-1 text-center text-xs font-black text-[#f8fafc] outline-none focus:border-[#38bdf8]"
                                        />
                                        <button
                                            type="submit"
                                            className="rounded-lg bg-[#38bdf8] hover:brightness-110 text-[#02070A] px-3 py-1 text-xs font-black cursor-pointer"
                                        >
                                            Settings Tour (from step {clampedInputTourStep})
                                        </button>
                                    </div>
                                </form>

                                {/* Demo Board Lesson (from step N) */}
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        startDemoLessonFromStep(jumpDemoId, Number(jumpDemoStepInput), true);
                                    }}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#ffb703]/45 px-3 py-2"
                                >
                                    <div className="flex items-center gap-2 text-xs font-bold text-[#f8fafc]">
                                        <span>🎓</span>
                                        <span>Demo lesson (1–{jumpDemoTotalSteps}):</span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <select
                                            value={jumpDemoId}
                                            onChange={(e) => {
                                                const nextId = e.target.value as ActiveDemoLessonId;
                                                setJumpDemoId(nextId);
                                                setJumpDemoStepInput('1');
                                            }}
                                            aria-label="Select demo lesson"
                                            className="max-w-[200px] rounded-lg bg-[#02070A] border border-[#ffb703]/45 px-2 py-1 text-[11px] font-bold text-[#f8fafc] outline-none focus:border-[#00ff66]"
                                        >
                                            {DEMO_LESSON_JUMP_OPTIONS.map((opt) => (
                                                <option key={opt.id} value={opt.id}>
                                                    {opt.label} ({ACTIVE_DEMO_LESSONS[opt.id].steps.length} steps)
                                                </option>
                                            ))}
                                        </select>
                                        <select
                                            value={String(clampedJumpDemoStep)}
                                            onChange={(e) => {
                                                setJumpDemoStepInput(e.target.value);
                                                startDemoLessonFromStep(jumpDemoId, Number(e.target.value), true);
                                            }}
                                            aria-label="Select demo lesson step"
                                            className="max-w-[165px] rounded-lg bg-[#02070A] border border-[#0297DE]/45 px-2 py-1 text-[11px] font-bold text-[#f8fafc] outline-none focus:border-[#ffb703]"
                                        >
                                            {ACTIVE_DEMO_LESSONS[jumpDemoId].steps.map((st, idx) => (
                                                <option key={st.id} value={String(idx + 1)}>
                                                    #{idx + 1} — {st.id}
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="number"
                                            min={1}
                                            max={jumpDemoTotalSteps}
                                            value={jumpDemoStepInput}
                                            onChange={(e) => setJumpDemoStepInput(e.target.value)}
                                            aria-label="Demo lesson start step number"
                                            className="w-14 rounded-lg bg-[#02070A] border border-[#0297DE]/45 px-2 py-1 text-center text-xs font-black text-[#f8fafc] outline-none focus:border-[#ffb703]"
                                        />
                                        <button
                                            type="submit"
                                            className="rounded-lg bg-[#ffb703] hover:brightness-110 text-[#02070A] px-3 py-1 text-xs font-black cursor-pointer"
                                        >
                                            Demo lesson from step {clampedJumpDemoStep}
                                        </button>
                                    </div>
                                </form>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-[50vh] overflow-y-auto pr-1">
                                    {POPUP_CATALOG.map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => openCatalogItem(item)}
                                            className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#05121d] hover:bg-[#081f30] border border-[#0297DE]/30 hover:border-[#FC734D]/70 text-left text-xs font-bold text-[#f8fafc] cursor-pointer transition-all"
                                        >
                                            <span className="truncate">{item.label}</span>
                                            <span
                                                className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-black ${
                                                    item.badge === 'PIXI'
                                                        ? 'bg-[#00ff66]/20 text-[#00ff66] border border-[#00ff66]/45'
                                                        : item.badge === 'AD'
                                                        ? 'bg-[#ffb703]/20 text-[#ffb703] border border-[#ffb703]/45'
                                                        : item.badge === 'HUD'
                                                        ? 'bg-[#0297DE]/20 text-[#38bdf8] border border-[#0297DE]/45'
                                                        : 'bg-[#c026ff]/20 text-[#e879f9] border border-[#c026ff]/45'
                                                }`}
                                            >
                                                {item.badge}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </>
                        ) : menuTab === 'qa' ? (
                            <DevLessonQaPanel
                                activeLang={activeLang}
                                onOpenDemoStep={(lessonId, stepOneBased) =>
                                    startDemoLessonFromStep(lessonId, stepOneBased, false)
                                }
                                onOpenSettingsTourStep={(stepOneBased) =>
                                    startSettingsTourFromStep(stepOneBased, false)
                                }
                                qaProgress={qaProgress}
                                qaResults={qaResults}
                                qaRunLangs={qaRunLangs}
                                onRunAllChecks={runLessonQaChecks}
                                onStopChecks={stopLessonQaChecks}
                            />
                        ) : (
                            <div className="flex flex-col gap-2.5">
                                {/* Preset Scripts */}
                                <div className="flex flex-col gap-1.5 rounded-xl bg-[#05121d] border border-[#0297DE]/40 p-2.5">
                                    <div className="text-[11px] font-black text-[#38bdf8]">
                                        Preset Scripts ({PRESET_RECORDING_SCRIPTS.length}):
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                        {PRESET_RECORDING_SCRIPTS.map((ps) => (
                                            <button
                                                key={ps.id}
                                                type="button"
                                                onClick={() => selectPresetScript(ps.id)}
                                                className={`rounded-lg px-2 py-1.5 text-[11px] font-bold border text-left truncate cursor-pointer transition-all ${
                                                    selectedScriptId === ps.id
                                                        ? 'border-[#00ff66] bg-[#00ff66]/18 text-[#00ff66]'
                                                        : 'border-[#0297DE]/30 bg-[#02070A] text-slate-300 hover:text-white'
                                                }`}
                                            >
                                                {ps.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Script Name + Filename Preview */}
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#0297DE]/35 px-3 py-2">
                                    <label className="flex items-center gap-2 text-xs font-bold text-[#f8fafc]">
                                        <span>Script Name:</span>
                                        <input
                                            type="text"
                                            value={scriptName}
                                            onChange={(e) => setScriptName(e.target.value)}
                                            className="rounded-lg bg-[#02070A] border border-[#0297DE]/45 px-2.5 py-1 text-xs font-bold text-[#f8fafc] outline-none focus:border-[#00ff66]"
                                        />
                                    </label>
                                    <span className="text-[10px] font-mono text-slate-400">
                                        File: {slugifyScriptName(scriptName)}-{recordAllLanguages ? '<lang>' : activeLang}-{recordPresetId}-{getDevUiScaleFilenameTag(effectiveUiScale)}.webm
                                    </span>
                                </div>

                                {/* Script Steps List */}
                                <div className="flex flex-col gap-1.5 rounded-xl bg-[#05121d] border border-[#ffb703]/40 p-2.5 max-h-[34vh] overflow-y-auto">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-black text-[#ffb703]">
                                            Steps ({scriptSteps.length}): open popup → auto-play (optional) → wait N s → close
                                        </span>
                                        <button
                                            type="button"
                                            onClick={addScriptStep}
                                            className="rounded-lg bg-[#0297DE] hover:bg-[#38bdf8] text-[#02070A] px-2 py-0.5 text-[10px] font-black cursor-pointer"
                                        >
                                            + Add Step
                                        </button>
                                    </div>
                                    {scriptSteps.map((step, sIdx) => {
                                        const canAuto = isAutoPlayablePixiPopup(step.popup);
                                        return (
                                            <div
                                                key={step.id}
                                                className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#02070A]/90 border border-[#0297DE]/30 px-2 py-1.5 text-[11px]"
                                            >
                                                <span className="font-mono font-black text-slate-400">#{sIdx + 1}</span>
                                                <select
                                                    value={step.popup}
                                                    onChange={(e) => {
                                                        const nextPopup = e.target.value as DevPixiPopupTestKind;
                                                        updateScriptStep(step.id, {
                                                            popup: nextPopup,
                                                            autoPlay: isAutoPlayablePixiPopup(nextPopup) ? step.autoPlay : false,
                                                        });
                                                    }}
                                                    aria-label={`Step ${sIdx + 1} popup`}
                                                    className="rounded bg-[#05121d] border border-[#0297DE]/45 px-1.5 py-0.5 text-[11px] font-bold text-[#f8fafc] outline-none"
                                                >
                                                    {PIXI_SCRIPT_POPUP_OPTIONS.map((opt) => (
                                                        <option key={opt.kind} value={opt.kind}>
                                                            {opt.label}
                                                        </option>
                                                    ))}
                                                </select>

                                                {step.popup === 'howto_modal' && (
                                                    <label className="flex items-center gap-1 text-[10px] text-slate-300">
                                                        <span>Card</span>
                                                        <input
                                                            type="number"
                                                            min={1}
                                                            max={totalCards}
                                                            value={step.startCard ?? 1}
                                                            onChange={(e) =>
                                                                updateScriptStep(step.id, {
                                                                    startCard: Math.max(1, Math.min(totalCards, Number(e.target.value) || 1)),
                                                                })
                                                            }
                                                            className="w-11 rounded bg-[#05121d] border border-[#0297DE]/45 px-1 py-0.5 text-center text-[10px] font-black text-white"
                                                        />
                                                    </label>
                                                )}

                                                {(() => {
                                                    const demoIdStep = demoLessonIdForKind(step.popup);
                                                    const stepMax = demoIdStep
                                                        ? ACTIVE_DEMO_LESSONS[demoIdStep].steps.length
                                                        : step.popup === 'settings_tour'
                                                        ? totalTourSteps
                                                        : 0;
                                                    if (stepMax <= 0) return null;
                                                    return (
                                                        <>
                                                            <label className="flex items-center gap-1 text-[10px] text-slate-300">
                                                                <span>Step</span>
                                                                <input
                                                                    type="number"
                                                                    min={1}
                                                                    max={stepMax}
                                                                    value={step.startStep ?? 1}
                                                                    onChange={(e) =>
                                                                        updateScriptStep(step.id, {
                                                                            startStep: Math.max(1, Math.min(stepMax, Number(e.target.value) || 1)),
                                                                        })
                                                                    }
                                                                    className="w-12 rounded bg-[#05121d] border border-[#0297DE]/45 px-1 py-0.5 text-center text-[10px] font-black text-white"
                                                                />
                                                            </label>
                                                            <label className="flex items-center gap-1 text-[10px] text-slate-300">
                                                                <span>End</span>
                                                                <input
                                                                    type="number"
                                                                    min={step.startStep ?? 1}
                                                                    max={stepMax}
                                                                    value={step.endStep ?? stepMax}
                                                                    onChange={(e) =>
                                                                        updateScriptStep(step.id, {
                                                                            endStep: Math.max(step.startStep ?? 1, Math.min(stepMax, Number(e.target.value) || stepMax)),
                                                                        })
                                                                    }
                                                                    className="w-12 rounded bg-[#05121d] border border-[#0297DE]/45 px-1 py-0.5 text-center text-[10px] font-black text-white"
                                                                />
                                                            </label>
                                                        </>
                                                    );
                                                })()}

                                                <label
                                                    className={`flex items-center gap-1 text-[10px] font-bold ${
                                                        canAuto ? 'text-[#00ff66] cursor-pointer' : 'text-slate-500'
                                                    }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        disabled={!canAuto}
                                                        checked={canAuto && step.autoPlay}
                                                        onChange={(e) => updateScriptStep(step.id, { autoPlay: e.target.checked })}
                                                    />
                                                    <span>Auto-play</span>
                                                </label>

                                                {canAuto && step.autoPlay && (
                                                    <select
                                                        value={step.speed}
                                                        onChange={(e) =>
                                                            updateScriptStep(step.id, {
                                                                speed: e.target.value as DevHowToAutoPlaySpeed,
                                                            })
                                                        }
                                                        aria-label={`Step ${sIdx + 1} speed`}
                                                        className="rounded bg-[#05121d] border border-[#00ff66]/45 px-1.5 py-0.5 text-[10px] font-bold text-[#00ff66] outline-none"
                                                    >
                                                        <option value="slow">slow</option>
                                                        <option value="normal">normal</option>
                                                        <option value="fast">fast</option>
                                                    </select>
                                                )}

                                                <label className="flex items-center gap-1 text-[10px] text-slate-300">
                                                    <span>Wait</span>
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        max={120}
                                                        step={0.5}
                                                        value={step.waitSec}
                                                        onChange={(e) =>
                                                            updateScriptStep(step.id, {
                                                                waitSec: Math.max(0, Number(e.target.value) || 0),
                                                            })
                                                        }
                                                        className="w-12 rounded bg-[#05121d] border border-[#0297DE]/45 px-1 py-0.5 text-center text-[10px] font-black text-white"
                                                    />
                                                    <span>s</span>
                                                </label>

                                                <label className="flex items-center gap-1 text-[10px] font-bold text-slate-300 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={step.closeAfter}
                                                        onChange={(e) => updateScriptStep(step.id, { closeAfter: e.target.checked })}
                                                    />
                                                    <span>Close</span>
                                                </label>

                                                <div className="ml-auto flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        disabled={sIdx === 0}
                                                        onClick={() => moveScriptStep(sIdx, -1)}
                                                        className="rounded border border-white/15 px-1.5 py-0.5 text-[10px] text-slate-300 disabled:opacity-30 cursor-pointer"
                                                    >
                                                        ↑
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={sIdx === scriptSteps.length - 1}
                                                        onClick={() => moveScriptStep(sIdx, 1)}
                                                        className="rounded border border-white/15 px-1.5 py-0.5 text-[10px] text-slate-300 disabled:opacity-30 cursor-pointer"
                                                    >
                                                        ↓
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={scriptSteps.length <= 1}
                                                        onClick={() => removeScriptStep(step.id)}
                                                        className="rounded border border-[#ff1e42]/45 px-1.5 py-0.5 text-[10px] font-bold text-[#ff8866] disabled:opacity-30 cursor-pointer"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Batch Language Option + Record CTA */}
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#00ff66]/45 px-3 py-2.5">
                                    <label className="flex items-center gap-2 text-xs font-bold text-[#f8fafc] cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={recordAllLanguages}
                                            onChange={(e) => setRecordAllLanguages(e.target.checked)}
                                        />
                                        <span>Record all languages ({LANGS.length} clips, restores {activeLang.toUpperCase()} after)</span>
                                    </label>

                                    <button
                                        type="button"
                                        id="dev-record-script-run-btn"
                                        disabled={scriptSteps.length === 0 || !!recorderState.benchmarking}
                                        onClick={() => {
                                            void runRecordingScript();
                                        }}
                                        className={`rounded-xl px-4 py-2 text-xs font-black transition-all ${
                                            scriptSteps.length > 0 && !recorderState.benchmarking
                                                ? 'bg-[#00ff66] hover:brightness-110 text-[#02070A] cursor-pointer shadow-lg'
                                                : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                                        }`}
                                    >
                                        {recordAllLanguages
                                            ? `⏺ Record this script (${LANGS.length} langs)`
                                            : `⏺ Record this script (${activeLang.toUpperCase()})`}
                                    </button>
                                </div>

                                {scriptRun.error && (
                                    <div className="rounded-lg border border-[#ff1e42]/70 bg-[#2a0810] px-3 py-1.5 text-xs font-bold text-[#ff8866]">
                                        {scriptRun.error}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </Modal>
            )}

            {standalonePixiKind &&
                (standalonePixiKind === 'history_modal' ||
                standalonePixiKind === 'missions_modal' ||
                standalonePixiKind === 'privacy_modal' ||
                standalonePixiKind === 'settings_modal' ||
                standalonePixiKind === 'settings_tour' ||
                standalonePixiKind === 'music_modal' ? (
                    <PixiInfoModalHost
                        kind={
                            standalonePixiKind === 'history_modal'
                                ? 'history'
                                : standalonePixiKind === 'missions_modal'
                                ? 'missions'
                                : standalonePixiKind === 'privacy_modal'
                                ? 'privacy'
                                : standalonePixiKind === 'settings_tour'
                                ? 'settings_tour'
                                : standalonePixiKind === 'music_modal'
                                ? 'music'
                                : 'settings'
                        }
                        sampleMode
                        previewLang={standalonePixiKind === 'settings_tour' ? qaTourPreviewLang ?? undefined : undefined}
                        zClassName="z-[75]"
                        onClose={() => setStandalonePixiKind(null)}
                    />
                ) : (
                    <StandalonePixiSampleOverlay
                        kind={standalonePixiKind}
                        lang={lang}
                        onClose={() => setStandalonePixiKind(null)}
                    />
                ))}

            {reactPreviewId && (
                <SampleReactPopupStage
                    id={reactPreviewId}
                    lang={lang}
                    onClose={() => setReactPreviewId(null)}
                />
            )}
        </>
    );
}
