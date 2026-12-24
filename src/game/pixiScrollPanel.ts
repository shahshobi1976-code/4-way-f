import { Container, Graphics, Rectangle, type Application, type FederatedPointerEvent } from 'pixi.js';
import { getDevPixiPerfMode, subscribeDevPixiPerfMode } from './bus';
import {
    markParentRenderGroupDirty,
    safeDestroyPixiChild,
    scheduleSafePixiRender,
    setLimitedPixiTextureCache,
    wakeSubtreeRenderGroups,
} from './pixiApp';

export type PixiScrollPanelItem =
    | Container
    | { node?: Container; y?: number; height?: number };

export interface PixiScrollCullEntry {
    node: Container;
    y: number;
    height: number;
}

export interface PixiScrollCacheEntry {
    node: Container;
    y: number;
    height: number;
    width: number;
}

export interface PixiScrollPanelOptions {
    app: Application;
    width: number;
    height: number;
    rtl?: boolean;
    showScrollbar?: boolean;
    scrollbarWidth?: number;
    scrollbarTrackColor?: number;
    scrollbarThumbColor?: number;
    wheelStepPx?: number;
    arrowStepPx?: number;
    enableKeyboardArrows?: boolean;
    cullMarginPx?: number;
    onHorizontalSwipe?: (dx: number) => void;
    onUserInteract?: (kind: 'scroll' | 'swipe') => void;
    onScrollChange?: (scrollY: number, viewH: number) => void;
    onRequestRender?: () => void;
}

export interface PixiScrollPanelController {
    readonly container: Container;
    readonly content: Container;
    setViewportSize(width: number, height: number, rtl?: boolean): void;
    setContentHeight(height: number): void;
    setItems(items: PixiScrollPanelItem[]): void;
    registerCullNodes(entries: PixiScrollCullEntry[]): void;
    registerCacheableNodes(entries: PixiScrollCacheEntry[]): void;
    onViewportChange(cb: (scrollY: number, viewH: number) => void): () => void;
    isBoundsVisible(y: number, height: number, marginPx?: number): boolean;
    scrollTo(y: number, durationMs?: number, easing?: 'ease' | 'linear', onComplete?: () => void): void;
    scrollToItem(index: number, duration?: number, align?: 'top' | 'center' | 'nearest', easing?: 'ease' | 'linear'): void;
    scrollBy(dy: number): void;
    stopAnimation(): void;
    getScrollY(): number;
    getMaxScrollY(): number;
    getViewportHeight(): number;
    getContentHeight(): number;
    getContentWidth(): number;
    clearContent(): void;
    destroy(): void;
}

/**
 * Reusable Pixi v8 vertical scroll panel with clipped viewport mask, touch/mouse drag
 * (including scaled containers & touch-only WebViews), draggable scrollbar thumb,
 * inertial momentum, mouse wheel, keyboard arrow support (Up/Down/PageUp/PageDown),
 * optional LTR/RTL-mirrored scrollbar, and optional horizontal swipe handoff.
 */
export function createPixiScrollPanel(opts: PixiScrollPanelOptions): PixiScrollPanelController {
    const {
        app,
        showScrollbar = true,
        scrollbarWidth = 6,
        scrollbarTrackColor = 0x0297de,
        scrollbarThumbColor = 0x38bdf8,
        wheelStepPx = 46,
        arrowStepPx = 44,
        enableKeyboardArrows = true,
    } = opts;

    const cullMargin = Math.max(0, Math.round(opts.cullMarginPx ?? 140));
    let viewW = Math.max(40, Math.round(opts.width));
    let viewH = Math.max(40, Math.round(opts.height));
    let rtl = Boolean(opts.rtl);
    let contentH = 0;
    let scrollY = 0;
    let destroyed = false;

    const container = new Container();
    container.eventMode = 'static';
    container.hitArea = new Rectangle(0, 0, viewW, viewH);

    const viewport = new Container();
    viewport.eventMode = 'passive';

    const maskGfx = new Graphics();
    maskGfx.eventMode = 'none';
    viewport.mask = maskGfx;

    const content = new Container();
    content.eventMode = 'passive';
    if (typeof (content as any).enableRenderGroup === 'function') {
        try {
            (content as any).enableRenderGroup();
        } catch {}
    }
    viewport.addChild(content);

    const scrollbarTrack = new Graphics();
    scrollbarTrack.eventMode = 'none';

    const scrollbarThumb = new Graphics();
    scrollbarThumb.eventMode = 'none';

    // Wide invisible touch/mouse hit strip over the scrollbar so grabbing the thumb/track works easily
    const scrollbarHit = new Container();
    scrollbarHit.eventMode = 'static';
    scrollbarHit.cursor = 'grab';
    scrollbarHit.visible = false;

    container.addChild(maskGfx, viewport, scrollbarTrack, scrollbarThumb, scrollbarHit);

    const viewportListeners = new Set<(sy: number, vh: number) => void>();
    const culledOutNodes = new WeakSet<Container>();
    let explicitCullEntries: PixiScrollCullEntry[] | null = null;
    let defaultCullCache: PixiScrollCullEntry[] | null = null;
    let defaultCullChildCount = -1;
    let registeredCacheEntries: PixiScrollCacheEntry[] = [];
    let isActivelyScrolling = false;
    let idleCacheTimer: ReturnType<typeof setTimeout> | null = null;

    const clearIdleCacheTimer = () => {
        if (idleCacheTimer !== null) {
            clearTimeout(idleCacheTimer);
            idleCacheTimer = null;
        }
    };

    const disableRegisteredCaches = () => {
        if (registeredCacheEntries.length === 0) return;
        for (let i = 0; i < registeredCacheEntries.length; i++) {
            const ce = registeredCacheEntries[i];
            if (ce?.node && !ce.node.destroyed) {
                setLimitedPixiTextureCache(ce.node, ce.width, ce.height, false);
            }
        }
    };

    const flushIdleTextureCaches = () => {
        idleCacheTimer = null;
        isActivelyScrolling = false;
        if (destroyed || content.destroyed || registeredCacheEntries.length === 0) return;
        if (getDevPixiPerfMode() !== 'culling_cache') {
            disableRegisteredCaches();
            return;
        }
        // Only cache static layers that are currently visible inside/near viewport (never during scroll, never off-screen unrendered nodes)
        let changed = false;
        for (let i = 0; i < registeredCacheEntries.length; i++) {
            const ce = registeredCacheEntries[i];
            if (!ce?.node || ce.node.destroyed) continue;
            const visibleInVp = ce.y + ce.height >= scrollY - 40 && ce.y <= scrollY + viewH + 40;
            if (visibleInVp && !(ce.node as any).isCachedAsTexture) {
                if (setLimitedPixiTextureCache(ce.node, ce.width, ce.height, true)) {
                    changed = true;
                }
            }
        }
        if (changed) {
            markParentRenderGroupDirty(content);
            requestRender();
        }
    };

    const scheduleIdleTextureCache = (delayMs = 130) => {
        clearIdleCacheTimer();
        if (destroyed || registeredCacheEntries.length === 0) return;
        if (getDevPixiPerfMode() !== 'culling_cache') {
            disableRegisteredCaches();
            return;
        }
        idleCacheTimer = setTimeout(flushIdleTextureCaches, delayMs);
    };

    const resolveContentOffsetY = (node: Container): number => {
        let off = 0;
        let cur: Container | null = node;
        let guard = 0;
        while (cur && cur !== content && guard++ < 16) {
            off += cur.y;
            cur = cur.parent;
        }
        return off;
    };

    const resolveNodeHeight = (node: Container): number => {
        const hit = node.hitArea as Rectangle | undefined;
        if (hit && typeof hit.height === 'number' && hit.height > 0) {
            return Math.ceil(hit.height);
        }
        let h = Math.ceil((node as any)._cullHeight || node.height || 0);
        if (h <= 0) {
            try {
                h = Math.ceil(node.getLocalBounds().height);
            } catch {
                h = 32;
            }
        }
        return Math.max(1, h);
    };

    const getActiveCullEntries = (): PixiScrollCullEntry[] => {
        if (explicitCullEntries) return explicitCullEntries;
        const children = content.children;
        if (!defaultCullCache || defaultCullChildCount !== children.length) {
            defaultCullChildCount = children.length;
            const list: PixiScrollCullEntry[] = [];
            for (let i = 0; i < children.length; i++) {
                const ch = children[i];
                if (!(ch instanceof Container) || ch.destroyed) continue;
                // Only manage nodes that start visible (or were hidden by us previously)
                if (!ch.visible && !culledOutNodes.has(ch)) continue;
                list.push({
                    node: ch,
                    y: resolveContentOffsetY(ch),
                    height: resolveNodeHeight(ch),
                });
            }
            defaultCullCache = list;
        }
        return defaultCullCache;
    };

    const wakeUnCulledNode = (node: Container) => {
        // In Pixi v8 Container._onUpdate(), if `didChange` was already true before attaching or hiding,
        // toggling `visible = true` skips queueing `childrenToUpdate` and can leave globalDisplayStatus = 5
        // even though structureDidChange = true rebuilds instructions. Force transform/visibility flush.
        const anyNode = node as any;
        anyNode._updateFlags = (anyNode._updateFlags || 0) | 15;
        if (anyNode.didChange && typeof anyNode._onUpdate === 'function' && anyNode.parentRenderGroup) {
            anyNode.didChange = false;
            anyNode._onUpdate();
        }
        wakeSubtreeRenderGroups(node);
    };

    /**
     * Viewport culling controller:
     * - Mode (a) 'none' (default everywhere): NEVER sets node.visible = false on any row or section,
     *   guaranteeing the scroll body can never go blank while scrolling or recording.
     * - Modes (b) 'culling' and (c) 'culling_cache' (developer options): toggle visibility on off-screen
     *   rows; kept available for developer testing despite mode (b) having shown a ~4s blank body in Chrome
     *   WebGL recordings (could not be directly reproduced/diagnosed inside container without Chrome GPU).
     */
    const updateViewportCulling = () => {
        if (destroyed || content.destroyed) return;
        const entries = getActiveCullEntries();
        if (entries.length === 0) return;
        const perfMode = getDevPixiPerfMode();
        let anyChanged = false;

        if (perfMode === 'none') {
            for (let i = 0; i < entries.length; i++) {
                const node = entries[i].node;
                if (!node || node.destroyed) continue;
                if (!node.visible && culledOutNodes.has(node)) {
                    culledOutNodes.delete(node);
                    node.visible = true;
                    wakeUnCulledNode(node);
                    anyChanged = true;
                }
            }
            if (anyChanged) {
                markParentRenderGroupDirty(content);
            }
            return;
        }

        const topCut = scrollY - cullMargin;
        const botCut = scrollY + viewH + cullMargin;
        for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            const node = entry.node;
            if (!node || node.destroyed) continue;
            const inView = entry.y + entry.height >= topCut && entry.y <= botCut;
            if (inView) {
                if (!node.visible && culledOutNodes.has(node)) {
                    culledOutNodes.delete(node);
                    node.visible = true;
                    wakeUnCulledNode(node);
                    anyChanged = true;
                }
            } else if (node.visible) {
                culledOutNodes.add(node);
                node.visible = false;
                anyChanged = true;
            }
        }
        if (anyChanged) {
            markParentRenderGroupDirty(content);
        }
    };

    const requestRender = () => {
        if (destroyed || container.destroyed) return;
        if (opts.onRequestRender) {
            opts.onRequestRender();
            return;
        }
        scheduleSafePixiRender(app);
    };

    const getWorldScaleY = () => {
        try {
            const d = Math.abs((container as any).worldTransform?.d ?? 1);
            return d > 0.2 ? d : 1;
        } catch {
            return 1;
        }
    };

    const getMaxScroll = () => Math.max(0, contentH - viewH);
    const clampScroll = (y: number) => Math.max(0, Math.min(getMaxScroll(), y));

    const getScrollbarMetrics = () => {
        const barW = Math.max(4, scrollbarWidth);
        const barX = rtl ? 2 : Math.max(2, viewW - barW - 2);
        const padY = 4;
        const trackH = Math.max(16, viewH - padY * 2);
        const maxScroll = getMaxScroll();
        const ratio = Math.min(1, viewH / Math.max(1, contentH));
        const thumbH = Math.max(26, Math.round(trackH * ratio));
        const progress = maxScroll > 0 ? scrollY / maxScroll : 0;
        const thumbY = padY + Math.round((trackH - thumbH) * progress);
        return { barW, barX, padY, trackH, thumbH, thumbY, maxScroll };
    };

    let lastTrackKey = '';
    let lastThumbKey = '';

    const drawScrollbar = () => {
        if (destroyed || container.destroyed || scrollbarTrack.destroyed || scrollbarThumb.destroyed || scrollbarHit.destroyed) {
            return;
        }

        const { barW, barX, padY, trackH, thumbH, thumbY, maxScroll } = getScrollbarMetrics();
        if (!showScrollbar || maxScroll <= 1) {
            scrollbarTrack.visible = false;
            scrollbarThumb.visible = false;
            scrollbarHit.visible = false;
            return;
        }

        scrollbarTrack.visible = true;
        scrollbarThumb.visible = true;
        scrollbarHit.visible = true;

        const trackKey = `${barX}|${barW}|${padY}|${trackH}|${viewW}|${viewH}|${rtl ? 1 : 0}`;
        if (trackKey !== lastTrackKey) {
            lastTrackKey = trackKey;
            const hitW = 28;
            const hitX = rtl ? 0 : Math.max(0, viewW - hitW);
            scrollbarHit.position.set(hitX, 0);
            scrollbarHit.hitArea = new Rectangle(0, 0, hitW, viewH);

            scrollbarTrack.clear();
            scrollbarTrack
                .roundRect(barX, padY, barW, trackH, barW / 2)
                .fill({ color: scrollbarTrackColor, alpha: 0.18 });
        }

        const thumbKey = `${barX}|${barW}|${thumbH}|${sbDragging ? 1 : 0}`;
        if (thumbKey !== lastThumbKey) {
            lastThumbKey = thumbKey;
            scrollbarThumb.clear();
            scrollbarThumb
                .roundRect(barX, 0, barW, thumbH, barW / 2)
                .fill({ color: scrollbarThumbColor, alpha: sbDragging ? 0.96 : 0.8 });
        }
        scrollbarThumb.position.set(0, thumbY);
    };

    const notifyViewportListeners = () => {
        opts.onScrollChange?.(scrollY, viewH);
        if (viewportListeners.size > 0) {
            for (const cb of viewportListeners) {
                try {
                    cb(scrollY, viewH);
                } catch {}
            }
        }
    };

    const applyScroll = (nextY: number, activeScroll = false) => {
        if (destroyed || container.destroyed || content.destroyed) return;
        const clamped = clampScroll(nextY);
        const moved = Math.abs(clamped - scrollY) > 0.25;
        scrollY = clamped;
        content.y = -Math.round(scrollY);
        drawScrollbar();
        updateViewportCulling();
        if (activeScroll || moved) {
            isActivelyScrolling = true;
            scheduleIdleTextureCache(140);
        }
        notifyViewportListeners();
        requestRender();
    };

    const redrawViewport = () => {
        if (destroyed || maskGfx.destroyed) return;
        maskGfx.clear();
        maskGfx.rect(0, 0, viewW, viewH).fill({ color: 0xffffff, alpha: 1 });
        container.hitArea = new Rectangle(0, 0, viewW, viewH);
        lastTrackKey = '';
        applyScroll(scrollY);
    };

    // --- Inertial momentum animation ---
    let momentumRaf = 0;
    let velY = 0;
    let lastMomentumTs = 0;

    const stopMomentum = () => {
        if (momentumRaf) {
            window.cancelAnimationFrame(momentumRaf);
            momentumRaf = 0;
        }
        velY = 0;
    };

    const startMomentum = (initialVelY: number) => {
        stopMomentum();
        if (Math.abs(initialVelY) < 0.08 || getMaxScroll() <= 0) return;
        velY = Math.max(-3.2, Math.min(3.2, initialVelY));
        lastMomentumTs = performance.now();

        const step = (now: number) => {
            if (destroyed) return;
            const dt = Math.min(48, Math.max(1, now - lastMomentumTs));
            lastMomentumTs = now;

            const prevY = scrollY;
            const nextY = clampScroll(prevY + velY * dt);
            applyScroll(nextY, true);

            velY *= Math.pow(0.92, dt / 16.67);

            const hitEdge = nextY === prevY && Math.abs(velY * dt) > 0.25;
            if (Math.abs(velY) < 0.03 || hitEdge) {
                stopMomentum();
                scheduleIdleTextureCache(90);
                return;
            }
            momentumRaf = window.requestAnimationFrame(step);
        };
        momentumRaf = window.requestAnimationFrame(step);
    };

    // --- Programmatic smooth scroll animation (used by scrollTo / scrollToItem) ---
    let registeredItems: PixiScrollPanelItem[] = [];
    let animRaf = 0;
    let animOnComplete: (() => void) | null = null;

    const stopAutoAnimation = () => {
        if (animRaf) {
            window.cancelAnimationFrame(animRaf);
            animRaf = 0;
        }
        if (animOnComplete) {
            const cb = animOnComplete;
            animOnComplete = null;
            try {
                cb();
            } catch {}
        }
    };

    const animateScrollTo = (
        targetY: number,
        durationMs = 0,
        easing: 'ease' | 'linear' = 'ease',
        onComplete?: () => void,
    ) => {
        stopMomentum();
        stopAutoAnimation();
        const destY = clampScroll(targetY);
        if (!durationMs || durationMs <= 0 || Math.abs(destY - scrollY) < 0.5) {
            applyScroll(destY);
            if (onComplete) {
                try {
                    onComplete();
                } catch {}
            }
            return;
        }
        const startY = scrollY;
        const delta = destY - startY;
        const startTs = performance.now();
        const dur = Math.max(16, durationMs);
        animOnComplete = onComplete ?? null;

        const step = (now: number) => {
            if (destroyed) {
                animOnComplete = null;
                return;
            }
            const raw = Math.min(1, Math.max(0, (now - startTs) / dur));
            const eased =
                easing === 'linear'
                    ? raw
                    : raw < 0.5
                    ? 4 * raw * raw * raw
                    : 1 - Math.pow(-2 * raw + 2, 3) / 2;
            applyScroll(startY + delta * eased, true);
            if (raw >= 1) {
                animRaf = 0;
                const cb = animOnComplete;
                animOnComplete = null;
                scheduleIdleTextureCache(90);
                if (cb) {
                    try {
                        cb();
                    } catch {}
                }
                return;
            }
            animRaf = window.requestAnimationFrame(step);
        };
        animRaf = window.requestAnimationFrame(step);
    };

    const resolveItemBounds = (item: PixiScrollPanelItem | undefined): { y: number; height: number } | null => {
        if (!item) return null;
        if (!(item instanceof Container) && typeof item.y === 'number') {
            return { y: item.y, height: Math.max(1, item.height ?? 32) };
        }
        const node = item instanceof Container ? item : item.node;
        if (!node || node.destroyed) return null;
        let offsetY = 0;
        let cur: Container | null = node;
        while (cur && cur !== content) {
            offsetY += cur.y;
            cur = cur.parent;
        }
        if (cur !== content && typeof (item as any).y === 'number') {
            offsetY = (item as any).y;
        }
        let h = Math.ceil(node.height || 0);
        if (h <= 0) {
            try {
                h = Math.ceil(node.getLocalBounds().height);
            } catch {
                h = 32;
            }
        }
        return { y: offsetY, height: Math.max(1, h) };
    };

    // --- Scrollbar thumb drag & track tap ---
    let sbDragging = false;
    let sbStartGlobalY = 0;
    let sbStartScrollY = 0;

    const getLocalPointYFromClient = (clientY: number): number => {
        const canvasEl = app.canvas as HTMLCanvasElement | undefined;
        if (!canvasEl) return clientY;
        const rect = canvasEl.getBoundingClientRect();
        if (rect.height <= 0) return clientY;
        const screenY = ((clientY - rect.top) / rect.height) * app.screen.height;
        const b = container.getBounds();
        const scaleY = getWorldScaleY();
        return (screenY - b.minY) / scaleY;
    };

    scrollbarHit.on('pointerdown', (e: FederatedPointerEvent) => {
        e.stopPropagation();
        stopMomentum();
        stopAutoAnimation();
        opts.onUserInteract?.('scroll');
        if (destroyed || container.destroyed || content.destroyed) return;
        const maxScroll = getMaxScroll();
        if (maxScroll <= 0) return;

        const { padY, trackH, thumbH, thumbY } = getScrollbarMetrics();
        const localY = e.getLocalPosition(container).y;
        const travel = Math.max(1, trackH - thumbH);

        // If tapped outside the thumb, jump thumb center to pointer first
        if (localY < thumbY - 6 || localY > thumbY + thumbH + 6) {
            const targetProgress = Math.max(0, Math.min(1, (localY - padY - thumbH / 2) / travel));
            applyScroll(targetProgress * maxScroll, true);
        }

        sbDragging = true;
        sbStartGlobalY = e.global.y;
        sbStartScrollY = scrollY;
        scrollbarHit.cursor = 'grabbing';
        drawScrollbar();
        requestRender();

        const onSbMove = (ev: PointerEvent | MouseEvent | TouchEvent) => {
            if (!sbDragging || destroyed) return;
            const pt = getClientPoint(ev);
            const canvasEl = app.canvas as HTMLCanvasElement | undefined;
            if (canvasEl) {
                const rect = canvasEl.getBoundingClientRect();
                if (rect.height > 0) {
                    const screenY = ((pt.y - rect.top) / rect.height) * app.screen.height;
                    const dyLocal = (screenY - sbStartGlobalY) / getWorldScaleY();
                    const { trackH: th, thumbH: tbh, maxScroll: ms } = getScrollbarMetrics();
                    const trv = Math.max(1, th - tbh);
                    applyScroll(sbStartScrollY + (dyLocal / trv) * ms, true);
                    return;
                }
            }
            applyScroll(sbStartScrollY + ((getLocalPointYFromClient(pt.y) - (sbStartGlobalY - container.getBounds().minY) / getWorldScaleY()) / travel) * maxScroll, true);
        };

        const endSbDrag = () => {
            if (!sbDragging) return;
            sbDragging = false;
            scrollbarHit.cursor = 'grab';
            window.removeEventListener('pointermove', onSbMove as EventListener);
            window.removeEventListener('touchmove', onSbMove as EventListener);
            window.removeEventListener('mousemove', onSbMove as EventListener);
            window.removeEventListener('pointerup', endSbDrag);
            window.removeEventListener('touchend', endSbDrag);
            window.removeEventListener('mouseup', endSbDrag);
            window.removeEventListener('pointercancel', endSbDrag);
            scheduleIdleTextureCache(90);
            drawScrollbar();
            requestRender();
        };

        window.addEventListener('pointermove', onSbMove as EventListener, { passive: true });
        window.addEventListener('touchmove', onSbMove as EventListener, { passive: true });
        window.addEventListener('mousemove', onSbMove as EventListener, { passive: true });
        window.addEventListener('pointerup', endSbDrag, { passive: true });
        window.addEventListener('touchend', endSbDrag, { passive: true });
        window.addEventListener('mouseup', endSbDrag, { passive: true });
        window.addEventListener('pointercancel', endSbDrag, { passive: true });
    });

    // --- Touch / mouse drag scrolling + horizontal swipe handoff ---
    let isDragging = false;
    let dragInteractNotified = false;
    let activePointerId: number | null = null;
    let dragStartScreenX = 0;
    let dragStartScreenY = 0;
    let dragLastScreenY = 0;
    let dragLastTs = 0;
    let dragStartScrollY = 0;
    let lockAxis: 'none' | 'y' | 'x' = 'none';

    const getClientPoint = (ev: PointerEvent | MouseEvent | TouchEvent): { x: number; y: number } => {
        if ('clientX' in ev && typeof ev.clientX === 'number') {
            return { x: ev.clientX, y: ev.clientY };
        }
        const te = ev as TouchEvent;
        const t = te.touches?.[0] || te.changedTouches?.[0];
        return t ? { x: t.clientX, y: t.clientY } : { x: 0, y: 0 };
    };

    const clientToScreenPoint = (clientX: number, clientY: number): { x: number; y: number } => {
        const canvasEl = app.canvas as HTMLCanvasElement | undefined;
        if (!canvasEl) return { x: clientX, y: clientY };
        const rect = canvasEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return { x: clientX, y: clientY };
        return {
            x: ((clientX - rect.left) / rect.width) * app.screen.width,
            y: ((clientY - rect.top) / rect.height) * app.screen.height,
        };
    };

    const handleDragMoveScreen = (sx: number, sy: number) => {
        if (destroyed || !isDragging) return;
        const dxTotal = sx - dragStartScreenX;
        const dyTotal = sy - dragStartScreenY;

        if (lockAxis === 'none') {
            if (Math.max(Math.abs(dxTotal), Math.abs(dyTotal)) < 10) return;
            if (opts.onHorizontalSwipe && Math.abs(dxTotal) > Math.abs(dyTotal) * 1.25) {
                lockAxis = 'x';
            } else if (Math.abs(dyTotal) >= 8) {
                lockAxis = 'y';
                if (!dragInteractNotified) {
                    dragInteractNotified = true;
                    stopAutoAnimation();
                    opts.onUserInteract?.('scroll');
                    if (destroyed || container.destroyed || content.destroyed) return;
                }
            } else {
                return;
            }
        }

        if (lockAxis === 'y') {
            const worldScaleY = getWorldScaleY();
            const now = performance.now();
            const dt = Math.max(1, now - dragLastTs);
            const dyStep = (dragLastScreenY - sy) / worldScaleY;
            const instVel = dyStep / dt;
            velY = velY * 0.45 + instVel * 0.55;
            dragLastScreenY = sy;
            dragLastTs = now;
            applyScroll(dragStartScrollY - dyTotal / worldScaleY, true);
        }
    };

    const finishDragScreen = (sx: number) => {
        if (!isDragging) return;
        const dxTotal = sx - dragStartScreenX;
        const finalAxis = lockAxis;
        const releaseVel = velY;

        isDragging = false;
        dragInteractNotified = false;
        activePointerId = null;
        lockAxis = 'none';
        removeNativeDragListeners();

        if (destroyed) return;
        if (finalAxis === 'x' && Math.abs(dxTotal) > 50) {
            stopAutoAnimation();
            opts.onUserInteract?.('swipe');
            opts.onHorizontalSwipe?.(dxTotal);
            return;
        }
        if (finalAxis === 'y') {
            startMomentum(releaseVel);
        }
    };

    const onWindowNativeMove = (ev: Event) => {
        if (!isDragging || destroyed) return;
        if ('pointerId' in ev && activePointerId !== null) {
            const pid = (ev as PointerEvent).pointerId;
            if (typeof pid === 'number' && pid !== activePointerId) return;
        }
        const pt = getClientPoint(ev as PointerEvent | MouseEvent | TouchEvent);
        const scr = clientToScreenPoint(pt.x, pt.y);
        handleDragMoveScreen(scr.x, scr.y);
    };

    const onWindowNativeUp = (ev: Event) => {
        if (!isDragging) return;
        if ('pointerId' in ev && activePointerId !== null) {
            const pid = (ev as PointerEvent).pointerId;
            if (typeof pid === 'number' && pid !== activePointerId) return;
        }
        const pt = getClientPoint(ev as PointerEvent | MouseEvent | TouchEvent);
        const scr = clientToScreenPoint(pt.x, pt.y);
        finishDragScreen(scr.x);
    };

    const addNativeDragListeners = () => {
        window.addEventListener('pointermove', onWindowNativeMove, { passive: true });
        window.addEventListener('touchmove', onWindowNativeMove, { passive: true });
        window.addEventListener('mousemove', onWindowNativeMove, { passive: true });
        window.addEventListener('pointerup', onWindowNativeUp, { passive: true });
        window.addEventListener('touchend', onWindowNativeUp, { passive: true });
        window.addEventListener('mouseup', onWindowNativeUp, { passive: true });
        window.addEventListener('pointercancel', onWindowNativeUp, { passive: true });
    };

    const removeNativeDragListeners = () => {
        window.removeEventListener('pointermove', onWindowNativeMove);
        window.removeEventListener('touchmove', onWindowNativeMove);
        window.removeEventListener('mousemove', onWindowNativeMove);
        window.removeEventListener('pointerup', onWindowNativeUp);
        window.removeEventListener('touchend', onWindowNativeUp);
        window.removeEventListener('mouseup', onWindowNativeUp);
        window.removeEventListener('pointercancel', onWindowNativeUp);
    };

    // Pixi global pointer listeners ensure drag works seamlessly even when native pointerId differs
    container.on('globalpointermove', (e: FederatedPointerEvent) => {
        if (!isDragging || destroyed) return;
        if (activePointerId !== null && typeof (e as any).pointerId === 'number' && (e as any).pointerId !== activePointerId) {
            return;
        }
        handleDragMoveScreen(e.global.x, e.global.y);
    });

    container.on('pointerup', (e: FederatedPointerEvent) => {
        if (!isDragging) return;
        finishDragScreen(e.global.x);
    });

    container.on('pointerupoutside', (e: FederatedPointerEvent) => {
        if (!isDragging) return;
        finishDragScreen(e.global.x);
    });

    container.on('pointerdown', (e: FederatedPointerEvent) => {
        e.stopPropagation();
        stopMomentum();
        stopAutoAnimation();
        const pointerId = typeof (e as any).pointerId === 'number' ? (e as any).pointerId : null;

        isDragging = true;
        dragInteractNotified = false;
        activePointerId = pointerId;
        dragStartScreenX = e.global.x;
        dragStartScreenY = e.global.y;
        dragLastScreenY = e.global.y;
        dragLastTs = performance.now();
        dragStartScrollY = scrollY;
        lockAxis = 'none';
        velY = 0;

        addNativeDragListeners();
    });

    // --- Mouse wheel support ---
    const canvasEl = app.canvas as HTMLCanvasElement | undefined;
    const isVisibleAndInTree = () => {
        if (destroyed || container.destroyed || !container.visible) return false;
        let cur: Container | null = container;
        while (cur) {
            if (!cur.visible) return false;
            cur = cur.parent;
        }
        return true;
    };

    const onWheel = (ev: WheelEvent) => {
        if (!isVisibleAndInTree() || !canvasEl) return;
        const rect = canvasEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const scaleX = app.screen.width / rect.width;
        const scaleY = app.screen.height / rect.height;
        const px = (ev.clientX - rect.left) * scaleX;
        const py = (ev.clientY - rect.top) * scaleY;

        const b = container.getBounds();
        if (px < b.minX || px > b.maxX || py < b.minY || py > b.maxY) return;

        ev.preventDefault();
        stopMomentum();
        stopAutoAnimation();
        opts.onUserInteract?.('scroll');
        if (destroyed || container.destroyed || content.destroyed) return;
        const unit = ev.deltaMode === 1 ? 18 : ev.deltaMode === 2 ? viewH : 1;
        const delta = ev.deltaY * unit;
        const step = delta === 0 ? 0 : Math.sign(delta) * Math.min(Math.abs(delta), wheelStepPx * 2.5);
        applyScroll(scrollY + step, true);
    };

    if (canvasEl) {
        canvasEl.addEventListener('wheel', onWheel, { passive: false });
    }

    // --- Keyboard arrow support ---
    const onKeyDown = (ev: KeyboardEvent) => {
        if (!enableKeyboardArrows || !isVisibleAndInTree()) return;
        const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

        if (ev.key === 'ArrowDown') {
            ev.preventDefault();
            stopMomentum();
            stopAutoAnimation();
            opts.onUserInteract?.('scroll');
            if (!destroyed) applyScroll(scrollY + arrowStepPx, true);
        } else if (ev.key === 'ArrowUp') {
            ev.preventDefault();
            stopMomentum();
            stopAutoAnimation();
            opts.onUserInteract?.('scroll');
            if (!destroyed) applyScroll(scrollY - arrowStepPx, true);
        } else if (ev.key === 'PageDown') {
            ev.preventDefault();
            stopMomentum();
            stopAutoAnimation();
            opts.onUserInteract?.('scroll');
            if (!destroyed) applyScroll(scrollY + Math.max(60, viewH * 0.85), true);
        } else if (ev.key === 'PageUp') {
            ev.preventDefault();
            stopMomentum();
            stopAutoAnimation();
            opts.onUserInteract?.('scroll');
            if (!destroyed) applyScroll(scrollY - Math.max(60, viewH * 0.85), true);
        }
    };

    if (enableKeyboardArrows) {
        window.addEventListener('keydown', onKeyDown);
    }

    const unsubPerfMode = subscribeDevPixiPerfMode(() => {
        if (destroyed || content.destroyed) return;
        updateViewportCulling();
        if (getDevPixiPerfMode() === 'culling_cache') {
            scheduleIdleTextureCache(60);
        } else {
            clearIdleCacheTimer();
            disableRegisteredCaches();
            markParentRenderGroupDirty(content);
        }
        requestRender();
    });

    redrawViewport();

    return {
        container,
        content,
        setViewportSize(width: number, height: number, nextRtl?: boolean) {
            if (destroyed) return;
            viewW = Math.max(40, Math.round(width));
            viewH = Math.max(40, Math.round(height));
            if (typeof nextRtl === 'boolean') rtl = nextRtl;
            redrawViewport();
        },
        setContentHeight(height: number) {
            if (destroyed) return;
            contentH = Math.max(0, Math.ceil(height));
            defaultCullCache = null;
            applyScroll(scrollY);
        },
        setItems(items: PixiScrollPanelItem[]) {
            if (destroyed) return;
            registeredItems = items.slice();
            defaultCullCache = null;
            updateViewportCulling();
        },
        registerCullNodes(entries: PixiScrollCullEntry[]) {
            if (destroyed) return;
            explicitCullEntries = entries.filter((e) => e && e.node && !e.node.destroyed && (e.node.visible || culledOutNodes.has(e.node)));
            updateViewportCulling();
        },
        registerCacheableNodes(entries: PixiScrollCacheEntry[]) {
            if (destroyed) return;
            registeredCacheEntries = entries.filter((e) => e && e.node && !e.node.destroyed && e.width > 0 && e.height > 0);
            if (getDevPixiPerfMode() === 'culling_cache') {
                scheduleIdleTextureCache(80);
            } else {
                clearIdleCacheTimer();
                disableRegisteredCaches();
            }
        },
        onViewportChange(cb: (sy: number, vh: number) => void) {
            viewportListeners.add(cb);
            return () => {
                viewportListeners.delete(cb);
            };
        },
        isBoundsVisible(y: number, height: number, marginPx = 0) {
            return y + height >= scrollY - marginPx && y <= scrollY + viewH + marginPx;
        },
        scrollTo(y: number, durationMs = 0, easing: 'ease' | 'linear' = 'ease', onComplete?: () => void) {
            if (destroyed) {
                onComplete?.();
                return;
            }
            animateScrollTo(y, durationMs, easing, onComplete);
        },
        scrollToItem(
            index: number,
            duration = 450,
            align: 'top' | 'center' | 'nearest' = 'center',
            easing: 'ease' | 'linear' = 'ease',
        ) {
            if (destroyed) return;
            const list = registeredItems.length > 0 ? registeredItems : content.children;
            if (!list || list.length === 0) return;
            const clampedIdx = Math.max(0, Math.min(list.length - 1, Math.round(index)));
            const bounds = resolveItemBounds(list[clampedIdx]);
            if (!bounds) return;

            let targetY = scrollY;
            if (align === 'top') {
                targetY = bounds.y - 10;
            } else if (align === 'center') {
                if (bounds.height >= viewH - 16) {
                    targetY = bounds.y - 8;
                } else {
                    targetY = bounds.y - (viewH - bounds.height) * 0.42;
                }
            } else {
                const pad = 12;
                if (bounds.y < scrollY + pad) {
                    targetY = bounds.y - pad;
                } else if (bounds.y + bounds.height > scrollY + viewH - pad) {
                    targetY = bounds.y + bounds.height - viewH + pad;
                }
            }
            animateScrollTo(targetY, duration, easing);
        },
        scrollBy(dy: number) {
            if (destroyed) return;
            stopMomentum();
            stopAutoAnimation();
            applyScroll(scrollY + dy, true);
        },
        stopAnimation() {
            stopMomentum();
            stopAutoAnimation();
        },
        getScrollY() {
            return scrollY;
        },
        getMaxScrollY() {
            return getMaxScroll();
        },
        getViewportHeight() {
            return viewH;
        },
        getContentHeight() {
            return contentH;
        },
        getContentWidth() {
            const sbPad = showScrollbar ? Math.max(4, scrollbarWidth) + 12 : 4;
            return Math.max(40, viewW - sbPad);
        },
        clearContent() {
            if (destroyed || content.destroyed) return;
            clearIdleCacheTimer();
            disableRegisteredCaches();
            registeredCacheEntries = [];
            isActivelyScrolling = false;
            stopMomentum();
            stopAutoAnimation();
            registeredItems = [];
            explicitCullEntries = null;
            defaultCullCache = null;
            defaultCullChildCount = -1;
            markParentRenderGroupDirty(content);
            const removed = content.removeChildren();
            for (const child of removed) {
                safeDestroyPixiChild(child, { children: true });
            }
            contentH = 0;
            scrollY = 0;
            content.y = 0;
            drawScrollbar();
            notifyViewportListeners();
            requestRender();
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            isDragging = false;
            sbDragging = false;
            clearIdleCacheTimer();
            disableRegisteredCaches();
            registeredCacheEntries = [];
            registeredItems = [];
            explicitCullEntries = null;
            defaultCullCache = null;
            viewportListeners.clear();
            unsubPerfMode();
            stopMomentum();
            stopAutoAnimation();
            removeNativeDragListeners();
            if (canvasEl) canvasEl.removeEventListener('wheel', onWheel);
            if (enableKeyboardArrows) window.removeEventListener('keydown', onKeyDown);
            try {
                viewport.mask = null;
                safeDestroyPixiChild(container, { children: true });
            } catch {
                // Safe teardown
            }
        },
    };
}
