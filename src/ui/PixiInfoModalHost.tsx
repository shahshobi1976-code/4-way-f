import { useEffect, useRef } from 'react';
import { Container, type Application } from 'pixi.js';
import { store, useStore } from '../state/store';
import { bindDevRecordingSurface, createPixiApp } from '../game/pixiApp';
import {
    createPixiDailyMissionsPopup,
    createPixiMatchHistoryPopup,
    createPixiPrivacySafetyPopup,
    type PixiInfoModalController,
} from '../game/pixiInfoModals';
import { createPixiMusicPopup, createPixiSettingsPopup } from '../game/pixiSettingsModal';
import {
    createPixiSettingsTourPopup,
    type PixiSettingsTourController,
} from '../game/pixiSettingsTour';
import { doesSpotlightMatchTarget } from '../game/pixiCoach';
import { formatDevUiScaleReadout } from '../game/devUiScale';
import {
    getDevEffectiveUiScale,
    getDevHowToAutoPlay,
    getDevRecordingMode,
    getDevSettingsTourEndStep,
    getDevSettingsTourStep,
    getDevUiScaleSetting,
    recordDevLessonQaProbe,
    setDevHowToAutoPlay,
    setDevHowToAutoPlayMode,
    setDevLessonReady,
    setDevSettingsTourStep,
    subscribeDevHowToAutoPlay,
    subscribeDevHowToAutoPlayResume,
    subscribeDevSettingsTourStep,
} from '../game/bus';
import { finishDevWatchdog, recordDevConsoleError, runWithDevUiScaleFallback } from '../game/devDiagnostics';

export type PixiInfoModalKind = 'history' | 'missions' | 'privacy' | 'settings' | 'music' | 'settings_tour';

/**
 * Pixi canvas host for Match History, Daily Missions & Gem Shop, Privacy Safety,
 * Settings, Settings Tour, and Music Picker when opened outside an active match (or inside Dev Popup Test Menu).
 * During live gameplay, ludoScene hosts the exact same Pixi modal controllers directly.
 */
export function PixiInfoModalHost({
    kind,
    sampleMode = false,
    previewLang,
    zClassName = 'z-50',
    onClose,
}: {
    kind: PixiInfoModalKind;
    sampleMode?: boolean;
    /** Optional dev-only language override (never mutates saved settings/localStorage). */
    previewLang?: string;
    zClassName?: string;
    onClose: () => void;
}) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const storeLang = useStore((s) => s.settings.lang);
    const lang = previewLang || storeLang;
    const langRef = useRef(lang || 'en');
    langRef.current = lang || 'en';
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const ctrlRef = useRef<PixiInfoModalController | null>(null);

    useEffect(() => {
        let cancelled = false;
        let app: Application | null = null;
        let layer: Container | null = null;
        let ctrl: PixiInfoModalController | null = null;
        let ro: ResizeObserver | null = null;
        let cleanupWinResize: (() => void) | null = null;
        let recSurface: { syncLayout: () => void; syncTicker: () => void; destroy: () => void } | null = null;
        let unsubDevAutoPlay = () => {};
        let unsubDevAutoPlayResume = () => {};
        let unsubDevTourStep = () => {};

        void (async () => {
            const host = hostRef.current;
            if (!host) return;
            try {
                app = await createPixiApp(host);
            } catch (err) {
                if (import.meta.env.DEV) {
                    recordDevConsoleError(err);
                    finishDevWatchdog('popup_open');
                }
                return;
            }
            if (cancelled || !app) {
                try {
                    app?.destroy({ removeView: true, releaseGlobalResources: false }, { children: false });
                } catch {}
                return;
            }

            layer = new Container();
            app.stage.addChild(layer);
            const tourCtrl: PixiSettingsTourController | null =
                kind === 'settings_tour' ? createPixiSettingsTourPopup(app, layer) : null;
            ctrl =
                kind === 'history'
                    ? createPixiMatchHistoryPopup(app, layer)
                    : kind === 'missions'
                    ? createPixiDailyMissionsPopup(app, layer)
                    : kind === 'settings'
                    ? createPixiSettingsPopup(app, layer)
                    : kind === 'settings_tour'
                    ? tourCtrl!
                    : kind === 'music'
                    ? createPixiMusicPopup(app, layer)
                    : createPixiPrivacySafetyPopup(app, layer);
            ctrlRef.current = ctrl;

            recSurface = bindDevRecordingSurface(app, host, {
                onLayoutChanged: () => ctrl?.resize(),
            });

            const initAp = import.meta.env.DEV
                ? getDevHowToAutoPlay()
                : { enabled: false, speed: 'normal' as const, runId: 0 };

            if (tourCtrl) {
                tourCtrl.show({
                    lang: langRef.current || 'en',
                    sampleMode: true,
                    startStep: import.meta.env.DEV ? getDevSettingsTourStep() : 0,
                    endStep: import.meta.env.DEV ? (getDevSettingsTourEndStep() ?? undefined) : undefined,
                    autoPlay: !previewLang,
                    autoPlaySpeed: initAp.speed,
                    onReady: () => {
                        if (import.meta.env.DEV) {
                            setDevLessonReady('settings_tour');
                            finishDevWatchdog('popup_open');
                        }
                    },
                    onClose: () => {
                        if (import.meta.env.DEV) {
                            setDevHowToAutoPlay({ enabled: false });
                            setDevLessonReady(null);
                        }
                        onCloseRef.current();
                    },
                    onStepChange: (stepIdx) => {
                        if (import.meta.env.DEV) {
                            setDevSettingsTourStep(stepIdx);
                        }
                    },
                    onStepReady: (stepIdx, stepObj) => {
                        if (!import.meta.env.DEV || cancelled) return;
                        const metrics = tourCtrl.getCaptionCardMetrics();
                        if (!metrics) return;
                        const targetRect = tourCtrl.getTargetBounds(stepObj.targetId);
                        const spotRect = tourCtrl.getSpotlightRect();
                        const screen = tourCtrl.getScreenSize();
                        const sw = Math.max(260, screen.width || 800);
                        const sh = Math.max(240, screen.height || 600);
                        const spotCheck =
                            targetRect && spotRect
                                ? doesSpotlightMatchTarget(spotRect, targetRect, sw, sh, metrics.scale, 2)
                                : { matches: false, maxDeltaPx: Number.POSITIVE_INFINITY };
                        const sizeOk =
                            metrics.buttonHeightPx >= metrics.minButtonHPx &&
                            metrics.bodyFontPx >= metrics.minBodyFontPx;
                        const popupOpen = tourCtrl.isSettingsVisible();
                        const targetFound = Boolean(targetRect);
                        const spotOk = targetRect ? spotCheck.matches : undefined;
                        const effScale = getDevEffectiveUiScale();
                        const uiScaleLabel = effScale.active
                            ? formatDevUiScaleReadout(effScale)
                            : `${getDevUiScaleSetting() === 'auto' ? 'Auto' : getDevUiScaleSetting()} ${metrics.scale.toFixed(2)}x`;
                        const passed = targetFound && popupOpen && sizeOk && spotOk !== false;
                        recordDevLessonQaProbe({
                            lessonId: 'settings_tour',
                            stepId: stepObj.id,
                            stepIndex: stepIdx,
                            captionLength: stepObj.title.length + stepObj.text.length,
                            targetFound,
                            popupOpen,
                            buttonHeightPx: metrics.buttonHeightPx,
                            minButtonHPx: metrics.minButtonHPx,
                            bodyFontPx: metrics.bodyFontPx,
                            minBodyFontPx: metrics.minBodyFontPx,
                            sizeOk,
                            spotlightMatchesTarget: spotOk,
                            spotlightMaxDeltaPx:
                                targetRect && Number.isFinite(spotCheck.maxDeltaPx)
                                    ? spotCheck.maxDeltaPx
                                    : undefined,
                            lang: langRef.current || 'en',
                            viewport: `${sw}x${sh}`,
                            uiScale: uiScaleLabel,
                            expectedPopup: true,
                            status: passed ? 'ok' : 'fail',
                            targetRectPx: targetRect ?? null,
                            spotlightRectPx: spotRect ?? null,
                            updatedAt: Date.now(),
                        });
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
                ctrl.show({
                    lang: langRef.current || 'en',
                    sampleMode,
                    autoPlay: sampleMode ? initAp.enabled : false,
                    autoPlaySpeed: initAp.speed,
                    onClose: () => {
                        if (import.meta.env.DEV) setDevHowToAutoPlay({ enabled: false });
                        onCloseRef.current();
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
                if (import.meta.env.DEV) {
                    finishDevWatchdog('popup_open');
                }
            }

            if (import.meta.env.DEV) {
                let lastRunId = initAp.runId;
                unsubDevAutoPlay = subscribeDevHowToAutoPlay(() => {
                    if (cancelled || !ctrl?.isVisible()) return;
                    const nextAp = getDevHowToAutoPlay();
                    ctrl.setAutoPlaySpeed(nextAp.speed);
                    if (nextAp.runId !== lastRunId) {
                        lastRunId = nextAp.runId;
                        ctrl.setAutoPlay(nextAp.enabled, nextAp.speed);
                    } else if (!nextAp.enabled && ctrl.getAutoPlayMode() !== 'off') {
                        ctrl.setAutoPlay(false);
                    }
                });
                unsubDevAutoPlayResume = subscribeDevHowToAutoPlayResume(() => {
                    if (!cancelled && ctrl?.isVisible()) {
                        ctrl.resumeAutoPlay();
                    }
                });
                if (tourCtrl) {
                    unsubDevTourStep = subscribeDevSettingsTourStep(() => {
                        if (!cancelled && tourCtrl.isVisible()) {
                            const nextStep = getDevSettingsTourStep();
                            if (tourCtrl.getCurrentStepIndex() !== nextStep) {
                                tourCtrl.goToStep(nextStep, { manual: false });
                            }
                        }
                    });
                }
            }

            let fontsReadyCancelled = false;
            const handleResize = (force = false) => {
                if (cancelled || !host || !app?.renderer) return;
                runWithDevUiScaleFallback(
                    'PixiInfoModalHost.handleResize',
                    () => {
                        if (getDevRecordingMode().active) {
                            recSurface?.syncLayout();
                            return;
                        }
                        const r = host.getBoundingClientRect();
                        if (r.width > 0 && r.height > 0) {
                            const rw = Math.round(r.width);
                            const rh = Math.round(r.height);
                            const sizeChanged = app!.screen.width !== rw || app!.screen.height !== rh;
                            if (sizeChanged) {
                                app!.renderer.resize(rw, rh);
                            }
                            if (sizeChanged || force) {
                                ctrl?.resize();
                            }
                        }
                    },
                    { stepId: kind, language: store.get().settings.lang || 'en' },
                );
            };

            const onWindowResize = () => handleResize(false);
            handleResize(false);
            const raf1 = window.requestAnimationFrame(() => handleResize(false));
            const t1 = window.setTimeout(() => handleResize(false), 60);
            try {
                void document.fonts?.ready?.then(() => {
                    if (!cancelled && !fontsReadyCancelled) handleResize(true);
                });
            } catch {}

            if (typeof ResizeObserver !== 'undefined') {
                ro = new ResizeObserver(() => handleResize(false));
                ro.observe(host);
            }
            window.addEventListener('resize', onWindowResize);
            cleanupWinResize = () => {
                fontsReadyCancelled = true;
                window.cancelAnimationFrame(raf1);
                window.clearTimeout(t1);
                window.removeEventListener('resize', onWindowResize);
            };
        })();

        return () => {
            cancelled = true;
            ctrlRef.current = null;
            unsubDevAutoPlay();
            unsubDevAutoPlayResume();
            unsubDevTourStep();
            try { recSurface?.destroy(); } catch {}
            try {
                ro?.disconnect();
            } catch {}
            cleanupWinResize?.();
            try {
                app?.stop();
            } catch {}
            try {
                ctrl?.destroy();
            } catch {}
            try {
                layer?.destroy({ children: true });
            } catch {}
            try {
                app?.destroy({ removeView: true, releaseGlobalResources: false }, { children: false });
            } catch {}
        };
    }, [kind, sampleMode]);

    useEffect(() => {
        ctrlRef.current?.setLang(lang || 'en');
    }, [lang]);

    return (
        <div
            className={`fixed inset-0 ${zClassName} bg-[#02070A]/85`}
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
