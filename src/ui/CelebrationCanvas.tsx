import { useEffect, useRef } from 'react';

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
}

export function CelebrationCanvas({ accentHex, heroAccentHex }: CelebrationCanvasProps = {}) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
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
    }, [accentHex, heroAccentHex]);

    return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-30" />;
}

