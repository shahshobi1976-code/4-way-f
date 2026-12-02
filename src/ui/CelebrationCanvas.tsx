import { useEffect, useRef } from 'react';
import { isMarvelHeroKind, type MarvelHeroKind } from '../game/marvelTokens';
import { createMarvelVfxRenderer } from '../game/marvelVfxShader';
import type { ResolvedTokenKind } from '../game/tokens';

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    color: string;
    rotation: number;
    rotationSpeed: number;
    wobble: number;
    wobbleSpeed: number;
    shape: 'rect' | 'circle' | 'star';
    alpha: number;
    decay: number;
}

interface CinemaSpark {
    x: number;
    y: number;
    px: number;
    py: number;
    vx: number;
    vy: number;
    z: number;
    vz: number;
    size: number;
    color: string;
    kind: 'ember' | 'shard' | 'streak';
    alpha: number;
    decay: number;
}

interface CinemaShockwave {
    x: number;
    y: number;
    r: number;
    maxR: number;
    color: string;
    alpha: number;
    elliptical: boolean;
}

const DEFAULT_COLORS = [
    '#ffd700', // Gold
    '#ff3b5c', // Coral Red
    '#00f0ff', // Electric Cyan
    '#22c55e', // Emerald Green
    '#f59e0b', // Amber Orange
    '#ec4899', // Pink
    '#a855f7', // Purple
    '#ffffff', // Sparkle White
];

function toCssHex(color: number | string | undefined): string | null {
    if (typeof color === 'number' && Number.isFinite(color)) {
        const clamped = Math.max(0, Math.min(0xffffff, Math.round(color)));
        return `#${clamped.toString(16).padStart(6, '0')}`;
    }
    if (typeof color === 'string') {
        const trimmed = color.trim();
        if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
        if (/^[0-9a-fA-F]{6}$/.test(trimmed)) return `#${trimmed.toLowerCase()}`;
    }
    return null;
}

function blendHex(a: string, b: string): string {
    const na = parseInt(a.slice(1), 16);
    const nb = parseInt(b.slice(1), 16);
    const r = Math.round((((na >> 16) & 255) + ((nb >> 16) & 255)) * 0.5);
    const g = Math.round((((na >> 8) & 255) + ((nb >> 8) & 255)) * 0.5);
    const bl = Math.round(((na & 255) + (nb & 255)) * 0.5);
    return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0')}`;
}

export function buildCelebrationCanvasPalette(
    accentHex?: number | string,
    heroAccentHex?: number | string,
): string[] {
    const seat = toCssHex(accentHex);
    const hero = toCssHex(heroAccentHex);
    if (!seat && !hero) return DEFAULT_COLORS;
    const out: string[] = [];
    if (hero) out.push(hero);
    if (seat) out.push(seat);
    if (seat && hero) out.push(blendHex(seat, hero));
    out.push('#ffd700', '#00f0ff', '#ffffff');
    if (hero) out.push(blendHex(hero, '#ffffff'));
    else if (seat) out.push(blendHex(seat, '#ffffff'));
    return Array.from(new Set(out));
}

export interface CelebrationCanvasProps {
    accentHex?: number | string;
    heroAccentHex?: number | string;
    charId?: ResolvedTokenKind;
}

function MarvelCinematicCelebration({
    charId,
    accentHex,
    heroAccentHex,
}: {
    charId: MarvelHeroKind;
    accentHex?: number | string;
    heroAccentHex?: number | string;
}) {
    const shaderCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const shaderCanvas = shaderCanvasRef.current;
        const fxCanvas = fxCanvasRef.current;
        if (!shaderCanvas || !fxCanvas) return;
        const fxCtx = fxCanvas.getContext('2d');
        if (!fxCtx) return;

        const reducedMotion =
            typeof window !== 'undefined' &&
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const vfxShader = createMarvelVfxRenderer(shaderCanvas);
        const palette = buildCelebrationCanvasPalette(accentHex, heroAccentHex);
        const heroCss = toCssHex(heroAccentHex) ?? palette[0] ?? '#38bdf8';
        const seatCss = toCssHex(accentHex) ?? palette[1] ?? '#facc15';

        let width = window.innerWidth;
        let height = window.innerHeight;
        const syncSize = () => {
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            width = window.innerWidth;
            height = window.innerHeight;
            vfxShader.resize(width, height, dpr);
            fxCanvas.width = Math.max(1, Math.round(width * dpr));
            fxCanvas.height = Math.max(1, Math.round(height * dpr));
            fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        syncSize();
        window.addEventListener('resize', syncSize);

        const sparks: CinemaSpark[] = [];
        const waves: CinemaShockwave[] = [];

        const spawnImpactWave = (cx: number, cy: number, boost = 1) => {
            waves.push({
                x: cx,
                y: cy,
                r: 18,
                maxR: Math.min(width, height) * (charId === 'hero_hulk' ? 0.72 : 0.62) * boost,
                color: heroCss,
                alpha: 0.95,
                elliptical: charId === 'hero_hulk' || charId === 'hero_thor',
            });
            const count = reducedMotion ? 16 : 44;
            for (let i = 0; i < count; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = (5 + Math.random() * 14) * boost;
                const kind: CinemaSpark['kind'] =
                    charId === 'hero_hulk'
                        ? (i % 3 === 0 ? 'shard' : 'ember')
                        : (i % 2 === 0 ? 'streak' : 'ember');
                sparks.push({
                    x: cx,
                    y: cy,
                    px: cx,
                    py: cy,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - (charId === 'hero_hulk' ? 4.5 : 1.2),
                    z: 0.5 + Math.random() * 1.4,
                    vz: (Math.random() - 0.3) * 0.03,
                    size: kind === 'shard' ? 5 + Math.random() * 6 : 2 + Math.random() * 3.5,
                    color: i % 4 === 0 ? '#ffffff' : i % 2 === 0 ? heroCss : seatCss,
                    kind,
                    alpha: 1,
                    decay: 0.012 + Math.random() * 0.016,
                });
            }
        };

        spawnImpactWave(width * 0.5, height * (charId === 'hero_hulk' ? 0.68 : 0.52), 1.15);

        let lastPulseIdx = 0;
        const handleLaunchJashan = () => {
            spawnImpactWave(width * 0.5, height * 0.54, 1.2);
            spawnImpactWave(width * 0.25, height * 0.45, 0.85);
            spawnImpactWave(width * 0.75, height * 0.45, 0.85);
        };
        window.addEventListener('launch-jashan', handleLaunchJashan);

        const startedAt = performance.now();
        let rafId = 0;

        const renderFrame = (nowPerf: number) => {
            const elapsedSec = Math.max(0, (nowPerf - startedAt) / 1000);
            const shake = vfxShader.render(elapsedSec, charId, accentHex, heroAccentHex, reducedMotion);

            // Spawn synchronized secondary impact shockwaves on Hulk slams / Thor lightning / Iron Man bursts
            if (!reducedMotion) {
                const cyclePeriod = charId === 'hero_hulk' ? 1.25 : charId === 'hero_thor' ? 1.35 : 1.5;
                const pulseIdx = Math.floor(Math.max(0, elapsedSec - 0.35) / cyclePeriod);
                if (pulseIdx > lastPulseIdx) {
                    lastPulseIdx = pulseIdx;
                    spawnImpactWave(
                        width * 0.5,
                        height * (charId === 'hero_hulk' ? 0.68 : 0.52),
                        charId === 'hero_hulk' ? 1.15 : 0.95,
                    );
                }
            }

            fxCtx.clearRect(0, 0, width, height);
            fxCtx.save();
            fxCtx.translate(shake.x * 0.65, shake.y * 0.65);

            // 1. 3D-Perspective Expanding Shockwave & Crater Rings
            for (let i = waves.length - 1; i >= 0; i--) {
                const wv = waves[i];
                wv.r += (wv.maxR - wv.r) * 0.11 + 4;
                wv.alpha *= 0.94;
                if (wv.alpha <= 0.03 || wv.r >= wv.maxR) {
                    waves.splice(i, 1);
                    continue;
                }
                fxCtx.save();
                fxCtx.globalAlpha = wv.alpha;
                fxCtx.strokeStyle = wv.color;
                fxCtx.lineWidth = Math.max(1.5, 5.5 * (1 - wv.r / wv.maxR));
                fxCtx.beginPath();
                if (wv.elliptical) {
                    fxCtx.ellipse(wv.x, wv.y, wv.r, wv.r * 0.34, 0, 0, Math.PI * 2);
                } else {
                    fxCtx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
                }
                fxCtx.stroke();
                fxCtx.restore();
            }

            // 2. Hero-Specific High-Voltage Arcs / Repulsor Flares / Seismic Sparks (NO generic confetti)
            if (!reducedMotion && charId === 'hero_thor' && shake.impactPulse > 0.35) {
                fxCtx.save();
                fxCtx.strokeStyle = '#e0f2fe';
                fxCtx.shadowColor = '#38bdf8';
                fxCtx.shadowBlur = 14;
                fxCtx.lineWidth = 2.6;
                for (let b = 0; b < 3; b++) {
                    const ang = (b * 2.1) + Math.floor(elapsedSec * 14) * 0.9;
                    let lx = width * 0.5;
                    let ly = height * 0.44;
                    fxCtx.beginPath();
                    fxCtx.moveTo(lx, ly);
                    for (let seg = 1; seg <= 6; seg++) {
                        const dist = seg * Math.min(width, height) * 0.08;
                        lx = width * 0.5 + Math.cos(ang) * dist + (Math.random() - 0.5) * 34;
                        ly = height * 0.44 + Math.sin(ang) * dist + (Math.random() - 0.5) * 34;
                        fxCtx.lineTo(lx, ly);
                    }
                    fxCtx.stroke();
                }
                fxCtx.restore();
            }

            // 3. 3D-Depth Velocity Streaks & Impact Shards
            for (let i = sparks.length - 1; i >= 0; i--) {
                const sp = sparks[i];
                sp.px = sp.x;
                sp.py = sp.y;
                sp.z = Math.max(0.25, sp.z + sp.vz);
                sp.x += sp.vx * sp.z;
                sp.y += sp.vy * sp.z;
                if (sp.kind === 'shard') sp.vy += 0.34;
                else sp.vy += 0.06;
                sp.vx *= 0.975;
                sp.alpha -= sp.decay;

                if (sp.alpha <= 0 || sp.x < -40 || sp.x > width + 40 || sp.y < -40 || sp.y > height + 40) {
                    sparks.splice(i, 1);
                    continue;
                }

                fxCtx.save();
                fxCtx.globalAlpha = Math.max(0, sp.alpha);
                if (sp.kind === 'shard') {
                    // Jagged 3D stone/vibranium fragment
                    const sz = sp.size * sp.z;
                    fxCtx.fillStyle = sp.color;
                    fxCtx.beginPath();
                    fxCtx.moveTo(sp.x, sp.y - sz);
                    fxCtx.lineTo(sp.x + sz * 0.9, sp.y + sz * 0.3);
                    fxCtx.lineTo(sp.x - sz * 0.6, sp.y + sz * 0.8);
                    fxCtx.closePath();
                    fxCtx.fill();
                } else {
                    // High-speed cinematic motion-blurred plasma streak
                    fxCtx.strokeStyle = sp.color;
                    fxCtx.lineWidth = sp.size * sp.z * 0.75;
                    fxCtx.lineCap = 'round';
                    fxCtx.beginPath();
                    fxCtx.moveTo(sp.px, sp.py);
                    fxCtx.lineTo(sp.x, sp.y);
                    fxCtx.stroke();
                }
                fxCtx.restore();
            }

            fxCtx.restore();
            rafId = requestAnimationFrame(renderFrame);
        };

        rafId = requestAnimationFrame(renderFrame);
        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('resize', syncSize);
            window.removeEventListener('launch-jashan', handleLaunchJashan);
            vfxShader.destroy();
        };
    }, [charId, accentHex, heroAccentHex]);

    return (
        <>
            <canvas ref={shaderCanvasRef} className="fixed inset-0 pointer-events-none z-[29]" />
            <canvas ref={fxCanvasRef} className="fixed inset-0 pointer-events-none z-30" />
        </>
    );
}

export function CelebrationCanvas({ accentHex, heroAccentHex, charId }: CelebrationCanvasProps = {}) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const isMarvel = !!(charId && isMarvelHeroKind(charId));

    useEffect(() => {
        if (isMarvel) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const palette = buildCelebrationCanvasPalette(accentHex, heroAccentHex);
        const heroAccentOnly = toCssHex(heroAccentHex);
        const seatOnly = toCssHex(accentHex);
        const flankPalette = heroAccentOnly
            ? [heroAccentOnly, seatOnly ?? '#ffd700', '#ffd700', '#ffffff']
            : palette;

        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        const handleResize = () => {
            if (!canvas) return;
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        };
        window.addEventListener('resize', handleResize);

        const particles: Particle[] = [];

        function spawnBurst(cx: number, cy: number, count = 45, colors: string[] = palette) {
            const boosted = Math.round(count * 1.18);
            for (let i = 0; i < boosted; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 3.2 + Math.random() * 9.5;
                const color = colors[Math.floor(Math.random() * colors.length)];
                const shape = Math.random() < 0.4 ? 'rect' : Math.random() < 0.7 ? 'star' : 'circle';
                particles.push({
                    x: cx,
                    y: cy,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 2,
                    size: 5 + Math.random() * 9,
                    color,
                    rotation: Math.random() * Math.PI * 2,
                    rotationSpeed: (Math.random() - 0.5) * 0.2,
                    wobble: Math.random() * Math.PI * 2,
                    wobbleSpeed: 0.05 + Math.random() * 0.08,
                    shape,
                    alpha: 1,
                    decay: 0.003 + Math.random() * 0.005,
                });
            }
        }

        function spawnConfettiRain(count = 35) {
            for (let i = 0; i < count; i++) {
                const x = Math.random() * width;
                const y = -20 - Math.random() * 50;
                const color = palette[Math.floor(Math.random() * palette.length)];
                particles.push({
                    x,
                    y,
                    vx: (Math.random() - 0.5) * 3,
                    vy: 2 + Math.random() * 4,
                    size: 6 + Math.random() * 8,
                    color,
                    rotation: Math.random() * Math.PI * 2,
                    rotationSpeed: (Math.random() - 0.5) * 0.15,
                    wobble: Math.random() * Math.PI * 2,
                    wobbleSpeed: 0.04 + Math.random() * 0.06,
                    shape: Math.random() < 0.6 ? 'rect' : 'circle',
                    alpha: 1,
                    decay: 0.001 + Math.random() * 0.003,
                });
            }
        }

        // Initial celebration barrage: center + inner + flank hero-accent bursts + confetti shower
        spawnBurst(width * 0.16, height * 0.34, 48, flankPalette);
        spawnBurst(width * 0.84, height * 0.34, 48, flankPalette);
        spawnBurst(width * 0.25, height * 0.35, 55, palette);
        spawnBurst(width * 0.75, height * 0.35, 55, palette);
        spawnBurst(width * 0.5, height * 0.25, 70, palette);

        const interval = setInterval(() => {
            spawnConfettiRain(18);
            if (Math.random() < 0.38) {
                spawnBurst(width * (0.18 + Math.random() * 0.64), height * (0.2 + Math.random() * 0.35), 42, palette);
            }
        }, 800);

        const handleLaunchJashan = () => {
            spawnBurst(width * 0.16, height * 0.36, 52, flankPalette);
            spawnBurst(width * 0.84, height * 0.36, 52, flankPalette);
            spawnBurst(width * 0.3, height * 0.4, 60, palette);
            spawnBurst(width * 0.7, height * 0.4, 60, palette);
            spawnBurst(width * 0.5, height * 0.3, 75, palette);
            spawnConfettiRain(45);
        };
        window.addEventListener('launch-jashan', handleLaunchJashan);

        let animId: number;
        const render = () => {
            ctx.clearRect(0, 0, width, height);

            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.x += p.vx + Math.sin(p.wobble) * 1.2;
                p.y += p.vy;
                p.vy += 0.08; // gravity
                p.vx *= 0.985; // drag
                p.rotation += p.rotationSpeed;
                p.wobble += p.wobbleSpeed;
                p.alpha -= p.decay;

                if (p.alpha <= 0 || p.y > height + 30) {
                    particles.splice(i, 1);
                    continue;
                }

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.fillStyle = p.color;

                if (p.shape === 'rect') {
                    const widthScale = Math.cos(p.wobble);
                    ctx.fillRect(-p.size / 2, (-p.size * widthScale) / 2, p.size, p.size * widthScale);
                } else if (p.shape === 'circle') {
                    ctx.beginPath();
                    ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                    ctx.fill();
                } else if (p.shape === 'star') {
                    ctx.beginPath();
                    const spikes = 5;
                    const outerRadius = p.size;
                    const innerRadius = p.size / 2;
                    let rot = (Math.PI / 2) * 3;
                    let x = 0;
                    let y = 0;
                    const step = Math.PI / spikes;

                    ctx.moveTo(0, -outerRadius);
                    for (let s = 0; s < spikes; s++) {
                        x = Math.cos(rot) * outerRadius;
                        y = Math.sin(rot) * outerRadius;
                        ctx.lineTo(x, y);
                        rot += step;
                        x = Math.cos(rot) * innerRadius;
                        y = Math.sin(rot) * innerRadius;
                        ctx.lineTo(x, y);
                        rot += step;
                    }
                    ctx.lineTo(0, -outerRadius);
                    ctx.closePath();
                    ctx.fill();
                }
                ctx.restore();
            }

            animId = requestAnimationFrame(render);
        };
        animId = requestAnimationFrame(render);

        return () => {
            cancelAnimationFrame(animId);
            clearInterval(interval);
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('launch-jashan', handleLaunchJashan);
        };
    }, [accentHex, heroAccentHex, isMarvel]);

    if (isMarvel && charId && isMarvelHeroKind(charId)) {
        return <MarvelCinematicCelebration charId={charId} accentHex={accentHex} heroAccentHex={heroAccentHex} />;
    }

    return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-30" />;
}
