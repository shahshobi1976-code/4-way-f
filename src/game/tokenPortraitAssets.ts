// High-resolution animated character sprite & portrait asset manager.
// Extracts transparent cutouts from the 3D Pixar-style Animal & Human sprite sheets
// and synthesizes cached high-res Marvel Hero textures for PixiJS board sprites & Canvas2D celebrations.
import { Texture } from 'pixi.js';
import {
    isMarvelHeroKind,
    MARVEL_HERO_ACCENT,
    MARVEL_HERO_KINDS,
    type MarvelHeroKind,
} from './marvelTokens';
import { drawMarvelHeroPortrait } from './marvelHeroPortraits';
import type { AnimalTokenKind, HumanTokenKind, ResolvedTokenKind } from './tokens';

interface SheetCellSpec {
    sheetUrl: string;
    cols: number;
    rows: number;
    col: number;
    row: number;
    maxFracY?: number; // optional bottom crop before flood-fill (strips bottom labels)
}

const SHEET_ANIMALS_A = new URL('../assets/images/wild_animals_a_1796043375330.jpg', import.meta.url).href;
const SHEET_ANIMALS_B = new URL('../assets/images/wild_animals_b_1796043376071.jpg', import.meta.url).href;
const SHEET_HUMANS_A = new URL('../assets/images/human_champs_a_1796043377423.jpg', import.meta.url).href;
const SHEET_HUMANS_B = new URL('../assets/images/human_champs_b_1796043378416.jpg', import.meta.url).href;

export const CHARACTER_SHEET_SPECS: Record<AnimalTokenKind | HumanTokenKind, SheetCellSpec> = {
    // Wild Animals A (3x2)
    lion: { sheetUrl: SHEET_ANIMALS_A, cols: 3, rows: 2, col: 0, row: 0 },
    elephant: { sheetUrl: SHEET_ANIMALS_A, cols: 3, rows: 2, col: 1, row: 0 },
    eagle: { sheetUrl: SHEET_ANIMALS_A, cols: 3, rows: 2, col: 2, row: 0 },
    horse: { sheetUrl: SHEET_ANIMALS_A, cols: 3, rows: 2, col: 0, row: 1 },
    wolf: { sheetUrl: SHEET_ANIMALS_A, cols: 3, rows: 2, col: 1, row: 1 },
    frog: { sheetUrl: SHEET_ANIMALS_A, cols: 3, rows: 2, col: 2, row: 1 },
    // Wild Animals B (2x2)
    cobra: { sheetUrl: SHEET_ANIMALS_B, cols: 2, rows: 2, col: 0, row: 0 },
    gorilla: { sheetUrl: SHEET_ANIMALS_B, cols: 2, rows: 2, col: 1, row: 0 },
    kangaroo: { sheetUrl: SHEET_ANIMALS_B, cols: 2, rows: 2, col: 0, row: 1 },
    rooster: { sheetUrl: SHEET_ANIMALS_B, cols: 2, rows: 2, col: 1, row: 1 },
    // Human Champions A (3x2) - clip row 0 slightly above footer captions
    belly_dancer: { sheetUrl: SHEET_HUMANS_A, cols: 3, rows: 2, col: 0, row: 0, maxFracY: 0.855 },
    sprinter: { sheetUrl: SHEET_HUMANS_A, cols: 3, rows: 2, col: 1, row: 0, maxFracY: 0.855 },
    model: { sheetUrl: SHEET_HUMANS_A, cols: 3, rows: 2, col: 2, row: 0, maxFracY: 0.855 },
    gymnast: { sheetUrl: SHEET_HUMANS_A, cols: 3, rows: 2, col: 0, row: 1 },
    wrestler: { sheetUrl: SHEET_HUMANS_A, cols: 3, rows: 2, col: 1, row: 1 },
    climber: { sheetUrl: SHEET_HUMANS_A, cols: 3, rows: 2, col: 2, row: 1 },
    // Human Champions B (2x2)
    ninja: { sheetUrl: SHEET_HUMANS_B, cols: 2, rows: 2, col: 0, row: 0 },
    skateboarder: { sheetUrl: SHEET_HUMANS_B, cols: 2, rows: 2, col: 1, row: 0 },
    breakdancer: { sheetUrl: SHEET_HUMANS_B, cols: 2, rows: 2, col: 0, row: 1 },
    weightlifter: { sheetUrl: SHEET_HUMANS_B, cols: 2, rows: 2, col: 1, row: 1 },
};

const sheetImageCache = new Map<string, HTMLImageElement>();
const sheetLoadPromises = new Map<string, Promise<HTMLImageElement>>();
const canvasCache = new Map<string, HTMLCanvasElement>();
const textureCache = new Map<string, Texture>();
const readyListeners = new Set<() => void>();
let preloadTriggered = false;

function notifyReady(): void {
    readyListeners.forEach((cb) => {
        try {
            cb();
        } catch {
            // ignore listener error
        }
    });
}

export function onPortraitAssetsReady(cb: () => void): () => void {
    readyListeners.add(cb);
    return () => {
        readyListeners.delete(cb);
    };
}

function isDarkBgPixel(r: number, g: number, b: number): boolean {
    const maxC = Math.max(r, g, b);
    const sum = r + g + b;
    return maxC <= 34 && sum <= 76;
}

/**
 * Extracts a single sprite from a grid cell on a black studio backdrop:
 * 1) Insets past 1px white grid lines & optional bottom label strip
 * 2) Runs BFS border flood-fill so interior dark outlines/suits remain 100% intact
 * 3) Strips tiny disconnected specks (< 3.5% of main character pixel area)
 * 4) Softens anti-aliased silhouette edge and tightly trims to character bounds
 */
export function extractCharacterCellCanvas(
    img: HTMLImageElement,
    spec: SheetCellSpec,
    maxDim = 360,
): HTMLCanvasElement | null {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function' || !img.naturalWidth || !img.naturalHeight) return null;

    const cellW = img.naturalWidth / spec.cols;
    const cellH = img.naturalHeight / spec.rows;
    const padX = cellW * 0.025;
    const padTop = cellH * 0.025;
    const maxBottom = cellH * (spec.maxFracY ?? 0.975);

    const sx = Math.round(spec.col * cellW + padX);
    const sy = Math.round(spec.row * cellH + padTop);
    const sw = Math.max(8, Math.round(cellW - padX * 2));
    const sh = Math.max(8, Math.round(maxBottom - padTop));

    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const cw = Math.max(16, Math.round(sw * scale));
    const ch = Math.max(16, Math.round(sh * scale));

    const work = document.createElement('canvas');
    work.width = cw;
    work.height = ch;
    const wctx = work.getContext('2d');
    if (!wctx) return null;

    wctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    const imgData = wctx.getImageData(0, 0, cw, ch);
    const d = imgData.data;
    const total = cw * ch;

    const bgMask = new Uint8Array(total);
    const queue = new Int32Array(total);
    let qHead = 0;
    let qTail = 0;

    const trySeed = (idx: number) => {
        if (bgMask[idx]) return;
        const p = idx * 4;
        if (isDarkBgPixel(d[p], d[p + 1], d[p + 2])) {
            bgMask[idx] = 1;
            queue[qTail++] = idx;
        }
    };

    for (let x = 0; x < cw; x++) {
        trySeed(x);
        trySeed((ch - 1) * cw + x);
    }
    for (let y = 0; y < ch; y++) {
        trySeed(y * cw);
        trySeed(y * cw + (cw - 1));
    }

    while (qHead < qTail) {
        const idx = queue[qHead++];
        const x = idx % cw;
        const y = (idx - x) / cw;
        if (x > 0) trySeed(idx - 1);
        if (x + 1 < cw) trySeed(idx + 1);
        if (y > 0) trySeed(idx - cw);
        if (y + 1 < ch) trySeed(idx + cw);
    }

    // Apply transparent mask + subtle edge feathering
    for (let idx = 0; idx < total; idx++) {
        const p = idx * 4;
        if (bgMask[idx]) {
            d[p + 3] = 0;
            continue;
        }
        const x = idx % cw;
        const y = (idx - x) / cw;
        const touchesBg =
            (x > 0 && bgMask[idx - 1]) ||
            (x + 1 < cw && bgMask[idx + 1]) ||
            (y > 0 && bgMask[idx - cw]) ||
            (y + 1 < ch && bgMask[idx + cw]);
        if (touchesBg) {
            const lum = (d[p] + d[p + 1] + d[p + 2]) / 3;
            if (lum < 48) {
                d[p + 3] = Math.min(255, Math.round((lum / 48) * 195));
            }
        }
    }

    // Connected component pass to drop tiny stray caption/dust islands (< 3.5% of largest body)
    const compId = new Int32Array(total);
    const compAreas: number[] = [0];
    let curComp = 0;
    for (let idx = 0; idx < total; idx++) {
        if (d[idx * 4 + 3] <= 24 || compId[idx] !== 0) continue;
        curComp++;
        let area = 0;
        let chHead = 0;
        let chTail = 0;
        compId[idx] = curComp;
        queue[chTail++] = idx;
        while (chHead < chTail) {
            const cur = queue[chHead++];
            area++;
            const x = cur % cw;
            const y = (cur - x) / cw;
            const pushN = (nIdx: number) => {
                if (compId[nIdx] === 0 && d[nIdx * 4 + 3] > 24) {
                    compId[nIdx] = curComp;
                    queue[chTail++] = nIdx;
                }
            };
            if (x > 0) pushN(cur - 1);
            if (x + 1 < cw) pushN(cur + 1);
            if (y > 0) pushN(cur - cw);
            if (y + 1 < ch) pushN(cur + cw);
        }
        compAreas[curComp] = area;
    }

    let maxArea = 0;
    for (let c = 1; c < compAreas.length; c++) {
        if (compAreas[c] > maxArea) maxArea = compAreas[c];
    }
    const minKeepArea = Math.max(18, Math.floor(maxArea * 0.035));

    let minX = cw;
    let minY = ch;
    let maxX = -1;
    let maxY = -1;
    for (let idx = 0; idx < total; idx++) {
        const cid = compId[idx];
        if (cid > 0 && compAreas[cid] < minKeepArea) {
            d[idx * 4 + 3] = 0;
        }
        if (d[idx * 4 + 3] > 20) {
            const x = idx % cw;
            const y = (idx - x) / cw;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
        }
    }

    wctx.putImageData(imgData, 0, 0);

    if (maxX <= minX || maxY <= minY) return work;

    const margin = 4;
    const tx = Math.max(0, minX - margin);
    const ty = Math.max(0, minY - margin);
    const tw = Math.min(cw - tx, maxX - minX + 1 + margin * 2);
    const th = Math.min(ch - ty, maxY - minY + 1 + margin * 2);

    const out = document.createElement('canvas');
    out.width = tw;
    out.height = th;
    const octx = out.getContext('2d');
    if (!octx) return work;
    octx.drawImage(work, tx, ty, tw, th, 0, 0, tw, th);
    return out;
}

function buildMarvelHeroCanvas(kind: MarvelHeroKind): HTMLCanvasElement | null {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const size = 384;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    drawMarvelHeroPortrait(ctx, kind, {
        cx: size * 0.5,
        cy: size * 0.52,
        scale: size * 0.42,
        timeSec: 0.25,
        seatColor: MARVEL_HERO_ACCENT[kind],
        reducedMotion: true,
    });
    return canvas;
}

function loadSheet(url: string): Promise<HTMLImageElement> {
    const existing = sheetImageCache.get(url);
    if (existing && existing.complete && existing.naturalWidth > 0) {
        return Promise.resolve(existing);
    }
    const inflight = sheetLoadPromises.get(url);
    if (inflight) return inflight;

    const promise = new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        sheetImageCache.set(url, img);
        img.addEventListener(
            'load',
            () => {
                // Extract every cell belonging to this sheet cleanly into caches
                for (const [k, spec] of Object.entries(CHARACTER_SHEET_SPECS)) {
                    if (spec.sheetUrl === url && !canvasCache.has(k)) {
                        const c = extractCharacterCellCanvas(img, spec);
                        if (c) {
                            canvasCache.set(k, c);
                        }
                    }
                }
                notifyReady();
                resolve(img);
            },
            { once: true },
        );
        img.addEventListener('error', (e) => reject(e), { once: true });
    });

    sheetLoadPromises.set(url, promise);
    return promise;
}

const hasDomCanvas = (): boolean =>
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    typeof document.createElement === 'function' &&
    typeof Image === 'function';

export function preloadCharacterPortraits(): void {
    if (!hasDomCanvas() || preloadTriggered) return;
    preloadTriggered = true;

    // Warm Marvel hero cached sprite canvases synchronously
    for (const hero of MARVEL_HERO_KINDS) {
        if (!canvasCache.has(hero)) {
            const c = buildMarvelHeroCanvas(hero);
            if (c) canvasCache.set(hero, c);
        }
    }

    // Load all 4 animal & human 3D sprite sheets asynchronously
    for (const url of [SHEET_ANIMALS_A, SHEET_ANIMALS_B, SHEET_HUMANS_A, SHEET_HUMANS_B]) {
        void loadSheet(url).catch(() => {});
    }
}

export function getCharacterPortraitCanvas(kind: ResolvedTokenKind): HTMLCanvasElement | null {
    if (!hasDomCanvas() || kind === 'default') return null;
    preloadCharacterPortraits();

    const cached = canvasCache.get(kind);
    if (cached) return cached;

    if (isMarvelHeroKind(kind)) {
        const c = buildMarvelHeroCanvas(kind);
        if (c) canvasCache.set(kind, c);
        return c;
    }

    const spec = (CHARACTER_SHEET_SPECS as Record<string, SheetCellSpec | undefined>)[kind];
    if (!spec) return null;
    const img = sheetImageCache.get(spec.sheetUrl);
    if (img && img.complete && img.naturalWidth > 0) {
        const c = extractCharacterCellCanvas(img, spec);
        if (c) {
            canvasCache.set(kind, c);
            return c;
        }
    }
    return null;
}

export function getCharacterBoardTexture(kind: ResolvedTokenKind): Texture | null {
    if (!hasDomCanvas() || kind === 'default') return null;
    const existing = textureCache.get(kind);
    if (existing) return existing;

    const canvas = getCharacterPortraitCanvas(kind);
    if (!canvas) return null;

    try {
        const tex = Texture.from(canvas);
        textureCache.set(kind, tex);
        return tex;
    } catch {
        return null;
    }
}

// Auto-warm in browser context
if (hasDomCanvas()) {
    preloadCharacterPortraits();
}
