import { Container, Graphics, RenderGroup, RenderGroupSystem, Sprite, Text, Texture } from 'pixi.js';
import {
    MAX_PIXI_CACHED_GROUPS,
    MAX_PIXI_CACHED_PIXELS,
    clearAllTrackedPixiCaches,
    getTrackedPixiCacheStats,
    installPixiRenderGroupSafetyPatches,
    sanitizeRenderGroupQueue,
    setLimitedPixiTextureCache,
} from '../src/game/pixiApp';
import { LANGS, LANGUAGE_OPTIONS, isRtlLang, tr } from '../src/i18n';
import { store, updatePrefs } from '../src/state/store';
import { getProgression } from '../src/sdk/progression';
import { isMobileLandscapeViewport } from '../src/ui/MainMenu';
import { INFO_MODAL_EN, INFO_MODAL_TRANSLATIONS } from '../src/ui/infoModalsI18n';
import { SETTINGS_EN, SETTINGS_TRANSLATIONS } from '../src/ui/settingsI18n';
import {
    DEV_PIXI_PERF_MODES,
    DEV_UI_SCALE_OPTIONS,
    getDevEffectiveUiScale,
    getDevHowToAutoPlayMode,
    getDevPixiPerfMode,
    getDevRecorderBridge,
    getDevSettingsTourStep,
    getDevUiScaleFilenameTag,
    getDevUiScaleSetting,
    isDevUiScaleEffectivelyActive,
    isDevUiScaleFallback1x,
    isModalDevPixiPopupTest,
    markDevLessonUserExitOrSkip,
    registerDevRecorderBridge,
    resetDevLessonUserExitOrSkip,
    setDevCoachLessonActive,
    setDevHowToAutoPlay,
    setDevHowToAutoPlayMode,
    setDevPixiPerfMode,
    setDevRecordingMode,
    setDevSettingsTourStep,
    setDevUiScaleSetting,
    subscribeDevHowToAutoPlayResume,
    triggerDevAutoPlayResume,
    wasDevLessonUserExitOrSkipRequested,
} from '../src/game/bus';
import {
    DEV_WATCHDOG_TIMEOUT_MS,
    beginDevWatchdog,
    buildDevDebugInfoSnapshot,
    clearAllDevWatchdogs,
    clearDevConsoleErrorsForTest,
    clearDevUiScaleFallback1x,
    clearDevWatchdogAlert,
    finishDevWatchdog,
    formatDevDebugInfoText,
    getDevWatchdogAlert,
    getLast20ConsoleErrors,
    getLastDevError,
    recordDevConsoleError,
    registerDevDiagnosticsLanguageResolver,
    runWithDevUiScaleFallback,
} from '../src/game/devDiagnostics';
import {
    computeReadableMinimums,
    formatDevUiScaleReadout,
    formatUiScaleFactor,
} from '../src/game/devUiScale';
import {
    createPixiHowToPopup,
    createPixiNotices,
    createPixiPopup,
} from '../src/game/pixiPopup';
import { DEMO_COACH_EN, DEMO_COACH_TRANSLATIONS } from '../src/ui/demoCoachI18n';
import { DEMO_LESSON_SLOTS } from '../src/game/demoLessons';
import {
    COACH_SPOTLIGHT_DIM_ALPHA,
    classifyCoachGridContext,
    computeCaptionCardPlacement,
    computeCoachPointerPlacement,
    computeCoachStepWaitMs,
    createPixiCoach,
    type PixiCoachLesson,
} from '../src/game/pixiCoach';
import { buildSettingsTourSteps, createPixiSettingsTourPopup } from '../src/game/pixiSettingsTour';
import { SETTINGS_TOUR_TEXT_EN, getSettingsTourText } from '../src/game/settingsTourText';
import {
    PIXI_SCRIPT_POPUP_OPTIONS,
    PRESET_RECORDING_SCRIPTS,
    cloneScriptSteps,
    isAutoPlayablePixiPopup,
    slugifyScriptName,
} from '../src/dev/DevRecordingScripts';
import {
    createPixiChipGroup,
    createPixiDivider,
    createPixiDropdown,
    createPixiIconButton,
    createPixiSectionHeader,
    createPixiSlider,
    createPixiToggle,
    findPixiControlById,
    getPixiControlId,
} from '../src/game/pixiFormControls';
import { createPixiScrollPanel } from '../src/game/pixiScrollPanel';
import { SETTINGS_CONTROL_IDS, createPixiMusicPopup, createPixiSettingsPopup } from '../src/game/pixiSettingsModal';
import {
    createPixiDailyMissionsPopup,
    createPixiMatchHistoryPopup,
    createPixiPrivacySafetyPopup,
} from '../src/game/pixiInfoModals';
import {
    SETTINGS_REGISTRY,
    SETTINGS_REGISTRY_BY_ID,
    STATIC_SETTING_IDS,
    getBgIdSlug,
    getMusicTrackLabelKey,
} from '../src/game/settingsRegistry';
import { BG_NAMES } from '../src/game/draw';
import { BGM_TRACKS } from '../src/game/music';
import { BOARD_THEME_LIST, DICE_STYLE_LIST } from '../src/game/themes';
import { TOKEN_STYLE_LIST } from '../src/game/tokens';
import { PRIVACY_POLICY_SECTIONS } from '../src/game/privacyPolicyData';
import { buildSampleMatchHistory, buildSampleProgression } from '../src/dev/devModalSampleData';
import { AI_PROFILE_STORAGE_KEY } from '../src/state/aiAdaptiveProfile';
import {
    getActiveAdSession,
    isInterstitialAdsEnabled,
    isRewardedAdsEnabled,
    showInterstitialAd,
    showRewardedAd,
} from '../src/sdk/adService';
import * as fs from 'node:fs';
import * as path from 'node:path';

function assert(cond: unknown, msg: string) {
    if (!cond) {
        console.error('❌ ASSERTION FAILED:', msg);
        process.exit(1);
    }
    console.log('✅', msg);
}

installPixiRenderGroupSafetyPatches();

// 1. Test sanitizeRenderGroupQueue eliminates destroyed / unpiped / renderGroup entries cleanly
{
    const root = new Container();
    const validGraphics = new Graphics();
    const destroyedSprite = new Sprite(Texture.EMPTY);
    destroyedSprite.destroy();
    const unpipedContainer = new Container();
    (unpipedContainer as any).renderPipeId = 'missingPipe';

    const fakeRenderGroup: any = {
        root,
        structureDidChange: false,
        childrenRenderablesToUpdate: {
            list: [validGraphics, destroyedSprite, unpipedContainer, null],
            index: 4,
        },
    };
    const fakeRenderPipes: any = {
        graphics: { validateRenderable: () => false },
        sprite: { validateRenderable: () => false },
        batch: { upload: () => {} },
    };

    const ok = sanitizeRenderGroupQueue(fakeRenderGroup, fakeRenderPipes);
    assert(ok === true, 'sanitizeRenderGroupQueue returns true for live root');
    assert(fakeRenderGroup.structureDidChange === true, 'sanitizeRenderGroupQueue marks structureDidChange=true when invalid entry is encountered');
    assert(fakeRenderGroup.childrenRenderablesToUpdate.index === 1, 'sanitizeRenderGroupQueue compacts invalid entries out of queue');
    assert(fakeRenderGroup.childrenRenderablesToUpdate.list[0] === validGraphics, 'sanitizeRenderGroupQueue preserves valid renderable');
    assert(fakeRenderGroup.childrenRenderablesToUpdate.list[1] === null, 'sanitizeRenderGroupQueue nulls cleared slots');
}

// 2. Test RenderGroupSystem._updateRenderGroups does not crash on missing pipe (validateRenderable guard)
{
    let uploaded = false;
    let built = false;
    const mockRenderer: any = {
        renderPipes: {
            batch: {
                upload: () => { uploaded = true; },
                buildStart: () => {},
                buildEnd: () => {},
            },
            blendMode: { buildStart: () => {}, buildEnd: () => {} },
            colorMask: { buildStart: () => {} },
            graphics: { validateRenderable: () => false },
            // Intentionally omit `text` pipe to simulate missing pipe / stale Text entry
        },
        globalUniforms: { start: () => {} },
    };
    const rgs = new RenderGroupSystem(mockRenderer);
    const root = new Container();
    const txt = new Text({ text: 'hello' });
    root.addChild(txt);
    root.enableRenderGroup();
    const rg = root.renderGroup!;
    rg.structureDidChange = false;
    rg.childrenRenderablesToUpdate.list[0] = txt as any;
    rg.childrenRenderablesToUpdate.index = 1;
    // Stub _buildInstructions so headless test does not need full WebGL context
    (rgs as any)._buildInstructions = () => { built = true; };

    let threw = false;
    try {
        (rgs as any)._updateRenderGroups(rg);
    } catch (e) {
        threw = true;
        console.error(e);
    }
    assert(!threw, 'RenderGroupSystem._updateRenderGroups does NOT throw TypeError on validateRenderable when pipe is missing');
    assert(built && uploaded, 'RenderGroupSystem safely falls back to rebuilding instructions and uploading batch');
}

// 3. Test ViewContainer.destroy does not re-enqueue destroyed child into RenderGroup.childrenRenderablesToUpdate
{
    const root = new Container();
    root.enableRenderGroup();
    const rg = root.renderGroup!;
    const sp = new Sprite(Texture.EMPTY);
    root.addChild(sp);
    rg.structureDidChange = false;
    rg.childrenRenderablesToUpdate.index = 0;

    sp.destroy();
    assert(rg.childrenRenderablesToUpdate.index === 0, 'ViewContainer.destroy suppresses trailing onViewUpdate enqueue into RenderGroup');
    assert(rg.structureDidChange === true, 'ViewContainer.destroy marks parent RenderGroup structureDidChange=true');

    // Also ensure RenderGroup.onChildViewUpdate skips destroyed/invalid children
    const rg2 = new RenderGroup();
    rg2.root = new Container();
    rg2.structureDidChange = false;
    rg2.onChildViewUpdate(sp);
    assert(rg2.childrenRenderablesToUpdate.index === 0 && rg2.structureDidChange === true, 'RenderGroup.onChildViewUpdate ignores destroyed child');
}

// 4. Test i18n subtitle removed "Premium" & live menu/modal translation keys across all 20 languages
{
    const forbidden = /premium|cao cấp|премиаль|پریمیم|پریمیوم|प्रीमियम|প্রিমিয়াম|ممتاز|プレミアム|프리미엄|高级|சிறந்த|ప్రీమియం/i;
    assert(LANGUAGE_OPTIONS.length === 20, `LANGUAGE_OPTIONS exposes all 20 languages (got ${LANGUAGE_OPTIONS.length})`);
    const menuKeys = [
        'pass', 'passD', 'tour', 'tourD', 'invite', 'inviteD', 'how', 'howD', 'history', 'historyD', 'settings', 'settingsD',
        'dailySpin', 'dailyDay', 'claim', 'nextReward', 'unlockedAllRewards', 'dailyMissions',
        'missionsTitle', 'musicTitle', 'micModalTitle', 'arenaTitle', 'arenaHostTitle', 'arenaInviteTitle',
    ];
    for (const { code } of LANGS) {
        const sub = tr(code, 'subtitle');
        assert(!forbidden.test(sub), `subtitle for '${code}' omits Premium wording: "${sub}"`);
        assert(sub.trim().length > 0, `subtitle for '${code}' is non-empty`);
        for (const k of menuKeys) {
            const val = tr(code, k);
            assert(val.trim().length > 0 && val !== k, `i18n key '${k}' translated cleanly for '${code}'`);
        }
    }
}

// 5. Test updatePrefs sync & mobile landscape viewport detection
{
    const prevLang = store.get().settings.lang;
    updatePrefs({ language: 'es' });
    assert(store.get().settings.lang === 'es', 'updatePrefs({ language }) syncs store.settings.lang');
    updatePrefs({ language: 'ur' });
    assert(store.get().settings.lang === 'ur', 'updatePrefs({ language }) switches to ur');
    updatePrefs({ language: prevLang });
    assert(store.get().settings.lang === prevLang, 'updatePrefs({ language }) restores prior language');

    assert(isMobileLandscapeViewport(667, 375) === true, '667x375 detects mobile landscape');
    assert(isMobileLandscapeViewport(844, 390) === true, '844x390 detects mobile landscape');
    assert(isMobileLandscapeViewport(390, 844) === false, '390x844 is portrait');
    assert(isMobileLandscapeViewport(1024, 768) === false, '1024x768 is desktop/tablet landscape');
}

// 6. Compliance assertions: Rewarded/Interstitial ads gated until approved SDK; no $Purse/Marvel/Superhero UI strings
{
    assert(isRewardedAdsEnabled() === false, 'isRewardedAdsEnabled() is false until an approved ad SDK attaches');
    assert(isInterstitialAdsEnabled() === false, 'isInterstitialAdsEnabled() is false until an approved ad SDK attaches');

    let rewardedFallbackCalled = false;
    showRewardedAd({
        placement: 'test_free_unlock',
        onAdComplete: () => {
            rewardedFallbackCalled = true;
        },
    });
    assert(rewardedFallbackCalled && getActiveAdSession() === null, 'showRewardedAd completes immediately as free unlock with no simulated ad overlay when unapproved');

    let interstitialFallbackCalled = false;
    showInterstitialAd({
        placement: 'test_transition',
        onAdComplete: () => {
            interstitialFallbackCalled = true;
        },
    });
    assert(interstitialFallbackCalled && getActiveAdSession() === null, 'showInterstitialAd continues cleanly with no simulated ad overlay when unapproved');

    const postGameSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/PostGameSummary.tsx'), 'utf8');
    assert(!postGameSrc.includes('$Purse') && postGameSrc.includes('CASUAL'), 'PostGameSummary removes $Purse currency and labels standings CASUAL');

    const tokensSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/tokens.ts'), 'utf8');
    assert(!/Iron Man|Captain America|Spider-Man|Superhero Orchestra/i.test(tokensSrc), 'tokens.ts omits trademarked Marvel character names');
}

// 7. Pixi Info Modals (History, Daily Missions & Gem Shop, Privacy Policy) translations, sample data, dev test & return stack
{
    const infoKeys = Object.keys(INFO_MODAL_EN);
    assert(infoKeys.length >= 60, `INFO_MODAL_EN defines full chrome dictionary (got ${infoKeys.length} keys)`);
    for (const { code } of LANGS) {
        const langDict = INFO_MODAL_TRANSLATIONS[code];
        assert(Boolean(langDict), `INFO_MODAL_TRANSLATIONS has entry for '${code}'`);
        for (const k of infoKeys) {
            const v = tr(code, k);
            assert(typeof v === 'string' && v.trim().length > 0 && v !== k, `tr('${code}', '${k}') resolves cleanly`);
        }
    }

    assert(isModalDevPixiPopupTest('history_modal') === true, 'isModalDevPixiPopupTest includes history_modal');
    assert(isModalDevPixiPopupTest('missions_modal') === true, 'isModalDevPixiPopupTest includes missions_modal');
    assert(isModalDevPixiPopupTest('privacy_modal') === true, 'isModalDevPixiPopupTest includes privacy_modal');

    const policyText = PRIVACY_POLICY_SECTIONS.map((s) => `${s.heading} ${(s.bullets || []).join(' ')} ${s.paragraph || ''}`).join(' ');
    assert(PRIVACY_POLICY_SECTIONS.length === 4, 'PRIVACY_POLICY_SECTIONS has all 4 compliance sections');
    assert(policyText.includes('RAM'), 'Privacy Policy retains RAM-only voice & chat text');
    assert(policyText.includes(AI_PROFILE_STORAGE_KEY), 'Privacy Policy cites exact AI_PROFILE_STORAGE_KEY');
    assert(policyText.includes('strictly virtual') && policyText.includes('Casual'), 'Privacy Policy states virtual-only and Casual terms');
    assert(policyText.includes('Cosmic Guardians') && policyText.includes('Epic Arena Orchestra'), 'Privacy Policy retains original artwork/audio rights');

    const sampleHist = buildSampleMatchHistory();
    const sampleProg = buildSampleProgression();
    assert(sampleHist.length >= 10 && sampleHist.some((m) => m.won) && sampleHist.some((m) => !m.won) && sampleHist.some((m) => m.isOnline), 'buildSampleMatchHistory returns rich local/online win/loss sample records');
    assert(sampleProg.dailyMissions.tasks.length === 3 && sampleProg.dailyStreak.streakCurrency > 0, 'buildSampleProgression returns completed tasks & streak currency');

    const prevModal = store.get().modal;
    const prevReturn = store.get().returnModal;
    store.patch({ modal: 'settings', returnModal: null });
    store.openChildModal('privacy');
    assert(store.get().modal === 'privacy' && store.get().returnModal === 'settings', 'openChildModal saves parent settings modal');
    store.closeModal();
    assert(store.get().modal === 'settings' && store.get().returnModal === null, 'closeModal restores parent settings modal and clears returnModal');

    store.patch({ modal: 'multiplayer', returnModal: null });
    store.openChildModal('privacy');
    assert(store.get().modal === 'privacy' && store.get().returnModal === 'multiplayer', 'openChildModal saves parent multiplayer modal');
    store.closeModal();
    assert(store.get().modal === 'multiplayer' && store.get().returnModal === null, 'closeModal restores parent multiplayer modal');

    store.patch({ modal: 'settings', returnModal: null });
    store.openChildModal('history');
    store.patch({ modal: null });
    assert(store.get().modal === null && store.get().returnModal === null, 'patch({ modal: null }) clears returnModal');
    store.patch({ modal: prevModal, returnModal: prevReturn });
}

// 8. Recording UI, 13 Preset Recording Scripts, Dev Bus Resume/Bridge, and Open-Popup Resize Preservation
{
    const expectedIds = [
        'settings_tour',
        'settings_tour_part_1',
        'settings_tour_part_2',
        'settings_tour_part_3',
        'settings_tour_part_4',
        'how_to_play',
        'match_history',
        'daily_missions',
        'privacy',
        'game_paused',
        'save_your_token',
        'gul_or_pass',
        'missed_capture',
        'demo_howto_basics',
        'demo_rule_exit_double6',
        'demo_rule_capture_bonus',
        'demo_rule_poora_total',
        'demo_rule_safe_squares',
        'demo_rule_pairs_stacks',
        'demo_rule_abandoned_pair',
        'demo_rule_capture_quota_penalty',
        'demo_rule_save_your_token',
        'demo_rule_gul_or_pass',
        'demo_rule_lucky7_and_wish',
        'demo_rule_colored_path_win',
        'demo_rule_rivalry',
        'demo_rule_turn_timer',
        'play_all',
        'play_all_part_1',
        'play_all_part_2',
        'play_all_part_3',
        'play_all_part_4',
    ];
    assert(PRESET_RECORDING_SCRIPTS.length === 32, `PRESET_RECORDING_SCRIPTS has 32 presets (got ${PRESET_RECORDING_SCRIPTS.length})`);
    for (const id of expectedIds) {
        const p = PRESET_RECORDING_SCRIPTS.find((x) => x.id === id);
        assert(Boolean(p && p.steps.length > 0 && p.slug.length > 0), `Preset recording script '${id}' configured with steps and slug`);
    }
    assert(slugifyScriptName('How to Play (all cards)') === 'how-to-play-all-cards', 'slugifyScriptName normalizes custom script titles cleanly');
    assert(
        isAutoPlayablePixiPopup('settings_tour') &&
            isAutoPlayablePixiPopup('howto_modal') &&
            isAutoPlayablePixiPopup('history_modal') &&
            isAutoPlayablePixiPopup('missions_modal') &&
            isAutoPlayablePixiPopup('privacy_modal') &&
            !isAutoPlayablePixiPopup('pause'),
        'isAutoPlayablePixiPopup matches auto-playable Pixi modals only',
    );
    assert(
        isModalDevPixiPopupTest('settings_tour') === true &&
            PIXI_SCRIPT_POPUP_OPTIONS.some((o) => o.kind === 'settings_tour'),
        'settings_tour registered in modal test & recording script popup options',
    );
    const cloned = cloneScriptSteps(PRESET_RECORDING_SCRIPTS[0].steps);
    assert(cloned.length === 1 && cloned[0].id !== PRESET_RECORDING_SCRIPTS[0].steps[0].id, 'cloneScriptSteps generates unique step IDs');

    // Bus auto-play mode & resume trigger
    setDevHowToAutoPlayMode('paused');
    assert(getDevHowToAutoPlayMode() === 'paused', 'setDevHowToAutoPlayMode tracks paused state');
    let resumeCalls = 0;
    const unsubRes = subscribeDevHowToAutoPlayResume(() => {
        resumeCalls++;
    });
    triggerDevAutoPlayResume();
    assert(resumeCalls === 1, 'triggerDevAutoPlayResume notifies subscribers');
    unsubRes();
    setDevHowToAutoPlay({ enabled: false });
    assert(getDevHowToAutoPlayMode() === 'off', 'disabling dev auto-play resets mode to off');

    // Recorder bridge registration
    const prevBridge = getDevRecorderBridge();
    registerDevRecorderBridge({
        startRecording: async () => true,
        stopRecording: () => {},
        stopRecordingAndWait: async () => true,
        getState: () => ({
            recording: true,
            benchmarking: null,
            elapsedSec: 5,
            presetId: 'high',
            slowWarning: null,
            errorMsg: null,
        }),
    });
    assert(getDevRecorderBridge()?.getState().recording === true, 'registerDevRecorderBridge exposes live recorder state');
    registerDevRecorderBridge(prevBridge);

    // Verify Pixi info modal resize() preserves scroll & FloatingControls keeps DevPopupTestMenu mounted during recording
    const infoModalsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/pixiInfoModals.ts'), 'utf8');
    const resizeBlocks = infoModalsSrc.match(/resize\(\)\s*\{[\s\S]*?\n\s*\},/g) || [];
    assert(
        resizeBlocks.length === 3 && resizeBlocks.every((b) => b.includes('renderPopup(true)') && !b.includes('popup.resize()')),
        'All 3 pixiInfoModals resize() handlers call renderPopup(true) to preserve scroll position across recording resize',
    );
    const floatingSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/FloatingControls.tsx'), 'utf8');
    assert(
        floatingSrc.includes('<DevPopupTestMenu') && !floatingSrc.includes('!devRecording && <DevPopupTestMenu'),
        'FloatingControls keeps DevPopupTestMenu mounted while recording',
    );
}

// 9. Part 1 Pixi Settings: 20-locale i18n, reusable form controls, stable IDs, dev preview, and temp React panel
{
    const settingsKeys = Object.keys(SETTINGS_EN);
    assert(settingsKeys.length === 148, `Expected 148 merged Part 1 + Part 2 Settings keys, got ${settingsKeys.length}`);
    for (const { code } of LANGS) {
        const langDict = SETTINGS_TRANSLATIONS[code];
        assert(Boolean(langDict), `SETTINGS_TRANSLATIONS has entry for '${code}'`);
        for (const k of settingsKeys) {
            const v = tr(code, k, {
                n: '150',
                s: '90',
                level: '4',
                key: AI_PROFILE_STORAGE_KEY,
                item: 'Sample',
                cost: '75',
            });
            assert(typeof v === 'string' && v.trim().length > 0 && v !== k, `tr('${code}', '${k}') resolves cleanly`);
        }
    }

    assert(isModalDevPixiPopupTest('settings_modal') === true, 'isModalDevPixiPopupTest includes settings_modal');
    assert(isModalDevPixiPopupTest('music_modal') === true, 'isModalDevPixiPopupTest includes music_modal');
    assert(isAutoPlayablePixiPopup('settings_modal') === true, 'isAutoPlayablePixiPopup includes settings_modal');
    assert(
        PIXI_SCRIPT_POPUP_OPTIONS.some((o) => o.kind === 'settings_modal'),
        'PIXI_SCRIPT_POPUP_OPTIONS registers settings_modal',
    );
    assert(
        PIXI_SCRIPT_POPUP_OPTIONS.some((o) => o.kind === 'music_modal'),
        'PIXI_SCRIPT_POPUP_OPTIONS registers music_modal',
    );

    // Exercise reusable Pixi form controls headless & verify stable ID lookup + bounds/value APIs
    const hadDoc = Object.prototype.hasOwnProperty.call(globalThis, 'document');
    const prevDoc = (globalThis as any).document;
    const hadCtx2d = Object.prototype.hasOwnProperty.call(globalThis, 'CanvasRenderingContext2D');
    const prevCtx2d = (globalThis as any).CanvasRenderingContext2D;
    if (!prevCtx2d) {
        (globalThis as any).CanvasRenderingContext2D = function CanvasRenderingContext2D() {};
    }
    if (!prevDoc) {
        const fakeCtx: any = {
            font: '12px sans-serif',
            textAlign: 'left',
            textBaseline: 'alphabetic',
            fillStyle: '#fff',
            strokeStyle: '#000',
            lineWidth: 1,
            measureText: (txt: string) => ({
                width: Math.max(8, (txt?.length || 1) * 7),
                actualBoundingBoxAscent: 10,
                actualBoundingBoxDescent: 3,
                fontBoundingBoxAscent: 11,
                fontBoundingBoxDescent: 3,
            }),
            fillText: () => {},
            strokeText: () => {},
            clearRect: () => {},
            save: () => {},
            restore: () => {},
            scale: () => {},
            setTransform: () => {},
        };
        (globalThis as any).document = {
            createElement: (tag: string) =>
                tag === 'canvas'
                    ? { width: 256, height: 64, getContext: () => fakeCtx }
                    : {},
        };
    }

    try {
        const stage = new Container();
        const root = new Container();
        const overlayLayer = new Container();
        stage.addChild(root, overlayLayer);
        const mockApp: any = {
            stage,
            screen: { width: 1280, height: 720 },
            renderer: {},
        };
        const noopRender = () => {};

        const divider = createPixiDivider({ id: 'ctrl.divider', width: 280 });
        const header = createPixiSectionHeader({
            id: 'ctrl.header',
            title: 'Board',
            icon: '🎯',
            width: 280,
            scale: 1,
            rtl: false,
        });
        const toggle = createPixiToggle({
            id: 'setting.rotate',
            label: 'Rotate board',
            value: true,
            width: 280,
            scale: 1,
            rtl: false,
            onChange: () => {},
            requestRender: noopRender,
        });
        const slider = createPixiSlider({
            id: 'setting.tilt',
            app: mockApp,
            label: 'Camera Tilt',
            value: 52,
            min: 20,
            max: 90,
            step: 1,
            unitSuffix: '°',
            width: 280,
            scale: 1,
            rtl: true,
            onChange: () => {},
            requestRender: noopRender,
        });
        const chips = createPixiChipGroup<number>({
            id: 'setting.timer',
            label: 'Turn Timer',
            options: [
                { value: 0, label: 'Off' },
                { value: 60, label: '60s' },
                { value: 90, label: '90s' },
            ],
            value: 90,
            width: 280,
            scale: 1,
            rtl: true,
            onChange: () => {},
            requestRender: noopRender,
        });
        const dropdown = createPixiDropdown<string>({
            id: 'setting.language',
            app: mockApp,
            label: 'Language',
            options: LANGUAGE_OPTIONS.map((o) => ({ value: o.code, label: o.label })),
            value: 'ur',
            width: 280,
            scale: 1,
            rtl: true,
            overlayParent: overlayLayer,
            onChange: () => {},
            requestRender: noopRender,
        });
        const button = createPixiIconButton({
            id: 'setting.earnGems',
            icon: '💎',
            label: 'Earn Gems',
            width: 280,
            scale: 1,
            rtl: false,
            onClick: () => {},
            requestRender: noopRender,
        });

        root.addChild(
            divider.container,
            header.container,
            toggle.container,
            slider.container,
            chips.container,
            dropdown.container,
            button.container,
        );

        assert(getPixiControlId(toggle.container) === 'setting.rotate', 'getPixiControlId reads stable control ID');
        assert(findPixiControlById(root, 'setting.tilt') === slider.container, 'findPixiControlById locates setting.tilt');
        assert(findPixiControlById(root, 'setting.language') === dropdown.container, 'findPixiControlById locates setting.language');
        assert(findPixiControlById(root, 'setting.timer') === chips.container, 'findPixiControlById locates setting.timer');
        assert(findPixiControlById(root, 'setting.earnGems') === button.container, 'findPixiControlById locates setting.earnGems');

        slider.setValue(120);
        assert(slider.getValue() === 90, 'createPixiSlider clamps value to max (90)');
        slider.setValue(5);
        assert(slider.getValue() === 20, 'createPixiSlider clamps value to min (20)');
        toggle.setValue(false);
        assert(toggle.getValue() === false, 'createPixiToggle updates value cleanly');
        chips.setValue(60);
        assert(chips.getValue() === 60, 'createPixiChipGroup updates selected value cleanly');
        dropdown.setValue('ar');
        assert(dropdown.getValue() === 'ar' && !dropdown.isOpen(), 'createPixiDropdown supports 20 languages and closes cleanly');
        stage.destroy({ children: true });
    } finally {
        if (!prevDoc) {
            if (hadDoc) {
                (globalThis as any).document = prevDoc;
            } else {
                delete (globalThis as any).document;
            }
        }
        if (!prevCtx2d) {
            if (hadCtx2d) {
                (globalThis as any).CanvasRenderingContext2D = prevCtx2d;
            } else {
                delete (globalThis as any).CanvasRenderingContext2D;
            }
        }
    }

    // Source guards: Part 2 Pixi Settings & Music Picker wired, registry complete, temp React panels removed
    const settingsModalSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/pixiSettingsModal.ts'), 'utf8');
    for (const staticId of STATIC_SETTING_IDS) {
        assert(settingsModalSrc.includes(`'${staticId}'`), `pixiSettingsModal wires static setting ID '${staticId}'`);
    }
    assert(
        new Set(SETTINGS_CONTROL_IDS).size === SETTINGS_REGISTRY.length && SETTINGS_REGISTRY.length >= 90,
        `SETTINGS_REGISTRY has unique entries (${SETTINGS_REGISTRY.length})`,
    );
    BG_NAMES.forEach((_, idx) => {
        assert(
            SETTINGS_REGISTRY_BY_ID.has(`setting.arena.${getBgIdSlug(idx)}`),
            `SETTINGS_REGISTRY includes setting.arena.${getBgIdSlug(idx)}`,
        );
    });
    BOARD_THEME_LIST.forEach((b) => {
        assert(SETTINGS_REGISTRY_BY_ID.has(`setting.board.${b.id}`), `SETTINGS_REGISTRY includes setting.board.${b.id}`);
    });
    TOKEN_STYLE_LIST.forEach((t) => {
        assert(SETTINGS_REGISTRY_BY_ID.has(`setting.token.${t.id}`), `SETTINGS_REGISTRY includes setting.token.${t.id}`);
    });
    DICE_STYLE_LIST.forEach((d) => {
        assert(SETTINGS_REGISTRY_BY_ID.has(`setting.dice.${d.id}`), `SETTINGS_REGISTRY includes setting.dice.${d.id}`);
    });
    BGM_TRACKS.forEach((track) => {
        assert(
            SETTINGS_REGISTRY_BY_ID.has(`setting.music.track.${track.id}`),
            `SETTINGS_REGISTRY includes setting.music.track.${track.id}`,
        );
        assert(
            Boolean(SETTINGS_EN[getMusicTrackLabelKey(track.id)]),
            `SETTINGS_EN includes track translation key for ${track.id}`,
        );
    });
    const usedSettingLiterals = Array.from(settingsModalSrc.matchAll(/['"`](setting\.[a-zA-Z0-9_.]+)['"`]/g));
    for (const m of usedSettingLiterals) {
        assert(
            SETTINGS_REGISTRY_BY_ID.has(m[1]),
            `All pixiSettingsModal setting IDs are registered (checked '${m[1]}')`,
        );
    }
    assert(
        settingsModalSrc.includes('scrollToItem(') &&
            settingsModalSrc.includes('getSectionIds(') &&
            settingsModalSrc.includes('createPixiMusicPopup(') &&
            settingsModalSrc.includes('drawFullScreenTokenCelebration(') &&
            settingsModalSrc.includes("input.type = 'file'"),
        'pixiSettingsModal implements full Part 2 controls, hidden audio file input, token celebration preview & Music Picker',
    );

    const modalsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/Modals.tsx'), 'utf8');
    assert(
        !modalsSrc.includes('SettingsTempPanel') &&
            !modalsSrc.includes('MusicPicker') &&
            !modalsSrc.includes('TokenMiniPortrait') &&
            !modalsSrc.includes('settings-temp-react-panel') &&
            modalsSrc.includes('<PixiInfoModalHost kind="settings"') &&
            modalsSrc.includes('<PixiInfoModalHost kind="music"'),
        'Modals.tsx removed temporary React Settings & MusicPicker panels and routes both to PixiInfoModalHost',
    );

    const devMenuSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/dev/DevPopupTestMenu.tsx'), 'utf8');
    assert(
        devMenuSrc.includes("label: 'Settings (Pixi)'") &&
            devMenuSrc.includes("pixiKind: 'settings_modal'") &&
            devMenuSrc.includes("label: 'Music Picker (Pixi)'") &&
            devMenuSrc.includes("pixiKind: 'music_modal'") &&
            !devMenuSrc.includes('Settings (React Temp Sample)'),
        'DevPopupTestMenu includes Settings (Pixi) & Music Picker (Pixi) sample preview without old React temp sample',
    );
}

// 10. Performance optimizations & Clear Data plain-language copy
{
    const clearCopyKeys = ['settingsClearAiBody', 'settingsClearFeedbackReset', 'settingsClearFeedbackKept'] as const;
    for (const { code } of LANGS) {
        for (const k of clearCopyKeys) {
            const txt = SETTINGS_TRANSLATIONS[code]?.[k] || '';
            assert(
                txt.trim().length > 0 && !txt.includes('{key}') && !txt.includes(AI_PROFILE_STORAGE_KEY),
                `SETTINGS_TRANSLATIONS['${code}'].${k} omits technical storage key and '{key}'`,
            );
        }
    }
    const settingsModalSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/pixiSettingsModal.ts'), 'utf8');
    assert(
        !settingsModalSrc.includes(AI_PROFILE_STORAGE_KEY),
        'pixiSettingsModal.ts omits raw technical storage key from player-facing UI',
    );

    const ludoSceneSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/ludoScene.ts'), 'utf8');
    assert(
        ludoSceneSrc.includes('isFullScreenModalOpen') &&
            ludoSceneSrc.includes('shouldRenderScene') &&
            ludoSceneSrc.includes('syncBgFill') &&
            !ludoSceneSrc.includes('lastModalBgRenderMs') &&
            ludoSceneSrc.includes('if (!fullModalOpen) {\n            pixiNotices.tick(now);'),
        'ludoScene.ts pauses background board, dice, tokens, hand, particles, and notices behind full-screen modals without periodic 500ms redraws',
    );

    const formControlsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/pixiFormControls.ts'), 'utf8');
    const popupSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/pixiPopup.ts'), 'utf8');
    const infoModalsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/pixiInfoModals.ts'), 'utf8');
    assert(
        !formControlsSrc.includes('setPixiTextureCache') &&
            !popupSrc.includes('setPixiTextureCache') &&
            !infoModalsSrc.includes('setPixiTextureCache') &&
            !settingsModalSrc.includes('setPixiTextureCache'),
        'Micro-caching is completely removed from form controls, chips, buttons, and small labels',
    );

    const devMenuPerfSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/dev/DevPopupTestMenu.tsx'), 'utf8');
    const floatingPerfSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/FloatingControls.tsx'), 'utf8');
    assert(
        devMenuPerfSrc.includes('DEV_PIXI_PERF_MODES') &&
            devMenuPerfSrc.includes('Perf mode:') &&
            floatingPerfSrc.includes('DEV_PIXI_PERF_MODES') &&
            floatingPerfSrc.includes("getDevActiveScrollPanel('settings')") &&
            floatingPerfSrc.includes('longestFrameMs') &&
            floatingPerfSrc.includes('longTasks'),
        'DevPopupTestMenu exposes 3-way Perf mode switch and FloatingControls Test FPS benchmarks Settings scroll across all 3 Perf modes',
    );

    // Exercise scroll panel culling, RenderGroup dirty signaling, Perf mode switching, and bounded static caching
    const hadWin = Object.prototype.hasOwnProperty.call(globalThis, 'window');
    const prevWin = (globalThis as any).window;
    const hadDoc = Object.prototype.hasOwnProperty.call(globalThis, 'document');
    const prevDoc = (globalThis as any).document;
    const hadCtx2d = Object.prototype.hasOwnProperty.call(globalThis, 'CanvasRenderingContext2D');
    const prevCtx2d = (globalThis as any).CanvasRenderingContext2D;
    if (!prevCtx2d) {
        (globalThis as any).CanvasRenderingContext2D = function CanvasRenderingContext2D() {};
    }
    if (!prevDoc) {
        const fakeCtx: any = {
            font: '12px sans-serif',
            textAlign: 'left',
            textBaseline: 'alphabetic',
            fillStyle: '#fff',
            strokeStyle: '#000',
            lineWidth: 1,
            measureText: (txt: string) => ({
                width: Math.max(8, (txt?.length || 1) * 7),
                actualBoundingBoxAscent: 10,
                actualBoundingBoxDescent: 3,
                fontBoundingBoxAscent: 11,
                fontBoundingBoxDescent: 3,
            }),
            fillText: () => {},
            strokeText: () => {},
            clearRect: () => {},
            save: () => {},
            restore: () => {},
            scale: () => {},
            setTransform: () => {},
        };
        (globalThis as any).document = {
            createElement: (tag: string) =>
                tag === 'canvas' ? { width: 256, height: 64, getContext: () => fakeCtx } : {},
            addEventListener: () => {},
            removeEventListener: () => {},
        };
    }
    if (!prevWin) {
        (globalThis as any).window = {
            addEventListener: () => {},
            removeEventListener: () => {},
            requestAnimationFrame: () => 1,
            cancelAnimationFrame: () => {},
            devicePixelRatio: 1,
        };
    }

    const prevPerfMode = getDevPixiPerfMode();
    assert(
        prevPerfMode === 'none' &&
            DEV_PIXI_PERF_MODES.map((m) => m.id).join(',') === 'none,culling,culling_cache',
        "Perf mode (a) 'none' (No culling or caching) is default everywhere while (b) and (c) remain dev options",
    );
    try {
        const mockCanvas: any = {
            addEventListener: () => {},
            removeEventListener: () => {},
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }),
        };
        const mockApp: any = {
            canvas: mockCanvas,
            screen: { width: 960, height: 540 },
            renderer: {},
            stage: new Container(),
            render: () => {},
        };
        const sp = createPixiScrollPanel({
            app: mockApp,
            width: 320,
            height: 200,
            cullMarginPx: 20,
            onRequestRender: () => {},
        });
        assert(Boolean((sp.content as any).isRenderGroup), 'createPixiScrollPanel enables RenderGroup on scroll content');

        const topRow = new Container();
        topRow.y = 0;
        const midRow = new Container();
        midRow.y = 420;
        const botRow = new Container();
        botRow.y = 840;
        sp.content.addChild(topRow, midRow, botRow);
        sp.registerCullNodes([
            { node: topRow, y: 0, height: 100 },
            { node: midRow, y: 420, height: 100 },
            { node: botRow, y: 840, height: 100 },
        ]);
        sp.setItems([topRow, midRow, botRow]);
        sp.setContentHeight(1000);

        // In default mode (a) 'none', no row is ever hidden or blank at any scroll offset
        const checkAllVisibleModeA = () =>
            topRow.visible &&
            midRow.visible &&
            botRow.visible &&
            topRow.globalDisplayStatus === 7 &&
            midRow.globalDisplayStatus === 7 &&
            botRow.globalDisplayStatus === 7 &&
            getTrackedPixiCacheStats().count === 0;
        assert(checkAllVisibleModeA(), "Default mode (a) keeps all scroll items visible at mount (never blanks)");
        for (const targetY of [0, 220, 420, 800, 350, 0]) {
            sp.scrollTo(targetY, 0);
            assert(checkAllVisibleModeA(), `Default mode (a) never hides or blanks items at scrollY=${targetY}`);
        }
        sp.scrollBy(300);
        assert(checkAllVisibleModeA(), "Default mode (a) keeps all items visible after scrollBy()");

        // Switch to dev option (b) 'culling' to verify culling + un-cull safety
        setDevPixiPerfMode('culling');
        sp.scrollTo(0, 0);
        let vpEvents = 0;
        const unsubVp = sp.onViewportChange(() => {
            vpEvents++;
        });
        assert(topRow.visible === true && midRow.visible === false && botRow.visible === false, 'Scroll panel culls off-screen rows initially');
        assert(sp.isBoundsVisible(0, 100, 20) === true && sp.isBoundsVisible(840, 100, 20) === false, 'isBoundsVisible accurately reports viewport overlap');

        // Simulate initial render pass clearing structureDidChange before scrolling
        (sp.content as any).renderGroup.structureDidChange = false;
        sp.scrollTo(400, 0);
        assert(
            vpEvents >= 1 &&
                topRow.visible === false &&
                midRow.visible === true &&
                botRow.visible === false &&
                (sp.content as any).renderGroup.structureDidChange === true,
            'Scroll panel updates culling, notifies viewport listeners, and marks parent RenderGroup dirty when scrolled',
        );

        // Scroll bottom -> top quickly and back to ensure no row remains stuck blank/culled
        sp.scrollTo(800, 0);
        assert(botRow.visible === true && topRow.visible === false, 'Bottom row un-culls cleanly when scrolled to bottom');
        sp.scrollTo(0, 0);
        assert(topRow.visible === true && botRow.visible === false, 'Top row un-culls cleanly when scrolled back to top');

        // Switching Perf mode to 'none' restores every culled row visible
        setDevPixiPerfMode('none');
        assert(topRow.visible === true && midRow.visible === true && botRow.visible === true, "Perf mode 'none' keeps all rows visible without culling");
        setDevPixiPerfMode('culling');
        assert(topRow.visible === true && midRow.visible === false && botRow.visible === false, "Switching back to 'culling' re-applies viewport culling");
        unsubVp();

        // Form controls remain uncached (zero per-control micro-caches)
        const uncachedToggle = createPixiToggle({
            id: 'setting.perfToggle',
            label: 'Perf Toggle',
            value: true,
            width: 260,
            scale: 1,
            rtl: false,
            onChange: () => {},
            requestRender: () => {},
        });
        const uncachedHeader = createPixiSectionHeader({
            id: 'header.perf',
            title: 'Perf Section',
            width: 260,
            scale: 1,
            rtl: false,
        });
        const uncachedDivider = createPixiDivider({ id: 'divider.perf', width: 260 });
        assert(
            !(uncachedToggle.container as any).isCachedAsTexture &&
                !(uncachedHeader.container as any).isCachedAsTexture &&
                !(uncachedDivider.container as any).isCachedAsTexture,
            'Small form controls stay uncached to avoid 242+ micro render targets',
        );
        uncachedToggle.container.destroy({ children: true });
        uncachedHeader.container.destroy({ children: true });
        uncachedDivider.container.destroy({ children: true });

        // Bounded texture caching in 'culling_cache' mode rejects hidden nodes and enforces group/pixel caps
        clearAllTrackedPixiCaches();
        setDevPixiPerfMode('culling_cache');
        const hiddenStatic = new Container();
        hiddenStatic.visible = false;
        assert(setLimitedPixiTextureCache(hiddenStatic, 300, 80, true) === false, 'Limited cache refuses hidden/culled node so it never bakes empty pixels');
        hiddenStatic.destroy({ children: true });

        const cachedNodes: Container[] = [];
        const rootVis = new Container();
        for (let i = 0; i < MAX_PIXI_CACHED_GROUPS + 3; i++) {
            const g = new Container();
            rootVis.addChild(g);
            cachedNodes.push(g);
            setLimitedPixiTextureCache(g, 300, 120, true);
        }
        const statsAfterCap = getTrackedPixiCacheStats();
        assert(
            statsAfterCap.count <= MAX_PIXI_CACHED_GROUPS &&
                statsAfterCap.totalPixels > 0 &&
                statsAfterCap.totalPixels <= MAX_PIXI_CACHED_PIXELS,
            `Limited cache enforces max groups (${statsAfterCap.count}<=${MAX_PIXI_CACHED_GROUPS}) and pixel cap (${statsAfterCap.totalPixels}<=${MAX_PIXI_CACHED_PIXELS})`,
        );
        clearAllTrackedPixiCaches();
        assert(getTrackedPixiCacheStats().count === 0, 'clearAllTrackedPixiCaches releases all cached static groups');
        rootVis.destroy({ children: true });
        sp.destroy();
    } finally {
        clearAllTrackedPixiCaches();
        setDevPixiPerfMode(prevPerfMode);
        if (!prevWin) {
            if (hadWin) (globalThis as any).window = prevWin;
            else delete (globalThis as any).window;
        }
        if (!prevDoc) {
            if (hadDoc) (globalThis as any).document = prevDoc;
            else delete (globalThis as any).document;
        }
        if (!prevCtx2d) {
            if (hadCtx2d) (globalThis as any).CanvasRenderingContext2D = prevCtx2d;
            else delete (globalThis as any).CanvasRenderingContext2D;
        }
    }
}

// 11. Demo Menu, Reusable Pixi Coach Engine, and 108-step Settings Tour
{
    // 11a. All Demo/Coach i18n keys exist across all 20 languages
    const demoKeys = Object.keys(DEMO_COACH_EN);
    assert(demoKeys.length >= 20, `DEMO_COACH_EN defines ${demoKeys.length} Demo/Coach keys`);
    for (const { code } of LANGS) {
        assert(Boolean(DEMO_COACH_TRANSLATIONS[code]), `DEMO_COACH_TRANSLATIONS has entry for '${code}'`);
        for (const k of demoKeys) {
            const val = tr(code, k, { n: '1', total: String(SETTINGS_REGISTRY.length) });
            assert(typeof val === 'string' && val.trim().length > 0 && val !== k, `tr('${code}', '${k}') resolves cleanly`);
        }
    }

    // 11b. Demo Menu lesson slots structure
    assert(DEMO_LESSON_SLOTS.length === 5, `DEMO_LESSON_SLOTS defines 5 lesson slots (got ${DEMO_LESSON_SLOTS.length})`);
    const bySlotId = new Map(DEMO_LESSON_SLOTS.map((s) => [s.id, s]));
    assert(
        bySlotId.get('howto')?.available === true &&
            bySlotId.get('howto')?.comingSoon === false &&
            bySlotId.get('settings_tour')?.available === true &&
            bySlotId.get('settings_tour')?.comingSoon === false &&
            bySlotId.get('rules')?.available === true &&
            bySlotId.get('rules')?.comingSoon === false &&
            bySlotId.get('strategy')?.available === true &&
            bySlotId.get('strategy')?.comingSoon === false &&
            bySlotId.get('play_all')?.available === true &&
            bySlotId.get('play_all')?.comingSoon === false,
        'DEMO_LESSON_SLOTS enables How to Play, Rules, Strategy, Settings Tour & Play All',
    );

    // 11c. Coach step timing & non-overlapping caption placement solver
    assert(
        computeCoachStepWaitMs({ text: 'Short' }, 'normal') === 4000,
        'computeCoachStepWaitMs enforces 2.5s min read + 1.5s wait (4000ms) for short copy',
    );
    assert(
        computeCoachStepWaitMs({ text: 'A'.repeat(100) }, 'normal') === 7500,
        'computeCoachStepWaitMs allocates 60ms/char (6000ms) + 1500ms wait (7500ms) for 100 chars',
    );
    assert(
        computeCoachStepWaitMs({ text: 'Ignored length', voiceDurationMs: 4200 }, 'normal') === 5700,
        'computeCoachStepWaitMs honors voiceDurationMs + 1500ms when available',
    );

    // Single-constant Coach backdrop dim keeps Settings readable behind spotlight
    assert(
        COACH_SPOTLIGHT_DIM_ALPHA > 0 && COACH_SPOTLIGHT_DIM_ALPHA <= 0.35,
        `COACH_SPOTLIGHT_DIM_ALPHA (${COACH_SPOTLIGHT_DIM_ALPHA}) softly dims without obscuring Settings`,
    );

    const placementCases = [
        { target: { x: 40, y: 50, width: 220, height: 48 }, sw: 960, sh: 540, rtl: false, label: 'top landscape' },
        { target: { x: 40, y: 430, width: 220, height: 50 }, sw: 960, sh: 540, rtl: true, label: 'bottom landscape RTL' },
        { target: { x: 20, y: 310, width: 160, height: 60 }, sw: 420, sh: 760, rtl: false, label: 'portrait left' },
        { target: { x: 220, y: 580, width: 170, height: 55 }, sw: 420, sh: 760, rtl: true, label: 'portrait bottom RTL' },
        { target: { x: 60, y: 48, width: 140, height: 44 }, sw: 1280, sh: 720, rtl: false, label: 'wide desktop top' },
        { target: { x: 300, y: 200, width: 320, height: 60 }, sw: 640, sh: 400, rtl: false, label: 'tight beside fallback' },
    ];
    for (const c of placementCases) {
        const cardW = Math.min(340, c.sw - 24);
        const cardH = 140;
        const pos = computeCaptionCardPlacement({
            target: c.target,
            cardW,
            cardH,
            screenW: c.sw,
            screenH: c.sh,
            gap: 54,
            rtl: c.rtl,
        });
        const cardRect = { x: pos.x, y: pos.y, width: cardW, height: cardH };
        const overlapX = Math.max(0, Math.min(pos.x + cardW, c.target.x + c.target.width) - Math.max(pos.x, c.target.x));
        const overlapY = Math.max(0, Math.min(pos.y + cardH, c.target.y + c.target.height) - Math.max(pos.y, c.target.y));
        assert(
            overlapX * overlapY === 0 &&
                pos.x >= 0 &&
                pos.y >= 0 &&
                pos.x + cardW <= c.sw &&
                pos.y + cardH <= c.sh,
            `computeCaptionCardPlacement avoids target overlap and fits viewport (${c.label}, side=${pos.side})`,
        );

        const ptr = computeCoachPointerPlacement({
            target: c.target,
            card: cardRect,
            side: pos.side,
            scale: 1,
        });
        if (ptr.visible) {
            const pOverlapX = Math.max(
                0,
                Math.min(ptr.bbox.x + ptr.bbox.width, cardRect.x + cardRect.width) - Math.max(ptr.bbox.x, cardRect.x),
            );
            const pOverlapY = Math.max(
                0,
                Math.min(ptr.bbox.y + ptr.bbox.height, cardRect.y + cardRect.height) - Math.max(ptr.bbox.y, cardRect.y),
            );
            assert(
                pOverlapX * pOverlapY === 0,
                `computeCoachPointerPlacement keeps pointer clear of caption card & buttons (${c.label}, side=${pos.side})`,
            );
        }
    }

    // 11d. Settings Tour covers all 108 registry entries in exact order
    const builtSteps = buildSettingsTourSteps('en');
    assert(
        builtSteps.length === SETTINGS_REGISTRY.length &&
            SETTINGS_REGISTRY.length === 108 &&
            builtSteps.every((s, idx) => s.targetId === SETTINGS_REGISTRY[idx].id && s.scrollToItem === SETTINGS_REGISTRY[idx].id),
        `buildSettingsTourSteps covers all ${SETTINGS_REGISTRY.length} registry entries in exact registry order`,
    );
    assert(
        Object.keys(SETTINGS_TOUR_TEXT_EN).length === SETTINGS_REGISTRY.length &&
            getSettingsTourText('setting.tilt', 'zz-missing').text === SETTINGS_TOUR_TEXT_EN['setting.tilt'].text,
        'getSettingsTourText falls back to English seamlessly when a translation is absent',
    );
    for (const translatedLang of [
        'ur',
        'hi',
        'es',
        'fr',
        'ar',
        'zh',
        'pt',
        'ru',
        'de',
        'it',
        'tr',
        'id',
        'bn',
        'fa',
        'ja',
        'ko',
        'ta',
        'te',
        'vi',
    ] as const) {
        const localized = getSettingsTourText('setting.language', translatedLang);
        assert(
            localized.text.trim().length > 0 && localized.text !== SETTINGS_TOUR_TEXT_EN['setting.language'].text,
            `getSettingsTourText returns localized '${translatedLang}' copy for setting.language`,
        );
    }

    // 11e. Headless Coach & Settings Tour lifecycle, conditional targets, pause/resume, live setLang, and sample-mode safety
    const hadWin = Object.prototype.hasOwnProperty.call(globalThis, 'window');
    const prevWin = (globalThis as any).window;
    const hadDoc = Object.prototype.hasOwnProperty.call(globalThis, 'document');
    const prevDoc = (globalThis as any).document;
    const hadCtx2d = Object.prototype.hasOwnProperty.call(globalThis, 'CanvasRenderingContext2D');
    const prevCtx2d = (globalThis as any).CanvasRenderingContext2D;
    const hadHtmlCanvas = Object.prototype.hasOwnProperty.call(globalThis, 'HTMLCanvasElement');
    const prevHtmlCanvas = (globalThis as any).HTMLCanvasElement;
    if (!prevCtx2d) {
        (globalThis as any).CanvasRenderingContext2D = function CanvasRenderingContext2D() {};
    }
    if (!prevDoc) {
        const fakeGrad = { addColorStop: () => {} };
        const baseCtx: Record<string, any> = {
            font: '12px sans-serif',
            textAlign: 'left',
            textBaseline: 'alphabetic',
            fillStyle: '#fff',
            strokeStyle: '#000',
            lineWidth: 1,
            globalAlpha: 1,
            shadowColor: 'transparent',
            shadowBlur: 0,
            measureText: (txt: string) => ({
                width: Math.max(8, (txt?.length || 1) * 7),
                actualBoundingBoxAscent: 10,
                actualBoundingBoxDescent: 3,
                fontBoundingBoxAscent: 11,
                fontBoundingBoxDescent: 3,
            }),
            createRadialGradient: () => fakeGrad,
            createLinearGradient: () => fakeGrad,
        };
        const fakeCtx: any = new Proxy(baseCtx, {
            get(target, prop) {
                if (prop in target) return target[prop as string];
                return () => {};
            },
        });
        class FakeHTMLCanvasElement {
            width = 256;
            height = 64;
            style: Record<string, any> = {};
            getContext() {
                return fakeCtx;
            }
            toDataURL() {
                return '';
            }
        }
        if (!prevHtmlCanvas) {
            (globalThis as any).HTMLCanvasElement = FakeHTMLCanvasElement;
        }
        (globalThis as any).document = {
            createElement: (tag: string) =>
                tag === 'canvas'
                    ? new FakeHTMLCanvasElement()
                    : { style: {}, click: () => {}, setAttribute: () => {}, remove: () => {} },
            addEventListener: () => {},
            removeEventListener: () => {},
            body: { appendChild: () => {}, removeChild: () => {} },
        };
    }
    if (!prevWin) {
        (globalThis as any).window = {
            addEventListener: () => {},
            removeEventListener: () => {},
            requestAnimationFrame: () => 1,
            cancelAnimationFrame: () => {},
            setTimeout: (...args: any[]) => globalThis.setTimeout(...(args as [any, ...any[]])),
            clearTimeout: (id: any) => globalThis.clearTimeout(id),
            innerWidth: 960,
            innerHeight: 540,
            devicePixelRatio: 1,
        };
    }

    try {
        const beforeSnapshot = JSON.stringify({
            settings: store.get().settings,
            gems: getProgression().dailyStreak.streakCurrency,
            unlockedCount:
                getProgression().unlockedTokens.length +
                getProgression().unlockedBgs.length +
                getProgression().unlockedBoardThemes.length +
                getProgression().unlockedDiceStyles.length,
        });

        const stage = new Container();
        const layer = new Container();
        stage.addChild(layer);
        const mockCanvas: any = {
            addEventListener: () => {},
            removeEventListener: () => {},
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }),
        };
        const mockApp: any = {
            canvas: mockCanvas,
            screen: { width: 960, height: 540 },
            renderer: {},
            stage,
            render: () => {},
        };

        // Direct reusable Coach engine test with synthetic multi-step lesson
        const coach = createPixiCoach(mockApp, layer);
        const syntheticLesson: PixiCoachLesson = {
            id: 'rules_sample',
            totalSteps: 3,
            getStep: (idx, lang) => ({
                id: `step_${idx}`,
                targetId: `target_${idx}`,
                title: `${lang}:${idx}`,
                text: `Coach guidance step ${idx}`,
            }),
            resolveTargetRect: () => ({ x: 80, y: 90, width: 180, height: 48 }),
        };
        let chunkCompleteCount = 0;
        coach.show({
            lesson: syntheticLesson,
            lang: 'en',
            autoPlay: true,
            endStep: 1,
            onComplete: () => {
                chunkCompleteCount += 1;
            },
        });
        assert(coach.isVisible() && coach.getAutoPlayMode() === 'playing' && coach.getCurrentStepIndex() === 0, 'createPixiCoach initializes step 0 in playing mode');
        assert(
            Boolean(findPixiControlById(coach.container, 'coach.autoToggle')) &&
                !findPixiControlById(coach.container, 'coach.resume'),
            'Auto-playing Coach shows Auto ON toggle button, not Resume',
        );
        // Programmatic step jump preserves 'playing' state (never flips to Resume in recording scripts)
        coach.goToStep(1, { manual: false });
        assert(
            coach.getCurrentStepIndex() === 1 &&
                coach.getAutoPlayMode() === 'playing' &&
                Boolean(findPixiControlById(coach.container, 'coach.autoToggle')) &&
                !findPixiControlById(coach.container, 'coach.resume'),
            'Programmatic goToStep({ manual: false }) keeps Auto ON state intact',
        );
        // Chunk Finish triggers onComplete cleanly at endStep
        const chunkNextBtn = findPixiControlById(coach.container, 'coach.next');
        assert(chunkNextBtn, 'Coach shows Finish button at endStep');
        chunkNextBtn!.emit('pointertap', { stopPropagation() {} } as any);
        assert(chunkCompleteCount === 1 && !coach.isVisible(), 'Coach finishes cleanly when clicking Finish at chunk endStep');

        // Re-open to verify genuine manual action pauses auto-play and shows Resume
        coach.show({ lesson: syntheticLesson, lang: 'en', autoPlay: true });
        coach.goToStep(1);
        assert(
            coach.getCurrentStepIndex() === 1 &&
                coach.getAutoPlayMode() === 'paused' &&
                Boolean(findPixiControlById(coach.container, 'coach.resume')),
            'Manual coach goToStep updates index, pauses auto-play, and shows Resume button',
        );
        coach.resumeAutoPlay();
        assert(coach.getAutoPlayMode() === 'playing', 'coach.resumeAutoPlay restores playing state');
        coach.setLang('ar');
        assert(coach.getCurrentStepIndex() === 1, 'coach.setLang rebuilds current step in Arabic without resetting index');
        coach.hide();
        coach.destroy();

        // Expanded landscape Settings width during Coach Tour (>= 60% of canvas width) vs normal Settings (680 max)
        const measureSettingsPopupCardWidth = (ctrlContainer: Container): number => {
            // Recurse for popup card hitArea inside settings popup
            let bestW = 0;
            const walk = (c: Container) => {
                if ((c.hitArea as any)?.width && (c.hitArea as any).width >= 260 && c.children.length >= 2) {
                    bestW = Math.max(bestW, (c.hitArea as any).width);
                }
                for (const ch of c.children) {
                    if (ch instanceof Container) walk(ch);
                }
            };
            walk(ctrlContainer);
            return bestW;
        };

        mockApp.screen = { width: 1280, height: 720 };
        const normalSettings = createPixiSettingsPopup(mockApp, layer);
        normalSettings.show({ lang: 'en', onClose: () => {} });
        const normalCardW = measureSettingsPopupCardWidth(normalSettings.container);
        assert(normalCardW <= 680, `Normal gameplay Settings stays <= 680px at 1280x720 (got ${normalCardW})`);
        normalSettings.hide();
        normalSettings.destroy();

        // Settings Tour headless controller over 108 entries
        const tour = createPixiSettingsTourPopup(mockApp, layer);
        let lastChangedIdx = -1;
        tour.show({
            lang: 'en',
            startStep: 0,
            autoPlay: true,
            onStepChange: (idx) => {
                lastChangedIdx = idx;
            },
        });
        assert(
            tour.isVisible() && tour.getTotalSteps() === 108 && lastChangedIdx === 0,
            'createPixiSettingsTourPopup opens cleanly at step 0 with 108 total steps',
        );
        const tourCardW1280 = measureSettingsPopupCardWidth(tour.container);
        assert(
            tourCardW1280 >= Math.floor(1280 * 0.6),
            `Expanded landscape Settings during Coach Tour is >= 60% of 1280px canvas width (got ${tourCardW1280})`,
        );
        mockApp.screen = { width: 960, height: 540 };
        tour.resize();
        const tourCardW960 = measureSettingsPopupCardWidth(tour.container);
        assert(
            tourCardW960 >= Math.floor(960 * 0.6),
            `Expanded landscape Settings during Coach Tour is >= 60% of 960px canvas width (got ${tourCardW960})`,
        );

        const conditionalIds = ['setting.micNewTab', 'setting.music.removeFile', 'setting.clearKeepAi'];
        for (const cid of conditionalIds) {
            const cIdx = SETTINGS_REGISTRY.findIndex((e) => e.id === cid);
            tour.goToStep(cIdx);
            assert(tour.getCurrentStepIndex() === cIdx, `Settings Tour safely navigates to conditional target '${cid}' (step ${cIdx + 1})`);
        }
        assert(tour.getAutoPlayMode() === 'paused', 'Settings Tour manual step jump pauses auto-play');
        tour.resumeAutoPlay();
        assert(tour.getAutoPlayMode() === 'playing', 'Settings Tour resumeAutoPlay resumes playback cleanly');
        const keptIdx = tour.getCurrentStepIndex();
        tour.setLang('ur');
        assert(tour.getCurrentStepIndex() === keptIdx, 'Settings Tour live setLang rebuilds UI in RTL Urdu while keeping current step');
        tour.hide();
        tour.destroy();

        // Batch 2 Caption Card fit verification (longest title + longest text across portrait & landscape)
        const fitCoach = createPixiCoach(mockApp, layer);
        const batch2Langs = ['zh', 'pt', 'ru', 'de', 'it', 'tr', 'id'] as const;
        const fitViewports = [
            { name: 'portrait 360x640', sw: 360, sh: 640, target: { x: 20, y: 120, width: 320, height: 48 } },
            { name: 'landscape 640x360', sw: 640, sh: 360, target: { x: 80, y: 52, width: 480, height: 44 } },
            { name: 'landscape 960x540', sw: 960, sh: 540, target: { x: 140, y: 80, width: 680, height: 48 } },
        ];
        let fitChecksPassed = 0;
        for (const lang of batch2Langs) {
            let maxTitleItem = getSettingsTourText(SETTINGS_REGISTRY[0].id, lang);
            let maxTextItem = maxTitleItem;
            for (const entry of SETTINGS_REGISTRY) {
                const item = getSettingsTourText(entry.id, lang);
                if (item.title.length > maxTitleItem.title.length) maxTitleItem = item;
                if (item.text.length > maxTextItem.text.length) maxTextItem = item;
            }
            for (const item of [maxTitleItem, maxTextItem]) {
                for (const vp of fitViewports) {
                    mockApp.screen.width = vp.sw;
                    mockApp.screen.height = vp.sh;
                    fitCoach.show({
                        lesson: {
                            id: `fit_${lang}`,
                            totalSteps: 108,
                            getStep: () => ({ id: 'fit_step', targetId: 'fit_target', title: item.title, text: item.text }),
                            resolveTargetRect: () => vp.target,
                        },
                        lang,
                        autoPlay: false,
                    });
                    const cardC = findPixiControlById(fitCoach.container, 'coach.card');
                    const nextBtn = findPixiControlById(fitCoach.container, 'coach.next');
                    const exitBtn = findPixiControlById(fitCoach.container, 'coach.exit');
                    assert(Boolean(cardC && nextBtn && exitBtn), `Caption card controls present for '${lang}' (${vp.name})`);
                    const hit = cardC!.hitArea as any;
                    const textNodes = cardC!.children.filter((ch): ch is Text => ch instanceof Text);
                    assert(textNodes.length >= 3, `Caption card renders badge, title, and body for '${lang}'`);
                    const titleNode = textNodes[1];
                    const bodyNode = textNodes[2];
                    const row1Y = nextBtn!.parent!.y;
                    const row2End = exitBtn!.parent!.y + (exitBtn!.hitArea as any).height;
                    const ovX = Math.max(0, Math.min(cardC!.x + hit.width, vp.target.x + vp.target.width) - Math.max(cardC!.x, vp.target.x));
                    const ovY = Math.max(0, Math.min(cardC!.y + hit.height, vp.target.y + vp.target.height) - Math.max(cardC!.y, vp.target.y));
                    assert(
                        cardC!.x >= 0 &&
                            cardC!.y >= 0 &&
                            cardC!.x + hit.width <= vp.sw &&
                            cardC!.y + hit.height <= vp.sh &&
                            ovX * ovY === 0 &&
                            titleNode.y + Math.ceil(titleNode.height) <= bodyNode.y &&
                            bodyNode.y + Math.ceil(bodyNode.height) <= row1Y &&
                            row2End <= hit.height,
                        `Batch 2 caption card fits cleanly without cut-off or overlap (${lang}, ${vp.name})`,
                    );
                    fitChecksPassed++;
                    fitCoach.hide();
                }
            }
        }
        assert(fitChecksPassed === batch2Langs.length * 2 * fitViewports.length, `Verified ${fitChecksPassed} Batch 2 caption card fit cases`);
        fitCoach.destroy();

        stage.destroy({ children: true });

        const afterSnapshot = JSON.stringify({
            settings: store.get().settings,
            gems: getProgression().dailyStreak.streakCurrency,
            unlockedCount:
                getProgression().unlockedTokens.length +
                getProgression().unlockedBgs.length +
                getProgression().unlockedBoardThemes.length +
                getProgression().unlockedDiceStyles.length,
        });
        assert(beforeSnapshot === afterSnapshot, 'Settings Tour strictly runs in sample mode and never mutates real settings, gems, or prefs');
    } finally {
        if (!prevWin) {
            if (hadWin) (globalThis as any).window = prevWin;
            else delete (globalThis as any).window;
        }
        if (!prevDoc) {
            if (hadDoc) (globalThis as any).document = prevDoc;
            else delete (globalThis as any).document;
        }
        if (!prevCtx2d) {
            if (hadCtx2d) (globalThis as any).CanvasRenderingContext2D = prevCtx2d;
            else delete (globalThis as any).CanvasRenderingContext2D;
        }
        if (!prevHtmlCanvas) {
            if (hadHtmlCanvas) (globalThis as any).HTMLCanvasElement = prevHtmlCanvas;
            else delete (globalThis as any).HTMLCanvasElement;
        }
    }

    // 11f. UI / Bus / Recording Presets & Script Timing Guards
    const prevTourStep = getDevSettingsTourStep();
    setDevSettingsTourStep(42);
    assert(getDevSettingsTourStep() === 42, 'setDevSettingsTourStep updates dev tour step cleanly');
    setDevSettingsTourStep(prevTourStep);

    assert(PRESET_RECORDING_SCRIPTS.length === 32, `PRESET_RECORDING_SCRIPTS exposes all 32 presets (got ${PRESET_RECORDING_SCRIPTS.length})`);
    const byPresetId = new Map(PRESET_RECORDING_SCRIPTS.map((p) => [p.id, p]));
    assert(
        byPresetId.get('settings_tour')?.steps[0]?.startStep === 1 &&
            byPresetId.get('settings_tour')?.steps[0]?.endStep === 108 &&
            byPresetId.get('settings_tour')?.steps[0]?.waitSec === 0,
        'Full settings_tour preset covers steps 1..108 with 0s pre/post padding',
    );
    const chunkExpectations = [
        ['settings_tour_part_1', 1, 27],
        ['settings_tour_part_2', 28, 54],
        ['settings_tour_part_3', 55, 81],
        ['settings_tour_part_4', 82, 108],
    ] as const;
    for (const [id, sStart, sEnd] of chunkExpectations) {
        const preset = byPresetId.get(id);
        assert(
            preset &&
                preset.steps.length === 1 &&
                preset.steps[0].popup === 'settings_tour' &&
                preset.steps[0].startStep === sStart &&
                preset.steps[0].endStep === sEnd &&
                preset.steps[0].autoPlay === true &&
                preset.steps[0].waitSec === 0 &&
                preset.steps[0].closeAfter === true,
            `Chunk preset '${id}' covers steps ${sStart}..${sEnd} (~27 steps), autoPlay ON, waitSec 0, closeAfter true`,
        );
    }

    const mainMenuSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/MainMenu.tsx'), 'utf8');
    const devMenuSrc2 = fs.readFileSync(path.resolve(process.cwd(), 'src/dev/DevPopupTestMenu.tsx'), 'utf8');
    const floatingSrc2 = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/FloatingControls.tsx'), 'utf8');
    const demoMenuSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/DemoMenuModal.tsx'), 'utf8');
    const ludoSceneSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/ludoScene.ts'), 'utf8');
    const busSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/bus.ts'), 'utf8');
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/App.tsx'), 'utf8');
    const pixiCoachSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/pixiCoach.ts'), 'utf8');
    const pixiSettingsModalSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/pixiSettingsModal.ts'), 'utf8');
    const pixiSettingsTourSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/pixiSettingsTour.ts'), 'utf8');
    const infoHostSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/PixiInfoModalHost.tsx'), 'utf8');
    const howToHostSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/PixiHowToModal.tsx'), 'utf8');
    assert(
        mainMenuSrc.includes("const demoItem = { label: `🎬 ${T('demo')}`") &&
            mainMenuSrc.includes('renderMenuBtn(demoItem') &&
            demoMenuSrc.includes('DEMO_LESSON_SLOTS') &&
            demoMenuSrc.includes("store.patch({ modal: 'settings_tour' })"),
        'MainMenu exposes Demo button across layouts and DemoMenuModal launches How to Play & Settings Tour',
    );

    assert(
        devMenuSrc2.includes("label: 'Demo menu'") &&
            devMenuSrc2.includes("label: 'Settings Tour (Coach)'") &&
            devMenuSrc2.includes('Settings Tour (from step N') &&
            devMenuSrc2.includes('id="dev-rec-panel-lang-select"') &&
            devMenuSrc2.includes('filenameTag: `${scriptSlug}-${targetLang}`') &&
            devMenuSrc2.includes('waitLessonReady(firstStep.popup)') &&
            devMenuSrc2.includes('lessonMode: hasLessonStep') &&
            floatingSrc2.includes('LESSON_RECORDING_MAX_SEC = 1800') &&
            floatingSrc2.includes('`${filenameTag}-${preset.id}-${uiScaleTag}.${ext}`') &&
            floatingSrc2.includes('getDevUiScaleFilenameTag') &&
            ludoSceneSrc.includes('pixiSettingsTour.isVisible()') &&
            ludoSceneSrc.includes('{ manual: false }'),
        'DevPopupTestMenu, FloatingControls & ludoScene enforce >=15min lesson recording, ready-before-record start timing, paused match turn timer, UI scale tag, and Auto ON programmatic step sync',
    );

    // 11g. A1 & A2: Pre-staged lesson geometry + 2-frame ready wait before startVideoCapture, and immediate pump stop before rec.stop()
    assert(
        pixiCoachSrc.includes('requestAnimationFrame') &&
            devMenuSrc2.includes('setDevRecordingMode({') &&
            devMenuSrc2.includes('width: recPreset.stageWidth(curLandscape)') &&
            devMenuSrc2.includes('triggerDevRecordingRenderFrame()') &&
            devMenuSrc2.includes('waitAutoPlayComplete') &&
            devMenuSrc2.includes('if (isLastStep)') &&
            devMenuSrc2.includes('await bridge.stopRecordingAndWait()') &&
            floatingSrc2.includes('stopFramePumpRef.current?.()') &&
            floatingSrc2.includes('rec.stop()'),
        'A1/A2: Lesson recording applies target geometry before opening step 1, waits 2 rendered frames, and stops video frame pump before rec.stop()',
    );

    // 11h. A3: Coach pointer avoids sibling row controls (e.g. setting.timer 60s above setting.language & setting.captureWarning below)
    const rectOverlap = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) => {
        const ox = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
        const oy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
        return ox * oy;
    };
    const siblingAvoidScenarios = [
        {
            label: 'landscape 960x540 LTR (setting.timer 60s above setting.language)',
            sw: 960,
            sh: 540,
            rtl: false,
            target: { x: 170, y: 220, width: 620, height: 48 },
            avoid: [
                { x: 170, y: 134, width: 620, height: 78 }, // setting.timer + 60s chip row
                { x: 170, y: 276, width: 620, height: 48 }, // setting.captureWarning row
            ],
        },
        {
            label: 'landscape 1280x720 RTL (setting.timer 60s above setting.language)',
            sw: 1280,
            sh: 720,
            rtl: true,
            target: { x: 240, y: 260, width: 800, height: 52 },
            avoid: [
                { x: 240, y: 168, width: 800, height: 84 },
                { x: 240, y: 320, width: 800, height: 52 },
            ],
        },
        {
            label: 'portrait 420x760 LTR (setting.timer 60s above setting.language)',
            sw: 420,
            sh: 760,
            rtl: false,
            target: { x: 28, y: 250, width: 364, height: 48 },
            avoid: [
                { x: 28, y: 164, width: 364, height: 78 },
                { x: 28, y: 306, width: 364, height: 48 },
            ],
        },
    ];
    for (const sc of siblingAvoidScenarios) {
        const cardW = Math.min(340, sc.sw - 20);
        const cardH = 148;
        const cardPos = computeCaptionCardPlacement({
            target: sc.target,
            cardW,
            cardH,
            screenW: sc.sw,
            screenH: sc.sh,
            gap: 54,
            rtl: sc.rtl,
            avoidRects: sc.avoid,
        });
        const cardRect = { x: cardPos.x, y: cardPos.y, width: cardW, height: cardH };
        assert(
            rectOverlap(cardRect, sc.target) === 0,
            `A3 card avoids target rect (${sc.label})`,
        );
        const ptr = computeCoachPointerPlacement({
            target: sc.target,
            card: cardRect,
            side: cardPos.side,
            scale: 1,
            avoidRects: sc.avoid,
            screenW: sc.sw,
            screenH: sc.sh,
            rtl: sc.rtl,
        });
        assert(ptr.visible, `A3 pointer remains visible (${sc.label})`);
        assert(
            rectOverlap(ptr.bbox, cardRect) === 0 && rectOverlap(ptr.bbox, sc.target) === 0,
            `A3 pointer keeps clear of card & target (${sc.label})`,
        );
        for (const sib of sc.avoid) {
            assert(
                rectOverlap(ptr.bbox, sib) === 0,
                `A3 pointer must NOT overlap sibling control (${sc.label})`,
            );
        }
    }
    assert(
        pixiSettingsModalSrc.includes('getSiblingControlBounds') &&
            pixiSettingsTourSrc.includes('resolveAvoidRects'),
        'A3: Settings Tour queries live visible sibling control bounds via pixiSettingsModal.getSiblingControlBounds',
    );

    // 11i. A4: Collapsible dev Record corner panel stays above every popup/modal and binds active canvas surface
    assert(
        devMenuSrc2.includes('id="dev-recording-edge-panel"') &&
            devMenuSrc2.includes('z-[100]') &&
            devMenuSrc2.includes('zClassName="z-[95]"') &&
            devMenuSrc2.includes('Record this screen') &&
            busSrc.includes('registerDevRecordingSurface') &&
            busSrc.includes('getActiveDevRecordingCanvas') &&
            infoHostSrc.includes('bindDevRecordingSurface') &&
            howToHostSrc.includes('bindDevRecordingSurface') &&
            appSrc.includes('<Modals />'),
        'A4: Dev recording corner panel stays tappable above all popups/modals, offers Record this screen, and tracks active popup canvas',
    );
}

// 12. Recording / Coach Lesson UI Scale guards (Auto + 1.25x..2.5x, normal gameplay untouched, 55-70% small popups, >=80% Settings Tour, crisp text <=92% bounds)
{
    assert(
        getDevUiScaleSetting() === 'auto' &&
            DEV_UI_SCALE_OPTIONS.map((o) => String(o.id)).join(',') === 'auto,1.25,1.5,2,2.5',
        'UI scale defaults to Auto and exposes Auto, 1.25x, 1.5x, 2x, 2.5x options',
    );

    const mins720 = computeReadableMinimums(1280, 720, 1);
    const mins540 = computeReadableMinimums(1280, 720, 0.75);
    const mins360 = computeReadableMinimums(1280, 720, 0.5);
    const minsPortrait360 = computeReadableMinimums(360, 640, 1);
    assert(
        mins720.minBodyOutPx === 18 &&
            mins720.minButtonOutH === 36 &&
            mins540.minBodyOutPx === 13 &&
            mins540.minButtonOutH === 27 &&
            mins360.minBodyOutPx === 12 &&
            mins360.minButtonOutH === 18 &&
            minsPortrait360.minBodyOutPx === 16 &&
            minsPortrait360.minButtonOutH === 32,
        'computeReadableMinimums hits exact >= max(12px, ceil(2.4% H)) body and >= ceil(5% H) button thresholds across 720p, 540p, 360p & portrait',
    );

    const devMenuSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/dev/DevPopupTestMenu.tsx'), 'utf8');
    const demoMenuSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/DemoMenuModal.tsx'), 'utf8');
    const kitSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/kit.tsx'), 'utf8');
    const floatingSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/FloatingControls.tsx'), 'utf8');
    assert(
        devMenuSrc.includes('id="dev-rec-panel-uiscale"') &&
            devMenuSrc.includes('id="dev-rec-panel-uiscale-readout"') &&
            devMenuSrc.includes('DEV_UI_SCALE_OPTIONS') &&
            devMenuSrc.includes('formatDevUiScaleReadout') &&
            devMenuSrc.includes('getDevUiScaleFilenameTag(effectiveUiScale)') &&
            floatingSrc.includes('getDevUiScaleFilenameTag()') &&
            demoMenuSrc.includes('isDevUiScaleEffectivelyActive') &&
            demoMenuSrc.includes('computeTargetUiScale') &&
            kitSrc.includes('maxWidthOverride'),
        'Dev panel, recording filenames, DemoMenuModal, and Modal kit expose and wire UI scale controls and readouts',
    );

    const hadWin = Object.prototype.hasOwnProperty.call(globalThis, 'window');
    const prevWin = (globalThis as any).window;
    const hadDoc = Object.prototype.hasOwnProperty.call(globalThis, 'document');
    const prevDoc = (globalThis as any).document;
    const hadCtx2d = Object.prototype.hasOwnProperty.call(globalThis, 'CanvasRenderingContext2D');
    const prevCtx2d = (globalThis as any).CanvasRenderingContext2D;
    const hadHtmlCanvas = Object.prototype.hasOwnProperty.call(globalThis, 'HTMLCanvasElement');
    const prevHtmlCanvas = (globalThis as any).HTMLCanvasElement;
    if (!prevCtx2d) {
        (globalThis as any).CanvasRenderingContext2D = function CanvasRenderingContext2D() {};
    }
    if (!prevDoc) {
        const fakeGrad = { addColorStop: () => {} };
        const baseCtx: Record<string, any> = {
            font: '12px sans-serif',
            textAlign: 'left',
            textBaseline: 'alphabetic',
            fillStyle: '#fff',
            strokeStyle: '#000',
            lineWidth: 1,
            globalAlpha: 1,
            shadowColor: 'transparent',
            shadowBlur: 0,
            measureText: (txt: string) => ({
                width: Math.max(8, (txt?.length || 1) * 7),
                actualBoundingBoxAscent: 10,
                actualBoundingBoxDescent: 3,
                fontBoundingBoxAscent: 11,
                fontBoundingBoxDescent: 3,
            }),
            createRadialGradient: () => fakeGrad,
            createLinearGradient: () => fakeGrad,
        };
        const fakeCtx: any = new Proxy(baseCtx, {
            get(target, prop) {
                if (prop in target) return target[prop as string];
                return () => {};
            },
        });
        class FakeHTMLCanvasElement {
            width = 256;
            height = 64;
            style: Record<string, any> = {};
            getContext() {
                return fakeCtx;
            }
            toDataURL() {
                return '';
            }
        }
        if (!prevHtmlCanvas) {
            (globalThis as any).HTMLCanvasElement = FakeHTMLCanvasElement;
        }
        (globalThis as any).document = {
            createElement: (tag: string) =>
                tag === 'canvas'
                    ? new FakeHTMLCanvasElement()
                    : { style: {}, click: () => {}, setAttribute: () => {}, remove: () => {} },
            addEventListener: () => {},
            removeEventListener: () => {},
            body: { appendChild: () => {}, removeChild: () => {} },
        };
    }
    if (!prevWin) {
        (globalThis as any).window = {
            addEventListener: () => {},
            removeEventListener: () => {},
            requestAnimationFrame: () => 1,
            cancelAnimationFrame: () => {},
            setTimeout: (...args: any[]) => globalThis.setTimeout(...(args as [any, ...any[]])),
            clearTimeout: (id: any) => globalThis.clearTimeout(id),
            innerWidth: 1280,
            innerHeight: 720,
            devicePixelRatio: 1,
        };
    }

    const measureCardHitSize = (root: Container): { w: number; h: number } => {
        let bestW = 0;
        let bestH = 0;
        const walk = (c: Container) => {
            const ha = c.hitArea as any;
            if (ha && typeof ha.width === 'number' && typeof ha.height === 'number' && ha.width >= 200 && c.children.length >= 2) {
                if (ha.width * ha.height > bestW * bestH) {
                    bestW = ha.width;
                    bestH = ha.height;
                }
            }
            for (const ch of c.children) {
                if (ch instanceof Container) walk(ch);
            }
        };
        walk(root);
        return { w: bestW, h: bestH };
    };

    try {
        setDevUiScaleSetting('auto');
        setDevRecordingMode({ active: false, width: 1280, height: 720, resolution: 1 });
        setDevCoachLessonActive('test_coach', false);
        setDevCoachLessonActive('test_settings_tour', false);
        setDevCoachLessonActive('test_howto', false);

        const stage = new Container();
        const layer = new Container();
        stage.addChild(layer);
        const mockCanvas: any = {
            addEventListener: () => {},
            removeEventListener: () => {},
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
        };
        const mockApp: any = {
            canvas: mockCanvas,
            screen: { width: 1280, height: 720 },
            renderer: { resolution: 1 },
            stage,
            render: () => {},
        };

        // 12a. Normal gameplay baseline invariance (not recording, no coach)
        assert(!isDevUiScaleEffectivelyActive(), 'Normal gameplay keeps UI scale inactive');
        const normalPopup = createPixiPopup(mockApp, layer);
        normalPopup.show({
            icon: '⏸️',
            title: 'Game Paused',
            subtitle: 'Quick pause subtitle',
            body: 'Paused body description for normal gameplay.',
            buttons: [
                { id: 'resume', label: 'Resume Game', variant: 'primary', onClick: () => {} },
                { id: 'menu', label: 'Main Menu', variant: 'secondary', onClick: () => {} },
            ],
        });
        const normSmall = measureCardHitSize(normalPopup.container);
        assert(
            normSmall.w === 500 && normSmall.h < Math.floor(720 * 0.55) && getDevEffectiveUiScale().active === false,
            `Normal gameplay small popup stays compact baseline size (got ${normSmall.w}x${normSmall.h})`,
        );
        normalPopup.hide();
        normalPopup.destroy();

        const normalHowTo = createPixiHowToPopup(mockApp, layer);
        normalHowTo.show({ lang: 'en', autoPlay: false, onClose: () => {} });
        const normHowToSize = measureCardHitSize(normalHowTo.container);
        assert(
            normHowToSize.w === 720 && !isDevUiScaleEffectivelyActive(),
            `Normal non-recording HowTo stays baseline width (got ${normHowToSize.w}x${normHowToSize.h})`,
        );
        normalHowTo.hide();
        normalHowTo.destroy();

        const notices = createPixiNotices(mockApp, layer);
        notices.update({
            rtl: false,
            adBannerBottomPx: null,
            captureNotice: null,
            rivalryBanner: { kind: 'dethrone_alert', icon: '👑', title: 'New Leader!', message: 'You overtook P2' },
            toastNotice: null,
            offlineNotice: null,
        });
        const normNoticeW = notices.container.width;

        // 12b. Small popups during recording across resolutions -> crisp scale=1, 55-70% canvas height (capped <= 92%), <= 92% width
        const smallPresets = [
            { id: 'pause', title: 'Game Paused', body: 'Match is paused. Choose an action below.', btnCount: 2 },
            { id: 'save_token', title: 'Save Your Token?', body: 'Use 15 gems to keep this token safe from capture.', btnCount: 2 },
            { id: 'missed', title: 'Missed Capture!', body: 'Moving the wrong token sends the captured piece back!', btnCount: 2 },
            { id: 'gul', title: 'Gul or Pass?', body: 'Spend 1 Gul to roll again right now.', btnCount: 2 },
        ];
        const recViewports = [
            { name: '1280x720@1', sw: 1280, sh: 720, res: 1 },
            { name: '960x540@1', sw: 960, sh: 540, res: 1 },
            { name: '1280x720@0.75(540p)', sw: 1280, sh: 720, res: 0.75 },
            { name: '640x360@1', sw: 640, sh: 360, res: 1 },
            { name: '1280x720@0.5(360p)', sw: 1280, sh: 720, res: 0.5 },
            { name: 'portrait360x640@1', sw: 360, sh: 640, res: 1 },
        ];
        const recPopup = createPixiPopup(mockApp, layer);
        setDevUiScaleSetting('auto');
        for (const vp of recViewports) {
            mockApp.screen.width = vp.sw;
            mockApp.screen.height = vp.sh;
            mockApp.renderer.resolution = vp.res;
            setDevRecordingMode({ active: true, width: vp.sw, height: vp.sh, resolution: vp.res });
            for (const sp of smallPresets) {
                recPopup.show({
                    icon: '🎲',
                    title: sp.title,
                    subtitle: 'Quick Match',
                    body: sp.body,
                    countdownText: '12s',
                    buttons: Array.from({ length: sp.btnCount }, (_, idx) => ({
                        id: `b_${idx}`,
                        label: idx === 0 ? 'Continue' : 'Cancel',
                        variant: idx === 0 ? ('primary' as const) : ('secondary' as const),
                        onClick: () => {},
                    })),
                });
                const cardNode = recPopup.container.children.find(
                    (c) => (c.hitArea as any)?.width >= 200 && c.children.length >= 2,
                ) as Container;
                const hit = cardNode.hitArea as any;
                const hRatio = hit.height / vp.sh;
                assert(
                    cardNode.scale.x === 1 &&
                        cardNode.scale.y === 1 &&
                        hit.width <= Math.floor(vp.sw * 0.92) + 1 &&
                        hit.height <= Math.floor(vp.sh * 0.92) + 1 &&
                        hRatio >= 0.54 &&
                        (vp.sh >= 540 ? hRatio <= 0.75 : hRatio <= 0.92),
                    `Small popup '${sp.id}' crisp scale=1 and fills target height cleanly at ${vp.name} (${Math.round(hit.width)}x${Math.round(hit.height)}, ${Math.round(hRatio * 100)}%)`,
                );
            }
        }
        recPopup.hide();
        recPopup.destroy();

        // Notice scales up cleanly during recording without exceeding 92% width
        mockApp.screen.width = 1280;
        mockApp.screen.height = 720;
        mockApp.renderer.resolution = 1;
        setDevRecordingMode({ active: true, width: 1280, height: 720, resolution: 1 });
        notices.resize();
        assert(
            notices.container.width > normNoticeW && notices.container.width <= Math.floor(1280 * 0.92),
            `Recording notice banner scales larger for readability (normal ${Math.round(normNoticeW)}px -> rec ${Math.round(notices.container.width)}px)`,
        );
        notices.destroy();

        // 12c. Settings Tour panel occupies >= 80% height and >= 66% width across landscape & portrait
        const tourPopup = createPixiSettingsTourPopup(mockApp, layer);
        for (const vp of [
            { name: '1280x720@1', sw: 1280, sh: 720, res: 1 },
            { name: '960x540@1', sw: 960, sh: 540, res: 1 },
            { name: '640x360@1', sw: 640, sh: 360, res: 1 },
            { name: 'portrait360x640@1', sw: 360, sh: 640, res: 1 },
        ]) {
            mockApp.screen.width = vp.sw;
            mockApp.screen.height = vp.sh;
            mockApp.renderer.resolution = vp.res;
            setDevRecordingMode({ active: true, width: vp.sw, height: vp.sh, resolution: vp.res });
            if (!tourPopup.isVisible()) {
                tourPopup.show({ lang: 'en', startStep: 0, autoPlay: true });
            } else {
                tourPopup.resize();
            }
            const sz = measureCardHitSize(tourPopup.container);
            assert(
                sz.w >= Math.floor(vp.sw * 0.66) &&
                    sz.w <= Math.floor(vp.sw * 0.92) + 1 &&
                    sz.h >= Math.floor(vp.sh * 0.80) &&
                    sz.h <= Math.floor(vp.sh * 0.92) + 1,
                `Settings Tour panel occupies >=66% W and >=80% H cleanly at ${vp.name} (got ${Math.round(sz.w)}x${Math.round(sz.h)})`,
            );
        }
        tourPopup.hide();
        tourPopup.destroy();

        // 12d. Coach caption card fit + readable minimums across all 20 populated Settings Tour languages & key viewports
        const uiCoach = createPixiCoach(mockApp, layer);
        const all20Langs = [
            'en',
            'ur',
            'hi',
            'es',
            'fr',
            'ar',
            'zh',
            'pt',
            'ru',
            'de',
            'it',
            'tr',
            'id',
            'bn',
            'fa',
            'ja',
            'ko',
            'ta',
            'te',
            'vi',
        ] as const;
        const coachViewports = [
            { name: '1280x720@1', sw: 1280, sh: 720, res: 1, target: { x: 220, y: 120, width: 840, height: 52 } },
            { name: '960x540@1', sw: 960, sh: 540, res: 1, target: { x: 140, y: 90, width: 680, height: 48 } },
            { name: '1280x720@0.75', sw: 1280, sh: 720, res: 0.75, target: { x: 220, y: 120, width: 840, height: 52 } },
            { name: '640x360@1', sw: 640, sh: 360, res: 1, target: { x: 80, y: 52, width: 480, height: 40 } },
            { name: 'portrait360x640@1', sw: 360, sh: 640, res: 1, target: { x: 20, y: 120, width: 320, height: 48 } },
        ];
        let coachChecks = 0;
        for (const lang of all20Langs) {
            let maxTitleItem = getSettingsTourText(SETTINGS_REGISTRY[0].id, lang);
            let maxTextItem = maxTitleItem;
            for (const entry of SETTINGS_REGISTRY) {
                const item = getSettingsTourText(entry.id, lang);
                if (item.title.length > maxTitleItem.title.length) maxTitleItem = item;
                if (item.text.length > maxTextItem.text.length) maxTextItem = item;
            }
            for (const item of [maxTitleItem, maxTextItem]) {
                for (const vp of coachViewports) {
                    mockApp.screen.width = vp.sw;
                    mockApp.screen.height = vp.sh;
                    mockApp.renderer.resolution = vp.res;
                    setDevRecordingMode({ active: true, width: vp.sw, height: vp.sh, resolution: vp.res });
                    uiCoach.show({
                        lesson: {
                            id: `uiscale_${lang}`,
                            totalSteps: 108,
                            getStep: () => ({ id: 's', targetId: 't', title: item.title, text: item.text }),
                            resolveTargetRect: () => vp.target,
                        },
                        lang,
                        autoPlay: true,
                    });
                    const cardC = findPixiControlById(uiCoach.container, 'coach.card')!;
                    const nextBtn = findPixiControlById(uiCoach.container, 'coach.next')!;
                    const exitBtn = findPixiControlById(uiCoach.container, 'coach.exit')!;
                    const hit = cardC.hitArea as any;
                    const textNodes = cardC.children.filter((ch): ch is Text => ch instanceof Text);
                    const titleNode = textNodes[1];
                    const bodyNode = textNodes[2];
                    const mins = computeReadableMinimums(vp.sw, vp.sh, vp.res);
                    const btnH = (nextBtn.hitArea as any).height;
                    const ovX = Math.max(0, Math.min(cardC.x + hit.width, vp.target.x + vp.target.width) - Math.max(cardC.x, vp.target.x));
                    const ovY = Math.max(0, Math.min(cardC.y + hit.height, vp.target.y + vp.target.height) - Math.max(cardC.y, vp.target.y));
                    assert(
                        cardC.scale.x === 1 &&
                            cardC.scale.y === 1 &&
                            cardC.x >= 0 &&
                            cardC.y >= 0 &&
                            cardC.x + hit.width <= vp.sw &&
                            cardC.y + hit.height <= vp.sh &&
                            ovX * ovY === 0 &&
                            Number(bodyNode.style.fontSize) >= mins.minBodyPx &&
                            Number(titleNode.style.fontSize) > Number(bodyNode.style.fontSize) &&
                            btnH >= mins.minButtonH &&
                            titleNode.y + Math.ceil(titleNode.height) <= bodyNode.y &&
                            bodyNode.y + Math.ceil(bodyNode.height) <= nextBtn.parent!.y &&
                            exitBtn.parent!.y + (exitBtn.hitArea as any).height <= hit.height,
                        `UI-scaled Coach caption fits cleanly with readable body/title/buttons (${lang}, ${vp.name})`,
                    );
                    coachChecks++;
                    uiCoach.hide();
                }
            }
        }
        assert(coachChecks === all20Langs.length * 2 * coachViewports.length, `Verified ${coachChecks} UI-scaled Coach caption cases`);

        // 12e. Manual UI scale steps (1.25x, 1.5x, 2x, 2.5x) update readout & filename tag cleanly and never overflow 92%
        mockApp.screen.width = 1280;
        mockApp.screen.height = 720;
        mockApp.renderer.resolution = 1;
        setDevRecordingMode({ active: true, width: 1280, height: 720, resolution: 1 });
        for (const opt of DEV_UI_SCALE_OPTIONS) {
            setDevUiScaleSetting(opt.id);
            uiCoach.show({
                lesson: {
                    id: 'manual_scale_check',
                    totalSteps: 10,
                    getStep: () => ({ id: 's', targetId: 't', title: 'Language Selection', text: 'Pick any of the supported languages for menus, rules, and voice prompts.' }),
                    resolveTargetRect: () => ({ x: 220, y: 120, width: 840, height: 52 }),
                },
                lang: 'en',
                autoPlay: true,
            });
            const cardC = findPixiControlById(uiCoach.container, 'coach.card')!;
            const hit = cardC.hitArea as any;
            const eff = getDevEffectiveUiScale();
            const readout = formatDevUiScaleReadout(eff);
            const tag = getDevUiScaleFilenameTag(eff);
            assert(
                hit.width <= Math.floor(1280 * 0.92) &&
                    hit.height <= Math.floor(720 * 0.92) &&
                    eff.active &&
                    readout.length > 0 &&
                    (opt.id === 'auto' ? tag.startsWith('auto-') : tag === `ui${formatUiScaleFactor(eff.scale)}`),
                `Manual/Auto UI scale '${String(opt.id)}' renders cleanly within 92% bounds (readout='${readout}', tag='${tag}')`,
            );
            uiCoach.hide();
        }
        uiCoach.destroy();

        stage.destroy({ children: true });
    } finally {
        setDevUiScaleSetting('auto');
        setDevRecordingMode({ active: false, width: 1280, height: 720, resolution: 1 });
        setDevCoachLessonActive('test_coach', false);
        setDevCoachLessonActive('test_settings_tour', false);
        setDevCoachLessonActive('test_howto', false);
        if (!prevWin) {
            if (hadWin) (globalThis as any).window = prevWin;
            else delete (globalThis as any).window;
        }
        if (!prevDoc) {
            if (hadDoc) (globalThis as any).document = prevDoc;
            else delete (globalThis as any).document;
        }
        if (!prevCtx2d) {
            if (hadCtx2d) (globalThis as any).CanvasRenderingContext2D = prevCtx2d;
            else delete (globalThis as any).CanvasRenderingContext2D;
        }
        if (!prevHtmlCanvas) {
            if (hadHtmlCanvas) (globalThis as any).HTMLCanvasElement = prevHtmlCanvas;
            else delete (globalThis as any).HTMLCanvasElement;
        }
    }
}

// 13. Dev diagnostics: 5s watchdog alert, UI-scale exception 1.0x fallback, 5-scale popup/tour stability, 2s lesson guard, and Copy debug info
async function runSection13DevDiagnosticsTests() {
    assert(DEV_WATCHDOG_TIMEOUT_MS === 5000, 'Dev watchdog default timeout must be 5000ms (5s)');

    const hadWin = Object.prototype.hasOwnProperty.call(globalThis, 'window');
    const prevWin = (globalThis as any).window;
    const hadDoc = Object.prototype.hasOwnProperty.call(globalThis, 'document');
    const prevDoc = (globalThis as any).document;
    const hadCtx2d = Object.prototype.hasOwnProperty.call(globalThis, 'CanvasRenderingContext2D');
    const prevCtx2d = (globalThis as any).CanvasRenderingContext2D;
    const hadHtmlCanvas = Object.prototype.hasOwnProperty.call(globalThis, 'HTMLCanvasElement');
    const prevHtmlCanvas = (globalThis as any).HTMLCanvasElement;

    if (!prevCtx2d) {
        (globalThis as any).CanvasRenderingContext2D = function CanvasRenderingContext2D() {};
    }
    if (!prevDoc) {
        const fakeGrad = { addColorStop: () => {} };
        const baseCtx: Record<string, any> = {
            font: '12px sans-serif',
            textAlign: 'left',
            textBaseline: 'alphabetic',
            fillStyle: '#fff',
            strokeStyle: '#000',
            lineWidth: 1,
            globalAlpha: 1,
            shadowColor: 'transparent',
            shadowBlur: 0,
            measureText: (txt: string) => ({
                width: Math.max(8, (txt?.length || 1) * 7),
                actualBoundingBoxAscent: 10,
                actualBoundingBoxDescent: 3,
                fontBoundingBoxAscent: 11,
                fontBoundingBoxDescent: 3,
            }),
            createRadialGradient: () => fakeGrad,
            createLinearGradient: () => fakeGrad,
        };
        const fakeCtx: any = new Proxy(baseCtx, {
            get(target, prop) {
                if (prop in target) return target[prop as string];
                return () => {};
            },
        });
        class FakeHTMLCanvasElement {
            width = 256;
            height = 64;
            style: Record<string, any> = {};
            getContext() {
                return fakeCtx;
            }
            toDataURL() {
                return '';
            }
        }
        if (!prevHtmlCanvas) {
            (globalThis as any).HTMLCanvasElement = FakeHTMLCanvasElement;
        }
        (globalThis as any).document = {
            createElement: (tag: string) =>
                tag === 'canvas'
                    ? new FakeHTMLCanvasElement()
                    : { style: {}, click: () => {}, setAttribute: () => {}, remove: () => {} },
            addEventListener: () => {},
            removeEventListener: () => {},
            body: { appendChild: () => {}, removeChild: () => {} },
        };
    }
    if (!prevWin) {
        (globalThis as any).window = {
            addEventListener: () => {},
            removeEventListener: () => {},
            requestAnimationFrame: () => 1,
            cancelAnimationFrame: () => {},
            setTimeout: (...args: any[]) => globalThis.setTimeout(...(args as [any, ...any[]])),
            clearTimeout: (id: any) => globalThis.clearTimeout(id),
            setInterval: (...args: any[]) => globalThis.setInterval(...(args as [any, ...any[]])),
            clearInterval: (id: any) => globalThis.clearInterval(id),
            location: { search: '', href: 'http://localhost:3000/', pathname: '/', origin: 'http://localhost:3000' },
            innerWidth: 1280,
            innerHeight: 720,
            devicePixelRatio: 1,
        };
    }

    const origConsoleError = console.error;
    const capturedConsoleArgs: unknown[][] = [];
    try {
        clearAllDevWatchdogs();
        clearDevWatchdogAlert();
        clearDevConsoleErrorsForTest();
        clearDevUiScaleFallback1x();
        registerDevDiagnosticsLanguageResolver(() => 'ur');

        console.error = (...args: unknown[]) => {
            capturedConsoleArgs.push(args);
            origConsoleError(...args);
        };

        // 13a. Watchdog fires alert & logs to console when un-finished; cancels cleanly when finished
        setDevRecordingMode({ active: true, width: 1280, height: 720, resolution: 1 });
        setDevUiScaleSetting(2);
        recordDevConsoleError('Simulated timeout precondition');
        const tokDone = beginDevWatchdog('popup_open', { stepId: 'popup.pause', language: 'fr' }, 100);
        finishDevWatchdog('popup_open', tokDone);
        await new Promise((r) => setTimeout(r, 140));
        assert(getDevWatchdogAlert() === null, 'finishDevWatchdog cancels pending watchdog cleanly without alert');

        beginDevWatchdog('lesson_step', { stepId: 'setting.language', language: 'ur' }, 100);
        await new Promise((r) => setTimeout(r, 160));
        const alert = getDevWatchdogAlert();
        assert(
            alert !== null &&
                alert.kind === 'lesson_step' &&
                alert.stepId === 'setting.language' &&
                alert.language === 'ur' &&
                alert.uiScale.includes('2.0x') &&
                alert.preset.length > 0 &&
                alert.lastError.includes('Simulated timeout precondition') &&
                capturedConsoleArgs.some((row) => String(row[0]).includes('[DevWatchdog]')),
            `Watchdog emits alert with stepId, uiScale, language, preset, lastError & logs to console (${alert?.message})`,
        );
        clearDevWatchdogAlert();

        // 13b. Exception while applying UI scale -> falls back to 1.0x and continues cleanly
        setDevUiScaleSetting(2.5);
        let calls = 0;
        const recovered = runWithDevUiScaleFallback(
            'testLayout',
            () => {
                calls++;
                if (!isDevUiScaleFallback1x()) {
                    throw new Error('Scaled layout overflow at 2.5x');
                }
                return 'recovered-at-1x';
            },
            { stepId: 'setting.timer', language: 'es' },
        );
        const effFallback = getDevEffectiveUiScale();
        assert(
            recovered === 'recovered-at-1x' &&
                calls === 2 &&
                isDevUiScaleFallback1x() &&
                effFallback.scale === 1 &&
                effFallback.fallback1x === true &&
                formatDevUiScaleReadout(effFallback) === '1.0x (fallback)' &&
                getLastDevError().includes('Scaled layout overflow at 2.5x') &&
                getDevWatchdogAlert()?.kind === 'ui_scale',
            `UI scale exception falls back to 1.0x, surfaces alert, and recovers execution (readout='${formatDevUiScaleReadout(effFallback)}')`,
        );
        setDevUiScaleSetting(1.5);
        assert(!isDevUiScaleFallback1x(), 'Changing UI scale setting clears 1.0x fallback flag');
        clearDevWatchdogAlert();

        // 13c. All 5 UI scales (Auto, 1.25x, 1.5x, 2x, 2.5x) open, scroll, and Next/Back/Exit work cleanly across popups & Settings Tour
        // Temporarily give requestAnimationFrame a fast timer so scrollToControlById completes its async scroll & redraws card buttons
        const savedRaf = (globalThis as any).window.requestAnimationFrame;
        const savedCaf = (globalThis as any).window.cancelAnimationFrame;
        let rafClockMs = 0;
        (globalThis as any).window.requestAnimationFrame = (cb: (ts: number) => void) =>
            globalThis.setTimeout(() => {
                rafClockMs += 60;
                cb(rafClockMs);
            }, 4);
        (globalThis as any).window.cancelAnimationFrame = (id: any) => globalThis.clearTimeout(id);

        const stage = new Container();
        const layer = new Container();
        stage.addChild(layer);
        const mockApp: any = {
            canvas: {
                addEventListener: () => {},
                removeEventListener: () => {},
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
            },
            screen: { width: 1280, height: 720 },
            renderer: { resolution: 1 },
            stage,
            render: () => {},
        };

        const viewports13 = [
            { sw: 1280, sh: 720 },
            { sw: 640, sh: 360 },
            { sw: 360, sh: 640 },
        ];
        clearDevConsoleErrorsForTest();
        let uiScaleRuns = 0;
        try {
            for (const opt of DEV_UI_SCALE_OPTIONS) {
                setDevUiScaleSetting(opt.id);
                for (const vp of viewports13) {
                    mockApp.screen.width = vp.sw;
                    mockApp.screen.height = vp.sh;
                    setDevRecordingMode({ active: true, width: vp.sw, height: vp.sh, resolution: 1 });

                    // Settings Tour open -> scroll -> Next -> Back -> Exit
                    let tourExited = false;
                    let stepReadyCount = 0;
                    const tour = createPixiSettingsTourPopup(mockApp, layer);
                    tour.show({
                        lang: 'en',
                        startStep: 0,
                        autoPlay: true,
                        onReady: () => {
                            stepReadyCount++;
                        },
                        onClose: () => {
                            tourExited = true;
                        },
                    });
                    assert(tour.isVisible(), `Settings Tour visible at scale=${String(opt.id)}, ${vp.sw}x${vp.sh}`);
                    if (vp.sw === 360) {
                        const readyDeadline = Date.now() + 300;
                        while (stepReadyCount < 1 && Date.now() < readyDeadline) {
                            await new Promise((r) => globalThis.setTimeout(r, 12));
                        }
                        assert(stepReadyCount >= 1, `onReady settled at scale=${String(opt.id)}`);
                    }
                    const nextBtn = findPixiControlById(tour.container, 'coach.next');
                    const backBtnInit = findPixiControlById(tour.container, 'coach.back');
                    const exitBtnInit = findPixiControlById(tour.container, 'coach.exit');
                    assert(Boolean(nextBtn && backBtnInit && exitBtnInit), 'Coach Next/Back/Exit buttons rendered');
                    tour.resize();
                    findPixiControlById(tour.container, 'coach.next')?.emit('pointertap', { stopPropagation: () => {} } as any);
                    assert(tour.getCurrentStepIndex() === 1, `Settings Tour Next button works at scale=${String(opt.id)}`);
                    // Wait for async scroll + drawCaptionCard rebuild on one representative worst-case viewport per scale to verify live Back click
                    if (vp.sw === 360) {
                        const waitUntil = Date.now() + 850;
                        while (Date.now() < waitUntil) {
                            await new Promise((r) => globalThis.setTimeout(r, 25));
                            const backNow = findPixiControlById(tour.container, 'coach.back');
                            if (backNow && backNow.eventMode === 'static') break;
                        }
                        findPixiControlById(tour.container, 'coach.back')?.emit('pointertap', { stopPropagation: () => {} } as any);
                    } else {
                        tour.goToStep(0, { manual: true });
                    }
                    assert(tour.getCurrentStepIndex() === 0, `Settings Tour Back button/step works at scale=${String(opt.id)}`);
                    findPixiControlById(tour.container, 'coach.exit')?.emit('pointertap', { stopPropagation: () => {} } as any);
                    assert(tourExited && !tour.isVisible(), `Settings Tour Exit button closes cleanly at scale=${String(opt.id)}`);
                    tour.destroy();

                // How to Play open -> Next -> Back -> resize -> hide
                const howto = createPixiHowToPopup(mockApp, layer);
                howto.show({ lang: 'en', initialCard: 0, autoPlay: true, onClose: () => {} });
                howto.goToCard(1);
                howto.goToCard(0);
                howto.resize();
                howto.hide();
                howto.destroy();

                // Settings popup open -> scrollToControlById -> resize -> hide
                const settingsPop = createPixiSettingsPopup(mockApp, layer);
                settingsPop.show({ lang: 'en', sampleMode: true, expandedLandscape: true, onClose: () => {} });
                settingsPop.scrollToControlById('setting.language', 0);
                settingsPop.resize();
                settingsPop.hide();
                settingsPop.destroy();

                // Standard popup + History + Missions + Privacy + Music
                const stdPop = createPixiPopup(mockApp, layer);
                stdPop.show({
                    icon: '⏸️',
                    title: 'Game Paused',
                    body: 'Body text',
                    buttons: [{ id: 'ok', label: 'OK', variant: 'primary', onClick: () => {} }],
                });
                stdPop.resize();
                stdPop.hide();
                stdPop.destroy();

                const histPop = createPixiMatchHistoryPopup(mockApp, layer);
                histPop.show({ lang: 'en', sampleMode: true, onClose: () => {} });
                histPop.resize();
                histPop.hide();
                histPop.destroy();

                const misPop = createPixiDailyMissionsPopup(mockApp, layer);
                misPop.show({ lang: 'en', sampleMode: true, onClose: () => {} });
                misPop.resize();
                misPop.hide();
                misPop.destroy();

                const privPop = createPixiPrivacySafetyPopup(mockApp, layer);
                privPop.show({ lang: 'en', sampleMode: true, onClose: () => {} });
                privPop.resize();
                privPop.hide();
                privPop.destroy();

                const musPop = createPixiMusicPopup(mockApp, layer);
                musPop.show({ lang: 'en', sampleMode: true, onClose: () => {} });
                musPop.resize();
                musPop.hide();
                musPop.destroy();

                assert(
                    !isDevUiScaleFallback1x(),
                    `Zero UI scale fallback triggered across all popups at scale=${String(opt.id)}, ${vp.sw}x${vp.sh}`,
                );
                uiScaleRuns++;
                }
            }
        } finally {
            (globalThis as any).window.requestAnimationFrame = savedRaf;
            (globalThis as any).window.cancelAnimationFrame = savedCaf;
        }
        assert(uiScaleRuns === DEV_UI_SCALE_OPTIONS.length * viewports13.length, `Verified ${uiScaleRuns} UI-scale popup/tour test matrices`);
        stage.destroy({ children: true });

        // 13d. Lesson < 2s minimum duration guard & explicit Exit/Skip signal + idle guard
        resetDevLessonUserExitOrSkip();
        assert(!wasDevLessonUserExitOrSkipRequested(), 'resetDevLessonUserExitOrSkip clears Exit/Skip request flag');
        markDevLessonUserExitOrSkip();
        assert(wasDevLessonUserExitOrSkipRequested(), 'markDevLessonUserExitOrSkip marks Exit/Skip request flag');
        resetDevLessonUserExitOrSkip();

        const floatingSrc13 = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/FloatingControls.tsx'), 'utf8');
        const devMenuSrc13 = fs.readFileSync(path.resolve(process.cwd(), 'src/dev/DevPopupTestMenu.tsx'), 'utf8');
        assert(
            floatingSrc13.includes('activeLessonModeRef.current') &&
                floatingSrc13.includes('performance.now() - recStartPerfMsRef.current < 2000') &&
                floatingSrc13.includes('wasDevLessonUserExitOrSkipRequested()') &&
                floatingSrc13.includes("beginDevWatchdog('recording_start'") &&
                devMenuSrc13.includes('waitAutoPlayComplete(step.popup, isLessonKind(step.popup))') &&
                devMenuSrc13.includes('!isLesson && performance.now() - startedAt > 900') &&
                devMenuSrc13.includes('performance.now() - startAt > 5600') &&
                devMenuSrc13.includes('id="dev-watchdog-alert"') &&
                devMenuSrc13.includes('id="dev-rec-copy-debug-btn"'),
            'FloatingControls & DevPopupTestMenu enforce >=2s lesson recording guard, 5s watchdog alert UI, and Copy debug info button',
        );

        // 13e. Copy debug info snapshot & last 20 console errors cap
        setDevRecordingMode({ active: true, width: 1280, height: 720, resolution: 1 });
        clearDevConsoleErrorsForTest();
        for (let i = 1; i <= 25; i++) {
            recordDevConsoleError(`Test error #${i}`);
        }
        const dbg = buildDevDebugInfoSnapshot({
            appState: { phase: 'playing', modal: null },
            currentPopup: 'settings_tour',
            stepInfo: { stepId: 'setting.timer', stepNumber: 4, totalSteps: 108, autoPlayMode: 'playing' },
            language: 'ar',
            presetId: 'balanced',
            landscape: true,
            pixiScreen: { width: 1280, height: 720, resolution: 1 },
        });
        const dbgJson = formatDevDebugInfoText({
            appState: { phase: 'playing', modal: null },
            currentPopup: 'settings_tour',
            stepInfo: { stepId: 'setting.timer', stepNumber: 4, totalSteps: 108, autoPlayMode: 'playing' },
            language: 'ar',
            presetId: 'balanced',
            landscape: true,
        });
        const parsedDbg = JSON.parse(dbgJson);
        assert(
            dbg.appState.phase === 'playing' &&
                dbg.currentPopup === 'settings_tour' &&
                dbg.step.stepId === 'setting.timer' &&
                dbg.language === 'ar' &&
                dbg.preset.id === 'balanced' &&
                Boolean(dbg.uiScale.readout) &&
                dbg.canvasSize.stageWidth === 1280 &&
                dbg.canvasSize.stageHeight === 720 &&
                dbg.last20ConsoleErrors.length === 20 &&
                dbg.last20ConsoleErrors[0].message === 'Test error #6' &&
                dbg.last20ConsoleErrors[19].message === 'Test error #25' &&
                parsedDbg.last20ConsoleErrors.length === 20,
            'Debug info snapshot captures appState, popup, step, language, preset, uiScale, canvasSize, and latest 20 console errors',
        );
    } finally {
        console.error = origConsoleError;
        clearAllDevWatchdogs();
        clearDevWatchdogAlert();
        clearDevConsoleErrorsForTest();
        clearDevUiScaleFallback1x();
        resetDevLessonUserExitOrSkip();
        setDevUiScaleSetting('auto');
        setDevRecordingMode({ active: false, width: 1280, height: 720, resolution: 1 });
        setDevCoachLessonActive('test_coach', false);
        setDevCoachLessonActive('test_settings_tour', false);
        setDevCoachLessonActive('test_howto', false);
        if (!prevWin) {
            if (hadWin) (globalThis as any).window = prevWin;
            else delete (globalThis as any).window;
        }
        if (!prevDoc) {
            if (hadDoc) (globalThis as any).document = prevDoc;
            else delete (globalThis as any).document;
        }
        if (!prevCtx2d) {
            if (hadCtx2d) (globalThis as any).CanvasRenderingContext2D = prevCtx2d;
            else delete (globalThis as any).CanvasRenderingContext2D;
        }
        if (!prevHtmlCanvas) {
            if (hadHtmlCanvas) (globalThis as any).HTMLCanvasElement = prevHtmlCanvas;
            else delete (globalThis as any).HTMLCanvasElement;
        }
    }
}

await runSection13DevDiagnosticsTests();

// 14. Coach language change preservation (en -> fa -> ur -> ar -> zh -> fa at steps 3, 22, 60) & two-column pointer placement
async function runSection14LanguageAndTwoColPointerTests() {
    const hadWin = Object.prototype.hasOwnProperty.call(globalThis, 'window');
    const prevWin = (globalThis as any).window;
    const hadDoc = Object.prototype.hasOwnProperty.call(globalThis, 'document');
    const prevDoc = (globalThis as any).document;
    const hadCtx2d = Object.prototype.hasOwnProperty.call(globalThis, 'CanvasRenderingContext2D');
    const prevCtx2d = (globalThis as any).CanvasRenderingContext2D;
    const hadHtmlCanvas = Object.prototype.hasOwnProperty.call(globalThis, 'HTMLCanvasElement');
    const prevHtmlCanvas = (globalThis as any).HTMLCanvasElement;

    if (!prevCtx2d) {
        (globalThis as any).CanvasRenderingContext2D = function CanvasRenderingContext2D() {};
    }
    if (!prevDoc) {
        const fakeGrad = { addColorStop: () => {} };
        const baseCtx: Record<string, any> = {
            font: '12px sans-serif',
            textAlign: 'left',
            textBaseline: 'alphabetic',
            fillStyle: '#fff',
            strokeStyle: '#000',
            lineWidth: 1,
            globalAlpha: 1,
            shadowColor: 'transparent',
            shadowBlur: 0,
            measureText: (txt: string) => ({
                width: Math.max(8, (txt?.length || 1) * 7),
                actualBoundingBoxAscent: 10,
                actualBoundingBoxDescent: 3,
                fontBoundingBoxAscent: 11,
                fontBoundingBoxDescent: 3,
            }),
            createRadialGradient: () => fakeGrad,
            createLinearGradient: () => fakeGrad,
        };
        const fakeCtx: any = new Proxy(baseCtx, {
            get(target, prop) {
                if (prop in target) return target[prop as string];
                return () => {};
            },
        });
        class FakeHTMLCanvasElement {
            width = 256;
            height = 64;
            style: Record<string, any> = {};
            getContext() {
                return fakeCtx;
            }
            toDataURL() {
                return '';
            }
        }
        if (!prevHtmlCanvas) {
            (globalThis as any).HTMLCanvasElement = FakeHTMLCanvasElement;
        }
        (globalThis as any).document = {
            createElement: (tag: string) =>
                tag === 'canvas'
                    ? new FakeHTMLCanvasElement()
                    : { style: {}, click: () => {}, setAttribute: () => {}, remove: () => {} },
            addEventListener: () => {},
            removeEventListener: () => {},
            body: { appendChild: () => {}, removeChild: () => {} },
        };
    }

    let rafClockMs = 0;
    if (!prevWin) {
        (globalThis as any).window = {
            addEventListener: () => {},
            removeEventListener: () => {},
            requestAnimationFrame: (cb: (ts: number) => void) =>
                globalThis.setTimeout(() => {
                    rafClockMs += 60;
                    cb(rafClockMs);
                }, 4),
            cancelAnimationFrame: (id: any) => globalThis.clearTimeout(id),
            setTimeout: (...args: any[]) => globalThis.setTimeout(...(args as [any, ...any[]])),
            clearTimeout: (id: any) => globalThis.clearTimeout(id),
            setInterval: (...args: any[]) => globalThis.setInterval(...(args as [any, ...any[]])),
            clearInterval: (id: any) => globalThis.clearInterval(id),
            location: { search: '', href: 'http://localhost:3000/', pathname: '/', origin: 'http://localhost:3000' },
            innerWidth: 1280,
            innerHeight: 720,
            devicePixelRatio: 1,
        };
    }

    const rectOverlap = (
        a: { x: number; y: number; width: number; height: number },
        b: { x: number; y: number; width: number; height: number },
    ) => {
        const ox = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
        const oy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
        return ox * oy;
    };

    const collectTexts = (node: Container): string[] => {
        const out: string[] = [];
        if (node instanceof Text && typeof node.text === 'string') {
            out.push(node.text);
        }
        for (const ch of node.children) {
            if (ch instanceof Container) {
                out.push(...collectTexts(ch));
            }
        }
        return out;
    };

    try {
        // 14a. Switching en -> fa -> ur -> ar -> zh -> fa at steps 3, 22, and 60 preserves step index, target, scroll, localized caption, and auto-play
        const stage = new Container();
        const layer = new Container();
        stage.addChild(layer);
        const mockApp: any = {
            canvas: {
                addEventListener: () => {},
                removeEventListener: () => {},
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
            },
            screen: { width: 1280, height: 720 },
            renderer: { resolution: 1 },
            stage,
            render: () => {},
        };
        setDevRecordingMode({ active: false, width: 1280, height: 720, resolution: 1 });
        setDevUiScaleSetting('auto');

        const langChain = ['fa', 'ur', 'ar', 'zh', 'fa'] as const;
        for (const testStep of [3, 22, 60]) {
            const expectedStepMeta = SETTINGS_REGISTRY[testStep];
            assert(Boolean(expectedStepMeta), `Step ${testStep} exists in SETTINGS_REGISTRY`);

            let ready = false;
            const tour = createPixiSettingsTourPopup(mockApp, layer);
            tour.show({
                lang: 'en',
                sampleMode: true,
                startStep: testStep,
                autoPlay: true,
                autoPlaySpeed: 'normal',
                onReady: () => {
                    ready = true;
                },
                onClose: () => {},
            });
            const deadline = Date.now() + 900;
            while (!ready && Date.now() < deadline) {
                await new Promise((r) => globalThis.setTimeout(r, 12));
            }
            assert(ready, `Step ${testStep} initial tour settled ready`);
            assert(tour.getCurrentStepIndex() === testStep, `Step ${testStep} starts at exact index ${testStep}`);
            assert(
                tour.getCurrentStep()?.targetId === expectedStepMeta.id,
                `Step ${testStep} initial targetId matches ${expectedStepMeta.id}`,
            );
            assert(tour.getAutoPlayMode() === 'playing', `Step ${testStep} auto-play starts playing`);
            const initialRect = tour.getHighlightedTargetRect();
            assert(
                Boolean(initialRect && initialRect.width > 0 && initialRect.height > 0),
                `Step ${testStep} has valid initial highlighted rect`,
            );
            const initialScrollY = tour.getScrollY();

            for (const nextLang of langChain) {
                tour.setLang(nextLang);
                const curIdx = tour.getCurrentStepIndex();
                const curStep = tour.getCurrentStep();
                const curRect = tour.getHighlightedTargetRect();
                const curScrollY = tour.getScrollY();
                const cardNode = findPixiControlById(tour.container, 'coach.card');
                const cardTexts = cardNode ? collectTexts(cardNode).join(' | ') : '';
                const expectedTitle = getSettingsTourText(expectedStepMeta.id, nextLang).title;
                const expectedNext = tr(nextLang, 'coachNext');

                assert(
                    curIdx === testStep,
                    `Step ${testStep} -> ${nextLang}: step index preserved (${curIdx} === ${testStep})`,
                );
                assert(
                    curStep?.id === expectedStepMeta.id && curStep?.targetId === expectedStepMeta.id,
                    `Step ${testStep} -> ${nextLang}: highlighted target remains ${expectedStepMeta.id}`,
                );
                assert(
                    Boolean(curRect && curRect.width > 0 && curRect.height > 0),
                    `Step ${testStep} -> ${nextLang}: highlighted target rect stays valid`,
                );
                assert(
                    Math.abs(curScrollY - initialScrollY) <= 2,
                    `Step ${testStep} -> ${nextLang}: scroll position preserved (${curScrollY} vs ${initialScrollY})`,
                );
                assert(
                    cardTexts.includes(expectedTitle) && cardTexts.includes(expectedNext),
                    `Step ${testStep} -> ${nextLang}: caption rebuilt in ${nextLang} ('${expectedTitle}')`,
                );
                assert(
                    tour.getAutoPlayMode() === 'playing',
                    `Step ${testStep} -> ${nextLang}: auto-play remains playing`,
                );
            }
            tour.hide();
            tour.destroy();
        }
        stage.destroy({ children: true });

        // 14b. Two-column grid pointer geometry unit checks: left col -> left outside edge, right col -> right outside edge, odd last tile -> outside edge, both sides occupied -> above/below
        const sw = 800;
        const sh = 600;
        const cardW = 300;
        const cardH = 140;

        // Left column tile in a 2-col grid (neighbours on right, above, below)
        const leftTile = { x: 180, y: 240, width: 200, height: 86 };
        const rightSib = { x: 392, y: 240, width: 200, height: 86 };
        const aboveLeft = { x: 180, y: 142, width: 200, height: 86 };
        const aboveRight = { x: 392, y: 142, width: 200, height: 86 };
        const belowLeft = { x: 180, y: 338, width: 200, height: 86 };
        const belowRight = { x: 392, y: 338, width: 200, height: 86 };
        const avoidLeftTile = [rightSib, aboveLeft, aboveRight, belowLeft, belowRight];

        const ctxLeft = classifyCoachGridContext(leftTile, avoidLeftTile);
        assert(
            ctxLeft.inTwoColumn && ctxLeft.outsideSide === 'left' && !ctxLeft.bothSidesOccupied,
            'classifyCoachGridContext identifies left-column two-col tile outsideSide=left',
        );
        const cardLeft = computeCaptionCardPlacement({
            target: leftTile,
            cardW,
            cardH,
            screenW: sw,
            screenH: sh,
            avoidRects: avoidLeftTile,
            pointerScale: 1,
        });
        const ptrLeft = computeCoachPointerPlacement({
            target: leftTile,
            card: { x: cardLeft.x, y: cardLeft.y, width: cardW, height: cardH },
            side: cardLeft.side,
            scale: 1,
            avoidRects: avoidLeftTile,
            screenW: sw,
            screenH: sh,
        });
        assert(
            ptrLeft.visible &&
                ptrLeft.angleRad === 0 &&
                ptrLeft.tipX < leftTile.x &&
                avoidLeftTile.every((s) => rectOverlap(ptrLeft.bbox, s) === 0),
            'Left-column two-col tile pointer stays on free left outside edge with zero sibling overlap',
        );

        // Right column tile in a 2-col grid
        const avoidRightTile = [leftTile, aboveLeft, aboveRight, belowLeft, belowRight];
        const ctxRight = classifyCoachGridContext(rightSib, avoidRightTile);
        assert(
            ctxRight.inTwoColumn && ctxRight.outsideSide === 'right' && !ctxRight.bothSidesOccupied,
            'classifyCoachGridContext identifies right-column two-col tile outsideSide=right',
        );
        const cardRight = computeCaptionCardPlacement({
            target: rightSib,
            cardW,
            cardH,
            screenW: sw,
            screenH: sh,
            avoidRects: avoidRightTile,
            pointerScale: 1,
        });
        const ptrRight = computeCoachPointerPlacement({
            target: rightSib,
            card: { x: cardRight.x, y: cardRight.y, width: cardW, height: cardH },
            side: cardRight.side,
            scale: 1,
            avoidRects: avoidRightTile,
            screenW: sw,
            screenH: sh,
        });
        assert(
            ptrRight.visible &&
                Math.abs(ptrRight.angleRad - Math.PI) < 0.01 &&
                ptrRight.tipX > rightSib.x + rightSib.width &&
                avoidRightTile.every((s) => rectOverlap(ptrRight.bbox, s) === 0),
            'Right-column two-col tile pointer stays on free right outside edge with zero sibling overlap',
        );

        // Odd last row tile in a 2-column grid (no same-row sibling, only previous row column context)
        const oddLastLtr = { x: 180, y: 436, width: 200, height: 86 };
        const oddAvoid = [belowLeft, belowRight];
        const ctxOddLtr = classifyCoachGridContext(oddLastLtr, oddAvoid);
        assert(
            ctxOddLtr.inTwoColumn && ctxOddLtr.outsideSide === 'left',
            'Odd final tile in LTR two-col grid still detects outsideSide=left from upper row',
        );
        const oddLastRtl = { x: 392, y: 436, width: 200, height: 86 };
        const ctxOddRtl = classifyCoachGridContext(oddLastRtl, oddAvoid);
        assert(
            ctxOddRtl.inTwoColumn && ctxOddRtl.outsideSide === 'right',
            'Odd final tile in RTL two-col grid detects outsideSide=right from upper row',
        );

        // Both horizontal sides occupied (middle control in 3-item row) -> points strictly from above or below
        const midCtrl = { x: 310, y: 260, width: 120, height: 48 };
        const midAvoid = [
            { x: 170, y: 260, width: 120, height: 48 },
            { x: 450, y: 260, width: 120, height: 48 },
        ];
        const ctxBoth = classifyCoachGridContext(midCtrl, midAvoid);
        assert(ctxBoth.bothSidesOccupied, 'classifyCoachGridContext detects both horizontal sides occupied');
        const cardBoth = computeCaptionCardPlacement({
            target: midCtrl,
            cardW,
            cardH,
            screenW: sw,
            screenH: sh,
            avoidRects: midAvoid,
            pointerScale: 1,
        });
        const ptrBoth = computeCoachPointerPlacement({
            target: midCtrl,
            card: { x: cardBoth.x, y: cardBoth.y, width: cardW, height: cardH },
            side: cardBoth.side,
            scale: 1,
            avoidRects: midAvoid,
            screenW: sw,
            screenH: sh,
        });
        const isVerticalPointer =
            Math.abs(ptrBoth.angleRad - Math.PI / 2) < 0.01 || Math.abs(ptrBoth.angleRad + Math.PI / 2) < 0.01;
        assert(
            ptrBoth.visible && isVerticalPointer && midAvoid.every((s) => rectOverlap(ptrBoth.bbox, s) === 0),
            'When both sides are occupied, pointer points strictly from above or below with zero sibling overlap',
        );

        // 14c. Live Settings Tour integration across Arena, Board, and Token two-column grids in LTR ('en') and RTL ('ar')
        const marvelTwoCol = TOKEN_STYLE_LIST.filter((t) => t.category === 'marvel');
        const twoColSamples: Array<{ id: string; colIndex: 0 | 1 }> = [
            { id: 'setting.arena.cyber_tech', colIndex: 0 },
            { id: 'setting.arena.felt', colIndex: 1 },
            { id: 'setting.arena.golden_palace', colIndex: 0 }, // last odd Arena tile
            { id: `setting.board.${BOARD_THEME_LIST[0].id}`, colIndex: 0 },
            { id: `setting.board.${BOARD_THEME_LIST[1].id}`, colIndex: 1 },
            { id: `setting.token.${marvelTwoCol[0].id}`, colIndex: 0 },
            { id: `setting.token.${marvelTwoCol[1].id}`, colIndex: 1 },
        ];
        const viewports14 = [
            { w: 1280, h: 720 },
            { w: 640, h: 360 },
            { w: 360, h: 640 },
        ];
        let liveGridChecks = 0;
        for (const vp of viewports14) {
            const stg = new Container();
            const lyr = new Container();
            stg.addChild(lyr);
            const app14: any = {
                canvas: {
                    addEventListener: () => {},
                    removeEventListener: () => {},
                    getBoundingClientRect: () => ({ left: 0, top: 0, width: vp.w, height: vp.h }),
                },
                screen: { width: vp.w, height: vp.h },
                renderer: { resolution: 1 },
                stage: stg,
                render: () => {},
            };
            for (const langCode of ['en', 'ar']) {
                const rtl = isRtlLang(langCode);
                for (const sample of twoColSamples) {
                    const { id, colIndex } = sample;
                    const stepIdx = SETTINGS_REGISTRY.findIndex((s) => s.id === id);
                    assert(stepIdx >= 0, `Registry index found for ${id}`);
                    let settled = false;
                    const tCtrl = createPixiSettingsTourPopup(app14, lyr);
                    tCtrl.show({
                        lang: langCode,
                        sampleMode: true,
                        startStep: stepIdx,
                        autoPlay: false,
                        onReady: () => {
                            settled = true;
                        },
                        onClose: () => {},
                    });
                    const dl = Date.now() + 900;
                    while (!settled && Date.now() < dl) {
                        await new Promise((r) => globalThis.setTimeout(r, 10));
                    }
                    const targetRect = tCtrl.getHighlightedTargetRect();
                    assert(Boolean(targetRect), `${id} (${langCode}, ${vp.w}x${vp.h}) resolved target rect`);
                    const cardNode = findPixiControlById(tCtrl.container, 'coach.card');
                    const ptrNode = findPixiControlById(tCtrl.container, 'coach.pointer');
                    assert(Boolean(cardNode && ptrNode), `${id} (${langCode}) rendered coach card and pointer`);
                    if (ptrNode && ptrNode.visible && targetRect) {
                        // In RTL, cols swap horizontally (col 0 on right, col 1 on left)
                        const expectedOutside: 'left' | 'right' = rtl
                            ? colIndex === 1
                                ? 'left'
                                : 'right'
                            : colIndex === 1
                            ? 'right'
                            : 'left';
                        const tipX = ptrNode.x;
                        const angle = ptrNode.children[0]?.rotation ?? 0;
                        const pointsOutside =
                            expectedOutside === 'left'
                                ? tipX <= targetRect.x + 2 && Math.abs(angle - 0) < 0.05
                                : tipX >= targetRect.x + targetRect.width - 2 && Math.abs(angle - Math.PI) < 0.05;
                        const pointsVert = Math.abs(Math.abs(angle) - Math.PI / 2) < 0.05;
                        assert(
                            pointsOutside || pointsVert,
                            `${id} (${langCode}, ${vp.w}x${vp.h}) pointer sits on outside edge '${expectedOutside}' or vertical, never inside neighbour (angle=${angle.toFixed(2)}, tipX=${tipX.toFixed(1)}, target=[${targetRect.x.toFixed(1)}..${(targetRect.x + targetRect.width).toFixed(1)}])`,
                        );
                    }
                    tCtrl.hide();
                    tCtrl.destroy();
                    liveGridChecks++;
                }
            }
            stg.destroy({ children: true });
        }
        assert(
            liveGridChecks === viewports14.length * 2 * twoColSamples.length,
            `Verified ${liveGridChecks} live Settings Tour two-column grid pointer placements`,
        );
    } finally {
        setDevUiScaleSetting('auto');
        setDevRecordingMode({ active: false, width: 1280, height: 720, resolution: 1 });
        if (!prevWin) {
            if (hadWin) (globalThis as any).window = prevWin;
            else delete (globalThis as any).window;
        }
        if (!prevDoc) {
            if (hadDoc) (globalThis as any).document = prevDoc;
            else delete (globalThis as any).document;
        }
        if (!prevCtx2d) {
            if (hadCtx2d) (globalThis as any).CanvasRenderingContext2D = prevCtx2d;
            else delete (globalThis as any).CanvasRenderingContext2D;
        }
        if (!prevHtmlCanvas) {
            if (hadHtmlCanvas) (globalThis as any).HTMLCanvasElement = prevHtmlCanvas;
            else delete (globalThis as any).HTMLCanvasElement;
        }
    }
}

await runSection14LanguageAndTwoColPointerTests();

console.log('🎉 ALL PIXI RENDER GUARD, I18N & COMPLIANCE TESTS PASSED!');
process.exit(0);



