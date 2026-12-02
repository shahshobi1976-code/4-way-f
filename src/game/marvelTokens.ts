// Articulated 360° 3D Marvel Heroes Token Roster (10 heroes + 4-seat pack + directional ground auras)
import { mix, shade } from './draw';
import { createRig3D, drawGroundChevron, type GraphicsLike, type TokenRenderOpts } from './rig3d';

export type MarvelHeroKind =
    | 'hero_iron'
    | 'hero_cap'
    | 'hero_thor'
    | 'hero_hulk'
    | 'hero_spidey'
    | 'hero_panther'
    | 'hero_widow'
    | 'hero_strange'
    | 'hero_scarlet'
    | 'hero_wolverine';

export const MARVEL_HERO_KINDS: MarvelHeroKind[] = [
    'hero_iron',
    'hero_cap',
    'hero_thor',
    'hero_hulk',
    'hero_spidey',
    'hero_panther',
    'hero_widow',
    'hero_strange',
    'hero_scarlet',
    'hero_wolverine',
];

export const MARVEL_MIX_BY_SEAT: [MarvelHeroKind, MarvelHeroKind, MarvelHeroKind, MarvelHeroKind] = [
    'hero_iron',
    'hero_spidey',
    'hero_cap',
    'hero_thor',
];

export function isMarvelHeroKind(kind: string): kind is MarvelHeroKind {
    return (MARVEL_HERO_KINDS as readonly string[]).includes(kind);
}

export const MARVEL_HERO_ACCENT: Record<MarvelHeroKind, number> = {
    hero_iron: 0x38bdf8,
    hero_cap: 0xef4444,
    hero_thor: 0x67e8f9,
    hero_hulk: 0x4ade80,
    hero_spidey: 0xef4444,
    hero_panther: 0xc084fc,
    hero_widow: 0x22d3ee,
    hero_strange: 0xfbbf24,
    hero_scarlet: 0xf43f5e,
    hero_wolverine: 0xfacc15,
};

export const MARVEL_HERO_TOKENS: Record<MarvelHeroKind, { accentHex: number }> = {
    hero_iron: { accentHex: MARVEL_HERO_ACCENT.hero_iron },
    hero_cap: { accentHex: MARVEL_HERO_ACCENT.hero_cap },
    hero_thor: { accentHex: MARVEL_HERO_ACCENT.hero_thor },
    hero_hulk: { accentHex: MARVEL_HERO_ACCENT.hero_hulk },
    hero_spidey: { accentHex: MARVEL_HERO_ACCENT.hero_spidey },
    hero_panther: { accentHex: MARVEL_HERO_ACCENT.hero_panther },
    hero_widow: { accentHex: MARVEL_HERO_ACCENT.hero_widow },
    hero_strange: { accentHex: MARVEL_HERO_ACCENT.hero_strange },
    hero_scarlet: { accentHex: MARVEL_HERO_ACCENT.hero_scarlet },
    hero_wolverine: { accentHex: MARVEL_HERO_ACCENT.hero_wolverine },
};

export function getMarvelHeroAccent(kind: string): number | undefined {
    return isMarvelHeroKind(kind) ? MARVEL_HERO_TOKENS[kind].accentHex : undefined;
}

export function buildHeroVictoryPalette(seatColor: number, heroAccent?: number): number[] {
    if (typeof heroAccent === 'number') {
        return [
            seatColor,
            heroAccent,
            mix(seatColor, heroAccent, 0.5),
            0xfacc15,
            0x22d3ee,
            0xffffff,
            mix(heroAccent, 0xffffff, 0.35),
        ];
    }
    return [seatColor, 0xfacc15, 0x22d3ee, 0xffffff, 0xf472b6, 0x34d399];
}

/**
 * Draws an articulated seat-colored superhero ground aura & directional chevron pointer
 * anchored on the board square (`facingRad` aligns chevron along `(ux, uy)`).
 */
export function drawMarvelHeroGroundAura(
    g: GraphicsLike,
    seatColor: number,
    timeSec: number,
    movable: boolean,
    isMoving: boolean,
    facingRad = 0,
): void {
    g.clear();
    const bright = mix(seatColor, 0xffffff, 0.45);
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 6.5);
    const rx = movable ? 0.68 + 0.05 * pulse : isMoving ? 0.62 : 0.60;
    const ry = rx * 0.44;
    const outerAlpha = movable ? 0.30 + 0.10 * pulse : 0.22;

    // Seat-colored square tile pad anchored onto the board square
    g.poly([-rx, 0, 0, -ry, rx, 0, 0, ry]).fill({ color: seatColor, alpha: outerAlpha });
    g.poly([-rx * 0.82, 0, 0, -ry * 0.82, rx * 0.82, 0, 0, ry * 0.82])
        .fill({ color: seatColor, alpha: movable ? 0.40 : 0.28 })
        .stroke({ width: movable ? 0.08 : 0.055, color: bright, alpha: movable ? 0.98 : 0.84 });

    // Orbiting highlight spark nodes
    for (let i = 0; i < 4; i++) {
        const ang = timeSec * (movable ? 3.2 : 1.4) + (i * Math.PI) / 2;
        const px = Math.cos(ang) * rx * 0.88;
        const py = Math.sin(ang) * ry * 0.88;
        g.circle(px, py, movable ? 0.048 : 0.035).fill({ color: bright, alpha: movable ? 0.94 : 0.72 });
    }

    // Crisp 360° directional path chevron pointer at +fwd edge
    drawGroundChevron(g, facingRad, seatColor, rx * 0.94, movable);
}

export function drawMarvelHeroToken(
    g: GraphicsLike,
    kind: MarvelHeroKind,
    seatColor: number,
    opts: TokenRenderOpts,
): void {
    // Color stays anchored on the board square — Marvel heroes stand/fly cleanly without carrying a pedestal
    const rig = createRig3D(g, opts.facingRad);
    const isMoving = opts.speedNorm > 0.05;
    const isCel = opts.animState === 'celebrate';
    const spd = Math.min(1, opts.speedNorm);
    const phase = opts.travelPhase;
    const t = opts.timeSec;
    const outline = 0x0f172a;
    const skin = 0xf1b78e;
    const seatTrim = mix(seatColor, 0xffffff, 0.25);

    const stride = isMoving ? Math.sin(phase * 1.45) * spd : 0;
    const flyHover = isMoving
        ? 0.22 + Math.sin(t * 5.2 + phase * 0.4) * 0.025
        : isCel
            ? 0.24 + Math.sin(t * 4.5) * 0.05
            : 0.08 + Math.sin(t * 2.4) * 0.022;
    const groundBreath = isMoving ? 0.012 * spd : isCel ? 0.03 : Math.sin(t * 2.1) * 0.01;

    // ------------------------------------------------------------ 1. IRON MAN (Supersonic Flight Lean + Rear Repulsor Jets)
    if (kind === 'hero_iron') {
        const red = 0xb91c1c;
        const gold = 0xfacc15;
        const reactor = 0x67e8f9;
        const isSupersonic = isMoving && spd > 0.14;
        const hoverU = flyHover;
        const hipU = isSupersonic ? 0.46 + hoverU * 0.5 : 0.38 + hoverU;
        const torsoF = isSupersonic ? 0.20 : 0.01;
        const torsoU = isSupersonic ? hipU + 0.12 : 0.60 + hoverU;

        // Boot thruster flames pointing strictly behind (-fwd)
        const jetLen = isSupersonic ? 0.42 + Math.abs(Math.sin(t * 28)) * 0.16 : isCel ? 0.28 : 0.12;
        for (const sl of [-0.09, 0.09] as const) {
            const jx = isSupersonic ? -0.30 : -0.06;
            const ju = isSupersonic ? hipU - 0.10 : hipU - 0.32;
            rig.capsule(jx, sl, ju, jx - jetLen * (isSupersonic ? 1.05 : 0.4), sl, ju - jetLen * (isSupersonic ? 0.32 : 0.9), 0.074, 0x38bdf8, undefined, 0, -0.008, 0.88);
            rig.sphere(jx - jetLen * 0.22, sl, ju - jetLen * 0.18, 0.048, 0xfef08a, undefined, -0.004, 0.94);
        }

        const legAng = isSupersonic ? -1.16 : isMoving ? -0.55 : 0.04;
        rig.limb(0, -0.095, hipU, legAng, 0.19, 0.08, 0.18, 0.085, 0.078, red, gold, outline, red, 0.05);
        rig.limb(0, 0.095, hipU, legAng * 0.92, 0.19, 0.08, 0.18, 0.085, 0.078, red, gold, outline, red, 0.05);

        // Oriented torso & spine thrusters
        rig.capsule(-0.04, 0, hipU + 0.04, torsoF + 0.04, 0, torsoU + 0.10, isSupersonic ? 0.28 : 0.25, red, outline, 0.022);
        // Back gold thruster pack & spine vents visible when walking North (-fwd)
        rig.capsule(torsoF - 0.08, -0.06, torsoU + 0.04, torsoF - 0.12, -0.06, torsoU - 0.06, 0.046, gold, outline, 0.012);
        rig.capsule(torsoF - 0.08, 0.06, torsoU + 0.04, torsoF - 0.12, 0.06, torsoU - 0.06, 0.046, gold, outline, 0.012);
        rig.sphere(torsoF - 0.10, 0, torsoU + 0.02, 0.036, reactor, undefined, 0.004, 0.85);

        // Front chest Arc Reactor & Gold plate (cleanly culled when walking away North)
        rig.frontOval(torsoF + 0.08, 0, torsoU + 0.03, 0.045, 0.10, 0.07, gold, undefined, 0.004);
        rig.frontSphere(torsoF + 0.125, 0, torsoU + 0.03, 0.05, reactor, { width: 0.014, color: 0x0284c7 }, 0.008);
        rig.frontSphere(torsoF + 0.13, 0, torsoU + 0.03, 0.026, 0xffffff, undefined, 0.01);

        rig.sphere(torsoF, -0.17, torsoU + 0.10, 0.072, mix(red, seatColor, 0.35), { width: 0.018, color: outline }, 0.003);
        rig.sphere(torsoF, 0.17, torsoU + 0.10, 0.072, mix(red, seatColor, 0.35), { width: 0.018, color: outline }, 0.003);

        // Helmet (pitched ahead along +fwd)
        const hu = isSupersonic ? torsoU + 0.20 : torsoU + 0.29;
        const hf = isSupersonic ? torsoF + 0.15 : 0.02;
        rig.sphere(hf, 0, hu, 0.125, red, { width: 0.022, color: outline });
        // Back helmet seam when facing North
        if (rig.isBackFacing) {
            rig.capsule(hf - 0.09, -0.05, hu, hf - 0.09, 0.05, hu, 0.032, gold, outline, 0.01, 0.004);
        }
        rig.frontOval(hf + 0.075, 0, hu - 0.01, 0.055, 0.086, 0.095, gold, { width: 0.014, color: outline }, 0.005);
        rig.frontCapsule(hf + 0.11, -0.055, hu + 0.015, hf + 0.11, -0.02, hu + 0.015, 0.024, reactor, undefined, 0, 0.01);
        rig.frontCapsule(hf + 0.11, 0.02, hu + 0.015, hf + 0.11, 0.055, hu + 0.015, 0.024, reactor, undefined, 0, 0.01);

        const armAngL = isCel ? 1.55 + Math.sin(t * 10) * 0.18 : isSupersonic ? -0.98 : 0.28;
        const armAngR = isCel ? 1.55 + Math.sin(t * 10) * 0.18 : isSupersonic ? -0.98 : 0.24;
        const hL = rig.limb(torsoF, -0.17, torsoU + 0.09, armAngL, 0.16, isSupersonic ? 0.05 : 0.22, 0.15, 0.068, 0.06, gold, red, outline, gold, 0.042, -0.04, -0.02);
        const hR = rig.limb(torsoF, 0.17, torsoU + 0.09, armAngR, 0.16, isSupersonic ? 0.05 : 0.22, 0.15, 0.068, 0.06, gold, red, outline, gold, 0.042, 0.04, 0.02);
        rig.sphere(hL.f + 0.02, hL.l, hL.u, 0.04, reactor, undefined, 0.008);
        rig.sphere(hR.f + 0.02, hR.l, hR.u, 0.04, reactor, undefined, 0.008);
        if (isCel) {
            rig.capsule(hL.f + 0.03, hL.l, hL.u, hL.f + 0.24, hL.l, hL.u + 0.08, 0.036, reactor, undefined, 0, 0.01, 0.85);
            rig.capsule(hR.f + 0.03, hR.l, hR.u, hR.f + 0.24, hR.l, hR.u + 0.08, 0.036, reactor, undefined, 0, 0.01, 0.85);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 2. CAPTAIN AMERICA (Shield Throw & Forward Sprint)
    if (kind === 'hero_cap') {
        const navy = 0x1d4ed8;
        const red = 0xdc2626;
        const silver = 0xe2e8f0;
        const lean = isMoving ? 0.12 : 0.02;
        const hipU = 0.36 + groundBreath;
        const torsoU = 0.58 + groundBreath;

        rig.limb(0, -0.095, hipU, stride * 0.54, 0.19, -0.14, 0.18, 0.08, 0.072, navy, red, outline, red, 0.048);
        rig.limb(0, 0.095, hipU, -stride * 0.54, 0.19, -0.14, 0.18, 0.08, 0.072, navy, red, outline, red, 0.048);

        // Tactical suit
        rig.capsule(0, 0, hipU + 0.04, lean + 0.02, 0, torsoU + 0.12, 0.25, navy, outline, 0.022);
        // Back harness straps visible when walking North (-fwd)
        if (rig.isBackFacing) {
            rig.capsule(lean - 0.09, -0.08, torsoU + 0.10, lean - 0.09, 0.08, hipU + 0.05, 0.032, 0x78350f, outline, 0.01);
            rig.capsule(lean - 0.09, 0.08, torsoU + 0.10, lean - 0.09, -0.08, hipU + 0.05, 0.032, 0x78350f, outline, 0.01);
        }
        rig.frontOval(lean + 0.085, 0, torsoU - 0.08, 0.045, 0.115, 0.055, silver, undefined, 0.004);
        rig.frontSphere(lean + 0.11, 0, torsoU + 0.05, 0.042, silver, { width: 0.012, color: outline }, 0.006);
        rig.oval(lean * 0.5, 0, hipU + 0.03, 0.11, 0.14, 0.045, mix(0x78350f, seatColor, 0.3), { width: 0.014, color: outline }, 0.004);

        const hu = torsoU + 0.27;
        rig.sphere(lean + 0.03, 0, hu, 0.12, navy, { width: 0.022, color: outline });
        rig.frontOval(lean + 0.095, 0, hu - 0.05, 0.06, 0.07, 0.048, skin, undefined, 0.005);
        rig.frontSphere(lean + 0.13, -0.04, hu + 0.01, 0.018, 0x0f172a, undefined, 0.008);
        rig.frontSphere(lean + 0.13, 0.04, hu + 0.01, 0.018, 0x0f172a, undefined, 0.008);
        rig.capsule(lean + 0.02, -0.11, hu + 0.03, lean - 0.04, -0.16, hu + 0.10, 0.028, silver, outline, 0.01);
        rig.capsule(lean + 0.02, 0.11, hu + 0.03, lean - 0.04, 0.16, hu + 0.10, 0.028, silver, outline, 0.01);

        rig.limb(lean, -0.165, torsoU + 0.11, isCel ? 2.4 : -stride * 0.5 + 0.15, 0.16, 0.45, 0.15, 0.065, 0.056, navy, red, outline, red, 0.038);
        const shieldArm = rig.limb(lean, 0.165, torsoU + 0.11, isCel ? 1.7 + Math.sin(t * 8) * 0.18 : isMoving ? 1.25 : 0.72, 0.16, 0.55, 0.14, 0.065, 0.058, navy, red, outline, red, 0.036, 0.04, 0.03);

        // Vibranium shield: shoots forward ahead along +fwd and rebounds smoothly when moving or celebrating!
        const throwSurge = isMoving ? Math.max(0, Math.sin(phase * 1.1)) * 0.34 : isCel ? Math.abs(Math.sin(t * 6)) * 0.25 : 0;
        const sf = shieldArm.f + 0.09 + throwSurge;
        const sl = shieldArm.l + 0.04;
        const su = shieldArm.u + 0.02 + throwSurge * 0.14;
        if (throwSurge > 0.08) {
            rig.capsule(shieldArm.f, shieldArm.l, shieldArm.u, sf, sl, su, 0.03, 0x38bdf8, undefined, 0, 0.004, 0.42);
        }
        rig.sphere(sf, sl, su, 0.175, red, { width: 0.02, color: outline }, 0.012);
        rig.sphere(sf + 0.01, sl, su, 0.13, silver, undefined, 0.014);
        rig.sphere(sf + 0.02, sl, su, 0.085, red, undefined, 0.016);
        rig.sphere(sf + 0.03, sl, su, 0.05, navy, undefined, 0.018);
        rig.sphere(sf + 0.04, sl, su, 0.024, 0xffffff, undefined, 0.02);
        if (isCel) {
            rig.disc3(sf + 0.05, sl, su, 0.24, 0.24, seatTrim, { width: 0.025, color: 0xffffff }, 0.022, 0.25);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 3. THOR (Mjolnir Spin & Lightning Flight + Billowing Cape)
    if (kind === 'hero_thor') {
        const armor = 0x334155;
        const silver = 0xe2e8f0;
        const cape = 0xdc2626;
        const lightning = 0x67e8f9;
        const isHammerFly = isMoving && spd > 0.14;
        const hoverU = flyHover * 0.9;
        const hipU = isHammerFly ? 0.44 + hoverU * 0.5 : 0.38 + hoverU;
        const torsoF = isHammerFly ? 0.18 : 0.01;
        const torsoU = isHammerFly ? hipU + 0.15 : 0.60 + hoverU;

        // Crimson Cape extends backward (-fwd) & overlaps front when walking North (higher depthBias on cape when back-facing)
        const capeSway = Math.sin(t * 7 + phase) * 0.07;
        rig.poly3([
            [torsoF - 0.08, -0.15, torsoU + 0.13],
            [torsoF - 0.08, 0.15, torsoU + 0.13],
            [torsoF - 0.38, 0.21 + capeSway, hipU - 0.14],
            [torsoF - 0.38, -0.21 + capeSway, hipU - 0.14],
        ], cape, { width: 0.02, color: outline }, rig.isBackFacing ? 0.015 : -0.02);

        const legAng = isHammerFly ? -0.95 : 0.04;
        rig.limb(0, -0.095, hipU, legAng, 0.19, 0.08, 0.18, 0.082, 0.074, armor, 0x1e293b, outline, 0x475569, 0.05);
        rig.limb(0, 0.095, hipU, legAng * 0.9, 0.19, 0.08, 0.18, 0.082, 0.074, armor, 0x1e293b, outline, 0x475569, 0.05);

        rig.capsule(0, 0, hipU + 0.04, torsoF + 0.03, 0, torsoU + 0.12, 0.25, armor, outline, 0.022);
        for (const dl of [-0.075, 0.075] as const) {
            rig.frontSphere(torsoF + 0.11, dl, torsoU + 0.06, 0.038, silver, { width: 0.012, color: outline }, 0.006);
            rig.frontSphere(torsoF + 0.11, dl, torsoU - 0.05, 0.034, mix(silver, seatColor, 0.4), { width: 0.012, color: outline }, 0.006);
        }

        const hu = isHammerFly ? torsoU + 0.22 : torsoU + 0.29;
        const hf = isHammerFly ? torsoF + 0.12 : 0.02;
        rig.capsule(hf - 0.04, 0, hu, hf - 0.14, 0, hu - 0.13, 0.14, 0xfacc15, outline, 0.016, rig.isBackFacing ? 0.012 : 0);
        rig.sphere(hf, 0, hu, 0.118, skin, { width: 0.02, color: outline });
        rig.oval(hf - 0.02, 0, hu + 0.05, 0.122, 0.122, 0.072, silver, { width: 0.018, color: outline }, 0.004);
        rig.capsule(hf, -0.11, hu + 0.05, hf - 0.06, -0.21, hu + 0.16, 0.036, silver, outline, 0.012);
        rig.capsule(hf, 0.11, hu + 0.05, hf - 0.06, 0.21, hu + 0.16, 0.036, silver, outline, 0.012);
        rig.frontSphere(hf + 0.105, -0.038, hu + 0.01, 0.018, lightning, undefined, 0.008);
        rig.frontSphere(hf + 0.105, 0.038, hu + 0.01, 0.018, lightning, undefined, 0.008);

        rig.limb(torsoF, -0.17, torsoU + 0.10, isHammerFly ? -0.6 : -0.15, 0.16, 0.25, 0.15, 0.066, 0.058, skin, armor, outline, skin, 0.038);
        const hR = rig.limb(torsoF, 0.17, torsoU + 0.10, isCel ? 2.75 + Math.sin(t * 10) * 0.15 : isHammerFly ? 1.68 : 1.35, 0.16, 0.16, 0.15, 0.068, 0.06, skin, armor, outline, skin, 0.04, 0.03, 0.01);

        // Spinning Mjolnir when flying/celebrating!
        const spinA = isHammerFly || isCel ? t * 18 : 0;
        const mhF = hR.f + (isHammerFly ? 0.14 : 0.07) + Math.cos(spinA) * (isHammerFly || isCel ? 0.04 : 0);
        const mhL = hR.l + Math.sin(spinA) * (isHammerFly || isCel ? 0.04 : 0);
        const mhU = hR.u + (isHammerFly ? 0.04 : 0.12);
        rig.capsule(hR.f, hR.l, hR.u, mhF, mhL, mhU, 0.028, 0x92400e, outline, 0.01);
        rig.oval(mhF + 0.04, mhL, mhU + 0.04, 0.105, 0.068, 0.07, 0x94a3b8, { width: 0.02, color: outline }, 0.008);
        const zOff = Math.sin(t * 28) * 0.07;
        rig.capsule(mhF, mhL, mhU + 0.06, mhF + 0.14, mhL + zOff, mhU + 0.24, 0.025, lightning, undefined, 0, 0.014, 0.92);
        rig.capsule(mhF, mhL, mhU + 0.04, mhF - 0.12, mhL - zOff, mhU + 0.18, 0.022, 0xffffff, undefined, 0, 0.016, 0.9);

        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 4. HULK (Towering Gamma Smash Leap & Ground Crater Wave)
    if (kind === 'hero_hulk') {
        const green = 0x16a34a;
        const darkGreen = 0x15803d;
        const shorts = 0x7e22ce;
        const isMidLeap = isMoving && opts.hopZ > 0.12;
        const breath = Math.sin(t * 2.0) * 0.012;
        const crouch = isMidLeap ? -0.05 : isMoving ? 0.04 : 0;
        const hipU = 0.39 - crouch + breath;
        const torsoU = 0.65 - crouch + breath;

        if (isCel || (isMoving && opts.hopZ < 0.09)) {
            const shock = 0.62 + (Math.sin(t * 10) * 0.5 + 0.5) * 0.28;
            rig.disc3(0, 0, 0.03, shock, shock, 0x4ade80, { width: 0.028, color: seatColor }, -0.05, 0.42);
        }

        const legAng = isMidLeap ? -0.45 : stride * 0.36;
        rig.limb(0, -0.125, hipU, legAng, 0.20, isMidLeap ? 0.7 : -0.15, 0.19, 0.118, 0.108, shorts, green, outline, darkGreen, 0.068);
        rig.limb(0, 0.125, hipU, isMidLeap ? -0.35 : -stride * 0.36, 0.20, isMidLeap ? 0.6 : -0.15, 0.19, 0.118, 0.108, shorts, green, outline, darkGreen, 0.068);

        rig.capsule(0, 0, hipU + 0.02, 0.04, 0, torsoU + 0.10, 0.34, green, outline, 0.026);
        rig.oval(0, 0, hipU + 0.02, 0.15, 0.195, 0.105, shorts, { width: 0.022, color: outline });
        rig.frontOval(0.115, -0.065, torsoU + 0.05, 0.05, 0.078, 0.06, mix(green, 0x86efac, 0.28), undefined, 0.004);
        rig.frontOval(0.115, 0.065, torsoU + 0.05, 0.05, 0.078, 0.06, mix(green, 0x86efac, 0.28), undefined, 0.004);
        // Back trap muscle ridges when facing away North
        if (rig.isBackFacing) {
            rig.capsule(-0.08, -0.08, torsoU + 0.12, -0.08, 0.08, torsoU + 0.02, 0.065, darkGreen, undefined, 0, 0.006);
        }

        const hu = torsoU + 0.30;
        rig.sphere(0.05, 0, hu, 0.135, green, { width: 0.024, color: outline });
        rig.oval(0.03, 0, hu + 0.09, 0.13, 0.125, 0.065, 0x0f172a, undefined, rig.isBackFacing ? 0.01 : 0.004);
        rig.frontCapsule(0.145, -0.06, hu + 0.035, 0.145, 0.06, hu + 0.035, 0.026, darkGreen, undefined, 0, 0.008);
        rig.frontSphere(0.155, -0.04, hu + 0.01, 0.02, 0xffffff, undefined, 0.01);
        rig.frontSphere(0.155, 0.04, hu + 0.01, 0.02, 0xffffff, undefined, 0.01);

        const slam = isCel ? 2.65 + Math.sin(t * 10) * 0.25 : isMidLeap ? 2.45 : isMoving ? 1.15 : 0.32;
        rig.limb(0.03, -0.23, torsoU + 0.12, slam, 0.18, 0.38, 0.17, 0.105, 0.098, green, darkGreen, outline, green, 0.078, -0.05, -0.02);
        rig.limb(0.03, 0.23, torsoU + 0.12, slam, 0.18, 0.38, 0.17, 0.105, 0.098, green, darkGreen, outline, green, 0.078, 0.05, 0.02);

        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 5. SPIDER-MAN (Spider Crouch + Taut Web-Swing Forward)
    if (kind === 'hero_spidey') {
        const spideyRed = 0xdc2626;
        const spideyBlue = 0x1d4ed8;
        const isSwinging = isMoving && opts.hopZ > 0.08;
        const hipU = isSwinging ? 0.42 : 0.29 + Math.sin(t * 2.4) * 0.008;
        const torsoU = hipU + 0.20;

        rig.limb(-0.04, -0.10, hipU, isSwinging ? -0.5 : -0.35, 0.18, isSwinging ? 1.35 : 1.05, 0.17, 0.068, 0.058, spideyBlue, spideyRed, outline, spideyRed, 0.044);
        rig.limb(0.02, 0.10, hipU, isSwinging ? 0.45 : -0.15, 0.18, isSwinging ? 0.95 : 0.85, 0.17, 0.068, 0.058, spideyBlue, spideyRed, outline, spideyRed, 0.044);

        rig.capsule(0, 0, hipU + 0.02, 0.08, 0, torsoU + 0.12, 0.22, spideyRed, outline, 0.022);
        rig.oval(-0.03, 0, torsoU - 0.02, 0.06, 0.11, 0.125, spideyBlue, undefined, -0.002);
        // Front chest black spider emblem vs Back red spider emblem!
        rig.frontSphere(0.125, 0, torsoU + 0.02, 0.034, 0x0f172a, undefined, 0.008);
        if (rig.isBackFacing) {
            rig.sphere(-0.075, 0, torsoU + 0.04, 0.042, 0xef4444, { width: 0.012, color: 0x0f172a }, 0.008);
        }

        const hu = torsoU + 0.23;
        rig.sphere(0.08, 0, hu, 0.118, spideyRed, { width: 0.022, color: outline });
        rig.frontOval(0.16, -0.046, hu + 0.015, 0.025, 0.036, 0.032, 0xffffff, { width: 0.014, color: outline }, 0.008);
        rig.frontOval(0.16, 0.046, hu + 0.015, 0.025, 0.036, 0.032, 0xffffff, { width: 0.014, color: outline }, 0.008);

        const webArm = rig.limb(0.05, 0.145, torsoU + 0.09, isCel ? 2.1 + Math.sin(t * 8) * 0.2 : isSwinging ? 2.45 : 0.78, 0.15, 0.22, 0.14, 0.058, 0.05, spideyBlue, spideyRed, outline, spideyRed, 0.036, 0.03, 0.01);
        rig.limb(0.04, -0.145, torsoU + 0.09, isSwinging ? -0.45 : 0.55, 0.15, 0.55, 0.14, 0.058, 0.05, spideyBlue, spideyRed, outline, spideyRed, 0.036);
        if (isSwinging || isCel) {
            // Silk web shoots forward & skyward along +fwd
            rig.capsule(webArm.f, webArm.l, webArm.u, webArm.f + 0.55, webArm.l, webArm.u + 0.85, 0.018, 0xffffff, 0xcbd5e1, 0.008, 0.012, 0.96);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 6. BLACK PANTHER (Low Predator Prowl & Vibranium Kinetic Claws)
    if (kind === 'hero_panther') {
        const pantherBlk = 0x1e293b;
        const vibranium = 0xa855f7;
        const brightVio = 0xe9d5ff;
        const prowl = isMoving ? 0.06 : 0.02;
        const hipU = 0.34 - prowl + groundBreath;
        const torsoU = 0.56 - prowl + groundBreath;
        const lean = isMoving ? 0.14 : 0.03;

        rig.limb(0, -0.09, hipU, stride * 0.65, 0.19, -0.18, 0.18, 0.074, 0.064, pantherBlk, 0x0f172a, outline, vibranium, 0.045);
        rig.limb(0, 0.09, hipU, -stride * 0.65, 0.19, -0.18, 0.18, 0.074, 0.064, pantherBlk, 0x0f172a, outline, vibranium, 0.045);

        rig.capsule(0, 0, hipU + 0.03, lean + 0.04, 0, torsoU + 0.10, 0.23, pantherBlk, 0x020617, 0.022);
        rig.frontCapsule(lean + 0.09, -0.08, torsoU + 0.10, lean + 0.10, 0.08, torsoU + 0.10, 0.028, 0xe2e8f0, outline, 0.008, 0.006);
        rig.frontOval(lean + 0.09, 0, torsoU + 0.01, 0.035, 0.10, 0.08, vibranium, undefined, 0.005, 0.72);
        if (rig.isBackFacing) {
            rig.capsule(lean - 0.06, 0, torsoU + 0.10, lean - 0.09, 0, hipU + 0.06, 0.026, vibranium, undefined, 0, 0.008, 0.75);
        }

        const hu = torsoU + 0.26;
        rig.capsule(lean - 0.01, -0.08, hu + 0.07, lean - 0.03, -0.105, hu + 0.20, 0.042, pantherBlk, 0x020617, 0.01);
        rig.capsule(lean - 0.01, 0.08, hu + 0.07, lean - 0.03, 0.105, hu + 0.20, 0.042, pantherBlk, 0x020617, 0.01);
        rig.sphere(lean + 0.02, 0, hu, 0.118, pantherBlk, { width: 0.02, color: 0x020617 });
        rig.frontCapsule(lean + 0.118, -0.05, hu + 0.01, lean + 0.118, -0.02, hu + 0.02, 0.02, brightVio, undefined, 0, 0.008);
        rig.frontCapsule(lean + 0.118, 0.02, hu + 0.02, lean + 0.118, 0.05, hu + 0.01, 0.02, brightVio, undefined, 0, 0.008);

        const clawAng = isCel ? 2.0 + Math.sin(t * 10) * 0.3 : isMoving ? 1.18 - stride * 0.35 : 0.72;
        const hL = rig.limb(lean, -0.16, torsoU + 0.11, clawAng, 0.16, 0.35, 0.14, 0.06, 0.052, pantherBlk, pantherBlk, outline, vibranium, 0.038);
        const hR = rig.limb(lean, 0.16, torsoU + 0.11, isCel ? clawAng : isMoving ? 1.18 + stride * 0.35 : 0.72, 0.16, 0.35, 0.14, 0.06, 0.052, pantherBlk, pantherBlk, outline, vibranium, 0.038);
        for (const h of [hL, hR]) {
            for (const cOff of [-0.025, 0, 0.025] as const) {
                rig.capsule(h.f, h.l + cOff, h.u, h.f + 0.14, h.l + cOff, h.u + 0.02, 0.015, brightVio, undefined, 0, 0.012);
            }
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 7. BLACK WIDOW (Acrobatic Aerial Flip + Widow's Bite Electro Batons)
    if (kind === 'hero_widow') {
        const suit = 0x1e293b;
        const auburn = 0xb91c1c;
        const stingCyan = 0x22d3ee;
        const flipAngle = isCel
            ? opts.celebratePhase * Math.PI * 2
            : opts.hopZ > 0.10
                ? Math.min(1, opts.hopZ / 0.45) * Math.PI * 2
                : 0;
        const lean = isMoving ? 0.09 : 0.01;
        const hipU = 0.36 + groundBreath;
        const torsoU = 0.57 + groundBreath;
        const pivotU = 0.56;
        const rotFU = (f: number, u: number): [number, number] => {
            if (flipAngle === 0) return [f, u];
            const du = u - pivotU;
            const c = Math.cos(flipAngle), s = Math.sin(flipAngle);
            return [f * c - du * s, pivotU + f * s + du * c];
        };

        const [lf0, lu0] = rotFU(0, hipU);
        rig.limb(lf0, -0.085, lu0, flipAngle + stride * 0.58, 0.19, -0.12, 0.18, 0.066, 0.058, suit, 0x0f172a, outline, 0x0f172a, 0.042);
        rig.limb(lf0, 0.085, lu0, flipAngle - stride * 0.58, 0.19, -0.12, 0.18, 0.066, 0.058, suit, 0x0f172a, outline, 0x0f172a, 0.042);

        const [tf0, tu0] = rotFU(0, hipU + 0.03);
        const [tf1, tu1] = rotFU(lean, torsoU + 0.12);
        rig.capsule(tf0, 0, tu0, tf1, 0, tu1, 0.20, suit, 0x020617, 0.02);
        const [bf, bu] = rotFU(lean + 0.09, hipU + 0.04);
        rig.frontSphere(bf, 0, bu, 0.036, 0xef4444, { width: 0.012, color: outline }, 0.006);
        // Back baton quiver visible when facing North
        if (rig.isBackFacing) {
            const [qf, qu] = rotFU(lean - 0.08, torsoU + 0.06);
            rig.capsule(qf, -0.06, qu + 0.08, qf, 0.06, qu - 0.08, 0.03, 0x475569, outline, 0.01, 0.008);
        }

        const [hf, hu] = rotFU(lean + 0.02, torsoU + 0.27);
        rig.capsule(hf - 0.04, 0, hu, hf - 0.15, 0, hu - 0.15, 0.13, auburn, outline, 0.016, rig.isBackFacing ? 0.012 : 0);
        rig.sphere(hf, 0, hu, 0.112, skin, { width: 0.02, color: outline });
        rig.oval(hf - 0.02, 0, hu + 0.065, 0.115, 0.115, 0.055, auburn, undefined, rig.isBackFacing ? 0.008 : 0.004);
        rig.frontSphere(hf + 0.10, -0.035, hu + 0.01, 0.017, 0x0f172a, undefined, 0.008);
        rig.frontSphere(hf + 0.10, 0.035, hu + 0.01, 0.017, 0x0f172a, undefined, 0.008);

        const strike = isCel ? 1.95 + Math.sin(t * 10) * 0.2 : isMoving ? 0.9 - stride * 0.4 : 0.65;
        const [sf, su] = rotFU(lean, torsoU + 0.10);
        const hL = rig.limb(sf, -0.145, su, flipAngle + strike, 0.15, 0.3, 0.14, 0.055, 0.048, suit, suit, outline, stingCyan, 0.04);
        const hR = rig.limb(sf, 0.145, su, flipAngle + (isCel ? strike : isMoving ? 0.9 + stride * 0.4 : 0.65), 0.15, 0.3, 0.14, 0.055, 0.048, suit, suit, outline, stingCyan, 0.04);
        if (isMoving || isCel) {
            rig.sphere(hL.f, hL.l, hL.u, 0.065, stingCyan, undefined, 0.01, 0.6);
            rig.sphere(hR.f, hR.l, hR.u, 0.065, stingCyan, undefined, 0.01, 0.6);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 8. DOCTOR STRANGE (Cloak of Levitation + Spinning Eldritch Portals)
    if (kind === 'hero_strange') {
        const tunic = 0x1e40af;
        const cloak = 0xb91c1c;
        const gold = 0xfbbf24;
        const hoverU = flyHover;
        const hipU = 0.39 + hoverU;
        const torsoU = 0.60 + hoverU;

        const cloakWave = Math.sin(t * 5.5 + phase) * 0.07;
        rig.poly3([
            [-0.08, -0.17, torsoU + 0.19],
            [-0.08, 0.17, torsoU + 0.19],
            [-0.34, 0.22 + cloakWave, hipU - 0.18],
            [-0.34, -0.22 + cloakWave, hipU - 0.18],
        ], cloak, { width: 0.022, color: outline }, rig.isBackFacing ? 0.015 : -0.02);

        // Glowing portal underfoot during moves
        if (isMoving || isCel) {
            rig.disc3(0.08, 0, 0.03, 0.34, 0.34, gold, { width: 0.024, color: 0xfef08a }, -0.05, 0.36);
        }

        rig.limb(0, -0.085, hipU, -0.12, 0.19, 0.1, 0.17, 0.072, 0.064, 0x0f172a, 0x1e293b, outline, 0x020617, 0.044);
        rig.limb(0, 0.085, hipU, 0.08, 0.19, 0.1, 0.17, 0.072, 0.064, 0x0f172a, 0x1e293b, outline, 0x020617, 0.044);

        rig.capsule(0, 0, hipU + 0.02, 0.02, 0, torsoU + 0.12, 0.23, tunic, outline, 0.022);
        rig.frontSphere(0.115, 0, torsoU + 0.06, 0.042, gold, { width: 0.012, color: outline }, 0.006);
        rig.frontSphere(0.12, 0, torsoU + 0.06, 0.02, 0x4ade80, undefined, 0.008);

        const hu = torsoU + 0.28;
        rig.sphere(0.02, 0, hu, 0.115, skin, { width: 0.02, color: outline });
        rig.oval(-0.02, 0, hu + 0.065, 0.115, 0.115, 0.055, 0x1e293b, undefined, rig.isBackFacing ? 0.008 : 0.004);
        rig.sphere(-0.01, -0.10, hu + 0.03, 0.036, 0xcbd5e1, undefined, 0.005);
        rig.sphere(-0.01, 0.10, hu + 0.03, 0.036, 0xcbd5e1, undefined, 0.005);
        rig.frontSphere(0.115, -0.035, hu + 0.01, 0.017, 0x0f172a, undefined, 0.008);
        rig.frontSphere(0.115, 0.035, hu + 0.01, 0.017, 0x0f172a, undefined, 0.008);

        const castPose = isCel ? 1.85 + Math.sin(t * 8) * 0.2 : 1.15;
        const hL = rig.limb(0, -0.155, torsoU + 0.11, castPose, 0.15, 0.35, 0.14, 0.058, 0.05, tunic, skin, outline, skin, 0.036);
        const hR = rig.limb(0, 0.155, torsoU + 0.11, castPose, 0.15, 0.35, 0.14, 0.058, 0.05, tunic, skin, outline, skin, 0.036);
        for (const h of [hL, hR]) {
            rig.disc3(h.f + 0.08, h.l, h.u, 0.13, 0.13, gold, { width: 0.022, color: 0xfef08a }, 0.012, 0.36);
            const sp = t * 5;
            rig.sphere(h.f + 0.09, h.l + Math.cos(sp) * 0.10, h.u + Math.sin(sp) * 0.10, 0.022, 0xffffff, undefined, 0.014);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 9. SCARLET WITCH (Chaos Magic Levitation + Flowing Coat)
    if (kind === 'hero_scarlet') {
        const scarlet = 0xe11d48;
        const crimsonDark = 0x881337;
        const chaosPink = 0xfb7185;
        const hoverU = flyHover;
        const hipU = 0.39 + hoverU;
        const torsoU = 0.59 + hoverU;

        const coatWave = Math.sin(t * 5.8 + phase) * 0.07;
        rig.poly3([
            [-0.08, -0.15, torsoU + 0.12],
            [-0.08, 0.15, torsoU + 0.12],
            [-0.31, 0.22 + coatWave, hipU - 0.18],
            [-0.31, -0.22 + coatWave, hipU - 0.18],
        ], crimsonDark, { width: 0.02, color: outline }, rig.isBackFacing ? 0.015 : -0.02);

        rig.limb(0, -0.08, hipU, -0.1, 0.19, 0.08, 0.17, 0.064, 0.056, 0x0f172a, crimsonDark, outline, 0x0f172a, 0.04);
        rig.limb(0, 0.08, hipU, 0.1, 0.19, 0.08, 0.17, 0.064, 0.056, 0x0f172a, crimsonDark, outline, 0x0f172a, 0.04);

        rig.capsule(0, 0, hipU + 0.02, 0.02, 0, torsoU + 0.12, 0.21, scarlet, outline, 0.022);

        const hu = torsoU + 0.27;
        rig.capsule(-0.04, 0, hu, -0.15, 0, hu - 0.15, 0.14, 0x7c2d12, outline, 0.016, rig.isBackFacing ? 0.012 : 0);
        rig.sphere(0.02, 0, hu, 0.114, skin, { width: 0.02, color: outline });
        rig.oval(-0.01, 0, hu + 0.06, 0.115, 0.115, 0.055, 0x7c2d12, undefined, rig.isBackFacing ? 0.008 : 0.004);
        rig.frontCapsule(0.07, -0.065, hu + 0.07, 0.08, -0.095, hu + 0.22, 0.03, scarlet, outline, 0.01, 0.008);
        rig.frontCapsule(0.07, 0.065, hu + 0.07, 0.08, 0.095, hu + 0.22, 0.03, scarlet, outline, 0.01, 0.008);
        rig.frontCapsule(0.08, -0.05, hu + 0.065, 0.08, 0.05, hu + 0.065, 0.035, scarlet, outline, 0.01, 0.008);
        rig.frontSphere(0.115, -0.035, hu + 0.01, 0.018, chaosPink, undefined, 0.008);
        rig.frontSphere(0.115, 0.035, hu + 0.01, 0.018, chaosPink, undefined, 0.008);

        const hexAng = isCel ? 2.0 + Math.sin(t * 8) * 0.22 : 1.05;
        const hL = rig.limb(0, -0.145, torsoU + 0.10, hexAng, 0.15, 0.28, 0.14, 0.054, 0.046, scarlet, skin, outline, chaosPink, 0.042);
        const hR = rig.limb(0, 0.145, torsoU + 0.10, hexAng, 0.15, 0.28, 0.14, 0.054, 0.046, scarlet, skin, outline, chaosPink, 0.042);
        for (const h of [hL, hR]) {
            rig.sphere(h.f + 0.06, h.l, h.u, 0.065, scarlet, undefined, 0.01, 0.72);
            rig.sphere(h.f + 0.07, h.l, h.u, 0.032, 0xffffff, undefined, 0.012, 0.9);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 10. WOLVERINE (Berserker Sprint + Triple Adamantium Claws)
    const wolvYel = 0xfacc15;
    const wolvBlue = 0x1d4ed8;
    const metal = 0xe2e8f0;
    const crouch = isMoving ? 0.05 : 0.02;
    const lean = isMoving ? 0.14 : 0.04;
    const hipU = 0.35 - crouch + groundBreath;
    const torsoU = 0.56 - crouch + groundBreath;

    rig.limb(0, -0.10, hipU, stride * 0.58, 0.18, -0.16, 0.17, 0.084, 0.076, wolvYel, wolvBlue, outline, wolvBlue, 0.05);
    rig.limb(0, 0.10, hipU, -stride * 0.58, 0.18, -0.16, 0.17, 0.084, 0.076, wolvYel, wolvBlue, outline, wolvBlue, 0.05);

    rig.capsule(0, 0, hipU + 0.03, lean + 0.03, 0, torsoU + 0.10, 0.25, wolvYel, outline, 0.022);
    rig.oval(lean * 0.6, 0, hipU + 0.03, 0.115, 0.14, 0.048, 0xdc2626, { width: 0.015, color: outline }, 0.004);
    rig.sphere(lean, -0.175, torsoU + 0.11, 0.07, wolvBlue, { width: 0.018, color: outline }, 0.003);
    rig.sphere(lean, 0.175, torsoU + 0.11, 0.07, wolvBlue, { width: 0.018, color: outline }, 0.003);

    const hu = torsoU + 0.26;
    rig.sphere(lean + 0.02, 0, hu, 0.118, wolvYel, { width: 0.02, color: outline });
    rig.frontOval(lean + 0.085, 0, hu - 0.05, 0.06, 0.075, 0.05, skin, undefined, 0.005);
    rig.capsule(lean + 0.01, -0.09, hu + 0.05, lean - 0.05, -0.18, hu + 0.21, 0.045, 0x0f172a, outline, 0.012, 0.006);
    rig.capsule(lean + 0.01, 0.09, hu + 0.05, lean - 0.05, 0.18, hu + 0.21, 0.045, 0x0f172a, outline, 0.012, 0.006);
    rig.frontSphere(lean + 0.118, -0.04, hu + 0.015, 0.02, 0xffffff, undefined, 0.008);
    rig.frontSphere(lean + 0.118, 0.04, hu + 0.015, 0.02, 0xffffff, undefined, 0.008);

    const slash = isCel ? 2.1 + Math.sin(t * 10) * 0.25 : isMoving ? 1.25 - stride * 0.35 : 0.8;
    const hL = rig.limb(lean, -0.17, torsoU + 0.10, slash, 0.15, 0.35, 0.14, 0.068, 0.06, skin, wolvBlue, outline, wolvBlue, 0.042);
    const hR = rig.limb(lean, 0.17, torsoU + 0.10, isCel ? slash : isMoving ? 1.25 + stride * 0.35 : 0.8, 0.15, 0.35, 0.14, 0.068, 0.06, skin, wolvBlue, outline, wolvBlue, 0.042);
    for (const h of [hL, hR]) {
        for (const cOff of [-0.026, 0, 0.026] as const) {
            rig.capsule(h.f, h.l + cOff, h.u, h.f + 0.19, h.l + cOff, h.u + 0.04, 0.016, metal, 0x475569, 0.008, 0.012);
        }
    }
    rig.flush();
}
