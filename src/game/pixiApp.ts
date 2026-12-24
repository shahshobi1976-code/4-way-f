import {
    AbstractRenderer,
    Application,
    BatcherPipe,
    CanvasTextGenerator,
    CanvasTextPipe,
    Container,
    GraphicsPipe,
    RenderGroup,
    RenderGroupSystem,
    SpritePipe,
    TexturePool,
    UPDATE_PRIORITY,
    ViewContainer,
    WebGLRenderer,
    extensions,
} from 'pixi.js';
import {
    getDevPixiPerfMode,
    getDevRecordingMode,
    isTopDevRecordingSurface,
    notifyDevPostRender,
    registerDevRecordingSurface,
    subscribeDevRecordingMode,
    subscribeDevUiScaleSetting,
} from './bus';
import { runWithDevUiScaleFallback } from './devDiagnostics';

// PixiJS v8 TexturePool bugfix:
// In PixiJS v8, TexturePoolClass.returnTexture() calls `this._texturePool[key].push(renderTexture)`.
// However, when TexturePool.clear() or GC occurs, `this._texturePool` is reset or uninitialized for that key,
// causing a fatal `TypeError: Cannot read properties of undefined (reading 'push')`.
// This defensive patch ensures the target array exists before calling .push().
try {
    if (TexturePool && typeof (TexturePool as any).returnTexture === 'function') {
        (TexturePool as any).returnTexture = function (renderTexture: any, resetStyle = false) {
            if (!renderTexture) return;
            try {
                const key = this._poolKeyHash?.[renderTexture.uid];
                if (key === undefined || key === null) return;
                if (!this._texturePool) {
                    this._texturePool = {};
                }
                if (!this._texturePool[key]) {
                    this._texturePool[key] = [];
                }
                if (resetStyle && this.textureStyle) {
                    renderTexture.source.style = this.textureStyle;
                }
                this._texturePool[key].push(renderTexture);
            } catch {
                // Absorb any race condition safely without crashing the rendering loop
            }
        };
    }
} catch {
    // Ignore environment variations
}

let activeRenderDepth = 0;
const postRenderDestroyQueue: Array<() => void> = [];
let postRenderDestroyScheduled = false;
const scheduledRenderApps = new WeakSet<Application>();

function flushPostRenderDestroyQueue(): void {
    postRenderDestroyScheduled = false;
    if (activeRenderDepth > 0 || postRenderDestroyQueue.length === 0) return;
    const tasks = postRenderDestroyQueue.splice(0, postRenderDestroyQueue.length);
    for (const fn of tasks) {
        try {
            fn();
        } catch {
            // Safe ignore during teardown
        }
    }
}

export function isPixiRenderInProgress(): boolean {
    return activeRenderDepth > 0;
}

export function markParentRenderGroupDirty(node: any): void {
    if (!node) return;
    let cur = node;
    let guard = 0;
    while (cur && guard++ < 32) {
        const rg = cur.renderGroup || cur.parentRenderGroup;
        if (rg && !rg.destroyed) {
            rg.structureDidChange = true;
        }
        cur = cur.parent;
    }
}

export function safeDestroyPixiChild(child: any, options: any = { children: true }): void {
    if (!child || child.destroyed) return;
    markParentRenderGroupDirty(child);
    try {
        if (child.parent && typeof child.parent.removeChild === 'function') {
            child.parent.removeChild(child);
        }
    } catch {
        // Safe detach
    }
    const runDestroy = () => {
        if (!child || child.destroyed) return;
        try {
            child.destroy(options);
        } catch {
            // Safe cleanup
        }
    };
    if (activeRenderDepth > 0) {
        postRenderDestroyQueue.push(runDestroy);
        if (!postRenderDestroyScheduled) {
            postRenderDestroyScheduled = true;
            queueMicrotask(flushPostRenderDestroyQueue);
        }
    } else {
        runDestroy();
    }
}

export function scheduleSafePixiRender(app: Application | null | undefined): void {
    if (!app || scheduledRenderApps.has(app)) return;
    const renderer = (app as any).renderer;
    const stage = (app as any).stage;
    if (!renderer || !renderer.renderPipes || !stage || stage.destroyed) return;
    scheduledRenderApps.add(app);
    queueMicrotask(() => {
        scheduledRenderApps.delete(app);
        const r = (app as any).renderer;
        const s = (app as any).stage;
        if (!r || !r.renderPipes || !s || s.destroyed) return;
        if (activeRenderDepth > 0 || r._ludoRendering) {
            r._ludoNeedsRerender = true;
            return;
        }
        try {
            app.render();
        } catch {
            // Safe ignore during teardown
        }
    });
}

export function wakeSubtreeRenderGroups(node: any, depth = 0): void {
    if (!node || node.destroyed || depth > 12) return;
    const rg = node.renderGroup;
    if (rg && !rg.destroyed) {
        rg.structureDidChange = true;
    }
    const children = node.children;
    if (Array.isArray(children) && children.length > 0) {
        for (let i = 0; i < children.length; i++) {
            const ch = children[i];
            if (ch && (ch.renderGroup || depth < 3)) {
                wakeSubtreeRenderGroups(ch, depth + 1);
            }
        }
    }
}

export const MAX_PIXI_CACHED_GROUPS = 16;
export const MAX_PIXI_CACHED_PIXELS = 4_000_000;
export const MAX_PIXI_CACHE_DIM = 2048;

const trackedCachedNodes = new Map<Container, { pixels: number }>();

function pruneTrackedPixiCaches(): number {
    let totalPixels = 0;
    for (const [node, meta] of trackedCachedNodes) {
        if (!node || node.destroyed || !(node as any).isCachedAsTexture) {
            trackedCachedNodes.delete(node);
        } else {
            totalPixels += meta.pixels;
        }
    }
    return totalPixels;
}

export function getTrackedPixiCacheStats(): { count: number; totalPixels: number } {
    const totalPixels = pruneTrackedPixiCaches();
    return { count: trackedCachedNodes.size, totalPixels };
}

export function clearAllTrackedPixiCaches(): void {
    for (const node of Array.from(trackedCachedNodes.keys())) {
        trackedCachedNodes.delete(node);
        if (!node || node.destroyed) continue;
        try {
            if ((node as any).isCachedAsTexture && typeof (node as any).cacheAsTexture === 'function') {
                (node as any).cacheAsTexture(false);
                markParentRenderGroupDirty(node);
            }
        } catch {
            // Safe ignore in teardown / non-WebGL
        }
    }
}

export function hasVisibleAncestorChain(node: Container | null | undefined): boolean {
    let cur: any = node;
    let guard = 0;
    while (cur && guard++ < 24) {
        if (cur.destroyed || !cur.visible) return false;
        cur = cur.parent;
    }
    return true;
}

/**
 * Budget-capped texture cache helper used ONLY for a small number of large static groups
 * in Perf mode (c) ('culling_cache') and ONLY while the container chain is visible.
 */
export function setLimitedPixiTextureCache(
    node: Container | null | undefined,
    widthPx: number,
    heightPx: number,
    enabled = true,
): boolean {
    if (!node || node.destroyed) return false;
    if (!enabled || getDevPixiPerfMode() !== 'culling_cache') {
        trackedCachedNodes.delete(node);
        try {
            if ((node as any).isCachedAsTexture && typeof (node as any).cacheAsTexture === 'function') {
                (node as any).cacheAsTexture(false);
                markParentRenderGroupDirty(node);
            }
        } catch {}
        return false;
    }
    const w = Math.max(1, Math.ceil(widthPx));
    const h = Math.max(1, Math.ceil(heightPx));
    if (w > MAX_PIXI_CACHE_DIM || h > MAX_PIXI_CACHE_DIM) return false;
    // CRITICAL Pixi v8 WebGL guard: never enable cacheAsTexture on a hidden subtree;
    // otherwise Pixi skips transform traversal and bakes an empty transparent FBO.
    if (!hasVisibleAncestorChain(node)) return false;

    const currentTotal = pruneTrackedPixiCaches();
    if ((node as any).isCachedAsTexture) {
        if (!trackedCachedNodes.has(node)) {
            trackedCachedNodes.set(node, { pixels: w * h });
        }
        return true;
    }
    const pixels = w * h;
    if (trackedCachedNodes.size >= MAX_PIXI_CACHED_GROUPS) return false;
    if (currentTotal + pixels > MAX_PIXI_CACHED_PIXELS) return false;

    try {
        if (typeof (node as any).cacheAsTexture === 'function') {
            (node as any).cacheAsTexture(true);
            if ((node as any).isCachedAsTexture) {
                trackedCachedNodes.set(node, { pixels });
                markParentRenderGroupDirty(node);
                return true;
            }
        }
    } catch {
        // Safe ignore in non-WebGL / teardown environments
    }
    return false;
}

export function setPixiTextureCache(node: Container | null | undefined, enabled = true): void {
    if (!node || node.destroyed) return;
    if (!enabled) {
        trackedCachedNodes.delete(node);
    }
    try {
        if (typeof (node as any).cacheAsTexture === 'function') {
            if (Boolean((node as any).isCachedAsTexture) !== enabled) {
                (node as any).cacheAsTexture(enabled);
                markParentRenderGroupDirty(node);
            }
        }
    } catch {
        // Safe ignore in non-WebGL / teardown environments
    }
}

export function refreshPixiTextureCache(node: Container | null | undefined): void {
    if (!node || node.destroyed) return;
    try {
        if ((node as any).isCachedAsTexture && typeof (node as any).updateCacheTexture === 'function') {
            (node as any).updateCacheTexture();
        }
    } catch {
        // Safe ignore in non-WebGL / teardown environments
    }
}

function hasInvalidBatchInstruction(renderGroup: any): boolean {
    if (!renderGroup || renderGroup.destroyed) return false;
    const set = renderGroup.instructionSet;
    if (set && Array.isArray(set.instructions) && typeof set.instructionSize === 'number') {
        const len = Math.min(set.instructionSize, set.instructions.length);
        for (let i = 0; i < len; i++) {
            const inst = set.instructions[i];
            if (!inst) return true;
            if (inst.renderPipeId === 'batch') {
                if (!inst.textures) return true;
                if (inst.action === 'startBatch' && (!inst.batcher || !inst.batcher.geometry || !inst.batcher.shader)) {
                    return true;
                }
            }
        }
    }
    const children = renderGroup.renderGroupChildren;
    if (Array.isArray(children)) {
        for (let i = 0; i < children.length; i++) {
            if (hasInvalidBatchInstruction(children[i])) return true;
        }
    }
    return false;
}

function markRenderGroupTreeDirty(renderGroup: any): void {
    if (!renderGroup || renderGroup.destroyed) return;
    renderGroup.structureDidChange = true;
    const children = renderGroup.renderGroupChildren;
    if (Array.isArray(children)) {
        for (let i = 0; i < children.length; i++) {
            markRenderGroupTreeDirty(children[i]);
        }
    }
}

/**
 * Sanitizes a RenderGroup's `childrenRenderablesToUpdate` list before PixiJS runs `validateRenderables()`.
 * Prevents `TypeError: Cannot read properties of undefined (reading 'validateRenderable')` when a
 * destroyed, unloaded, or non-piped container lingers in `childrenRenderablesToUpdate`.
 */
export function sanitizeRenderGroupQueue(renderGroup: any, renderPipes: any): boolean {
    if (!renderGroup || !renderPipes || renderGroup.root?.destroyed) {
        return false;
    }
    const queue = renderGroup.childrenRenderablesToUpdate;
    if (!queue || !Array.isArray(queue.list)) {
        renderGroup.structureDidChange = true;
        return false;
    }
    if (renderGroup.structureDidChange) {
        return true;
    }
    const { list, index } = queue;
    let writeIdx = 0;
    let needsRebuild = false;
    for (let i = 0; i < index; i++) {
        const item = list[i];
        const pipeId = item?.renderPipeId;
        const pipe = pipeId ? renderPipes[pipeId] : undefined;
        if (!item || item.destroyed || !pipe || typeof pipe.validateRenderable !== 'function') {
            needsRebuild = true;
        } else {
            list[writeIdx++] = item;
        }
    }
    if (needsRebuild || writeIdx !== index) {
        for (let i = writeIdx; i < index; i++) {
            list[i] = null;
        }
        queue.index = writeIdx;
        if (needsRebuild) {
            renderGroup.structureDidChange = true;
        }
    }
    return true;
}

const PATCHED_FLAG = '__ludoValidateRenderablePatched';

export function installPixiRenderGroupSafetyPatches(): void {
    try {
        const absProto = AbstractRenderer?.prototype as any;
        if (absProto && !absProto[PATCHED_FLAG]) {
            absProto[PATCHED_FLAG] = true;
            const origRender = absProto.render;
            if (typeof origRender === 'function') {
                absProto.render = function (args: any, deprecated?: any) {
                    if (!this.renderPipes || !this.runners) return;
                    if (this._ludoRendering) {
                        this._ludoNeedsRerender = true;
                        return;
                    }
                    this._ludoRendering = true;
                    this._ludoNeedsRerender = false;
                    activeRenderDepth++;
                    try {
                        return origRender.call(this, args, deprecated);
                    } finally {
                        activeRenderDepth = Math.max(0, activeRenderDepth - 1);
                        this._ludoRendering = false;
                        flushPostRenderDestroyQueue();
                        if (this._ludoNeedsRerender && this.renderPipes && this.runners) {
                            this._ludoNeedsRerender = false;
                            queueMicrotask(() => {
                                if (!this.renderPipes || !this.runners || this._ludoRendering) return;
                                const target = args?.container ? args : { container: this._lastObjectRendered };
                                if (target?.container && !target.container.destroyed) {
                                    try {
                                        this.render(target);
                                    } catch {
                                        // Safe ignore
                                    }
                                }
                            });
                        }
                    }
                };
            }
        }
    } catch {
        // Ignore environment variations
    }

    try {
        const viewProto = ViewContainer?.prototype as any;
        if (viewProto && !viewProto[PATCHED_FLAG]) {
            viewProto[PATCHED_FLAG] = true;
            const origOnViewUpdate = viewProto.onViewUpdate;
            if (typeof origOnViewUpdate === 'function') {
                viewProto.onViewUpdate = function (...args: any[]) {
                    if (this?.destroyed || this?._ludoDestroying) return;
                    return origOnViewUpdate.apply(this, args);
                };
            }
            const origDestroy = viewProto.destroy;
            if (typeof origDestroy === 'function') {
                viewProto.destroy = function (options?: any) {
                    if (this?.destroyed) return;
                    // Detach from active RenderGroup update queues before ViewContainer.unload() runs
                    const rg = this.renderGroup || this.parentRenderGroup;
                    if (rg && !rg.destroyed) {
                        rg.structureDidChange = true;
                    }
                    // Suppress trailing onViewUpdate() during unload() without running unload() twice
                    this._ludoDestroying = true;
                    return origDestroy.call(this, options);
                };
            }
        }
    } catch {
        // Ignore environment variations
    }

    try {
        const rgProto = RenderGroup?.prototype as any;
        if (rgProto && !rgProto[PATCHED_FLAG]) {
            rgProto[PATCHED_FLAG] = true;
            const origOnChildViewUpdate = rgProto.onChildViewUpdate;
            if (typeof origOnChildViewUpdate === 'function') {
                rgProto.onChildViewUpdate = function (child: any) {
                    if (!this.childrenRenderablesToUpdate || this.root?.destroyed) return;
                    if (!child || child.destroyed || !child.renderPipeId || child.renderPipeId === 'renderGroup') {
                        this.structureDidChange = true;
                        return;
                    }
                    return origOnChildViewUpdate.call(this, child);
                };
            }
            const origUpdateRenderable = rgProto.updateRenderable;
            if (typeof origUpdateRenderable === 'function') {
                rgProto.updateRenderable = function (renderable: any) {
                    if (!renderable || renderable.destroyed || renderable.globalDisplayStatus < 7) return;
                    const pipe = this.instructionSet?.renderPipes?.[renderable.renderPipeId];
                    if (!pipe || typeof pipe.updateRenderable !== 'function') {
                        this.structureDidChange = true;
                        renderable.didViewUpdate = false;
                        return;
                    }
                    return origUpdateRenderable.call(this, renderable);
                };
            }
        }
    } catch {
        // Ignore environment variations
    }

    try {
        const rgsProto = RenderGroupSystem?.prototype as any;
        if (rgsProto && !rgsProto[PATCHED_FLAG]) {
            rgsProto[PATCHED_FLAG] = true;
            const origUpdateRenderGroups = rgsProto._updateRenderGroups;
            if (typeof origUpdateRenderGroups === 'function') {
                rgsProto._updateRenderGroups = function (renderGroup: any) {
                    const renderer = this?._renderer;
                    if (!renderer || !renderer.renderPipes || !renderGroup) return;
                    if (!sanitizeRenderGroupQueue(renderGroup, renderer.renderPipes)) return;
                    if (hasInvalidBatchInstruction(renderGroup)) {
                        markRenderGroupTreeDirty(renderGroup);
                    }
                    return origUpdateRenderGroups.call(this, renderGroup);
                };
            }
            const origUpdateRenderables = rgsProto._updateRenderables;
            if (typeof origUpdateRenderables === 'function') {
                rgsProto._updateRenderables = function (renderGroup: any) {
                    if (!renderGroup?.childrenRenderablesToUpdate) return;
                    const { list, index } = renderGroup.childrenRenderablesToUpdate;
                    for (let i = 0; i < index; i++) {
                        const container = list[i];
                        if (container && !container.destroyed && container.didViewUpdate) {
                            renderGroup.updateRenderable(container);
                        }
                    }
                    for (let i = 0; i < index; i++) {
                        list[i] = null;
                    }
                };
            }
        }
    } catch {
        // Ignore environment variations
    }

    try {
        const bpProto = BatcherPipe?.prototype as any;
        if (bpProto && !bpProto[PATCHED_FLAG]) {
            bpProto[PATCHED_FLAG] = true;
            const origExecute = bpProto.execute;
            if (typeof origExecute === 'function') {
                bpProto.execute = function (batch: any) {
                    if (!batch || !this._adaptor || !this.renderer) return;
                    if (batch.action === 'startBatch') {
                        const batcher = batch.batcher;
                        if (!batcher || !batcher.geometry || !batcher.shader) {
                            return;
                        }
                    }
                    if (!batch.textures) return;
                    return origExecute.call(this, batch);
                };
            }
        }
    } catch {
        // Ignore environment variations
    }

    try {
        const tg = CanvasTextGenerator as any;
        if (tg && !tg[PATCHED_FLAG] && typeof tg._drawLetterSpacing === 'function') {
            tg[PATCHED_FLAG] = true;
            const origDrawLetterSpacing = tg._drawLetterSpacing;
            tg._drawLetterSpacing = function (
                text: string,
                style: any,
                canvasAndContext: any,
                x: number,
                y: number,
                isStroke?: boolean,
                wordSpacing?: number,
            ) {
                const ctx = canvasAndContext?.context as CanvasRenderingContext2D | undefined;
                if (ctx && typeof text === 'string' && text.includes('\u2067')) {
                    const prevDir = ctx.direction;
                    const prevAlign = ctx.textAlign;
                    try {
                        ctx.direction = 'rtl';
                        ctx.textAlign = 'left';
                        return origDrawLetterSpacing.call(this, text, style, canvasAndContext, x, y, isStroke, wordSpacing);
                    } finally {
                        ctx.direction = prevDir;
                        ctx.textAlign = prevAlign;
                    }
                }
                return origDrawLetterSpacing.call(this, text, style, canvasAndContext, x, y, isStroke, wordSpacing);
            };
        }
    } catch {
        // Ignore environment variations
    }
}

installPixiRenderGroupSafetyPatches();

/** Pixi v8 application factory: DPR cap, autoDensity, transparent canvas that fills `host`. */
export async function createPixiApp(host: HTMLElement): Promise<Application> {
    installPixiRenderGroupSafetyPatches();
    const app = new Application();
    try {
        await app.init({
            preference: 'webgl',
            resizeTo: host,
            backgroundAlpha: 0,
            antialias: true,
            autoDensity: true,
            // ADAPT: DPR cap (2 keeps phones smooth)
            resolution: Math.min(window.devicePixelRatio || 1, 2),
        });
    } catch (err: any) {
        console.warn('app.init autoDetect fallback to direct WebGLRenderer:', err);
        try {
            extensions.add(GraphicsPipe, CanvasTextPipe, SpritePipe);
        } catch {}
        const renderer = new WebGLRenderer();
        await (renderer as any).init({
            resizeTo: host,
            backgroundAlpha: 0,
            antialias: true,
            autoDensity: true,
            resolution: Math.min(window.devicePixelRatio || 1, 2),
        });
        app.renderer = renderer;
        (app as any).stage = new Container();
        (Application as any)._plugins?.forEach((plugin: any) => {
            try {
                plugin.init?.call(app, {
                    resizeTo: host,
                    autoDensity: true,
                    resolution: Math.min(window.devicePixelRatio || 1, 2),
                });
            } catch {}
        });
    }
    host.appendChild(app.canvas);
    app.canvas.dataset.pixiCanvas = '1';
    app.canvas.style.display = 'block';
    app.canvas.style.touchAction = 'none';
    app.canvas.style.overscrollBehavior = 'none';
    return app;
}

/**
 * Shared recording layout + frame-pump binding for any Pixi canvas surface (GameCanvas,
 * PixiInfoModalHost, PixiHowToModal, or StandalonePixiSampleOverlay).
 * Ensures recording starts from the open popup's exact dimensions/frames even outside a match.
 */
export function bindDevRecordingSurface(
    app: Application,
    host: HTMLElement,
    opts?: {
        onLayoutChanged?: () => void;
        shouldPauseTicker?: () => boolean;
    },
): { syncLayout: () => void; syncTicker: () => void; destroy: () => void } {
    const normalResizeTo = (app as any).resizeTo ?? host;
    const normalResolution = app.renderer?.resolution || 1;
    let disposed = false;
    let lastRenderedTick = -1;

    const applyLayout = () => {
        if (disposed || !host || !app.renderer || !(app.renderer as any).renderPipes || app.stage?.destroyed) return;
        const canvas = app.canvas as HTMLCanvasElement | undefined;
        const rec = getDevRecordingMode();
        const rect = host.getBoundingClientRect();
        const hostW = Math.max(1, Math.round(rect.width || host.clientWidth || window.innerWidth));
        const hostH = Math.max(1, Math.round(rect.height || host.clientHeight || window.innerHeight));

        if (rec.active) {
            try {
                if ((app as any).resizeTo) {
                    (app as any).resizeTo = null;
                }
            } catch {}
            const targetRes = rec.resolution > 0 ? rec.resolution : 1;
            if (
                app.screen.width !== rec.width ||
                app.screen.height !== rec.height ||
                Math.abs(app.renderer.resolution - targetRes) > 0.01
            ) {
                app.renderer.resize(rec.width, rec.height, targetRes);
            }
            if (canvas) {
                const fitScale = Math.min(hostW / rec.width, hostH / rec.height);
                const cssW = Math.max(1, Math.round(rec.width * fitScale));
                const cssH = Math.max(1, Math.round(rec.height * fitScale));
                canvas.style.position = 'absolute';
                canvas.style.left = '50%';
                canvas.style.top = '50%';
                canvas.style.transform = 'translate(-50%, -50%)';
                canvas.style.width = `${cssW}px`;
                canvas.style.height = `${cssH}px`;
                canvas.style.maxWidth = 'none';
                canvas.style.maxHeight = 'none';
            }
        } else {
            if (canvas) {
                canvas.style.position = '';
                canvas.style.left = '';
                canvas.style.top = '';
                canvas.style.transform = '';
                canvas.style.width = '';
                canvas.style.height = '';
                canvas.style.maxWidth = '';
                canvas.style.maxHeight = '';
            }
            try {
                (app as any).resizeTo = normalResizeTo;
            } catch {}
            if (
                hostW > 0 &&
                hostH > 0 &&
                (app.screen.width !== hostW ||
                    app.screen.height !== hostH ||
                    Math.abs(app.renderer.resolution - normalResolution) > 0.01)
            ) {
                app.renderer.resize(hostW, hostH, normalResolution);
            }
        }
        runWithDevUiScaleFallback('pixiApp.applyLayout', () => {
            opts?.onLayoutChanged?.();
        });
        scheduleSafePixiRender(app);
    };

    const ensureRenderedAndNotify = (forceRenderIfSameTick = false) => {
        if (disposed || !app.renderer || !(app.renderer as any).renderPipes || app.stage?.destroyed) return;
        const canvas = app.canvas as HTMLCanvasElement | undefined;
        if (!isTopDevRecordingSurface(canvas)) return;
        const rendererAny = app.renderer as any;
        if (rendererAny._ludoRendering) return;
        if (forceRenderIfSameTick || app.renderer.tick === lastRenderedTick) {
            try {
                app.render();
            } catch {
                // Safe ignore during teardown
            }
        }
        lastRenderedTick = app.renderer.tick;
        if (getDevRecordingMode().active) {
            notifyDevPostRender(performance.now());
        }
    };

    const onRecordingPostTick = () => {
        if (!getDevRecordingMode().active) return;
        ensureRenderedAndNotify(false);
    };

    const syncTicker = () => {
        if (disposed || !app?.ticker || !app.renderer || !(app.renderer as any).renderPipes) return;
        if (!getDevRecordingMode().active && opts?.shouldPauseTicker?.()) {
            app.ticker.stop();
        } else if (!app.ticker.started) {
            app.ticker.start();
        }
    };

    app.ticker?.add?.(onRecordingPostTick, null, UPDATE_PRIORITY.UTILITY);
    const unregSurface = registerDevRecordingSurface(app.canvas as HTMLCanvasElement, () =>
        ensureRenderedAndNotify(true),
    );
    if (getDevRecordingMode().active) {
        applyLayout();
        syncTicker();
    }
    const unsubRec = subscribeDevRecordingMode(() => {
        applyLayout();
        syncTicker();
    });
    const unsubUiScale = subscribeDevUiScaleSetting(() => {
        applyLayout();
    });

    return {
        syncLayout: applyLayout,
        syncTicker,
        destroy() {
            if (disposed) return;
            disposed = true;
            try {
                app.ticker?.remove?.(onRecordingPostTick);
            } catch {}
            unregSurface();
            unsubRec();
            unsubUiScale();
        },
    };
}
