// Orchestrates the interactive Pixi Settings Tour by pairing createPixiSettingsPopup(sampleMode: true)
// with createPixiCoach() over all 108 entries of SETTINGS_REGISTRY in exact registry order.

import { Container, type Application } from 'pixi.js';
import { tr } from '../i18n';
import { markDevLessonUserExitOrSkip, setDevCoachLessonActive } from './bus';
import { runWithDevUiScaleFallback } from './devDiagnostics';
import { safeDestroyPixiChild } from './pixiApp';
import {
    createPixiCoach,
    type CoachCardLayoutMetrics,
    type PixiCoachController,
    type PixiCoachLesson,
    type PixiCoachStep,
} from './pixiCoach';
import type { PixiInfoAutoPlayMode, PixiInfoModalController, PixiInfoModalShowConfig } from './pixiInfoModals';
import type { PixiAutoPlaySpeed } from './pixiPopup';
import {
    createPixiSettingsPopup,
    type PixiSettingsModalController,
} from './pixiSettingsModal';
import { SETTINGS_REGISTRY } from './settingsRegistry';
import { getSettingsTourText } from './settingsTourText';

export interface PixiSettingsTourShowConfig extends PixiInfoModalShowConfig {
    startStep?: number;
    endStep?: number;
    allowBackAtFirst?: boolean;
    onPrevLesson?: () => void;
    skipLabelOverride?: string;
    stepBadgePrefix?: string;
    onSkip?: () => void;
    onReady?: () => void;
    onStepChange?: (stepIndex: number, step: PixiCoachStep) => void;
    onStepReady?: (stepIndex: number, step: PixiCoachStep) => void;
}

export interface PixiSettingsTourController extends PixiInfoModalController {
    show(config: PixiSettingsTourShowConfig): void;
    goToStep(stepIndex: number, opts?: { manual?: boolean }): void;
    getCurrentStepIndex(): number;
    getCurrentStep(): PixiCoachStep | null;
    getHighlightedTargetRect(): { x: number; y: number; width: number; height: number } | null;
    getSpotlightRect(): { x: number; y: number; width: number; height: number } | null;
    getCaptionCardMetrics(): CoachCardLayoutMetrics | null;
    getTargetBounds(targetId: string): { x: number; y: number; width: number; height: number } | null;
    isSettingsVisible(): boolean;
    getScreenSize(): { width: number; height: number };
    getScrollY(): number;
    getTotalSteps(): number;
}

export function buildSettingsTourSteps(lang: string): PixiCoachStep[] {
    return SETTINGS_REGISTRY.map((entry) => {
        const text = getSettingsTourText(entry.id, lang);
        return {
            id: entry.id,
            targetId: entry.id,
            scrollToItem: entry.id,
            title: text.title,
            text: text.text,
        };
    });
}

export function buildSettingsTourLesson(settingsPopup: PixiSettingsModalController): PixiCoachLesson {
    return {
        id: 'settings_tour',
        totalSteps: SETTINGS_REGISTRY.length,
        getStep(index: number, lang: string): PixiCoachStep {
            const safeIdx = Math.max(0, Math.min(SETTINGS_REGISTRY.length - 1, Math.round(index)));
            const entry = SETTINGS_REGISTRY[safeIdx];
            const copy = getSettingsTourText(entry.id, lang);
            return {
                id: entry.id,
                targetId: entry.id,
                scrollToItem: entry.id,
                title: copy.title,
                text: copy.text,
            };
        },
        prepareStep(
            _index: number,
            step: PixiCoachStep,
            lang: string,
            onReady: () => void,
            opts?: { preserveScroll?: boolean },
        ) {
            const needMicDenied = step.targetId === 'setting.micNewTab';
            const needSampleSong = step.targetId === 'setting.music.removeFile';
            const needClearConfirm =
                step.targetId === 'setting.clearKeepAi' ||
                step.targetId === 'setting.clearDeleteAll' ||
                step.targetId === 'setting.clearCancel';

            settingsPopup.setSampleConditionalState({
                micDenied: needMicDenied,
                songName: needSampleSong ? tr(lang, 'settingsMusicSampleFile') : null,
                clearPromptOpen: needClearConfirm,
                tokenCategoryTab: 'all',
            });

            if (opts?.preserveScroll) {
                onReady();
                return;
            }
            settingsPopup.scrollToControlById(step.targetId, 280, onReady);
        },
        resolveTargetRect(step: PixiCoachStep) {
            return settingsPopup.getControlBounds(step.targetId);
        },
        resolveAvoidRects(step: PixiCoachStep) {
            return settingsPopup.getSiblingControlBounds(step.targetId);
        },
    };
}

export function createPixiSettingsTourPopup(
    app: Application,
    parentLayer: Container,
): PixiSettingsTourController {
    const rootContainer = new Container();
    rootContainer.visible = false;
    rootContainer.eventMode = 'passive';
    parentLayer.addChild(rootContainer);

    const settingsLayer = new Container();
    settingsLayer.eventMode = 'passive';
    const coachLayer = new Container();
    coachLayer.eventMode = 'passive';
    rootContainer.addChild(settingsLayer, coachLayer);

    const settingsPopup: PixiSettingsModalController = createPixiSettingsPopup(app, settingsLayer);
    const coach: PixiCoachController = createPixiCoach(app, coachLayer);
    const lesson = buildSettingsTourLesson(settingsPopup);

    let currentConfig: PixiSettingsTourShowConfig | null = null;
    let destroyed = false;
    let initializingShow = false;
    const tourLessonKey = `settings_tour_${Math.random().toString(36).slice(2)}`;

    const closeTour = () => {
        if (destroyed) return;
        const cb = currentConfig?.onClose;
        hide();
        cb?.();
    };

    const closeTourFromUserExit = () => {
        markDevLessonUserExitOrSkip();
        closeTour();
    };

    const hide = () => {
        coach.hide();
        settingsPopup.hide();
        setDevCoachLessonActive(tourLessonKey, false);
        rootContainer.visible = false;
        currentConfig = null;
    };

    return {
        container: rootContainer,
        show(config: PixiSettingsTourShowConfig) {
            if (destroyed) return;
            initializingShow = true;
            try {
                currentConfig = { ...config };
                rootContainer.visible = true;
                setDevCoachLessonActive(tourLessonKey, true);
                const lang = config.lang || 'en';
                const autoPlay = config.autoPlay ?? true;
                const speed: PixiAutoPlaySpeed = config.autoPlaySpeed || 'normal';

                // Strictly open Settings in sampleMode so real settings, gems, ads, and storage never change.
                runWithDevUiScaleFallback(
                    'pixiSettingsTour.show',
                    () => {
                        settingsPopup.show({
                            lang,
                            sampleMode: true,
                            autoPlay: false,
                            expandedLandscape: true,
                            onClose: closeTourFromUserExit,
                        });

                        coach.show({
                            lesson,
                            lang,
                            startStep: config.startStep ?? 0,
                            endStep: config.endStep,
                            autoPlay,
                            speed,
                            allowBackAtFirst: config.allowBackAtFirst,
                            onPrevLesson: config.onPrevLesson,
                            skipLabelOverride: config.skipLabelOverride,
                            stepBadgePrefix: config.stepBadgePrefix,
                            onReady: config.onReady,
                            onStepChange: (idx, step) => currentConfig?.onStepChange?.(idx, step),
                            onStepReady: (idx, step) => currentConfig?.onStepReady?.(idx, step),
                            onAutoPlayChange: (mode: PixiInfoAutoPlayMode) => currentConfig?.onAutoPlayChange?.(mode),
                            onComplete: closeTour,
                            onSkip: config.onSkip ?? closeTourFromUserExit,
                            onExit: closeTourFromUserExit,
                        });
                    },
                    { stepId: 'settings_tour.show', language: lang },
                );
            } finally {
                initializingShow = false;
            }
        },
        hide,
        resize() {
            if (destroyed || initializingShow || !rootContainer.visible) return;
            runWithDevUiScaleFallback(
                'pixiSettingsTour.resize',
                () => {
                    settingsPopup.resize();
                    coach.resize();
                },
                { language: currentConfig?.lang },
            );
        },
        setLang(nextLang: string) {
            if (destroyed || !rootContainer.visible || !currentConfig) return;
            currentConfig.lang = nextLang;
            runWithDevUiScaleFallback(
                'pixiSettingsTour.setLang',
                () => {
                    settingsPopup.setLang(nextLang);
                    coach.setLang(nextLang);
                },
                { language: nextLang },
            );
        },
        goToStep(stepIndex: number, opts?: { manual?: boolean }) {
            if (destroyed || !rootContainer.visible) return;
            coach.goToStep(stepIndex, opts);
        },
        getCurrentStepIndex() {
            return coach.getCurrentStepIndex();
        },
        getCurrentStep() {
            return coach.getCurrentStep();
        },
        getHighlightedTargetRect() {
            return coach.getHighlightedTargetRect();
        },
        getSpotlightRect() {
            return coach.getSpotlightRect();
        },
        getCaptionCardMetrics() {
            return coach.getCaptionCardMetrics();
        },
        getTargetBounds(targetId: string) {
            return settingsPopup.getControlBounds(targetId);
        },
        isSettingsVisible() {
            return settingsPopup.isVisible();
        },
        getScreenSize() {
            return {
                width: Math.max(1, Math.round(app.screen?.width || 0)),
                height: Math.max(1, Math.round(app.screen?.height || 0)),
            };
        },
        getScrollY() {
            return settingsPopup.getScrollY();
        },
        getTotalSteps() {
            return SETTINGS_REGISTRY.length;
        },
        setAutoPlay(enabled: boolean, speed?: PixiAutoPlaySpeed) {
            if (destroyed || !rootContainer.visible) return;
            coach.setAutoPlay(enabled, speed);
        },
        setAutoPlaySpeed(speed: PixiAutoPlaySpeed) {
            if (destroyed) return;
            coach.setAutoPlaySpeed(speed);
        },
        resumeAutoPlay() {
            if (destroyed || !rootContainer.visible) return;
            coach.resumeAutoPlay();
        },
        getAutoPlayMode() {
            return coach.getAutoPlayMode();
        },
        isVisible() {
            return rootContainer.visible && coach.isVisible();
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            setDevCoachLessonActive(tourLessonKey, false);
            coach.destroy();
            settingsPopup.destroy();
            currentConfig = null;
            safeDestroyPixiChild(rootContainer, { children: true });
        },
    };
}
