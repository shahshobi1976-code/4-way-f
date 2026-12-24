// 3D Token Styles: Classic Pawns, 10 Original Cosmic Guardians (+ 4-Player Mix),
// 10 Original 3D Human Champions (+ 4-Player Mix), and 10 Articulated 3D Wild Animals (+ Wild Animal Mix).
import { mix, shade } from './draw';
import {
    createRig3D,
    drawGroundChevron,
    type GraphicsLike,
    type Rig3D,
    type TokenRenderOpts,
} from './rig3d';
import {
    drawMarvelHeroToken,
    isMarvelHeroKind,
    MARVEL_HERO_KINDS,
    MARVEL_MIX_BY_SEAT,
    type MarvelHeroKind,
} from './marvelTokens';

export type { GraphicsLike, TokenRenderOpts };
export { isMarvelHeroKind, MARVEL_HERO_KINDS, MARVEL_MIX_BY_SEAT, type MarvelHeroKind };
export const MARVEL_KINDS = MARVEL_HERO_KINDS;
export const isMarvelTokenKind = isMarvelHeroKind;

export type HumanTokenKind =
    | 'belly_dancer'
    | 'sprinter'
    | 'model'
    | 'gymnast'
    | 'wrestler'
    | 'climber'
    | 'ninja'
    | 'skateboarder'
    | 'breakdancer'
    | 'weightlifter';

export type AnimalTokenKind =
    | 'lion'
    | 'elephant'
    | 'eagle'
    | 'horse'
    | 'wolf'
    | 'frog'
    | 'cobra'
    | 'gorilla'
    | 'kangaroo'
    | 'rooster';

export type ResolvedTokenKind = 'default' | MarvelHeroKind | HumanTokenKind | AnimalTokenKind;

export type TokenStyleId =
    | 'default'
    | 'hero_mix'
    | MarvelHeroKind
    | 'human_mix'
    | HumanTokenKind
    | 'animal_mix'
    | AnimalTokenKind;

export type HumanGenderMode = 'auto' | 'girl' | 'boy';

export interface TokenStyleMeta {
    id: TokenStyleId;
    name: string;
    icon: string;
    category: 'classic' | 'marvel' | 'human' | 'animal';
}

export const HUMAN_KINDS: HumanTokenKind[] = [
    'belly_dancer',
    'sprinter',
    'model',
    'gymnast',
    'wrestler',
    'climber',
    'ninja',
    'skateboarder',
    'breakdancer',
    'weightlifter',
];

export const ANIMAL_KINDS: AnimalTokenKind[] = [
    'lion',
    'elephant',
    'eagle',
    'horse',
    'wolf',
    'frog',
    'cobra',
    'gorilla',
    'kangaroo',
    'rooster',
];

const HUMAN_MIX_ROSTER: [HumanTokenKind, HumanTokenKind, HumanTokenKind, HumanTokenKind] = [
    'weightlifter',
    'ninja',
    'belly_dancer',
    'breakdancer',
];

const ANIMAL_MIX_ROSTER: [AnimalTokenKind, AnimalTokenKind, AnimalTokenKind, AnimalTokenKind] = [
    'lion',
    'elephant',
    'eagle',
    'horse',
];

export const TOKEN_STYLE_LIST: TokenStyleMeta[] = [
    { id: 'default', name: 'Default (Classic)', icon: '♟️', category: 'classic' },
    { id: 'hero_mix', name: '4-Player Cosmic Guardians', icon: '🛡️', category: 'marvel' },
    { id: 'hero_iron', name: 'Sky Blazer', icon: '🚀', category: 'marvel' },
    { id: 'hero_cap', name: 'Aegis Knight', icon: '🛡️', category: 'marvel' },
    { id: 'hero_thor', name: 'Storm Titan', icon: '⚡', category: 'marvel' },
    { id: 'hero_hulk', name: 'Jade Colossus', icon: '💚', category: 'marvel' },
    { id: 'hero_spidey', name: 'Neon Acrobat', icon: '🌀', category: 'marvel' },
    { id: 'hero_panther', name: 'Night Jaguar', icon: '🐆', category: 'marvel' },
    { id: 'hero_widow', name: 'Crimson Agent', icon: '🗡️', category: 'marvel' },
    { id: 'hero_strange', name: 'Astral Sage', icon: '🔮', category: 'marvel' },
    { id: 'hero_scarlet', name: 'Starlight Mystic', icon: '✨', category: 'marvel' },
    { id: 'hero_wolverine', name: 'Cyber Fang', icon: '⚔️', category: 'marvel' },
    { id: 'human_mix', name: '4-Player Mix Roster', icon: '🎭', category: 'human' },
    { id: 'belly_dancer', name: 'Belly Dancer', icon: '💃', category: 'human' },
    { id: 'sprinter', name: '100m Sprinter', icon: '🏃', category: 'human' },
    { id: 'model', name: 'Runway Model', icon: '👠', category: 'human' },
    { id: 'gymnast', name: 'Gymnast', icon: '🤸', category: 'human' },
    { id: 'wrestler', name: 'Wrestler', icon: '🤼', category: 'human' },
    { id: 'climber', name: '3D Climber & Jumper', icon: '🧗', category: 'human' },
    { id: 'ninja', name: 'Ninja Fighter', icon: '🥷', category: 'human' },
    { id: 'skateboarder', name: '3D Skateboarder', icon: '🛹', category: 'human' },
    { id: 'breakdancer', name: 'Breakdancer', icon: '🕺', category: 'human' },
    { id: 'weightlifter', name: 'Weightlifter', icon: '🏋️', category: 'human' },
    { id: 'animal_mix', name: 'Wild Animal Mix', icon: '🐾', category: 'animal' },
    { id: 'lion', name: 'Wild Lion', icon: '🦁', category: 'animal' },
    { id: 'elephant', name: 'Royal Elephant', icon: '🐘', category: 'animal' },
    { id: 'eagle', name: 'Golden Eagle', icon: '🦅', category: 'animal' },
    { id: 'horse', name: 'Wild Stallion', icon: '🐎', category: 'animal' },
    { id: 'wolf', name: 'Alpha Wolf', icon: '🐺', category: 'animal' },
    { id: 'frog', name: 'Tree Frog', icon: '🐸', category: 'animal' },
    { id: 'cobra', name: 'King Cobra', icon: '🐍', category: 'animal' },
    { id: 'gorilla', name: 'Silverback Gorilla', icon: '🦍', category: 'animal' },
    { id: 'kangaroo', name: 'Red Kangaroo', icon: '🦘', category: 'animal' },
    { id: 'rooster', name: 'Fighting Rooster', icon: '🐓', category: 'animal' },
];

export const VALID_TOKEN_STYLE_IDS = new Set<string>(TOKEN_STYLE_LIST.map((t) => t.id));

export function normalizeTokenStyleId(id: string | undefined): TokenStyleId {
    if (id && VALID_TOKEN_STYLE_IDS.has(id)) return id as TokenStyleId;
    return 'default';
}

export function resolveSeatTokenKind(styleId: TokenStyleId | string | undefined, seatIdx: number): ResolvedTokenKind {
    const safeId = normalizeTokenStyleId(styleId);
    const s = ((seatIdx % 4) + 4) % 4;
    if (safeId === 'hero_mix') return MARVEL_MIX_BY_SEAT[s];
    if (safeId === 'human_mix') return HUMAN_MIX_ROSTER[s];
    if (safeId === 'animal_mix') return ANIMAL_MIX_ROSTER[s];
    return safeId;
}

function deterministicShuffle<T>(items: readonly T[], seed: number): T[] {
    const arr = items.slice();
    let s = ((seed + 1) * 2654435761) >>> 0;
    for (let i = arr.length - 1; i > 0; i--) {
        s = (Math.imul(s ^ (s >>> 15), 2246822519) + 3266489917) >>> 0;
        const j = s % (i + 1);
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
    }
    return arr;
}

/**
 * Resolves each seat's token kind for a match (`gameId`).
 * In Pass & Play with AI seats, each AI seat is assigned a distinct character/animal/hero
 * from the active family and rotated every match (`gameId`) so AIs do not repeat
 * or use the same token every game.
 */
export function resolveMatchSeatTokenKind(
    styleId: TokenStyleId | string | undefined,
    seatIdx: number,
    isAiSeat: readonly boolean[] = [],
    gameId = 0,
): ResolvedTokenKind {
    const safeId = normalizeTokenStyleId(styleId);
    const s = ((seatIdx % 4) + 4) % 4;
    if (safeId === 'default') return 'default';

    const hasAi = isAiSeat.some(Boolean);
    if (!hasAi) return resolveSeatTokenKind(safeId, s);

    const isMarvelFamily = safeId === 'hero_mix' || isMarvelHeroKind(safeId);
    const isAnimalFamily = !isMarvelFamily && (safeId === 'animal_mix' || isAnimalTokenKind(safeId));
    const pool: readonly ResolvedTokenKind[] = isMarvelFamily
        ? MARVEL_HERO_KINDS
        : isAnimalFamily
            ? ANIMAL_KINDS
            : HUMAN_KINDS;
    const salt = isMarvelFamily ? 97 : isAnimalFamily ? 17 : 53;
    const shuffled = deterministicShuffle(pool, gameId + salt);

    const assigned: (ResolvedTokenKind | null)[] = [null, null, null, null];
    const used = new Set<ResolvedTokenKind>();

    // First assign human seats so they keep their chosen style (or varied mix)
    for (let i = 0; i < 4; i++) {
        if (!isAiSeat[i]) {
            const pick =
                safeId === 'hero_mix' || safeId === 'human_mix' || safeId === 'animal_mix'
                    ? shuffled.find((k) => !used.has(k)) || resolveSeatTokenKind(safeId, i)
                    : safeId;
            assigned[i] = pick;
            used.add(pick);
        }
    }

    // Then assign AI seats distinct tokens from the shuffled pool (rotated by gameId)
    for (let i = 0; i < 4; i++) {
        if (assigned[i] === null) {
            const pick = shuffled.find((k) => !used.has(k)) || pool[(i + gameId) % pool.length];
            assigned[i] = pick;
            used.add(pick);
        }
    }

    return assigned[s] || resolveSeatTokenKind(safeId, s);
}

export function isHumanTokenKind(kind: TokenStyleId | ResolvedTokenKind): kind is HumanTokenKind {
    return (HUMAN_KINDS as string[]).includes(kind);
}

export function isAnimalTokenKind(kind: TokenStyleId | ResolvedTokenKind): kind is AnimalTokenKind {
    return (ANIMAL_KINDS as string[]).includes(kind);
}

export type LocomotionMode = 'slither' | 'fly' | 'swing' | 'leap' | 'hop' | 'walk' | 'skid';

export interface LocomotionProfile {
    mode: LocomotionMode;
    hop: number;
    stepMs: number;
    movableBounce: number;
}

export function getTokenLocomotion(kind: ResolvedTokenKind, fromBase = false): LocomotionProfile {
    if (kind === 'cobra') {
        // Slithers smoothly on the board surface with zero vertical jump
        return { mode: 'slither', hop: 0, stepMs: 250, movableBounce: 0 };
    }
    if (
        kind === 'eagle' ||
        kind === 'hero_iron' ||
        kind === 'hero_thor' ||
        kind === 'hero_strange' ||
        kind === 'hero_scarlet'
    ) {
        // Soars continuously through the air across the whole move; zero bunny-hopping
        return {
            mode: 'fly',
            hop: kind === 'eagle' ? 1.05 : 0.96,
            stepMs: kind === 'eagle' ? 230 : 215,
            movableBounce: kind === 'eagle' ? 0.16 : 0,
        };
    }
    if (kind === 'hero_spidey') {
        // Acrobatic grapple-swing arc across the move (never bounces up and down when idle)
        return { mode: 'swing', hop: 0.92, stepMs: 210, movableBounce: 0 };
    }
    if (kind === 'hero_hulk') {
        // Heavy grounded stomp on 1-square moves, towering single seismic leap across longer paths
        return { mode: 'leap', hop: 1.18, stepMs: 265, movableBounce: 0 };
    }
    if (kind === 'frog') {
        return { mode: 'hop', hop: 0.72, stepMs: 280, movableBounce: 0.28 };
    }
    if (kind === 'kangaroo') {
        return { mode: 'hop', hop: 0.68, stepMs: 270, movableBounce: 0.25 };
    }
    if (kind === 'climber' || kind === 'gymnast') {
        return { mode: 'hop', hop: 0.58, stepMs: 275, movableBounce: 0.24 };
    }
    if (kind === 'default') {
        // Classic tokens stay grounded on the track and skid smoothly between squares
        return { mode: 'skid', hop: 0, stepMs: 210, movableBounce: 0 };
    }
    // Grounded Guardian chargers (Aegis Knight, Night Jaguar, Crimson Agent, Cyber Fang) sprint fast with ZERO jumping
    if (
        kind === 'hero_cap' ||
        kind === 'hero_panther' ||
        kind === 'hero_widow' ||
        kind === 'hero_wolverine'
    ) {
        const heroStepMs = kind === 'hero_panther' || kind === 'hero_wolverine' ? 205 : 225;
        return {
            mode: 'walk',
            hop: 0,
            stepMs: heroStepMs,
            movableBounce: 0,
        };
    }
    // Walking quadrupeds (lion, elephant, horse, wolf, gorilla), strutting rooster, & grounded humans
    const stepMs =
        kind === 'elephant' || kind === 'weightlifter'
            ? 300
            : kind === 'horse' || kind === 'sprinter' || kind === 'ninja'
                ? 225
                : 265;
    return {
        mode: 'walk',
        hop: fromBase ? 0.22 : 0,
        stepMs,
        movableBounce: kind === 'elephant' ? 0.04 : 0.09,
    };
}

// ---------------------------------------------------------------- Shared 3D Rig Imported from ./rig3d

function drawHumanHead3D(
    rig: Rig3D,
    hf: number,
    hl: number,
    hu: number,
    r: number,
    skin: number,
    hair: number,
    seatColor: number,
    gender: 'girl' | 'boy',
    style: 'bun' | 'ponytail' | 'short' | 'headband' | 'hood' | 'cap' | 'afro' = 'short',
) {
    const outline = 0x1e293b;
    const hairDepth = rig.isBackFacing ? 0.012 : -0.002;
    if (gender === 'girl' && style !== 'hood' && style !== 'cap') {
        rig.oval(hf - r * 0.54, hl, hu - r * 0.22, r * 0.56, r * 0.92, r * 1.02, hair, { width: 0.018, color: outline }, hairDepth);
    }
    if (style === 'afro') {
        rig.sphere(hf - r * 0.08, hl, hu + r * 0.14, r * 1.32, hair, { width: 0.02, color: outline });
    }
    if (style === 'hood') {
        rig.sphere(hf, hl, hu, r * 1.08, shade(seatColor, 0.38), { width: 0.022, color: 0x0f172a });
        // Front skin eye visor strictly culled when walking North (uy < -0.25)
        rig.frontCapsule(hf + r * 0.78, hl - r * 0.36, hu + r * 0.1, hf + r * 0.78, hl + r * 0.36, hu + r * 0.1, r * 0.38, skin, 0x0f172a, 0.01, 0.008);
        rig.frontSphere(hf + r * 0.90, hl - r * 0.24, hu + r * 0.12, r * 0.14, 0x0f172a, undefined, 0.014);
        rig.frontSphere(hf + r * 0.90, hl + r * 0.24, hu + r * 0.12, r * 0.14, 0x0f172a, undefined, 0.014);
        // Trailing ninja bandana tails behind head (-fwd)
        rig.capsule(hf - r * 0.88, hl, hu + r * 0.08, hf - r * 1.95, hl - r * 0.18, hu + r * 0.22, r * 0.34, seatColor, 0x0f172a, 0.014, rig.isBackFacing ? 0.012 : -0.002);
        rig.capsule(hf - r * 0.88, hl, hu + r * 0.04, hf - r * 1.75, hl + r * 0.22, hu - r * 0.08, r * 0.28, shade(seatColor, 0.8), 0x0f172a, 0.012, rig.isBackFacing ? 0.01 : -0.004);
        return;
    }

    // Head sphere
    rig.sphere(hf, hl, hu, r, skin, { width: 0.022, color: outline });
    // Front facial eyes & highlight (strictly hidden when walking North uy < -0.25 so zero bleed-through!)
    rig.frontSphere(hf + r * 0.35, hl - r * 0.2, hu + r * 0.32, r * 0.28, 0xffffff, undefined, 0.002, 0.2);
    rig.frontSphere(hf + r * 0.86, hl - r * 0.34, hu + r * 0.08, r * 0.145, 0x0f172a, undefined, 0.008);
    rig.frontSphere(hf + r * 0.86, hl + r * 0.34, hu + r * 0.08, r * 0.145, 0x0f172a, undefined, 0.008);

    if (style === 'cap') {
        rig.oval(hf - r * 0.05, hl, hu + r * 0.5, r * 1.02, r * 1.02, r * 0.54, seatColor, { width: 0.02, color: outline }, 0.004);
        // Back hair crown & cap adjuster strap when walking North
        if (rig.isBackFacing) {
            rig.capsule(hf - r * 0.86, hl - r * 0.42, hu + r * 0.12, hf - r * 0.86, hl + r * 0.42, hu + r * 0.12, r * 0.32, hair, outline, 0.012, 0.008);
            rig.capsule(hf - r * 0.96, hl - r * 0.28, hu + r * 0.34, hf - r * 0.96, hl + r * 0.28, hu + r * 0.34, r * 0.18, 0xf8fafc, outline, 0.008, 0.012);
        }
        // Forward-pointing cap brim strictly along +fwd
        rig.capsule(hf + r * 0.45, hl, hu + r * 0.22, hf + r * 1.40, hl, hu + r * 0.12, r * 0.68, shade(seatColor, 0.72), outline, 0.016, 0.012);
    } else if (style === 'bun') {
        rig.sphere(hf - r * 0.68, hl, hu + r * 0.84, r * 0.56, hair, { width: 0.018, color: outline }, rig.isBackFacing ? 0.014 : 0.003);
        rig.oval(hf - r * 0.14, hl, hu + r * 0.55, r * 0.96, r * 0.96, r * 0.48, hair, undefined, 0.002);
        if (rig.isBackFacing) {
            rig.oval(hf - r * 0.62, hl, hu + r * 0.05, r * 0.48, r * 0.82, r * 0.72, hair, undefined, 0.008);
        }
    } else if (style === 'ponytail') {
        rig.capsule(hf - r * 0.55, hl, hu + r * 0.35, hf - r * 1.24, hl, hu - r * 0.42, r * 0.74, hair, outline, 0.016, rig.isBackFacing ? 0.014 : 0);
        rig.oval(hf - r * 0.14, hl, hu + r * 0.56, r * 0.96, r * 0.96, r * 0.46, hair, undefined, 0.002);
        if (rig.isBackFacing) {
            rig.oval(hf - r * 0.60, hl, hu + r * 0.04, r * 0.48, r * 0.82, r * 0.72, hair, undefined, 0.008);
        }
    } else if (style !== 'afro') {
        rig.oval(hf - r * 0.15, hl, hu + r * 0.52, r * 0.96, r * 0.96, r * 0.48, hair, undefined, 0.002);
        if (rig.isBackFacing) {
            rig.oval(hf - r * 0.60, hl, hu + r * 0.04, r * 0.48, r * 0.82, r * 0.74, hair, undefined, 0.008);
        }
    }

    if (style === 'headband') {
        rig.oval(hf, hl, hu + r * 0.34, r * 1.04, r * 1.04, r * 0.22, seatColor, undefined, 0.006);
        rig.capsule(hf - r * 0.9, hl, hu + r * 0.32, hf - r * 1.52, hl + r * 0.2, hu + r * 0.16, r * 0.22, seatColor, outline, 0.01, rig.isBackFacing ? 0.014 : 0);
    }
    if (gender === 'girl' && style === 'short') {
        rig.sphere(hf - r * 0.72, hl, hu + r * 0.45, r * 0.42, hair, undefined, rig.isBackFacing ? 0.01 : 0.002);
    }
}

// ---------------------------------------------------------------- Human Characters (10)

function drawHumanToken(g: GraphicsLike, kind: HumanTokenKind, seatColor: number, opts: TokenRenderOpts) {
    const rig = createRig3D(g, opts.facingRad);
    const isMoving = opts.speedNorm > 0.05;
    const isCel = opts.animState === 'celebrate';
    const spd = Math.min(1, opts.speedNorm);
    const phase = opts.travelPhase;
    const t = opts.timeSec;

    const dark = shade(seatColor, 0.55);
    const light = mix(seatColor, 0xffffff, 0.34);
    const accent = mix(seatColor, 0xfef08a, 0.55);
    const outline = 0x1e293b;
    const skin = 0xf2b88f;
    const hair = opts.gender === 'girl' ? 0x2c1b18 : 0x1f2937;

    // ------------------------------------------------------------ WEIGHTLIFTER (Dual Iron Dumbbells + Heavy Braced March)
    if (kind === 'weightlifter') {
        const stride = isMoving ? Math.sin(phase * 1.15) * spd : 0;
        const bob = isMoving ? Math.abs(Math.sin(phase * 1.15)) * 0.05 : Math.sin(t * 2.2) * 0.02;
        const hipU = 0.36 + bob;
        const torsoU = 0.58 + bob;

        rig.limb(0, -0.11, hipU, stride * 0.38, 0.2, -0.12, 0.18, 0.09, 0.08, dark, shade(seatColor, 0.42), outline, 0x111827, 0.055);
        rig.limb(0, 0.11, hipU, -stride * 0.38, 0.2, -0.12, 0.18, 0.09, 0.08, seatColor, dark, outline, 0x111827, 0.055);

        rig.capsule(0, 0, hipU + 0.03, 0.02, 0, torsoU + 0.11, 0.27, seatColor, outline, 0.024);
        rig.oval(0, 0, hipU + 0.04, 0.115, 0.145, 0.055, 0x1e293b, { width: 0.015, color: 0xfacc15 }, 0.004);
        if (rig.isBackFacing) {
            rig.capsule(-0.08, -0.07, torsoU + 0.10, -0.08, 0.07, hipU + 0.06, 0.042, dark, outline, 0.01, 0.006);
        }

        drawHumanHead3D(rig, 0.02, 0, torsoU + 0.30, 0.13, skin, hair, seatColor, opts.gender, 'headband');

        const drawDumbbell = (hf: number, hl: number, hu: number, tiltF: number) => {
            const df = 0.12;
            const du = tiltF;
            rig.capsule(hf - df, hl, hu - du, hf + df, hl, hu + du, 0.035, 0xcbd5e1, 0x0f172a, 0.01);
            for (const sgn of [-1, 1] as const) {
                const pf = hf + df * sgn;
                const pu = hu + du * sgn;
                rig.sphere(pf, hl, pu, 0.076, 0x334155, { width: 0.018, color: 0x0f172a }, 0.004);
                rig.sphere(pf + 0.015, hl - 0.015, pu + 0.02, 0.028, 0x94a3b8, undefined, 0.006, 0.7);
            }
        };

        let leftSh: number, leftEl: number, rightSh: number, rightEl: number;
        let latSpread1 = 0, latSpread2 = 0;

        if (isMoving) {
            const curlL = 0.5 + 0.5 * Math.sin(phase * 1.15);
            const curlR = 0.5 - 0.5 * Math.sin(phase * 1.15);
            leftSh = 0.25 + curlL * 0.25;
            leftEl = 1.25 + curlL * 0.95;
            rightSh = 0.25 + curlR * 0.25;
            rightEl = 1.25 + curlR * 0.95;
            latSpread1 = 0.04;
            latSpread2 = 0.02;
        } else {
            const pressWave = isCel ? 0.5 + 0.5 * Math.sin(t * 9) : 0.45 + 0.45 * Math.sin(t * 2.4);
            leftSh = 2.65 + pressWave * 0.42;
            leftEl = -0.35;
            rightSh = 2.65 + pressWave * 0.42;
            rightEl = -0.35;
            latSpread1 = 0.06;
            latSpread2 = -0.02;
        }

        const hL = rig.limb(0, -0.19, torsoU + 0.12, leftSh, 0.17, leftEl, 0.16, 0.075, 0.065, skin, skin, outline, skin, 0.04, -latSpread1, -latSpread2);
        drawDumbbell(hL.f, hL.l, hL.u, isMoving ? 0.04 : 0.01);

        const hR = rig.limb(0, 0.19, torsoU + 0.12, rightSh, 0.17, rightEl, 0.16, 0.075, 0.065, skin, skin, outline, skin, 0.04, latSpread1, latSpread2);
        drawDumbbell(hR.f, hR.l, hR.u, isMoving ? -0.04 : -0.01);

        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 3D SKATEBOARDER (True 360° Deck + Kickflip Ollie)
    if (kind === 'skateboarder') {
        const crouch = isMoving ? 0.06 + opts.hopZ * 0.14 : 0.03;
        const deckTilt = isMoving ? Math.sin(phase * 0.9) * 0.14 - opts.hopZ * 0.30 : Math.sin(t * 2.5) * 0.04;
        const kickflipSpin = isMoving && opts.hopZ > 0.06 ? opts.hopZ * Math.PI * 2.5 : 0;
        const deckU = 0.15 + (isMoving ? Math.abs(Math.sin(phase * 0.9)) * 0.05 : 0);

        const du1 = Math.sin(deckTilt) * 0.32;
        const du2 = -Math.sin(deckTilt) * 0.32;
        const kickL = Math.sin(kickflipSpin) * 0.09;
        rig.capsule(-0.36, -kickL, deckU + du1 + 0.04, -0.30, -kickL * 0.6, deckU + du1, 0.055, dark, outline, 0.012);
        rig.capsule(-0.30, -kickL * 0.6, deckU + du1, 0.30, kickL * 0.6, deckU + du2, 0.085, seatColor, dark, 0.022);
        rig.capsule(0.30, kickL * 0.6, deckU + du2, 0.36, kickL, deckU + du2 + 0.04, 0.055, dark, outline, 0.012);
        for (const wf of [-0.21, 0.21] as const) {
            const wu = deckU + (wf / 0.32) * (-Math.sin(deckTilt) * 0.32) - 0.055;
            for (const wl of [-0.065, 0.065] as const) {
                rig.sphere(wf, wl, wu, 0.044, 0xfef08a, { width: 0.015, color: outline });
                rig.sphere(wf, wl, wu, 0.015, 0x1e293b, undefined, 0.002);
            }
        }

        const hipU = deckU + 0.30 - crouch;
        const torsoU = hipU + 0.22;
        rig.limb(-0.07, -0.075, hipU, -0.32, 0.18, 0.36, 0.17, 0.068, 0.058, dark, dark, outline, 0xffffff, 0.042);
        rig.limb(0.07, 0.075, hipU, 0.34, 0.18, -0.34, 0.17, 0.068, 0.058, seatColor, seatColor, outline, 0xffffff, 0.042);

        rig.capsule(0, 0, hipU + 0.02, 0.06, 0, torsoU + 0.10, 0.21, seatColor, outline, 0.022);
        drawHumanHead3D(rig, 0.06, 0, torsoU + 0.25, 0.12, skin, hair, seatColor, opts.gender, 'cap');

        const armBal = Math.sin(isMoving ? phase * 0.9 : t * 3.1) * 0.32;
        rig.limb(0.02, -0.12, torsoU + 0.10, -0.7 + armBal, 0.16, -0.25, 0.14, 0.055, 0.045, light, skin, outline, skin, 0.032, -0.07, -0.04);
        rig.limb(0.02, 0.12, torsoU + 0.10, 0.7 + armBal, 0.16, 0.25, 0.14, 0.055, 0.045, light, skin, outline, skin, 0.032, 0.07, 0.04);

        rig.flush();
        return;
    }

    // ------------------------------------------------------------ GYMNAST (360° Somersault Flip + Trailing Rhythmic Ribbon)
    if (kind === 'gymnast') {
        const flipAngle = isCel
            ? opts.celebratePhase * Math.PI * 2
            : opts.hopZ > 0.06
                ? Math.min(1, opts.hopZ / 0.55) * Math.PI * 2
                : 0;
        const pivotU = 0.58;
        const rotFU = (f: number, u: number): [number, number] => {
            if (flipAngle === 0) return [f, u];
            const du = u - pivotU;
            const c = Math.cos(flipAngle), s = Math.sin(flipAngle);
            return [f * c - du * s, pivotU + f * s + du * c];
        };

        const stride = isMoving ? Math.sin(phase * 1.2) * spd : 0;
        const legOff = isCel ? 0.3 : 0;
        const [hfL, huL] = rotFU(0, 0.40);
        const [hfR, huR] = rotFU(0, 0.40);
        rig.limb(hfL, -0.07, huL, flipAngle + stride * 0.45 - legOff, 0.19, 0.15, 0.18, 0.055, 0.045, skin, skin, outline, accent, 0.034);
        rig.limb(hfR, 0.07, huR, flipAngle - stride * 0.45 + legOff, 0.19, -0.1, 0.18, 0.055, 0.045, skin, skin, outline, accent, 0.034);

        const [tf0, tu0] = rotFU(0, 0.40);
        const [tf1, tu1] = rotFU(0.02, 0.68);
        rig.capsule(tf0, 0, tu0, tf1, 0, tu1, 0.18, seatColor, outline, 0.022);

        const [headF, headU] = rotFU(0.02, 0.82);
        drawHumanHead3D(rig, headF, 0, headU, 0.12, skin, hair, seatColor, opts.gender, 'bun');

        const armUp = isCel ? 2.6 : 2.15 + Math.sin(t * 2.5) * 0.25;
        const [afL, auL] = rotFU(0, 0.65);
        const [afR, auR] = rotFU(0, 0.65);
        rig.limb(afL, -0.11, auL, flipAngle + armUp, 0.16, -0.2, 0.14, 0.048, 0.04, skin, skin, outline, accent, 0.03, -0.04, -0.03);
        const rHand = rig.limb(afR, 0.11, auR, flipAngle + armUp, 0.16, -0.2, 0.14, 0.048, 0.04, skin, skin, outline, accent, 0.03, 0.04, 0.03);

        // Trailing gymnastics silk ribbon swirling behind hand (-fwd)
        const wave1 = Math.sin(t * 7 + phase) * 0.14;
        const wave2 = Math.cos(t * 7 + phase) * 0.14;
        rig.capsule(rHand.f, rHand.l, rHand.u, rHand.f - 0.22, rHand.l + wave1, rHand.u - 0.10, 0.028, accent, undefined, 0, -0.004, 0.88);
        rig.capsule(rHand.f - 0.22, rHand.l + wave1, rHand.u - 0.10, rHand.f - 0.42, rHand.l - wave2, rHand.u - 0.22, 0.022, light, undefined, 0, -0.008, 0.72);

        rig.flush();
        return;
    }

    // ------------------------------------------------------------ BREAKDANCER (Strictly Path-Aligned Top-Rock; Spins ONLY on Celebrate)
    if (kind === 'breakdancer') {
        const groove = isMoving ? Math.sin(phase * 1.4) * spd * 0.45 : Math.sin(t * 4.4) * 0.16;
        const freezeInvert = isCel && Math.sin(opts.celebratePhase * Math.PI) > 0.2;
        if (freezeInvert) {
            rig.limb(0, 0, 0.45, 0.05, 0.16, 0.05, 0.16, 0.065, 0.055, light, skin, outline, 0xffffff, 0.04);
            rig.oval(0, 0, 0.56, 0.10, 0.14, 0.14, seatColor, { width: 0.022, color: outline });
            drawHumanHead3D(rig, 0.06, 0, 0.34, 0.11, skin, hair, seatColor, opts.gender, 'cap');
            rig.limb(0, -0.08, 0.70, 2.55, 0.2, -0.4, 0.2, 0.065, 0.055, dark, dark, outline, 0xffffff, 0.042, -0.06, -0.06);
            rig.limb(0, 0.08, 0.70, -2.25, 0.2, 0.4, 0.2, 0.065, 0.055, seatColor, seatColor, outline, 0xffffff, 0.042, 0.06, 0.06);
            rig.flush();
            return;
        }
        const bob = Math.abs(Math.sin(isMoving ? phase * 1.4 : t * 4.4)) * 0.055;
        const hipU = 0.38 + bob;
        const torsoU = hipU + 0.24;
        rig.limb(0, -0.09, hipU, -0.20 + groove, 0.19, 0.22, 0.18, 0.072, 0.062, dark, dark, outline, 0xffffff, 0.045);
        rig.limb(0, 0.09, hipU, 0.20 - groove, 0.19, -0.14, 0.18, 0.072, 0.062, seatColor, seatColor, outline, 0xffffff, 0.045);
        rig.capsule(0, 0, hipU + 0.02, 0.05, 0, torsoU + 0.10, 0.22, seatColor, outline, 0.022);
        drawHumanHead3D(rig, 0.05, 0, torsoU + 0.26, 0.12, skin, hair, seatColor, opts.gender, 'cap');
        rig.limb(0.02, -0.12, torsoU + 0.1, -0.45 + groove, 0.16, 0.55, 0.14, 0.055, 0.045, light, skin, outline, skin, 0.034, -0.05, -0.03);
        rig.limb(0.02, 0.12, torsoU + 0.1, 0.45 + groove, 0.16, -0.55, 0.14, 0.055, 0.045, light, skin, outline, skin, 0.034, 0.05, 0.03);
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ Remaining 6 Specialist Humans (Strictly 360° Path-Aligned)
    const stride = isMoving ? Math.sin(phase * 1.35) * spd : 0;
    const idlePulse = Math.sin(t * 2.8);

    const leanFwd = kind === 'sprinter' ? 0.26 : kind === 'ninja' ? 0.24 : kind === 'climber' ? 0.14 : 0.03;
    // Belly dancer stays strictly path-aligned while idle & moving; gentle hip wave only
    const swayLat = kind === 'belly_dancer' ? Math.sin(isMoving ? phase * 1.2 : t * 3.8) * 0.045 : 0;
    const crouchU = kind === 'wrestler' || kind === 'ninja' ? 0.07 : kind === 'climber' ? Math.max(0, 0.08 - opts.hopZ * 0.14) : 0;
    const bob = isMoving
        ? Math.abs(Math.sin(phase * 1.35)) * (kind === 'climber' ? 0.11 : 0.055)
        : Math.sin(t * 2.6) * 0.018;

    const hipU = 0.40 - crouchU + bob;
    const torsoH = 0.28 - crouchU * 0.35;
    const torsoTopU = hipU + torsoH;
    const shoulderF = leanFwd * 0.56;
    const headF = shoulderF + leanFwd * 0.38;
    const headU = torsoTopU + 0.13;

    const legStrideScale = kind === 'sprinter' || kind === 'ninja' ? 0.74 : kind === 'model' ? 0.52 : 0.45;
    const kneeFlex = kind === 'wrestler' || kind === 'ninja' ? -0.34 : -0.14;
    const legCol = kind === 'belly_dancer' ? mix(seatColor, 0xfef08a, 0.35) : dark;
    const legW = kind === 'wrestler' ? 0.082 : kind === 'model' ? 0.05 : 0.064;

    rig.limb(
        0,
        -0.085 + swayLat * 0.5,
        hipU,
        stride * legStrideScale,
        0.19,
        kneeFlex - Math.max(0, stride) * 0.32,
        0.18,
        legW,
        legW * 0.84,
        legCol,
        kind === 'belly_dancer' ? skin : shade(legCol, 0.8),
        outline,
        kind === 'model' ? accent : 0x1e293b,
        0.036,
    );
    rig.limb(
        0,
        0.085 + swayLat * 0.5,
        hipU,
        -stride * legStrideScale,
        0.19,
        kneeFlex - Math.max(0, -stride) * 0.32,
        0.18,
        legW,
        legW * 0.84,
        seatColor,
        kind === 'belly_dancer' ? skin : dark,
        outline,
        kind === 'model' ? accent : 0x1e293b,
        0.036,
    );

    const wLat = kind === 'wrestler' ? 0.17 : kind === 'model' ? 0.11 : 0.135;
    rig.capsule(0, swayLat, hipU + 0.04, shoulderF, swayLat, torsoTopU - 0.03, wLat * 1.4, seatColor, outline, 0.022);
    rig.oval(shoulderF, swayLat, torsoTopU - 0.05, 0.09, wLat, 0.09, seatColor, { width: 0.018, color: outline }, 0.002);

    // Backpacks / katana scabbard / trailing veils rendered cleanly when walking North (-fwd)
    if (kind === 'ninja') {
        // Back katana blade + scabbard diagonally across back (-fwd)
        rig.capsule(shoulderF - 0.09, -0.09, torsoTopU + 0.12, -0.10, 0.09, hipU + 0.02, 0.032, 0x0f172a, 0x94a3b8, 0.01, rig.isBackFacing ? 0.012 : -0.01);
        rig.sphere(shoulderF - 0.10, -0.10, torsoTopU + 0.14, 0.028, 0xfacc15, outline ? { width: 0.01, color: outline } : undefined, rig.isBackFacing ? 0.014 : -0.008);
    } else if (kind === 'climber') {
        // Climbing backpack on back (-fwd)
        rig.oval(shoulderF - 0.12, 0, (hipU + torsoTopU) * 0.52, 0.09, 0.11, 0.13, dark, { width: 0.018, color: outline }, rig.isBackFacing ? 0.012 : -0.01);
        // Grappling rope extending forward along +fwd when leaping!
        if (isMoving || opts.hopZ > 0.08) {
            rig.capsule(shoulderF + 0.12, 0.10, torsoTopU + 0.06, shoulderF + 0.45, 0.06, torsoTopU + 0.36, 0.02, 0xfde047, 0x78350f, 0.008, 0.01);
        }
    } else if (kind === 'belly_dancer') {
        rig.oval(0.01, swayLat, hipU - 0.01, 0.11, 0.16, 0.055, 0xfacc15, { width: 0.015, color: 0x92400e }, 0.004);
        rig.capsule(shoulderF - 0.08, swayLat - 0.08, torsoTopU - 0.05, -0.26, swayLat - 0.14 - swayLat * 0.5, hipU - 0.16, 0.14, accent, undefined, 0, rig.isBackFacing ? 0.01 : -0.01, 0.76);
    } else if (kind === 'wrestler') {
        rig.oval(0.02, swayLat, hipU + 0.04, 0.11, 0.14, 0.065, 0xfacc15, { width: 0.015, color: 0x78350f }, 0.004);
    } else if (kind === 'model') {
        rig.capsule(shoulderF + 0.04, swayLat + 0.08, torsoTopU - 0.04, -0.22, swayLat + 0.13, hipU - 0.08, 0.065, accent, undefined, 0, rig.isBackFacing ? 0.01 : -0.005);
    } else if (kind === 'sprinter' && isMoving) {
        // Motion speed streaks strictly behind sprinter (-fwd)
        rig.capsule(-0.18, -0.09, hipU + 0.08, -0.44, -0.09, hipU + 0.06, 0.026, light, undefined, 0, -0.01, 0.55);
        rig.capsule(-0.18, 0.09, torsoTopU - 0.04, -0.46, 0.09, torsoTopU - 0.06, 0.026, light, undefined, 0, -0.01, 0.55);
    }

    const headStyle =
        kind === 'ninja'
            ? 'hood'
            : kind === 'belly_dancer' || kind === 'model'
                ? 'ponytail'
                : kind === 'sprinter' || kind === 'climber'
                    ? 'headband'
                    : 'short';
    drawHumanHead3D(rig, headF, swayLat, headU, 0.118, skin, hair, seatColor, opts.gender, headStyle);

    const armW = kind === 'wrestler' ? 0.072 : 0.05;
    let shL = -stride * 0.55;
    let shR = stride * 0.55;
    let elL = 0.45;
    let elR = 0.45;
    let armSpread = 0.02;

    if (kind === 'belly_dancer') {
        const wv = Math.sin(isMoving ? phase * 1.2 : t * 3.8);
        shL = 1.45 + wv * 0.35;
        elL = 0.55 + wv * 0.25;
        shR = 1.45 - wv * 0.35;
        elR = 0.55 - wv * 0.25;
        armSpread = 0.09;
    } else if (kind === 'climber') {
        const reach = isMoving ? Math.sin(phase * 1.6) * 0.6 : Math.sin(t * 3.5) * 0.25;
        shL = 2.35 + reach;
        elL = 0.35;
        shR = 2.35 - reach;
        elR = 0.35;
        armSpread = 0.05;
    } else if (kind === 'model') {
        shL = -stride * 0.35;
        elL = isMoving ? 0.2 : 1.15;
        shR = stride * 0.35;
        elR = isCel ? 1.8 : 0.25;
        armSpread = 0.04;
    } else if (kind === 'wrestler') {
        const grap = isCel ? 2.2 : 0.9 + idlePulse * 0.15;
        shL = grap;
        elL = 0.65;
        shR = grap;
        elR = 0.65;
        armSpread = 0.06;
    } else if (kind === 'ninja') {
        if (isCel) {
            shL = 1.9; elL = -0.15;
            shR = -1.2; elR = 0.7;
        } else {
            shL = -0.95 - stride * 0.3;
            elL = -0.35;
            shR = -0.75 + stride * 0.3;
            elR = -0.35;
        }
        armSpread = 0.04;
    } else if (kind === 'sprinter') {
        shL = 0.45 - stride * 0.85;
        elL = 1.15;
        shR = 0.45 + stride * 0.85;
        elR = 1.15;
    }

    rig.limb(shoulderF, swayLat - wLat * 0.92, torsoTopU - 0.04, shL, 0.15, elL, 0.14, armW, armW * 0.82, light, skin, outline, skin, 0.032, -armSpread, -armSpread * 0.5);
    rig.limb(shoulderF, swayLat + wLat * 0.92, torsoTopU - 0.04, shR, 0.15, elR, 0.14, armW, armW * 0.82, light, skin, outline, skin, 0.032, armSpread, armSpread * 0.5);

    rig.flush();
}

// ---------------------------------------------------------------- Articulated 360° 3D Wild Animals (10)

function drawAnimalToken(g: GraphicsLike, kind: AnimalTokenKind, seatColor: number, opts: TokenRenderOpts) {
    const rig = createRig3D(g, opts.facingRad);
    const isMoving = opts.speedNorm > 0.05;
    const isCel = opts.animState === 'celebrate';
    const spd = Math.min(1, opts.speedNorm);
    const phase = opts.travelPhase;
    const t = opts.timeSec;
    const outline = 0x1e293b;

    // ------------------------------------------------------------ 1. KING COBRA (True Horizontal S-Wave Slither + Hood Back Spectacles)
    if (kind === 'cobra') {
        const coat = mix(0x7c2d12, seatColor, 0.38);
        const belly = mix(0xfde047, seatColor, 0.2);
        const slitherFreq = isMoving ? phase * 2.2 : t * 2.6;
        const slitherAmp = isMoving ? 0.17 * spd : 0.045;
        const stretchBack = isMoving ? 0.44 : 0.28;
        const hoodRise = isMoving ? 0.34 : 0.58;

        const segPts: [number, number, number][] = [];
        const segCount = 11;
        for (let i = 0; i < segCount; i++) {
            const frac = i / (segCount - 1);
            const sf = -stretchBack + frac * (stretchBack + 0.08);
            const sl = Math.sin(slitherFreq - frac * 5.6) * slitherAmp * (1 - frac * 0.45);
            const groundRipple = isMoving ? Math.sin(slitherFreq * 1.4 - frac * 6.0) * 0.025 * (1 - frac) : 0;
            const su = 0.07 - groundRipple + Math.pow(frac, isMoving ? 2.4 : 1.65) * hoodRise;
            segPts.push([sf, sl, su]);
        }
        for (let i = 0; i < segPts.length - 1; i++) {
            const pA = segPts[i], pB = segPts[i + 1];
            const w = 0.048 + (i / segPts.length) * 0.082;
            rig.capsule(pA[0], pA[1], pA[2], pB[0], pB[1], pB[2], w, i % 2 === 0 ? coat : shade(coat, 0.78), outline, 0.025);
        }

        const top = segPts[segPts.length - 1];
        const hoodSway = Math.sin(isMoving ? phase * 1.4 : t * 3.4) * (isCel ? 0.1 : 0.05);
        const hf = top[0] + 0.02;
        const hl = top[1] + hoodSway;
        const hu = top[2] + 0.10 + (isCel ? Math.abs(Math.sin(t * 7)) * 0.08 : 0);

        rig.oval(hf, hl, hu - 0.06, 0.075, isMoving ? 0.18 : 0.21, isMoving ? 0.2 : 0.24, coat, { width: 0.024, color: outline });
        rig.frontOval(hf + 0.035, hl, hu - 0.07, 0.04, 0.11, isMoving ? 0.15 : 0.18, belly, undefined, 0.004);
        // Spectacle marks on hood BACK (-fwd) rendered clearly when walking away North!
        rig.sphere(hf - 0.055, hl - 0.065, hu - 0.06, 0.028, 0xfef08a, { width: 0.014, color: 0x0f172a }, rig.isBackFacing ? 0.014 : -0.004);
        rig.sphere(hf - 0.055, hl + 0.065, hu - 0.06, 0.028, 0xfef08a, { width: 0.014, color: 0x0f172a }, rig.isBackFacing ? 0.014 : -0.004);

        // Cobra head extending forward (+fwd) — eyes & tongue culled when walking North
        rig.capsule(hf + 0.02, hl, hu + 0.09, hf + 0.16, hl, hu + 0.09, 0.15, coat, outline, 0.022, 0.004);
        rig.frontSphere(hf + 0.15, hl - 0.05, hu + 0.12, 0.024, 0xfef08a, { width: 0.01, color: 0x0f172a }, 0.012);
        rig.frontSphere(hf + 0.15, hl + 0.05, hu + 0.12, 0.024, 0xfef08a, { width: 0.01, color: 0x0f172a }, 0.012);
        if (!rig.isBackFacing && Math.sin(t * 14) > -0.2) {
            const tf = hf + 0.21;
            const tu = hu + 0.09;
            const tLen = 0.09 + 0.04 * Math.sin(t * 28);
            rig.capsule(tf, hl, tu, tf + tLen, hl, tu - 0.01, 0.018, 0xef4444, undefined, 0, 0.01);
            rig.capsule(tf + tLen, hl, tu - 0.01, tf + tLen + 0.045, hl - 0.03, tu + 0.02, 0.013, 0xef4444, undefined, 0, 0.01);
            rig.capsule(tf + tLen, hl, tu - 0.01, tf + tLen + 0.045, hl + 0.03, tu - 0.03, 0.013, 0xef4444, undefined, 0, 0.01);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 2. GOLDEN EAGLE & FIGHTING ROOSTER
    if (kind === 'eagle' || kind === 'rooster') {
        const isEagle = kind === 'eagle';
        const bodyCol = isEagle ? mix(0x78350f, seatColor, 0.28) : mix(0xdc2626, seatColor, 0.35);
        const wingCol = isEagle ? mix(0x92400e, seatColor, 0.25) : mix(0xf59e0b, seatColor, 0.35);
        const headCol = isEagle ? 0xf8fafc : mix(0xfef3c7, seatColor, 0.25);

        const flapFreq = isMoving ? phase * 1.65 : t * (isCel ? 11 : 4.2);
        const strut = isMoving ? Math.sin(phase * 1.45) * spd : 0;
        const bob = isMoving ? Math.abs(Math.sin(phase * 1.45)) * 0.06 : Math.sin(t * 2.5) * 0.02;
        const bodyU = (isEagle ? 0.62 : 0.46) + bob;

        if (isEagle) {
            const talonSwing = isMoving ? -0.45 : Math.sin(t * 2) * 0.1;
            rig.limb(-0.02, -0.065, bodyU - 0.12, talonSwing, 0.14, 0.25, 0.11, 0.04, 0.03, 0xfacc15, 0xf59e0b, outline, 0x0f172a, 0.026);
            rig.limb(-0.02, 0.065, bodyU - 0.12, talonSwing, 0.14, 0.25, 0.11, 0.04, 0.03, 0xfacc15, 0xf59e0b, outline, 0x0f172a, 0.026);
        } else {
            rig.limb(0, -0.065, bodyU - 0.10, strut * 0.55, 0.15, -0.22, 0.14, 0.038, 0.028, 0xf59e0b, 0xfacc15, outline, 0xf59e0b, 0.032);
            rig.limb(0, 0.065, bodyU - 0.10, -strut * 0.55, 0.15, -0.22, 0.14, 0.038, 0.028, 0xd97706, 0xfacc15, outline, 0xf59e0b, 0.032);
        }

        const tailPlumes = isEagle ? 5 : 6;
        for (let k = 0; k < tailPlumes; k++) {
            const frac = k / (tailPlumes - 1) - 0.5;
            const tLen = isEagle ? 0.28 : 0.34;
            const tf = -0.14 - Math.cos(frac * 0.8) * tLen;
            const tl = frac * (isEagle ? 0.22 : 0.26);
            const tu = bodyU + (isEagle ? 0.06 : 0.14) + Math.sin(flapFreq) * 0.04;
            const pCol = isEagle ? (k % 2 ? 0xf8fafc : bodyCol) : (k % 2 ? 0x0f172a : seatColor);
            rig.capsule(-0.10, tl * 0.2, bodyU, tf, tl, tu, 0.055, pCol, outline, 0.012, rig.isBackFacing ? 0.008 : 0);
        }

        const drawFeatheredWing = (sideSign: -1 | 1, phaseOffset: number, col: number) => {
            const flapVal = Math.sin(flapFreq + phaseOffset) * (isMoving || isCel ? 0.72 : 0.22);
            const plumeCount = 5;
            for (let i = 0; i < plumeCount; i++) {
                const frac = i / (plumeCount - 1);
                const pLen = 0.38 - frac * 0.13;
                const wl = sideSign * (0.10 + Math.cos(flapVal) * pLen);
                const wf = 0.06 - frac * 0.16;
                const wu = bodyU + 0.06 + Math.sin(flapVal) * pLen - frac * 0.06;
                rig.capsule(0.02, sideSign * 0.09, bodyU + 0.05, wf, wl, wu, 0.064, i === 0 ? shade(col, 0.75) : col, outline, 0.012);
            }
        };
        drawFeatheredWing(-1, 0.35, wingCol);
        drawFeatheredWing(1, 0, wingCol);

        // Oriented torso along +fwd
        rig.capsule(-0.10, 0, bodyU, 0.10, 0, bodyU + 0.04, 0.24, bodyCol, outline, 0.022);

        const headBob = Math.sin(flapFreq * 2) * 0.025;
        const hf = 0.16;
        const hu = bodyU + 0.15 - headBob;
        rig.sphere(hf, 0, hu, 0.105, headCol, { width: 0.02, color: outline }, 0.004);
        if (!isEagle) {
            for (let c = 0; c < 3; c++) {
                rig.sphere(hf - 0.04 + c * 0.045, 0, hu + 0.105 - Math.abs(c - 1) * 0.01, 0.036, 0xef4444, undefined, 0.006);
            }
            rig.frontOval(hf + 0.06, 0, hu - 0.085, 0.03, 0.025, 0.045, 0xdc2626, undefined, 0.006);
        }
        rig.capsule(hf + 0.07, 0, hu, hf + 0.22, 0, hu - 0.025, 0.05, 0xfacc15, outline, 0.012, rig.isBackFacing ? -0.008 : 0.01);
        rig.frontSphere(hf + 0.06, -0.075, hu + 0.02, 0.022, 0x0f172a, undefined, 0.012);
        rig.frontSphere(hf + 0.06, 0.075, hu + 0.02, 0.022, 0x0f172a, undefined, 0.012);

        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 3. TREE FROG (Oriented Body + Parabolic Launch + Vocal Sac)
    if (kind === 'frog') {
        const frogGreen = mix(0x22c55e, seatColor, 0.24);
        const belly = 0xd9f99d;
        const leapExtend = isMoving ? Math.min(1, opts.hopZ * 1.7 + Math.max(0, Math.sin(phase * 1.4)) * 0.7) : (isCel ? Math.abs(Math.sin(t * 7)) * 0.7 : 0);
        const bodyU = 0.24 + leapExtend * 0.14;

        const h1 = -0.45 - leapExtend * 0.8;
        const h2 = 1.55 - leapExtend * 1.35;
        rig.limb(-0.08, -0.10, bodyU - 0.05, h1, 0.16, h2, 0.15, 0.065, 0.048, shade(frogGreen, 0.75), frogGreen, outline, belly, 0.036);
        rig.limb(-0.08, 0.10, bodyU - 0.05, h1 * 0.92, 0.16, h2 * 0.92, 0.15, 0.065, 0.048, frogGreen, frogGreen, outline, belly, 0.036);

        rig.capsule(-0.10, 0, bodyU - 0.02, 0.11, 0, bodyU + 0.04, 0.26, frogGreen, outline, 0.022);
        const sacPulse = 0.045 + Math.max(0, Math.sin(t * 4.5)) * (isCel ? 0.08 : 0.05);
        rig.frontSphere(0.16, 0, bodyU - 0.04, sacPulse, belly, { width: 0.014, color: outline }, 0.008);

        rig.limb(0.11, -0.09, bodyU - 0.04, 0.35 + leapExtend * 0.4, 0.12, -0.25, 0.11, 0.045, 0.036, frogGreen, belly, outline, belly, 0.03);
        rig.limb(0.11, 0.09, bodyU - 0.04, 0.35 + leapExtend * 0.4, 0.12, -0.25, 0.11, 0.045, 0.036, frogGreen, belly, outline, belly, 0.03);

        for (const el of [-0.07, 0.07] as const) {
            rig.sphere(0.12, el, bodyU + 0.11, 0.056, 0xfef08a, { width: 0.016, color: outline }, 0.006);
            rig.frontSphere(0.155, el, bodyU + 0.11, 0.026, 0x0f172a, undefined, 0.014);
        }
        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 4. RED KANGAROO (3-Joint Bounds + Balancing Tail + Boxing Forepaws)
    if (kind === 'kangaroo') {
        const fur = mix(0xc2410c, seatColor, 0.26);
        const belly = 0xfef3c7;
        const bound = isMoving ? Math.sin(phase * 1.35) * spd : 0;
        const bob = isMoving ? Math.abs(Math.sin(phase * 1.35)) * 0.14 : (isCel ? Math.abs(Math.sin(t * 6)) * 0.1 : Math.sin(t * 2.5) * 0.02);
        const hipU = 0.38 + bob;
        const pitch = -0.18 + bound * 0.14;

        rig.capsule(-0.08, 0, hipU - 0.04, -0.28, 0, hipU - 0.11, 0.07, shade(fur, 0.8), outline, 0.022, rig.isBackFacing ? 0.012 : 0);
        rig.capsule(-0.28, 0, hipU - 0.11, -0.45, 0, hipU + 0.04 + bound * 0.08, 0.055, shade(fur, 0.8), outline, 0.02, rig.isBackFacing ? 0.014 : 0);

        rig.leg3(-0.04, -0.075, hipU - 0.04, bound, false, true, 0.16, 0.15, 0.12, 0.08, 0.05, shade(fur, 0.76), belly, 0x78350f, outline);
        rig.leg3(-0.04, 0.075, hipU - 0.04, bound * 0.92, false, true, 0.16, 0.15, 0.12, 0.08, 0.05, fur, belly, 0x78350f, outline);

        const shF = 0.12 + pitch * 0.12;
        const shU = hipU + 0.26;
        rig.capsule(0, 0, hipU, shF, 0, shU, 0.18, fur, outline, 0.024);
        rig.frontOval(shF * 0.65 + 0.06, 0, (hipU + shU) * 0.5, 0.06, 0.075, 0.11, belly, undefined, 0.004);

        rig.limb(shF + 0.04, -0.075, shU - 0.05, 0.65 + Math.sin(t * 5) * 0.15, 0.1, -0.9, 0.09, 0.042, 0.032, fur, belly, outline, 0x78350f, 0.025);
        rig.limb(shF + 0.04, 0.075, shU - 0.05, 0.65 - Math.sin(t * 5) * 0.15, 0.1, -0.9, 0.09, 0.042, 0.032, fur, belly, outline, 0x78350f, 0.025);

        const hf = shF + 0.09;
        const hu = shU + 0.11;
        rig.capsule(hf - 0.03, -0.045, hu + 0.04, hf - 0.06, -0.06, hu + 0.22, 0.044, fur, outline, 0.015);
        rig.capsule(hf - 0.03, 0.045, hu + 0.04, hf - 0.06, 0.06, hu + 0.22, 0.044, fur, outline, 0.015);
        rig.capsule(hf, 0, hu, hf + 0.13, 0, hu - 0.02, 0.125, fur, outline, 0.02, 0.004);
        rig.frontSphere(hf + 0.08, -0.055, hu + 0.02, 0.02, 0x0f172a, undefined, 0.01);
        rig.frontSphere(hf + 0.08, 0.055, hu + 0.02, 0.02, 0x0f172a, undefined, 0.01);

        rig.flush();
        return;
    }

    // ------------------------------------------------------------ 5. QUADRUPEDS (360° Oriented Spine Capsules: Lion, Elephant, Horse, Wolf, Gorilla)
    const isEleph = kind === 'elephant';
    const isHorse = kind === 'horse';
    const isLion = kind === 'lion';
    const isWolf = kind === 'wolf';
    const isGorilla = kind === 'gorilla';

    const coat =
        kind === 'lion' ? mix(0xd97706, seatColor, 0.25) :
        kind === 'elephant' ? mix(0x94a3b8, seatColor, 0.22) :
        kind === 'horse' ? mix(0x92400e, seatColor, 0.24) :
        kind === 'wolf' ? mix(0x64748b, seatColor, 0.22) :
        mix(0x334155, seatColor, 0.22);
    const under =
        kind === 'lion' ? 0xfde68a :
        kind === 'elephant' ? 0xcbd5e1 :
        kind === 'horse' ? 0x451a03 :
        kind === 'wolf' ? 0xe2e8f0 :
        0x94a3b8;
    const hoofCol = isHorse || isEleph ? 0x1e293b : 0x0f172a;

    const gFreq = isMoving ? phase * 1.45 : 0;
    const fL = isMoving ? Math.sin(gFreq) * spd : 0;
    const rR = isMoving ? Math.sin(gFreq + (isHorse ? 0.55 : 0.15)) * spd : 0;
    const fR = isMoving ? Math.sin(gFreq + Math.PI) * spd : 0;
    const rL = isMoving ? Math.sin(gFreq + Math.PI + (isHorse ? 0.55 : 0.15)) * spd : 0;
    const bodyBob = isMoving ? Math.abs(Math.sin(gFreq)) * 0.055 : (isCel ? Math.abs(Math.sin(t * 7)) * 0.06 : Math.sin(t * 2.2) * 0.015);
    const bodyPitch = isMoving ? Math.cos(gFreq) * 0.04 : (isCel ? -0.14 : 0);

    const torsoU = (isEleph ? 0.50 : isHorse ? 0.50 : 0.44) + bodyBob;
    const rearF = -(isEleph ? 0.19 : 0.20);
    const frontF = isEleph ? 0.18 : 0.19;
    const legLat = isEleph ? 0.11 : 0.085;
    const legW = isEleph ? 0.088 : isGorilla ? 0.08 : 0.054;
    const segL = isEleph ? 0.15 : isHorse ? 0.155 : 0.135;

    // 4 articulated 3-joint legs separated laterally
    rig.leg3(rearF, -legLat, torsoU - 0.08 - bodyPitch * 0.2, rL, false, isHorse, segL, segL, segL * 0.72, legW, legW * 0.78, shade(coat, 0.8), shade(under, 0.8), hoofCol, outline);
    rig.leg3(frontF, -legLat, torsoU - 0.08 + bodyPitch * 0.2, fL, true, isHorse, segL, segL, segL * 0.72, legW, legW * 0.78, shade(coat, 0.8), shade(under, 0.8), hoofCol, outline);
    rig.leg3(rearF, legLat, torsoU - 0.08 - bodyPitch * 0.2, rR, false, isHorse, segL, segL, segL * 0.72, legW, legW * 0.78, coat, under, hoofCol, outline);
    rig.leg3(frontF, legLat, torsoU - 0.08 + bodyPitch * 0.2, fR, true, isHorse, segL, segL, segL * 0.72, legW, legW * 0.78, coat, under, hoofCol, outline);

    // Swishing tail at -fwd (with higher depth when walking North so tail draws over hindquarters naturally!)
    if (!isGorilla) {
        const tailWave = Math.sin(t * 4 + phase) * 0.06;
        const tfEnd = rearF - (isHorse ? 0.24 : 0.22);
        const tuEnd = torsoU - (isHorse ? 0.14 : 0.06);
        rig.capsule(rearF - 0.05, 0, torsoU + 0.02, tfEnd, tailWave, tuEnd, isHorse ? 0.06 : 0.036, isLion ? coat : isHorse ? under : coat, outline, 0.012, rig.isBackFacing ? 0.012 : 0);
        if (isLion) rig.sphere(tfEnd, tailWave, tuEnd, 0.045, 0x78350f, undefined, rig.isBackFacing ? 0.014 : 0.002);
    }

    // True 360° oriented spine capsule for all quadrupeds so torso length rotates cleanly toward path!
    if (isGorilla) {
        rig.capsule(rearF - 0.02, 0, torsoU - 0.03, frontF + 0.04, 0, torsoU + 0.07, 0.26, coat, outline, 0.024);
        // Silver-grey saddle back patch visible from behind/top when walking North
        rig.capsule(rearF + 0.02, 0, torsoU + 0.08, frontF - 0.04, 0, torsoU + 0.13, 0.16, under, undefined, 0, rig.isBackFacing ? 0.008 : 0.004);
    } else {
        rig.capsule(rearF, 0, torsoU - 0.03, frontF, 0, torsoU, isEleph ? 0.30 : 0.23, coat, outline, 0.024);
        if (isEleph) {
            rig.disc3(0, 0, torsoU + 0.14, 0.16, 0.15, seatColor, { width: 0.02, color: 0xfacc15 }, 0.004);
        }
    }

    if (isGorilla && isCel) {
        const beat = Math.sin(t * 16) * 0.35;
        rig.limb(frontF + 0.04, -0.11, torsoU + 0.06, 0.7 - beat, 0.14, 1.2, 0.12, 0.07, 0.06, coat, coat, outline, 0x0f172a, 0.038);
        rig.limb(frontF + 0.04, 0.11, torsoU + 0.06, 0.7 + beat, 0.14, 1.2, 0.12, 0.07, 0.06, coat, coat, outline, 0x0f172a, 0.038);
    }

    // Head strictly ahead (+fwd); face/eyes/snout details cull cleanly when walking North (`isBackFacing`)
    const hf = frontF + (isHorse ? 0.15 : isEleph ? 0.12 : 0.11);
    const hu = torsoU + (isHorse ? 0.24 : isGorilla ? 0.18 : 0.15) + bodyPitch * 0.3;

    if (isLion) {
        for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2;
            rig.sphere(hf - 0.03, Math.cos(ang) * 0.105, hu + Math.sin(ang) * 0.105, 0.068, 0x78350f);
        }
        rig.sphere(hf + 0.04, 0, hu, 0.11, coat, { width: 0.02, color: outline }, 0.004);
        rig.frontOval(hf + 0.13, 0, hu - 0.03, 0.055, 0.055, 0.04, under, undefined, 0.008);
        rig.frontSphere(hf + 0.11, -0.05, hu + 0.03, 0.02, 0x0f172a, undefined, 0.012);
        rig.frontSphere(hf + 0.11, 0.05, hu + 0.03, 0.02, 0x0f172a, undefined, 0.012);
    } else if (isEleph) {
        const earFlap = Math.sin(t * 4.5 + phase) * 0.03;
        rig.oval(hf - 0.04, -0.14 - earFlap, hu, 0.045, 0.105, 0.135, shade(coat, 0.85), { width: 0.02, color: outline });
        rig.oval(hf - 0.04, 0.14 + earFlap, hu, 0.045, 0.105, 0.135, shade(coat, 0.85), { width: 0.02, color: outline });
        rig.sphere(hf + 0.05, 0, hu + 0.02, 0.13, coat, { width: 0.022, color: outline }, 0.004);
        const trunkLift = isCel ? 0.25 : Math.sin(t * 3 + phase) * 0.08;
        rig.capsule(hf + 0.13, 0, hu - 0.02, hf + 0.26, 0, hu - 0.12 + trunkLift, 0.068, coat, outline, 0.016, 0.008);
        rig.capsule(hf + 0.26, 0, hu - 0.12 + trunkLift, hf + 0.22, 0, hu - 0.27 + trunkLift * 1.4, 0.054, coat, outline, 0.014, 0.008);
        rig.frontCapsule(hf + 0.10, -0.06, hu - 0.06, hf + 0.24, -0.075, hu - 0.03, 0.032, 0xfefce8, outline, 0.01, 0.01);
        rig.frontCapsule(hf + 0.10, 0.06, hu - 0.06, hf + 0.24, 0.075, hu - 0.03, 0.032, 0xfefce8, outline, 0.01, 0.01);
        rig.frontSphere(hf + 0.12, -0.065, hu + 0.04, 0.022, 0x0f172a, undefined, 0.014);
        rig.frontSphere(hf + 0.12, 0.065, hu + 0.04, 0.022, 0x0f172a, undefined, 0.014);
    } else if (isHorse) {
        rig.capsule(frontF, 0, torsoU + 0.02, hf - 0.02, 0, hu - 0.04, 0.15, coat, outline, 0.02);
        // Flowing equine mane ridge along back of neck (-fwd) visible cleanly from behind
        rig.capsule(frontF - 0.06, 0, torsoU + 0.06, hf - 0.09, 0, hu + 0.04, 0.072, under, outline, 0.01, rig.isBackFacing ? 0.012 : 0.002);
        rig.capsule(hf - 0.04, -0.045, hu + 0.05, hf - 0.07, -0.055, hu + 0.17, 0.038, coat, outline, 0.01);
        rig.capsule(hf - 0.04, 0.045, hu + 0.05, hf - 0.07, 0.055, hu + 0.17, 0.038, coat, outline, 0.01);
        rig.capsule(hf, 0, hu, hf + 0.14, 0, hu - 0.02, 0.12, coat, outline, 0.018, 0.005);
        rig.frontSphere(hf + 0.09, -0.05, hu + 0.02, 0.02, 0x0f172a, undefined, 0.012);
        rig.frontSphere(hf + 0.09, 0.05, hu + 0.02, 0.02, 0x0f172a, undefined, 0.012);
    } else if (isWolf) {
        const howlLift = isCel ? 0.14 : 0;
        rig.capsule(hf - 0.03, -0.05, hu + 0.05 + howlLift, hf - 0.06, -0.065, hu + 0.18 + howlLift, 0.038, coat, outline, 0.01);
        rig.capsule(hf - 0.03, 0.05, hu + 0.05 + howlLift, hf - 0.06, 0.065, hu + 0.18 + howlLift, 0.038, coat, outline, 0.01);
        rig.capsule(hf, 0, hu + howlLift, hf + 0.09, 0, hu + howlLift, 0.14, coat, outline, 0.018, 0.004);
        rig.capsule(hf + 0.09, 0, hu - 0.01 + howlLift, hf + 0.22, 0, hu - 0.02 + howlLift * 1.4, 0.068, under, outline, 0.014, rig.isBackFacing ? -0.006 : 0.008);
        rig.frontSphere(hf + 0.09, -0.055, hu + 0.02 + howlLift, 0.022, 0xfacc15, undefined, 0.012);
        rig.frontSphere(hf + 0.09, 0.055, hu + 0.02 + howlLift, 0.022, 0xfacc15, undefined, 0.012);
    } else {
        rig.sphere(hf - 0.01, 0, hu + 0.06, 0.072, coat);
        rig.sphere(hf + 0.02, 0, hu, 0.115, coat, { width: 0.02, color: outline }, 0.004);
        rig.frontOval(hf + 0.08, 0, hu - 0.02, 0.055, 0.07, 0.058, 0x475569, undefined, 0.008);
        rig.frontSphere(hf + 0.10, -0.045, hu + 0.02, 0.02, 0x0f172a, undefined, 0.012);
        rig.frontSphere(hf + 0.10, 0.045, hu + 0.02, 0.02, 0x0f172a, undefined, 0.012);
    }

    rig.flush();
}

export interface CrowdedSquareTokenInput {
    seat: number;
    tok: number;
    movable: boolean;
}

export interface CrowdedSquareSlotResult {
    collapsed: boolean;
    badgeCount: number;
    dxScreen: number;
    dyScreen: number;
    worldOffX: number;
    worldOffY: number;
    scale: number;
    slotIdx: number;
}

/**
 * Resolves screen-aligned staggered X/Y offsets, scales, and overcrowded multi-seat
 * `"×N"` badge collapsing so front tokens never column-occlude back tokens at any camera yaw.
 */
export function computeCrowdedSquareSlots(
    items: readonly CrowdedSquareTokenInput[],
    activeSeat: number,
    yawDeg: number,
): CrowdedSquareSlotResult[] {
    const n = items.length;
    if (n === 0) return [];
    if (n === 1) {
        return [{
            collapsed: false,
            badgeCount: 1,
            dxScreen: 0,
            dyScreen: 0,
            worldOffX: 0,
            worldOffY: 0,
            scale: 1,
            slotIdx: 0,
        }];
    }

    const distinctSeats = new Set<number>();
    const seatIndices = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
        const s = items[i].seat;
        distinctSeats.add(s);
        const list = seatIndices.get(s) || [];
        list.push(i);
        seatIndices.set(s, list);
    }

    // Overcrowded multi-seat tile (>= 4 total settled pawns across >= 2 seats):
    // collapse each seat's settled pawns into 1 representative + "×N" badge (preferring movable pawn).
    const overcrowdCollapse = n >= 4 && distinctSeats.size >= 2;
    const collapsed = new Array<boolean>(n).fill(false);
    const badgeCount = new Array<number>(n).fill(1);
    const visibleIndices: number[] = [];

    if (overcrowdCollapse) {
        for (const [, idxs] of seatIndices.entries()) {
            let rep = idxs[0];
            for (const idx of idxs) {
                const curBest = items[rep];
                const cand = items[idx];
                const curMov = curBest.seat === activeSeat && curBest.movable ? 1 : 0;
                const candMov = cand.seat === activeSeat && cand.movable ? 1 : 0;
                if (candMov > curMov || (candMov === curMov && cand.tok < curBest.tok)) {
                    rep = idx;
                }
            }
            badgeCount[rep] = idxs.length;
            visibleIndices.push(rep);
            for (const idx of idxs) {
                if (idx !== rep) {
                    collapsed[idx] = true;
                    badgeCount[idx] = 0;
                }
            }
        }
    } else {
        for (let i = 0; i < n; i++) visibleIndices.push(i);
    }

    // Current active turn's movable token gets frontmost Slot 0 priority;
    // inactive seats keep deterministic seat/token ordering (zero per-turn jitter).
    visibleIndices.sort((ia, ib) => {
        const a = items[ia];
        const b = items[ib];
        const aPri = a.seat === activeSeat && a.movable ? 0 : 1;
        const bPri = b.seat === activeSeat && b.movable ? 0 : 1;
        if (aPri !== bPri) return aPri - bPri;
        if (a.seat !== b.seat) return a.seat - b.seat;
        return a.tok - b.tok;
    });

    const m = visibleIndices.length;
    const scale =
        m <= 1 ? 1.0 :
        m === 2 ? 0.88 :
        m === 3 ? 0.80 :
        m === 4 ? 0.76 :
        m === 5 ? 0.71 : 0.66;

    const screenSlots: [number, number][] = [];
    if (m === 1) {
        screenSlots.push([0, 0]);
    } else if (m === 2) {
        screenSlots.push([-0.24, 0.09], [0.24, -0.09]);
    } else if (m === 3) {
        screenSlots.push([0.0, 0.17], [-0.29, -0.15], [0.29, -0.15]);
    } else if (m === 4) {
        screenSlots.push([-0.11, 0.20], [0.27, 0.07], [-0.30, -0.09], [0.09, -0.21]);
    } else {
        // 5+ tokens: Slot 0 frontmost center, remaining spread in staggered upper/side arc with distinct X lanes
        screenSlots.push([0.0, 0.23]);
        const backCount = m - 1;
        for (let k = 0; k < backCount; k++) {
            const frac = backCount === 1 ? 0.5 : k / (backCount - 1);
            const ang = Math.PI * (0.94 - frac * 0.88);
            const dx = Math.cos(ang) * 0.34;
            const dy = 0.04 - Math.sin(ang) * 0.26;
            screenSlots.push([dx, dy]);
        }
    }

    const yawRad = (yawDeg * Math.PI) / 180;
    const ca = Math.cos(yawRad);
    const sa = Math.sin(yawRad);

    const out: CrowdedSquareSlotResult[] = items.map((_, i) => ({
        collapsed: collapsed[i],
        badgeCount: badgeCount[i],
        dxScreen: 0,
        dyScreen: 0,
        worldOffX: 0,
        worldOffY: 0,
        scale: collapsed[i] ? scale : 1,
        slotIdx: 0,
    }));

    for (let sIdx = 0; sIdx < m; sIdx++) {
        const origIdx = visibleIndices[sIdx];
        const [dx, dy] = screenSlots[sIdx] || [0, 0];
        out[origIdx].dxScreen = dx;
        out[origIdx].dyScreen = dy;
        out[origIdx].worldOffX = dx * ca + dy * sa;
        out[origIdx].worldOffY = -dx * sa + dy * ca;
        out[origIdx].scale = scale;
        out[origIdx].slotIdx = sIdx;
    }

    return out;
}

/**
 * Returns automatic vertical head clearance (in board units) so the 3D floating movable pointer arrow
 * hovers cleanly above each token style's tallest silhouette point.
 */
export function getTokenHeadClearance(kind: ResolvedTokenKind): number {
    if (kind === 'default') return 1.18;
    if (isMarvelHeroKind(kind)) {
        if (
            kind === 'hero_iron' ||
            kind === 'hero_thor' ||
            kind === 'hero_strange' ||
            kind === 'hero_scarlet' ||
            kind === 'hero_hulk'
        ) {
            return 1.36;
        }
        return 1.24;
    }
    if (isHumanTokenKind(kind)) {
        if (kind === 'gymnast' || kind === 'weightlifter') return 1.34;
        if (kind === 'skateboarder' || kind === 'climber') return 1.28;
        return 1.22;
    }
    if (kind === 'frog') return 0.94;
    if (kind === 'cobra') return 1.06;
    if (kind === 'rooster') return 1.16;
    if (kind === 'eagle' || kind === 'horse' || kind === 'kangaroo') return 1.24;
    return 1.18;
}

/** Visual vertical center offset (in unscaled token body local units, negative = upward). */
export function getTokenVisualCenterNorm(kind: ResolvedTokenKind): number {
    if (kind === 'default') return -0.48;
    if (kind === 'frog' || kind === 'cobra') return -0.42;
    if (isAnimalTokenKind(kind)) return -0.54;
    return -0.60;
}

/**
 * Draws an articulated seat-colored square pad + optional circular pedestal ring + 360° directional
 * path chevron pointer anchored on the board square for Human & Animal tokens.
 */
export function drawAnimalGroundAura(
    g: GraphicsLike,
    seatColor: number,
    facingRad: number,
    movable: boolean,
    includePedestalRing = false,
): void {
    g.clear();
    const bright = mix(seatColor, 0xffffff, 0.38);
    const rx = movable ? 0.68 : 0.58;
    const ry = rx * 0.44;
    g.poly([-rx, 0, 0, -ry, rx, 0, 0, ry]).fill({ color: seatColor, alpha: movable ? 0.30 : 0.22 });
    g.poly([-rx * 0.84, 0, 0, -ry * 0.84, rx * 0.84, 0, 0, ry * 0.84])
        .fill({ color: seatColor, alpha: movable ? 0.42 : 0.30 })
        .stroke({ width: movable ? 0.08 : 0.055, color: bright, alpha: movable ? 0.98 : 0.86 });

    if (includePedestalRing) {
        const ringRx = movable ? 0.56 : 0.49;
        const ringRy = ringRx * 0.42;
        g.ellipse(0, 0, ringRx, ringRy)
            .fill({ color: seatColor, alpha: movable ? 0.36 : 0.28 })
            .stroke({ width: movable ? 0.068 : 0.052, color: mix(seatColor, 0xffffff, 0.46), alpha: 0.96 });
        g.ellipse(0, 0, ringRx * 0.72, ringRy * 0.72)
            .stroke({ width: 0.028, color: shade(seatColor, 0.45), alpha: 0.75 });
    }

    drawGroundChevron(g, facingRad, seatColor, rx * 0.94, movable);
}

/**
 * Renders a watertight extruded studio-lit 3D beveled downward-pointing pointer arrow in `seatColor`
 * with camera-matched `-0.22 rad` top-down pitch, smooth `±0.48 rad` yaw sway, directional facet
 * shading + dark extruded sides, crisp front-ridge highlight, and subtle ground glow below tip.
 */
export function drawMovableArrow3D(
    g: GraphicsLike,
    seatColor: number,
    timeSec: number,
    phase = 0,
): void {
    g.clear();

    const yaw = Math.sin(timeSec * 2.5 + phase) * 0.48;
    const pitch = -0.22;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    const pivotY = -0.22;
    const rot = (x: number, y: number, z: number): [number, number, number] => {
        const x1 = x * cy + z * sy;
        const z1 = -x * sy + z * cy;
        const dy = y - pivotY;
        const y2 = pivotY + dy * cp - z1 * sp;
        const z2 = dy * sp + z1 * cp;
        return [x1, y2, z2];
    };

    const FZ = 0.042;
    const BZ = -0.068;
    const sil: [number, number][] = [
        [0.0, 0.0],
        [-0.22, -0.22],
        [-0.095, -0.22],
        [-0.095, -0.45],
        [0.095, -0.45],
        [0.095, -0.22],
        [0.22, -0.22],
    ];

    const fPts = sil.map(([x, y]) => rot(x, y, FZ));
    const bPts = sil.map(([x, y]) => rot(x, y, BZ));
    const rTop = rot(0, -0.45, 0.102);
    const rMid = rot(0, -0.22, 0.112);
    const rTip = rot(0, -0.01, 0.056);

    // Subtle soft glow halo just below tip
    const tip2 = rTip;
    g.ellipse(tip2[0], tip2[1] + 0.055, 0.18, 0.062).fill({ color: seatColor, alpha: 0.34 });
    g.ellipse(tip2[0], tip2[1] + 0.05, 0.095, 0.032).fill({ color: mix(seatColor, 0xffffff, 0.55), alpha: 0.52 });

    interface ArrowFace {
        pts: [number, number, number][];
        avgZ: number;
        color: number;
        strokeCol?: number;
        strokeW?: number;
    }

    const faces: ArrowFace[] = [];
    const lx = -0.48;
    const ly = -0.68;
    const lz = 0.55;
    const addFace = (pts: [number, number, number][], baseColor: number, biasShade = 0, strokeW = 0.02) => {
        let sumZ = 0;
        for (const p of pts) sumZ += p[2];
        const a = pts[0];
        const b = pts[1];
        const c = pts[2];
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
        const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen;
        ny /= nLen;
        nz /= nLen;
        if (nz < 0) {
            nx = -nx;
            ny = -ny;
            nz = -nz;
        }
        const dot = Math.max(-1, Math.min(1, nx * lx + ny * ly + nz * lz));
        const lit = 0.52 + 0.48 * Math.max(0, dot) + biasShade;
        const shaded =
            lit >= 1
                ? mix(baseColor, 0xffffff, Math.min(0.45, lit - 1))
                : shade(baseColor, Math.max(0.36, lit));
        faces.push({
            pts,
            avgZ: sumZ / pts.length,
            color: shaded,
            strokeCol: 0x0f172a,
            strokeW,
        });
    };

    // 1. Back cap
    faces.push({
        pts: bPts,
        avgZ: bPts.reduce((acc, p) => acc + p[2], 0) / bPts.length - 0.02,
        color: shade(seatColor, 0.36),
        strokeCol: 0x0f172a,
        strokeW: 0.02,
    });

    // 2. Watertight extruded side walls around full perimeter
    for (let i = 0; i < sil.length; i++) {
        const next = (i + 1) % sil.length;
        addFace([fPts[i], fPts[next], bPts[next], bPts[i]], shade(seatColor, 0.62), -0.18, 0.018);
    }

    // 3. Front beveled studio-lit facets split along central 3D spine ridge
    addFace([rTop, fPts[3], fPts[2], rMid], seatColor, 0.24, 0.016); // Left shaft bevel
    addFace([rMid, fPts[2], fPts[1], rTip], seatColor, 0.28, 0.016); // Left barb bevel
    addFace([rTop, rMid, fPts[5], fPts[4]], seatColor, 0.02, 0.016); // Right shaft bevel
    addFace([rMid, rTip, fPts[6], fPts[5]], seatColor, -0.02, 0.016); // Right barb bevel

    faces.sort((a, b) => a.avgZ - b.avgZ);
    for (const face of faces) {
        const flat: number[] = [];
        for (const p of face.pts) flat.push(p[0], p[1]);
        g.poly(flat).fill({ color: face.color, alpha: 1 });
        if (face.strokeCol !== undefined) {
            g.stroke({ width: face.strokeW ?? 0.018, color: face.strokeCol, alpha: 0.92 });
        }
    }

    // 4. Crisp specular front-ridge + left shoulder highlight
    const specCol = mix(seatColor, 0xffffff, 0.78);
    g.moveTo(rTop[0], rTop[1])
        .lineTo(rMid[0], rMid[1])
        .lineTo(rTip[0], rTip[1])
        .stroke({ width: 0.028, color: specCol, alpha: 0.94, cap: 'round' });
    g.moveTo(rTop[0], rTop[1])
        .lineTo(rMid[0], rMid[1])
        .stroke({ width: 0.014, color: 0xffffff, alpha: 0.85, cap: 'round' });
    g.moveTo(fPts[3][0], fPts[3][1])
        .lineTo(fPts[4][0], fPts[4][1])
        .stroke({ width: 0.02, color: 0xffffff, alpha: 0.55, cap: 'round' });
}

// ---------------------------------------------------------------- Public Draw API

export function drawToken3D(
    g: GraphicsLike,
    kind: ResolvedTokenKind,
    seatColor: number,
    opts: TokenRenderOpts,
) {
    g.clear();
    if (isMarvelHeroKind(kind)) {
        drawMarvelHeroToken(g, kind, seatColor, opts);
        return;
    }
    if (isHumanTokenKind(kind)) {
        drawHumanToken(g, kind, seatColor, opts);
        return;
    }
    if (isAnimalTokenKind(kind)) {
        drawAnimalToken(g, kind, seatColor, opts);
        return;
    }
    // Fallback classic pawn shape (normally sprite or drawPawn handles 'default')
    const dark = shade(seatColor, 0.6);
    const light = mix(seatColor, 0xffffff, 0.35);
    g.ellipse(0, -0.03, 0.34, 0.13).fill(dark);
    g.ellipse(0, -0.07, 0.31, 0.11).fill(seatColor);
    g.poly([-0.27, -0.08, 0.27, -0.08, 0.12, -0.62, -0.12, -0.62]).fill(seatColor).stroke({ width: 0.025, color: dark });
    g.poly([-0.27, -0.08, -0.05, -0.08, -0.02, -0.62, -0.12, -0.62]).fill({ color: light, alpha: 0.55 });
    g.ellipse(0, -0.62, 0.15, 0.05).fill(dark);
    g.circle(0, -0.76, 0.19).fill(seatColor).stroke({ width: 0.025, color: dark });
    g.circle(-0.07, -0.82, 0.07).fill({ color: 0xffffff, alpha: 0.65 });
}
