// Canvas2D adapter bridging Pixi v8 GraphicsLike calls for full-screen equipped token celebrations & previews.
import { drawPawn, mix } from './draw';
import type { GraphicsFillOpts, GraphicsLike, GraphicsStrokeOpts } from './rig3d';
import {
    drawToken3D,
    isMarvelHeroKind,
    TOKEN_STYLE_LIST,
    type ResolvedTokenKind,
    type TokenStyleId,
} from './tokens';
import { drawMarvelHeroPortrait } from './marvelHeroPortraits';
import { getCharacterPortraitCanvas } from './tokenPortraitAssets';

function hexCss(color: number, alpha = 1): string {
    const clamped = Math.max(0, Math.min(0xffffff, Math.round(color)));
    const r = (clamped >> 16) & 255;
    const g = (clamped >> 8) & 255;
    const b = clamped & 255;
    return alpha >= 0.999 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

type PathCmd =
    | { type: 'circle'; x: number; y: number; r: number }
    | { type: 'ellipse'; x: number; y: number; rx: number; ry: number }
    | { type: 'rect'; x: number; y: number; w: number; h: number }
    | { type: 'roundRect'; x: number; y: number; w: number; h: number; r: number }
    | { type: 'poly'; pts: number[] }
    | { type: 'polyline'; pts: [number, number][] };

/**
 * Wraps a CanvasRenderingContext2D into our PixiJS v8 `GraphicsLike` subset.
 * Preserves the latest shape geometry across `.fill(...)` so chained `.fill(...).stroke(...)` calls
 * trace and stroke the exact same path cleanly.
 */
export function createCanvas2DGraphicsAdapter(ctx: CanvasRenderingContext2D): GraphicsLike {
    let currentShape: PathCmd | null = null;
    let polyline: [number, number][] | null = null;

    const trace = (cmd: PathCmd | null) => {
        if (!cmd) return false;
        ctx.beginPath();
        switch (cmd.type) {
            case 'circle':
                ctx.arc(cmd.x, cmd.y, Math.max(0.0001, cmd.r), 0, Math.PI * 2);
                return true;
            case 'ellipse':
                ctx.ellipse(cmd.x, cmd.y, Math.max(0.0001, cmd.rx), Math.max(0.0001, cmd.ry), 0, 0, Math.PI * 2);
                return true;
            case 'rect':
                ctx.rect(cmd.x, cmd.y, cmd.w, cmd.h);
                return true;
            case 'roundRect':
                if (typeof ctx.roundRect === 'function') {
                    ctx.roundRect(cmd.x, cmd.y, cmd.w, cmd.h, cmd.r);
                } else {
                    ctx.rect(cmd.x, cmd.y, cmd.w, cmd.h);
                }
                return true;
            case 'poly': {
                if (cmd.pts.length < 4) return false;
                ctx.moveTo(cmd.pts[0], cmd.pts[1]);
                for (let i = 2; i < cmd.pts.length; i += 2) {
                    ctx.lineTo(cmd.pts[i], cmd.pts[i + 1]);
                }
                ctx.closePath();
                return true;
            }
            case 'polyline': {
                if (cmd.pts.length < 2) return false;
                ctx.moveTo(cmd.pts[0][0], cmd.pts[0][1]);
                for (let i = 1; i < cmd.pts.length; i++) {
                    ctx.lineTo(cmd.pts[i][0], cmd.pts[i][1]);
                }
                return true;
            }
        }
    };

    const adapter: GraphicsLike = {
        clear() {
            currentShape = null;
            polyline = null;
            return adapter;
        },
        circle(x: number, y: number, r: number) {
            polyline = null;
            currentShape = { type: 'circle', x, y, r };
            return adapter;
        },
        ellipse(x: number, y: number, rx: number, ry: number) {
            polyline = null;
            currentShape = { type: 'ellipse', x, y, rx, ry };
            return adapter;
        },
        rect(x: number, y: number, w: number, h: number) {
            polyline = null;
            currentShape = { type: 'rect', x, y, w, h };
            return adapter;
        },
        roundRect(x: number, y: number, w: number, h: number, r: number) {
            polyline = null;
            currentShape = { type: 'roundRect', x, y, w, h, r };
            return adapter;
        },
        poly(pts: number[]) {
            polyline = null;
            currentShape = { type: 'poly', pts: pts.slice() };
            return adapter;
        },
        moveTo(x: number, y: number) {
            polyline = [[x, y]];
            currentShape = { type: 'polyline', pts: polyline };
            return adapter;
        },
        lineTo(x: number, y: number) {
            if (!polyline) {
                polyline = [[x, y]];
                currentShape = { type: 'polyline', pts: polyline };
            } else {
                polyline.push([x, y]);
            }
            return adapter;
        },
        fill(style: number | GraphicsFillOpts) {
            if (!trace(currentShape)) return adapter;
            const color = typeof style === 'number' ? style : style.color;
            const alpha = typeof style === 'number' ? 1 : (style.alpha ?? 1);
            ctx.save();
            ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
            ctx.fillStyle = hexCss(color, 1);
            ctx.fill();
            ctx.restore();
            return adapter;
        },
        stroke(style: GraphicsStrokeOpts) {
            if (!trace(currentShape)) return adapter;
            const color = style.color ?? 0xffffff;
            const width = style.width ?? 1;
            const alpha = style.alpha ?? 1;
            ctx.save();
            ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
            ctx.strokeStyle = hexCss(color, 1);
            ctx.lineWidth = Math.max(0.0001, width);
            ctx.lineCap = style.cap || 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
            ctx.restore();
            return adapter;
        },
    };

    return adapter;
}

const BADGE_LOOKUP = new Map<string, { emoji: string; title: string }>(
    TOKEN_STYLE_LIST.map((tk) => [tk.id, { emoji: tk.icon, title: tk.name }]),
);

export function getTokenDisplayBadge(idOrKind: TokenStyleId | ResolvedTokenKind | string | undefined): {
    emoji: string;
    title: string;
} {
    if (idOrKind && BADGE_LOOKUP.has(idOrKind)) {
        return BADGE_LOOKUP.get(idOrKind)!;
    }
    return { emoji: '♟️', title: 'Classic Pawn' };
}

export interface FullScreenTokenCelebrationOpts {
    charId: ResolvedTokenKind;
    seatColor: number;
    gender: 'girl' | 'boy';
    timeSec: number;
    progress: number; // 0..1 across celebration duration
    kind: 'center_home' | 'victory';
    reducedMotion?: boolean;
}

export function drawFullScreenTokenCelebration(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    opts: FullScreenTokenCelebrationOpts,
): void {
    if (width <= 0 || height <= 0) return;

    const minDim = Math.min(width, height);
    const cx = width * 0.5;
    const cy = height * (opts.kind === 'victory' ? 0.56 : 0.57);
    const t = opts.timeSec;
    const seatCol = opts.seatColor;
    const brightSeat = mix(seatCol, 0xffffff, 0.45);
    const prog = Math.max(0, Math.min(1, opts.progress));

    // Smooth entrance & exit envelope
    const fadeIn = Math.min(1, prog / 0.14);
    const fadeOut = opts.kind === 'victory' ? 1 : (prog > 0.84 ? Math.max(0, (1 - prog) / 0.16) : 1);
    const env = Math.min(fadeIn, fadeOut);
    const popScale = prog < 0.16 ? 0.72 + (prog / 0.16) * 0.34 : prog < 0.28 ? 1.06 - ((prog - 0.16) / 0.12) * 0.06 : 1;

    ctx.save();
    ctx.globalAlpha = env;

    const isMarvelVictory = isMarvelHeroKind(opts.charId) && opts.kind === 'victory';

    // 1. Subtle radial spotlight backdrop (lightened for Marvel Victory so custom WebGL shader remains crisp)
    const spotR = minDim * (opts.kind === 'victory' ? 0.46 : 0.40);
    if (!isMarvelVictory) {
        const radial = ctx.createRadialGradient(cx, cy - minDim * 0.08, spotR * 0.06, cx, cy - minDim * 0.08, spotR);
        radial.addColorStop(0, hexCss(brightSeat, opts.kind === 'victory' ? 0.40 : 0.34));
        radial.addColorStop(0.5, hexCss(seatCol, 0.22));
        radial.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = radial;
        ctx.fillRect(0, 0, width, height);

        // 2. Rotating hero energy beams (skip spin when reducedMotion)
        const beamCount = 8;
        const rotBase = opts.reducedMotion ? 0 : t * 0.75;
        ctx.save();
        ctx.translate(cx, cy - minDim * 0.09);
        for (let i = 0; i < beamCount; i++) {
            const ang = rotBase + (i / beamCount) * Math.PI * 2;
            ctx.save();
            ctx.rotate(ang);
            const grad = ctx.createLinearGradient(0, 0, spotR * 0.92, 0);
            grad.addColorStop(0, hexCss(brightSeat, 0.28));
            grad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(spotR * 0.92, -spotR * 0.11);
            ctx.lineTo(spotR * 0.92, spotR * 0.11);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }

    // 3. Archetype signature full-screen VFX behind hero stage
    const stageScale = minDim * 0.26;
    if (opts.charId === 'hero_thor') {
        // Jagged cyan lightning bolts around hero
        ctx.save();
        ctx.strokeStyle = hexCss(0x67e8f9, 0.85);
        ctx.lineWidth = Math.max(2, minDim * 0.006);
        for (let b = 0; b < 4; b++) {
            const ang = (b * Math.PI) / 2 + (opts.reducedMotion ? 0.3 : Math.sin(t * 14 + b) * 0.2);
            const r0 = stageScale * 0.35;
            const r1 = stageScale * 1.1;
            const mx = cx + Math.cos(ang + 0.14) * ((r0 + r1) * 0.5);
            const my = cy - minDim * 0.09 + Math.sin(ang + 0.14) * ((r0 + r1) * 0.5);
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * r0, cy - minDim * 0.09 + Math.sin(ang) * r0);
            ctx.lineTo(mx, my);
            ctx.lineTo(cx + Math.cos(ang) * r1, cy - minDim * 0.09 + Math.sin(ang) * r1);
            ctx.stroke();
        }
        ctx.restore();
    } else if (opts.charId === 'hero_strange' || opts.charId === 'hero_scarlet') {
        // Spinning Arcane / Starlight rings
        const ringCol = opts.charId === 'hero_strange' ? 0xfbbf24 : 0xf43f5e;
        ctx.save();
        ctx.translate(cx, cy - minDim * 0.09);
        if (!opts.reducedMotion) ctx.rotate(t * 1.4);
        ctx.strokeStyle = hexCss(ringCol, 0.8);
        ctx.lineWidth = Math.max(2, minDim * 0.0055);
        ctx.beginPath();
        ctx.arc(0, 0, stageScale * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeRect(-stageScale * 0.58, -stageScale * 0.58, stageScale * 1.16, stageScale * 1.16);
        ctx.restore();
    } else if (opts.charId === 'hero_hulk') {
        // Expanding green seismic shockwave ellipse
        const wave = opts.reducedMotion ? 0.5 : (t * 1.6) % 1;
        ctx.save();
        ctx.strokeStyle = hexCss(0x4ade80, (1 - wave) * 0.78);
        ctx.lineWidth = Math.max(2, minDim * 0.008);
        ctx.beginPath();
        ctx.ellipse(cx, cy + stageScale * 0.18, stageScale * (0.55 + wave * 0.8), stageScale * (0.22 + wave * 0.3), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    } else if (opts.charId === 'hero_spidey') {
        // Radial silk web lines
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = Math.max(1.5, minDim * 0.003);
        for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2 + 0.2;
            ctx.beginPath();
            ctx.moveTo(cx, cy - minDim * 0.1);
            ctx.lineTo(cx + Math.cos(ang) * stageScale * 1.15, cy - minDim * 0.1 + Math.sin(ang) * stageScale * 0.9);
            ctx.stroke();
        }
        ctx.restore();
    } else if (opts.charId === 'hero_wolverine' || opts.charId === 'hero_panther') {
        // Triple diagonal claw slash streaks
        const slashCol = opts.charId === 'hero_wolverine' ? 0xe2e8f0 : 0xc084fc;
        ctx.save();
        ctx.strokeStyle = hexCss(slashCol, 0.78);
        ctx.lineWidth = Math.max(2.5, minDim * 0.007);
        for (const off of [-24, 0, 24]) {
            ctx.beginPath();
            ctx.moveTo(cx - stageScale * 0.85, cy - minDim * 0.25 + off);
            ctx.lineTo(cx + stageScale * 0.85, cy + minDim * 0.04 + off);
            ctx.stroke();
        }
        ctx.restore();
    } else {
        // Sparkling star aura for Iron Man, Cap, Widow, Humans, Animals, Classic
        for (let s = 0; s < 6; s++) {
            const ang = (s / 6) * Math.PI * 2 + (opts.reducedMotion ? 0 : t * 1.1);
            const sx = cx + Math.cos(ang) * stageScale * 0.82;
            const sy = cy - minDim * 0.1 + Math.sin(ang) * stageScale * 0.52;
            ctx.fillStyle = hexCss(s % 2 === 0 ? 0xfacc15 : brightSeat, 0.85);
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(3, minDim * 0.008), 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // 4. Subtle dark ground shadow on stage (no colored pedestal glued under characters)
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + stageScale * 0.15, stageScale * 0.62, stageScale * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5. Large scaled animated character image at center stage!
    if (isMarvelHeroKind(opts.charId)) {
        const heroScale = Math.max(120, Math.min(265, minDim * (opts.kind === 'victory' ? 0.34 : 0.31))) * popScale;
        drawMarvelHeroPortrait(ctx, opts.charId, {
            cx,
            cy: cy - stageScale * 0.14,
            scale: heroScale,
            timeSec: t,
            seatColor: seatCol,
            reducedMotion: opts.reducedMotion,
        });
    } else if (opts.charId === 'default') {
        const unitScale = Math.max(85, Math.min(240, minDim * (opts.kind === 'victory' ? 0.30 : 0.27))) * popScale;
        ctx.save();
        ctx.translate(cx, cy + stageScale * 0.08);
        ctx.scale(unitScale, unitScale);
        const gfx = createCanvas2DGraphicsAdapter(ctx);
        drawPawn(gfx, seatCol);
        ctx.restore();
    } else {
        const portraitCanvas = getCharacterPortraitCanvas(opts.charId);
        if (portraitCanvas) {
            const targetH = Math.max(210, Math.min(460, minDim * (opts.kind === 'victory' ? 0.62 : 0.56))) * popScale;
            const aspect = portraitCanvas.width / Math.max(1, portraitCanvas.height);
            const drawH = targetH;
            const drawW = drawH * aspect;
            const breatheY = opts.reducedMotion ? 0 : Math.sin(t * 4.2) * (drawH * 0.025);
            const swayTilt = opts.reducedMotion ? 0 : Math.sin(t * 2.6) * 0.045;
            const squashX = opts.reducedMotion ? 1 : 1 + Math.sin(t * 4.2) * 0.022;
            const squashY = opts.reducedMotion ? 1 : 1 - Math.sin(t * 4.2) * 0.022;

            ctx.save();
            ctx.translate(cx, cy - drawH * 0.34 + breatheY);
            ctx.rotate(swayTilt);
            ctx.scale(squashX, squashY);
            ctx.shadowColor = hexCss(brightSeat, 0.55);
            ctx.shadowBlur = Math.max(12, minDim * 0.028);
            ctx.drawImage(portraitCanvas, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
            ctx.restore();
        } else {
            const unitScale = Math.max(85, Math.min(240, minDim * (opts.kind === 'victory' ? 0.30 : 0.27))) * popScale;
            const facing = opts.reducedMotion ? Math.PI * 0.5 : Math.PI * 0.5 + Math.sin(t * 2.1) * 0.42;
            ctx.save();
            ctx.translate(cx, cy + stageScale * 0.08);
            ctx.scale(unitScale, unitScale);
            const gfx = createCanvas2DGraphicsAdapter(ctx);
            drawToken3D(gfx, opts.charId, seatCol, {
                timeSec: t,
                travelPhase: t * 6.5,
                speedNorm: 0,
                hopZ: 0,
                facingRad: facing,
                gender: opts.gender,
                animState: 'celebrate',
                celebratePhase: (t * 0.9) % 1,
            });
            ctx.restore();
        }
    }
    ctx.restore();
}
