// Shared 3D projected vector rig and pedestal primitives for PixiJS Graphics & Canvas2D Adapter.
import { mix, shade } from './draw';

export interface GraphicsStrokeOpts {
    width?: number;
    color?: number;
    alpha?: number;
    cap?: 'butt' | 'round' | 'square';
}

export interface GraphicsFillOpts {
    color: number;
    alpha?: number;
}

export interface GraphicsLike {
    clear(): this;
    circle(x: number, y: number, r: number): this;
    ellipse(x: number, y: number, rx: number, ry: number): this;
    rect?(x: number, y: number, w: number, h: number): this;
    roundRect?(x: number, y: number, w: number, h: number, r: number): this;
    poly(pts: number[]): this;
    moveTo(x: number, y: number): this;
    lineTo(x: number, y: number): this;
    fill(style: number | GraphicsFillOpts): this;
    stroke(style: GraphicsStrokeOpts): this;
}

export interface TokenRenderOpts {
    timeSec: number;
    travelPhase: number;
    speedNorm: number; // 0 = stationary, 0..1 = moving / settling
    hopZ: number; // board jump height (>= 0)
    facingRad: number; // projected 2D facing angle on screen
    gender: 'girl' | 'boy';
    animState: 'idle' | 'move' | 'celebrate';
    celebratePhase: number; // 0..1
}

export function createRig3D(g: GraphicsLike, facingRad: number) {
    const ux = Math.cos(facingRad);
    const uy = Math.sin(facingRad);
    let seq = 0;
    const cmds: { depth: number; seq: number; draw: () => void }[] = [];

    const proj = (f: number, l: number, u: number) => {
        const sx = f * ux - l * uy;
        const gy = f * uy + l * ux;
        const sy = gy * 0.42 - u;
        return { x: sx, y: sy, d: gy };
    };

    const push = (depth: number, draw: () => void) => {
        cmds.push({ depth, seq: seq++, draw });
    };

    const sphere = (
        f: number,
        l: number,
        u: number,
        r: number,
        fill: number,
        stroke?: { width: number; color: number; alpha?: number },
        depthBias = 0,
        alpha = 1,
    ) => {
        const p = proj(f, l, u);
        push(p.d + depthBias, () => {
            g.circle(p.x, p.y, r).fill({ color: fill, alpha });
            if (stroke) g.stroke({ width: stroke.width, color: stroke.color, alpha: stroke.alpha ?? 1 });
        });
    };

    const oval = (
        f: number,
        l: number,
        u: number,
        rf: number,
        rl: number,
        ru: number,
        fill: number,
        stroke?: { width: number; color: number; alpha?: number },
        depthBias = 0,
        alpha = 1,
    ) => {
        const p = proj(f, l, u);
        const rx = Math.max(0.012, Math.hypot(rf * ux, rl * uy));
        const ry = Math.max(0.012, Math.hypot(ru, Math.hypot(rf * uy, rl * ux) * 0.42));
        push(p.d + depthBias, () => {
            g.ellipse(p.x, p.y, rx, ry).fill({ color: fill, alpha });
            if (stroke) g.stroke({ width: stroke.width, color: stroke.color, alpha: stroke.alpha ?? 1 });
        });
    };

    const capsule = (
        f1: number,
        l1: number,
        u1: number,
        f2: number,
        l2: number,
        u2: number,
        width: number,
        col: number,
        outlineCol?: number,
        outlineExtra = 0.024,
        depthBias = 0,
        alpha = 1,
    ) => {
        const p1 = proj(f1, l1, u1);
        const p2 = proj(f2, l2, u2);
        push((p1.d + p2.d) * 0.5 + depthBias, () => {
            if (outlineCol !== undefined) {
                g.moveTo(p1.x, p1.y).lineTo(p2.x, p2.y).stroke({ width: width + outlineExtra, color: outlineCol, cap: 'round', alpha });
            }
            g.moveTo(p1.x, p1.y).lineTo(p2.x, p2.y).stroke({ width, color: col, cap: 'round', alpha });
        });
    };

    const poly3 = (
        pts3: [number, number, number][],
        fill: number,
        stroke?: { width: number; color: number; alpha?: number },
        depthBias = 0,
        alpha = 1,
    ) => {
        let sumD = 0;
        const flat: number[] = [];
        for (const [f, l, u] of pts3) {
            const p = proj(f, l, u);
            sumD += p.d;
            flat.push(p.x, p.y);
        }
        push(sumD / Math.max(1, pts3.length) + depthBias, () => {
            g.poly(flat).fill({ color: fill, alpha });
            if (stroke) g.stroke({ width: stroke.width, color: stroke.color, alpha: stroke.alpha ?? 1 });
        });
    };

    const limb = (
        f0: number,
        l0: number,
        u0: number,
        a1: number,
        len1: number,
        a2: number,
        len2: number,
        w1: number,
        w2: number,
        colUpper: number,
        colLower: number,
        outline: number,
        footCol?: number,
        footRadius = 0.04,
        lat1 = 0,
        lat2 = 0,
    ) => {
        const f1 = f0 + Math.sin(a1) * len1;
        const l1 = l0 + lat1;
        const u1 = u0 - Math.cos(a1) * len1;
        const f2 = f1 + Math.sin(a1 + a2) * len2;
        const l2 = l1 + lat2;
        const u2 = u1 - Math.cos(a1 + a2) * len2;

        capsule(f0, l0, u0, f1, l1, u1, w1, colUpper, outline, 0.024);
        capsule(f1, l1, u1, f2, l2, u2, w2, colLower, outline, 0.024);
        sphere(f1, l1, u1, w1 * 0.45, colUpper);
        if (footCol !== undefined) {
            sphere(f2, l2, u2, footRadius, footCol, { width: 0.015, color: outline }, 0.005);
        }
        return { f: f2, l: l2, u: u2 };
    };

    const leg3 = (
        hipF: number,
        hipL: number,
        hipU: number,
        swing: number,
        isFront: boolean,
        isHorseOrKanga: boolean,
        len1: number,
        len2: number,
        len3: number,
        w1: number,
        w2: number,
        colMain: number,
        colLower: number,
        colHoof: number,
        outline: number,
    ) => {
        const lift = Math.max(0, Math.sin(swing * Math.PI * 0.5)) * 0.35;
        const shoulderAng = swing * 0.52 + (isFront ? 0.14 : -0.18);
        const kneeAng = isFront ? (-0.15 - lift * 0.9) : (0.28 + lift * 0.75);
        const fetlockAng = isHorseOrKanga ? (-kneeAng * 0.7 + swing * 0.18) : (-kneeAng * 0.5);

        const f1 = hipF + Math.sin(shoulderAng) * len1;
        const u1 = hipU - Math.cos(shoulderAng) * len1;
        const f2 = f1 + Math.sin(shoulderAng + kneeAng) * len2;
        const u2 = u1 - Math.cos(shoulderAng + kneeAng) * len2;
        const f3 = f2 + Math.sin(shoulderAng + kneeAng + fetlockAng) * len3;
        const u3 = u2 - Math.cos(shoulderAng + kneeAng + fetlockAng) * len3;

        capsule(hipF, hipL, hipU, f1, hipL, u1, w1, colMain, outline, 0.022);
        capsule(f1, hipL, u1, f2, hipL, u2, w2, colLower, outline, 0.02);
        capsule(f2, hipL, u2, f3, hipL, u3, w2 * 0.85, colLower, outline, 0.018);
        sphere(f1, hipL, u1, w1 * 0.42, colMain);
        sphere(f2, hipL, u2, w2 * 0.42, colLower);
        oval(f3, hipL, u3, w2 * 0.65, w2 * 0.52, w2 * 0.45, colHoof, { width: 0.014, color: outline }, 0.004);
    };

    const flush = () => {
        cmds.sort((a, b) => (a.depth - b.depth) || (a.seq - b.seq));
        for (let i = 0; i < cmds.length; i++) cmds[i].draw();
    };

    return { ux, uy, proj, sphere, oval, capsule, poly3, limb, leg3, flush };
}

export type Rig3D = ReturnType<typeof createRig3D>;

export function drawPedestal(g: GraphicsLike, seatColor: number, radius = 0.34) {
    const dark = shade(seatColor, 0.52);
    const light = mix(seatColor, 0xffffff, 0.32);
    g.ellipse(0, -0.02, radius, radius * 0.38).fill(dark).stroke({ width: 0.02, color: shade(seatColor, 0.32) });
    g.ellipse(0, -0.06, radius * 0.88, radius * 0.32).fill(seatColor);
    g.ellipse(-radius * 0.16, -0.07, radius * 0.46, radius * 0.14).fill({ color: light, alpha: 0.42 });
}
