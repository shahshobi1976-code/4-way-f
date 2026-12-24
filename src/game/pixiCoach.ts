// Reusable Pixi Coach Engine drawn 100% on the Pixi canvas (spotlight cutout, pulsing ring,
// smooth gliding hand/arrow pointer, non-overlapping adaptive caption card, RTL & portrait/landscape,
// large touch buttons, auto-play timer with manual-pause/Resume, and live language rebuild).

import {
    Container,
    Graphics,
    Rectangle,
    type Application,
    type FederatedPointerEvent,
} from 'pixi.js';
import { isRtlLang, tr } from '../i18n';
import {
    getDevRecordingMode,
    getDevUiScaleSetting,
    isDevAutoPlayHeld,
    markDevLessonUserExitOrSkip,
    setDevCoachLessonActive,
    setDevEffectiveUiScale,
    subscribeDevAutoPlayHold,
} from './bus';
import {
    beginDevWatchdog,
    finishDevWatchdog,
    runWithDevUiScaleFallback,
} from './devDiagnostics';
import { computeTargetUiScale, resolvePixiCanvasResolution } from './devUiScale';
import {
    computeCoachAutoPlayDurationMs,
    getCoachVoiceSetting,
    pauseCoachAudio,
    playCoachUnitAudio,
    resumeCoachAudio,
    stopCoachAudio,
    subscribeCoachVoiceSetting,
} from './coachVoice';
import { safeDestroyPixiChild, scheduleSafePixiRender } from './pixiApp';
import { tagControlId } from './pixiFormControls';
import {
    PIXI_AUTO_SPEED_FACTOR,
    POPUP_FONT_FAMILY,
    computeAutoPlayReadMs,
    createPopupText,
    formatBidiText,
    type PixiAutoPlaySpeed,
} from './pixiPopup';
import type { PixiInfoAutoPlayMode } from './pixiInfoModals';

/** Single constant controlling backdrop dim strength around the spotlight cutout so Settings text remains clear. */
export const COACH_SPOTLIGHT_DIM_ALPHA = 0.28;

export interface PixiCoachRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface PixiCoachStep {
    id: string;
    targetId: string;
    title: string;
    text: string;
    scrollToItem?: string | number;
    duration?: number;
    voiceDurationMs?: number;
}

export interface PixiCoachLesson {
    id: string;
    totalSteps: number;
    getStep(index: number, lang: string): PixiCoachStep;
    prepareStep?(
        index: number,
        step: PixiCoachStep,
        lang: string,
        onReady: () => void,
        opts?: { preserveScroll?: boolean },
    ): void;
    settleStepAction?(): void;
    startStepAction?(
        index: number,
        step: PixiCoachStep,
        lang: string,
        onActionDone: () => void,
    ): void;
    resolveTargetRect(step: PixiCoachStep): PixiCoachRect | null;
    resolveAvoidRects?(step: PixiCoachStep): PixiCoachRect[];
    resolveHardAvoidRects?(step: PixiCoachStep): PixiCoachRect[];
    isBoardRotating?(): boolean;
}

function isBoardSpaceTarget(targetId: string): boolean {
    return (
        targetId === 'center_home' ||
        targetId.startsWith('board_global_') ||
        targetId.startsWith('board_seat_') ||
        targetId.startsWith('home_col_') ||
        targetId.startsWith('base_spot_') ||
        targetId.startsWith('token_') ||
        targetId.startsWith('plate_')
    );
}

export interface CoachCardLayoutMetrics {
    cardRect: PixiCoachRect;
    buttonHeightPx: number;
    bodyFontPx: number;
    titleFontPx: number;
    minButtonHPx: number;
    minBodyFontPx: number;
    minTitleFontPx: number;
    targetOverlap: number;
    hardAvoidOverlap: number;
    side: CoachSide;
    scale: number;
}

export interface PixiCoachShowConfig {
    lesson: PixiCoachLesson;
    lang: string;
    startStep?: number;
    /** Optional 0-based inclusive last step index (used for chunked lessons). */
    endStep?: number;
    autoPlay?: boolean;
    speed?: PixiAutoPlaySpeed;
    /** Optional playlist hooks (used only by Play All; undefined everywhere else). */
    allowBackAtFirst?: boolean;
    onPrevLesson?: () => void;
    skipLabelOverride?: string;
    stepBadgePrefix?: string;
    onReady?: () => void;
    onStepChange?: (stepIndex: number, step: PixiCoachStep) => void;
    onStepReady?: (stepIndex: number, step: PixiCoachStep) => void;
    onAutoPlayChange?: (mode: PixiInfoAutoPlayMode) => void;
    onComplete?: () => void;
    onSkip?: () => void;
    onExit?: () => void;
}

export interface PixiCoachController {
    readonly container: Container;
    show(config: PixiCoachShowConfig): void;
    hide(): void;
    resize(): void;
    refreshOverlay(): void;
    setLang(nextLang: string): void;
    goToStep(index: number, opts?: { manual?: boolean }): void;
    setAutoPlay(enabled: boolean, speed?: PixiAutoPlaySpeed): void;
    setAutoPlaySpeed(speed: PixiAutoPlaySpeed): void;
    resumeAutoPlay(): void;
    getAutoPlayMode(): PixiInfoAutoPlayMode;
    getCurrentStepIndex(): number;
    getCurrentStep(): PixiCoachStep | null;
    getHighlightedTargetRect(): PixiCoachRect | null;
    getSpotlightRect(): PixiCoachRect | null;
    getCaptionCardMetrics(): CoachCardLayoutMetrics | null;
    isVisible(): boolean;
    destroy(): void;
}

/**
 * Computes the exact symmetric spotlight cutout & ring rect framing `rect`
 * inside viewport (sw x sh), strictly containing the full target width and height.
 */
export function computeCoachSpotlightRect(
    rect: PixiCoachRect,
    sw: number,
    sh: number,
    uiScale = 1,
): { x: number; y: number; width: number; height: number; pad: number } {
    const spotScale = Math.max(1, uiScale);
    const pad = Math.round(6 * spotScale);
    const hx = Math.max(0, Math.floor(rect.x - pad));
    const hy = Math.max(0, Math.floor(rect.y - pad));
    const right = Math.min(sw, Math.ceil(rect.x + rect.width + pad));
    const bottom = Math.min(sh, Math.ceil(rect.y + rect.height + pad));
    return {
        x: hx,
        y: hy,
        width: Math.max(0, right - hx),
        height: Math.max(0, bottom - hy),
        pad,
    };
}

/**
 * Compares the Coach's actually drawn spotlight rectangle against the expected
 * spotlight frame wrapping `targetRect` (e.g. a Pixi object's live getBounds()).
 */
export function doesSpotlightMatchTarget(
    spotlightRect: PixiCoachRect | null,
    targetRect: PixiCoachRect | null,
    sw: number,
    sh: number,
    uiScale = 1,
    tolerancePx = 2,
): { matches: boolean; maxDeltaPx: number } {
    if (!spotlightRect || !targetRect) {
        return { matches: false, maxDeltaPx: Number.POSITIVE_INFINITY };
    }
    const expected = computeCoachSpotlightRect(targetRect, sw, sh, uiScale);
    const dx = Math.abs(spotlightRect.x - expected.x);
    const dy = Math.abs(spotlightRect.y - expected.y);
    const dw = Math.abs(spotlightRect.width - expected.width);
    const dh = Math.abs(spotlightRect.height - expected.height);
    const maxDeltaPx = Math.max(dx, dy, dw, dh);
    return {
        matches: Number.isFinite(maxDeltaPx) && maxDeltaPx <= tolerancePx,
        maxDeltaPx,
    };
}

export function computeCoachStepWaitMs(
    step: Pick<PixiCoachStep, 'text' | 'duration' | 'voiceDurationMs'>,
    speed: PixiAutoPlaySpeed = 'normal',
    activeAudioDurationMs?: number | null,
): number {
    const factor = PIXI_AUTO_SPEED_FACTOR[speed] || 1;
    let textBasedMs: number;
    if (typeof step.duration === 'number' && step.duration > 0) {
        textBasedMs = Math.max(900, Math.round(step.duration / factor));
    } else {
        const readMs = computeAutoPlayReadMs(step.text.length, speed, step.voiceDurationMs);
        const tailPauseMs = Math.round(1500 / factor);
        textBasedMs = readMs + tailPauseMs;
    }
    return computeCoachAutoPlayDurationMs(textBasedMs, activeAudioDurationMs);
}

function rectsOverlapArea(a: PixiCoachRect, b: PixiCoachRect): number {
    const ox = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
    const oy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
    return ox * oy;
}

function corridorBetween(
    target: PixiCoachRect,
    card: PixiCoachRect,
    side: 'below' | 'above' | 'right' | 'left',
): number {
    if (side === 'below') return card.y - (target.y + target.height);
    if (side === 'above') return target.y - (card.y + card.height);
    if (side === 'right') return card.x - (target.x + target.width);
    return target.x - (card.x + card.width);
}

type CoachSide = 'below' | 'above' | 'right' | 'left';

function sumRectOverlapArea(rect: PixiCoachRect, list: PixiCoachRect[]): number {
    let sum = 0;
    for (const item of list) {
        sum += rectsOverlapArea(rect, item);
    }
    return sum;
}

export function classifyCoachGridContext(
    target: PixiCoachRect,
    avoid: PixiCoachRect[],
): {
    inTwoColumn: boolean;
    outsideSide: 'left' | 'right' | null;
    bothSidesOccupied: boolean;
    leftOccupied: boolean;
    rightOccupied: boolean;
} {
    let leftSameRow = false;
    let rightSameRow = false;
    let leftColNearby = false;
    let rightColNearby = false;

    const maxHorizGap = Math.max(56, target.width * 0.65);
    const minBandY = target.y - target.height * 2.6;
    const maxBandY = target.y + target.height * 3.6;

    for (const r of avoid) {
        if (r.width <= 0 || r.height <= 0) continue;
        const ovY = Math.min(target.y + target.height, r.y + r.height) - Math.max(target.y, r.y);
        const sameRow = ovY > Math.min(target.height, r.height) * 0.3;
        const leftGap = target.x - (r.x + r.width);
        const rightGap = r.x - (target.x + target.width);

        if (sameRow) {
            if (leftGap >= -6 && leftGap <= maxHorizGap) leftSameRow = true;
            if (rightGap >= -6 && rightGap <= maxHorizGap) rightSameRow = true;
        } else if (r.y + r.height >= minBandY && r.y <= maxBandY) {
            if (r.width <= target.width * 1.45 && target.width <= r.width * 1.45) {
                if (leftGap >= -6 && leftGap <= maxHorizGap) leftColNearby = true;
                if (rightGap >= -6 && rightGap <= maxHorizGap) rightColNearby = true;
            }
        }
    }

    const bothSidesOccupied = leftSameRow && rightSameRow;
    let outsideSide: 'left' | 'right' | null = null;
    let inTwoColumn = false;

    if (!bothSidesOccupied) {
        if (rightSameRow && !leftSameRow) {
            inTwoColumn = true;
            outsideSide = 'left';
        } else if (leftSameRow && !rightSameRow) {
            inTwoColumn = true;
            outsideSide = 'right';
        } else if (!leftSameRow && !rightSameRow) {
            if (rightColNearby && !leftColNearby) {
                inTwoColumn = true;
                outsideSide = 'left';
            } else if (leftColNearby && !rightColNearby) {
                inTwoColumn = true;
                outsideSide = 'right';
            }
        }
    }

    return {
        inTwoColumn,
        outsideSide,
        bothSidesOccupied,
        leftOccupied: leftSameRow,
        rightOccupied: rightSameRow,
    };
}

function buildPointerForApproachSide(params: {
    target: PixiCoachRect;
    card: PixiCoachRect;
    approachSide: CoachSide;
    baseScale: number;
    avoid: PixiCoachRect[];
    screenW?: number;
    screenH?: number;
}): { layout: PixiCoachPointerLayout; avoidOverlap: number; cardDist: number } | null {
    const { target, card, approachSide, baseScale, avoid, screenW, screenH } = params;

    // Available space on this side of `target` up to card (if card faces this side) and screen edge / blocking avoid rect
    let maxCorridor = 88 * baseScale;
    const cardFacesThisSide =
        (approachSide === 'below' && card.y >= target.y + target.height) ||
        (approachSide === 'above' && card.y + card.height <= target.y) ||
        (approachSide === 'right' && card.x >= target.x + target.width) ||
        (approachSide === 'left' && card.x + card.width <= target.x);

    if (cardFacesThisSide) {
        maxCorridor = Math.min(maxCorridor, corridorBetween(target, card, approachSide));
    }
    if (typeof screenW === 'number' && Number.isFinite(screenW)) {
        if (approachSide === 'right') maxCorridor = Math.min(maxCorridor, screenW - (target.x + target.width) - 2);
        if (approachSide === 'left') maxCorridor = Math.min(maxCorridor, target.x - 2);
    }
    if (typeof screenH === 'number' && Number.isFinite(screenH)) {
        if (approachSide === 'below') maxCorridor = Math.min(maxCorridor, screenH - (target.y + target.height) - 2);
        if (approachSide === 'above') maxCorridor = Math.min(maxCorridor, target.y - 2);
    }
    if (maxCorridor < 12) return null;

    const minTipMargin = maxCorridor >= 30 ? 4 : 2;
    const minCardMargin = maxCorridor >= 30 ? 4 : maxCorridor >= 20 ? 1 : 0;
    const tipMargin = Math.min(6, Math.max(minTipMargin, Math.floor(maxCorridor * 0.14)));
    const cardMargin = Math.min(5, Math.max(minCardMargin, Math.floor(maxCorridor * 0.1)));
    const usableAxis = Math.max(10, maxCorridor - tipMargin - cardMargin);
    const pointerScale = Math.max(0.28, Math.min(baseScale, usableAxis / 36));
    const bodyLen = 36 * pointerScale;
    if (bodyLen > maxCorridor - tipMargin + 0.5) return null;
    const halfCross = 14 * pointerScale;
    const maxBounce = Math.max(0, Math.min(3.5 * pointerScale, usableAxis - bodyLen - 1));

    const targetCenterX = target.x + target.width / 2;
    const targetCenterY = target.y + target.height / 2;
    const cardCenterX = card.x + card.width / 2;
    const cardCenterY = card.y + card.height / 2;

    const buildAtCross = (crossVal: number): PixiCoachPointerLayout => {
        if (approachSide === 'below') {
            const tipY = target.y + target.height + tipMargin;
            const tailEndY = tipY + bodyLen + maxBounce;
            return {
                visible: true,
                tipX: Math.round(crossVal),
                tipY: Math.round(tipY),
                angleRad: -Math.PI / 2,
                pointerScale,
                maxBounce,
                bbox: {
                    x: Math.round(crossVal - halfCross),
                    y: Math.round(tipY - 2),
                    width: Math.round(halfCross * 2),
                    height: Math.round(tailEndY - tipY + 2),
                },
            };
        }
        if (approachSide === 'above') {
            const tipY = target.y - tipMargin;
            const tailStartY = tipY - bodyLen - maxBounce;
            return {
                visible: true,
                tipX: Math.round(crossVal),
                tipY: Math.round(tipY),
                angleRad: Math.PI / 2,
                pointerScale,
                maxBounce,
                bbox: {
                    x: Math.round(crossVal - halfCross),
                    y: Math.round(tailStartY),
                    width: Math.round(halfCross * 2),
                    height: Math.round(tipY - tailStartY + 2),
                },
            };
        }
        if (approachSide === 'right') {
            const tipX = target.x + target.width + tipMargin;
            const tailEndX = tipX + bodyLen + maxBounce;
            return {
                visible: true,
                tipX: Math.round(tipX),
                tipY: Math.round(crossVal),
                angleRad: Math.PI,
                pointerScale,
                maxBounce,
                bbox: {
                    x: Math.round(tipX - 2),
                    y: Math.round(crossVal - halfCross),
                    width: Math.round(tailEndX - tipX + 2),
                    height: Math.round(halfCross * 2),
                },
            };
        }
        const tipX = target.x - tipMargin;
        const tailStartX = tipX - bodyLen - maxBounce;
        return {
            visible: true,
            tipX: Math.round(tipX),
            tipY: Math.round(crossVal),
            angleRad: 0,
            pointerScale,
            maxBounce,
            bbox: {
                x: Math.round(tailStartX),
                y: Math.round(crossVal - halfCross),
                width: Math.round(tipX - tailStartX + 2),
                height: Math.round(halfCross * 2),
            },
        };
    };

    const isHorizontalEdge = approachSide === 'below' || approachSide === 'above';
    const crossList: number[] = [];
    if (isHorizontalEdge) {
        const edgeLo = target.x + halfCross + 2;
        const edgeHi = target.x + target.width - halfCross - 2;
        const clampedCenter = edgeLo <= edgeHi ? Math.max(edgeLo, Math.min(edgeHi, targetCenterX)) : targetCenterX;
        const clampedCardAligned = edgeLo <= edgeHi ? Math.max(edgeLo, Math.min(edgeHi, cardCenterX)) : targetCenterX;
        crossList.push(clampedCenter, clampedCardAligned);
        if (edgeLo <= edgeHi) {
            for (const frac of [0.15, 0.3, 0.5, 0.7, 0.85]) {
                crossList.push(target.x + target.width * frac);
            }
        }
    } else {
        const edgeLo = target.y + halfCross + 2;
        const edgeHi = target.y + target.height - halfCross - 2;
        const clampedCenter = edgeLo <= edgeHi ? Math.max(edgeLo, Math.min(edgeHi, targetCenterY)) : targetCenterY;
        const clampedCardAligned = edgeLo <= edgeHi ? Math.max(edgeLo, Math.min(edgeHi, cardCenterY)) : targetCenterY;
        crossList.push(clampedCenter, clampedCardAligned);
        if (edgeLo <= edgeHi) {
            for (const frac of [0.25, 0.5, 0.75]) {
                crossList.push(target.y + target.height * frac);
            }
        }
    }

    let best: { layout: PixiCoachPointerLayout; avoidOverlap: number; cardDist: number } | null = null;
    for (const cross of crossList) {
        const layout = buildAtCross(cross);
        if (
            typeof screenW === 'number' &&
            typeof screenH === 'number' &&
            (layout.bbox.x < 0 ||
                layout.bbox.y < 0 ||
                layout.bbox.x + layout.bbox.width > screenW ||
                layout.bbox.y + layout.bbox.height > screenH)
        ) {
            continue;
        }
        if (rectsOverlapArea(layout.bbox, card) > 0) continue;
        if (rectsOverlapArea(layout.bbox, target) > 0) continue;

        const avoidOverlap = sumRectOverlapArea(layout.bbox, avoid);
        const px = layout.bbox.x + layout.bbox.width / 2;
        const py = layout.bbox.y + layout.bbox.height / 2;
        const cardDist = Math.hypot(px - cardCenterX, py - cardCenterY);

        if (
            !best ||
            (avoidOverlap === 0 && best.avoidOverlap > 0) ||
            (avoidOverlap === best.avoidOverlap && cardDist < best.cardDist) ||
            (best.avoidOverlap > 0 && avoidOverlap < best.avoidOverlap)
        ) {
            best = { layout, avoidOverlap, cardDist };
            if (avoidOverlap === 0 && cross === crossList[0]) {
                break;
            }
        }
    }

    return best;
}

/**
 * Pure geometry helper: places caption card (cardW x cardH) inside viewport (screenW x screenH)
 * without covering target rect `target`, preferring placements where the pointer reaches `target`
 * from a completely free side without overlapping sibling controls in `avoidRects`.
 */
export function computeCaptionCardPlacement(params: {
    target: PixiCoachRect;
    cardW: number;
    cardH: number;
    screenW: number;
    screenH: number;
    margin?: number;
    gap?: number;
    rtl?: boolean;
    pointerScale?: number;
    avoidRects?: PixiCoachRect[];
    hardAvoidRects?: PixiCoachRect[];
}): { x: number; y: number; side: CoachSide } {
    const margin = params.margin ?? 10;
    const gap = params.gap ?? 52;
    const sw = Math.max(200, params.screenW);
    const sh = Math.max(200, params.screenH);
    const cw = Math.min(params.cardW, sw - margin * 2);
    const ch = Math.min(params.cardH, sh - margin * 2);
    const t = params.target;
    const avoid = (params.avoidRects || []).filter((r) => r.width > 0 && r.height > 0);
    const hardAvoid = (params.hardAvoidRects || []).filter((r) => r.width > 0 && r.height > 0);
    const allBlockers = hardAvoid.length > 0 ? [...avoid, ...hardAvoid] : avoid;
    const paddedTarget: PixiCoachRect = {
        x: Math.max(0, t.x - gap),
        y: Math.max(0, t.y - gap),
        width: t.width + gap * 2,
        height: t.height + gap * 2,
    };

    const clampX = (rawX: number) => Math.max(margin, Math.min(sw - cw - margin, rawX));
    const clampY = (rawY: number) => Math.max(margin, Math.min(sh - ch - margin, rawY));
    const targetCenterX = t.x + t.width / 2;
    const preferredX = clampX(params.rtl ? targetCenterX - cw * 0.55 : targetCenterX - cw * 0.45);
    const centeredY = clampY(t.y + t.height / 2 - ch / 2);

    const inferSide = (cx: number, cy: number): CoachSide => {
        if (cy + ch <= t.y) return 'above';
        if (cy >= t.y + t.height) return 'below';
        if (cx >= t.x + t.width) return 'right';
        return 'left';
    };

    if (allBlockers.length === 0) {
        const candidates: Array<{ x: number; y: number; side: CoachSide }> = [];
        const belowY = t.y + t.height + gap;
        if (belowY + ch <= sh - margin) candidates.push({ x: preferredX, y: belowY, side: 'below' });
        const aboveY = t.y - gap - ch;
        if (aboveY >= margin) candidates.push({ x: preferredX, y: aboveY, side: 'above' });
        const rightX = t.x + t.width + gap;
        if (rightX + cw <= sw - margin) candidates.push({ x: rightX, y: centeredY, side: 'right' });
        const leftX = t.x - gap - cw;
        if (leftX >= margin) candidates.push({ x: leftX, y: centeredY, side: 'left' });

        for (const c of candidates) {
            if (rectsOverlapArea({ x: c.x, y: c.y, width: cw, height: ch }, paddedTarget) === 0) {
                return c;
            }
        }
        if (candidates.length > 0) return candidates[0];

        const fallbacks: Array<{ x: number; y: number; side: CoachSide }> = [
            { x: preferredX, y: clampY(sh - ch - margin), side: 'below' },
            { x: preferredX, y: clampY(margin), side: 'above' },
            { x: clampX(sw - cw - margin), y: centeredY, side: 'right' },
            { x: clampX(margin), y: centeredY, side: 'left' },
        ];
        fallbacks.sort((a, b) => {
            const oa = rectsOverlapArea({ x: a.x, y: a.y, width: cw, height: ch }, t);
            const ob = rectsOverlapArea({ x: b.x, y: b.y, width: cw, height: ch }, t);
            if ((oa === 0) !== (ob === 0)) return oa === 0 ? -1 : 1;
            if (oa !== ob) return oa - ob;
            const ca = corridorBetween(t, { x: a.x, y: a.y, width: cw, height: ch }, a.side);
            const cb = corridorBetween(t, { x: b.x, y: b.y, width: cw, height: ch }, b.side);
            return cb - ca;
        });
        return fallbacks[0];
    }

    const rawCandidates: Array<{ x: number; y: number; side: CoachSide; order: number }> = [];
    const seen = new Set<string>();
    const pushCand = (x: number, y: number, side?: CoachSide) => {
        const rx = Math.round(clampX(x));
        const ry = Math.round(clampY(y));
        const resolvedSide = side ?? inferSide(rx, ry);
        const key = `${resolvedSide}:${rx}:${ry}`;
        if (seen.has(key)) return;
        seen.add(key);
        rawCandidates.push({ x: rx, y: ry, side: resolvedSide, order: rawCandidates.length });
    };

    const xVariants = params.rtl
        ? [preferredX, margin, sw - cw - margin]
        : [preferredX, sw - cw - margin, margin];
    const yVariants = [centeredY, margin, sh - ch - margin];

    const belowY = t.y + t.height + gap;
    if (belowY + ch <= sh - margin) {
        for (const cx of xVariants) pushCand(cx, belowY, 'below');
    }
    const aboveY = t.y - gap - ch;
    if (aboveY >= margin) {
        for (const cx of xVariants) pushCand(cx, aboveY, 'above');
    }
    const rightX = t.x + t.width + gap;
    if (rightX + cw <= sw - margin) {
        for (const cy of yVariants) pushCand(rightX, cy, 'right');
    }
    const leftX = t.x - gap - cw;
    if (leftX >= margin) {
        for (const cy of yVariants) pushCand(leftX, cy, 'left');
    }

    // Include shifted candidates flush outside every blocker (banners, toasts, HUD pills, popups)
    for (const blk of hardAvoid) {
        for (const cx of xVariants) {
            pushCand(cx, blk.y + blk.height + 8);
            pushCand(cx, blk.y - ch - 8);
        }
        for (const cy of yVariants) {
            pushCand(blk.x + blk.width + 8, cy);
            pushCand(blk.x - cw - 8, cy);
        }
    }

    // Also include clamped edge fallbacks so tight viewports find a non-overlapping spot + free pointer side
    for (const cx of xVariants) {
        pushCand(cx, sh - ch - margin, 'below');
        pushCand(cx, margin, 'above');
    }
    for (const cy of yVariants) {
        pushCand(sw - cw - margin, cy, 'right');
        pushCand(margin, cy, 'left');
    }

    const gridCtx = classifyCoachGridContext(t, avoid);

    const scored = rawCandidates.map((c) => {
        const cardRect: PixiCoachRect = { x: c.x, y: c.y, width: cw, height: ch };
        const targetOverlap = rectsOverlapArea(cardRect, t);
        const cardHardAvoid = sumRectOverlapArea(cardRect, hardAvoid);
        const ptrBaseScale = Math.max(0.8, Math.min(2.8, params.pointerScale ?? 1));
        const outsideAttempt = gridCtx.outsideSide
            ? buildPointerForApproachSide({
                  target: t,
                  card: cardRect,
                  approachSide: gridCtx.outsideSide,
                  baseScale: ptrBaseScale,
                  avoid,
                  screenW: sw,
                  screenH: sh,
              })
            : null;
        const outsideEdgeClean = Boolean(outsideAttempt && outsideAttempt.avoidOverlap === 0);

        const primaryPtr = buildPointerForApproachSide({
            target: t,
            card: cardRect,
            approachSide: c.side,
            baseScale: ptrBaseScale,
            avoid,
            screenW: sw,
            screenH: sh,
        });
        const primaryClean = Boolean(primaryPtr && primaryPtr.avoidOverlap === 0);
        const bestPtr =
            outsideEdgeClean && outsideAttempt
                ? outsideAttempt
                : primaryClean && !gridCtx.bothSidesOccupied
                ? primaryPtr
                : (() => {
                      const vertSides: CoachSide[] = c.side === 'above' ? ['above', 'below'] : ['below', 'above'];
                      const altSides: CoachSide[] = gridCtx.bothSidesOccupied
                          ? vertSides
                          : gridCtx.outsideSide
                          ? [gridCtx.outsideSide, ...vertSides]
                          : params.rtl
                          ? [c.side, 'left', 'right', 'below', 'above']
                          : [c.side, 'right', 'left', 'below', 'above'];
                      let chosen: ReturnType<typeof buildPointerForApproachSide> = null;
                      for (const s of altSides) {
                          const attempt = buildPointerForApproachSide({
                              target: t,
                              card: cardRect,
                              approachSide: s,
                              baseScale: ptrBaseScale,
                              avoid,
                              screenW: sw,
                              screenH: sh,
                          });
                          if (!attempt) continue;
                          if (attempt.avoidOverlap === 0) {
                              if (!chosen || chosen.avoidOverlap > 0 || attempt.cardDist < chosen.cardDist) {
                                  chosen = attempt;
                              }
                          } else if (!chosen || (chosen.avoidOverlap > 0 && attempt.avoidOverlap < chosen.avoidOverlap)) {
                              chosen = attempt;
                          }
                      }
                      return chosen;
                  })();

        const ptrClean = Boolean(bestPtr && bestPtr.avoidOverlap === 0);
        const ptrAvoid = bestPtr ? bestPtr.avoidOverlap : 1e9;
        const ptrDist = bestPtr ? bestPtr.cardDist : 1e9;
        const cardAvoid = sumRectOverlapArea(cardRect, avoid);
        const paddedTargetClear = rectsOverlapArea(cardRect, paddedTarget) === 0;
        const corr = corridorBetween(t, cardRect, c.side);
        return {
            c,
            targetOverlap,
            cardHardAvoid,
            ptrClean,
            outsideEdgeClean,
            primaryClean,
            ptrAvoid,
            ptrDist,
            cardAvoid,
            paddedTargetClear,
            corr,
        };
    });

    scored.sort((a, b) => {
        if ((a.targetOverlap === 0) !== (b.targetOverlap === 0)) return a.targetOverlap === 0 ? -1 : 1;
        if (a.targetOverlap !== b.targetOverlap) return a.targetOverlap - b.targetOverlap;
        if ((a.cardHardAvoid === 0) !== (b.cardHardAvoid === 0)) return a.cardHardAvoid === 0 ? -1 : 1;
        if (a.cardHardAvoid !== b.cardHardAvoid) return a.cardHardAvoid - b.cardHardAvoid;
        if (a.ptrClean !== b.ptrClean) return a.ptrClean ? -1 : 1;
        if (gridCtx.outsideSide && a.outsideEdgeClean !== b.outsideEdgeClean) return a.outsideEdgeClean ? -1 : 1;
        if (!a.ptrClean && a.ptrAvoid !== b.ptrAvoid) return a.ptrAvoid - b.ptrAvoid;
        if (a.paddedTargetClear !== b.paddedTargetClear) return a.paddedTargetClear ? -1 : 1;
        if (a.primaryClean !== b.primaryClean) return a.primaryClean ? -1 : 1;
        if (!a.primaryClean && Math.abs(a.ptrDist - b.ptrDist) > 12) return a.ptrDist - b.ptrDist;
        if (a.cardAvoid !== b.cardAvoid) return a.cardAvoid - b.cardAvoid;
        if (Math.abs(a.corr - b.corr) > 8) return b.corr - a.corr;
        return a.c.order - b.c.order;
    });

    const winner = scored[0]?.c;
    return winner ? { x: winner.x, y: winner.y, side: winner.side } : { x: preferredX, y: clampY(belowY), side: 'below' };
}

export interface PixiCoachPointerLayout {
    visible: boolean;
    tipX: number;
    tipY: number;
    angleRad: number;
    pointerScale: number;
    maxBounce: number;
    bbox: PixiCoachRect;
}

/**
 * Pure geometry helper: positions the animated arrow strictly inside a clear space pointing at
 * `target` without touching `card` (or its buttons) OR any sibling control in `avoidRects`.
 * In two-column lists, prefers the target's free outside edge (left or right), or above/below when both sides are occupied.
 */
export function computeCoachPointerPlacement(params: {
    target: PixiCoachRect;
    card: PixiCoachRect;
    side: CoachSide;
    scale: number;
    avoidRects?: PixiCoachRect[];
    screenW?: number;
    screenH?: number;
    rtl?: boolean;
}): PixiCoachPointerLayout {
    const baseScale = Math.max(0.8, Math.min(2.8, params.scale));
    const { target, card, side } = params;
    const avoid = (params.avoidRects || []).filter((r) => r.width > 0 && r.height > 0);

    if (avoid.length > 0) {
        const gridCtx = classifyCoachGridContext(target, avoid);
        const vert: CoachSide[] = side === 'above' ? ['above', 'below'] : ['below', 'above'];
        let order: CoachSide[] = [];

        if (gridCtx.bothSidesOccupied) {
            // Both horizontal sides are occupied -> point from above or below
            order = [...vert];
        } else if (gridCtx.outsideSide) {
            // Two-column tile -> strictly prefer the free outside edge, then above/below if outside is blocked by card/viewport
            order = [gridCtx.outsideSide, ...vert];
        } else {
            order = [side];
            const horiz: CoachSide[] = params.rtl ? ['left', 'right'] : ['right', 'left'];
            for (const s of [...horiz, ...vert]) {
                if (!order.includes(s)) order.push(s);
            }
        }

        let cleanWinner: { layout: PixiCoachPointerLayout; cardDist: number } | null = null;
        let fallbackLeastOverlap: { layout: PixiCoachPointerLayout; avoidOverlap: number; cardDist: number } | null = null;

        for (const approachSide of order) {
            const candidate = buildPointerForApproachSide({
                target,
                card,
                approachSide,
                baseScale,
                avoid,
                screenW: params.screenW,
                screenH: params.screenH,
            });
            if (!candidate) continue;
            if (candidate.avoidOverlap === 0) {
                if (gridCtx.outsideSide && approachSide === gridCtx.outsideSide) {
                    return candidate.layout;
                }
                if (!gridCtx.outsideSide && approachSide === side) {
                    return candidate.layout;
                }
                if (!cleanWinner || candidate.cardDist < cleanWinner.cardDist) {
                    cleanWinner = { layout: candidate.layout, cardDist: candidate.cardDist };
                }
            } else if (
                !gridCtx.inTwoColumn &&
                !gridCtx.bothSidesOccupied &&
                (!fallbackLeastOverlap ||
                    candidate.avoidOverlap < fallbackLeastOverlap.avoidOverlap ||
                    (candidate.avoidOverlap === fallbackLeastOverlap.avoidOverlap &&
                        candidate.cardDist < fallbackLeastOverlap.cardDist))
            ) {
                fallbackLeastOverlap = candidate;
            }
        }
        if (cleanWinner) return cleanWinner.layout;
        if (fallbackLeastOverlap) return fallbackLeastOverlap.layout;
        if (gridCtx.inTwoColumn || gridCtx.bothSidesOccupied) {
            return {
                visible: false,
                tipX: target.x + target.width / 2,
                tipY: target.y + target.height / 2,
                angleRad: 0,
                pointerScale: baseScale,
                maxBounce: 0,
                bbox: { x: 0, y: 0, width: 0, height: 0 },
            };
        }
    }

    const corridor = corridorBetween(target, card, side);
    if (corridor < 16) {
        return {
            visible: false,
            tipX: target.x + target.width / 2,
            tipY: target.y + target.height / 2,
            angleRad: 0,
            pointerScale: baseScale,
            maxBounce: 0,
            bbox: { x: 0, y: 0, width: 0, height: 0 },
        };
    }

    const tipMargin = Math.min(6, Math.max(2, Math.floor(corridor * 0.14)));
    const cardMargin = Math.min(5, Math.max(2, Math.floor(corridor * 0.1)));
    const usableAxis = Math.max(10, corridor - tipMargin - cardMargin);
    const pointerScale = Math.max(0.42, Math.min(baseScale, usableAxis / 36));
    const bodyLen = 36 * pointerScale;
    const halfCross = 14 * pointerScale;
    const maxBounce = Math.max(0, Math.min(3.5 * pointerScale, usableAxis - bodyLen - 1));

    const targetCenterX = target.x + target.width / 2;
    const targetCenterY = target.y + target.height / 2;
    const cardCenterX = card.x + card.width / 2;
    const cardCenterY = card.y + card.height / 2;

    if (side === 'below') {
        const minCross = Math.max(card.x + halfCross + 4, Math.min(card.x + card.width - halfCross - 4, target.x + 12));
        const maxCross = Math.min(card.x + card.width - halfCross - 4, Math.max(card.x + halfCross + 4, target.x + target.width - 12));
        const crossX =
            minCross <= maxCross
                ? Math.max(minCross, Math.min(maxCross, targetCenterX))
                : Math.max(card.x + halfCross + 2, Math.min(card.x + card.width - halfCross - 2, cardCenterX));
        const tipY = target.y + target.height + tipMargin;
        const tailEndY = tipY + bodyLen + maxBounce;
        return {
            visible: true,
            tipX: Math.round(crossX),
            tipY: Math.round(tipY),
            angleRad: -Math.PI / 2,
            pointerScale,
            maxBounce,
            bbox: {
                x: Math.round(crossX - halfCross),
                y: Math.round(tipY - 2),
                width: Math.round(halfCross * 2),
                height: Math.round(tailEndY - tipY + 2),
            },
        };
    }

    if (side === 'above') {
        const minCross = Math.max(card.x + halfCross + 4, Math.min(card.x + card.width - halfCross - 4, target.x + 12));
        const maxCross = Math.min(card.x + card.width - halfCross - 4, Math.max(card.x + halfCross + 4, target.x + target.width - 12));
        const crossX =
            minCross <= maxCross
                ? Math.max(minCross, Math.min(maxCross, targetCenterX))
                : Math.max(card.x + halfCross + 2, Math.min(card.x + card.width - halfCross - 2, cardCenterX));
        const tipY = target.y - tipMargin;
        const tailStartY = tipY - bodyLen - maxBounce;
        return {
            visible: true,
            tipX: Math.round(crossX),
            tipY: Math.round(tipY),
            angleRad: Math.PI / 2,
            pointerScale,
            maxBounce,
            bbox: {
                x: Math.round(crossX - halfCross),
                y: Math.round(tailStartY),
                width: Math.round(halfCross * 2),
                height: Math.round(tipY - tailStartY + 2),
            },
        };
    }

    if (side === 'right') {
        const minCross = Math.max(card.y + halfCross + 4, Math.min(card.y + card.height - halfCross - 4, target.y + 8));
        const maxCross = Math.min(card.y + card.height - halfCross - 4, Math.max(card.y + halfCross + 4, target.y + target.height - 8));
        const crossY =
            minCross <= maxCross
                ? Math.max(minCross, Math.min(maxCross, targetCenterY))
                : Math.max(card.y + halfCross + 2, Math.min(card.y + card.height - halfCross - 2, cardCenterY));
        const tipX = target.x + target.width + tipMargin;
        const tailEndX = tipX + bodyLen + maxBounce;
        return {
            visible: true,
            tipX: Math.round(tipX),
            tipY: Math.round(crossY),
            angleRad: Math.PI,
            pointerScale,
            maxBounce,
            bbox: {
                x: Math.round(tipX - 2),
                y: Math.round(crossY - halfCross),
                width: Math.round(tailEndX - tipX + 2),
                height: Math.round(halfCross * 2),
            },
        };
    }

    // side === 'left'
    const minCross = Math.max(card.y + halfCross + 4, Math.min(card.y + card.height - halfCross - 4, target.y + 8));
    const maxCross = Math.min(card.y + card.height - halfCross - 4, Math.max(card.y + halfCross + 4, target.y + target.height - 8));
    const crossY =
        minCross <= maxCross
            ? Math.max(minCross, Math.min(maxCross, targetCenterY))
            : Math.max(card.y + halfCross + 2, Math.min(card.y + card.height - halfCross - 2, cardCenterY));
    const tipX = target.x - tipMargin;
    const tailStartX = tipX - bodyLen - maxBounce;
    return {
        visible: true,
        tipX: Math.round(tipX),
        tipY: Math.round(crossY),
        angleRad: 0,
        pointerScale,
        maxBounce,
        bbox: {
            x: Math.round(tailStartX),
            y: Math.round(crossY - halfCross),
            width: Math.round(tipX - tailStartX + 2),
            height: Math.round(halfCross * 2),
        },
    };
}

interface CoachBtnSpec {
    id: string;
    label: string;
    variant: 'primary' | 'secondary' | 'accent' | 'danger' | 'success';
    disabled?: boolean;
    onClick: () => void;
}

export function createPixiCoach(app: Application, parentLayer: Container): PixiCoachController {
    const container = new Container();
    container.visible = false;
    container.eventMode = 'passive';
    parentLayer.addChild(container);

    // 4-rect dimmer backdrop (cutout around spotlight hole — universally safe across WebGL/Canvas/headless)
    const dimmer = new Graphics();
    dimmer.eventMode = 'static';
    dimmer.cursor = 'pointer';

    const spotlightRing = new Graphics();
    spotlightRing.eventMode = 'none';

    const cardContainer = new Container();
    tagControlId(cardContainer, 'coach.card');
    cardContainer.eventMode = 'static';

    const pointerContainer = new Container();
    tagControlId(pointerContainer, 'coach.pointer');
    pointerContainer.eventMode = 'none';

    const pointerGfx = new Graphics();
    pointerContainer.addChild(pointerGfx);

    container.addChild(dimmer, spotlightRing, cardContainer, pointerContainer);

    let currentConfig: PixiCoachShowConfig | null = null;
    let currentLang = 'en';
    let currentIdx = 0;
    let autoPlayMode: PixiInfoAutoPlayMode = 'off';
    let autoPlaySpeed: PixiAutoPlaySpeed = 'normal';
    let timerId: number | null = null;
    let animRafId: number | null = null;
    let destroyed = false;
    let renderToken = 0;
    let pendingReadyCb: (() => void) | null = null;
    let dimmerPointerDown = false;

    // Animated pointer state
    let pointerPos = { x: 0, y: 0 };
    let pointerFrom = { x: 0, y: 0 };
    let pointerTarget = { x: 0, y: 0 };
    let pointerAngle = 0;
    let pointerBounceMax = 3;
    let pointerGlideStartMs = 0;
    let hasInitialPointer = false;
    let activeUiScale = 1;
    let activeTargetRect: PixiCoachRect | null = null;
    let lastDrawnSpotlightRect: PixiCoachRect | null = null;
    let lastCardMetrics: CoachCardLayoutMetrics | null = null;
    let suppressResizeDuringShow = false;
    let settlingForTransition = false;
    let waitingForBoardRotation = false;
    let lastRenderedStepId: string | null = null;
    let activeStepAudioDurationMs: number | null = null;
    let lastAudioStepKey = '';
    let stepActionDone = true;
    let pendingStepActionRunner: (() => void) | null = null;
    const coachLessonKey = `pixi_coach_${Math.random().toString(36).slice(2)}`;

    const clearTimer = () => {
        if (timerId !== null) {
            window.clearTimeout(timerId);
            timerId = null;
        }
    };

    const stopAnimLoop = () => {
        if (animRafId !== null) {
            window.cancelAnimationFrame(animRafId);
            animRafId = null;
        }
    };

    const reqRender = () => {
        if (!destroyed) scheduleSafePixiRender(app);
    };

    const resolveMaxStepIdx = (totalSteps: number): number => {
        const lastAvailable = Math.max(0, totalSteps - 1);
        const rawEnd = currentConfig?.endStep;
        if (typeof rawEnd === 'number' && Number.isFinite(rawEnd)) {
            return Math.max(0, Math.min(lastAvailable, Math.round(rawEnd)));
        }
        return lastAvailable;
    };

    const setMode = (nextMode: PixiInfoAutoPlayMode) => {
        if (autoPlayMode === nextMode) return;
        autoPlayMode = nextMode;
        currentConfig?.onAutoPlayChange?.(nextMode);
    };

    const pauseFromManual = () => {
        clearTimer();
        pauseCoachAudio();
        if (autoPlayMode === 'playing') {
            setMode('paused');
        }
    };

    const drawPointerGraphic = (angleRad: number, pointerScale: number) => {
        pointerGfx.clear();
        const s = Math.max(0.28, Math.min(2.8, pointerScale));
        // Sleek glowing hand/arrow pointer aiming along +X axis, rotated by angleRad toward target
        const tipX = 0;
        const tailX = -28 * s;
        pointerGfx
            .moveTo(tipX + 2, 0)
            .lineTo(tailX + 5 * s, -12 * s)
            .lineTo(tailX + 10 * s, -4 * s)
            .lineTo(tailX - 8 * s, -4 * s)
            .lineTo(tailX - 8 * s, 4 * s)
            .lineTo(tailX + 10 * s, 4 * s)
            .lineTo(tailX + 5 * s, 12 * s)
            .closePath()
            .fill({ color: 0xffb703, alpha: 0.98 })
            .stroke({ color: 0x02070a, width: Math.max(1.4, 2.2 * s), alpha: 0.95 });

        pointerGfx.circle(tipX - 2, 0, Math.max(2, 3.2 * s)).fill({ color: 0xffffff, alpha: 0.95 });
        pointerGfx.rotation = angleRad;
    };

    const drawSpotlightAndBackdrop = (rect: PixiCoachRect, sw: number, sh: number, pulsePhase: number, uiScale = activeUiScale) => {
        const spotScale = Math.max(1, uiScale);
        const { x: hx, y: hy, width: hw, height: hh } = computeCoachSpotlightRect(rect, sw, sh, spotScale);
        lastDrawnSpotlightRect = { x: hx, y: hy, width: hw, height: hh };

        dimmer.clear();
        const alpha = COACH_SPOTLIGHT_DIM_ALPHA;
        const color = 0x02070a;
        if (hy > 0) dimmer.rect(0, 0, sw, hy).fill({ color, alpha });
        if (hy + hh < sh) dimmer.rect(0, hy + hh, sw, sh - (hy + hh)).fill({ color, alpha });
        if (hx > 0) dimmer.rect(0, hy, hx, hh).fill({ color, alpha });
        if (hx + hw < sw) dimmer.rect(hx + hw, hy, sw - (hx + hw), hh).fill({ color, alpha });
        dimmer.hitArea = new Rectangle(0, 0, sw, sh);

        const pulse = 0.5 + 0.5 * Math.sin(pulsePhase * 0.0055);
        const expand = pulse * 3 * spotScale;
        const radiusScale = Math.min(1.6, spotScale);
        spotlightRing.clear();
        spotlightRing
            .roundRect(hx - expand, hy - expand, hw + expand * 2, hh + expand * 2, Math.round(12 * radiusScale))
            .stroke({ color: 0xffb703, width: (2.2 + pulse * 1.4) * spotScale, alpha: 0.28 + pulse * 0.35 });
        spotlightRing
            .roundRect(hx, hy, hw, hh, Math.round(10 * radiusScale))
            .stroke({ color: 0x00ff66, width: 2.4 * spotScale, alpha: 0.92 });
    };

    const ensureSinglePointerChild = () => {
        if (pointerContainer.children.length > 1) {
            for (const ch of pointerContainer.children.slice()) {
                if (ch !== pointerGfx) {
                    pointerContainer.removeChild(ch);
                    safeDestroyPixiChild(ch, { children: true });
                }
            }
        }
        if (pointerGfx.parent !== pointerContainer) {
            pointerContainer.addChild(pointerGfx);
        }
    };

    const clearSpotlightAndPointer = (sw: number, sh: number, drawPlainDimmer: boolean) => {
        lastDrawnSpotlightRect = null;
        spotlightRing.clear();
        pointerGfx.clear();
        pointerContainer.visible = false;
        ensureSinglePointerChild();
        hasInitialPointer = false;
        dimmer.clear();
        if (drawPlainDimmer) {
            dimmer.rect(0, 0, sw, sh).fill({ color: 0x02070a, alpha: COACH_SPOTLIGHT_DIM_ALPHA });
            dimmer.hitArea = new Rectangle(0, 0, sw, sh);
        }
    };

    const startAnimLoop = () => {
        stopAnimLoop();
        const tick = (now: number) => {
            if (destroyed || !container.visible) {
                animRafId = null;
                return;
            }
            try {
                const sw = Math.max(240, app.screen?.width || 800);
                const sh = Math.max(240, app.screen?.height || 600);
                if (currentConfig) {
                    const curStep = currentConfig.lesson.getStep(currentIdx, currentLang);
                    const boardRotating = Boolean(
                        isBoardSpaceTarget(curStep.targetId) &&
                            currentConfig.lesson.isBoardRotating?.(),
                    );
                    if (waitingForBoardRotation && !boardRotating) {
                        waitingForBoardRotation = false;
                        redrawCurrentStepOverlay();
                        animRafId = window.requestAnimationFrame(tick);
                        return;
                    }
                    if (!waitingForBoardRotation && activeTargetRect && boardRotating) {
                        waitingForBoardRotation = true;
                        redrawCurrentStepOverlay();
                        animRafId = window.requestAnimationFrame(tick);
                        return;
                    }
                    if (
                        activeTargetRect &&
                        (curStep.targetId === 'popup_card' || curStep.targetId.startsWith('popup_btn_'))
                    ) {
                        const liveRect = currentConfig.lesson.resolveTargetRect(curStep);
                        if (!liveRect) {
                            redrawCurrentStepOverlay();
                            animRafId = window.requestAnimationFrame(tick);
                            return;
                        }
                    }
                }
                if (activeTargetRect && !waitingForBoardRotation) {
                    drawSpotlightAndBackdrop(activeTargetRect, sw, sh, now, activeUiScale);
                } else {
                    clearSpotlightAndPointer(sw, sh, true);
                }

                if (pointerContainer.visible && activeTargetRect && !waitingForBoardRotation) {
                    // Glide pointer smoothly toward target point + bounded bounce strictly within card-to-target corridor
                    const glideDur = 320;
                    const elapsed = Math.max(0, now - pointerGlideStartMs);
                    const rawT = Math.min(1, elapsed / glideDur);
                    const ease = 1 - Math.pow(1 - rawT, 3);
                    const cx = pointerFrom.x + (pointerTarget.x - pointerFrom.x) * ease;
                    const cy = pointerFrom.y + (pointerTarget.y - pointerFrom.y) * ease;
                    pointerPos = { x: cx, y: cy };

                    const bounce = ((1 - Math.cos(now * 0.007)) * 0.5) * pointerBounceMax;
                    const bx = cx - Math.cos(pointerAngle) * bounce;
                    const by = cy - Math.sin(pointerAngle) * bounce;
                    pointerContainer.position.set(bx, by);
                }

                reqRender();
            } catch {
                // Keep loop alive without crashing on transient resize/teardown frames
            }
            animRafId = window.requestAnimationFrame(tick);
        };
        animRafId = window.requestAnimationFrame(tick);
    };

    const drawCaptionCard = (step: PixiCoachStep, totalSteps: number, targetRect: PixiCoachRect | null) => {
        for (const ch of cardContainer.removeChildren()) {
            safeDestroyPixiChild(ch, { children: true });
        }

        const sw = Math.max(260, app.screen?.width || 800);
        const sh = Math.max(240, app.screen?.height || 600);
        const rtl = isRtlLang(currentLang);
        const compactLandscape = sw > sh && sh <= 520;
        const normalScale = Math.max(0.84, Math.min(1.12, Math.min(sw / 720, sh / 620)));

        const rec = getDevRecordingMode();
        const res = resolvePixiCanvasResolution(app, rec.active, rec.resolution);
        const uiSetting = getDevUiScaleSetting();
        const resolvedScale = computeTargetUiScale({
            active: true,
            setting: uiSetting,
            normalScale,
            sw,
            sh,
            resolution: res,
            baseBodyFont: compactLandscape ? 11.5 : 12.5,
            baseTitleFont: compactLandscape ? 14 : 15,
            baseButtonH: 44,
            maxAutoScale: 2.5,
        });
        const mins = resolvedScale.mins;
        const maxFitW = Math.min(sw - 12, mins.maxCardW);
        const maxFitH = Math.min(sh - 12, mins.maxCardH);
        const baseCardW = compactLandscape ? 430 : 470;
        const avoidRects = currentConfig?.lesson.resolveAvoidRects?.(step) || [];
        const hardAvoidRects = currentConfig?.lesson.resolveHardAvoidRects?.(step) || [];

        const maxStepIdx = resolveMaxStepIdx(totalSteps);
        const isFirst = currentIdx <= 0;
        const isLast = currentIdx >= maxStepIdx;
        const allowBack = !isFirst || Boolean(currentConfig?.allowBackAtFirst && currentConfig?.onPrevLesson);
        const backGlyph = rtl ? '▶' : '◀';
        const nextGlyph = rtl ? '◀' : '▶';

        const primaryBtns: CoachBtnSpec[] = [
            {
                id: 'coach.back',
                label: `${backGlyph} ${tr(currentLang, 'coachBack')}`,
                variant: 'secondary',
                disabled: !allowBack,
                onClick: () => {
                    pauseFromManual();
                    if (isFirst && currentConfig?.onPrevLesson) {
                        const prev = currentConfig.onPrevLesson;
                        hide();
                        prev();
                        return;
                    }
                    goToStepInternal(Math.max(0, currentIdx - 1));
                },
            },
            {
                id: 'coach.next',
                label: isLast
                    ? `✓ ${tr(currentLang, 'coachFinish')}`
                    : `${tr(currentLang, 'coachNext')} ${nextGlyph}`,
                variant: 'primary',
                onClick: () => {
                    pauseFromManual();
                    if (isLast) {
                        const onComplete = currentConfig?.onComplete;
                        hide();
                        onComplete?.();
                    } else {
                        goToStepInternal(currentIdx + 1);
                    }
                },
            },
        ];

        const secondaryBtns: CoachBtnSpec[] = [
            {
                id: 'coach.replay',
                label: `↻ ${tr(currentLang, 'coachReplay')}`,
                variant: 'secondary',
                onClick: () => {
                    pauseFromManual();
                    goToStepInternal(currentIdx);
                },
            },
            autoPlayMode === 'paused'
                ? {
                      id: 'coach.resume',
                      label: `▶ ${tr(currentLang, 'coachResume')}`,
                      variant: 'success',
                      onClick: () => resumeAutoPlay(),
                  }
                : {
                      id: 'coach.autoToggle',
                      label:
                          autoPlayMode === 'playing'
                              ? tr(currentLang, 'coachAutoOn')
                              : tr(currentLang, 'coachAutoOff'),
                      variant: autoPlayMode === 'playing' ? 'accent' : 'secondary',
                      onClick: () => {
                          if (autoPlayMode === 'playing') {
                              setAutoPlay(false);
                          } else {
                              setAutoPlay(true, autoPlaySpeed);
                          }
                      },
                  },
            {
                id: 'coach.skip',
                label: currentConfig?.skipLabelOverride || tr(currentLang, 'coachSkip'),
                variant: 'secondary',
                onClick: () => {
                    const onSkip = currentConfig?.onSkip;
                    const onExit = currentConfig?.onExit;
                    // Only flag user-exit/skip when ending the lesson rather than advancing a playlist lesson
                    if (!currentConfig?.skipLabelOverride) {
                        markDevLessonUserExitOrSkip();
                    }
                    clearTimer();
                    setMode('off');
                    hide();
                    if (onSkip) onSkip();
                    else onExit?.();
                },
            },
            {
                id: 'coach.exit',
                label: `✕ ${tr(currentLang, 'coachExit')}`,
                variant: 'danger',
                onClick: () => {
                    markDevLessonUserExitOrSkip();
                    clearTimer();
                    setMode('off');
                    const onExit = currentConfig?.onExit;
                    hide();
                    onExit?.();
                },
            },
        ];

        const rawStepOf = tr(currentLang, 'coachStepOf', { n: String(currentIdx + 1), total: String(totalSteps) });
        const stepBadgeText = formatBidiText(
            currentConfig?.stepBadgePrefix ? `${currentConfig.stepBadgePrefix} · ${rawStepOf}` : rawStepOf,
            rtl,
        );

        const buildAttempt = (
            candScale: number,
            widthCap: number,
            compactMode: boolean,
            enforceReadableMin: boolean,
        ) => {
            const margin = Math.max(4, Math.min(14, Math.round((compactMode ? 6 : 10) * Math.min(1.5, candScale))));
            const maxCardW = Math.max(200, Math.min(maxFitW, sw - margin * 2, widthCap));
            const pad = Math.max(6, Math.round((compactLandscape || compactMode ? 8 : 11) * Math.min(candScale, 1.5)));
            const innerW = Math.max(170, maxCardW - pad * 2);

            const bodyFontRaw = Math.round((compactLandscape ? 11.5 : 12.5) * candScale);
            const bodyFont = Math.max(mins.minBodyPx, bodyFontRaw);
            const titleFontRaw = Math.round((compactLandscape ? 14 : 15) * candScale);
            const titleFont = enforceReadableMin
                ? Math.max(mins.minTitlePx, bodyFont + 2, titleFontRaw)
                : Math.max(mins.minTitlePx, bodyFont + 1, titleFontRaw);
            const badgeFont = Math.max(10, Math.round(Math.max(10.5 * candScale, bodyFont * 0.82)));
            const isWideCjk = currentLang === 'ja' || currentLang === 'ko' || currentLang === 'zh';
            const textSideInset = isWideCjk ? Math.ceil(Math.max(titleFont, bodyFont) * 1.1) : 0;
            const textAreaW = Math.max(80, innerW - textSideInset * 2);

            const stepBadge = createPopupText(
                stepBadgeText,
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: badgeFont,
                    fontWeight: '800',
                    fill: 0x38bdf8,
                    align: rtl ? 'right' : 'left',
                },
                rtl,
            );

            const titleTxt = createPopupText(
                formatBidiText(step.title, rtl),
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: titleFont,
                    fontWeight: '900',
                    fill: 0xf8fafc,
                    align: rtl ? 'right' : 'left',
                    wordWrap: true,
                    breakWords: isWideCjk,
                    wordWrapWidth: Math.max(80, textAreaW - 6),
                },
                rtl,
            );

            const lineRatio = compactMode ? 1.28 : 1.38;
            const bodyTxt = createPopupText(
                formatBidiText(step.text, rtl),
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: bodyFont,
                    fontWeight: '600',
                    fill: 0xcbd5e1,
                    align: rtl ? 'right' : 'left',
                    wordWrap: true,
                    breakWords: isWideCjk,
                    wordWrapWidth: Math.max(80, textAreaW - 4),
                    lineHeight: Math.max(bodyFont + 3, Math.round(bodyFont * lineRatio)),
                },
                rtl,
            );

            const targetBtnH = Math.max(
                mins.minButtonH,
                compactMode ? mins.minButtonH : Math.max(44, Math.round(44 * Math.min(candScale, 1.8))),
            );
            const btnGap = Math.max(4, Math.round((compactMode ? 4 : 6) * Math.min(candScale, 1.4)));

            const measureRow = (specs: CoachBtnSpec[]) => {
                const ordered = rtl ? [...specs].reverse() : specs;
                const n = ordered.length;
                const eachW = Math.floor((innerW - btnGap * (n - 1)) / n);
                const baseFont = Math.max(10, Math.round((n >= 4 ? 10.5 : 12) * Math.min(candScale, 1.55)));
                const labels = ordered.map((spec) => {
                    const palette =
                        spec.variant === 'primary'
                            ? { fill: 0xfc734d, stroke: 0xffb703, text: 0x02070a }
                            : spec.variant === 'success'
                            ? { fill: 0x00ff66, stroke: 0x86efac, text: 0x02070a }
                            : spec.variant === 'accent'
                            ? { fill: 0x0297de, stroke: 0x38bdf8, text: 0x02070a }
                            : spec.variant === 'danger'
                            ? { fill: 0x3b0a14, stroke: 0xff1e42, text: 0xffccd5 }
                            : { fill: 0x0a1e30, stroke: 0x0297de, text: 0xf8fafc };

                    let btnFont = baseFont;
                    let lbl = createPopupText(
                        formatBidiText(spec.label, rtl),
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: btnFont,
                            fontWeight: '800',
                            fill: palette.text,
                            align: 'center',
                            wordWrap: true,
                            wordWrapWidth: Math.max(36, eachW - 8),
                        },
                        rtl,
                    );
                    while (Math.ceil(lbl.height) + 6 > targetBtnH && btnFont > 10) {
                        safeDestroyPixiChild(lbl, { children: true });
                        btnFont -= 1;
                        lbl = createPopupText(
                            formatBidiText(spec.label, rtl),
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: btnFont,
                                fontWeight: '800',
                                fill: palette.text,
                                align: 'center',
                                wordWrap: true,
                                wordWrapWidth: Math.max(36, eachW - 8),
                            },
                            rtl,
                        );
                    }
                    lbl.anchor.set(0.5);
                    return { spec, palette, lbl, eachW };
                });
                const rowBtnH = Math.max(targetBtnH, ...labels.map((l) => Math.ceil(l.lbl.height) + 8));
                return { labels, rowBtnH };
            };

            const m1 = measureRow(primaryBtns);
            const m2 = measureRow(secondaryBtns);
            const btnH = Math.max(m1.rowBtnH, m2.rowBtnH);

            let cy = pad;
            const textX = rtl ? pad + innerW - textSideInset : pad + textSideInset;
            stepBadge.anchor.set(rtl ? 1 : 0, 0);
            stepBadge.position.set(textX, cy);
            cy += Math.ceil(stepBadge.height) + Math.max(2, Math.round((compactMode ? 2 : 3) * Math.min(candScale, 1.4)));

            titleTxt.anchor.set(rtl ? 1 : 0, 0);
            titleTxt.position.set(textX, cy);
            cy += Math.ceil(titleTxt.height) + Math.max(2, Math.round((compactMode ? 2 : 4) * Math.min(candScale, 1.4)));

            bodyTxt.anchor.set(rtl ? 1 : 0, 0);
            bodyTxt.position.set(textX, cy);
            cy += Math.ceil(bodyTxt.height) + Math.max(4, Math.round((compactMode ? 5 : 9) * Math.min(candScale, 1.4)));

            const row1Y = cy;
            cy += btnH + btnGap;
            const row2Y = cy;
            cy += btnH + pad;

            const cardH = cy;
            const pointerCorridor = Math.round((compactMode ? 32 : 54) * Math.min(2.0, candScale));
            let placement: { x: number; y: number; side: CoachCardLayoutMetrics['side'] };
            if (targetRect) {
                placement = computeCaptionCardPlacement({
                    target: targetRect,
                    cardW: maxCardW,
                    cardH,
                    screenW: sw,
                    screenH: sh,
                    margin,
                    gap: pointerCorridor,
                    rtl,
                    pointerScale: candScale,
                    avoidRects,
                    hardAvoidRects,
                });
            } else {
                const cx = Math.round((sw - maxCardW) / 2);
                const candidates: Array<{ x: number; y: number; side: CoachCardLayoutMetrics['side'] }> = [
                    { x: cx, y: Math.max(margin, Math.round(sh - cardH - margin)), side: 'below' },
                    { x: cx, y: Math.max(margin, Math.round((sh - cardH) / 2)), side: 'below' },
                    { x: cx, y: margin, side: 'above' },
                ];
                let best = candidates[0];
                let bestOverlap = sumRectOverlapArea(
                    { x: best.x, y: best.y, width: maxCardW, height: cardH },
                    hardAvoidRects,
                );
                for (let i = 1; i < candidates.length; i++) {
                    const c = candidates[i];
                    const ov = sumRectOverlapArea(
                        { x: c.x, y: c.y, width: maxCardW, height: cardH },
                        hardAvoidRects,
                    );
                    if (ov < bestOverlap) {
                        best = c;
                        bestOverlap = ov;
                    }
                }
                placement = best;
            }
            const cardRect: PixiCoachRect = {
                x: Math.round(placement.x),
                y: Math.round(placement.y),
                width: maxCardW,
                height: cardH,
            };
            const targetOverlap = targetRect ? rectsOverlapArea(cardRect, targetRect) : 0;
            const cardHardAvoid = sumRectOverlapArea(cardRect, hardAvoidRects);
            const inCanvas =
                cardRect.x >= 0 &&
                cardRect.y >= 0 &&
                cardRect.x + cardRect.width <= sw &&
                cardRect.y + cardRect.height <= sh;
            const fits92 = cardRect.width <= maxFitW && cardRect.height <= maxFitH;

            return {
                candScale,
                margin,
                pad,
                innerW,
                btnH,
                bodyFont,
                titleFont,
                btnGap,
                maxCardW,
                cardH,
                cardRect,
                placement,
                targetOverlap,
                cardHardAvoid,
                inCanvas,
                fits92,
                stepBadge,
                titleTxt,
                bodyTxt,
                m1,
                m2,
                row1Y,
                row2Y,
                dispose() {
                    safeDestroyPixiChild(stepBadge, { children: true });
                    safeDestroyPixiChild(titleTxt, { children: true });
                    safeDestroyPixiChild(bodyTxt, { children: true });
                    for (const l of m1.labels) safeDestroyPixiChild(l.lbl, { children: true });
                    for (const l of m2.labels) safeDestroyPixiChild(l.lbl, { children: true });
                },
            };
        };

        type AttemptResult = ReturnType<typeof buildAttempt>;
        const attemptsSpec: Array<{ scale: number; widthCap: number; compact: boolean; enforceMin: boolean }> = [];
        const s0 = resolvedScale.scale;
        const wideCap = maxFitW;
        const prefCap = Math.min(maxFitW, Math.max(baseCardW, Math.round(baseCardW * Math.max(1, s0 * 0.92))));
        attemptsSpec.push({ scale: s0, widthCap: prefCap, compact: false, enforceMin: true });
        if (wideCap > prefCap) {
            attemptsSpec.push({ scale: s0, widthCap: wideCap, compact: false, enforceMin: true });
        }
        attemptsSpec.push({ scale: s0, widthCap: wideCap, compact: true, enforceMin: true });
        // Try side-column width on landscape viewports so full-sized card can sit beside a centered popup
        if (targetRect && sw > sh) {
            const leftRoom = targetRect.x - 18;
            const rightRoom = sw - (targetRect.x + targetRect.width) - 18;
            const sideRoom = Math.max(leftRoom, rightRoom);
            if (sideRoom >= 230) {
                const sideCap = Math.min(wideCap, Math.floor(sideRoom));
                attemptsSpec.push({ scale: s0, widthCap: sideCap, compact: true, enforceMin: true });
                attemptsSpec.push({ scale: Math.max(0.84, s0 * 0.9), widthCap: sideCap, compact: true, enforceMin: true });
            }
        }
        for (const mult of [0.92, 0.85, 0.78, 0.72]) {
            attemptsSpec.push({ scale: Math.max(0.74, s0 * mult), widthCap: wideCap, compact: true, enforceMin: true });
        }

        let winner: AttemptResult | null = null;
        let bestFallback: AttemptResult | null = null;
        const isValid = (a: AttemptResult) =>
            a.targetOverlap === 0 && a.cardHardAvoid === 0 && a.inCanvas && a.fits92;

        for (const spec of attemptsSpec) {
            const att = buildAttempt(spec.scale, spec.widthCap, spec.compact, spec.enforceMin);
            if (isValid(att)) {
                winner = att;
                break;
            }
            if (!bestFallback) {
                bestFallback = att;
            } else {
                const betterTarget = att.targetOverlap < bestFallback.targetOverlap;
                const sameTargetBetterHard =
                    att.targetOverlap === bestFallback.targetOverlap &&
                    att.cardHardAvoid < bestFallback.cardHardAvoid;
                const sameOverlapBetterFit =
                    att.targetOverlap === bestFallback.targetOverlap &&
                    att.cardHardAvoid === bestFallback.cardHardAvoid &&
                    att.inCanvas &&
                    (!bestFallback.inCanvas || att.cardH < bestFallback.cardH);
                if (betterTarget || sameTargetBetterHard || sameOverlapBetterFit) {
                    bestFallback.dispose();
                    bestFallback = att;
                } else {
                    att.dispose();
                }
            }
        }
        if (winner && bestFallback) {
            bestFallback.dispose();
        }
        const chosen = winner ?? bestFallback!;
        activeUiScale = chosen.candScale;
        lastCardMetrics = {
            cardRect: { ...chosen.cardRect },
            buttonHeightPx: chosen.btnH,
            bodyFontPx: chosen.bodyFont,
            titleFontPx: chosen.titleFont,
            minButtonHPx: mins.minButtonH,
            minBodyFontPx: mins.minBodyPx,
            minTitleFontPx: mins.minTitlePx,
            targetOverlap: chosen.targetOverlap,
            hardAvoidOverlap: chosen.cardHardAvoid,
            side: chosen.placement.side,
            scale: chosen.candScale,
        };
        setDevEffectiveUiScale({
            setting: uiSetting,
            scale: chosen.candScale,
            active: true,
            surfaceKind: 'coach_card',
        });

        const buildButtonRow = (
            rowMeta: AttemptResult['m1'],
            yPos: number,
        ): Container => {
            const rowC = new Container();
            rowC.position.set(chosen.pad, yPos);
            rowMeta.labels.forEach(({ spec, palette, lbl, eachW }, idx) => {
                const bx = idx * (eachW + chosen.btnGap);
                const btnC = new Container();
                tagControlId(btnC, spec.id);
                btnC.position.set(bx, 0);
                btnC.eventMode = spec.disabled ? 'none' : 'static';
                btnC.cursor = spec.disabled ? 'default' : 'pointer';
                btnC.hitArea = new Rectangle(0, 0, eachW, chosen.btnH);
                btnC.alpha = spec.disabled ? 0.38 : 1;

                const bg = new Graphics();
                const cornerR = Math.round(9 * Math.min(1.5, Math.max(1, chosen.candScale)));
                bg.roundRect(0, 0, eachW, chosen.btnH, cornerR).fill({ color: palette.fill, alpha: 0.96 });
                bg.roundRect(0, 0, eachW, chosen.btnH, cornerR).stroke({
                    color: palette.stroke,
                    width: 1.4 * Math.min(1.5, Math.max(1, chosen.candScale)),
                    alpha: 0.9,
                });

                lbl.position.set(eachW / 2, chosen.btnH / 2);
                btnC.addChild(bg, lbl);

                if (!spec.disabled) {
                    btnC.on('pointertap', (e: FederatedPointerEvent) => {
                        e.stopPropagation();
                        spec.onClick();
                    });
                }
                rowC.addChild(btnC);
            });
            return rowC;
        };

        const row1 = buildButtonRow(chosen.m1, chosen.row1Y);
        const row2 = buildButtonRow(chosen.m2, chosen.row2Y);

        const cardBg = new Graphics();
        const cardRadius = Math.round(14 * Math.min(1.5, Math.max(1, chosen.candScale)));
        cardBg.roundRect(0, 0, chosen.maxCardW, chosen.cardH, cardRadius).fill({ color: 0x05121d, alpha: 0.97 });
        cardBg.roundRect(0, 0, chosen.maxCardW, chosen.cardH, cardRadius).stroke({
            color: 0x38bdf8,
            width: 1.8 * Math.min(1.5, Math.max(1, chosen.candScale)),
            alpha: 0.92,
        });

        cardContainer.addChild(cardBg, chosen.stepBadge, chosen.titleTxt, chosen.bodyTxt, row1, row2);
        cardContainer.position.set(chosen.cardRect.x, chosen.cardRect.y);
        cardContainer.hitArea = new Rectangle(0, 0, chosen.maxCardW, chosen.cardH);

        if (step.id !== lastRenderedStepId) {
            hasInitialPointer = false;
            lastRenderedStepId = step.id;
        }
        ensureSinglePointerChild();
        if (!targetRect) {
            // Target popup/control is closed or absent (or waiting for board rotation): show caption card only.
            clearSpotlightAndPointer(sw, sh, true);
        } else {
            // Place pointer in a clear corridor without overlapping caption card, buttons, or sibling controls
            const ptrLayout = computeCoachPointerPlacement({
                target: targetRect,
                card: chosen.cardRect,
                side: chosen.placement.side,
                scale: chosen.candScale,
                avoidRects,
                screenW: sw,
                screenH: sh,
                rtl,
            });
            const overlapsCard =
                ptrLayout.visible && rectsOverlapArea(ptrLayout.bbox, chosen.cardRect) > 0;
            const showPointer = ptrLayout.visible && !overlapsCard;
            pointerContainer.visible = showPointer;
            pointerAngle = ptrLayout.angleRad;
            pointerBounceMax = ptrLayout.maxBounce;

            if (showPointer) {
                drawPointerGraphic(pointerAngle, ptrLayout.pointerScale);
                pointerTarget = { x: ptrLayout.tipX, y: ptrLayout.tipY };
                if (!hasInitialPointer) {
                    pointerPos = { ...pointerTarget };
                    pointerFrom = { ...pointerTarget };
                    pointerGlideStartMs = typeof performance !== 'undefined' ? performance.now() : 0;
                    hasInitialPointer = true;
                } else {
                    pointerFrom = { ...pointerPos };
                    pointerGlideStartMs = typeof performance !== 'undefined' ? performance.now() : 0;
                }
                pointerContainer.position.set(pointerFrom.x, pointerFrom.y);
            } else {
                pointerGfx.clear();
                hasInitialPointer = false;
            }

            drawSpotlightAndBackdrop(targetRect, sw, sh, typeof performance !== 'undefined' ? performance.now() : 0, activeUiScale);
        }
        startAnimLoop();
    };

    const buildCoachAudioUnitId = (lesson: PixiCoachLesson, step: PixiCoachStep): string => {
        return lesson.id === 'settings_tour' ? step.id : `${lesson.id}.${step.id}`;
    };

    const startAudioForCurrentStep = (step: PixiCoachStep, token: number) => {
        if (destroyed || !container.visible || !currentConfig) return;
        const unitId = buildCoachAudioUnitId(currentConfig.lesson, step);
        const key = `${currentLang}:${getCoachVoiceSetting()}:${unitId}`;
        lastAudioStepKey = key;
        activeStepAudioDurationMs = null;
        if (getCoachVoiceSetting() === 'off') {
            stopCoachAudio();
            return;
        }
        void playCoachUnitAudio({
            lang: currentLang,
            unitId,
            expectedText: `${step.title}. ${step.text}`,
            onDurationKnown: (durMs) => {
                if (destroyed || !container.visible || token !== renderToken || !currentConfig) return;
                activeStepAudioDurationMs = durMs;
                if (autoPlayMode === 'playing' && stepActionDone) {
                    scheduleAutoAdvance(step, token);
                }
            },
        });
    };

    const scheduleAutoAdvance = (step: PixiCoachStep, token: number) => {
        clearTimer();
        if (destroyed || !container.visible || autoPlayMode !== 'playing' || !currentConfig || !stepActionDone) return;
        if (isDevAutoPlayHeld()) return;
        const maxStepIdx = resolveMaxStepIdx(currentConfig.lesson.totalSteps);
        const waitMs = computeCoachStepWaitMs(step, autoPlaySpeed, activeStepAudioDurationMs);
        timerId = window.setTimeout(() => {
            timerId = null;
            if (
                destroyed ||
                !container.visible ||
                token !== renderToken ||
                autoPlayMode !== 'playing' ||
                !currentConfig ||
                !stepActionDone
            ) {
                return;
            }
            if (currentIdx < maxStepIdx) {
                goToStepInternal(currentIdx + 1);
            } else {
                setMode('off');
                const onComplete = currentConfig.onComplete;
                hide();
                onComplete?.();
            }
        }, waitMs);
    };

    const unsubAutoHold = subscribeDevAutoPlayHold(() => {
        if (destroyed || !container.visible || !currentConfig) return;
        if (isDevAutoPlayHeld()) {
            clearTimer();
        } else {
            if (pendingStepActionRunner) {
                const runPending = pendingStepActionRunner;
                pendingStepActionRunner = null;
                runPending();
                return;
            }
            if (autoPlayMode === 'playing' && stepActionDone && timerId === null) {
                const step = currentConfig.lesson.getStep(currentIdx, currentLang);
                scheduleAutoAdvance(step, renderToken);
            }
        }
    });

    const redrawCurrentStepOverlay = () => {
        if (destroyed || !container.visible || !currentConfig || settlingForTransition) return;
        const total = Math.max(1, currentConfig.lesson.totalSteps);
        const step = currentConfig.lesson.getStep(currentIdx, currentLang);
        let resolved: PixiCoachRect | null = null;
        const boardRotating = Boolean(
            isBoardSpaceTarget(step.targetId) && currentConfig.lesson.isBoardRotating?.(),
        );
        waitingForBoardRotation = boardRotating;
        if (!boardRotating) {
            try {
                resolved = currentConfig.lesson.resolveTargetRect(step);
            } catch {
                resolved = null;
            }
        }
        activeTargetRect = resolved;
        runWithDevUiScaleFallback(
            'pixiCoach.drawCaptionCard',
            () => drawCaptionCard(step, total, activeTargetRect),
            { stepId: step.id, language: currentLang },
        );
        reqRender();
    };

    const unsubVoiceSlot = subscribeCoachVoiceSetting(() => {
        if (destroyed || !container.visible || !currentConfig) return;
        const step = currentConfig.lesson.getStep(currentIdx, currentLang);
        startAudioForCurrentStep(step, renderToken);
    });

    const goToStepInternal = (rawIdx: number, stepOpts?: { preserveScroll?: boolean; restartAudio?: boolean }) => {
        if (destroyed || !currentConfig) return;
        pendingStepActionRunner = null;
        if (!stepOpts?.preserveScroll) {
            settlingForTransition = true;
            try {
                currentConfig.lesson.settleStepAction?.();
            } catch {}
            finally {
                settlingForTransition = false;
            }
        }
        const total = Math.max(1, currentConfig.lesson.totalSteps);
        currentIdx = Math.max(0, Math.min(total - 1, Math.round(rawIdx)));
        const step = currentConfig.lesson.getStep(currentIdx, currentLang);
        if (!stepOpts?.preserveScroll || step.id !== lastRenderedStepId) {
            const sw = Math.max(240, app.screen?.width || 800);
            const sh = Math.max(240, app.screen?.height || 600);
            activeTargetRect = null;
            waitingForBoardRotation = false;
            clearSpotlightAndPointer(sw, sh, true);
            lastRenderedStepId = null;
        }
        const token = ++renderToken;
        clearTimer();
        const shouldStartAudio = !stepOpts?.preserveScroll || Boolean(stepOpts?.restartAudio);
        if (shouldStartAudio) {
            stopCoachAudio();
            activeStepAudioDurationMs = null;
        }
        const runStepActionLater = Boolean(!stepOpts?.preserveScroll && currentConfig.lesson.startStepAction);
        stepActionDone = !runStepActionLater;
        currentConfig.onStepChange?.(currentIdx, step);

        const watchdogToken = beginDevWatchdog('lesson_step', {
            stepId: step.id,
            language: currentLang,
        });

        const launchStepActionIfReady = () => {
            if (destroyed || !container.visible || token !== renderToken || !currentConfig) return;
            const actionStarter = currentConfig.lesson.startStepAction;
            if (!runStepActionLater || !actionStarter) {
                stepActionDone = true;
                if (autoPlayMode === 'playing') {
                    scheduleAutoAdvance(step, token);
                }
                return;
            }
            const begin = () => {
                if (destroyed || !container.visible || token !== renderToken || !currentConfig) return;
                actionStarter(currentIdx, step, currentLang, () => {
                    if (destroyed || !container.visible || token !== renderToken || !currentConfig) return;
                    stepActionDone = true;
                    redrawCurrentStepOverlay();
                    if (autoPlayMode === 'playing') {
                        scheduleAutoAdvance(step, token);
                    }
                });
            };
            if (isDevAutoPlayHeld()) {
                pendingStepActionRunner = begin;
            } else {
                begin();
            }
        };

        const finishStepLayout = () => {
            if (destroyed || !container.visible || token !== renderToken || !currentConfig) {
                finishDevWatchdog('lesson_step', watchdogToken);
                return;
            }
            redrawCurrentStepOverlay();
            const curUnitKey = `${currentLang}:${getCoachVoiceSetting()}:${buildCoachAudioUnitId(currentConfig.lesson, step)}`;
            if (shouldStartAudio && curUnitKey !== lastAudioStepKey) {
                startAudioForCurrentStep(step, token);
            } else if (stepOpts?.restartAudio) {
                startAudioForCurrentStep(step, token);
            }
            if (pendingReadyCb) {
                const cb = pendingReadyCb;
                let readyFired = false;
                let readyFallbackTimer = 0;
                const clearFallback = () => {
                    if (readyFallbackTimer) {
                        window.clearTimeout(readyFallbackTimer);
                        readyFallbackTimer = 0;
                    }
                };
                const fireReadyOnce = () => {
                    if (readyFired) return;
                    readyFired = true;
                    clearFallback();
                    finishDevWatchdog('lesson_step', watchdogToken);
                    if (!destroyed && container.visible && token === renderToken) {
                        if (pendingReadyCb === cb) {
                            pendingReadyCb = null;
                        }
                        cb();
                        currentConfig?.onStepReady?.(currentIdx, step);
                        launchStepActionIfReady();
                    }
                };
                if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
                    readyFallbackTimer = window.setTimeout(fireReadyOnce, 1200);
                    window.requestAnimationFrame(() => {
                        if (destroyed || !container.visible || token !== renderToken) {
                            clearFallback();
                            finishDevWatchdog('lesson_step', watchdogToken);
                            return;
                        }
                        reqRender();
                        window.requestAnimationFrame(() => {
                            if (destroyed || !container.visible || token !== renderToken) {
                                clearFallback();
                                finishDevWatchdog('lesson_step', watchdogToken);
                                return;
                            }
                            clearFallback();
                            reqRender();
                            fireReadyOnce();
                        });
                    });
                } else {
                    fireReadyOnce();
                }
            } else {
                finishDevWatchdog('lesson_step', watchdogToken);
                currentConfig?.onStepReady?.(currentIdx, step);
                if (runStepActionLater && typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
                    let started = false;
                    const startFallback = window.setTimeout(() => {
                        if (started) return;
                        started = true;
                        launchStepActionIfReady();
                    }, 48);
                    window.requestAnimationFrame(() => {
                        window.clearTimeout(startFallback);
                        if (started) return;
                        started = true;
                        launchStepActionIfReady();
                    });
                } else {
                    launchStepActionIfReady();
                }
            }
        };

        if (currentConfig.lesson.prepareStep) {
            try {
                currentConfig.lesson.prepareStep(currentIdx, step, currentLang, finishStepLayout, stepOpts);
            } catch (err) {
                runWithDevUiScaleFallback(
                    'pixiCoach.prepareStep',
                    () => {
                        throw err;
                    },
                    { stepId: step.id, language: currentLang },
                    () => finishStepLayout(),
                );
            }
        } else {
            finishStepLayout();
        }
    };

    // Only a genuine press+tap on dimmer (not stray pointerup from closed DOM modals) pauses auto-play
    dimmer.on('pointerdown', (e: FederatedPointerEvent) => {
        e.stopPropagation();
        dimmerPointerDown = true;
    });
    dimmer.on('pointerupoutside', () => {
        dimmerPointerDown = false;
    });
    dimmer.on('pointertap', (e: FederatedPointerEvent) => {
        e.stopPropagation();
        if (!dimmerPointerDown) return;
        dimmerPointerDown = false;
        if (autoPlayMode === 'playing') {
            pauseFromManual();
            goToStepInternal(currentIdx, { preserveScroll: true });
        }
    });

    cardContainer.on('pointerdown', (e: FederatedPointerEvent) => {
        e.stopPropagation();
        dimmerPointerDown = false;
    });
    cardContainer.on('pointertap', (e: FederatedPointerEvent) => {
        e.stopPropagation();
        dimmerPointerDown = false;
    });

    const hide = () => {
        finishDevWatchdog('lesson_step');
        clearTimer();
        stopCoachAudio();
        activeStepAudioDurationMs = null;
        lastAudioStepKey = '';
        stopAnimLoop();
        renderToken++;
        pendingStepActionRunner = null;
        stepActionDone = true;
        container.visible = false;
        const prevCfg = currentConfig;
        currentConfig = null;
        activeTargetRect = null;
        lastCardMetrics = null;
        lastDrawnSpotlightRect = null;
        waitingForBoardRotation = false;
        lastRenderedStepId = null;
        hasInitialPointer = false;
        try {
            prevCfg?.lesson.settleStepAction?.();
        } catch {}
        dimmerPointerDown = false;
        pendingReadyCb = null;
        setDevCoachLessonActive(coachLessonKey, false);
        dimmer.clear();
        spotlightRing.clear();
        pointerGfx.clear();
        pointerContainer.visible = false;
        for (const ch of cardContainer.removeChildren()) {
            safeDestroyPixiChild(ch, { children: true });
        }
        setMode('off');
        reqRender();
    };

    const resumeAutoPlay = () => {
        if (destroyed || !currentConfig || !container.visible) return;
        setMode('playing');
        resumeCoachAudio();
        goToStepInternal(currentIdx, { preserveScroll: true });
    };

    const setAutoPlay = (enabled: boolean, speed?: PixiAutoPlaySpeed) => {
        if (speed) autoPlaySpeed = speed;
        if (!currentConfig || !container.visible) return;
        if (enabled) {
            setMode('playing');
            resumeCoachAudio();
            goToStepInternal(currentIdx, { preserveScroll: true });
        } else {
            clearTimer();
            pauseCoachAudio();
            setMode('off');
            goToStepInternal(currentIdx, { preserveScroll: true });
        }
    };

    return {
        container,
        show(config: PixiCoachShowConfig) {
            if (destroyed) return;
            suppressResizeDuringShow = true;
            try {
                const total = Math.max(1, config.lesson.totalSteps);
                currentConfig = config;
                currentLang = config.lang || 'en';
                autoPlaySpeed = config.speed || 'normal';
                currentIdx = Math.max(0, Math.min(total - 1, Math.round(config.startStep ?? 0)));
                pendingReadyCb = config.onReady ?? null;
                hasInitialPointer = false;
                waitingForBoardRotation = false;
                lastRenderedStepId = null;
                dimmerPointerDown = false;
                stepActionDone = true;
                pendingStepActionRunner = null;
                setMode(config.autoPlay ? 'playing' : 'off');
                container.visible = true;
                setDevCoachLessonActive(coachLessonKey, true);
            } finally {
                suppressResizeDuringShow = false;
            }
            goToStepInternal(currentIdx);
        },
        hide,
        resize() {
            if (destroyed || suppressResizeDuringShow || !container.visible || !currentConfig) return;
            goToStepInternal(currentIdx, { preserveScroll: true });
        },
        refreshOverlay() {
            redrawCurrentStepOverlay();
        },
        setLang(nextLang: string) {
            if (destroyed || !currentConfig || !container.visible) return;
            const resolved = nextLang || 'en';
            if (currentLang === resolved) return;
            currentLang = resolved;
            stopCoachAudio();
            activeStepAudioDurationMs = null;
            lastAudioStepKey = '';
            goToStepInternal(currentIdx, { preserveScroll: true, restartAudio: true });
        },
        goToStep(index: number, opts?: { manual?: boolean }) {
            if (destroyed || !container.visible || !currentConfig) return;
            if (opts?.manual !== false) {
                pauseFromManual();
            }
            goToStepInternal(index);
        },
        setAutoPlay,
        setAutoPlaySpeed(speed: PixiAutoPlaySpeed) {
            autoPlaySpeed = speed;
            if (autoPlayMode === 'playing' && stepActionDone && container.visible && currentConfig) {
                const step = currentConfig.lesson.getStep(currentIdx, currentLang);
                scheduleAutoAdvance(step, renderToken);
            }
        },
        resumeAutoPlay,
        getAutoPlayMode() {
            return autoPlayMode;
        },
        getCurrentStepIndex() {
            return currentIdx;
        },
        getCurrentStep() {
            if (destroyed || !currentConfig || !container.visible) return null;
            return currentConfig.lesson.getStep(currentIdx, currentLang);
        },
        getHighlightedTargetRect() {
            if (destroyed || !container.visible || !activeTargetRect) return null;
            return { ...activeTargetRect };
        },
        getSpotlightRect() {
            if (destroyed || !container.visible || !lastDrawnSpotlightRect) return null;
            return { ...lastDrawnSpotlightRect };
        },
        getCaptionCardMetrics() {
            if (destroyed || !container.visible || !lastCardMetrics) return null;
            return {
                ...lastCardMetrics,
                cardRect: { ...lastCardMetrics.cardRect },
            };
        },
        isVisible() {
            return container.visible;
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            setDevCoachLessonActive(coachLessonKey, false);
            unsubAutoHold();
            unsubVoiceSlot();
            clearTimer();
            stopCoachAudio();
            stopAnimLoop();
            pendingStepActionRunner = null;
            try {
                currentConfig?.lesson.settleStepAction?.();
            } catch {}
            pendingReadyCb = null;
            currentConfig = null;
            safeDestroyPixiChild(container, { children: true });
        },
    };
}
