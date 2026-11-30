// Articulated 3D Marvel Heroes Token Roster (10 heroes + 4-seat pack + ground auras)
import { mix, shade } from './draw';
import { createRig3D, drawPedestal, type GraphicsLike, type TokenRenderOpts } from './rig3d';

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
 * Draws an articulated seat-colored superhero ground aura beneath active / movable Marvel tokens.
 */
export function drawMarvelHeroGroundAura(
    g: GraphicsLike,
    seatColor: number,
    timeSec: number,
    movable: boolean,
    isMoving: boolean,
): void {
    g.clear();
    const bright = mix(seatColor, 0xffffff, 0.42);
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 6.5);
    const outerR = movable ? 0.90 + 0.08 * pulse : isMoving ? 0.80 : 0.72;
    const outerAlpha = movable ? 0.24 + 0.1 * pulse : 0.16;

    // Outer ambient hero spotlight fill
    g.ellipse(0, 0, outerR, outerR * 0.42).fill({ color: seatColor, alpha: outerAlpha });
    // Inner intense seat-colored energy core
    g.ellipse(0, 0, 0.64, 0.27).fill({ color: seatColor, alpha: movable ? 0.34 : 0.22 });
    // Rotating arc ticks along hero pedestal
    for (let i = 0; i < 4; i++) {
        const ang = timeSec * (movable ? 3.2 : 1.4) + (i * Math.PI) / 2;
        const rx = Math.cos(ang) * 0.74;
        const ry = Math.sin(ang) * 0.31;
        g.circle(rx, ry, movable ? 0.055 : 0.04).fill({ color: bright, alpha: movable ? 0.92 : 0.65 });
    }
    // Crisp bright seat-colored outline ring
    g.ellipse(0, 0, 0.64, 0.27).stroke({ width: movable ? 0.085 : 0.055, color: bright, alpha: movable ? 0.98 : 0.75 });
}

export function drawMarvelHeroToken(
    g: GraphicsLike,
    kind: MarvelHeroKind,
    seatColor: number,
    opts: TokenRenderOpts,
): void {
    drawPedestal(g, seatColor, 0.36);

    const rig = createRig3D(g, opts.facingRad);
    const isMoving = opts.speedNorm > 0.05;
    const isCel = opts.animState === 'celebrate';
    const spd = Math.min(1, opts.speedNorm);
    const phase = opts.travelPhase;
    const t = opts.timeSec;
    const outline = 0x0f172a;
    const skin = 0xf1b78e;
    const seatTrim = mix(seatColor, 0xffffff, 0.25);

    const stride = isMoving ? Math.sin(phase * 1.25) * spd : 0;
    const flyHover = isMoving ? 0.14 + Math.sin(t * 9 + phase) * 0.05 : isCel ? 0.18 + Math.abs(Math.sin(t * 7)) * 0.12 : Math.sin(t * 3.2) * 0.035;

    // ------------------------------------------------------------ 1. IRON MAN
    if (kind === 'hero_iron') {
        const red = 0xb91c1c;
        const gold = 0xfacc15;
        const reactor = 0x67e8f9;
        const hoverU = flyHover;
        const hipU = 0.38 + hoverU;
        const torsoU = 0.60 + hoverU;

        // Thruster boot jets when flying/moving/celebrating
        if (isMoving || isCel) {
            const jetLen = 0.24 + Math.abs(Math.sin(t * 24)) * 0.14;
            for (const sl of [-0.09, 0.09] as const) {
                rig.capsule(-0.08, sl, hipU - 0.34, -0.08 - jetLen * 0.6, sl, hipU - 0.34 - jetLen, 0.075, 0x38bdf8, undefined, 0, -0.004, 0.85);
                rig.sphere(-0.08 - jetLen * 0.25, sl, hipU - 0.34 - jetLen * 0.35, 0.055, 0xfef08a, undefined, -0.002, 0.9);
            }
        }

        const legAng = isMoving ? -0.35 : 0.05;
        rig.limb(0, -0.095, hipU, legAng, 0.19, 0.14, 0.18, 0.085, 0.078, red, gold, outline, red, 0.05);
        rig.limb(0, 0.095, hipU, legAng * 0.85, 0.19, 0.14, 0.18, 0.085, 0.078, red, gold, outline, red, 0.05);

        // Armored torso + seat-tinted pauldrons + glowing cyan Arc Reactor
        rig.oval(0, 0, torsoU, 0.11, 0.165, 0.18, red, { width: 0.024, color: outline });
        rig.oval(0.08, 0, torsoU + 0.04, 0.04, 0.10, 0.07, gold, undefined, 0.003);
        rig.sphere(0.115, 0, torsoU + 0.04, 0.048, reactor, { width: 0.014, color: 0x0284c7 }, 0.008);
        rig.sphere(0.12, 0, torsoU + 0.04, 0.025, 0xffffff, undefined, 0.01);
        // Seat identification shoulder pauldrons
        rig.sphere(0, -0.17, torsoU + 0.12, 0.072, mix(red, seatColor, 0.38), { width: 0.018, color: outline }, 0.003);
        rig.sphere(0, 0.17, torsoU + 0.12, 0.072, mix(red, seatColor, 0.38), { width: 0.018, color: outline }, 0.003);

        // Helmet (red shell + gold faceplate + glowing cyan eyes)
        const hu = torsoU + 0.29;
        rig.sphere(0.02, 0, hu, 0.125, red, { width: 0.022, color: outline });
        rig.oval(0.09, 0, hu - 0.01, 0.055, 0.088, 0.098, gold, { width: 0.014, color: outline }, 0.005);
        rig.capsule(0.125, -0.055, hu + 0.015, 0.125, -0.02, hu + 0.015, 0.024, reactor, undefined, 0, 0.01);
        rig.capsule(0.125, 0.02, hu + 0.015, 0.125, 0.055, hu + 0.015, 0.024, reactor, undefined, 0, 0.01);

        // Repulsor arms (raised blast pose on move/celebrate)
        const blast = isCel ? 1.55 + Math.sin(t * 14) * 0.25 : isMoving ? 1.15 : 0.35;
        const hL = rig.limb(0, -0.17, torsoU + 0.11, blast, 0.16, 0.22, 0.15, 0.068, 0.06, gold, red, outline, gold, 0.042, -0.04, -0.02);
        const hR = rig.limb(0, 0.17, torsoU + 0.11, isCel ? blast : 0.32 - stride * 0.3, 0.16, 0.25, 0.15, 0.068, 0.06, gold, red, outline, gold, 0.042, 0.04, 0.02);
        rig.sphere(hL.f + 0.02, hL.l, hL.u, 0.044, reactor, undefined, 0.008);
        if (isCel || isMoving) {
            rig.capsule(hL.f + 0.03, hL.l, hL.u, hL.f + 0.22, hL.l, hL.u + (isCel ? 0.1 : 0.02), 0.036, reactor, undefined, 0, 0.01, 0.85);
            rig.sphere(hR.f + 0.02, hR.l, hR.u, 0.036, reactor, undefined, 0.008);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 2. CAPTAIN AMERICA
    if (kind === 'hero_cap') {
        const navy = 0x1d4ed8;
        const red = 0xdc2626;
        const silver = 0xe2e8f0;
        const bob = isMoving ? Math.abs(Math.sin(phase * 1.25)) * 0.05 : isCel ? Math.abs(Math.sin(t * 7)) * 0.1 : Math.sin(t * 2.2) * 0.015;
        const hipU = 0.37 + bob;
        const torsoU = 0.59 + bob;

        rig.limb(0, -0.095, hipU, stride * 0.48, 0.19, -0.1, 0.18, 0.08, 0.072, navy, red, outline, red, 0.048);
        rig.limb(0, 0.095, hipU, -stride * 0.48, 0.19, -0.1, 0.18, 0.08, 0.072, navy, red, outline, red, 0.048);

        // Tactical suit + chest star + waist belt
        rig.oval(0, 0, torsoU, 0.105, 0.155, 0.18, navy, { width: 0.022, color: outline });
        rig.oval(0.08, 0, torsoU - 0.08, 0.045, 0.12, 0.055, silver, undefined, 0.003);
        rig.sphere(0.105, 0, torsoU + 0.05, 0.042, silver, { width: 0.012, color: outline }, 0.006);
        rig.oval(0, 0, hipU + 0.03, 0.11, 0.14, 0.045, mix(0x78350f, seatColor, 0.3), { width: 0.014, color: outline }, 0.004);

        // Winged helmet & jaw
        const hu = torsoU + 0.28;
        rig.sphere(0.02, 0, hu, 0.12, navy, { width: 0.022, color: outline });
        rig.oval(0.08, 0, hu - 0.05, 0.06, 0.07, 0.048, skin, undefined, 0.005);
        rig.sphere(0.115, -0.04, hu + 0.01, 0.018, 0x0f172a, undefined, 0.008);
        rig.sphere(0.115, 0.04, hu + 0.01, 0.018, 0x0f172a, undefined, 0.008);
        rig.capsule(0.01, -0.11, hu + 0.03, -0.05, -0.16, hu + 0.10, 0.028, silver, outline, 0.01);
        rig.capsule(0.01, 0.11, hu + 0.03, -0.05, 0.16, hu + 0.10, 0.028, silver, outline, 0.01);

        // Right arm & Left Shield Arm (slams Vibranium Shield forward!)
        rig.limb(0, -0.165, torsoU + 0.11, isCel ? 2.5 : -stride * 0.45 + 0.2, 0.16, 0.45, 0.15, 0.065, 0.056, navy, red, outline, red, 0.038);
        const shieldArm = rig.limb(0, 0.165, torsoU + 0.11, isCel ? 1.55 + Math.sin(t * 10) * 0.25 : 0.72 + stride * 0.35, 0.16, 0.55, 0.14, 0.065, 0.058, navy, red, outline, red, 0.036, 0.04, 0.03);

        // Iconic concentric Red / Silver / Blue Vibranium Star Shield
        const sf = shieldArm.f + 0.08;
        const sl = shieldArm.l + 0.05;
        const su = shieldArm.u + 0.02;
        rig.sphere(sf, sl, su, 0.17, red, { width: 0.02, color: outline }, 0.012);
        rig.sphere(sf + 0.01, sl, su, 0.125, silver, undefined, 0.014);
        rig.sphere(sf + 0.02, sl, su, 0.082, red, undefined, 0.016);
        rig.sphere(sf + 0.03, sl, su, 0.048, navy, undefined, 0.018);
        rig.sphere(sf + 0.04, sl, su, 0.022, 0xffffff, undefined, 0.02);
        if (isCel) {
            rig.oval(sf + 0.05, sl, su, 0.24, 0.24, 0.24, seatTrim, { width: 0.025, color: 0xffffff }, 0.022, 0.25);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 3. THOR
    if (kind === 'hero_thor') {
        const armor = 0x334155;
        const silver = 0xe2e8f0;
        const cape = 0xdc2626;
        const lightning = 0x67e8f9;
        const hoverU = flyHover * 0.85;
        const hipU = 0.38 + hoverU;
        const torsoU = 0.60 + hoverU;

        // Billowing Crimson Cape behind (-fwd)
        const capeSway = Math.sin(t * 7 + phase) * 0.08;
        rig.poly3([
            [-0.08, -0.15, torsoU + 0.13],
            [-0.08, 0.15, torsoU + 0.13],
            [-0.30, 0.20 + capeSway, hipU - 0.14],
            [-0.30, -0.20 + capeSway, hipU - 0.14],
        ], cape, { width: 0.02, color: outline }, -0.02);

        rig.limb(0, -0.095, hipU, isMoving ? -0.25 : 0.06, 0.19, 0.12, 0.18, 0.082, 0.074, armor, 0x1e293b, outline, 0x475569, 0.05);
        rig.limb(0, 0.095, hipU, isMoving ? -0.15 : -0.04, 0.19, 0.12, 0.18, 0.082, 0.074, armor, 0x1e293b, outline, 0x475569, 0.05);

        rig.oval(0, 0, torsoU, 0.11, 0.165, 0.185, armor, { width: 0.024, color: outline });
        for (const dl of [-0.075, 0.075] as const) {
            rig.sphere(0.105, dl, torsoU + 0.06, 0.038, silver, { width: 0.012, color: outline }, 0.006);
            rig.sphere(0.105, dl, torsoU - 0.05, 0.034, mix(silver, seatColor, 0.4), { width: 0.012, color: outline }, 0.006);
        }

        // Blond hair + winged Norse helmet
        const hu = torsoU + 0.29;
        rig.capsule(-0.04, 0, hu, -0.14, 0, hu - 0.12, 0.13, 0xfacc15, outline, 0.016);
        rig.sphere(0.02, 0, hu, 0.118, skin, { width: 0.02, color: outline });
        rig.oval(0, 0, hu + 0.05, 0.122, 0.122, 0.072, silver, { width: 0.018, color: outline }, 0.004);
        rig.capsule(0, -0.11, hu + 0.05, -0.06, -0.21, hu + 0.16, 0.036, silver, outline, 0.012);
        rig.capsule(0, 0.11, hu + 0.05, -0.06, 0.21, hu + 0.16, 0.036, silver, outline, 0.012);
        rig.sphere(0.115, -0.038, hu + 0.01, 0.018, lightning, undefined, 0.008);
        rig.sphere(0.115, 0.038, hu + 0.01, 0.018, lightning, undefined, 0.008);

        // Left arm + Raised Right Arm wielding Mjolnir!
        rig.limb(0, -0.17, torsoU + 0.11, -0.25, 0.16, 0.35, 0.15, 0.066, 0.058, skin, armor, outline, skin, 0.038);
        const hR = rig.limb(0, 0.17, torsoU + 0.11, isCel ? 2.75 + Math.sin(t * 14) * 0.2 : isMoving ? 2.2 : 1.75, 0.16, 0.2, 0.15, 0.068, 0.06, skin, armor, outline, skin, 0.04, 0.03, 0.01);

        // Mjolnir Hammer (wooden handle + Uru metal hammer head + crackling lightning)
        const mhF = hR.f + 0.08;
        const mhL = hR.l;
        const mhU = hR.u + 0.12;
        rig.capsule(hR.f, hR.l, hR.u, mhF, mhL, mhU, 0.028, 0x92400e, outline, 0.01);
        rig.oval(mhF + 0.04, mhL, mhU + 0.04, 0.10, 0.065, 0.068, 0x94a3b8, { width: 0.02, color: outline }, 0.008);
        const zOff = Math.sin(t * 28) * 0.06;
        rig.capsule(mhF, mhL, mhU + 0.06, mhF + 0.12, mhL + zOff, mhU + 0.24, 0.025, lightning, undefined, 0, 0.014, 0.92);
        rig.capsule(mhF, mhL, mhU + 0.04, mhF - 0.11, mhL - zOff, mhU + 0.18, 0.022, 0xffffff, undefined, 0, 0.016, 0.9);

        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 4. HULK
    if (kind === 'hero_hulk') {
        const green = 0x16a34a;
        const darkGreen = 0x15803d;
        const shorts = 0x7e22ce;
        const jumpBob = isMoving ? Math.abs(Math.sin(phase * 1.15)) * 0.08 : isCel ? Math.abs(Math.sin(t * 7)) * 0.14 : Math.sin(t * 2) * 0.02;
        const hipU = 0.40 + jumpBob;
        const torsoU = 0.66 + jumpBob;

        // Massive seismic ground ring when jumping/celebrating
        if (isCel || (isMoving && opts.hopZ < 0.08)) {
            const shock = 0.55 + (Math.sin(t * 10) * 0.5 + 0.5) * 0.28;
            rig.oval(0, 0, 0.03, shock, shock, 0.04, 0x4ade80, { width: 0.025, color: seatColor }, -0.05, 0.42);
        }

        rig.limb(0, -0.12, hipU, stride * 0.36, 0.20, -0.12, 0.19, 0.115, 0.105, shorts, green, outline, darkGreen, 0.065);
        rig.limb(0, 0.12, hipU, -stride * 0.36, 0.20, -0.12, 0.19, 0.115, 0.105, shorts, green, outline, darkGreen, 0.065);

        // Broad hulking torso & purple shorts
        rig.oval(0, 0, hipU + 0.02, 0.14, 0.19, 0.10, shorts, { width: 0.022, color: outline });
        rig.oval(0, 0, torsoU, 0.15, 0.22, 0.21, green, { width: 0.026, color: outline });
        rig.oval(0.09, -0.06, torsoU + 0.05, 0.05, 0.075, 0.06, mix(green, 0x86efac, 0.25), undefined, 0.004);
        rig.oval(0.09, 0.06, torsoU + 0.05, 0.05, 0.075, 0.06, mix(green, 0x86efac, 0.25), undefined, 0.004);

        const hu = torsoU + 0.31;
        rig.sphere(0.03, 0, hu, 0.135, green, { width: 0.024, color: outline });
        rig.oval(0.02, 0, hu + 0.09, 0.13, 0.125, 0.065, 0x0f172a, undefined, 0.004);
        rig.capsule(0.125, -0.06, hu + 0.035, 0.125, 0.06, hu + 0.035, 0.025, darkGreen, undefined, 0, 0.008);
        rig.sphere(0.135, -0.04, hu + 0.01, 0.02, 0xffffff, undefined, 0.01);
        rig.sphere(0.135, 0.04, hu + 0.01, 0.02, 0xffffff, undefined, 0.01);

        const slam = isCel ? 2.6 + Math.sin(t * 14) * 0.35 : isMoving ? 1.1 : 0.45;
        rig.limb(0, -0.22, torsoU + 0.12, slam, 0.18, 0.4, 0.17, 0.10, 0.095, green, darkGreen, outline, green, 0.075, -0.05, -0.02);
        rig.limb(0, 0.22, torsoU + 0.12, slam, 0.18, 0.4, 0.17, 0.10, 0.095, green, darkGreen, outline, green, 0.075, 0.05, 0.02);

        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 5. SPIDER-MAN
    if (kind === 'hero_spidey') {
        const spideyRed = 0xdc2626;
        const spideyBlue = 0x1d4ed8;
        const crouch = isMoving ? 0.08 : isCel ? 0.04 : 0.06;
        const hopLift = isMoving ? opts.hopZ * 0.15 : isCel ? Math.abs(Math.sin(t * 9)) * 0.14 : 0;
        const hipU = 0.34 - crouch + hopLift;
        const torsoU = hipU + 0.21;

        rig.limb(-0.03, -0.09, hipU, stride * 0.52 - 0.25, 0.18, 0.65, 0.17, 0.068, 0.058, spideyBlue, spideyRed, outline, spideyRed, 0.044);
        rig.limb(0.03, 0.09, hipU, -stride * 0.52 + 0.25, 0.18, 0.65, 0.17, 0.068, 0.058, spideyBlue, spideyRed, outline, spideyRed, 0.044);

        rig.oval(0.03, 0, torsoU, 0.095, 0.135, 0.165, spideyRed, { width: 0.022, color: outline });
        rig.oval(-0.04, 0, torsoU - 0.02, 0.06, 0.11, 0.13, spideyBlue, undefined, -0.002);
        rig.sphere(0.105, 0, torsoU + 0.02, 0.032, 0x0f172a, undefined, 0.006);

        // Masked head with large angled white lenses
        const hu = torsoU + 0.24;
        rig.sphere(0.05, 0, hu, 0.118, spideyRed, { width: 0.022, color: outline });
        rig.oval(0.13, -0.046, hu + 0.015, 0.025, 0.035, 0.03, 0xffffff, { width: 0.014, color: outline }, 0.008);
        rig.oval(0.13, 0.046, hu + 0.015, 0.025, 0.035, 0.03, 0xffffff, { width: 0.014, color: outline }, 0.008);

        // Web-shooting agile arms + glowing white silk strands
        const webArm = rig.limb(0.03, 0.145, torsoU + 0.09, isCel ? 1.9 + Math.sin(t * 10) * 0.3 : 1.15, 0.15, 0.25, 0.14, 0.058, 0.05, spideyBlue, spideyRed, outline, spideyRed, 0.036, 0.03, 0.01);
        rig.limb(0.03, -0.145, torsoU + 0.09, -0.35 - stride * 0.3, 0.15, 0.7, 0.14, 0.058, 0.05, spideyBlue, spideyRed, outline, spideyRed, 0.036);
        if (isMoving || isCel) {
            rig.capsule(webArm.f, webArm.l, webArm.u, webArm.f + 0.34, webArm.l - 0.04, webArm.u + 0.16, 0.018, 0xffffff, undefined, 0, 0.012, 0.92);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 6. BLACK PANTHER
    if (kind === 'hero_panther') {
        const pantherBlk = 0x1e293b;
        const vibranium = 0xa855f7;
        const brightVio = 0xe9d5ff;
        const bob = isMoving ? Math.abs(Math.sin(phase * 1.35)) * 0.06 : isCel ? Math.abs(Math.sin(t * 8)) * 0.1 : Math.sin(t * 2.5) * 0.015;
        const hipU = 0.37 + bob;
        const torsoU = 0.59 + bob;

        rig.limb(0, -0.09, hipU, stride * 0.58, 0.19, -0.14, 0.18, 0.074, 0.064, pantherBlk, 0x0f172a, outline, vibranium, 0.045);
        rig.limb(0, 0.09, hipU, -stride * 0.58, 0.19, -0.14, 0.18, 0.074, 0.064, pantherBlk, 0x0f172a, outline, vibranium, 0.045);

        rig.oval(0, 0, torsoU, 0.10, 0.145, 0.175, pantherBlk, { width: 0.022, color: 0x020617 });
        // Kinetic violet chest lines & silver fang necklace
        rig.capsule(0.09, -0.08, torsoU + 0.10, 0.10, 0.08, torsoU + 0.10, 0.028, 0xe2e8f0, outline, 0.008, 0.006);
        rig.oval(0.09, 0, torsoU + 0.01, 0.035, 0.10, 0.08, vibranium, undefined, 0.005, 0.65);

        const hu = torsoU + 0.27;
        // Pointed panther ears
        rig.capsule(-0.01, -0.08, hu + 0.07, -0.03, -0.105, hu + 0.20, 0.042, pantherBlk, 0x020617, 0.01);
        rig.capsule(-0.01, 0.08, hu + 0.07, -0.03, 0.105, hu + 0.20, 0.042, pantherBlk, 0x020617, 0.01);
        rig.sphere(0.02, 0, hu, 0.118, pantherBlk, { width: 0.02, color: 0x020617 });
        rig.capsule(0.115, -0.05, hu + 0.01, 0.115, -0.02, hu + 0.02, 0.02, brightVio, undefined, 0, 0.008);
        rig.capsule(0.115, 0.02, hu + 0.02, 0.115, 0.05, hu + 0.01, 0.02, brightVio, undefined, 0, 0.008);

        // Dual Vibranium Claw Arms
        const clawAng = isCel ? 2.1 + Math.sin(t * 14) * 0.4 : 0.7 - stride * 0.4;
        const hL = rig.limb(0, -0.16, torsoU + 0.11, clawAng, 0.16, 0.35, 0.14, 0.06, 0.052, pantherBlk, pantherBlk, outline, vibranium, 0.038);
        const hR = rig.limb(0, 0.16, torsoU + 0.11, isCel ? clawAng : 0.7 + stride * 0.4, 0.16, 0.35, 0.14, 0.06, 0.052, pantherBlk, pantherBlk, outline, vibranium, 0.038);
        for (const h of [hL, hR]) {
            for (const cOff of [-0.025, 0, 0.025] as const) {
                rig.capsule(h.f, h.l + cOff, h.u, h.f + 0.13, h.l + cOff, h.u + 0.02, 0.014, brightVio, undefined, 0, 0.012);
            }
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 7. BLACK WIDOW
    if (kind === 'hero_widow') {
        const suit = 0x1e293b;
        const auburn = 0xb91c1c;
        const stingCyan = 0x22d3ee;
        const bob = isMoving ? Math.abs(Math.sin(phase * 1.35)) * 0.055 : isCel ? Math.abs(Math.sin(t * 8)) * 0.09 : Math.sin(t * 2.5) * 0.015;
        const hipU = 0.37 + bob;
        const torsoU = 0.58 + bob;

        rig.limb(0, -0.085, hipU, stride * 0.55, 0.19, -0.1, 0.18, 0.066, 0.058, suit, 0x0f172a, outline, 0x0f172a, 0.042);
        rig.limb(0, 0.085, hipU, -stride * 0.55, 0.19, -0.1, 0.18, 0.066, 0.058, suit, 0x0f172a, outline, 0x0f172a, 0.042);

        rig.oval(0, 0, torsoU, 0.09, 0.13, 0.17, suit, { width: 0.02, color: 0x020617 });
        rig.sphere(0.09, 0, hipU + 0.04, 0.036, 0xef4444, { width: 0.012, color: outline }, 0.006);

        // Auburn hair flowing back + sleek head
        const hu = torsoU + 0.27;
        rig.capsule(-0.04, 0, hu, -0.14, 0, hu - 0.14, 0.12, auburn, outline, 0.016);
        rig.sphere(0.02, 0, hu, 0.112, skin, { width: 0.02, color: outline });
        rig.oval(-0.01, 0, hu + 0.065, 0.115, 0.115, 0.055, auburn, undefined, 0.004);
        rig.sphere(0.11, -0.035, hu + 0.01, 0.017, 0x0f172a, undefined, 0.008);
        rig.sphere(0.11, 0.035, hu + 0.01, 0.017, 0x0f172a, undefined, 0.008);

        // Widow's Bite electro-gauntlets
        const strike = isCel ? 2.0 + Math.sin(t * 14) * 0.3 : 0.65 - stride * 0.45;
        const hL = rig.limb(0, -0.145, torsoU + 0.10, strike, 0.15, 0.3, 0.14, 0.055, 0.048, suit, suit, outline, stingCyan, 0.04);
        const hR = rig.limb(0, 0.145, torsoU + 0.10, isCel ? strike : 0.65 + stride * 0.45, 0.15, 0.3, 0.14, 0.055, 0.048, suit, suit, outline, stingCyan, 0.04);
        if (isMoving || isCel) {
            rig.sphere(hL.f, hL.l, hL.u, 0.065, stingCyan, undefined, 0.01, 0.55);
            rig.sphere(hR.f, hR.l, hR.u, 0.065, stingCyan, undefined, 0.01, 0.55);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 8. DOCTOR STRANGE
    if (kind === 'hero_strange') {
        const tunic = 0x1e40af;
        const cloak = 0xb91c1c;
        const gold = 0xfbbf24;
        const hoverU = flyHover;
        const hipU = 0.39 + hoverU;
        const torsoU = 0.60 + hoverU;

        // High-collared Cloak of Levitation billowing behind
        const cloakWave = Math.sin(t * 6 + phase) * 0.08;
        rig.poly3([
            [-0.08, -0.17, torsoU + 0.19],
            [-0.08, 0.17, torsoU + 0.19],
            [-0.32, 0.22 + cloakWave, hipU - 0.18],
            [-0.32, -0.22 + cloakWave, hipU - 0.18],
        ], cloak, { width: 0.022, color: outline }, -0.02);

        rig.limb(0, -0.085, hipU, -0.12, 0.19, 0.1, 0.17, 0.072, 0.064, 0x0f172a, 0x1e293b, outline, 0x020617, 0.044);
        rig.limb(0, 0.085, hipU, 0.08, 0.19, 0.1, 0.17, 0.072, 0.064, 0x0f172a, 0x1e293b, outline, 0x020617, 0.044);

        rig.oval(0, 0, torsoU, 0.105, 0.15, 0.18, tunic, { width: 0.022, color: outline });
        // Eye of Agamotto amulet
        rig.sphere(0.11, 0, torsoU + 0.06, 0.042, gold, { width: 0.012, color: outline }, 0.006);
        rig.sphere(0.115, 0, torsoU + 0.06, 0.02, 0x4ade80, undefined, 0.008);

        const hu = torsoU + 0.28;
        rig.sphere(0.02, 0, hu, 0.115, skin, { width: 0.02, color: outline });
        rig.oval(-0.02, 0, hu + 0.065, 0.115, 0.115, 0.055, 0x1e293b, undefined, 0.004);
        rig.sphere(-0.01, -0.10, hu + 0.03, 0.036, 0xcbd5e1, undefined, 0.005);
        rig.sphere(-0.01, 0.10, hu + 0.03, 0.036, 0xcbd5e1, undefined, 0.005);
        rig.sphere(0.11, -0.035, hu + 0.01, 0.017, 0x0f172a, undefined, 0.008);
        rig.sphere(0.11, 0.035, hu + 0.01, 0.017, 0x0f172a, undefined, 0.008);

        // Mystic arms casting spinning golden Eldritch mandalas!
        const castPose = isCel ? 1.85 + Math.sin(t * 10) * 0.25 : 1.05;
        const hL = rig.limb(0, -0.155, torsoU + 0.11, castPose, 0.15, 0.35, 0.14, 0.058, 0.05, tunic, skin, outline, skin, 0.036);
        const hR = rig.limb(0, 0.155, torsoU + 0.11, castPose, 0.15, 0.35, 0.14, 0.058, 0.05, tunic, skin, outline, skin, 0.036);
        for (const h of [hL, hR]) {
            rig.oval(h.f + 0.08, h.l, h.u, 0.035, 0.135, 0.135, gold, { width: 0.022, color: 0xfef08a }, 0.012, 0.34);
            const sp = t * 5;
            rig.sphere(h.f + 0.09, h.l + Math.cos(sp) * 0.10, h.u + Math.sin(sp) * 0.10, 0.022, 0xffffff, undefined, 0.014);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 9. SCARLET WITCH
    if (kind === 'hero_scarlet') {
        const scarlet = 0xe11d48;
        const crimsonDark = 0x881337;
        const chaosPink = 0xfb7185;
        const hoverU = flyHover;
        const hipU = 0.39 + hoverU;
        const torsoU = 0.59 + hoverU;

        const coatWave = Math.sin(t * 6.5 + phase) * 0.08;
        rig.poly3([
            [-0.08, -0.15, torsoU + 0.12],
            [-0.08, 0.15, torsoU + 0.12],
            [-0.29, 0.21 + coatWave, hipU - 0.18],
            [-0.29, -0.21 + coatWave, hipU - 0.18],
        ], crimsonDark, { width: 0.02, color: outline }, -0.02);

        rig.limb(0, -0.08, hipU, -0.1, 0.19, 0.08, 0.17, 0.064, 0.056, 0x0f172a, crimsonDark, outline, 0x0f172a, 0.04);
        rig.limb(0, 0.08, hipU, 0.1, 0.19, 0.08, 0.17, 0.064, 0.056, 0x0f172a, crimsonDark, outline, 0x0f172a, 0.04);

        rig.oval(0, 0, torsoU, 0.095, 0.135, 0.17, scarlet, { width: 0.022, color: outline });

        // Flowing auburn-crimson hair + iconic Scarlet Tiara crown
        const hu = torsoU + 0.27;
        rig.capsule(-0.04, 0, hu, -0.15, 0, hu - 0.15, 0.135, 0x7c2d12, outline, 0.016);
        rig.sphere(0.02, 0, hu, 0.114, skin, { width: 0.02, color: outline });
        rig.oval(-0.01, 0, hu + 0.06, 0.115, 0.115, 0.055, 0x7c2d12, undefined, 0.004);
        // Pointed Scarlet Crown
        rig.capsule(0.07, -0.065, hu + 0.07, 0.08, -0.095, hu + 0.22, 0.03, scarlet, outline, 0.01, 0.008);
        rig.capsule(0.07, 0.065, hu + 0.07, 0.08, 0.095, hu + 0.22, 0.03, scarlet, outline, 0.01, 0.008);
        rig.capsule(0.08, -0.05, hu + 0.065, 0.08, 0.05, hu + 0.065, 0.035, scarlet, outline, 0.01, 0.008);
        rig.sphere(0.11, -0.035, hu + 0.01, 0.018, chaosPink, undefined, 0.008);
        rig.sphere(0.11, 0.035, hu + 0.01, 0.018, chaosPink, undefined, 0.008);

        // Orbiting Chaos Magic spheres
        const hexAng = isCel ? 2.0 + Math.sin(t * 11) * 0.25 : 1.05;
        const hL = rig.limb(0, -0.145, torsoU + 0.10, hexAng, 0.15, 0.28, 0.14, 0.054, 0.046, scarlet, skin, outline, chaosPink, 0.042);
        const hR = rig.limb(0, 0.145, torsoU + 0.10, hexAng, 0.15, 0.28, 0.14, 0.054, 0.046, scarlet, skin, outline, chaosPink, 0.042);
        for (const h of [hL, hR]) {
            rig.sphere(h.f + 0.06, h.l, h.u, 0.065, scarlet, undefined, 0.01, 0.72);
            rig.sphere(h.f + 0.07, h.l, h.u, 0.032, 0xffffff, undefined, 0.012, 0.9);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 10. WOLVERINE
    const wolvYel = 0xfacc15;
    const wolvBlue = 0x1d4ed8;
    const metal = 0xe2e8f0;
    const bob = isMoving ? Math.abs(Math.sin(phase * 1.3)) * 0.05 : isCel ? Math.abs(Math.sin(t * 8)) * 0.1 : Math.sin(t * 2.4) * 0.015;
    const hipU = 0.36 + bob;
    const torsoU = 0.57 + bob;

    rig.limb(0, -0.10, hipU, stride * 0.5, 0.18, -0.12, 0.17, 0.084, 0.076, wolvYel, wolvBlue, outline, wolvBlue, 0.05);
    rig.limb(0, 0.10, hipU, -stride * 0.5, 0.18, -0.12, 0.17, 0.084, 0.076, wolvYel, wolvBlue, outline, wolvBlue, 0.05);

    // Classic yellow & blue tiger-stripe suit
    rig.oval(0, 0, torsoU, 0.11, 0.165, 0.175, wolvYel, { width: 0.022, color: outline });
    rig.oval(0, 0, hipU + 0.03, 0.115, 0.14, 0.048, 0xdc2626, { width: 0.015, color: outline }, 0.004);
    rig.sphere(0, -0.175, torsoU + 0.11, 0.07, wolvBlue, { width: 0.018, color: outline }, 0.003);
    rig.sphere(0, 0.175, torsoU + 0.11, 0.07, wolvBlue, { width: 0.018, color: outline }, 0.003);

    // Flared black cowl wings + exposed jaw + white eyes
    const hu = torsoU + 0.27;
    rig.sphere(0.02, 0, hu, 0.118, wolvYel, { width: 0.02, color: outline });
    rig.oval(0.08, 0, hu - 0.05, 0.06, 0.075, 0.05, skin, undefined, 0.005);
    rig.capsule(0.01, -0.09, hu + 0.05, -0.05, -0.18, hu + 0.21, 0.045, 0x0f172a, outline, 0.012, 0.006);
    rig.capsule(0.01, 0.09, hu + 0.05, -0.05, 0.18, hu + 0.21, 0.045, 0x0f172a, outline, 0.012, 0.006);
    rig.sphere(0.115, -0.04, hu + 0.015, 0.02, 0xffffff, undefined, 0.008);
    rig.sphere(0.115, 0.04, hu + 0.015, 0.02, 0xffffff, undefined, 0.008);

    // Both fists with Triple Extended Adamantium Claws!
    const slash = isCel ? 2.15 + Math.sin(t * 15) * 0.35 : 0.72 - stride * 0.4;
    const hL = rig.limb(0, -0.17, torsoU + 0.10, slash, 0.15, 0.35, 0.14, 0.068, 0.06, skin, wolvBlue, outline, wolvBlue, 0.042);
    const hR = rig.limb(0, 0.17, torsoU + 0.10, isCel ? slash : 0.72 + stride * 0.4, 0.15, 0.35, 0.14, 0.068, 0.06, skin, wolvBlue, outline, wolvBlue, 0.042);
    for (const h of [hL, hR]) {
        for (const cOff of [-0.026, 0, 0.026] as const) {
            rig.capsule(h.f, h.l + cOff, h.u, h.f + 0.18, h.l + cOff, h.u + 0.04, 0.016, metal, 0x475569, 0.008, 0.012);
        }
    }
    rig.flush();
}
