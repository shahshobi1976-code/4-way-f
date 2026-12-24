import {
    Container,
    Graphics,
    Rectangle,
    Text,
    type Application,
    type FederatedPointerEvent,
} from 'pixi.js';
import {
    safeDestroyPixiChild,
    scheduleSafePixiRender,
} from './pixiApp';
import {
    POPUP_FONT_FAMILY,
    POPUP_MONO_FAMILY,
    createPopupText,
    createPixiScrollPanel,
    getButtonPalette,
    resolvePopupTextLayout,
    type PixiPopupButtonVariant,
    type PixiScrollCullEntry,
    type PixiScrollPanelController,
} from './pixiPopup';

export interface PixiFormControlHandle {
    readonly id: string;
    readonly container: Container;
    readonly height: number;
}

export function tagControlId(container: Container, id: string): void {
    container.label = id;
    (container as any).__controlId = id;
}

export function getPixiControlId(node: Container): string | null {
    const tagged = (node as any).__controlId;
    if (typeof tagged === 'string' && tagged.length > 0) return tagged;
    if (typeof node.label === 'string' && node.label.length > 0) return node.label;
    return null;
}

export function findPixiControlById(root: Container, id: string): Container | null {
    if (getPixiControlId(root) === id) return root;
    for (const child of root.children) {
        if (child instanceof Container) {
            const found = findPixiControlById(child, id);
            if (found) return found;
        }
    }
    return null;
}

// ============================================================================
// 1. SECTION HEADER & DIVIDER
// ============================================================================

export interface PixiDividerOptions {
    id: string;
    width: number;
    color?: number;
    alpha?: number;
    thickness?: number;
}

export function createPixiDivider(opts: PixiDividerOptions): PixiFormControlHandle {
    const c = new Container();
    tagControlId(c, opts.id);
    c.eventMode = 'none';
    const thickness = Math.max(1, opts.thickness ?? 1);
    const g = new Graphics();
    g.rect(0, 0, Math.max(1, opts.width), thickness).fill({
        color: opts.color ?? 0x0297de,
        alpha: opts.alpha ?? 0.28,
    });
    c.addChild(g);
    return { id: opts.id, container: c, height: thickness };
}

export interface PixiSectionHeaderOptions {
    id: string;
    title: string;
    icon?: string;
    rightText?: string;
    rightColor?: number;
    titleColor?: number;
    width: number;
    scale: number;
    rtl: boolean;
    withDivider?: boolean;
}

export function createPixiSectionHeader(opts: PixiSectionHeaderOptions): PixiFormControlHandle {
    const {
        id,
        title,
        icon,
        rightText,
        rightColor = 0xfc734d,
        titleColor = 0x38bdf8,
        width,
        scale,
        rtl,
        withDivider = true,
    } = opts;

    const c = new Container();
    tagControlId(c, id);
    c.eventMode = 'none';

    const labelStr = icon
        ? rtl
            ? `${title} ${icon}`
            : `${icon} ${title}`
        : title;

    let rightNode: Text | null = null;
    let rightW = 0;
    if (rightText) {
        rightNode = createPopupText(
            rightText,
            {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: Math.round(10.5 * scale),
                fontWeight: '800',
                fill: rightColor,
                align: 'center',
            },
            rtl,
        );
        rightNode.anchor.set(rtl ? 0 : 1, 0.5);
        rightW = Math.ceil(rightNode.width) + Math.round(8 * scale);
    }

    const titleNode = createPopupText(
        labelStr,
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize: Math.round(12 * scale),
            fontWeight: '900',
            fill: titleColor,
            align: rtl ? 'right' : 'left',
            wordWrap: true,
            wordWrapWidth: Math.max(110, width - rightW),
        },
        rtl,
    );
    titleNode.anchor.set(rtl ? 1 : 0, 0.5);

    const rowH = Math.max(
        Math.round(22 * scale),
        Math.ceil(titleNode.height),
        rightNode ? Math.ceil(rightNode.height) : 0,
    );

    if (rtl) {
        titleNode.position.set(width, rowH / 2);
        if (rightNode) rightNode.position.set(0, rowH / 2);
    } else {
        titleNode.position.set(0, rowH / 2);
        if (rightNode) rightNode.position.set(width, rowH / 2);
    }

    c.addChild(titleNode);
    if (rightNode) c.addChild(rightNode);

    let totalH = rowH;
    if (withDivider) {
        const divY = rowH + Math.round(4 * scale);
        const g = new Graphics();
        g.rect(0, divY, width, 1).fill({ color: 0x0297de, alpha: 0.25 });
        c.addChild(g);
        totalH = divY + 1;
    }

    return { id, container: c, height: totalH };
}

// ============================================================================
// 2. TOGGLE SWITCH
// ============================================================================

export interface PixiToggleOptions {
    id: string;
    label: string;
    sublabel?: string;
    value: boolean;
    disabled?: boolean;
    width: number;
    scale: number;
    rtl: boolean;
    onChange: (next: boolean) => void;
    requestRender: () => void;
}

export interface PixiToggleHandle extends PixiFormControlHandle {
    getValue(): boolean;
    setValue(v: boolean): void;
}

export function createPixiToggle(opts: PixiToggleOptions): PixiToggleHandle {
    const {
        id,
        label,
        sublabel,
        disabled = false,
        width,
        scale,
        rtl,
        onChange,
        requestRender,
    } = opts;
    let current = Boolean(opts.value);

    const padX = Math.round(12 * scale);
    const padY = Math.round(9 * scale);
    const switchW = Math.max(44, Math.round(46 * scale));
    const switchH = Math.max(26, Math.round(26 * scale));
    const textGap = Math.round(10 * scale);
    const textWrapW = Math.max(100, width - padX * 2 - switchW - textGap);

    const lblNode = createPopupText(
        label,
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize: Math.round(12 * scale),
            fontWeight: '800',
            fill: 0xf8fafc,
            align: rtl ? 'right' : 'left',
            wordWrap: true,
            wordWrapWidth: textWrapW,
        },
        rtl,
    );
    lblNode.eventMode = 'none';

    let subNode: Text | null = null;
    if (sublabel) {
        subNode = createPopupText(
            sublabel,
            {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: Math.round(10 * scale),
                fontWeight: '600',
                fill: 0x94a3b8,
                align: rtl ? 'right' : 'left',
                wordWrap: true,
                wordWrapWidth: textWrapW,
            },
            rtl,
        );
        subNode.eventMode = 'none';
    }

    const textBlockH = Math.ceil(lblNode.height) + (subNode ? Math.ceil(subNode.height) + 3 : 0);
    const rowH = Math.max(44, Math.round(44 * scale), Math.max(switchH, textBlockH) + padY * 2);

    const c = new Container();
    tagControlId(c, id);
    c.eventMode = 'static';
    c.cursor = disabled ? 'not-allowed' : 'pointer';
    c.alpha = disabled ? 0.55 : 1;
    c.hitArea = new Rectangle(0, 0, width, rowH);

    const rowBg = new Graphics();
    const switchG = new Graphics();
    let hovering = false;
    let lastDrawKey = '';

    const draw = (press = false) => {
        if (rowBg.destroyed || switchG.destroyed) return;
        const nextKey = `${current ? 1 : 0}|${hovering ? 1 : 0}|${press ? 1 : 0}`;
        if (nextKey === lastDrawKey) return;
        lastDrawKey = nextKey;

        rowBg.clear();
        rowBg
            .roundRect(0, 0, width, rowH, 12)
            .fill({ color: press ? 0x071a29 : hovering && !disabled ? 0x082338 : 0x05121d, alpha: 0.96 });
        rowBg.roundRect(0, 0, width, rowH, 12).stroke({
            color: hovering && !disabled ? 0x38bdf8 : current ? 0x00ff66 : 0x0297de,
            width: hovering ? 1.5 : 1.1,
            alpha: hovering ? 0.72 : current ? 0.45 : 0.3,
        });

        const sx = rtl ? padX : width - padX - switchW;
        const sy = Math.round((rowH - switchH) / 2);
        const r = switchH / 2;
        const knobR = Math.round(switchH * 0.38);
        const knobOnX = rtl ? sx + r : sx + switchW - r;
        const knobOffX = rtl ? sx + switchW - r : sx + r;
        const knobX = current ? knobOnX : knobOffX;
        const knobY = sy + r;

        switchG.clear();
        switchG
            .roundRect(sx, sy, switchW, switchH, r)
            .fill({ color: current ? 0x00ff66 : 0x1e293b, alpha: current ? 0.92 : 0.96 });
        switchG.roundRect(sx, sy, switchW, switchH, r).stroke({
            color: current ? 0x86efac : 0x475569,
            width: 1.4,
            alpha: 0.9,
        });
        switchG.circle(knobX, knobY, knobR).fill({ color: current ? 0x02070a : 0xf8fafc, alpha: 1 });
    };

    const textTopY = Math.round((rowH - textBlockH) / 2);
    if (rtl) {
        lblNode.anchor.set(1, 0);
        lblNode.position.set(width - padX, textTopY);
        if (subNode) {
            subNode.anchor.set(1, 0);
            subNode.position.set(width - padX, textTopY + Math.ceil(lblNode.height) + 3);
        }
    } else {
        lblNode.anchor.set(0, 0);
        lblNode.position.set(padX, textTopY);
        if (subNode) {
            subNode.anchor.set(0, 0);
            subNode.position.set(padX, textTopY + Math.ceil(lblNode.height) + 3);
        }
    }

    draw(false);
    c.addChild(rowBg, lblNode);
    if (subNode) c.addChild(subNode);
    c.addChild(switchG);

    if (!disabled) {
        c.on('pointerover', () => {
            hovering = true;
            draw(false);
            requestRender();
        });
        c.on('pointerout', () => {
            hovering = false;
            draw(false);
            requestRender();
        });
        c.on('pointerdown', (e) => {
            e.stopPropagation();
            draw(true);
            requestRender();
        });
        c.on('pointerup', (e) => {
            e.stopPropagation();
            draw(false);
            requestRender();
        });
        c.on('pointerupoutside', () => {
            hovering = false;
            draw(false);
            requestRender();
        });
        c.on('pointertap', (e) => {
            e.stopPropagation();
            current = !current;
            draw(false);
            requestRender();
            onChange(current);
        });
    } else {
        c.on('pointerdown', (e) => e.stopPropagation());
        c.on('pointertap', (e) => e.stopPropagation());
    }

    return {
        id,
        container: c,
        height: rowH,
        getValue: () => current,
        setValue(v: boolean) {
            current = Boolean(v);
            draw(false);
            requestRender();
        },
    };
}

// ============================================================================
// 3. SLIDER (Touch Drag, Mouse, Keyboard Arrows, Step, Min/Max, Value Label)
// ============================================================================

export interface PixiSliderOptions {
    id: string;
    app: Application;
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    unitSuffix?: string;
    minLabel?: string;
    maxLabel?: string;
    disabled?: boolean;
    width: number;
    scale: number;
    rtl: boolean;
    onDragStart?: () => void;
    onDragEnd?: (finalValue: number) => void;
    onChange: (nextValue: number) => void;
    requestRender: () => void;
}

export interface PixiSliderHandle extends PixiFormControlHandle {
    getValue(): number;
    setValue(v: number): void;
}

export function createPixiSlider(opts: PixiSliderOptions): PixiSliderHandle {
    const {
        id,
        app,
        label,
        min,
        max,
        step = 1,
        unitSuffix = '',
        minLabel,
        maxLabel,
        disabled = false,
        width,
        scale,
        rtl,
        onDragStart,
        onDragEnd,
        onChange,
        requestRender,
    } = opts;

    const safeMin = Number.isFinite(min) ? min : 0;
    const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin + 1;
    const safeStep = Number.isFinite(step) && step > 0 ? step : 1;

    const snapVal = (raw: number): number => {
        const clamped = Math.max(safeMin, Math.min(safeMax, raw));
        const stepped = Math.round((clamped - safeMin) / safeStep) * safeStep + safeMin;
        const decimals = safeStep < 1 ? 2 : 0;
        return Number(Math.max(safeMin, Math.min(safeMax, stepped)).toFixed(decimals));
    };

    let current = snapVal(opts.value);

    const padX = Math.round(12 * scale);
    const padY = Math.round(10 * scale);
    const innerW = Math.max(120, width - padX * 2);

    const valNode = new Text({
        text: `${current}${unitSuffix}`,
        style: {
            fontFamily: POPUP_MONO_FAMILY,
            fontSize: Math.round(12 * scale),
            fontWeight: '900',
            fill: 0x38bdf8,
            align: 'center',
        },
    });
    valNode.eventMode = 'none';

    const lblNode = createPopupText(
        label,
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize: Math.round(12 * scale),
            fontWeight: '800',
            fill: 0xf8fafc,
            align: rtl ? 'right' : 'left',
            wordWrap: true,
            wordWrapWidth: Math.max(90, innerW - Math.ceil(valNode.width) - 16),
        },
        rtl,
    );
    lblNode.eventMode = 'none';

    const topRowH = Math.max(20, Math.ceil(lblNode.height), Math.ceil(valNode.height));
    const trackAreaH = Math.max(36, Math.round(36 * scale));
    const trackH = Math.max(7, Math.round(7 * scale));
    const knobR = Math.max(11, Math.round(11 * scale));

    let lowCaption: Text | null = null;
    let highCaption: Text | null = null;
    let captionH = 0;
    if (minLabel || maxLabel) {
        if (minLabel) {
            lowCaption = createPopupText(
                minLabel,
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.round(10 * scale),
                    fontWeight: '600',
                    fill: 0x94a3b8,
                    align: rtl ? 'right' : 'left',
                },
                rtl,
            );
            lowCaption.eventMode = 'none';
            captionH = Math.max(captionH, Math.ceil(lowCaption.height));
        }
        if (maxLabel) {
            highCaption = createPopupText(
                maxLabel,
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.round(10 * scale),
                    fontWeight: '600',
                    fill: 0x94a3b8,
                    align: rtl ? 'left' : 'right',
                },
                rtl,
            );
            highCaption.eventMode = 'none';
            captionH = Math.max(captionH, Math.ceil(highCaption.height));
        }
    }

    const totalH = padY + topRowH + 4 + trackAreaH + (captionH > 0 ? 2 + captionH : 0) + padY;

    const c = new Container();
    tagControlId(c, id);
    c.eventMode = 'static';
    c.alpha = disabled ? 0.55 : 1;

    const staticC = new Container();
    staticC.eventMode = 'none';
    const bg = new Graphics();
    const trackC = new Container();
    trackC.position.set(padX, padY + topRowH + 4);
    trackC.eventMode = 'static';
    trackC.cursor = disabled ? 'not-allowed' : 'pointer';
    // Generous hit box for thumb overhang & touch fingers
    trackC.hitArea = new Rectangle(-knobR, -4, innerW + knobR * 2, trackAreaH + 8);
    const trackG = new Graphics();
    trackC.addChild(trackG);

    let dragging = false;
    let focused = false;
    let hovering = false;
    let lastBgKey = '';
    let lastTrackKey = '';
    let lastValStr = `${current}${unitSuffix}`;

    const draw = () => {
        if (bg.destroyed || trackG.destroyed) return;
        const bgKey = `${focused ? 1 : 0}|${dragging ? 1 : 0}|${hovering ? 1 : 0}`;
        if (bgKey !== lastBgKey) {
            lastBgKey = bgKey;
            bg.clear();
            bg.roundRect(0, 0, width, totalH, 12).fill({ color: 0x05121d, alpha: 0.96 });
            bg.roundRect(0, 0, width, totalH, 12).stroke({
                color: focused || dragging ? 0xffb703 : hovering ? 0x38bdf8 : 0x0297de,
                width: focused || dragging ? 1.6 : 1.1,
                alpha: focused || dragging ? 0.85 : hovering ? 0.65 : 0.3,
            });
        }

        const trackKey = `${current}|${dragging ? 1 : 0}|${focused ? 1 : 0}|${hovering ? 1 : 0}`;
        if (trackKey !== lastTrackKey) {
            lastTrackKey = trackKey;
            const ratio = (current - safeMin) / (safeMax - safeMin);
            const clampedRatio = Math.max(0, Math.min(1, ratio));
            const usableW = Math.max(20, innerW - knobR * 2);
            const startX = knobR;
            const trackY = Math.round((trackAreaH - trackH) / 2);
            const knobCenterY = Math.round(trackAreaH / 2);
            const knobCenterX = rtl
                ? startX + usableW * (1 - clampedRatio)
                : startX + usableW * clampedRatio;

            trackG.clear();
            trackG
                .roundRect(startX, trackY, usableW, trackH, trackH / 2)
                .fill({ color: 0x02070a, alpha: 0.96 });
            trackG
                .roundRect(startX, trackY, usableW, trackH, trackH / 2)
                .stroke({ color: 0x0297de, width: 1, alpha: 0.35 });

            const fillW = Math.max(0, rtl ? startX + usableW - knobCenterX : knobCenterX - startX);
            if (fillW > 0.5) {
                const fillX = rtl ? knobCenterX : startX;
                trackG
                    .roundRect(fillX, trackY, fillW, trackH, trackH / 2)
                    .fill({ color: dragging || focused ? 0xffb703 : 0x0297de, alpha: 0.95 });
            }

            if (dragging || hovering || focused) {
                trackG.circle(knobCenterX, knobCenterY, knobR + 5).fill({
                    color: dragging || focused ? 0xffb703 : 0x38bdf8,
                    alpha: 0.24,
                });
            }
            trackG.circle(knobCenterX, knobCenterY, knobR).fill({ color: 0xf8fafc, alpha: 1 });
            trackG.circle(knobCenterX, knobCenterY, knobR).stroke({
                color: dragging || focused ? 0xffb703 : 0x0297de,
                width: 2.4,
                alpha: 1,
            });
            trackG.circle(knobCenterX, knobCenterY, Math.max(3, Math.round(knobR * 0.34))).fill({
                color: dragging || focused ? 0xf97316 : 0x0297de,
                alpha: 1,
            });
        }

        const nextValStr = `${current}${unitSuffix}`;
        if (nextValStr !== lastValStr) {
            lastValStr = nextValStr;
            valNode.text = nextValStr;
        }
    };

    if (rtl) {
        lblNode.anchor.set(1, 0.5);
        lblNode.position.set(width - padX, padY + topRowH / 2);
        valNode.anchor.set(0, 0.5);
        valNode.position.set(padX, padY + topRowH / 2);
    } else {
        lblNode.anchor.set(0, 0.5);
        lblNode.position.set(padX, padY + topRowH / 2);
        valNode.anchor.set(1, 0.5);
        valNode.position.set(width - padX, padY + topRowH / 2);
    }

    const capY = padY + topRowH + 4 + trackAreaH + 2;
    if (lowCaption) {
        lowCaption.anchor.set(rtl ? 1 : 0, 0);
        lowCaption.position.set(rtl ? width - padX : padX, capY);
    }
    if (highCaption) {
        highCaption.anchor.set(rtl ? 0 : 1, 0);
        highCaption.position.set(rtl ? padX : width - padX, capY);
    }

    staticC.addChild(bg, lblNode);
    if (lowCaption) staticC.addChild(lowCaption);
    if (highCaption) staticC.addChild(highCaption);
    draw();
    c.addChild(staticC, valNode, trackC);

    const updateFromGlobalX = (globalX: number, emit: boolean) => {
        if (c.destroyed || trackC.destroyed) return;
        const localPt = trackC.toLocal({ x: globalX, y: 0 });
        const usableW = Math.max(20, innerW - knobR * 2);
        const startX = knobR;
        const rawRatio = (localPt.x - startX) / usableW;
        const clamped = Math.max(0, Math.min(1, rawRatio));
        const directedRatio = rtl ? 1 - clamped : clamped;
        const next = snapVal(safeMin + directedRatio * (safeMax - safeMin));
        if (next !== current) {
            current = next;
            draw();
            requestRender();
            if (emit) onChange(current);
        }
    };

    const onStageMove = (e: FederatedPointerEvent) => {
        if (!dragging || disabled || c.destroyed) return;
        e.stopPropagation();
        updateFromGlobalX(e.global.x, true);
    };

    const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        try {
            app.stage.off('globalpointermove', onStageMove);
            app.stage.off('pointerup', endDrag);
            app.stage.off('pointerupoutside', endDrag);
        } catch {}
        draw();
        requestRender();
        onDragEnd?.(current);
    };

    const onWinPointerDown = () => {
        if (focused && !dragging && !hovering) {
            focused = false;
            draw();
            requestRender();
        }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
        if (disabled || (!focused && !hovering && !dragging) || c.destroyed) return;
        const activeTag =
            typeof document !== 'undefined'
                ? (document.activeElement as HTMLElement | null)?.tagName
                : undefined;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
        const bigStep = Math.max(safeStep, Math.round((safeMax - safeMin) / 10 / safeStep) * safeStep);
        let next: number | null = null;
        if (ev.key === 'ArrowRight') next = snapVal(current + (rtl ? -safeStep : safeStep));
        else if (ev.key === 'ArrowLeft') next = snapVal(current + (rtl ? safeStep : -safeStep));
        else if (ev.key === 'ArrowUp') next = snapVal(current + safeStep);
        else if (ev.key === 'ArrowDown') next = snapVal(current - safeStep);
        else if (ev.key === 'PageUp') next = snapVal(current + bigStep);
        else if (ev.key === 'PageDown') next = snapVal(current - bigStep);
        else if (ev.key === 'Home') next = safeMin;
        else if (ev.key === 'End') next = safeMax;
        if (next === null) return;
        ev.preventDefault();
        if (next !== current) {
            current = next;
            draw();
            requestRender();
            onChange(current);
        }
    };

    if (!disabled) {
        trackC.on('pointerover', () => {
            hovering = true;
            draw();
            requestRender();
        });
        trackC.on('pointerout', () => {
            hovering = false;
            draw();
            requestRender();
        });
        trackC.on('pointerdown', (e) => {
            e.stopPropagation();
            focused = true;
            dragging = true;
            onDragStart?.();
            updateFromGlobalX(e.global.x, true);
            app.stage.on('globalpointermove', onStageMove);
            app.stage.on('pointerup', endDrag);
            app.stage.on('pointerupoutside', endDrag);
            draw();
            requestRender();
        });
        c.on('pointerdown', (e) => {
            e.stopPropagation();
            focused = true;
            draw();
            requestRender();
        });
        if (typeof window !== 'undefined') {
            window.addEventListener('keydown', onKeyDown);
            window.addEventListener('pointerdown', onWinPointerDown, true);
        }
    } else {
        c.on('pointerdown', (e) => e.stopPropagation());
    }

    c.on('destroyed', () => {
        dragging = false;
        try {
            app.stage.off('globalpointermove', onStageMove);
            app.stage.off('pointerup', endDrag);
            app.stage.off('pointerupoutside', endDrag);
        } catch {}
        if (typeof window !== 'undefined') {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('pointerdown', onWinPointerDown, true);
        }
    });

    return {
        id,
        container: c,
        height: totalH,
        getValue: () => current,
        setValue(v: number) {
            current = snapVal(v);
            draw();
            requestRender();
        },
    };
}

// ============================================================================
// 4. CHIP GROUP (Single Choice)
// ============================================================================

export interface PixiChipOption<T extends string | number = string | number> {
    value: T;
    label: string;
}

export interface PixiChipGroupOptions<T extends string | number = string | number> {
    id: string;
    label?: string;
    rightText?: string;
    rightColor?: number;
    options: PixiChipOption<T>[];
    value: T;
    columns?: number;
    disabled?: boolean;
    width: number;
    scale: number;
    rtl: boolean;
    onChange: (next: T) => void;
    requestRender: () => void;
}

export interface PixiChipGroupHandle<T extends string | number = string | number> extends PixiFormControlHandle {
    getValue(): T;
    setValue(v: T): void;
}

export function createPixiChipGroup<T extends string | number = string | number>(
    opts: PixiChipGroupOptions<T>,
): PixiChipGroupHandle<T> {
    const {
        id,
        label,
        rightText,
        rightColor = 0x38bdf8,
        options,
        disabled = false,
        width,
        scale,
        rtl,
        onChange,
        requestRender,
    } = opts;
    let current = opts.value;

    const c = new Container();
    tagControlId(c, id);

    let cy = 0;
    let rightNode: Text | null = null;
    if (label || rightText) {
        let rightW = 0;
        if (rightText) {
            rightNode = createPopupText(
                rightText,
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.round(11 * scale),
                    fontWeight: '800',
                    fill: rightColor,
                    align: 'center',
                },
                rtl,
            );
            rightNode.eventMode = 'none';
            rightW = Math.ceil(rightNode.width) + 10;
        }
        const lblNode = label
            ? createPopupText(
                  label,
                  {
                      fontFamily: POPUP_FONT_FAMILY,
                      fontSize: Math.round(11.5 * scale),
                      fontWeight: '800',
                      fill: 0x38bdf8,
                      align: rtl ? 'right' : 'left',
                      wordWrap: true,
                      wordWrapWidth: Math.max(90, width - rightW),
                  },
                  rtl,
              )
            : null;
        if (lblNode) lblNode.eventMode = 'none';
        const hdrH = Math.max(
            Math.round(18 * scale),
            lblNode ? Math.ceil(lblNode.height) : 0,
            rightNode ? Math.ceil(rightNode.height) : 0,
        );
        if (rtl) {
            if (lblNode) {
                lblNode.anchor.set(1, 0.5);
                lblNode.position.set(width, hdrH / 2);
            }
            if (rightNode) {
                rightNode.anchor.set(0, 0.5);
                rightNode.position.set(0, hdrH / 2);
            }
        } else {
            if (lblNode) {
                lblNode.anchor.set(0, 0.5);
                lblNode.position.set(0, hdrH / 2);
            }
            if (rightNode) {
                rightNode.anchor.set(1, 0.5);
                rightNode.position.set(width, hdrH / 2);
            }
        }
        if (lblNode) c.addChild(lblNode);
        if (rightNode) c.addChild(rightNode);
        cy += hdrH + Math.round(6 * scale);
    }

    const cols = Math.max(1, Math.min(options.length || 1, opts.columns ?? Math.min(4, Math.max(1, options.length))));
    const gap = Math.round(6 * scale);
    const chipW = Math.max(44, Math.floor((width - gap * (cols - 1)) / cols));

    const chipEntries: Array<{
        opt: PixiChipOption<T>;
        node: Container;
        redraw: (hover: boolean, press: boolean) => void;
    }> = [];

    for (let rowStart = 0; rowStart < options.length; rowStart += cols) {
        const rowOpts = options.slice(rowStart, rowStart + cols);
        const orderedRow = rtl ? [...rowOpts].reverse() : rowOpts;
        const measuredTexts = orderedRow.map((opt) => {
            const t = createPopupText(
                opt.label,
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.round(11.5 * scale),
                    fontWeight: '800',
                    fill: 0xf8fafc,
                    align: 'center',
                    wordWrap: true,
                    wordWrapWidth: Math.max(32, chipW - 10),
                },
                rtl,
            );
            t.anchor.set(0.5);
            t.eventMode = 'none';
            return { opt, t };
        });
        const rowH = Math.max(
            40,
            Math.round(40 * scale),
            ...measuredTexts.map((m) => Math.ceil(m.t.height) + 12),
        );

        orderedRow.forEach((opt, colIdx) => {
            const item = measuredTexts[colIdx];
            const chip = new Container();
            chip.label = `${id}.option.${String(opt.value)}`;
            chip.position.set(colIdx * (chipW + gap), cy);
            chip.eventMode = 'static';
            chip.cursor = disabled ? 'not-allowed' : 'pointer';
            chip.alpha = disabled ? 0.55 : 1;
            chip.hitArea = new Rectangle(0, 0, chipW, rowH);

            const bg = new Graphics();
            let lastChipState = '';
            const redraw = (hover: boolean, press: boolean) => {
                if (bg.destroyed || item.t.destroyed) return;
                const active = opt.value === current;
                const nextState = `${active ? 1 : 0}|${hover && !disabled ? 1 : 0}|${press ? 1 : 0}`;
                if (nextState === lastChipState) return;
                lastChipState = nextState;
                bg.clear();
                bg.roundRect(0, 0, chipW, rowH, 10).fill({
                    color: active
                        ? 0x0297de
                        : press
                        ? 0x05121d
                        : hover && !disabled
                        ? 0x0f3450
                        : 0x081f30,
                    alpha: active ? 0.98 : 0.92,
                });
                bg.roundRect(0, 0, chipW, rowH, 10).stroke({
                    color: active ? 0x38bdf8 : hover && !disabled ? 0x38bdf8 : 0x0297de,
                    width: active ? 2 : 1.2,
                    alpha: active ? 1 : hover ? 0.75 : 0.42,
                });
                item.t.style.fill = active ? 0x02070a : 0xf8fafc;
                item.t.style.fontWeight = active ? '900' : '800';
            };
            redraw(false, false);
            item.t.position.set(chipW / 2, rowH / 2);
            chip.addChild(bg, item.t);
            chipEntries.push({ opt, node: chip, redraw });

            if (!disabled) {
                chip.on('pointerover', () => { redraw(true, false); requestRender(); });
                chip.on('pointerout', () => { redraw(false, false); requestRender(); });
                chip.on('pointerdown', (e) => { e.stopPropagation(); redraw(true, true); requestRender(); });
                chip.on('pointerup', (e) => { e.stopPropagation(); redraw(true, false); requestRender(); });
                chip.on('pointerupoutside', () => { redraw(false, false); requestRender(); });
                chip.on('pointertap', (e) => {
                    e.stopPropagation();
                    current = opt.value;
                    chipEntries.forEach((entry) => entry.redraw(false, false));
                    requestRender();
                    onChange(opt.value);
                });
            } else {
                chip.on('pointerdown', (e) => e.stopPropagation());
                chip.on('pointertap', (e) => e.stopPropagation());
            }
            c.addChild(chip);
        });

        cy += rowH + (rowStart + cols < options.length ? gap : 0);
    }

    return {
        id,
        container: c,
        height: cy,
        getValue: () => current,
        setValue(v: T) {
            current = v;
            chipEntries.forEach((entry) => entry.redraw(false, false));
            requestRender();
        },
    };
}

// ============================================================================
// 5. DROPDOWN (Scrollable Floating List replacing native <select>, RTL-safe)
// ============================================================================

export interface PixiDropdownOption<T extends string = string> {
    value: T;
    label: string;
}

export interface PixiDropdownOptions<T extends string = string> {
    id: string;
    app: Application;
    label: string;
    options: PixiDropdownOption<T>[];
    value: T;
    disabled?: boolean;
    width: number;
    scale: number;
    rtl: boolean;
    overlayParent: Container;
    maxMenuHeight?: number;
    onOpenChange?: (isOpen: boolean) => void;
    onChange: (next: T) => void;
    requestRender: () => void;
}

export interface PixiDropdownHandle<T extends string = string> extends PixiFormControlHandle {
    getValue(): T;
    setValue(v: T): void;
    close(): void;
    isOpen(): boolean;
}

export function createPixiDropdown<T extends string = string>(
    opts: PixiDropdownOptions<T>,
): PixiDropdownHandle<T> {
    const {
        id,
        app,
        label,
        options,
        disabled = false,
        width,
        scale,
        rtl,
        overlayParent,
        onOpenChange,
        onChange,
        requestRender,
    } = opts;
    let current = opts.value;
    let open = false;
    let activeOverlay: Container | null = null;
    let activeMenuScroll: PixiScrollPanelController | null = null;

    const c = new Container();
    tagControlId(c, id);

    const lblNode = createPopupText(
        label,
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize: Math.round(11.5 * scale),
            fontWeight: '800',
            fill: 0x38bdf8,
            align: rtl ? 'right' : 'left',
            wordWrap: true,
            wordWrapWidth: width,
        },
        rtl,
    );
    lblNode.eventMode = 'none';
    const lblH = Math.ceil(lblNode.height);
    if (rtl) {
        lblNode.anchor.set(1, 0);
        lblNode.position.set(width, 0);
    } else {
        lblNode.anchor.set(0, 0);
        lblNode.position.set(0, 0);
    }
    c.addChild(lblNode);

    const triggerY = lblH + Math.round(5 * scale);
    const padX = Math.round(12 * scale);
    const arrowW = Math.round(20 * scale);

    const selectedLabelText = () =>
        options.find((o) => o.value === current)?.label ?? String(current);

    const valNode = createPopupText(
        selectedLabelText(),
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize: Math.round(12 * scale),
            fontWeight: '800',
            fill: 0xf8fafc,
            align: rtl ? 'right' : 'left',
            wordWrap: true,
            wordWrapWidth: Math.max(80, width - padX * 2 - arrowW - 8),
        },
        rtl,
    );
    valNode.eventMode = 'none';

    const arrowNode = new Text({
        text: '▾',
        style: {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize: Math.round(13 * scale),
            fontWeight: '900',
            fill: 0x38bdf8,
            align: 'center',
        },
    });
    arrowNode.anchor.set(0.5);
    arrowNode.eventMode = 'none';

    const triggerH = Math.max(44, Math.round(44 * scale), Math.ceil(valNode.height) + 16);
    const triggerC = new Container();
    triggerC.position.set(0, triggerY);
    triggerC.eventMode = 'static';
    triggerC.cursor = disabled ? 'not-allowed' : 'pointer';
    triggerC.alpha = disabled ? 0.55 : 1;
    triggerC.hitArea = new Rectangle(0, 0, width, triggerH);

    const triggerBg = new Graphics();
    let hovering = false;
    let lastTriggerKey = '';

    const drawTrigger = (press = false) => {
        if (triggerBg.destroyed || arrowNode.destroyed) return;
        const nextKey = `${press ? 1 : 0}|${open ? 1 : 0}|${hovering ? 1 : 0}`;
        if (nextKey === lastTriggerKey) return;
        lastTriggerKey = nextKey;
        triggerBg.clear();
        triggerBg.roundRect(0, 0, width, triggerH, 10).fill({
            color: press ? 0x05121d : open || hovering ? 0x0a253a : 0x02070a,
            alpha: 0.98,
        });
        triggerBg.roundRect(0, 0, width, triggerH, 10).stroke({
            color: open ? 0xffb703 : hovering ? 0x38bdf8 : 0x0297de,
            width: open ? 1.8 : 1.3,
            alpha: open ? 0.98 : hovering ? 0.85 : 0.55,
        });
        arrowNode.text = open ? '▴' : '▾';
        arrowNode.style.fill = open ? 0xffb703 : 0x38bdf8;
    };

    const layoutTriggerText = () => {
        if (valNode.destroyed) return;
        const resolved = resolvePopupTextLayout(
            selectedLabelText(),
            {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: Math.round(12 * scale),
                fontWeight: '800',
                fill: 0xf8fafc,
                align: rtl ? 'right' : 'left',
                wordWrap: true,
                wordWrapWidth: Math.max(80, width - padX * 2 - arrowW - 8),
            },
            rtl,
        );
        valNode.style.wordWrap = resolved.wordWrap;
        if (resolved.useRtl) (valNode.style as any).letterSpacing = 0;
        valNode.text = resolved.text;

        if (rtl) {
            valNode.anchor.set(1, 0.5);
            valNode.position.set(width - padX, triggerH / 2);
            arrowNode.position.set(padX + arrowW / 2, triggerH / 2);
        } else {
            valNode.anchor.set(0, 0.5);
            valNode.position.set(padX, triggerH / 2);
            arrowNode.position.set(width - padX - arrowW / 2, triggerH / 2);
        }
    };

    layoutTriggerText();
    drawTrigger(false);
    triggerC.addChild(triggerBg, valNode, arrowNode);
    c.addChild(triggerC);

    const closeMenu = () => {
        if (activeMenuScroll) {
            try {
                activeMenuScroll.destroy();
            } catch {}
            activeMenuScroll = null;
        }
        if (activeOverlay) {
            try {
                if (activeOverlay.parent) activeOverlay.parent.removeChild(activeOverlay);
                safeDestroyPixiChild(activeOverlay, { children: true });
            } catch {}
            activeOverlay = null;
        }
        if (open) {
            open = false;
            drawTrigger(false);
            onOpenChange?.(false);
            requestRender();
        }
    };

    const openMenu = () => {
        if (disabled || c.destroyed || overlayParent.destroyed) return;
        if (open) {
            closeMenu();
            return;
        }
        closeMenu();
        open = true;
        drawTrigger(false);
        onOpenChange?.(true);

        const overlayC = new Container();
        overlayC.label = `${id}.menuOverlay`;
        overlayC.eventMode = 'static';
        activeOverlay = overlayC;

        // Wide click-catcher in overlayParent space so tapping outside closes the menu cleanly
        const catcher = new Graphics();
        catcher.rect(-2000, -2000, 4000, 4000).fill({ color: 0x000000, alpha: 0.001 });
        catcher.eventMode = 'static';
        catcher.hitArea = new Rectangle(-2000, -2000, 4000, 4000);
        catcher.on('pointerdown', (e) => e.stopPropagation());
        catcher.on('pointertap', (e) => {
            e.stopPropagation();
            closeMenu();
        });
        overlayC.addChild(catcher);

        // Compute trigger bounds inside overlayParent's unmasked local space
        const tlG = triggerC.toGlobal({ x: 0, y: 0 });
        const brG = triggerC.toGlobal({ x: width, y: triggerH });
        const tlL = overlayParent.toLocal(tlG);
        const brL = overlayParent.toLocal(brG);
        const menuW = Math.max(180, Math.round(brL.x - tlL.x));
        const menuX = Math.round(tlL.x);

        const rowH = Math.max(38, Math.round(38 * scale));
        const itemGap = 3;
        const padMenu = 6;
        const contentEstH = options.length * (rowH + itemGap) + padMenu;
        const fallbackH = typeof window !== 'undefined' ? window.innerHeight : 640;
        const screenH = Math.max(240, app.screen?.height || fallbackH || 640);
        const overlayOriginG = overlayParent.toGlobal({ x: 0, y: 0 });
        const maxDefaultH = Math.min(opts.maxMenuHeight ?? Math.round(250 * scale), Math.round(screenH * 0.45));
        const spaceBelow = Math.max(96, screenH - brG.y - 16);
        const spaceAbove = Math.max(96, tlG.y - 16);
        const placeAbove = spaceBelow < Math.min(contentEstH + 12, 160) && spaceAbove > spaceBelow;
        const availH = placeAbove ? spaceAbove : spaceBelow;
        const menuH = Math.max(96, Math.min(maxDefaultH, availH - 8, contentEstH + padMenu * 2));
        const menuY = placeAbove
            ? Math.round(tlL.y - menuH - 4)
            : Math.max(Math.round(-overlayOriginG.y + 12), Math.round(brL.y + 4));

        const menuC = new Container();
        menuC.position.set(menuX, menuY);
        menuC.eventMode = 'static';
        menuC.hitArea = new Rectangle(0, 0, menuW, menuH);
        menuC.on('pointerdown', (e) => e.stopPropagation());
        menuC.on('pointertap', (e) => e.stopPropagation());

        const menuBgC = new Container();
        menuBgC.eventMode = 'none';
        const menuBg = new Graphics();
        menuBg.roundRect(-3, -3, menuW + 6, menuH + 6, 14).fill({ color: 0x000000, alpha: 0.45 });
        menuBg.roundRect(0, 0, menuW, menuH, 12).fill({ color: 0x05121d, alpha: 0.99 });
        menuBg.roundRect(0, 0, menuW, menuH, 12).stroke({ color: 0x38bdf8, width: 1.6, alpha: 0.92 });
        menuBgC.addChild(menuBg);
        menuC.addChild(menuBgC);

        const sp = createPixiScrollPanel({
            app,
            width: Math.max(120, menuW - padMenu * 2),
            height: Math.max(60, menuH - padMenu * 2),
            rtl,
            showScrollbar: options.length > 5,
            scrollbarWidth: 6,
            enableKeyboardArrows: true,
            onRequestRender: requestRender,
        });
        sp.container.position.set(padMenu, padMenu);
        activeMenuScroll = sp;

        const rowW = sp.getContentWidth();
        const rowX = rtl ? (menuW - padMenu * 2) - rowW : 0;
        let iy = 2;
        const rowContainers: Container[] = [];
        const cullEntries: PixiScrollCullEntry[] = [];
        let selectedIdx = 0;

        options.forEach((opt, idx) => {
            const selected = opt.value === current;
            if (selected) selectedIdx = idx;

            const rowC = new Container();
            rowC.position.set(rowX, iy);
            rowC.label = `${id}.item.${opt.value}`;
            rowC.eventMode = 'static';
            rowC.cursor = 'pointer';
            rowC.hitArea = new Rectangle(0, 0, rowW, rowH);

            const rBg = new Graphics();
            let rowHoverState: boolean | null = null;
            const drawRow = (hover: boolean) => {
                if (rBg.destroyed || rowHoverState === hover) return;
                rowHoverState = hover;
                rBg.clear();
                rBg.roundRect(0, 0, rowW, rowH, 8).fill({
                    color: selected ? 0x0297de : hover ? 0x0f3450 : 0x071a29,
                    alpha: selected ? 0.95 : hover ? 0.96 : 0.72,
                });
                if (selected || hover) {
                    rBg.roundRect(0, 0, rowW, rowH, 8).stroke({
                        color: selected ? 0x38bdf8 : 0x0297de,
                        width: selected ? 1.4 : 1,
                        alpha: 0.8,
                    });
                }
            };
            drawRow(false);

            const checkTxt = new Text({
                text: selected ? '✓' : '',
                style: {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.round(12 * scale),
                    fontWeight: '900',
                    fill: 0x02070a,
                },
            });
            checkTxt.anchor.set(0.5);
            checkTxt.eventMode = 'none';

            const optTxt = createPopupText(
                opt.label,
                {
                    fontFamily: POPUP_FONT_FAMILY,
                    fontSize: Math.round(11.5 * scale),
                    fontWeight: selected ? '900' : '700',
                    fill: selected ? 0x02070a : 0xf8fafc,
                    align: rtl ? 'right' : 'left',
                    wordWrap: true,
                    wordWrapWidth: Math.max(70, rowW - 34),
                },
                rtl,
            );
            optTxt.eventMode = 'none';

            if (rtl) {
                optTxt.anchor.set(1, 0.5);
                optTxt.position.set(rowW - 10, rowH / 2);
                checkTxt.position.set(14, rowH / 2);
            } else {
                optTxt.anchor.set(0, 0.5);
                optTxt.position.set(10, rowH / 2);
                checkTxt.position.set(rowW - 14, rowH / 2);
            }

            rowC.addChild(rBg, optTxt, checkTxt);
            rowC.on('pointerover', () => {
                drawRow(true);
                requestRender();
            });
            rowC.on('pointerout', () => {
                drawRow(false);
                requestRender();
            });
            rowC.on('pointertap', (e) => {
                e.stopPropagation();
                current = opt.value;
                layoutTriggerText();
                closeMenu();
                onChange(opt.value);
            });

            sp.content.addChild(rowC);
            rowContainers.push(rowC);
            cullEntries.push({ node: rowC, y: iy, height: rowH });
            iy += rowH + itemGap;
        });

        sp.setItems(rowContainers);
        sp.registerCullNodes(cullEntries);
        sp.setContentHeight(Math.max(40, iy));
        menuC.addChild(sp.container);
        overlayC.addChild(menuC);
        overlayParent.addChild(overlayC);

        if (selectedIdx > 0) {
            sp.scrollToItem(selectedIdx, 0, 'center');
        }
        scheduleSafePixiRender(app);
    };

    const onEsc = (ev: KeyboardEvent) => {
        if (!open) return;
        if (ev.key === 'Escape') {
            ev.stopImmediatePropagation?.();
            ev.preventDefault();
            closeMenu();
        }
    };
    if (typeof window !== 'undefined') {
        window.addEventListener('keydown', onEsc, true);
    }

    if (!disabled) {
        triggerC.on('pointerover', () => { hovering = true; drawTrigger(false); requestRender(); });
        triggerC.on('pointerout', () => { hovering = false; drawTrigger(false); requestRender(); });
        triggerC.on('pointerdown', (e) => { e.stopPropagation(); drawTrigger(true); requestRender(); });
        triggerC.on('pointerup', (e) => { e.stopPropagation(); drawTrigger(false); requestRender(); });
        triggerC.on('pointerupoutside', () => { hovering = false; drawTrigger(false); requestRender(); });
        triggerC.on('pointertap', (e) => {
            e.stopPropagation();
            if (open) closeMenu();
            else openMenu();
        });
    } else {
        triggerC.on('pointerdown', (e) => e.stopPropagation());
        triggerC.on('pointertap', (e) => e.stopPropagation());
    }

    c.on('destroyed', () => {
        if (typeof window !== 'undefined') {
            window.removeEventListener('keydown', onEsc, true);
        }
        if (activeMenuScroll) {
            try { activeMenuScroll.destroy(); } catch {}
            activeMenuScroll = null;
        }
        if (activeOverlay) {
            try {
                if (activeOverlay.parent) activeOverlay.parent.removeChild(activeOverlay);
                safeDestroyPixiChild(activeOverlay, { children: true });
            } catch {}
            activeOverlay = null;
        }
    });

    return {
        id,
        container: c,
        height: triggerY + triggerH,
        getValue: () => current,
        setValue(v: T) {
            current = v;
            layoutTriggerText();
            drawTrigger(false);
            requestRender();
        },
        close: closeMenu,
        isOpen: () => open,
    };
}

// ============================================================================
// 6. BUTTON WITH ICON & LABEL
// ============================================================================

export type PixiIconButtonVariant = PixiPopupButtonVariant | 'success' | 'accent';

export interface PixiIconButtonOptions {
    id: string;
    icon?: string;
    label: string;
    sublabel?: string;
    variant?: PixiIconButtonVariant;
    width: number;
    minH?: number;
    disabled?: boolean;
    scale: number;
    rtl: boolean;
    onClick: () => void;
    requestRender: () => void;
}

export function createPixiIconButton(opts: PixiIconButtonOptions): PixiFormControlHandle {
    const {
        id,
        icon,
        label,
        sublabel,
        variant = 'secondary',
        width,
        minH = 42,
        disabled = false,
        scale,
        rtl,
        onClick,
        requestRender,
    } = opts;

    const pal =
        variant === 'success'
            ? {
                  fill: 0x06291a,
                  hoverFill: 0x0a3d27,
                  pressFill: 0x041d12,
                  border: 0x00ff66,
                  text: 0x00ff66,
                  subtext: 0x86efac,
              }
            : variant === 'accent'
            ? {
                  fill: 0x2a1407,
                  hoverFill: 0x401e0a,
                  pressFill: 0x1d0d04,
                  border: 0xffb703,
                  text: 0xffb703,
                  subtext: 0xfde68a,
              }
            : variant === 'danger'
            ? {
                  fill: 0x3b0b16,
                  hoverFill: 0x5c1122,
                  pressFill: 0x26060d,
                  border: 0xff1e42,
                  text: 0xff8866,
                  subtext: 0xfecaca,
              }
            : getButtonPalette(variant);

    const padX = Math.round(12 * scale);
    const iconGap = Math.round(7 * scale);
    const fontSize = Math.round(12 * scale);

    let iconNode: Text | null = null;
    let iconW = 0;
    if (icon) {
        iconNode = new Text({
            text: icon,
            style: {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: Math.round(13.5 * scale),
                align: 'center',
                fill: pal.text,
            },
        });
        iconNode.anchor.set(0.5);
        iconNode.eventMode = 'none';
        iconW = Math.ceil(iconNode.width);
    }

    const labelMaxW = Math.max(80, width - padX * 2 - (iconNode ? iconW + iconGap : 0));
    const lblNode = createPopupText(
        label,
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize,
            fontWeight: '900',
            fill: pal.text,
            align: 'center',
            wordWrap: true,
            wordWrapWidth: labelMaxW,
        },
        rtl,
    );
    lblNode.anchor.set(0.5);
    lblNode.eventMode = 'none';

    let subNode: Text | null = null;
    if (sublabel) {
        subNode = createPopupText(
            sublabel,
            {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: Math.round(10 * scale),
                fontWeight: '700',
                fill: pal.subtext,
                align: 'center',
                wordWrap: true,
                wordWrapWidth: Math.max(80, width - padX * 2),
            },
            rtl,
        );
        subNode.anchor.set(0.5);
        subNode.eventMode = 'none';
    }

    const row1H = Math.max(Math.ceil(lblNode.height), iconNode ? Math.ceil(iconNode.height) : 0);
    const bodyH = row1H + (subNode ? Math.ceil(subNode.height) + 4 : 0);
    const h = Math.max(minH, Math.round(minH * scale), bodyH + 14);

    const c = new Container();
    tagControlId(c, id);
    c.eventMode = 'static';
    c.cursor = disabled ? 'not-allowed' : 'pointer';
    c.alpha = disabled ? 0.55 : 1;
    c.hitArea = new Rectangle(0, 0, width, h);

    const bg = new Graphics();
    let btnVisualKey = '';
    const draw = (stateKey: string, fillColor: number, hiAlpha: number) => {
        if (bg.destroyed || btnVisualKey === stateKey) return;
        btnVisualKey = stateKey;
        bg.clear();
        bg.roundRect(0, 0, width, h, 11).fill({ color: fillColor, alpha: 0.97 });
        bg.roundRect(0, 0, width, h, 11).stroke({ color: pal.border, width: 1.5, alpha: 0.85 });
        if (hiAlpha > 0) {
            bg.roundRect(4, 2, Math.max(8, width - 8), Math.max(4, h * 0.34), 8).fill({
                color: 0xffffff,
                alpha: hiAlpha,
            });
        }
    };
    draw('idle', pal.fill, variant === 'primary' ? 0.14 : 0.06);

    const topY = (h - bodyH) / 2;
    const row1CenterY = topY + row1H / 2;

    c.addChild(bg);
    if (iconNode) {
        const lw = Math.ceil(lblNode.width);
        const totalRowW = iconW + iconGap + lw;
        const startX = (width - totalRowW) / 2;
        if (rtl) {
            lblNode.position.set(startX + lw / 2, row1CenterY);
            iconNode.position.set(startX + lw + iconGap + iconW / 2, row1CenterY);
        } else {
            iconNode.position.set(startX + iconW / 2, row1CenterY);
            lblNode.position.set(startX + iconW + iconGap + lw / 2, row1CenterY);
        }
        c.addChild(iconNode, lblNode);
    } else {
        lblNode.position.set(width / 2, row1CenterY);
        c.addChild(lblNode);
    }

    if (subNode) {
        subNode.position.set(width / 2, topY + row1H + 4 + subNode.height / 2);
        c.addChild(subNode);
    }

    if (!disabled) {
        c.on('pointerover', () => { draw('hover', pal.hoverFill, 0.14); requestRender(); });
        c.on('pointerout', () => { draw('idle', pal.fill, variant === 'primary' ? 0.14 : 0.06); requestRender(); });
        c.on('pointerdown', (e) => { e.stopPropagation(); draw('press', pal.pressFill, 0.03); requestRender(); });
        c.on('pointerup', (e) => { e.stopPropagation(); draw('up', pal.hoverFill, 0.12); requestRender(); });
        c.on('pointerupoutside', () => { draw('idle', pal.fill, variant === 'primary' ? 0.14 : 0.06); requestRender(); });
        c.on('pointertap', (e) => {
            e.stopPropagation();
            draw('idle', pal.fill, variant === 'primary' ? 0.14 : 0.06);
            onClick();
        });
    } else {
        c.on('pointerdown', (e) => e.stopPropagation());
        c.on('pointertap', (e) => e.stopPropagation());
    }

    return { id, container: c, height: h };
}
