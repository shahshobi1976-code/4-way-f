import {
    CanvasTextMetrics,
    Container,
    Graphics,
    Rectangle,
    Text,
    TextStyle,
    type Application,
    type TextStyleAlign,
    type TextStyleOptions,
} from 'pixi.js';
import { isRtlLang, tr } from '../i18n';
import type { PixiCoachRect } from './pixiCoach';
import {
    buildHowToPlayCards,
} from './howToPlayData';
import {
    computeCoachAutoPlayDurationMs,
    getCoachVoiceSetting,
    pauseCoachAudio,
    playCoachUnitAudio,
    resumeCoachAudio,
    stopCoachAudio,
    subscribeCoachVoiceSetting,
} from './coachVoice';
import {
    markParentRenderGroupDirty,
    safeDestroyPixiChild,
    scheduleSafePixiRender,
} from './pixiApp';
import {
    createPixiScrollPanel,
    type PixiScrollCacheEntry,
    type PixiScrollCullEntry,
    type PixiScrollPanelController,
    type PixiScrollPanelOptions,
} from './pixiScrollPanel';
import {
    getDevEffectiveUiScale,
    getDevRecordingMode,
    getDevUiScaleSetting,
    isDevAutoPlayHeld,
    isDevUiScaleEffectivelyActive,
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
import {
    computeReadableMinimums,
    computeTargetUiScale,
    resolvePixiCanvasResolution,
    type DevUiScaleSurfaceKind,
} from './devUiScale';

export { createPixiScrollPanel, type PixiScrollCacheEntry, type PixiScrollCullEntry, type PixiScrollPanelController, type PixiScrollPanelOptions };

export type PixiPopupButtonVariant = 'primary' | 'secondary' | 'danger';

export interface PixiPopupButton {
    id: string;
    label: string;
    sublabel?: string;
    icon?: string;
    variant?: PixiPopupButtonVariant;
    onClick: () => void;
}

export interface PixiPopupRenderBodyContext {
    innerW: number;
    maxBodyH: number;
    scale: number;
    rtl: boolean;
    compactLandscape: boolean;
    requestRender: () => void;
    overlayLayer: Container;
}

export interface PixiPopupRenderBodyResult {
    node: Container;
    height: number;
    preserveAcrossRebuild?: boolean;
}

export interface PixiPopupHeaderAction {
    id?: string;
    icon?: string;
    label: string;
    onClick: () => void;
}

export interface PixiPopupConfig {
    icon?: string;
    title: string;
    badgeText?: string;
    subtitle?: string;
    body?: string;
    countdownText?: string;
    buttons: PixiPopupButton[];
    buttonLayout?: 'vertical' | 'horizontal' | 'responsive';
    rtl?: boolean;
    borderColor?: number;
    titleColor?: number;
    badgeColor?: number;
    maxWidth?: number;
    backdropAlpha?: number;
    onBackdropTap?: () => void;
    wide?: boolean;
    showCloseButton?: boolean;
    onClose?: () => void;
    headerAction?: PixiPopupHeaderAction;
    bottomReservePx?: number;
    getBottomReservePx?: () => number;
    onLayoutChange?: () => void;
    minCardWidthRatio?: number;
    minCardHeightRatio?: number;
    resumeLabel?: string;
    autoPlayPaused?: boolean;
    onResumeAutoPlay?: () => void;
    renderBody?: (ctx: PixiPopupRenderBodyContext) => PixiPopupRenderBodyResult | null;
    onHide?: () => void;
}

export type PixiAutoPlaySpeed = 'slow' | 'normal' | 'fast';

export const PIXI_AUTO_SPEED_FACTOR: Record<PixiAutoPlaySpeed, number> = {
    slow: 0.65,
    normal: 1,
    fast: 1.6,
};

export function computeAutoPlayReadMs(
    charCount: number,
    speed: PixiAutoPlaySpeed = 'normal',
    voiceDurationMs?: number,
): number {
    const baseMs =
        typeof voiceDurationMs === 'number' && voiceDurationMs > 0
            ? voiceDurationMs
            : Math.max(2500, charCount * 60);
    return Math.max(850, Math.round(baseMs / PIXI_AUTO_SPEED_FACTOR[speed]));
}

export interface PixiPopupController {
    readonly container: Container;
    show(config: PixiPopupConfig): void;
    updateCountdown(text: string): void;
    hide(): void;
    resize(): void;
    isVisible(): boolean;
    getCardBounds(): PixiCoachRect | null;
    getButtonBounds(id: string): PixiCoachRect | null;
    destroy(): void;
}

export const POPUP_FONT_FAMILY =
    "'Noto Sans Arabic', 'Noto Naskh Arabic', 'Geeza Pro', 'Noto Sans', 'Noto Sans Devanagari', 'Noto Sans Bengali', 'Kohinoor Bangla', 'Bangla Sangam MN', 'Noto Sans Tamil', 'Kohinoor Tamil', 'Tamil Sangam MN', 'Latha', 'Noto Sans Telugu', 'Kohinoor Telugu', 'Telugu Sangam MN', 'Gautami', 'Noto Sans JP', 'Hiragino Sans', 'Yu Gothic', 'Meiryo', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', 'Noto Color Emoji', 'Apple Color Emoji', 'Segoe UI Emoji', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, 'Unifont-JP', 'Unifont', sans-serif";

export const POPUP_MONO_FAMILY =
    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace";

export function shouldApplyRtlBidi(text: string, rtl?: boolean): boolean {
    if (!rtl || !text) return false;
    const rtlMatches = text.match(/[\u0590-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g);
    const rtlCount = rtlMatches ? rtlMatches.length : 0;
    if (rtlCount === 0) return false;
    const latinMatches = text.match(/[A-Za-z]/g);
    const latinCount = latinMatches ? latinMatches.length : 0;
    // Keep English-only callouts/toasts (e.g. RIVALRY_CALLOUTS with 1 translated color name) in LTR flow
    if (latinCount > rtlCount * 2) return false;
    return true;
}

function preprocessRtlBidiText(text: string, useRtl: boolean): string {
    if (!text || !useRtl) return text;
    // Isolate parenthesized badges "(78%)", step/ratio pairs "1 / 108", degrees/percents "20°", "58%+", "۲۰٪",
    // and numeric unit tokens "60s", "100m", "3D", "4-Way" cleanly inside RTL runs without double-wrapping.
    const pattern =
        /\u2066[^\u2069]*\u2069|\(\s*[\d\u0660-\u0669\u06F0-\u06F9]+(?:\.[\d\u0660-\u0669\u06F0-\u06F9]+)?\s*[%٪°]\+?\s*\)|[\d\u0660-\u0669\u06F0-\u06F9]+\s*\/\s*[\d\u0660-\u0669\u06F0-\u06F9]+|[\d\u0660-\u0669\u06F0-\u06F9]+(?:\.[\d\u0660-\u0669\u06F0-\u06F9]+)?[%٪°]\+?|\b(?:[\d\u0660-\u0669\u06F0-\u06F9]+(?:s|m|-Way)|3D|LED|AI)\b/g;
    return text.replace(pattern, (match) => (match.startsWith('\u2066') ? match : `\u2066${match}\u2069`));
}

export function formatBidiText(text: string, rtl?: boolean): string {
    if (!text) return '';
    const useRtl = shouldApplyRtlBidi(text, rtl);
    if (!useRtl) return text;
    const pre = preprocessRtlBidiText(text, true);
    const wrapLine = (line: string) =>
        !line ? '' : line.startsWith('\u2067') && line.endsWith('\u2069') ? line : `\u2067${line}\u2069`;
    if (!pre.includes('\n')) {
        return wrapLine(pre);
    }
    return pre.split('\n').map(wrapLine).join('\n');
}

function wrapBidiTextForStyle(
    rawText: string,
    styleOpts: Partial<TextStyleOptions>,
    rtl: boolean,
): { text: string; wordWrap: boolean; useRtl: boolean } {
    const normalized = (rawText || '')
        .split('\n')
        .map((line) =>
            line.startsWith('\u2067') && line.endsWith('\u2069')
                ? line.slice(1, -1)
                : line,
        )
        .join('\n');
    const useRtl = shouldApplyRtlBidi(normalized, rtl);
    const pre = preprocessRtlBidiText(normalized, useRtl);
    if (useRtl && styleOpts.wordWrap && typeof styleOpts.wordWrapWidth === 'number') {
        try {
            const metrics = CanvasTextMetrics.measureText(
                pre,
                new TextStyle({ ...styleOpts, letterSpacing: 0 }),
            );
            if (metrics.lines && metrics.lines.length > 0) {
                const wrapped = metrics.lines.map((line) => `\u2067${line}\u2069`).join('\n');
                return { text: wrapped, wordWrap: false, useRtl: true };
            }
        } catch {
            // Fall through to standard Text creation
        }
    }
    return {
        text: formatBidiText(pre, useRtl),
        wordWrap: Boolean(styleOpts.wordWrap),
        useRtl,
    };
}

export function resolvePopupTextLayout(
    rawText: string,
    styleOpts: Partial<TextStyleOptions>,
    rtl: boolean,
): { text: string; wordWrap: boolean; useRtl: boolean } {
    return wrapBidiTextForStyle(rawText, styleOpts, rtl);
}

export function createPopupText(
    rawText: string,
    styleOpts: Partial<TextStyleOptions>,
    rtl: boolean,
): Text {
    const resolved = wrapBidiTextForStyle(rawText, styleOpts, rtl);
    return new Text({
        text: resolved.text,
        style: {
            ...styleOpts,
            wordWrap: resolved.wordWrap,
            ...(resolved.useRtl ? { letterSpacing: 0 } : {}),
        },
    });
}

interface Palette {
    fill: number;
    hoverFill: number;
    pressFill: number;
    border: number;
    text: number;
    subtext: number;
}

export function getButtonPalette(variant: PixiPopupButtonVariant = 'secondary'): Palette {
    if (variant === 'primary') {
        return {
            fill: 0xf97316,
            hoverFill: 0xfb923c,
            pressFill: 0xea580c,
            border: 0xffb703,
            text: 0x02070a,
            subtext: 0x0f172a,
        };
    }
    if (variant === 'danger') {
        return {
            fill: 0xdc2626,
            hoverFill: 0xef4444,
            pressFill: 0xb91c1c,
            border: 0xfca5a5,
            text: 0xf8fafc,
            subtext: 0xfee2e2,
        };
    }
    return {
        fill: 0x0b2234,
        hoverFill: 0x10324c,
        pressFill: 0x071826,
        border: 0x0297de,
        text: 0xf8fafc,
        subtext: 0xcbd5e1,
    };
}

/**
 * Reusable Pixi v8 modal popup (dimmed backdrop, frosted card, icon, title,
 * optional badge/subtitle/body/countdown, and interactive buttons) with RTL
 * support, responsive portrait/landscape sizing, large touch targets, and
 * explicit render triggers so it works even when Ticker is paused.
 */
export function createPixiPopup(app: Application, parentLayer: Container): PixiPopupController {
    const container = new Container();
    container.visible = false;
    container.eventMode = 'static';
    parentLayer.addChild(container);

    const backdrop = new Graphics();
    backdrop.eventMode = 'static';
    backdrop.cursor = 'default';

    const card = new Container();
    card.eventMode = 'static';

    container.addChild(backdrop, card);

    let currentConfig: PixiPopupConfig | null = null;
    let countdownNode: Text | null = null;
    let countdownWrapW = 300;
    let preservedBodyNode: Container | null = null;
    let cardBodyNode: Graphics | null = null;
    const buttonBgNodes = new Map<string, Graphics>();
    let destroyed = false;

    const requestRender = () => {
        if (destroyed || container.destroyed) return;
        scheduleSafePixiRender(app);
    };

    let backdropPointerDown = false;
    backdrop.on('pointerdown', (e) => {
        e.stopPropagation();
        backdropPointerDown = true;
    });
    backdrop.on('pointerupoutside', () => {
        backdropPointerDown = false;
    });
    backdrop.on('pointertap', (e) => {
        e.stopPropagation();
        if (!backdropPointerDown) return;
        backdropPointerDown = false;
        if (currentConfig?.onBackdropTap) currentConfig.onBackdropTap();
        else currentConfig?.onClose?.();
    });

    card.on('pointerdown', (e) => {
        e.stopPropagation();
    });
    card.on('pointertap', (e) => {
        e.stopPropagation();
    });

    const onEscKeyDown = (ev: KeyboardEvent) => {
        if (destroyed || !container.visible || !currentConfig?.onClose) return;
        const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
        if (ev.key === 'Escape') {
            ev.preventDefault();
            currentConfig.onClose();
        }
    };
    window.addEventListener('keydown', onEscKeyDown);

    const clearCardChildren = () => {
        countdownNode = null;
        cardBodyNode = null;
        buttonBgNodes.clear();
        if (preservedBodyNode && preservedBodyNode.parent === card) {
            card.removeChild(preservedBodyNode);
        }
        preservedBodyNode = null;
        markParentRenderGroupDirty(card);
        const prev = card.removeChildren();
        for (const child of prev) {
            safeDestroyPixiChild(child, { children: true });
        }
    };

    const getLiveNodeBounds = (node: Graphics | null): PixiCoachRect | null => {
        if (destroyed || !container.visible || !node || node.destroyed) return null;
        try {
            const b = node.getBounds();
            if (
                !Number.isFinite(b.minX) ||
                !Number.isFinite(b.minY) ||
                !Number.isFinite(b.maxX) ||
                !Number.isFinite(b.maxY)
            ) {
                return null;
            }
            const refParent = container.parent ?? app.stage;
            if (refParent && refParent !== app.stage && typeof refParent.toLocal === 'function') {
                const p0 = refParent.toLocal({ x: b.minX, y: b.minY });
                const p1 = refParent.toLocal({ x: b.maxX, y: b.maxY });
                const x = Math.min(p0.x, p1.x);
                const y = Math.min(p0.y, p1.y);
                const width = Math.abs(p1.x - p0.x);
                const height = Math.abs(p1.y - p0.y);
                if (width <= 0 || height <= 0) return null;
                return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
            }
            const width = b.width;
            const height = b.height;
            if (width <= 0 || height <= 0) return null;
            return { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(width), height: Math.round(height) };
        } catch {
            return null;
        }
    };

    const renderLayoutInner = () => {
        if (destroyed || !currentConfig || container.destroyed) return;

        const sw = Math.max(1, app.screen.width || window.innerWidth || 360);
        const sh = Math.max(1, app.screen.height || window.innerHeight || 640);
        const isLandscape = sw >= sh;
        const compactLandscape = isLandscape && sh < 480;
        const rtl = Boolean(currentConfig.rtl);
        const textAlign: TextStyleAlign = 'center';
        const isRichModal = Boolean(currentConfig.renderBody || currentConfig.showCloseButton || currentConfig.wide);
        const uiScaleActive = isDevUiScaleEffectivelyActive();
        const recMode = getDevRecordingMode();
        const canvasRes = resolvePixiCanvasResolution(app, recMode.active, recMode.resolution);
        const uiScaleSetting = getDevUiScaleSetting();

        // Redraw full-screen backdrop
        backdrop.clear();
        backdrop.rect(0, 0, sw, sh).fill({ color: 0x02070a, alpha: currentConfig.backdropAlpha ?? 0.86 });
        backdrop.hitArea = new Rectangle(0, 0, sw, sh);

        clearCardChildren();

        // Compute baseline card dimensions & scale (preserved 100% verbatim for normal gameplay)
        const horizMargin = isRichModal ? (isLandscape ? 32 : 18) : (isLandscape ? 48 : 24);
        const defaultMaxW = currentConfig.wide ? (isLandscape ? 720 : 460) : (isLandscape ? 500 : 440);
        const baseCardW = Math.max(264, Math.min(currentConfig.maxWidth ?? defaultMaxW, sw - horizMargin));
        const rawScale = isLandscape
            ? Math.min(sh / (isRichModal ? 500 : 540), sw / 820)
            : Math.min(sw / 400, sh / (isRichModal ? 720 : 700));
        const baseScale = Math.max(compactLandscape && isRichModal ? 0.74 : 0.78, Math.min(isRichModal ? 1.08 : 1.12, rawScale));

        const rawBottomReserve =
            typeof currentConfig.getBottomReservePx === 'function'
                ? currentConfig.getBottomReservePx()
                : (currentConfig.bottomReservePx ?? 0);
        const bottomReserve = Math.max(0, Math.min(sh * 0.56, rawBottomReserve));
        const hasBottomReserve = bottomReserve > 0;
        const availViewportH = Math.max(hasBottomReserve ? 120 : 200, sh - bottomReserve);

        const surfaceKind: DevUiScaleSurfaceKind =
            currentConfig.minCardHeightRatio && currentConfig.minCardHeightRatio >= 0.78
                ? 'settings_tour'
                : isRichModal
                ? 'rich_modal'
                : 'small_popup';

        const resolvedUi = computeTargetUiScale({
            active: uiScaleActive,
            setting: uiScaleSetting,
            normalScale: baseScale,
            sw,
            sh,
            resolution: canvasRes,
            baseBodyFont: isRichModal ? 12 : 14,
            baseTitleFont: isRichModal ? 16 : 22,
            baseButtonH: isRichModal ? 40 : 52,
            maxAutoScale: isRichModal ? 2.4 : 2.6,
        });
        const mins = resolvedUi.mins;
        const maxAllowedW = uiScaleActive ? Math.max(264, mins.maxCardW) : baseCardW;
        const maxAllowedH = uiScaleActive
            ? Math.max(hasBottomReserve ? 110 : 170, Math.min(mins.maxCardH, availViewportH - 12))
            : Math.max(hasBottomReserve ? 120 : 200, Math.min(isLandscape ? 610 : 720, availViewportH - (compactLandscape ? 12 : 20)));

        const buildChromeAndButtons = (
            scale: number,
            cardW: number,
            extraPadY: number,
            callRenderBody: boolean,
        ) => {
            const shrinkRatio =
                uiScaleActive && resolvedUi.scale > 0
                    ? Math.min(1, scale / resolvedUi.scale)
                    : 1;
            const effMinBodyPx = uiScaleActive ? Math.max(10, Math.round(mins.minBodyPx * shrinkRatio)) : 0;
            const effMinTitlePx = uiScaleActive ? Math.max(12, Math.round(mins.minTitlePx * shrinkRatio)) : 0;
            const effMinButtonH = uiScaleActive ? Math.max(24, Math.round(mins.minButtonH * shrinkRatio)) : 0;

            const padX = Math.round((isRichModal ? (compactLandscape ? 14 : 18) : 22) * scale);
            const basePadY = Math.round((isRichModal ? (compactLandscape ? 10 : 14) : 20) * scale);
            const padY = basePadY + Math.round(extraPadY * 0.4);
            const gapBoost = Math.round(extraPadY * 0.14);
            const innerW = Math.max(196, cardW - padX * 2);

            const elements: Container[] = [];
            let cursorY = padY;
            let localCountdownNode: Text | null = null;
            let localCountdownWrapW = 300;
            let localPreservedBodyNode: Container | null = null;

            if (currentConfig!.showCloseButton || currentConfig!.renderBody) {
                const btnGap = Math.round(6 * scale);
                const closeSize = Math.max(
                    compactLandscape ? 28 : 32,
                    Math.round(32 * scale),
                    uiScaleActive ? Math.round(effMinButtonH * 0.92) : 0,
                );
                const closeBtn = new Container();
                closeBtn.eventMode = 'static';
                closeBtn.cursor = 'pointer';
                closeBtn.hitArea = new Rectangle(-4, -4, closeSize + 8, closeSize + 8);
                const closeBg = new Graphics();
                const closeTxt = new Text({
                    text: '✕',
                    style: {
                        fontFamily: POPUP_FONT_FAMILY,
                        fontSize: Math.max(uiScaleActive ? effMinBodyPx : 0, Math.round(14 * scale)),
                        fontWeight: '900',
                        fill: 0xf8fafc,
                        align: 'center',
                    },
                });
                closeTxt.anchor.set(0.5);
                closeTxt.position.set(closeSize / 2, closeSize / 2);
                closeTxt.eventMode = 'none';
                const drawClose = (hover: boolean) => {
                    closeBg.clear();
                    closeBg.roundRect(0, 0, closeSize, closeSize, closeSize / 2).fill({
                        color: hover ? 0xfc734d : 0x081f30,
                        alpha: 0.96,
                    });
                    closeBg.roundRect(0, 0, closeSize, closeSize, closeSize / 2).stroke({
                        color: hover ? 0xfc734d : 0x0297de,
                        width: Math.max(1.4, 1.4 * Math.max(1, scale)),
                        alpha: hover ? 0.95 : 0.5,
                    });
                    closeTxt.style.fill = hover ? 0x02070a : 0xf8fafc;
                };
                drawClose(false);
                closeBtn.addChild(closeBg, closeTxt);
                closeBtn.on('pointerover', () => { drawClose(true); requestRender(); });
                closeBtn.on('pointerout', () => { drawClose(false); requestRender(); });
                closeBtn.on('pointerdown', (e) => e.stopPropagation());
                closeBtn.on('pointertap', (e) => {
                    e.stopPropagation();
                    if (currentConfig?.onClose) currentConfig.onClose();
                    else currentConfig?.onBackdropTap?.();
                });

                let resumeBtn: Container | null = null;
                let resumeW = 0;
                if (currentConfig!.autoPlayPaused && currentConfig!.onResumeAutoPlay) {
                    const resLabel = formatBidiText(currentConfig!.resumeLabel || '▶ Resume', rtl);
                    const resText = new Text({
                        text: resLabel,
                        style: {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.max(uiScaleActive ? Math.round(effMinBodyPx * 0.9) : 0, Math.round(11.5 * scale)),
                            fontWeight: '900',
                            fill: 0x02070a,
                            align: 'center',
                        },
                    });
                    resumeW = Math.max(Math.round(74 * scale), Math.ceil(resText.width) + Math.round(20 * scale));
                    resumeBtn = new Container();
                    resumeBtn.eventMode = 'static';
                    resumeBtn.cursor = 'pointer';
                    resumeBtn.hitArea = new Rectangle(0, 0, resumeW, closeSize);
                    const resBg = new Graphics();
                    const drawRes = (hover: boolean) => {
                        resBg.clear();
                        resBg.roundRect(0, 0, resumeW, closeSize, closeSize / 2).fill({
                            color: hover ? 0x4ade80 : 0x00ff66,
                            alpha: 0.98,
                        });
                        resBg.roundRect(0, 0, resumeW, closeSize, closeSize / 2).stroke({
                            color: 0xffffff,
                            width: 1.4,
                            alpha: hover ? 0.9 : 0.45,
                        });
                    };
                    drawRes(false);
                    resText.anchor.set(0.5);
                    resText.position.set(resumeW / 2, closeSize / 2);
                    resText.eventMode = 'none';
                    resumeBtn.addChild(resBg, resText);
                    resumeBtn.on('pointerover', () => { drawRes(true); requestRender(); });
                    resumeBtn.on('pointerout', () => { drawRes(false); requestRender(); });
                    resumeBtn.on('pointerdown', (e) => e.stopPropagation());
                    resumeBtn.on('pointertap', (e) => {
                        e.stopPropagation();
                        currentConfig?.onResumeAutoPlay?.();
                    });
                }

                let headerActionBtn: Container | null = null;
                let headerActionW = 0;
                if (currentConfig!.headerAction) {
                    const ha = currentConfig!.headerAction;
                    const haTxt = createPopupText(
                        ha.icon ? (rtl ? `${ha.label} ${ha.icon}` : `${ha.icon} ${ha.label}`) : ha.label,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.max(uiScaleActive ? Math.round(effMinBodyPx * 0.9) : 0, Math.round(11 * scale)),
                            fontWeight: '900',
                            fill: 0x38bdf8,
                            align: 'center',
                        },
                        rtl,
                    );
                    headerActionW = Math.max(Math.round(82 * scale), Math.ceil(haTxt.width) + Math.round(18 * scale));
                    headerActionBtn = new Container();
                    if (ha.id) {
                        headerActionBtn.label = ha.id;
                    }
                    headerActionBtn.eventMode = 'static';
                    headerActionBtn.cursor = 'pointer';
                    headerActionBtn.hitArea = new Rectangle(-3, -4, headerActionW + 6, closeSize + 8);
                    const haBg = new Graphics();
                    const drawHa = (hover: boolean, press: boolean) => {
                        if (haBg.destroyed) return;
                        haBg.clear();
                        haBg.roundRect(0, 0, headerActionW, closeSize, Math.round(10 * scale)).fill({
                            color: press ? 0x05121d : hover ? 0x0f3450 : 0x081f30,
                            alpha: 0.96,
                        });
                        haBg.roundRect(0, 0, headerActionW, closeSize, Math.round(10 * scale)).stroke({
                            color: hover ? 0xffb703 : 0x0297de,
                            width: 1.4,
                            alpha: hover ? 0.95 : 0.6,
                        });
                        haTxt.style.fill = hover ? 0xf8fafc : 0x38bdf8;
                    };
                    drawHa(false, false);
                    haTxt.anchor.set(0.5);
                    haTxt.position.set(headerActionW / 2, closeSize / 2);
                    haTxt.eventMode = 'none';
                    headerActionBtn.addChild(haBg, haTxt);
                    headerActionBtn.on('pointerover', () => { drawHa(true, false); requestRender(); });
                    headerActionBtn.on('pointerout', () => { drawHa(false, false); requestRender(); });
                    headerActionBtn.on('pointerdown', (e) => { e.stopPropagation(); drawHa(true, true); requestRender(); });
                    headerActionBtn.on('pointerup', (e) => { e.stopPropagation(); drawHa(true, false); requestRender(); });
                    headerActionBtn.on('pointerupoutside', () => { drawHa(false, false); requestRender(); });
                    headerActionBtn.on('pointertap', (e) => {
                        e.stopPropagation();
                        drawHa(false, false);
                        ha.onClick();
                    });
                }

                const endControlsW =
                    (currentConfig!.showCloseButton !== false ? closeSize : 0) +
                    (headerActionBtn ? headerActionW + btnGap : 0) +
                    (resumeBtn ? resumeW + btnGap : 0);
                const titleWrapW = Math.max(110, innerW - endControlsW - Math.round(10 * scale));
                const fullHeaderTitle = currentConfig!.icon ? `${currentConfig!.icon}  ${currentConfig!.title}` : currentConfig!.title;
                const headerTitle = createPopupText(
                    fullHeaderTitle,
                    {
                        fontFamily: POPUP_FONT_FAMILY,
                        fontSize: Math.max(uiScaleActive ? effMinTitlePx : 0, Math.round((compactLandscape ? 14 : 16) * scale)),
                        fontWeight: '900',
                        fill: currentConfig!.titleColor ?? 0xf8fafc,
                        align: rtl ? 'right' : 'left',
                        wordWrap: true,
                        wordWrapWidth: titleWrapW,
                        dropShadow: { color: 0x000000, alpha: 0.45, distance: 1.5, blur: 3, angle: Math.PI / 2 },
                    },
                    rtl,
                );
                headerTitle.eventMode = 'none';

                const headerH = Math.max(closeSize, Math.ceil(headerTitle.height));
                const btnTopY = cursorY + Math.round((headerH - closeSize) / 2);
                if (rtl) {
                    let rx = padX;
                    if (currentConfig!.showCloseButton !== false) {
                        closeBtn.position.set(rx, btnTopY);
                        elements.push(closeBtn);
                        rx += closeSize + btnGap;
                    }
                    if (headerActionBtn) {
                        headerActionBtn.position.set(rx, btnTopY);
                        elements.push(headerActionBtn);
                        rx += headerActionW + btnGap;
                    }
                    if (resumeBtn) {
                        resumeBtn.position.set(rx, btnTopY);
                        elements.push(resumeBtn);
                    }
                    headerTitle.anchor.set(1, 0.5);
                    headerTitle.position.set(cardW - padX, cursorY + headerH / 2);
                } else {
                    headerTitle.anchor.set(0, 0.5);
                    headerTitle.position.set(padX, cursorY + headerH / 2);
                    let lx = cardW - padX;
                    if (currentConfig!.showCloseButton !== false) {
                        lx -= closeSize;
                        closeBtn.position.set(lx, btnTopY);
                        elements.push(closeBtn);
                        lx -= btnGap;
                    }
                    if (headerActionBtn) {
                        lx -= headerActionW;
                        headerActionBtn.position.set(lx, btnTopY);
                        elements.push(headerActionBtn);
                        lx -= btnGap;
                    }
                    if (resumeBtn) {
                        lx -= resumeW;
                        resumeBtn.position.set(lx, btnTopY);
                        elements.push(resumeBtn);
                    }
                }
                elements.push(headerTitle);
                cursorY += headerH + Math.round((compactLandscape ? 6 : 9) * scale);

                const divider = new Graphics();
                divider.rect(padX, cursorY, innerW, 1).fill({ color: 0x0297de, alpha: 0.28 });
                divider.eventMode = 'none';
                elements.push(divider);
                cursorY += Math.round((compactLandscape ? 7 : 10) * scale);
            } else {
                // 1. Optional icon
                if (currentConfig!.icon) {
                    const iconText = new Text({
                        text: currentConfig!.icon,
                        style: {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(34 * scale),
                            align: 'center',
                            fill: 0xffffff,
                        },
                    });
                    iconText.anchor.set(0.5, 0);
                    iconText.position.set(cardW / 2, cursorY);
                    iconText.eventMode = 'none';
                    elements.push(iconText);
                    cursorY += Math.ceil(iconText.height) + Math.round(8 * scale) + Math.round(gapBoost * 0.4);
                }

                // 2. Title
                const titleText = createPopupText(
                    currentConfig!.title,
                    {
                        fontFamily: POPUP_FONT_FAMILY,
                        fontSize: Math.max(uiScaleActive ? effMinTitlePx : 0, Math.round(22 * scale)),
                        fontWeight: '900',
                        fill: currentConfig!.titleColor ?? 0xf8fafc,
                        align: textAlign,
                        wordWrap: true,
                        wordWrapWidth: innerW,
                        letterSpacing: rtl ? 0 : 0.5,
                        dropShadow: {
                            color: 0x000000,
                            alpha: 0.55,
                            distance: 2,
                            blur: 4,
                            angle: Math.PI / 2,
                        },
                    },
                    rtl,
                );
                titleText.anchor.set(0.5, 0);
                titleText.position.set(cardW / 2, cursorY);
                titleText.eventMode = 'none';
                elements.push(titleText);
                cursorY += Math.ceil(titleText.height);
            }

            // 3. Optional status pill badge
            if (currentConfig!.badgeText) {
                cursorY += Math.round(9 * scale);
                const badgeColor = currentConfig!.badgeColor ?? 0x00ff66;
                const badgeText = createPopupText(
                    currentConfig!.badgeText,
                    {
                        fontFamily: POPUP_FONT_FAMILY,
                        fontSize: Math.max(uiScaleActive ? Math.max(11, Math.round(effMinBodyPx * 0.86)) : 0, Math.round(12 * scale)),
                        fontWeight: '900',
                        fill: badgeColor,
                        align: 'center',
                        wordWrap: true,
                        wordWrapWidth: Math.max(120, innerW - 28),
                    },
                    rtl,
                );
                const badgeW = Math.min(innerW, Math.ceil(badgeText.width) + 26);
                const badgeH = Math.max(24, Math.ceil(badgeText.height) + 10);
                const badgeC = new Container();
                badgeC.position.set(Math.round((cardW - badgeW) / 2), cursorY);
                badgeC.eventMode = 'none';
                const badgeBg = new Graphics();
                badgeBg.roundRect(0, 0, badgeW, badgeH, badgeH / 2).fill({ color: 0x05121d, alpha: 0.98 });
                badgeBg.roundRect(0, 0, badgeW, badgeH, badgeH / 2).stroke({ color: badgeColor, width: 1.5, alpha: 0.65 });
                badgeText.anchor.set(0.5);
                badgeText.position.set(badgeW / 2, badgeH / 2);
                badgeC.addChild(badgeBg, badgeText);
                elements.push(badgeC);
                cursorY += badgeH;
            }

            // 4. Optional bold subtitle
            if (currentConfig!.subtitle) {
                cursorY += Math.round(10 * scale) + Math.round(gapBoost * 0.4);
                const subFontSize = Math.max(uiScaleActive ? effMinBodyPx + 1 : 0, Math.round(16 * scale));
                const subText = createPopupText(
                    currentConfig!.subtitle,
                    {
                        fontFamily: POPUP_FONT_FAMILY,
                        fontSize: subFontSize,
                        fontWeight: '800',
                        fill: 0xf8fafc,
                        align: textAlign,
                        lineHeight: Math.round(subFontSize * 1.38),
                        wordWrap: true,
                        wordWrapWidth: innerW,
                    },
                    rtl,
                );
                subText.anchor.set(0.5, 0);
                subText.position.set(cardW / 2, cursorY);
                subText.eventMode = 'none';
                elements.push(subText);
                cursorY += Math.ceil(subText.height);
            }

            // 5. Optional body text
            if (currentConfig!.body) {
                cursorY += Math.round((currentConfig!.subtitle ? 6 : 9) * scale) + Math.round(gapBoost * 0.4);
                const bodyFontSize = Math.max(uiScaleActive ? effMinBodyPx : 0, Math.round(14 * scale));
                const bodyText = createPopupText(
                    currentConfig!.body,
                    {
                        fontFamily: POPUP_FONT_FAMILY,
                        fontSize: bodyFontSize,
                        fontWeight: '600',
                        fill: 0xdbeafe,
                        align: textAlign,
                        lineHeight: Math.round(bodyFontSize * 1.45),
                        wordWrap: true,
                        wordWrapWidth: innerW,
                    },
                    rtl,
                );
                bodyText.anchor.set(0.5, 0);
                bodyText.position.set(cardW / 2, cursorY);
                bodyText.eventMode = 'none';
                elements.push(bodyText);
                cursorY += Math.ceil(bodyText.height);
            }

            // 6. Optional live countdown line
            if (currentConfig!.countdownText) {
                cursorY += Math.round(9 * scale);
                const cdFontSize = Math.max(uiScaleActive ? effMinBodyPx : 0, Math.round(13.5 * scale));
                const cdText = createPopupText(
                    currentConfig!.countdownText,
                    {
                        fontFamily: rtl ? POPUP_FONT_FAMILY : POPUP_MONO_FAMILY,
                        fontSize: cdFontSize,
                        fontWeight: '800',
                        fill: 0xffb703,
                        align: 'center',
                        wordWrap: true,
                        wordWrapWidth: innerW,
                    },
                    rtl,
                );
                cdText.anchor.set(0.5, 0);
                cdText.position.set(cardW / 2, cursorY);
                cdText.eventMode = 'none';
                localCountdownNode = cdText;
                localCountdownWrapW = innerW;
                elements.push(cdText);
                cursorY += Math.ceil(cdText.height);
            }

            // 7. Prepare Footer Buttons upfront so renderBody receives exact remaining viewport height
            const buttons = currentConfig!.buttons;
            const btnGap = Math.round((isRichModal ? 8 : 11) * scale) + Math.round(gapBoost * 0.35);
            const btnTopGap = buttons.length > 0 ? Math.round((isRichModal ? (compactLandscape ? 8 : 11) : 18) * scale) + Math.round(gapBoost * 0.5) : 0;
            const layoutPref = currentConfig!.buttonLayout ?? 'vertical';
            const isHorizontal =
                (layoutPref === 'horizontal' || layoutPref === 'responsive') &&
                buttons.length > 1 &&
                innerW >= buttons.length * Math.round(136 * Math.max(1, scale * 0.85));

            const orderedButtons = isHorizontal && rtl ? [...buttons].reverse() : buttons;
            const colW = isHorizontal && orderedButtons.length > 0
                ? (innerW - btnGap * (orderedButtons.length - 1)) / orderedButtons.length
                : innerW;
            const btnW = Math.round(colW);
            const btnPadX = Math.round(10 * scale);
            const iconGap = Math.round(6 * scale);
            const textWrapW = Math.max(76, btnW - btnPadX * 2);

            const preparedButtons = orderedButtons.map((btn) => {
                const palette = getButtonPalette(btn.variant);
                const baseLabelFontSize = Math.max(
                    uiScaleActive ? effMinBodyPx : 0,
                    Math.round((isRichModal ? (compactLandscape ? 13 : 14) : btn.variant === 'primary' ? 16 : 15) * scale),
                );

                let iconNode: Text | null = null;
                let iconW = 0;
                if (btn.icon) {
                    iconNode = new Text({
                        text: btn.icon,
                        style: {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(baseLabelFontSize * 0.96),
                            align: 'center',
                            fill: palette.text,
                        },
                    });
                    iconNode.anchor.set(0.5);
                    iconNode.eventMode = 'none';
                    iconW = Math.ceil(iconNode.width);
                }

                const maxLabelW = Math.max(
                    64,
                    btnW - btnPadX * 2 - (iconNode ? iconW + iconGap : 0),
                );

                let chosenFontSize = baseLabelFontSize;
                const minFontSize = uiScaleActive
                    ? Math.max(effMinBodyPx, Math.round(baseLabelFontSize * 0.78))
                    : Math.max(10.5, Math.round(baseLabelFontSize * 0.72));
                const cleanLabel = formatBidiText(btn.label, rtl);
                const useRtlLabel = shouldApplyRtlBidi(btn.label, rtl);
                const measureSingleLineW = (fontSz: number): number => {
                    try {
                        return CanvasTextMetrics.measureText(
                            cleanLabel,
                            new TextStyle({
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: fontSz,
                                fontWeight: '900',
                                align: 'center',
                                wordWrap: false,
                                ...(useRtlLabel ? { letterSpacing: 0 } : {}),
                            }),
                        ).width;
                    } catch {
                        return cleanLabel.length * fontSz * 0.56;
                    }
                };
                while (measureSingleLineW(chosenFontSize) > maxLabelW && chosenFontSize > minFontSize) {
                    chosenFontSize -= 1;
                }
                const fitsSingleLine = measureSingleLineW(chosenFontSize) <= maxLabelW;

                const labelText = fitsSingleLine
                    ? new Text({
                          text: cleanLabel,
                          style: {
                              fontFamily: POPUP_FONT_FAMILY,
                              fontSize: chosenFontSize,
                              fontWeight: '900',
                              fill: palette.text,
                              align: 'center',
                              wordWrap: false,
                              ...(shouldApplyRtlBidi(btn.label, rtl) ? { letterSpacing: 0 } : {}),
                          },
                      })
                    : createPopupText(
                          btn.label,
                          {
                              fontFamily: POPUP_FONT_FAMILY,
                              fontSize: chosenFontSize,
                              fontWeight: '900',
                              fill: palette.text,
                              align: 'center',
                              wordWrap: true,
                              wordWrapWidth: maxLabelW,
                          },
                          rtl,
                      );
                labelText.anchor.set(0.5);
                labelText.eventMode = 'none';

                let subText: Text | null = null;
                if (btn.sublabel) {
                    subText = createPopupText(
                        btn.sublabel,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.max(uiScaleActive ? Math.max(10, Math.round(effMinBodyPx * 0.85)) : 0, Math.round(11.5 * scale)),
                            fontWeight: '700',
                            fill: palette.subtext,
                            align: 'center',
                            wordWrap: true,
                            wordWrapWidth: textWrapW,
                        },
                        rtl,
                    );
                    subText.anchor.set(0.5);
                    subText.eventMode = 'none';
                }

                const primaryRowH = Math.max(
                    Math.ceil(labelText.height),
                    iconNode ? Math.ceil(iconNode.height) : 0,
                );
                const baseMinH = btn.sublabel ? 60 : (isRichModal ? (compactLandscape ? 36 : 42) : 52);
                const contentH = subText
                    ? Math.ceil(primaryRowH + subText.height + 22)
                    : Math.ceil(primaryRowH + (isRichModal ? 14 : 20));
                const neededH = Math.max(effMinButtonH, baseMinH, Math.round(baseMinH * scale), contentH);

                return { btn, palette, iconNode, iconW, labelText, primaryRowH, subText, neededH };
            });

            const sharedHorizontalH = isHorizontal && preparedButtons.length > 0
                ? Math.max(...preparedButtons.map((item) => item.neededH))
                : 0;
            const buttonsBlockH = preparedButtons.length === 0
                ? 0
                : isHorizontal
                ? sharedHorizontalH
                : preparedButtons.reduce((acc, item, i) => acc + item.neededH + (i < preparedButtons.length - 1 ? btnGap : 0), 0);

            const overlayHost = new Container();
            overlayHost.position.set(padX, cursorY);

            const preBodyCursorY = cursorY;
            if (callRenderBody && currentConfig!.renderBody) {
                const targetMaxCardH = uiScaleActive
                    ? maxAllowedH
                    : Math.max(200, Math.min(isLandscape ? 610 : 720, availViewportH - (compactLandscape ? 12 : 20)));
                const maxBodyH = Math.max(72, targetMaxCardH - cursorY - btnTopGap - buttonsBlockH - padY);
                const bodyRes = currentConfig!.renderBody({
                    innerW,
                    maxBodyH,
                    scale,
                    rtl,
                    compactLandscape,
                    requestRender,
                    overlayLayer: overlayHost,
                });
                if (bodyRes) {
                    bodyRes.node.position.set(padX, cursorY);
                    if (bodyRes.preserveAcrossRebuild) {
                        localPreservedBodyNode = bodyRes.node;
                    }
                    elements.push(bodyRes.node);
                    const minRichBodyRatioH =
                        uiScaleActive && currentConfig!.minCardHeightRatio
                            ? Math.max(0, Math.round(sh * currentConfig!.minCardHeightRatio) - cursorY - btnTopGap - buttonsBlockH - padY)
                            : 0;
                    const clampedBodyH = Math.max(0, Math.min(maxBodyH, Math.ceil(bodyRes.height)));
                    cursorY += Math.max(clampedBodyH, Math.min(maxBodyH, minRichBodyRatioH));
                }
            }

            const localButtonBgNodes: Array<{ id: string; node: Graphics }> = [];

            if (preparedButtons.length > 0) {
                cursorY += btnTopGap;

                preparedButtons.forEach(({ btn, palette, iconNode, iconW, labelText, primaryRowH, subText, neededH }, idx) => {
                    const btnH = isHorizontal ? sharedHorizontalH : neededH;
                    const btnX = Math.round(isHorizontal ? padX + idx * (colW + btnGap) : padX);
                    const btnY = Math.round(cursorY);

                    const btnC = new Container();
                    btnC.label = `popup_btn_${btn.id}`;
                    btnC.position.set(btnX, btnY);
                    btnC.eventMode = 'static';
                    btnC.cursor = 'pointer';
                    btnC.hitArea = new Rectangle(0, 0, btnW, btnH);

                    const btnBg = new Graphics();
                    btnBg.label = `popup_btn_bg_${btn.id}`;
                    let btnVisualState: 'idle' | 'hover' | 'press' | 'up' | '' = '';
                    const drawBtnBg = (state: 'idle' | 'hover' | 'press' | 'up', fillColor: number, highlightAlpha: number) => {
                        if (btnVisualState === state || btnBg.destroyed) return;
                        btnVisualState = state;
                        btnBg.clear();
                        btnBg.roundRect(0, 0, btnW, btnH, Math.round(16 * Math.min(1.5, Math.max(1, scale)))).fill({ color: fillColor, alpha: 0.98 });
                        btnBg.roundRect(0, 0, btnW, btnH, Math.round(16 * Math.min(1.5, Math.max(1, scale)))).stroke({ color: palette.border, width: 2, alpha: 0.92 });
                        if (highlightAlpha > 0) {
                            btnBg.roundRect(4, 2, Math.max(8, btnW - 8), Math.max(4, btnH * 0.36), 12).fill({
                                color: 0xffffff,
                                alpha: highlightAlpha,
                            });
                        }
                    };
                    drawBtnBg('idle', palette.fill, 0.12);
                    btnC.addChild(btnBg);
                    localButtonBgNodes.push({ id: btn.id, node: btnBg });

                    const primaryCenterY = subText
                        ? (btnH - (primaryRowH + subText.height + 4)) / 2 + primaryRowH / 2
                        : btnH / 2;

                    if (iconNode) {
                        const labelW = Math.ceil(labelText.width);
                        const totalRowW = iconW + iconGap + labelW;
                        const startRowX = (btnW - totalRowW) / 2;
                        if (rtl) {
                            labelText.position.set(startRowX + labelW / 2, primaryCenterY);
                            iconNode.position.set(startRowX + labelW + iconGap + iconW / 2, primaryCenterY);
                        } else {
                            iconNode.position.set(startRowX + iconW / 2, primaryCenterY);
                            labelText.position.set(startRowX + iconW + iconGap + labelW / 2, primaryCenterY);
                        }
                        btnC.addChild(iconNode, labelText);
                    } else {
                        labelText.position.set(btnW / 2, primaryCenterY);
                        btnC.addChild(labelText);
                    }

                    if (subText) {
                        const topY = (btnH - (primaryRowH + subText.height + 4)) / 2;
                        subText.position.set(btnW / 2, topY + primaryRowH + 4 + subText.height / 2);
                        btnC.addChild(subText);
                    }

                    let pressed = false;
                    btnC.on('pointerover', () => {
                        if (!pressed) {
                            drawBtnBg('hover', palette.hoverFill, 0.2);
                            requestRender();
                        }
                    });
                    btnC.on('pointerout', () => {
                        pressed = false;
                        btnC.scale.set(1);
                        btnC.position.set(btnX, btnY);
                        drawBtnBg('idle', palette.fill, 0.12);
                        requestRender();
                    });
                    btnC.on('pointerdown', (e) => {
                        e.stopPropagation();
                        pressed = true;
                        drawBtnBg('press', palette.pressFill, 0.06);
                        btnC.scale.set(0.97);
                        btnC.position.set(btnX + btnW * 0.015, btnY + btnH * 0.015);
                        requestRender();
                    });
                    btnC.on('pointerup', (e) => {
                        e.stopPropagation();
                        if (!pressed) return;
                        pressed = false;
                        btnC.scale.set(1);
                        btnC.position.set(btnX, btnY);
                        drawBtnBg('up', palette.hoverFill, 0.16);
                        requestRender();
                    });
                    btnC.on('pointerupoutside', () => {
                        pressed = false;
                        btnC.scale.set(1);
                        btnC.position.set(btnX, btnY);
                        drawBtnBg('idle', palette.fill, 0.12);
                        requestRender();
                    });
                    btnC.on('pointertap', (e) => {
                        e.stopPropagation();
                        pressed = false;
                        btnC.scale.set(1);
                        btnC.position.set(btnX, btnY);
                        drawBtnBg('idle', palette.fill, 0.12);
                        btn.onClick();
                    });

                    elements.push(btnC);

                    if (!isHorizontal) {
                        cursorY += btnH + (idx < preparedButtons.length - 1 ? btnGap : 0);
                    }
                });

                if (isHorizontal) {
                    cursorY += sharedHorizontalH;
                }
            }

            const totalCardH = cursorY + padY;
            const chromeOverheadH = preBodyCursorY + btnTopGap + buttonsBlockH + padY;

            return {
                scale,
                cardW,
                cardH: totalCardH,
                chromeOverheadH,
                elements,
                overlayHost,
                countdownNode: localCountdownNode,
                countdownWrapW: localCountdownWrapW,
                preservedBodyNode: localPreservedBodyNode,
                buttonBgNodes: localButtonBgNodes,
            };
        };

        const computeScaledCardW = (candScale: number): number => {
            if (!uiScaleActive) return baseCardW;
            const desiredBase = currentConfig!.maxWidth ?? defaultMaxW;
            const minRatioW = currentConfig!.minCardWidthRatio ? Math.round(sw * currentConfig!.minCardWidthRatio) : 0;
            const ratioFromBase = baseScale > 0 ? candScale / baseScale : candScale;
            const scaledW = Math.round(desiredBase * Math.max(1, ratioFromBase));
            return Math.max(264, Math.min(maxAllowedW, Math.max(minRatioW, scaledW)));
        };

        let chosen = null as ReturnType<typeof buildChromeAndButtons> | null;

        if (!uiScaleActive) {
            chosen = buildChromeAndButtons(baseScale, baseCardW, 0, true);
        } else if (isRichModal) {
            const minRichBodyH = compactLandscape ? 86 : 112;
            const factors = [1, 0.94, 0.88, 0.82, 0.76, 0.70, 0.64, 0.58, 0.52, 0.46, 0.40, 0.34];
            let chosenScale = baseScale;
            let chosenW = computeScaledCardW(baseScale);
            for (const f of factors) {
                const candScale = Math.max(compactLandscape ? 0.58 : 0.64, Math.round(resolvedUi.scale * f * 100) / 100);
                const candW = computeScaledCardW(candScale);
                const probe = buildChromeAndButtons(candScale, candW, 0, false);
                for (const c of probe.elements) safeDestroyPixiChild(c, { children: true });
                safeDestroyPixiChild(probe.overlayHost, { children: true });
                if (probe.chromeOverheadH + minRichBodyH <= maxAllowedH || f === factors[factors.length - 1]) {
                    chosenScale = candScale;
                    chosenW = candW;
                    break;
                }
            }
            chosen = buildChromeAndButtons(chosenScale, chosenW, 0, true);
        } else {
            // Small popup: enforce 92% width/height ceiling, and for Auto aim for ~55-70% of canvas height cleanly
            const minSmallTargetH = Math.min(maxAllowedH, Math.round(sh * 0.56));
            const maxSmallTargetH = Math.min(maxAllowedH, Math.round(sh * 0.70));
            const destroyTrial = (t: ReturnType<typeof buildChromeAndButtons>) => {
                for (const c of t.elements) safeDestroyPixiChild(c, { children: true });
                safeDestroyPixiChild(t.overlayHost, { children: true });
            };

            let pickedScale = resolvedUi.scale;
            let pickedW = computeScaledCardW(pickedScale);
            let trial = buildChromeAndButtons(pickedScale, pickedW, 0, false);

            // Step down cleanly (after allowing cardW to grow up to 92% width) if overflowing viewport height
            if (trial.cardH > maxAllowedH) {
                const widenTrial = buildChromeAndButtons(pickedScale, maxAllowedW, 0, false);
                if (widenTrial.cardH <= maxAllowedH) {
                    destroyTrial(trial);
                    trial = widenTrial;
                    pickedW = maxAllowedW;
                } else {
                    destroyTrial(widenTrial);
                    const stepFactors = hasBottomReserve
                        ? [0.92, 0.84, 0.76, 0.68, 0.60, 0.52, 0.46, 0.40, 0.34]
                        : [0.94, 0.88, 0.82, 0.76, 0.70, 0.64, 0.58, 0.52, 0.46, 0.40];
                    for (const f of stepFactors) {
                        const cs = Math.max(hasBottomReserve ? 0.42 : 0.55, Math.round(resolvedUi.scale * f * 100) / 100);
                        const cw = Math.max(pickedW, Math.min(maxAllowedW, computeScaledCardW(cs)));
                        const candidate = buildChromeAndButtons(cs, cw, 0, false);
                        destroyTrial(trial);
                        trial = candidate;
                        pickedScale = cs;
                        pickedW = cw;
                        if (trial.cardH <= maxAllowedH) {
                            break;
                        }
                    }
                }
            } else if (!hasBottomReserve && uiScaleSetting === 'auto' && trial.cardH < minSmallTargetH) {
                // Step scale up if still crisp and within 55-70% height & 92% width
                let bestScale = pickedScale;
                let bestW = pickedW;
                let bestTrial = trial;
                for (let sTry = Math.round((pickedScale + 0.12) * 100) / 100; sTry <= 2.6; sTry = Math.round((sTry + 0.12) * 100) / 100) {
                    const cw = computeScaledCardW(sTry);
                    const candidate = buildChromeAndButtons(sTry, cw, 0, false);
                    if (candidate.cardH <= maxSmallTargetH && cw <= maxAllowedW) {
                        destroyTrial(bestTrial);
                        bestTrial = candidate;
                        bestScale = sTry;
                        bestW = cw;
                        if (bestTrial.cardH >= minSmallTargetH) break;
                    } else {
                        destroyTrial(candidate);
                        break;
                    }
                }
                pickedScale = bestScale;
                pickedW = bestW;
                trial = bestTrial;
            }

            // If still under 55% height (e.g. a very compact 1-button alert), distribute breathing room cleanly
            if (!hasBottomReserve && trial.cardH < minSmallTargetH && minSmallTargetH <= maxAllowedH) {
                const deficit = minSmallTargetH - trial.cardH;
                const padded = buildChromeAndButtons(pickedScale, pickedW, Math.max(0, deficit), false);
                if (padded.cardH <= maxAllowedH) {
                    destroyTrial(trial);
                    trial = padded;
                } else {
                    destroyTrial(padded);
                }
            }

            chosen = trial;
        }

        const cardW = chosen.cardW;
        const cardH = chosen.cardH;
        countdownNode = chosen.countdownNode;
        countdownWrapW = chosen.countdownWrapW;
        preservedBodyNode = chosen.preservedBodyNode;

        // Card outer glow separated from body node so cardBg.getBounds() matches the exact card frame
        const cardBgGlow = new Graphics();
        cardBgGlow.label = 'popup_card_glow';
        cardBgGlow
            .roundRect(-4, -4, cardW + 8, cardH + 8, 28)
            .fill({ color: currentConfig.borderColor ?? 0x0297de, alpha: 0.16 });

        const cardBg = new Graphics();
        cardBg.label = 'popup_card_bg';
        cardBg.roundRect(0, 0, cardW, cardH, 24).fill({ color: 0x061522, alpha: 0.97 });
        cardBg
            .roundRect(0, 0, cardW, cardH, 24)
            .stroke({ color: currentConfig.borderColor ?? 0x0297de, width: 2, alpha: 0.78 });
        cardBg
            .roundRect(12, 3, Math.max(24, cardW - 24), 3, 2)
            .fill({ color: 0x38bdf8, alpha: 0.3 });

        card.hitArea = new Rectangle(0, 0, cardW, cardH);
        card.addChild(cardBgGlow, cardBg, ...chosen.elements, chosen.overlayHost);

        // When recording/Coach UI scale is active, keep card.scale.set(1) so text/graphics stay sharp!
        // Only shrink fitScale for bottom-reserved Demo popups if still taller than the reserved viewport band.
        const maxFitH = Math.max(hasBottomReserve ? 110 : 170, availViewportH - (hasBottomReserve ? 12 : 20));
        const fitScale =
            uiScaleActive && !hasBottomReserve
                ? 1
                : cardH > maxFitH
                ? maxFitH / cardH
                : 1;
        card.scale.set(fitScale);
        const cardPosX = Math.round((sw - cardW * fitScale) / 2);
        const cardPosY = Math.max(8, Math.round((availViewportH - cardH * fitScale) / 2));
        card.position.set(cardPosX, cardPosY);

        cardBodyNode = cardBg;
        buttonBgNodes.clear();
        for (const entry of chosen.buttonBgNodes) {
            buttonBgNodes.set(entry.id, entry.node);
        }

        if (uiScaleActive) {
            setDevEffectiveUiScale({
                setting: uiScaleSetting,
                scale: chosen.scale,
                active: true,
                surfaceKind,
            });
        }

        requestRender();
        currentConfig.onLayoutChange?.();
    };

    const renderLayout = () => {
        if (destroyed || !currentConfig || container.destroyed) return;
        runWithDevUiScaleFallback(
            'pixiPopup.renderLayout',
            renderLayoutInner,
            {
                stepId: currentConfig.title,
                language: currentConfig.rtl ? 'rtl' : undefined,
            },
            () => {
                clearCardChildren();
                requestRender();
            },
        );
    };

    return {
        container,
        show(config: PixiPopupConfig) {
            if (destroyed) return;
            currentConfig = config;
            container.visible = true;
            renderLayout();
        },
        updateCountdown(text: string) {
            if (destroyed || !currentConfig || !container.visible) return;
            currentConfig = { ...currentConfig, countdownText: text };
            if (countdownNode && !countdownNode.destroyed) {
                const resolved = wrapBidiTextForStyle(
                    text,
                    {
                        fontFamily: currentConfig.rtl ? POPUP_FONT_FAMILY : POPUP_MONO_FAMILY,
                        fontSize: countdownNode.style.fontSize,
                        fontWeight: '800',
                        align: 'center',
                        wordWrap: true,
                        wordWrapWidth: countdownWrapW || 300,
                    },
                    Boolean(currentConfig.rtl),
                );
                countdownNode.style.wordWrap = resolved.wordWrap;
                countdownNode.text = resolved.text;
                requestRender();
            } else {
                renderLayout();
            }
        },
        hide() {
            const prevCfg = currentConfig;
            if (destroyed || !container.visible) {
                currentConfig = null;
                prevCfg?.onHide?.();
                return;
            }
            currentConfig = null;
            container.visible = false;
            clearCardChildren();
            backdrop.clear();
            prevCfg?.onHide?.();
            requestRender();
        },
        resize() {
            if (destroyed || !container.visible || !currentConfig) return;
            renderLayout();
        },
        isVisible() {
            return !destroyed && container.visible;
        },
        getCardBounds() {
            return getLiveNodeBounds(cardBodyNode);
        },
        getButtonBounds(id: string) {
            return getLiveNodeBounds(buttonBgNodes.get(id) ?? null);
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            window.removeEventListener('keydown', onEscKeyDown);
            const prevCfg = currentConfig;
            currentConfig = null;
            clearCardChildren();
            prevCfg?.onHide?.();
            safeDestroyPixiChild(container, { children: true });
        },
    };
}

export interface PixiToastNoticeInput {
    id: number;
    kind: 'error' | 'warn' | 'info';
    message: string;
}

export interface PixiRivalryBannerInput {
    kind: 'dethrone_alert' | 'leader_hit' | 'grudge_hit';
    icon: string;
    title: string;
    message: string;
}

export interface PixiNoticesState {
    rtl: boolean;
    adBannerBottomPx: number | null;
    captureNotice: string | null;
    rivalryBanner: PixiRivalryBannerInput | null;
    toastNotice: PixiToastNoticeInput | null;
    offlineNotice: string | null;
}

export type PixiNoticeKind = 'capture' | 'rivalry' | 'toast' | 'offline';

export interface PixiNoticesController {
    readonly container: Container;
    update(state: PixiNoticesState): void;
    resize(): void;
    tick(nowMs: number): void;
    getNoticeBounds(kind: PixiNoticeKind): PixiCoachRect | null;
    destroy(): void;
}

function statesEqual(a: PixiNoticesState | null, b: PixiNoticesState): boolean {
    if (!a) return false;
    if (
        a.rtl !== b.rtl ||
        a.adBannerBottomPx !== b.adBannerBottomPx ||
        a.captureNotice !== b.captureNotice ||
        a.offlineNotice !== b.offlineNotice
    ) {
        return false;
    }
    const ra = a.rivalryBanner;
    const rb = b.rivalryBanner;
    if (Boolean(ra) !== Boolean(rb)) return false;
    if (ra && rb && (ra.kind !== rb.kind || ra.icon !== rb.icon || ra.title !== rb.title || ra.message !== rb.message)) {
        return false;
    }
    const ta = a.toastNotice;
    const tb = b.toastNotice;
    if (Boolean(ta) !== Boolean(tb)) return false;
    if (ta && tb && (ta.id !== tb.id || ta.kind !== tb.kind || ta.message !== tb.message)) {
        return false;
    }
    return true;
}

/**
 * Non-blocking Pixi v8 top-HUD notices & banners (Compulsory Capture, Rivalry, Toast, Offline/Reconnecting).
 * Uses `eventMode = 'none'` and `interactiveChildren = false` so board/dice/buttons below are never blocked.
 */
export function createPixiNotices(app: Application, parentLayer: Container): PixiNoticesController {
    const container = new Container();
    container.visible = false;
    container.eventMode = 'none';
    container.interactiveChildren = false;
    parentLayer.addChild(container);

    let currentState: PixiNoticesState | null = null;
    let captureIconNode: Text | null = null;
    let offlineContainerNode: Container | null = null;
    const noticeBounds: Record<PixiNoticeKind, PixiCoachRect | null> = {
        capture: null,
        rivalry: null,
        toast: null,
        offline: null,
    };
    let destroyed = false;

    const requestRender = () => {
        if (destroyed || container.destroyed) return;
        scheduleSafePixiRender(app);
    };

    const clearChildren = () => {
        captureIconNode = null;
        offlineContainerNode = null;
        noticeBounds.capture = null;
        noticeBounds.rivalry = null;
        noticeBounds.toast = null;
        noticeBounds.offline = null;
        markParentRenderGroupDirty(container);
        const prev = container.removeChildren();
        for (const child of prev) {
            safeDestroyPixiChild(child, { children: true });
        }
    };

    const buildPillBanner = (opts: {
        icon: string;
        text: string;
        fillColor: number;
        fillAlpha: number;
        borderColor: number;
        borderAlpha: number;
        textColor: number;
        glowColor: number;
        glowAlpha: number;
        maxWidth: number;
        rtl: boolean;
        scale: number;
        minBodyPx?: number;
        minButtonH?: number;
    }): { node: Container; w: number; h: number; iconNode: Text } => {
        const {
            icon,
            text,
            fillColor,
            fillAlpha,
            borderColor,
            borderAlpha,
            textColor,
            glowColor,
            glowAlpha,
            maxWidth,
            rtl,
            scale,
            minBodyPx = 0,
            minButtonH = 0,
        } = opts;

        const padX = Math.round(14 * scale);
        const padY = Math.round(7 * scale);
        const gap = Math.round(7 * scale);
        const iconSize = Math.max(minBodyPx, Math.round(14 * scale));
        const fontSize = Math.max(minBodyPx, Math.round(12.5 * scale));

        const iconNode = new Text({
            text: icon,
            style: {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: iconSize,
                align: 'center',
                fill: textColor,
            },
        });
        iconNode.anchor.set(0.5);
        iconNode.eventMode = 'none';

        const iconW = Math.ceil(iconNode.width);
        const wrapW = Math.max(120, maxWidth - padX * 2 - iconW - gap);

        const msgNode = createPopupText(
            text,
            {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize,
                fontWeight: '800',
                fill: textColor,
                align: 'center',
                lineHeight: Math.round(fontSize * 1.32),
                wordWrap: true,
                wordWrapWidth: wrapW,
            },
            rtl,
        );
        msgNode.anchor.set(0.5);
        msgNode.eventMode = 'none';

        const contentW = iconW + gap + Math.ceil(msgNode.width);
        const minPillW = minBodyPx > 0 ? Math.round(140 * scale) : 140;
        const cardW = Math.min(maxWidth, Math.max(minPillW, contentW + padX * 2));
        const contentH = Math.max(Math.ceil(iconNode.height), Math.ceil(msgNode.height));
        const cardH = Math.max(minButtonH, Math.round(30 * scale), contentH + padY * 2);
        const radius = msgNode.height > fontSize * 1.65 ? 16 : Math.round(cardH / 2);

        const node = new Container();
        node.eventMode = 'none';
        node.interactiveChildren = false;

        const bg = new Graphics();
        bg.eventMode = 'none';
        if (glowAlpha > 0) {
            bg.roundRect(-3, -3, cardW + 6, cardH + 6, radius + 3).fill({ color: glowColor, alpha: glowAlpha });
        }
        bg.roundRect(0, 0, cardW, cardH, radius).fill({ color: fillColor, alpha: fillAlpha });
        bg.roundRect(0, 0, cardW, cardH, radius).stroke({ color: borderColor, width: 1.6, alpha: borderAlpha });

        const startX = (cardW - contentW) / 2;
        const centerY = cardH / 2;
        if (rtl) {
            msgNode.position.set(startX + msgNode.width / 2, centerY);
            iconNode.position.set(startX + msgNode.width + gap + iconW / 2, centerY);
        } else {
            iconNode.position.set(startX + iconW / 2, centerY);
            msgNode.position.set(startX + iconW + gap + msgNode.width / 2, centerY);
        }

        node.addChild(bg, iconNode, msgNode);
        return { node, w: cardW, h: cardH, iconNode };
    };

    const buildRivalryCard = (opts: {
        banner: PixiRivalryBannerInput;
        maxWidth: number;
        rtl: boolean;
        scale: number;
        minBodyPx?: number;
        minTitlePx?: number;
    }): { node: Container; w: number; h: number } => {
        const { banner, maxWidth, rtl, scale, minBodyPx = 0, minTitlePx = 0 } = opts;
        const borderColor =
            banner.kind === 'dethrone_alert'
                ? 0xff1e42
                : banner.kind === 'leader_hit'
                ? 0xfc734d
                : 0xc026ff;
        const titleColor =
            banner.kind === 'dethrone_alert'
                ? 0xff8866
                : banner.kind === 'leader_hit'
                ? 0xffb703
                : 0xf8fafc;

        const padX = Math.round(16 * scale);
        const padY = Math.round(8 * scale);
        const gap = Math.round(6 * scale);
        const innerW = Math.max(160, maxWidth - padX * 2);

        const titleFontSize = Math.max(minTitlePx, Math.round(11.5 * scale));
        const titleIconNode = new Text({
            text: banner.icon,
            style: {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: Math.max(minTitlePx, Math.round(12 * scale)),
                align: 'center',
                fill: titleColor,
            },
        });
        titleIconNode.anchor.set(0.5);
        titleIconNode.eventMode = 'none';
        const titleIconW = Math.ceil(titleIconNode.width);
        const titleIconGap = Math.round(6 * scale);

        const titleTextNode = createPopupText(
            banner.title,
            {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: titleFontSize,
                fontWeight: '900',
                fill: titleColor,
                align: 'center',
                letterSpacing: rtl ? 0 : 0.4,
                wordWrap: true,
                wordWrapWidth: Math.max(110, innerW - titleIconW - titleIconGap),
            },
            rtl,
        );
        titleTextNode.anchor.set(0.5);
        titleTextNode.eventMode = 'none';

        const titleRowW = titleIconW + titleIconGap + Math.ceil(titleTextNode.width);
        const titleRowH = Math.max(Math.ceil(titleIconNode.height), Math.ceil(titleTextNode.height));

        const msgFontSize = Math.max(minBodyPx, Math.round(12 * scale));
        const msgNode = createPopupText(
            banner.message,
            {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: msgFontSize,
                fontWeight: '600',
                fill: 0xf8fafc,
                align: 'center',
                lineHeight: Math.round(msgFontSize * 1.32),
                wordWrap: true,
                wordWrapWidth: innerW,
            },
            rtl,
        );
        msgNode.alpha = 0.92;
        msgNode.anchor.set(0.5, 0);
        msgNode.eventMode = 'none';

        const contentW = Math.max(titleRowW, Math.ceil(msgNode.width));
        const minRivalryW = minBodyPx > 0 ? Math.round(180 * scale) : 180;
        const cardW = Math.min(maxWidth, Math.max(minRivalryW, contentW + padX * 2));
        const cardH = padY + titleRowH + Math.round(gap * 0.6) + Math.ceil(msgNode.height) + padY;

        const node = new Container();
        node.eventMode = 'none';
        node.interactiveChildren = false;

        const bg = new Graphics();
        bg.eventMode = 'none';
        bg.roundRect(-4, -4, cardW + 8, cardH + 8, 20).fill({ color: borderColor, alpha: 0.16 });
        bg.roundRect(0, 0, cardW, cardH, 16).fill({ color: 0x02070a, alpha: 0.93 });
        bg.roundRect(0, 0, cardW, cardH, 16).stroke({ color: borderColor, width: 1.6, alpha: 0.85 });

        const titleStartX = (cardW - titleRowW) / 2;
        const titleCenterY = padY + titleRowH / 2;
        if (rtl) {
            titleTextNode.position.set(titleStartX + titleTextNode.width / 2, titleCenterY);
            titleIconNode.position.set(titleStartX + titleTextNode.width + titleIconGap + titleIconW / 2, titleCenterY);
        } else {
            titleIconNode.position.set(titleStartX + titleIconW / 2, titleCenterY);
            titleTextNode.position.set(titleStartX + titleIconW + titleIconGap + titleTextNode.width / 2, titleCenterY);
        }
        msgNode.position.set(cardW / 2, padY + titleRowH + Math.round(gap * 0.6));

        node.addChild(bg, titleIconNode, titleTextNode, msgNode);
        return { node, w: cardW, h: cardH };
    };

    const renderLayout = () => {
        if (destroyed || container.destroyed) return;
        runWithDevUiScaleFallback(
            'pixiNotices.renderLayout',
            () => {
        clearChildren();

        const st = currentState;
        if (!st || (!st.captureNotice && !st.rivalryBanner && !st.toastNotice && !st.offlineNotice)) {
            container.visible = false;
            requestRender();
            return;
        }

        const sw = Math.max(1, app.screen.width || window.innerWidth || 360);
        const sh = Math.max(1, app.screen.height || window.innerHeight || 640);
        const isLandscape = sw >= sh;
        const cssU = isLandscape
            ? Math.max(0.65, Math.min(sh / 680, sw / 960))
            : Math.max(0.65, Math.min(sw / 420, sh / 740));
        const baseScale = Math.max(0.84, Math.min(1.12, cssU));
        const uiScaleActive = isDevUiScaleEffectivelyActive();
        const recMode = getDevRecordingMode();
        const canvasRes = resolvePixiCanvasResolution(app, recMode.active, recMode.resolution);
        const uiScaleSetting = getDevUiScaleSetting();
        const resolvedNotice = computeTargetUiScale({
            active: uiScaleActive,
            setting: uiScaleSetting,
            normalScale: baseScale,
            sw,
            sh,
            resolution: canvasRes,
            baseBodyFont: 12.5,
            baseTitleFont: 13,
            baseButtonH: 30,
            maxAutoScale: 2.5,
        });
        const scale = uiScaleActive ? resolvedNotice.scale : baseScale;
        const noticeMinBodyPx = uiScaleActive ? resolvedNotice.mins.minBodyPx : 0;
        const noticeMinTitlePx = uiScaleActive ? resolvedNotice.mins.minTitlePx : 0;
        const noticeMinPillH = uiScaleActive ? Math.max(30, Math.round(resolvedNotice.mins.minButtonH * 0.9)) : 0;

        const maxBannerW = uiScaleActive
            ? Math.max(220, Math.min(resolvedNotice.mins.maxCardW, Math.round((isLandscape ? 520 : 440) * Math.max(1, scale / baseScale))))
            : Math.max(220, Math.min(isLandscape ? 520 : 440, sw - 24));

        const bannerBaseY = isLandscape
            ? Math.round(36 * cssU)
            : st.adBannerBottomPx !== null
            ? Math.round(st.adBannerBottomPx + 72)
            : Math.round(76 * cssU);
        const toastBaseY = isLandscape
            ? 56
            : st.adBannerBottomPx !== null
            ? Math.round(st.adBannerBottomPx + 76)
            : Math.round(80 * cssU);
        const offlineBaseY = isLandscape
            ? 64
            : st.adBannerBottomPx !== null
            ? Math.round(st.adBannerBottomPx + 76)
            : Math.round(80 * cssU);

        let occupiedBottomY = 0;

        if (st.captureNotice) {
            const built = buildPillBanner({
                icon: '⚠️',
                text: st.captureNotice,
                fillColor: 0x02070a,
                fillAlpha: 0.92,
                borderColor: 0xfc734d,
                borderAlpha: 0.88,
                textColor: 0xf8fafc,
                glowColor: 0xfc734d,
                glowAlpha: 0.16,
                maxWidth: maxBannerW,
                rtl: st.rtl,
                scale,
                minBodyPx: noticeMinBodyPx,
                minButtonH: noticeMinPillH,
            });
            const nx = Math.round((sw - built.w) / 2);
            built.node.position.set(nx, bannerBaseY);
            container.addChild(built.node);
            captureIconNode = built.iconNode;
            noticeBounds.capture = { x: nx, y: bannerBaseY, width: built.w, height: built.h };
            occupiedBottomY = bannerBaseY + built.h;
        } else if (st.rivalryBanner) {
            const built = buildRivalryCard({
                banner: st.rivalryBanner,
                maxWidth: uiScaleActive ? maxBannerW : Math.min(maxBannerW, 440),
                rtl: st.rtl,
                scale,
                minBodyPx: noticeMinBodyPx,
                minTitlePx: noticeMinTitlePx,
            });
            const nx = Math.round((sw - built.w) / 2);
            built.node.position.set(nx, bannerBaseY);
            container.addChild(built.node);
            noticeBounds.rivalry = { x: nx, y: bannerBaseY, width: built.w, height: built.h };
            occupiedBottomY = bannerBaseY + built.h;
        }

        if (st.toastNotice) {
            const kind = st.toastNotice.kind;
            const icon = kind === 'error' ? '⚠️' : kind === 'warn' ? '🔔' : '💬';
            const borderColor = kind === 'error' ? 0xff1e42 : kind === 'warn' ? 0xfc734d : 0x0297de;
            const textColor = kind === 'error' ? 0xff8866 : kind === 'warn' ? 0xfc734d : 0x38bdf8;
            const built = buildPillBanner({
                icon,
                text: st.toastNotice.message,
                fillColor: 0x02070a,
                fillAlpha: 0.95,
                borderColor,
                borderAlpha: 0.85,
                textColor,
                glowColor: borderColor,
                glowAlpha: 0.14,
                maxWidth: maxBannerW,
                rtl: st.rtl,
                scale,
                minBodyPx: noticeMinBodyPx,
                minButtonH: noticeMinPillH,
            });
            const y = occupiedBottomY > 0 ? Math.max(toastBaseY, occupiedBottomY + 8) : toastBaseY;
            const nx = Math.round((sw - built.w) / 2);
            built.node.position.set(nx, y);
            container.addChild(built.node);
            noticeBounds.toast = { x: nx, y, width: built.w, height: built.h };
            occupiedBottomY = y + built.h;
        }

        if (st.offlineNotice) {
            const built = buildPillBanner({
                icon: '⚠️',
                text: st.offlineNotice,
                fillColor: 0xff1e42,
                fillAlpha: 0.92,
                borderColor: 0xffffff,
                borderAlpha: 0.3,
                textColor: 0xffffff,
                glowColor: 0xff1e42,
                glowAlpha: 0.22,
                maxWidth: maxBannerW,
                rtl: st.rtl,
                scale,
                minBodyPx: noticeMinBodyPx,
                minButtonH: noticeMinPillH,
            });
            const y = occupiedBottomY > 0 ? Math.max(offlineBaseY, occupiedBottomY + 8) : offlineBaseY;
            const nx = Math.round((sw - built.w) / 2);
            built.node.position.set(nx, y);
            container.addChild(built.node);
            offlineContainerNode = built.node;
            noticeBounds.offline = { x: nx, y, width: built.w, height: built.h };
        }

        if (uiScaleActive) {
            const cur = getDevEffectiveUiScale();
            if (!cur.active || cur.surfaceKind === null || cur.surfaceKind === 'notice') {
                setDevEffectiveUiScale({
                    setting: uiScaleSetting,
                    scale,
                    active: true,
                    surfaceKind: 'notice',
                });
            }
        }

        container.visible = true;
        requestRender();
            },
            { language: currentState?.rtl ? 'rtl' : undefined },
            () => {
                clearChildren();
                container.visible = false;
                requestRender();
            },
        );
    };

    return {
        container,
        update(state: PixiNoticesState) {
            if (destroyed) return;
            if (statesEqual(currentState, state)) return;
            currentState = state;
            renderLayout();
        },
        resize() {
            if (destroyed || !currentState) return;
            renderLayout();
        },
        tick(nowMs: number) {
            if (destroyed || !container.visible) return;
            if (captureIconNode && !captureIconNode.destroyed) {
                const s = 1 + 0.08 * Math.sin(nowMs * 0.008);
                captureIconNode.scale.set(s);
            }
            if (offlineContainerNode && !offlineContainerNode.destroyed) {
                offlineContainerNode.alpha = 0.86 + 0.14 * Math.sin(nowMs * 0.005);
            }
        },
        getNoticeBounds(kind: PixiNoticeKind) {
            if (destroyed || !container.visible) return null;
            const b = noticeBounds[kind];
            return b ? { ...b } : null;
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            currentState = null;
            clearChildren();
            safeDestroyPixiChild(container, { children: true });
        },
    };
}

export type PixiHowToAutoPlaySpeed = 'slow' | 'normal' | 'fast';
export type PixiHowToAutoPlayMode = 'off' | 'playing' | 'paused';

export interface PixiHowToMetrics {
    cardIndex: number;
    screenW: number;
    screenH: number;
    viewportH: number;
    contentH: number;
    overflowPx: number;
    bulletCount: number;
}

export interface PixiHowToShowConfig {
    lang: string;
    initialCard?: number;
    backdropAlpha?: number;
    autoPlay?: boolean;
    autoPlaySpeed?: PixiHowToAutoPlaySpeed;
    getVoiceDurationMs?: (cardIndex: number, bulletIndex?: number) => number | undefined;
    onAutoPlayChange?: (mode: PixiHowToAutoPlayMode) => void;
    onReady?: () => void;
    onClose: () => void;
    onCardChange?: (cardIndex: number) => void;
}

export interface PixiHowToController {
    readonly container: Container;
    show(config: PixiHowToShowConfig): void;
    goToCard(index: number): void;
    setLang(lang: string): void;
    getCardIndex(): number;
    setAutoPlay(enabled: boolean, speed?: PixiHowToAutoPlaySpeed): void;
    setAutoPlaySpeed(speed: PixiHowToAutoPlaySpeed): void;
    pauseAutoPlay(): void;
    resumeAutoPlay(): void;
    getAutoPlayMode(): PixiHowToAutoPlayMode;
    scrollToItem(index: number, duration?: number, align?: 'top' | 'center' | 'nearest'): void;
    getMetrics(): PixiHowToMetrics | null;
    hide(): void;
    resize(): void;
    isVisible(): boolean;
    destroy(): void;
}

function parseHexColor(hex: string, fallback = 0x38bdf8): number {
    const clean = hex.replace('#', '').trim();
    const n = Number.parseInt(clean, 16);
    return Number.isFinite(n) ? n : fallback;
}

/**
 * Pixi v8 How to Play / Rules Guide modal built with createPixiScrollPanel and the
 * popup design tokens. Supports Walkthrough & Rules Guide tabs, Prev/Next, SKIP,
 * clickable dot indicators, Let's Play final CTA, swipe & arrow keys, 20 languages,
 * and mirrored RTL layout (tabs, arrows, dots, scrollbar, swipe, and arrow keys).
 */
export function createPixiHowToPopup(app: Application, parentLayer: Container): PixiHowToController {
    const container = new Container();
    container.visible = false;
    container.eventMode = 'static';
    parentLayer.addChild(container);

    const backdrop = new Graphics();
    backdrop.eventMode = 'static';
    backdrop.cursor = 'default';

    const card = new Container();
    card.eventMode = 'static';

    container.addChild(backdrop, card);

    let currentConfig: PixiHowToShowConfig | null = null;
    let currentSlide = 0;
    let scrollPanel: PixiScrollPanelController | null = null;
    let destroyed = false;
    let buildingLayout = false;
    let howToStepWatchdogToken = 0;
    let howToReadyFallbackTimer: number | null = null;
    const clearHowToReadyTimer = () => {
        if (howToReadyFallbackTimer !== null) {
            window.clearTimeout(howToReadyFallbackTimer);
            howToReadyFallbackTimer = null;
        }
    };
    const settleHowToWatchdog = (tok: number, onSettled?: () => void) => {
        clearHowToReadyTimer();
        let settled = false;
        const done = () => {
            if (settled) return;
            settled = true;
            clearHowToReadyTimer();
            finishDevWatchdog('lesson_step', tok);
            if (!destroyed && container.visible && tok === howToStepWatchdogToken) {
                onSettled?.();
            }
        };
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
            howToReadyFallbackTimer = window.setTimeout(done, 1200);
            window.requestAnimationFrame(() => {
                if (destroyed || !container.visible || tok !== howToStepWatchdogToken) {
                    clearHowToReadyTimer();
                    finishDevWatchdog('lesson_step', tok);
                    return;
                }
                requestRender();
                window.requestAnimationFrame(() => {
                    requestRender();
                    done();
                });
            });
        } else {
            done();
        }
    };

    const AUTO_SPEED_FACTOR: Record<PixiHowToAutoPlaySpeed, number> = {
        slow: 0.65,
        normal: 1.0,
        fast: 2.25,
    };

    let autoPlayMode: PixiHowToAutoPlayMode = 'off';
    let autoPlaySpeed: PixiHowToAutoPlaySpeed = 'normal';
    let autoPlayTimerId: number | null = null;
    let autoPlayToken = 0;
    let resumeBulletIdx = 0;
    let highlightedBulletIdx: number | null = null;
    let bulletRowTargets: Array<{ container: Container; bg: Graphics; w: number; h: number; highlighted?: boolean }> = [];
    let resumeBtnNode: Container | null = null;
    let currentAccentHex = 0x38bdf8;
    let lastMetrics: PixiHowToMetrics | null = null;
    const howToLessonKey = `howto:${Math.random().toString(36).slice(2, 8)}`;

    const syncHowToLessonActive = () => {
        setDevCoachLessonActive(
            howToLessonKey,
            !destroyed && container.visible && autoPlayMode !== 'off',
        );
    };

    const requestRender = () => {
        if (destroyed || container.destroyed || buildingLayout) return;
        scheduleSafePixiRender(app);
    };

    const clearAutoPlayTimer = () => {
        autoPlayToken++;
        if (autoPlayTimerId !== null) {
            window.clearTimeout(autoPlayTimerId);
            autoPlayTimerId = null;
        }
    };

    const applyBulletHighlight = (activeIdx: number | null) => {
        highlightedBulletIdx = activeIdx;
        if (bulletRowTargets.length === 0) return;
        bulletRowTargets.forEach((row, i) => {
            if (row.container.destroyed || row.bg.destroyed) return;
            const shouldHi = activeIdx !== null && i === activeIdx;
            if (activeIdx === null) {
                row.container.alpha = 1;
            } else if (shouldHi) {
                row.container.alpha = 1;
            } else {
                row.container.alpha = 0.28;
            }
            if (row.highlighted !== shouldHi) {
                row.highlighted = shouldHi;
                row.bg.clear();
                if (shouldHi) {
                    row.bg.roundRect(4, 0, Math.max(20, row.w - 8), row.h, 8).fill({
                        color: currentAccentHex,
                        alpha: 0.16,
                    });
                    row.bg.roundRect(4, 0, Math.max(20, row.w - 8), row.h, 8).stroke({
                        color: currentAccentHex,
                        width: 1.3,
                        alpha: 0.68,
                    });
                }
            }
        });
        requestRender();
    };

    const computeReadDurationMs = (text: string, voiceMs?: number): number => {
        const raw =
            typeof voiceMs === 'number' && Number.isFinite(voiceMs) && voiceMs > 0
                ? voiceMs
                : Math.max(2500, Math.round(text.trim().length * 60));
        return Math.max(450, Math.round(raw / AUTO_SPEED_FACTOR[autoPlaySpeed]));
    };

    const computeEndWaitMs = (): number =>
        Math.max(350, Math.round(1500 / AUTO_SPEED_FACTOR[autoPlaySpeed]));

    let activeCardAudioDurationMs: number | null = null;
    const getHowToCardUnitId = (idx: number): string => {
        const card = getCards()[idx];
        if (!card) return `howto.card.${idx + 1}`;
        return card.part === 'walkthrough' ? `howto.w${card.stepNumber}` : `howto.g${card.guideNumber}`;
    };
    const startHowToCardAudio = (idx: number, langCode: string) => {
        if (destroyed || !container.visible || !currentConfig) return;
        activeCardAudioDurationMs = null;
        if (getCoachVoiceSetting() === 'off') {
            stopCoachAudio();
            return;
        }
        const card = getCards()[idx];
        if (!card) return;
        const unitId = getHowToCardUnitId(idx);
        const expectedParts = [card.title, card.content, ...(card.bullets ?? [])].filter(Boolean).join('. ');
        const mySlide = idx;
        void playCoachUnitAudio({
            lang: langCode,
            unitId,
            expectedText: expectedParts,
            onDurationKnown: (durMs) => {
                if (destroyed || !container.visible || currentSlide !== mySlide) return;
                activeCardAudioDurationMs = durMs;
                if (autoPlayMode === 'playing') {
                    scheduleAutoPlayForCurrentCard(resumeBulletIdx);
                }
            },
        });
    };
    const unsubHowToVoice = subscribeCoachVoiceSetting(() => {
        if (destroyed || !container.visible || !currentConfig) return;
        startHowToCardAudio(currentSlide, currentConfig.lang || 'en');
    });

    const scheduleAutoPlayForCurrentCard = (startBulletIdx = 0) => {
        clearAutoPlayTimer();
        if (destroyed || !container.visible || !currentConfig || !scrollPanel || autoPlayMode !== 'playing') {
            return;
        }
        if (isDevAutoPlayHeld()) {
            return;
        }
        const token = autoPlayToken;
        const cards = getCards();
        const activeCard = cards[currentSlide];
        if (!activeCard) return;

        const bullets = activeCard.bullets ?? [];
        const maxScroll = scrollPanel.getMaxScrollY();
        const isScrollable = maxScroll >= 16;
        const endWaitMs = computeEndWaitMs();

        const advanceAfterCard = () => {
            if (destroyed || token !== autoPlayToken || autoPlayMode !== 'playing' || !container.visible) {
                return;
            }
            if (currentSlide < cards.length - 1) {
                goToCard(currentSlide + 1, true);
            } else {
                autoPlayMode = 'off';
                syncHowToLessonActive();
                applyBulletHighlight(null);
                currentConfig?.onAutoPlayChange?.('off');
            }
        };

        if (!isScrollable) {
            // Card fits without scrolling: show all points bright, wait full reading duration + 1.5s
            applyBulletHighlight(null);
            const combined = bullets.length > 0 ? `${activeCard.content} ${bullets.join(' ')}` : activeCard.content;
            const summedBulletVoice =
                activeCard.bulletVoiceDurationsMs && activeCard.bulletVoiceDurationsMs.length > 0
                    ? activeCard.bulletVoiceDurationsMs.reduce((acc, v) => acc + (v > 0 ? v : 0), 0)
                    : undefined;
            const voiceMs =
                currentConfig.getVoiceDurationMs?.(currentSlide) ??
                activeCard.voiceDurationMs ??
                (summedBulletVoice && summedBulletVoice > 0 ? summedBulletVoice : undefined);
            const textWaitMs = computeReadDurationMs(combined, voiceMs) + endWaitMs;
            const waitMs = computeCoachAutoPlayDurationMs(textWaitMs, activeCardAudioDurationMs);
            autoPlayTimerId = window.setTimeout(advanceAfterCard, waitMs);
            return;
        }

        if (bullets.length > 0) {
            const clampedStart = Math.max(0, Math.min(bullets.length - 1, Math.round(startBulletIdx)));
            const runBullet = (idx: number) => {
                if (destroyed || token !== autoPlayToken || autoPlayMode !== 'playing' || !scrollPanel) {
                    return;
                }
                resumeBulletIdx = idx;
                applyBulletHighlight(idx);

                const voiceMs =
                    currentConfig?.getVoiceDurationMs?.(currentSlide, idx) ??
                    activeCard.bulletVoiceDurationsMs?.[idx];
                const pointDur = computeReadDurationMs(bullets[idx], voiceMs);
                const scrollDur = Math.min(1100, Math.max(320, Math.round(pointDur * 0.38)));
                scrollPanel.scrollToItem(idx, scrollDur, idx === 0 ? 'nearest' : 'center', 'ease');

                autoPlayTimerId = window.setTimeout(() => {
                    if (destroyed || token !== autoPlayToken || autoPlayMode !== 'playing' || !scrollPanel) {
                        return;
                    }
                    if (idx < bullets.length - 1) {
                        runBullet(idx + 1);
                    } else {
                        // Last point finished: finish reaching bottom if needed, wait 1.5s, then advance
                        if (scrollPanel.getScrollY() < scrollPanel.getMaxScrollY() - 2) {
                            scrollPanel.scrollToItem(idx, 420, 'nearest', 'ease');
                        }
                        autoPlayTimerId = window.setTimeout(advanceAfterCard, endWaitMs);
                    }
                }, pointDur);
            };
            runBullet(clampedStart);
            return;
        }

        // Scrollable card without bullets: smooth steady top-to-bottom scroll via scrollToItem
        applyBulletHighlight(null);
        const voiceMs = currentConfig.getVoiceDurationMs?.(currentSlide) ?? activeCard.voiceDurationMs;
        const baseReadMs = computeReadDurationMs(activeCard.content, voiceMs);
        const totalReadMs = computeCoachAutoPlayDurationMs(baseReadMs, activeCardAudioDurationMs);
        const ratioRemaining = Math.max(0.15, 1 - scrollPanel.getScrollY() / Math.max(1, maxScroll));
        const remainingReadMs = Math.max(800, Math.round(totalReadMs * ratioRemaining));
        const topHoldMs =
            scrollPanel.getScrollY() <= 2
                ? Math.min(Math.round(2200 / AUTO_SPEED_FACTOR[autoPlaySpeed]), Math.round(remainingReadMs * 0.22))
                : 0;
        const scrollDurMs = Math.max(1000, remainingReadMs - topHoldMs);

        autoPlayTimerId = window.setTimeout(() => {
            if (destroyed || token !== autoPlayToken || autoPlayMode !== 'playing' || !scrollPanel) {
                return;
            }
            // Item 2 is the bottom end-anchor registered on non-bullet cards
            scrollPanel.scrollToItem(2, scrollDurMs, 'nearest', 'linear');
            autoPlayTimerId = window.setTimeout(advanceAfterCard, scrollDurMs + endWaitMs);
        }, topHoldMs);
    };

    const pauseAutoPlayFromUser = () => {
        if (destroyed || autoPlayMode !== 'playing') return;
        clearAutoPlayTimer();
        pauseCoachAudio();
        scrollPanel?.stopAnimation();
        autoPlayMode = 'paused';
        currentConfig?.onAutoPlayChange?.('paused');
        if (resumeBtnNode && !resumeBtnNode.destroyed) {
            resumeBtnNode.visible = true;
            requestRender();
        } else {
            renderLayout();
        }
    };

    const resumeAutoPlay = () => {
        if (destroyed || !container.visible || !currentConfig) return;
        if (autoPlayMode === 'playing') return;
        autoPlayMode = 'playing';
        resumeCoachAudio();
        currentConfig.onAutoPlayChange?.('playing');
        if (resumeBtnNode && !resumeBtnNode.destroyed) {
            resumeBtnNode.visible = false;
            requestRender();
        } else {
            renderLayout();
        }
        scheduleAutoPlayForCurrentCard(resumeBulletIdx);
    };

    const getCards = () => buildHowToPlayCards(currentConfig?.lang || 'en');

    const goToCard = (nextIdx: number, resetScroll = true) => {
        if (destroyed || !currentConfig) return;
        clearAutoPlayTimer();
        const cards = getCards();
        const clamped = Math.max(0, Math.min(cards.length - 1, Math.round(nextIdx)));
        const changed = clamped !== currentSlide;
        currentSlide = clamped;
        const stepWdTok = beginDevWatchdog('lesson_step', {
            stepId: `howto.card.${clamped + 1}`,
            language: currentConfig.lang,
        });
        howToStepWatchdogToken = stepWdTok;
        if (resetScroll) {
            resumeBulletIdx = 0;
            highlightedBulletIdx = null;
        }
        renderLayout();
        if (resetScroll) {
            scrollPanel?.scrollTo(0);
        }
        startHowToCardAudio(currentSlide, currentConfig.lang || 'en');
        settleHowToWatchdog(stepWdTok);
        if (autoPlayMode === 'playing') {
            scheduleAutoPlayForCurrentCard(0);
        }
        if (changed) {
            currentConfig.onCardChange?.(clamped);
        }
    };

    const nextSlide = () => {
        if (!currentConfig) return;
        const total = getCards().length;
        if (currentSlide >= total - 1) {
            currentConfig.onClose();
        } else {
            goToCard(currentSlide + 1, true);
        }
    };

    const prevSlide = () => {
        if (!currentConfig) return;
        if (currentSlide > 0) {
            goToCard(currentSlide - 1, true);
        }
    };

    const handleHorizontalSwipe = (dx: number) => {
        if (!currentConfig || !container.visible) return;
        pauseAutoPlayFromUser();
        const rtl = isRtlLang(currentConfig.lang || 'en');
        // Mirror swipe direction for RTL: drag right advances forward (book page turn), drag left goes back
        if (rtl) {
            if (dx > 50) nextSlide();
            else if (dx < -50) prevSlide();
        } else {
            if (dx < -50) nextSlide();
            else if (dx > 50) prevSlide();
        }
    };

    // Swipe support on backdrop / card chrome outside scrollPanel too
    let cardSwipeStartX: number | null = null;
    card.on('pointerdown', (e) => {
        e.stopPropagation();
        cardSwipeStartX = e.global.x;
    });
    card.on('pointerup', (e) => {
        e.stopPropagation();
        if (cardSwipeStartX === null) return;
        const dx = e.global.x - cardSwipeStartX;
        cardSwipeStartX = null;
        if (Math.abs(dx) > 50) handleHorizontalSwipe(dx);
    });
    card.on('pointerupoutside', () => {
        cardSwipeStartX = null;
    });
    card.on('pointertap', (e) => {
        e.stopPropagation();
    });

    let howToBackdropDown = false;
    backdrop.on('pointerdown', (e) => {
        e.stopPropagation();
        howToBackdropDown = true;
    });
    backdrop.on('pointerupoutside', () => {
        howToBackdropDown = false;
    });
    backdrop.on('pointertap', (e) => {
        e.stopPropagation();
        if (!howToBackdropDown) return;
        howToBackdropDown = false;
        markDevLessonUserExitOrSkip();
        currentConfig?.onClose();
    });

    const unsubAutoHold = subscribeDevAutoPlayHold(() => {
        if (destroyed || !container.visible || !currentConfig) return;
        if (isDevAutoPlayHeld()) {
            clearAutoPlayTimer();
        } else if (autoPlayMode === 'playing' && autoPlayTimerId === null) {
            scheduleAutoPlayForCurrentCard(resumeBulletIdx);
        }
    });

    // Keyboard navigation: Left/Right (mirrored in RTL), Space, Escape
    const onKeyDown = (e: KeyboardEvent) => {
        if (destroyed || !container.visible || !currentConfig) return;
        const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

        const rtl = isRtlLang(currentConfig.lang || 'en');
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            if (rtl) prevSlide();
            else nextSlide();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            if (rtl) nextSlide();
            else prevSlide();
        } else if (e.key === 'Space' || e.key === ' ') {
            e.preventDefault();
            nextSlide();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            markDevLessonUserExitOrSkip();
            currentConfig.onClose();
        }
    };
    window.addEventListener('keydown', onKeyDown);

    const clearCardChildren = () => {
        bulletRowTargets = [];
        resumeBtnNode = null;
        if (scrollPanel) {
            try {
                scrollPanel.destroy();
            } catch {}
            scrollPanel = null;
        }
        markParentRenderGroupDirty(card);
        const prev = card.removeChildren();
        for (const child of prev) {
            safeDestroyPixiChild(child, { children: true });
        }
    };

    const renderLayout = () => {
        if (destroyed || !currentConfig || container.destroyed) return;
        const cfg = currentConfig;
        runWithDevUiScaleFallback(
            'pixiHowTo.renderLayout',
            () => {
        buildingLayout = true;
        try {

        const lang = cfg.lang || 'en';
        const rtl = isRtlLang(lang);
        const cards = buildHowToPlayCards(lang);
        if (currentSlide >= cards.length) currentSlide = cards.length - 1;
        if (currentSlide < 0) currentSlide = 0;

        const activeCard = cards[currentSlide];
        const totalSlides = cards.length;
        const isLastSlide = currentSlide === totalSlides - 1;
        const accentHex = parseHexColor(activeCard.accentColor, 0x38bdf8);
        currentAccentHex = accentHex;

        const sw = Math.max(1, app.screen.width || window.innerWidth || 360);
        const sh = Math.max(1, app.screen.height || window.innerHeight || 640);
        const isLandscape = sw >= sh;
        const compactLandscape = isLandscape && sh < 480;

        backdrop.clear();
        backdrop.rect(0, 0, sw, sh).fill({ color: 0x02070a, alpha: cfg.backdropAlpha ?? 0.88 });
        backdrop.hitArea = new Rectangle(0, 0, sw, sh);

        const prevScrollY = scrollPanel ? scrollPanel.getScrollY() : 0;
        clearCardChildren();

        const uiScaleActive = isDevUiScaleEffectivelyActive();
        const recMode = getDevRecordingMode();
        const canvasRes = resolvePixiCanvasResolution(app, recMode.active, recMode.resolution);
        const uiScaleSetting = getDevUiScaleSetting();

        const rawScale = isLandscape
            ? Math.min(sh / 500, sw / 820)
            : Math.min(sw / 400, sh / 720);
        const baseScale = Math.max(compactLandscape ? 0.74 : 0.78, Math.min(1.08, rawScale));

        const resolvedUi = computeTargetUiScale({
            active: uiScaleActive,
            setting: uiScaleSetting,
            normalScale: baseScale,
            sw,
            sh,
            resolution: canvasRes,
            baseBodyFont: 13,
            baseTitleFont: 16.5,
            baseButtonH: compactLandscape ? 38 : 44,
            maxAutoScale: 2.3,
        });
        const mins = resolvedUi.mins;
        const maxCardH = uiScaleActive
            ? Math.max(220, Math.min(mins.maxCardH, sh - (compactLandscape ? 10 : 14)))
            : Math.max(240, Math.min(isLandscape ? 580 : 680, sh - (compactLandscape ? 16 : 24)));

        // Step down candidate scale cleanly if fixed chrome + min scroll viewport would overflow 92% height
        let scale = baseScale;
        if (uiScaleActive) {
            const minScrollH = compactLandscape ? 96 : Math.max(120, Math.round(sh * 0.28));
            const factors = [1, 0.94, 0.88, 0.82, 0.76, 0.70, 0.64, 0.58];
            scale = Math.max(compactLandscape ? 0.72 : 0.76, resolvedUi.scale);
            for (const f of factors) {
                const cand = Math.max(compactLandscape ? 0.72 : 0.76, Math.round(resolvedUi.scale * f * 100) / 100);
                const sr = resolvedUi.scale > 0 ? Math.min(1, cand / resolvedUi.scale) : 1;
                const estBtnH = Math.max(Math.round(mins.minButtonH * sr), Math.round(40 * cand));
                const estChromeH = Math.round(70 * cand) + estBtnH * 3 + Math.round(44 * cand);
                if (estChromeH + minScrollH <= maxCardH || f === factors[factors.length - 1]) {
                    scale = cand;
                    break;
                }
            }
        }

        const shrinkRatio =
            uiScaleActive && resolvedUi.scale > 0
                ? Math.min(1, scale / resolvedUi.scale)
                : 1;
        const effMinBodyPx = uiScaleActive ? Math.max(10, Math.round(mins.minBodyPx * shrinkRatio)) : 0;
        const effMinTitlePx = uiScaleActive ? Math.max(12, Math.round(mins.minTitlePx * shrinkRatio)) : 0;
        const effMinButtonH = uiScaleActive ? Math.max(26, Math.round(mins.minButtonH * shrinkRatio)) : 0;

        const baseCardW = isLandscape
            ? Math.max(300, Math.min(720, sw - 36))
            : Math.max(268, Math.min(450, sw - 20));
        const cardW = uiScaleActive
            ? Math.max(
                  268,
                  Math.min(
                      mins.maxCardW,
                      Math.round((isLandscape ? 740 : 450) * Math.max(1, baseScale > 0 ? scale / baseScale : scale)),
                  ),
              )
            : baseCardW;

        const padX = Math.round((compactLandscape ? 14 : 16) * scale);
        const padY = Math.round((compactLandscape ? 9 : 14) * scale);
        const innerW = Math.max(200, cardW - padX * 2);

        const elements: Container[] = [];
        let cursorY = padY;

        // --- 1. Header Bar: 📖 Guide Title + Optional Resume CTA + SKIP (mirrored in RTL) ---
        const skipLabel = formatBidiText(tr(lang, 'guideSkip'), rtl);
        const skipText = new Text({
            text: skipLabel,
            style: {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: Math.max(uiScaleActive ? Math.round(effMinBodyPx * 0.9) : 0, Math.round(11.5 * scale)),
                fontWeight: '800',
                fill: 0xf8fafc,
                align: 'center',
            },
        });
        const skipW = Math.max(Math.round(54 * scale), Math.ceil(skipText.width) + Math.round(22 * scale));
        const skipH = Math.max(
            compactLandscape ? 24 : 28,
            Math.round((compactLandscape ? 25 : 28) * scale),
            uiScaleActive ? Math.round(effMinButtonH * 0.88) : 0,
        );

        const skipBtn = new Container();
        skipBtn.eventMode = 'static';
        skipBtn.cursor = 'pointer';
        skipBtn.hitArea = new Rectangle(0, 0, skipW, skipH);
        const skipBg = new Graphics();
        const drawSkipBg = (hover: boolean) => {
            skipBg.clear();
            skipBg
                .roundRect(0, 0, skipW, skipH, skipH / 2)
                .fill({ color: hover ? 0xfc734d : 0x081f30, alpha: 0.96 });
            skipBg
                .roundRect(0, 0, skipW, skipH, skipH / 2)
                .stroke({ color: hover ? 0xfc734d : 0x0297de, width: 1.4, alpha: hover ? 0.95 : 0.5 });
            skipText.style.fill = hover ? 0x02070a : 0xf8fafc;
        };
        drawSkipBg(false);
        skipText.anchor.set(0.5);
        skipText.position.set(skipW / 2, skipH / 2);
        skipBtn.addChild(skipBg, skipText);
        skipBtn.on('pointerover', () => {
            drawSkipBg(true);
            requestRender();
        });
        skipBtn.on('pointerout', () => {
            drawSkipBg(false);
            requestRender();
        });
        skipBtn.on('pointerdown', (e) => e.stopPropagation());
        skipBtn.on('pointertap', (e) => {
            e.stopPropagation();
            markDevLessonUserExitOrSkip();
            currentConfig?.onClose();
        });

        let resumeBtn: Container | null = null;
        let resumeW = 0;
        const btnGap = Math.round(6 * scale);
        if (autoPlayMode !== 'off') {
            const resumeText = new Text({
                text: '▶ Resume',
                style: {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.max(uiScaleActive ? Math.round(effMinBodyPx * 0.9) : 0, Math.round(11.5 * scale)),
                    fontWeight: '900',
                    fill: 0x02070a,
                    align: 'center',
                },
            });
            resumeW = Math.max(Math.round(78 * scale), Math.ceil(resumeText.width) + Math.round(22 * scale));
            resumeBtn = new Container();
            resumeBtn.visible = autoPlayMode === 'paused';
            resumeBtn.eventMode = 'static';
            resumeBtn.cursor = 'pointer';
            resumeBtn.hitArea = new Rectangle(0, 0, resumeW, skipH);
            const resumeBg = new Graphics();
            const drawResumeBg = (hover: boolean) => {
                resumeBg.clear();
                resumeBg
                    .roundRect(0, 0, resumeW, skipH, skipH / 2)
                    .fill({ color: hover ? 0x4ade80 : 0x00ff66, alpha: 0.98 });
                resumeBg
                    .roundRect(0, 0, resumeW, skipH, skipH / 2)
                    .stroke({ color: 0xffffff, width: 1.4, alpha: hover ? 0.9 : 0.45 });
            };
            drawResumeBg(false);
            resumeText.anchor.set(0.5);
            resumeText.position.set(resumeW / 2, skipH / 2);
            resumeText.eventMode = 'none';
            resumeBtn.addChild(resumeBg, resumeText);
            resumeBtn.on('pointerover', () => {
                drawResumeBg(true);
                requestRender();
            });
            resumeBtn.on('pointerout', () => {
                drawResumeBg(false);
                requestRender();
            });
            resumeBtn.on('pointerdown', (e) => e.stopPropagation());
            resumeBtn.on('pointertap', (e) => {
                e.stopPropagation();
                resumeAutoPlay();
            });
            resumeBtnNode = resumeBtn;
        }

        const rightControlsW = skipW + (resumeBtn ? resumeW + btnGap : 0);
        const titleWrapW = Math.max(110, innerW - rightControlsW - Math.round(12 * scale));
        const headerTitleStr = `📖  ${tr(lang, 'guideTitle')}`;
        const headerTitle = createPopupText(
            headerTitleStr,
            {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: Math.max(uiScaleActive ? effMinTitlePx : 0, Math.round((compactLandscape ? 13 : 14) * scale)),
                fontWeight: '900',
                fill: 0xf8fafc,
                align: rtl ? 'right' : 'left',
                wordWrap: true,
                wordWrapWidth: titleWrapW,
            },
            rtl,
        );
        headerTitle.eventMode = 'none';

        const headerH = Math.max(skipH, Math.ceil(headerTitle.height));
        const btnTopY = cursorY + Math.round((headerH - skipH) / 2);
        if (rtl) {
            skipBtn.position.set(padX, btnTopY);
            if (resumeBtn) {
                resumeBtn.position.set(padX + skipW + btnGap, btnTopY);
            }
            headerTitle.anchor.set(1, 0.5);
            headerTitle.position.set(cardW - padX, cursorY + headerH / 2);
        } else {
            headerTitle.anchor.set(0, 0.5);
            headerTitle.position.set(padX, cursorY + headerH / 2);
            skipBtn.position.set(cardW - padX - skipW, btnTopY);
            if (resumeBtn) {
                resumeBtn.position.set(cardW - padX - skipW - btnGap - resumeW, btnTopY);
            }
        }
        elements.push(headerTitle, skipBtn);
        if (resumeBtn) elements.push(resumeBtn);
        cursorY += headerH + Math.round((compactLandscape ? 5 : 8) * scale);

        const headerDiv = new Graphics();
        headerDiv.rect(padX, cursorY, innerW, 1).fill({ color: 0x0297de, alpha: 0.28 });
        headerDiv.eventMode = 'none';
        elements.push(headerDiv);
        cursorY += Math.round((compactLandscape ? 6 : 9) * scale);

        // --- 2. Section Tabs: Walkthrough (1–5) vs Rules Guide (1–15) (mirrored in RTL) ---
        const tabGap = Math.round(8 * scale);
        const tabW = Math.floor((innerW - tabGap) / 2);
        const tabDefs = [
            {
                id: 'walkthrough' as const,
                label: tr(lang, 'guideTabWalkthrough'),
                active: activeCard.part === 'walkthrough',
                activeColor: 0x0297de,
                activeBorder: 0x38bdf8,
                targetIdx: 0,
            },
            {
                id: 'rules' as const,
                label: tr(lang, 'guideTabRules'),
                active: activeCard.part === 'rules',
                activeColor: 0xfc734d,
                activeBorder: 0xfc734d,
                targetIdx: 5,
            },
        ];
        const orderedTabs = rtl ? [...tabDefs].reverse() : tabDefs;

        const tabTextNodes = orderedTabs.map((td) => {
            const t = createPopupText(
                td.label,
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.max(uiScaleActive ? Math.round(effMinBodyPx * 0.9) : 0, Math.round((compactLandscape ? 11 : 11.5) * scale)),
                    fontWeight: '900',
                    fill: td.active ? 0xf8fafc : 0x94a3b8,
                    align: 'center',
                    wordWrap: true,
                    wordWrapWidth: Math.max(80, tabW - 16),
                },
                rtl,
            );
            t.anchor.set(0.5);
            t.eventMode = 'none';
            return t;
        });
        const tabH = Math.max(
            compactLandscape ? 28 : 34,
            Math.round((compactLandscape ? 28 : 34) * scale),
            uiScaleActive ? Math.round(effMinButtonH * 0.9) : 0,
            ...tabTextNodes.map((n) => Math.ceil(n.height) + (compactLandscape ? 10 : 12)),
        );

        orderedTabs.forEach((td, i) => {
            const tx = padX + i * (tabW + tabGap);
            const tabC = new Container();
            tabC.position.set(tx, cursorY);
            tabC.eventMode = 'static';
            tabC.cursor = 'pointer';
            tabC.hitArea = new Rectangle(0, 0, tabW, tabH);

            const bg = new Graphics();
            const drawTab = (hover: boolean) => {
                bg.clear();
                bg.roundRect(0, 0, tabW, tabH, 10).fill({
                    color: td.active ? td.activeColor : hover ? 0x081f30 : 0x05121d,
                    alpha: td.active ? 0.25 : 0.96,
                });
                bg.roundRect(0, 0, tabW, tabH, 10).stroke({
                    color: td.active ? td.activeBorder : 0x0297de,
                    width: td.active ? 1.6 : 1,
                    alpha: td.active ? 0.95 : 0.25,
                });
                tabTextNodes[i].style.fill = td.active || hover ? 0xf8fafc : 0x94a3b8;
            };
            drawTab(false);
            tabTextNodes[i].position.set(tabW / 2, tabH / 2);
            tabC.addChild(bg, tabTextNodes[i]);

            tabC.on('pointerover', () => {
                drawTab(true);
                requestRender();
            });
            tabC.on('pointerout', () => {
                drawTab(false);
                requestRender();
            });
            tabC.on('pointerdown', (e) => e.stopPropagation());
            tabC.on('pointertap', (e) => {
                e.stopPropagation();
                goToCard(td.targetIdx, true);
            });
            elements.push(tabC);
        });
        cursorY += tabH + Math.round((compactLandscape ? 6 : 10) * scale);

        // --- Pre-measure bottom controls so the scroll viewport receives maximum available height ---
        const ctaPalette = getButtonPalette('primary');
        const ctaStr = isLastSlide
            ? `🚀  ${tr(lang, 'guideLetsPlay')}`
            : rtl
            ? `${tr(lang, 'guideNextBtn', { n: String(currentSlide + 1), total: String(totalSlides) })}  ←`
            : `${tr(lang, 'guideNextBtn', { n: String(currentSlide + 1), total: String(totalSlides) })}  →`;
        const ctaText = createPopupText(
            ctaStr,
            {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: Math.max(uiScaleActive ? effMinBodyPx : 0, Math.round((compactLandscape ? 13 : 14) * scale)),
                fontWeight: '900',
                fill: ctaPalette.text,
                align: 'center',
                wordWrap: true,
                wordWrapWidth: Math.max(120, innerW - 24),
            },
            rtl,
        );
        ctaText.anchor.set(0.5);
        ctaText.eventMode = 'none';
        const ctaH = Math.max(
            effMinButtonH,
            compactLandscape ? 36 : 44,
            Math.round((compactLandscape ? 38 : 44) * scale),
            Math.ceil(ctaText.height) + 14,
        );

        const navRowH = Math.max(
            compactLandscape ? 32 : 36,
            Math.round((compactLandscape ? 32 : 36) * scale),
            uiScaleActive ? Math.min(effMinButtonH, 52) : 0,
        );
        const bottomGapBeforeNav = Math.round((compactLandscape ? 6 : 10) * scale);
        const navDividerSpace = Math.round((compactLandscape ? 6 : 10) * scale);
        const ctaTopGap = Math.round((compactLandscape ? 6 : 10) * scale);
        const footerTotalH =
            bottomGapBeforeNav + navDividerSpace + navRowH + ctaTopGap + ctaH + padY;

        const scrollAvailH = Math.max(72, maxCardH - cursorY - footerTotalH);

        // --- 3. Scrollable Card Content via reusable createPixiScrollPanel ---
        scrollPanel = createPixiScrollPanel({
            app,
            width: innerW,
            height: scrollAvailH,
            rtl,
            showScrollbar: true,
            scrollbarWidth: 6,
            enableKeyboardArrows: true,
            onHorizontalSwipe: handleHorizontalSwipe,
            onUserInteract: pauseAutoPlayFromUser,
            onRequestRender: requestRender,
        });
        scrollPanel.container.position.set(padX, cursorY);

        const contentW = scrollPanel.getContentWidth();
        const textMaxW = Math.max(
            160,
            Math.min(contentW - 14, Math.round((isLandscape ? 640 : 520) * scale)),
        );
        const contentCenterX = rtl
            ? contentW / 2 + (innerW - contentW)
            : contentW / 2;

        const buildCardBody = (compactFit: boolean): number => {
            bulletRowTargets = [];
            markParentRenderGroupDirty(scrollPanel!.content);
            const prevContent = scrollPanel!.content.removeChildren();
            for (const c of prevContent) {
                safeDestroyPixiChild(c, { children: true });
            }

            const cullEntries: PixiScrollCullEntry[] = [];
            let cy = Math.max(2, Math.round((compactFit ? 3 : 6) * scale));
            const sectionGap = Math.max(4, Math.round((compactFit ? 5 : 8) * scale));
            const iconGap = Math.max(3, Math.round((compactFit ? 4 : 6) * scale));

            // Badge pill
            const badgeText = createPopupText(
                `★  ${activeCard.badge}  ★`,
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.max(uiScaleActive ? Math.max(10.5, Math.round(effMinBodyPx * 0.85)) : 0, Math.round(10.5 * scale)),
                    fontWeight: '900',
                    fill: accentHex,
                    align: 'center',
                    wordWrap: true,
                    wordWrapWidth: Math.max(120, textMaxW - 24),
                },
                rtl,
            );
            const badgeW = Math.min(textMaxW, Math.ceil(badgeText.width) + 24);
            const badgeH = Math.max(22, Math.ceil(badgeText.height) + (compactFit ? 6 : 8));
            const badgeC = new Container();
            badgeC.position.set(Math.round(contentCenterX - badgeW / 2), cy);
            badgeC.eventMode = 'none';
            const badgeBg = new Graphics();
            badgeBg.roundRect(0, 0, badgeW, badgeH, badgeH / 2).fill({ color: accentHex, alpha: 0.14 });
            badgeBg.roundRect(0, 0, badgeW, badgeH, badgeH / 2).stroke({ color: accentHex, width: 1.2, alpha: 0.55 });
            badgeText.anchor.set(0.5);
            badgeText.position.set(badgeW / 2, badgeH / 2);
            badgeC.addChild(badgeBg, badgeText);
            scrollPanel!.content.addChild(badgeC);
            cullEntries.push({ node: badgeC, y: cy, height: badgeH });
            cy += badgeH + sectionGap;

            // Icon
            const iconText = new Text({
                text: activeCard.icon,
                style: {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.round((compactLandscape ? 32 : 38) * scale),
                    align: 'center',
                    fill: 0xffffff,
                },
            });
            iconText.anchor.set(0.5, 0);
            iconText.position.set(contentCenterX, cy);
            iconText.eventMode = 'none';
            const iconH = Math.ceil(iconText.height);
            scrollPanel!.content.addChild(iconText);
            cullEntries.push({ node: iconText, y: cy, height: iconH });
            cy += iconH + iconGap;

            // Slide Title
            const slideTitle = createPopupText(
                activeCard.title,
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.max(uiScaleActive ? effMinTitlePx : 0, Math.round(16.5 * scale)),
                    fontWeight: '900',
                    fill: accentHex,
                    align: 'center',
                    wordWrap: true,
                    wordWrapWidth: textMaxW,
                    dropShadow: {
                        color: accentHex,
                        alpha: 0.45,
                        distance: 0,
                        blur: 6,
                        angle: 0,
                    },
                },
                rtl,
            );
            slideTitle.anchor.set(0.5, 0);
            slideTitle.position.set(contentCenterX, cy);
            slideTitle.eventMode = 'none';
            const titleH = Math.ceil(slideTitle.height);
            scrollPanel!.content.addChild(slideTitle);
            cullEntries.push({ node: slideTitle, y: cy, height: titleH });
            cy += titleH + sectionGap;

            // Main Description
            const descFontSize = Math.max(uiScaleActive ? effMinBodyPx : 0, Math.round(13 * scale));
            const descLineRatio = compactFit ? 1.36 : 1.48;
            const descText = createPopupText(
                activeCard.content,
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: descFontSize,
                    fontWeight: '600',
                    fill: 0xf1f5f9,
                    align: isLandscape ? (rtl ? 'right' : 'left') : 'center',
                    lineHeight: Math.round(descFontSize * descLineRatio),
                    wordWrap: true,
                    wordWrapWidth: textMaxW,
                },
                rtl,
            );
            descText.eventMode = 'none';
            if (isLandscape) {
                if (rtl) {
                    descText.anchor.set(1, 0);
                    descText.position.set(contentCenterX + textMaxW / 2, cy);
                } else {
                    descText.anchor.set(0, 0);
                    descText.position.set(contentCenterX - textMaxW / 2, cy);
                }
            } else {
                descText.anchor.set(0.5, 0);
                descText.position.set(contentCenterX, cy);
            }
            const descH = Math.ceil(descText.height);
            scrollPanel!.content.addChild(descText);
            cullEntries.push({ node: descText, y: cy, height: descH });
            cy += descH;

            // Optional Bullets Box (RTL-aware bullet alignment, per-bullet containers for scrollToItem + highlight)
            if (activeCard.bullets && activeCard.bullets.length > 0) {
                cy += Math.max(6, Math.round((compactFit ? 8 : 12) * scale));
                const boxW = textMaxW;
                const boxPadX = Math.round(12 * scale);
                const boxPadY = Math.max(5, Math.round((compactFit ? 7 : 10) * scale));
                const rowGap = Math.max(4, Math.round((compactFit ? 5 : 7) * scale));
                const rowPadY = Math.round(4 * scale);
                const bulletFontSize = Math.max(uiScaleActive ? effMinBodyPx : 0, Math.round(12 * scale));
                const bulletLineRatio = compactFit ? 1.3 : 1.38;
                const markerW = Math.round(20 * scale);
                const bulletWrapW = Math.max(120, boxW - boxPadX * 2 - markerW - 6);

                const bulletBox = new Container();
                const boxStartY = cy;
                bulletBox.position.set(Math.round(contentCenterX - boxW / 2), boxStartY);
                bulletBox.eventMode = 'none';

                const rowContainers: Container[] = [];
                let by = boxPadY;
                activeCard.bullets.forEach((rawBullet, idx) => {
                    const numMatch = rawBullet.match(/^(\d+)\.\s*(.*)$/);
                    const isNumberedStep = activeCard.part === 'walkthrough' && activeCard.stepNumber === 3;
                    const marker = numMatch ? `${numMatch[1]}.` : isNumberedStep ? `${idx + 1}.` : '•';
                    const bodyStr = numMatch ? numMatch[2] : rawBullet.replace(/^[•✓]+\s*/, '');

                    const markerNode = new Text({
                        text: marker,
                        style: {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: bulletFontSize,
                            fontWeight: '900',
                            fill: 0xfc734d,
                            align: rtl ? 'right' : 'left',
                        },
                    });
                    const bodyNode = createPopupText(
                        bodyStr,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: bulletFontSize,
                            fontWeight: '600',
                            fill: 0xf8fafc,
                            align: rtl ? 'right' : 'left',
                            lineHeight: Math.round(bulletFontSize * bulletLineRatio),
                            wordWrap: true,
                            wordWrapWidth: bulletWrapW,
                        },
                        rtl,
                    );
                    markerNode.eventMode = 'none';
                    bodyNode.eventMode = 'none';

                    const textH = Math.max(Math.ceil(markerNode.height), Math.ceil(bodyNode.height));
                    const rowH = textH + rowPadY * 2;
                    const rowC = new Container();
                    const rowLocalY = by - rowPadY;
                    rowC.position.set(0, rowLocalY);
                    rowC.eventMode = 'none';

                    const rowBg = new Graphics();
                    rowBg.eventMode = 'none';

                    if (rtl) {
                        markerNode.anchor.set(1, 0);
                        markerNode.position.set(boxW - boxPadX, rowPadY);
                        bodyNode.anchor.set(1, 0);
                        bodyNode.position.set(boxW - boxPadX - markerW - 4, rowPadY);
                    } else {
                        markerNode.anchor.set(0, 0);
                        markerNode.position.set(boxPadX, rowPadY);
                        bodyNode.anchor.set(0, 0);
                        bodyNode.position.set(boxPadX + markerW, rowPadY);
                    }

                    rowC.addChild(rowBg, markerNode, bodyNode);
                    rowContainers.push(rowC);
                    bulletRowTargets.push({ container: rowC, bg: rowBg, w: boxW, h: rowH, highlighted: false });
                    cullEntries.push({ node: rowC, y: boxStartY + rowLocalY, height: rowH });
                    by += textH + (idx < activeCard.bullets!.length - 1 ? rowGap : 0);
                });

                const boxH = by + boxPadY;
                const boxBg = new Graphics();
                boxBg.roundRect(0, 0, boxW, boxH, 12).fill({ color: 0x05121d, alpha: 0.98 });
                boxBg.roundRect(0, 0, boxW, boxH, 12).stroke({ color: 0x0297de, width: 1.2, alpha: 0.35 });
                bulletBox.addChild(boxBg, ...rowContainers);
                scrollPanel!.content.addChild(bulletBox);
                scrollPanel!.setItems(rowContainers);
                cullEntries.push({ node: boxBg, y: boxStartY, height: boxH });
                if (highlightedBulletIdx !== null) {
                    applyBulletHighlight(highlightedBulletIdx);
                }
                cy += boxH;
            }

            const bottomPad = compactFit
                ? Math.max(4, Math.min(Math.round(12 * scale), scrollAvailH - cy))
                : Math.round(20 * scale);
            const totalH = cy + bottomPad;
            if (!activeCard.bullets || activeCard.bullets.length === 0) {
                const endAnchor = new Container();
                endAnchor.position.set(0, Math.max(0, totalH - 4));
                endAnchor.eventMode = 'none';
                scrollPanel!.content.addChild(endAnchor);
                scrollPanel!.setItems([badgeC, descText, endAnchor]);
            }
            scrollPanel!.registerCullNodes(cullEntries);
            return totalH;
        };

        let totalContentH = buildCardBody(false);
        const rawOverflow = totalContentH - scrollAvailH;
        if (rawOverflow > 0 && rawOverflow < 16) {
            totalContentH = Math.min(scrollAvailH, buildCardBody(true));
        }
        const actualViewportH = Math.min(scrollAvailH, Math.max(Math.round((compactLandscape ? 120 : 170) * scale), totalContentH));
        if (actualViewportH !== scrollAvailH) {
            scrollPanel.setViewportSize(innerW, actualViewportH, rtl);
        }
        scrollPanel.setContentHeight(totalContentH);
        if (prevScrollY > 0) {
            scrollPanel.scrollTo(prevScrollY);
        }
        lastMetrics = {
            cardIndex: currentSlide,
            screenW: sw,
            screenH: sh,
            viewportH: actualViewportH,
            contentH: totalContentH,
            overflowPx: Math.max(0, totalContentH - actualViewportH),
            bulletCount: activeCard.bullets?.length ?? 0,
        };
        elements.push(scrollPanel.container);
        cursorY += actualViewportH + bottomGapBeforeNav;

        // --- 4. Divider + Nav Row (Prev Arrow, 20 Dots, Next Arrow — mirrored in RTL) ---
        const navDiv = new Graphics();
        navDiv.rect(padX, cursorY, innerW, 1).fill({ color: 0x0297de, alpha: 0.28 });
        navDiv.eventMode = 'none';
        elements.push(navDiv);
        cursorY += navDividerSpace;

        const arrowBtnSize = Math.max(38, navRowH);
        const makeArrowBtn = (symbol: string, disabled: boolean, onTap: () => void, xPos: number) => {
            const btn = new Container();
            btn.position.set(xPos, cursorY);
            btn.eventMode = 'static';
            btn.cursor = disabled ? 'not-allowed' : 'pointer';
            btn.alpha = disabled ? 0.3 : 1;
            btn.hitArea = new Rectangle(0, 0, arrowBtnSize, arrowBtnSize);

            const bg = new Graphics();
            const drawArrow = (hover: boolean) => {
                bg.clear();
                bg.roundRect(0, 0, arrowBtnSize, arrowBtnSize, 12).fill({
                    color: hover && !disabled ? 0x081f30 : 0x05121d,
                    alpha: 0.98,
                });
                bg.roundRect(0, 0, arrowBtnSize, arrowBtnSize, 12).stroke({
                    color: hover && !disabled ? 0x38bdf8 : 0x0297de,
                    width: 1.4,
                    alpha: 0.5,
                });
            };
            drawArrow(false);
            const txt = new Text({
                text: symbol,
                style: {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.round(16 * scale),
                    fontWeight: '900',
                    fill: 0xf8fafc,
                    align: 'center',
                },
            });
            txt.anchor.set(0.5);
            txt.position.set(arrowBtnSize / 2, arrowBtnSize / 2);
            txt.eventMode = 'none';
            btn.addChild(bg, txt);

            if (!disabled) {
                btn.on('pointerover', () => {
                    drawArrow(true);
                    requestRender();
                });
                btn.on('pointerout', () => {
                    drawArrow(false);
                    requestRender();
                });
                btn.on('pointerdown', (e) => e.stopPropagation());
                btn.on('pointertap', (e) => {
                    e.stopPropagation();
                    onTap();
                });
            } else {
                btn.on('pointerdown', (e) => e.stopPropagation());
                btn.on('pointertap', (e) => e.stopPropagation());
            }
            return btn;
        };

        // In LTR: Left=Prev(←), Right=Next(→). In RTL (mirrored): Right=Prev(→), Left=Next(←)
        const prevBtn = rtl
            ? makeArrowBtn('→', currentSlide === 0, prevSlide, cardW - padX - arrowBtnSize)
            : makeArrowBtn('←', currentSlide === 0, prevSlide, padX);
        const nextBtn = rtl
            ? makeArrowBtn('←', false, nextSlide, padX)
            : makeArrowBtn('→', false, nextSlide, cardW - padX - arrowBtnSize);
        elements.push(prevBtn, nextBtn);

        // Dots centered between Prev & Next buttons (right-to-left order when rtl=true)
        const dotsZoneW = Math.max(120, innerW - arrowBtnSize * 2 - 12);
        const activeDotW = Math.max(12, Math.min(18, Math.round(dotsZoneW / (totalSlides + 6))));
        const inactiveDotSize = Math.max(4, Math.min(7, Math.round(activeDotW * 0.44)));
        const dotGap = Math.max(2, Math.min(6, Math.floor((dotsZoneW - activeDotW - (totalSlides - 1) * inactiveDotSize) / Math.max(1, totalSlides - 1))));
        const totalDotsW = activeDotW + (totalSlides - 1) * inactiveDotSize + (totalSlides - 1) * dotGap;
        let dotCursorX = padX + arrowBtnSize + 6 + Math.max(0, (dotsZoneW - totalDotsW) / 2);
        const dotCenterY = cursorY + arrowBtnSize / 2;

        for (let visualPos = 0; visualPos < totalSlides; visualPos++) {
            const idx = rtl ? totalSlides - 1 - visualPos : visualPos;
            const isAct = idx === currentSlide;
            const dotW = isAct ? activeDotW : inactiveDotSize;
            const dotH = isAct ? Math.max(6, Math.round(inactiveDotSize * 1.2)) : inactiveDotSize;

            const dotHitW = Math.max(14, dotW + dotGap);
            const dotC = new Container();
            dotC.position.set(Math.round(dotCursorX + dotW / 2 - dotHitW / 2), dotCenterY - 14);
            dotC.eventMode = 'static';
            dotC.cursor = 'pointer';
            dotC.hitArea = new Rectangle(0, 0, dotHitW, 28);

            const dotG = new Graphics();
            const drawDot = (hover: boolean) => {
                dotG.clear();
                dotG.roundRect(
                    Math.round((dotHitW - dotW) / 2),
                    Math.round(14 - dotH / 2),
                    dotW,
                    dotH,
                    dotH / 2,
                ).fill({
                    color: isAct ? 0x0297de : hover ? 0x38bdf8 : 0x94a3b8,
                    alpha: isAct || hover ? 0.96 : 0.45,
                });
            };
            drawDot(false);
            dotC.addChild(dotG);
            dotC.on('pointerover', () => {
                drawDot(true);
                requestRender();
            });
            dotC.on('pointerout', () => {
                drawDot(false);
                requestRender();
            });
            dotC.on('pointerdown', (e) => e.stopPropagation());
            dotC.on('pointertap', (e) => {
                e.stopPropagation();
                goToCard(idx, true);
            });
            elements.push(dotC);
            dotCursorX += dotW + dotGap;
        }
        cursorY += arrowBtnSize + ctaTopGap;

        // --- 5. Bottom Final CTA / Next (N/20) Button ---
        const ctaBtn = new Container();
        ctaBtn.position.set(padX, cursorY);
        ctaBtn.eventMode = 'static';
        ctaBtn.cursor = 'pointer';
        ctaBtn.hitArea = new Rectangle(0, 0, innerW, ctaH);
        const ctaBg = new Graphics();
        let ctaVisualState: 'idle' | 'hover' | 'press' | 'up' | '' = '';
        const drawCtaBg = (state: 'idle' | 'hover' | 'press' | 'up', fillColor: number, hiAlpha: number) => {
            if (ctaVisualState === state || ctaBg.destroyed) return;
            ctaVisualState = state;
            ctaBg.clear();
            ctaBg.roundRect(0, 0, innerW, ctaH, 14).fill({ color: fillColor, alpha: 0.98 });
            ctaBg.roundRect(0, 0, innerW, ctaH, 14).stroke({ color: ctaPalette.border, width: 2, alpha: 0.92 });
            if (hiAlpha > 0) {
                ctaBg.roundRect(4, 2, Math.max(8, innerW - 8), Math.max(4, ctaH * 0.36), 10).fill({
                    color: 0xffffff,
                    alpha: hiAlpha,
                });
            }
        };
        drawCtaBg('idle', ctaPalette.fill, 0.14);
        ctaText.position.set(innerW / 2, ctaH / 2);
        ctaBtn.addChild(ctaBg, ctaText);

        let ctaPressed = false;
        ctaBtn.on('pointerover', () => {
            if (!ctaPressed) {
                drawCtaBg('hover', ctaPalette.hoverFill, 0.2);
                requestRender();
            }
        });
        ctaBtn.on('pointerout', () => {
            ctaPressed = false;
            ctaBtn.scale.set(1);
            ctaBtn.position.set(padX, cursorY);
            drawCtaBg('idle', ctaPalette.fill, 0.14);
            requestRender();
        });
        ctaBtn.on('pointerdown', (e) => {
            e.stopPropagation();
            ctaPressed = true;
            ctaBtn.scale.set(0.98);
            ctaBtn.position.set(padX + innerW * 0.01, cursorY + ctaH * 0.01);
            drawCtaBg('press', ctaPalette.pressFill, 0.06);
            requestRender();
        });
        ctaBtn.on('pointerup', (e) => {
            e.stopPropagation();
            if (!ctaPressed) return;
            ctaPressed = false;
            ctaBtn.scale.set(1);
            ctaBtn.position.set(padX, cursorY);
            drawCtaBg('up', ctaPalette.hoverFill, 0.16);
            requestRender();
        });
        ctaBtn.on('pointerupoutside', () => {
            ctaPressed = false;
            ctaBtn.scale.set(1);
            ctaBtn.position.set(padX, cursorY);
            drawCtaBg('idle', ctaPalette.fill, 0.14);
            requestRender();
        });
        ctaBtn.on('pointertap', (e) => {
            e.stopPropagation();
            ctaPressed = false;
            ctaBtn.scale.set(1);
            ctaBtn.position.set(padX, cursorY);
            drawCtaBg('idle', ctaPalette.fill, 0.14);
            nextSlide();
        });
        elements.push(ctaBtn);
        cursorY += ctaH + padY;

        const cardH = cursorY;

        // Card frosted background & glowing border
        const cardBg = new Graphics();
        cardBg.roundRect(-4, -4, cardW + 8, cardH + 8, 24).fill({ color: 0x0297de, alpha: 0.16 });
        cardBg.roundRect(0, 0, cardW, cardH, 20).fill({ color: 0x061522, alpha: 0.97 });
        cardBg.roundRect(0, 0, cardW, cardH, 20).stroke({ color: 0x0297de, width: 2, alpha: 0.78 });
        cardBg.roundRect(12, 3, Math.max(24, cardW - 24), 3, 2).fill({ color: 0x38bdf8, alpha: 0.3 });

        card.hitArea = new Rectangle(0, 0, cardW, cardH);
        card.addChild(cardBg, ...elements);

        const maxFitH = Math.max(200, sh - 20);
        const fitScale = uiScaleActive ? 1 : (cardH > maxFitH ? maxFitH / cardH : 1);
        card.scale.set(fitScale);
        card.position.set(Math.round((sw - cardW * fitScale) / 2), Math.round((sh - cardH * fitScale) / 2));
        if (uiScaleActive) {
            setDevEffectiveUiScale({
                setting: uiScaleSetting,
                scale,
                active: true,
                surfaceKind: 'howto',
            });
        }
        } finally {
            buildingLayout = false;
        }
        requestRender();
            },
            {
                stepId: `howto.card.${currentSlide + 1}`,
                language: currentConfig.lang,
            },
            () => {
                clearCardChildren();
                requestRender();
            },
        );
    };

    return {
        container,
        show(config: PixiHowToShowConfig) {
            if (destroyed) return;
            clearAutoPlayTimer();
            const total = buildHowToPlayCards(config.lang || 'en').length;
            currentConfig = config;
            if (typeof config.initialCard === 'number' && Number.isFinite(config.initialCard)) {
                currentSlide = Math.max(0, Math.min(total - 1, Math.round(config.initialCard)));
            } else if (!container.visible) {
                currentSlide = 0;
            }
            if (config.autoPlaySpeed) {
                autoPlaySpeed = config.autoPlaySpeed;
            }
            autoPlayMode = config.autoPlay ? 'playing' : 'off';
            resumeBulletIdx = 0;
            highlightedBulletIdx = null;
            howToBackdropDown = false;
            container.visible = true;
            syncHowToLessonActive();
            const showWdTok = beginDevWatchdog('lesson_step', {
                stepId: `howto.card.${currentSlide + 1}`,
                language: config.lang || 'en',
            });
            howToStepWatchdogToken = showWdTok;
            renderLayout();
            scrollPanel?.scrollTo(0);
            startHowToCardAudio(currentSlide, config.lang || 'en');
            config.onAutoPlayChange?.(autoPlayMode);
            if (autoPlayMode === 'playing') {
                scheduleAutoPlayForCurrentCard(0);
            }
            settleHowToWatchdog(showWdTok, () => config.onReady?.());
        },
        goToCard(index: number) {
            goToCard(index, true);
        },
        setLang(nextLang: string) {
            if (destroyed || !currentConfig) return;
            if (currentConfig.lang === nextLang) return;
            currentConfig = { ...currentConfig, lang: nextLang };
            if (container.visible) {
                renderLayout();
                startHowToCardAudio(currentSlide, nextLang);
                if (autoPlayMode === 'playing') {
                    scheduleAutoPlayForCurrentCard(resumeBulletIdx);
                }
            }
        },
        getCardIndex() {
            return currentSlide;
        },
        setAutoPlay(enabled: boolean, speed?: PixiHowToAutoPlaySpeed) {
            if (destroyed) return;
            if (speed) autoPlaySpeed = speed;
            clearAutoPlayTimer();
            scrollPanel?.stopAnimation();
            autoPlayMode = enabled ? 'playing' : 'off';
            if (!enabled) {
                highlightedBulletIdx = null;
                resumeBulletIdx = 0;
            }
            syncHowToLessonActive();
            currentConfig?.onAutoPlayChange?.(autoPlayMode);
            if (container.visible && currentConfig) {
                renderLayout();
                if (enabled) {
                    scheduleAutoPlayForCurrentCard(0);
                } else {
                    applyBulletHighlight(null);
                }
            }
        },
        setAutoPlaySpeed(speed: PixiHowToAutoPlaySpeed) {
            if (destroyed || autoPlaySpeed === speed) return;
            autoPlaySpeed = speed;
            if (autoPlayMode === 'playing' && container.visible && currentConfig) {
                scheduleAutoPlayForCurrentCard(resumeBulletIdx);
            }
        },
        pauseAutoPlay() {
            if (destroyed || autoPlayMode !== 'playing') return;
            pauseAutoPlayFromUser();
        },
        resumeAutoPlay() {
            resumeAutoPlay();
        },
        getAutoPlayMode() {
            return autoPlayMode;
        },
        scrollToItem(index: number, duration = 450, align: 'top' | 'center' | 'nearest' = 'center') {
            scrollPanel?.scrollToItem(index, duration, align);
        },
        getMetrics() {
            return lastMetrics ? { ...lastMetrics } : null;
        },
        hide() {
            clearHowToReadyTimer();
            stopCoachAudio();
            activeCardAudioDurationMs = null;
            finishDevWatchdog('lesson_step');
            if (destroyed || !container.visible) {
                clearAutoPlayTimer();
                autoPlayMode = 'off';
                syncHowToLessonActive();
                currentConfig = null;
                return;
            }
            clearAutoPlayTimer();
            autoPlayMode = 'off';
            highlightedBulletIdx = null;
            resumeBulletIdx = 0;
            lastMetrics = null;
            currentConfig?.onAutoPlayChange?.('off');
            currentConfig = null;
            container.visible = false;
            syncHowToLessonActive();
            clearCardChildren();
            backdrop.clear();
            requestRender();
        },
        resize() {
            if (destroyed || !container.visible || !currentConfig) return;
            renderLayout();
            if (autoPlayMode === 'playing') {
                scheduleAutoPlayForCurrentCard(resumeBulletIdx);
            }
        },
        isVisible() {
            return !destroyed && container.visible;
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            clearHowToReadyTimer();
            stopCoachAudio();
            finishDevWatchdog('lesson_step');
            unsubAutoHold();
            unsubHowToVoice();
            clearAutoPlayTimer();
            autoPlayMode = 'off';
            syncHowToLessonActive();
            currentConfig = null;
            window.removeEventListener('keydown', onKeyDown);
            clearCardChildren();
            safeDestroyPixiChild(container, { children: true });
        },
    };
}


