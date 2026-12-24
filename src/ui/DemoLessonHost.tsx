import { useEffect, useRef } from 'react';
import { Container, Graphics, Rectangle, type Application } from 'pixi.js';
import { isRtlLang } from '../i18n';
import { DEFAULT_PLAYERS, store, useStore } from '../state/store';
import { bindDevRecordingSurface, createPixiApp, safeDestroyPixiChild, scheduleSafePixiRender } from '../game/pixiApp';
import { createStage } from '../game/stage';
import { createLudoScene, type Scene } from '../game/ludoScene';
import {
    createPixiCoach,
    doesSpotlightMatchTarget,
    type PixiCoachController,
    type PixiCoachLesson,
    type PixiCoachRect,
} from '../game/pixiCoach';
import { createPixiSettingsTourPopup, type PixiSettingsTourController } from '../game/pixiSettingsTour';
import { ACTIVE_DEMO_LESSONS, type ActiveDemoLessonId } from '../game/demoLessonData';
import { getDemoLessonStepText, getDemoUiText } from '../game/demoLessonText';
import { getDemoPreviewLang, setDemoActive, setDemoAudioFlags, subscribeDemoMode } from '../game/demoMode';
import {
    DEMO_PLAYLIST_ITEMS,
    formatPlaylistTitleCard,
    getPlaylistItemStepBounds,
    getPlaylistItemTitle,
} from '../game/demoPlaylist';
import { POPUP_FONT_FAMILY, createPopupText, formatBidiText } from '../game/pixiPopup';
import { computeTargetUiScale, formatDevUiScaleReadout, resolvePixiCanvasResolution } from '../game/devUiScale';
import {
    closeDemoLesson,
    getDevDemoLessonEndStep,
    getDevDemoLessonStep,
    getDevEffectiveUiScale,
    getDevHowToAutoPlay,
    getDevPixiPopupTest,
    getDevRecordingMode,
    getDevUiScaleSetting,
    recordDevLessonQaProbe,
    setDevCoachLessonActive,
    setDevDemoLessonStep,
    setDevHowToAutoPlay,
    setDevHowToAutoPlayMode,
    setDevLessonReady,
    setDevPixiPopupTest,
    subscribeDevDemoLessonStep,
    subscribeDevHowToAutoPlay,
    subscribeDevHowToAutoPlayResume,
    type ActiveDemoLessonLaunch,
} from '../game/bus';
import { finishDevWatchdog, runWithDevUiScaleFallback } from '../game/devDiagnostics';

const DEMO_PLAYERS = DEFAULT_PLAYERS.map((pl) => ({ ...pl, ai: false }));
const DEFAULT_PLAYLIST_TITLE_MS = 1500;

/**
 * Isolated full-viewport Pixi overlay for interactive Demo board lessons AND the Play All playlist.
 * Keeps a single persistent Pixi canvas/Application across Play All transitions so MediaRecorder
 * captures continuously, while completely destroying and recreating each lesson's sandbox scene
 * between lessons (zero state leaking between seeded boards).
 */
export function DemoLessonHost({ launch }: { launch: ActiveDemoLessonLaunch }) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const activeLangRef = useRef<string>(getDemoPreviewLang() || store.get().settings.lang || 'en');
    const applyLangFnRef = useRef<((nextLang: string) => void) | null>(null);
    const storeLang = useStore((s) => s.settings.lang);

    useEffect(() => {
        let cancelled = false;
        let app: Application | null = null;
        let recSurface: { syncLayout: () => void; syncTicker: () => void; destroy: () => void } | null = null;
        let ro: ResizeObserver | null = null;
        let cleanupWinResize: (() => void) | null = null;
        let unsubDevAutoPlay = () => {};
        let unsubDevAutoPlayResume = () => {};
        let unsubDevStep = () => {};

        // Per-lesson disposable Pixi sub-trees
        let activeStage: ReturnType<typeof createStage> | null = null;
        let activeScene: Scene | null = null;
        let activeCoachLayer: Container | null = null;
        let activeCoach: PixiCoachController | null = null;
        let activeTourLayer: Container | null = null;
        let activeTour: PixiSettingsTourController | null = null;
        let titleLayer: Container | null = null;
        let titleTimerId: number | null = null;
        let activeLessonKey: string | null = null;
        let activeLessonDemoId: ActiveDemoLessonId | null = null;

        const playlistRange = launch.playlistRange ?? null;
        const isPlaylist = Boolean(playlistRange);
        const titleDurationMs = Math.max(200, Math.round(launch.playlistTitleMs ?? DEFAULT_PLAYLIST_TITLE_MS));
        let readySignaled = false;
        let inTitleTransition = false;
        let activeItemIdx = playlistRange ? playlistRange.startItemIndex : 0;
        let activeStartStep = playlistRange ? playlistRange.startStep : (launch.startStep ?? 0);
        let activeAutoPlay = typeof launch.autoPlay === 'boolean' ? launch.autoPlay : true;
        let activeSpeed = import.meta.env.DEV ? getDevHowToAutoPlay().speed : ('normal' as const);
        let pendingTransitionTarget: { itemIndex: number; startStep: number; autoPlay: boolean } | null = null;

        const clearTitleCard = () => {
            if (titleTimerId !== null) {
                window.clearTimeout(titleTimerId);
                titleTimerId = null;
            }
            inTitleTransition = false;
            pendingTransitionTarget = null;
            if (titleLayer && !titleLayer.destroyed) {
                for (const ch of titleLayer.removeChildren()) {
                    safeDestroyPixiChild(ch, { children: true });
                }
                titleLayer.visible = false;
            }
        };

        const destroyCurrentLesson = () => {
            try { activeCoach?.destroy(); } catch {}
            activeCoach = null;
            if (activeCoachLayer && !activeCoachLayer.destroyed) {
                try { activeCoachLayer.parent?.removeChild(activeCoachLayer); } catch {}
                safeDestroyPixiChild(activeCoachLayer, { children: true });
            }
            activeCoachLayer = null;

            try { activeTour?.destroy(); } catch {}
            activeTour = null;
            if (activeTourLayer && !activeTourLayer.destroyed) {
                try { activeTourLayer.parent?.removeChild(activeTourLayer); } catch {}
                safeDestroyPixiChild(activeTourLayer, { children: true });
            }
            activeTourLayer = null;

            try { activeScene?.destroy(); } catch {}
            activeScene = null;

            if (activeStage) {
                const root = activeStage.root;
                try { activeStage.destroy(); } catch {}
                if (root && !root.destroyed) {
                    try { root.parent?.removeChild(root); } catch {}
                    safeDestroyPixiChild(root, { children: true });
                }
            }
            activeStage = null;

            if (activeLessonKey) {
                setDevCoachLessonActive(activeLessonKey, false);
                activeLessonKey = null;
            }
            activeLessonDemoId = null;
        };

        const exitAll = () => {
            clearTitleCard();
            destroyCurrentLesson();
            if (import.meta.env.DEV) {
                setDevHowToAutoPlayMode('off');
                setDevHowToAutoPlay({ enabled: false });
                setDevLessonReady(null);
                if (launch.devKind && getDevPixiPopupTest() === launch.devKind) {
                    setDevPixiPopupTest(null);
                }
            }
            closeDemoLesson();
        };

        const reportQaProbe = (
            lessonId: string,
            stepId: string,
            stepIdx: number,
            title: string,
            text: string,
            targetFound: boolean,
            popupOpen: boolean,
            targetRect?: PixiCoachRect | null,
            expectedPopup = false,
            spotlightRectOverride?: PixiCoachRect | null,
            metricsOverride?: ReturnType<PixiCoachController['getCaptionCardMetrics']>,
        ) => {
            if (!import.meta.env.DEV) return;
            const metrics = metricsOverride ?? activeCoach?.getCaptionCardMetrics() ?? null;
            if (!metrics) return;
            const sizeOk =
                metrics.buttonHeightPx >= metrics.minButtonHPx &&
                metrics.bodyFontPx >= metrics.minBodyFontPx;
            const sw = Math.max(260, Math.round(app?.screen?.width || 800));
            const sh = Math.max(240, Math.round(app?.screen?.height || 600));
            const spotRect =
                spotlightRectOverride !== undefined
                    ? spotlightRectOverride
                    : activeCoach?.getSpotlightRect() ?? null;
            const spotCheck =
                targetRect && spotRect
                    ? doesSpotlightMatchTarget(
                          spotRect,
                          targetRect,
                          sw,
                          sh,
                          metrics.scale,
                          2,
                      )
                    : { matches: false, maxDeltaPx: Number.POSITIVE_INFINITY };
            const rtlCheck = activeScene?.verifyDemoRtlNameplates?.();
            const effScale = getDevEffectiveUiScale();
            const uiScaleLabel = effScale.active
                ? formatDevUiScaleReadout(effScale)
                : `${getDevUiScaleSetting() === 'auto' ? 'Auto' : getDevUiScaleSetting()} ${metrics.scale.toFixed(2)}x`;
            const spotlightOk = targetRect ? spotCheck.matches : undefined;
            const popupOk = !expectedPopup || popupOpen;
            const rtlOk = rtlCheck ? rtlCheck.ok : undefined;
            const passed =
                targetFound &&
                popupOk &&
                sizeOk &&
                spotlightOk !== false &&
                rtlOk !== false;
            recordDevLessonQaProbe({
                lessonId,
                stepId,
                stepIndex: stepIdx,
                captionLength: title.length + text.length,
                targetFound,
                popupOpen,
                buttonHeightPx: metrics.buttonHeightPx,
                minButtonHPx: metrics.minButtonHPx,
                bodyFontPx: metrics.bodyFontPx,
                minBodyFontPx: metrics.minBodyFontPx,
                sizeOk,
                spotlightMatchesTarget: spotlightOk,
                spotlightMaxDeltaPx:
                    targetRect && Number.isFinite(spotCheck.maxDeltaPx)
                        ? spotCheck.maxDeltaPx
                        : undefined,
                rtlNameplateOk: rtlOk,
                rtlNameplateLangs: rtlCheck?.langs,
                lang: activeLangRef.current || 'en',
                viewport: `${sw}x${sh}`,
                uiScale: uiScaleLabel,
                expectedPopup,
                status: passed ? 'ok' : 'fail',
                targetRectPx: targetRect ?? null,
                spotlightRectPx: spotRect ?? null,
                updatedAt: Date.now(),
            });
        };

        const drawTitleCard = (itemIdx: number) => {
            if (!app || !titleLayer || titleLayer.destroyed) return;
            const item = DEMO_PLAYLIST_ITEMS[itemIdx];
            if (!item) return;
            for (const ch of titleLayer.removeChildren()) {
                safeDestroyPixiChild(ch, { children: true });
            }
            const sw = Math.max(260, app.screen?.width || 800);
            const sh = Math.max(240, app.screen?.height || 600);
            const langNow = activeLangRef.current || 'en';
            const rtl = isRtlLang(langNow);
            const rec = getDevRecordingMode();
            const res = resolvePixiCanvasResolution(app, rec.active, rec.resolution);
            const uiScale = computeTargetUiScale({
                active: true,
                setting: getDevUiScaleSetting(),
                normalScale: Math.max(0.85, Math.min(1.25, Math.min(sw / 720, sh / 540))),
                sw,
                sh,
                resolution: res,
                baseBodyFont: 15,
                baseTitleFont: 22,
                baseButtonH: 42,
                maxAutoScale: 2.2,
            });
            const s = uiScale.scale;
            const bg = new Graphics();
            bg.rect(0, 0, sw, sh).fill({ color: 0x02070a, alpha: 0.94 });
            bg.eventMode = 'static';
            bg.hitArea = new Rectangle(0, 0, sw, sh);
            titleLayer.addChild(bg);

            const cardW = Math.min(uiScale.mins.maxCardW, Math.max(260, Math.round(520 * Math.min(1.4, s))));
            const padX = Math.round(24 * Math.min(1.3, s));
            const padY = Math.round(24 * Math.min(1.3, s));
            const lessonTitle = getPlaylistItemTitle(item, langNow);
            const headline = formatPlaylistTitleCard(itemIdx, DEMO_PLAYLIST_ITEMS.length, lessonTitle, langNow);
            const subline = getDemoUiText('playlistStepsSub', langNow, { n: String(item.totalSteps) });

            const titleTxt = createPopupText(
                formatBidiText(headline, rtl),
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.max(uiScale.mins.minTitlePx, Math.round(22 * s)),
                    fontWeight: '900',
                    fill: 0xf8fafc,
                    align: 'center',
                    wordWrap: true,
                    wordWrapWidth: Math.max(180, cardW - padX * 2),
                },
                rtl,
            );
            titleTxt.anchor.set(0.5, 0);

            const subTxt = createPopupText(
                formatBidiText(subline, rtl),
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.max(uiScale.mins.minBodyPx, Math.round(13 * s)),
                    fontWeight: '700',
                    fill: 0x38bdf8,
                    align: 'center',
                },
                rtl,
            );
            subTxt.anchor.set(0.5, 0);

            const cardH = padY * 2 + Math.ceil(titleTxt.height) + 12 + Math.ceil(subTxt.height);
            const cardX = Math.round((sw - cardW) / 2);
            const cardY = Math.round((sh - cardH) / 2);
            const cardBg = new Graphics();
            cardBg.roundRect(cardX, cardY, cardW, cardH, 20).fill({ color: 0x051524, alpha: 0.98 });
            cardBg.roundRect(cardX, cardY, cardW, cardH, 20).stroke({ color: 0x38bdf8, width: 2.2, alpha: 0.9 });
            titleTxt.position.set(sw / 2, cardY + padY);
            subTxt.position.set(sw / 2, cardY + padY + Math.ceil(titleTxt.height) + 12);

            titleLayer.addChild(cardBg, titleTxt, subTxt);
            titleLayer.visible = true;
            scheduleSafePixiRender(app);
        };

        const showPlaylistItem = (itemIdx: number, startStep: number, autoPlay: boolean, showTitleCard: boolean) => {
            if (cancelled || !app || !playlistRange) return;
            if (itemIdx < playlistRange.startItemIndex || itemIdx > playlistRange.endItemIndex) {
                exitAll();
                return;
            }
            activeItemIdx = itemIdx;
            activeStartStep = startStep;
            activeAutoPlay = autoPlay;

            if (showTitleCard) {
                clearTitleCard();
                destroyCurrentLesson();
                inTitleTransition = true;
                pendingTransitionTarget = { itemIndex: itemIdx, startStep, autoPlay };
                if (import.meta.env.DEV && autoPlay) {
                    setDevHowToAutoPlayMode('playing');
                }
                drawTitleCard(itemIdx);
                titleTimerId = window.setTimeout(() => {
                    titleTimerId = null;
                    if (cancelled || !pendingTransitionTarget) return;
                    const next = pendingTransitionTarget;
                    clearTitleCard();
                    mountItem(next.itemIndex, next.startStep, next.autoPlay);
                }, titleDurationMs);
                return;
            }
            mountItem(itemIdx, startStep, autoPlay);
        };

        const mountItem = (itemIdx: number, startStep: number, autoPlay: boolean) => {
            if (cancelled || !app) return;
            clearTitleCard();
            destroyCurrentLesson();

            const langNow = activeLangRef.current || 'en';
            const item = isPlaylist ? DEMO_PLAYLIST_ITEMS[itemIdx] : null;
            const bounds = isPlaylist && playlistRange
                ? getPlaylistItemStepBounds(itemIdx, playlistRange)
                : null;
            const badgePrefix = item
                ? getDemoUiText('playlistBadgePrefix', langNow, {
                      n: String(item.index + 1),
                      total: String(DEMO_PLAYLIST_ITEMS.length),
                  })
                : undefined;
            const hasNextLesson = Boolean(isPlaylist && playlistRange && itemIdx < playlistRange.endItemIndex);
            const hasPrevLesson = Boolean(isPlaylist && playlistRange && itemIdx > playlistRange.startItemIndex);
            const skipLabel = hasNextLesson ? getDemoUiText('playlistSkipLesson', langNow) : undefined;

            const handleLessonDone = () => {
                if (cancelled) return;
                if (hasNextLesson) {
                    const nextBounds = getPlaylistItemStepBounds(itemIdx + 1, playlistRange!);
                    showPlaylistItem(itemIdx + 1, nextBounds.startStep, true, true);
                    return;
                }
                exitAll();
            };

            const handleLessonSkip = () => {
                if (cancelled) return;
                if (hasNextLesson) {
                    const nextBounds = getPlaylistItemStepBounds(itemIdx + 1, playlistRange!);
                    showPlaylistItem(itemIdx + 1, nextBounds.startStep, activeAutoPlay, true);
                    return;
                }
                exitAll();
            };

            const handlePrevLesson = () => {
                if (cancelled || !hasPrevLesson) return;
                const prevBounds = getPlaylistItemStepBounds(itemIdx - 1, playlistRange!);
                showPlaylistItem(itemIdx - 1, prevBounds.endStep, false, false);
            };

            // Settings Tour segment inside Play All
            if (item && item.kind === 'settings_tour') {
                setDemoActive(false);
                activeLessonKey = 'demo_playlist:settings_tour';
                setDevCoachLessonActive(activeLessonKey, true);
                activeTourLayer = new Container();
                app.stage.addChild(activeTourLayer);
                if (titleLayer && !titleLayer.destroyed) {
                    app.stage.addChild(titleLayer);
                }
                const tourCtrl = createPixiSettingsTourPopup(app, activeTourLayer);
                activeTour = tourCtrl;
                tourCtrl.show({
                    lang: langNow,
                    sampleMode: true,
                    startStep,
                    endStep: bounds?.endStep,
                    autoPlay,
                    autoPlaySpeed: activeSpeed,
                    allowBackAtFirst: hasPrevLesson,
                    onPrevLesson: hasPrevLesson ? handlePrevLesson : undefined,
                    skipLabelOverride: skipLabel,
                    stepBadgePrefix: badgePrefix,
                    onSkip: handleLessonSkip,
                    onReady: () => {
                        if (!readySignaled && import.meta.env.DEV) {
                            readySignaled = true;
                            if (launch.devKind) setDevLessonReady(launch.devKind);
                            finishDevWatchdog('popup_open');
                        }
                    },
                    onStepChange: (stepIdx) => {
                        if (import.meta.env.DEV) setDevDemoLessonStep(stepIdx);
                    },
                    onStepReady: (stepIdx, stepObj) => {
                        if (!import.meta.env.DEV) return;
                        const targetRect = tourCtrl.getTargetBounds(stepObj.targetId);
                        reportQaProbe(
                            'settings_tour',
                            stepObj.id,
                            stepIdx,
                            stepObj.title,
                            stepObj.text,
                            Boolean(targetRect),
                            tourCtrl.isSettingsVisible(),
                            targetRect,
                            true,
                            tourCtrl.getSpotlightRect(),
                            tourCtrl.getCaptionCardMetrics(),
                        );
                    },
                    onAutoPlayChange: (mode) => {
                        if (cancelled) return;
                        if (mode === 'off' && (hasNextLesson || inTitleTransition)) {
                            return;
                        }
                        activeAutoPlay = mode === 'playing';
                        if (import.meta.env.DEV) {
                            setDevHowToAutoPlayMode(mode);
                            if (mode === 'off' && !hasNextLesson) {
                                setDevHowToAutoPlay({ enabled: false });
                            }
                        }
                    },
                    onClose: handleLessonDone,
                });
                return;
            }

            // Demo board lesson (either standalone or playlist item)
            const lessonId: ActiveDemoLessonId =
                item && item.kind === 'demo_board'
                    ? (item.lessonId as ActiveDemoLessonId)
                    : launch.lessonId;
            const lessonDef = ACTIVE_DEMO_LESSONS[lessonId];
            activeLessonDemoId = lessonId;
            activeLessonKey = `demo_board:${lessonId}`;
            setDemoActive(true, { lessonId, allowBanter: false, allowTts: false });
            setDevCoachLessonActive(activeLessonKey, true);

            const stage = createStage(app, { isolated: true });
            activeStage = stage;
            let coachRefLocal: PixiCoachController | null = null;
            const scene = createLudoScene(app, stage, {
                players: DEMO_PLAYERS,
                active: lessonDef.initialState.active.slice(),
                lang: langNow,
                demoSession: { lessonId },
                onDemoOverlayChange: () => {
                    coachRefLocal?.refreshOverlay?.();
                    if (import.meta.env.DEV && coachRefLocal?.isVisible()) {
                        const curIdx = coachRefLocal.getCurrentStepIndex();
                        const st = lessonDef.steps[curIdx];
                        if (st) {
                            const copy = getDemoLessonStepText(lessonId, st.id, activeLangRef.current || 'en');
                            const targetRect = scene.resolveBoardTargetRect?.(st.targetId) ?? null;
                            const popupOpen = Boolean(st.demoEffect && scene.resolveBoardTargetRect?.('popup_card'));
                            reportQaProbe(
                                lessonId,
                                st.id,
                                curIdx,
                                copy.title,
                                copy.text,
                                Boolean(targetRect),
                                popupOpen,
                                targetRect,
                                Boolean(st.demoEffect),
                            );
                        }
                    }
                },
            });
            activeScene = scene;

            const coachLayer = new Container();
            app.stage.addChild(coachLayer);
            if (titleLayer && !titleLayer.destroyed) {
                app.stage.addChild(titleLayer);
            }
            activeCoachLayer = coachLayer;
            const coach = createPixiCoach(app, coachLayer);
            activeCoach = coach;
            coachRefLocal = coach;

            const coachLesson: PixiCoachLesson = {
                id: lessonDef.id,
                totalSteps: lessonDef.steps.length,
                getStep(idx, l) {
                    const spec = lessonDef.steps[Math.max(0, Math.min(lessonDef.steps.length - 1, idx))];
                    const copy = getDemoLessonStepText(lessonDef.id, spec.id, l);
                    return {
                        id: spec.id,
                        targetId: spec.targetId,
                        title: copy.title,
                        text: copy.text,
                    };
                },
                prepareStep(idx, _step, _l, onReady, opts) {
                    scene.applyDemoStep?.(idx, { instant: Boolean(opts?.preserveScroll) }, onReady);
                },
                settleStepAction() {
                    scene.settleDemoStepAction?.();
                },
                startStepAction(idx, _step, _l, onActionDone) {
                    if (scene.startDemoStepAction) {
                        scene.startDemoStepAction(idx, onActionDone);
                    } else {
                        onActionDone();
                    }
                },
                resolveTargetRect(step) {
                    return scene.resolveBoardTargetRect?.(step.targetId) ?? null;
                },
                resolveAvoidRects(step) {
                    const spec = lessonDef.steps.find((s) => s.id === step.id);
                    return scene.resolveDemoAvoidRects?.(step.targetId, spec?.avoidIds) ?? [];
                },
                resolveHardAvoidRects(step) {
                    const spec = lessonDef.steps.find((s) => s.id === step.id);
                    return scene.resolveDemoHardAvoidRects?.(step.targetId, spec?.avoidIds) ?? [];
                },
                isBoardRotating() {
                    return Boolean(scene.isDemoBoardRotating?.());
                },
            };

            const endStepResolved = bounds
                ? bounds.endStep
                : typeof launch.endStep === 'number'
                ? launch.endStep
                : launch.devKind && import.meta.env.DEV
                ? (getDevDemoLessonEndStep() ?? undefined)
                : undefined;

            coach.show({
                lesson: coachLesson,
                lang: langNow,
                startStep,
                endStep: endStepResolved,
                autoPlay,
                speed: activeSpeed,
                allowBackAtFirst: hasPrevLesson,
                onPrevLesson: hasPrevLesson ? handlePrevLesson : undefined,
                skipLabelOverride: skipLabel,
                stepBadgePrefix: badgePrefix,
                onReady: () => {
                    if (!readySignaled && import.meta.env.DEV) {
                        readySignaled = true;
                        if (launch.devKind) {
                            setDevLessonReady(launch.devKind);
                        }
                        finishDevWatchdog('popup_open');
                    }
                    if (import.meta.env.DEV) {
                        const curIdx = coach.getCurrentStepIndex();
                        const st = lessonDef.steps[curIdx];
                        if (st) {
                            const copy = getDemoLessonStepText(lessonDef.id, st.id, activeLangRef.current || 'en');
                            const targetRect = scene.resolveBoardTargetRect?.(st.targetId) ?? null;
                            const popupOpen = Boolean(st.demoEffect && scene.resolveBoardTargetRect?.('popup_card'));
                            reportQaProbe(
                                lessonDef.id,
                                st.id,
                                curIdx,
                                copy.title,
                                copy.text,
                                Boolean(targetRect),
                                popupOpen,
                                targetRect,
                                Boolean(st.demoEffect),
                            );
                        }
                    }
                },
                onStepChange: (stepIdx) => {
                    if (import.meta.env.DEV) {
                        setDevDemoLessonStep(stepIdx);
                    }
                },
                onStepReady: (stepIdx, stepObj) => {
                    if (!import.meta.env.DEV || cancelled || activeCoach !== coach || !coach.isVisible()) return;
                    const spec = lessonDef.steps[stepIdx];
                    if (!spec) return;
                    const targetRect = scene.resolveBoardTargetRect?.(spec.targetId) ?? null;
                    const popupOpen = Boolean(spec.demoEffect && scene.resolveBoardTargetRect?.('popup_card'));
                    reportQaProbe(
                        lessonDef.id,
                        stepObj.id,
                        stepIdx,
                        stepObj.title,
                        stepObj.text,
                        Boolean(targetRect),
                        popupOpen,
                        targetRect,
                        Boolean(spec.demoEffect),
                    );
                },
                onAutoPlayChange: (mode) => {
                    if (cancelled) return;
                    if (mode === 'off' && (hasNextLesson || inTitleTransition)) {
                        return;
                    }
                    activeAutoPlay = mode === 'playing';
                    if (import.meta.env.DEV) {
                        setDevHowToAutoPlayMode(mode);
                        if (mode === 'off' && !hasNextLesson) {
                            setDevHowToAutoPlay({ enabled: false });
                        }
                    }
                },
                onComplete: handleLessonDone,
                onSkip: handleLessonSkip,
                onExit: exitAll,
            });
        };

        applyLangFnRef.current = (nextLang: string) => {
            activeLangRef.current = nextLang || 'en';
            if (inTitleTransition) {
                drawTitleCard(activeItemIdx);
                return;
            }
            if (activeScene?.setDemoLang) activeScene.setDemoLang(activeLangRef.current);
            if (activeCoach?.isVisible()) activeCoach.setLang(activeLangRef.current);
            if (activeTour?.isVisible()) activeTour.setLang(activeLangRef.current);
        };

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

            titleLayer = new Container();
            titleLayer.visible = false;
            titleLayer.eventMode = 'passive';
            app.stage.addChild(titleLayer);

            recSurface = bindDevRecordingSurface(app, host, {
                onLayoutChanged: () => {
                    if (inTitleTransition) drawTitleCard(activeItemIdx);
                    activeCoach?.resize();
                    activeTour?.resize();
                },
            });

            const initAp = import.meta.env.DEV
                ? getDevHowToAutoPlay()
                : { enabled: true, speed: 'normal' as const, runId: 0 };
            activeSpeed = initAp.speed;

            if (isPlaylist && playlistRange) {
                const startBounds = getPlaylistItemStepBounds(playlistRange.startItemIndex, playlistRange);
                const initAuto = typeof launch.autoPlay === 'boolean' ? launch.autoPlay : true;
                showPlaylistItem(playlistRange.startItemIndex, startBounds.startStep, initAuto, false);
            } else {
                const lessonDef = ACTIVE_DEMO_LESSONS[launch.lessonId];
                const startStep =
                    typeof launch.startStep === 'number'
                        ? launch.startStep
                        : launch.devKind && import.meta.env.DEV
                        ? getDevDemoLessonStep()
                        : 0;
                const autoPlay =
                    typeof launch.autoPlay === 'boolean'
                        ? launch.autoPlay
                        : launch.devKind && import.meta.env.DEV
                        ? initAp.enabled
                        : lessonDef.autoPlayDefault;
                activeAutoPlay = autoPlay;
                mountItem(0, startStep, autoPlay);
            }

            if (import.meta.env.DEV) {
                let lastRunId = initAp.runId;
                unsubDevAutoPlay = subscribeDevHowToAutoPlay(() => {
                    if (cancelled) return;
                    const nextAp = getDevHowToAutoPlay();
                    activeSpeed = nextAp.speed;
                    const ctrl = activeCoach?.isVisible() ? activeCoach : activeTour?.isVisible() ? activeTour : null;
                    if (!ctrl) return;
                    ctrl.setAutoPlaySpeed(nextAp.speed);
                    if (nextAp.runId !== lastRunId) {
                        lastRunId = nextAp.runId;
                        ctrl.setAutoPlay(nextAp.enabled, nextAp.speed);
                    } else if (!nextAp.enabled && ctrl.getAutoPlayMode() !== 'off') {
                        ctrl.setAutoPlay(false);
                    }
                });
                unsubDevAutoPlayResume = subscribeDevHowToAutoPlayResume(() => {
                    if (cancelled) return;
                    if (activeCoach?.isVisible()) activeCoach.resumeAutoPlay();
                    else if (activeTour?.isVisible()) activeTour.resumeAutoPlay();
                });
                unsubDevStep = subscribeDevDemoLessonStep(() => {
                    if (cancelled) return;
                    const nextStep = getDevDemoLessonStep();
                    if (activeCoach?.isVisible() && activeCoach.getCurrentStepIndex() !== nextStep) {
                        activeCoach.goToStep(nextStep, { manual: false });
                    } else if (activeTour?.isVisible() && activeTour.getCurrentStepIndex() !== nextStep) {
                        activeTour.goToStep(nextStep, { manual: false });
                    }
                });
            }

            let fontsReadyCancelled = false;
            const handleResize = () => {
                if (cancelled || !host || !app?.renderer) return;
                runWithDevUiScaleFallback(
                    'DemoLessonHost.handleResize',
                    () => {
                        if (getDevRecordingMode().active) {
                            recSurface?.syncLayout();
                            return;
                        }
                        const r = host.getBoundingClientRect();
                        if (r.width > 0 && r.height > 0) {
                            const rw = Math.round(r.width);
                            const rh = Math.round(r.height);
                            if (app!.screen.width !== rw || app!.screen.height !== rh) {
                                app!.renderer.resize(rw, rh);
                            }
                            if (inTitleTransition) drawTitleCard(activeItemIdx);
                            activeCoach?.resize();
                            activeTour?.resize();
                        }
                    },
                    {
                        stepId: activeLessonDemoId || launch.lessonId,
                        language: activeLangRef.current,
                    },
                );
            };

            handleResize();
            const raf1 = window.requestAnimationFrame(handleResize);
            const t1 = window.setTimeout(handleResize, 60);
            try {
                void document.fonts?.ready?.then(() => {
                    if (!cancelled && !fontsReadyCancelled) handleResize();
                });
            } catch {}

            if (typeof ResizeObserver !== 'undefined') {
                ro = new ResizeObserver(handleResize);
                ro.observe(host);
            }
            window.addEventListener('resize', handleResize);
            cleanupWinResize = () => {
                fontsReadyCancelled = true;
                window.cancelAnimationFrame(raf1);
                window.clearTimeout(t1);
                window.removeEventListener('resize', handleResize);
            };
        })();

        return () => {
            cancelled = true;
            applyLangFnRef.current = null;
            unsubDevAutoPlay();
            unsubDevAutoPlayResume();
            unsubDevStep();
            clearTitleCard();
            destroyCurrentLesson();
            if (titleLayer && !titleLayer.destroyed) {
                safeDestroyPixiChild(titleLayer, { children: true });
            }
            titleLayer = null;
            try { recSurface?.destroy(); } catch {}
            try { ro?.disconnect(); } catch {}
            cleanupWinResize?.();
            try { app?.stop(); } catch {}
            try { app?.destroy({ removeView: true, releaseGlobalResources: false }, { children: false }); } catch {}
            setDemoAudioFlags({ allowBanter: false, allowTts: false });
            setDemoActive(false);
        };
    }, [launch]);

    useEffect(() => {
        const applyLang = () => {
            const nextLang = getDemoPreviewLang() || store.get().settings.lang || 'en';
            activeLangRef.current = nextLang;
            applyLangFnRef.current?.(nextLang);
        };
        applyLang();
        return subscribeDemoMode(applyLang);
    }, [storeLang]);

    return (
        <div
            className="fixed inset-0 z-[75] bg-[#02070A]"
            style={{ touchAction: 'none', overscrollBehavior: 'none' }}
        >
            <div
                ref={hostRef}
                className="w-full h-full"
                style={{ touchAction: 'none', overscrollBehavior: 'none' }}
            />
        </div>
    );
}
