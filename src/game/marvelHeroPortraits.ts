// High-detail cel-shaded comic/movie-accurate full-screen Canvas2D hero illustrations
// Used by Center Home ("Gul") & Victory full-screen celebration stages.
import type { MarvelHeroKind } from './marvelTokens';

export interface MarvelPortraitOpts {
    cx: number;
    cy: number;
    scale: number; // roughly ~130..240px radius unit (portrait spans ~[-100..100] in local space)
    timeSec: number;
    seatColor: number;
    reducedMotion?: boolean;
}

const INK = '#0a0f1c';

function hexStr(c: number, alpha = 1): string {
    const clamped = Math.max(0, Math.min(0xffffff, Math.round(c)));
    const r = (clamped >> 16) & 255;
    const g = (clamped >> 8) & 255;
    const b = clamped & 255;
    return alpha >= 0.999 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}

function fillStroke(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient, lw = 3.2, strokeColor = INK) {
    ctx.fillStyle = fill;
    ctx.fill();
    if (lw > 0) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lw;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();
    }
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, points = 5) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const ang = -Math.PI / 2 + (i * Math.PI) / points;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
}

function drawHulkPortrait(ctx: CanvasRenderingContext2D, t: number, reduced: boolean) {
    const breathe = reduced ? 0 : Math.sin(t * 4.5) * 2.5;
    const greenGrad = ctx.createLinearGradient(-40, -110, 40, 80);
    greenGrad.addColorStop(0, '#4ade80');
    greenGrad.addColorStop(0.45, '#16a34a');
    greenGrad.addColorStop(1, '#14532d');

    const darkGreen = '#15803d';
    const hiGreen = '#86efac';

    // Green gamma rage aura behind Hulk
    const aura = ctx.createRadialGradient(0, -10, 15, 0, -10, 118);
    aura.addColorStop(0, 'rgba(74, 222, 128, 0.45)');
    aura.addColorStop(0.6, 'rgba(22, 163, 74, 0.18)');
    aura.addColorStop(1, 'rgba(22, 163, 74, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -10, 118, 0, Math.PI * 2);
    ctx.fill();

    // Muscular legs & shredded purple shorts
    for (const s of [-1, 1] as const) {
        // Calf & stomp foot
        ctx.beginPath();
        ctx.moveTo(s * 16, 42);
        ctx.quadraticCurveTo(s * 46, 56, s * 44, 86);
        ctx.lineTo(s * 54, 96);
        ctx.lineTo(s * 18, 96);
        ctx.quadraticCurveTo(s * 14, 72, s * 10, 44);
        ctx.closePath();
        fillStroke(ctx, greenGrad, 3.6);

        // Toes line
        ctx.beginPath();
        ctx.moveTo(s * 24, 90);
        ctx.lineTo(s * 24, 96);
        ctx.moveTo(s * 34, 90);
        ctx.lineTo(s * 34, 96);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();
    }

    // Shredded Purple Shorts (iconic jagged hem!)
    const shortsGrad = ctx.createLinearGradient(0, 15, 0, 58);
    shortsGrad.addColorStop(0, '#9333ea');
    shortsGrad.addColorStop(1, '#581c87');
    ctx.beginPath();
    ctx.moveTo(-42, 18);
    ctx.lineTo(42, 18);
    ctx.lineTo(50, 56);
    ctx.lineTo(38, 49);
    ctx.lineTo(28, 59);
    ctx.lineTo(14, 48);
    ctx.lineTo(0, 56);
    ctx.lineTo(-14, 48);
    ctx.lineTo(-28, 59);
    ctx.lineTo(-38, 49);
    ctx.lineTo(-50, 56);
    ctx.closePath();
    fillStroke(ctx, shortsGrad, 3.6);

    // Colossal hunched muscular torso & traps
    ctx.beginPath();
    ctx.moveTo(-40, 22);
    ctx.quadraticCurveTo(-58, -16, -68, -46 + breathe);
    ctx.quadraticCurveTo(-50, -76 + breathe, -22, -74 + breathe);
    ctx.lineTo(22, -74 + breathe);
    ctx.quadraticCurveTo(50, -76 + breathe, 68, -46 + breathe);
    ctx.quadraticCurveTo(58, -16, 40, 22);
    ctx.closePath();
    fillStroke(ctx, greenGrad, 3.8);

    // Pecs & Six-Pack Abs definition
    ctx.strokeStyle = darkGreen;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-44, -36 + breathe);
    ctx.quadraticCurveTo(-20, -24 + breathe, 0, -34 + breathe);
    ctx.quadraticCurveTo(20, -24 + breathe, 44, -36 + breathe);
    ctx.moveTo(0, -52 + breathe);
    ctx.lineTo(0, 14);
    ctx.stroke();
    // Abs lines
    for (const ay of [-16, -2, 10]) {
        ctx.beginPath();
        ctx.moveTo(-18, ay + breathe * 0.4);
        ctx.quadraticCurveTo(-8, ay + 4, -2, ay + 2);
        ctx.moveTo(18, ay + breathe * 0.4);
        ctx.quadraticCurveTo(8, ay + 4, 2, ay + 2);
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 2.4;
        ctx.stroke();
    }

    // Specular shoulder muscle highlights
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.ellipse(s * 42, -52 + breathe, 16, 10, s * -0.4, 0, Math.PI * 2);
        ctx.fillStyle = hiGreen;
        ctx.globalAlpha = 0.28;
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    // Giant muscular arms & colossal forward-slamming fists
    const fistPunch = reduced ? 0 : Math.sin(t * 7) * 3;
    for (const s of [-1, 1] as const) {
        // Bicep / Forearm
        ctx.beginPath();
        ctx.moveTo(s * 54, -56 + breathe);
        ctx.quadraticCurveTo(s * 96, -34 + breathe, s * 92, 6 + fistPunch * s);
        ctx.quadraticCurveTo(s * 84, 34, s * 62, 32);
        ctx.quadraticCurveTo(s * 68, 2, s * 52, -22 + breathe);
        ctx.closePath();
        fillStroke(ctx, greenGrad, 3.6);

        // Bulging Fist
        const fx = s * 74;
        const fy = 26 + fistPunch * s;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 24, 21, s * 0.2, 0, Math.PI * 2);
        fillStroke(ctx, greenGrad, 3.8);
        // Knuckle ridges
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        for (const k of [-10, -2, 6, 13]) {
            ctx.beginPath();
            ctx.moveTo(fx + k * 0.85, fy + 8);
            ctx.lineTo(fx + k * 0.9, fy + 18);
            ctx.stroke();
        }
    }

    // Hulk Head — Heavy Brow, Roaring Mouth & Thick Black Hair
    const hy = -82 + breathe * 1.1;
    ctx.beginPath();
    ctx.ellipse(0, hy, 25, 29, 0, 0, Math.PI * 2);
    fillStroke(ctx, greenGrad, 3.8);

    // Thick messy dark Hulk hair
    ctx.beginPath();
    ctx.moveTo(-25, hy - 6);
    ctx.quadraticCurveTo(-28, hy - 32, -12, hy - 34);
    ctx.lineTo(-4, hy - 39);
    ctx.lineTo(8, hy - 35);
    ctx.lineTo(18, hy - 37);
    ctx.quadraticCurveTo(28, hy - 26, 25, hy - 6);
    ctx.quadraticCurveTo(12, hy - 18, 0, hy - 14);
    ctx.quadraticCurveTo(-12, hy - 18, -25, hy - 6);
    ctx.closePath();
    fillStroke(ctx, '#0f172a', 3);

    // Angry furrowed brow ridge + fierce glowing eyes
    ctx.beginPath();
    ctx.moveTo(-17, hy - 8);
    ctx.lineTo(-3, hy - 2);
    ctx.lineTo(3, hy - 2);
    ctx.lineTo(17, hy - 8);
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 5, hy - 1);
        ctx.lineTo(s * 15, hy - 5);
        ctx.lineTo(s * 14, hy + 2);
        ctx.lineTo(s * 5, hy + 2);
        ctx.closePath();
        fillStroke(ctx, '#ecfccb', 1.5);
        ctx.beginPath();
        ctx.arc(s * 10, hy - 1, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#052e16';
        ctx.fill();
    }

    // Wide roaring Hulk mouth with clenched white teeth!
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-15, hy + 8, 30, 14, 5) : ctx.rect(-15, hy + 8, 30, 14);
    fillStroke(ctx, '#450a0a', 2.8);
    // Upper & lower teeth rows
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-12, hy + 9.5, 24, 4.5);
    ctx.fillRect(-12, hy + 16.5, 24, 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    for (let tx = -8; tx <= 8; tx += 5.5) {
        ctx.beginPath();
        ctx.moveTo(tx, hy + 9);
        ctx.lineTo(tx, hy + 21);
        ctx.stroke();
    }
}

function drawIronManPortrait(ctx: CanvasRenderingContext2D, t: number, reduced: boolean) {
    const hover = reduced ? 0 : Math.sin(t * 4) * 4;
    const redMetal = ctx.createLinearGradient(-50, -90, 50, 70);
    redMetal.addColorStop(0, '#ef4444');
    redMetal.addColorStop(0.5, '#b91c1c');
    redMetal.addColorStop(1, '#7f1d1d');

    const goldMetal = ctx.createLinearGradient(-40, -100, 40, 40);
    goldMetal.addColorStop(0, '#fef08a');
    goldMetal.addColorStop(0.5, '#eab308');
    goldMetal.addColorStop(1, '#a16207');

    ctx.save();
    ctx.translate(0, hover);

    // Boot & Repulsor Thruster Jets
    const flame = reduced ? 28 : 28 + Math.sin(t * 24) * 7;
    for (const s of [-1, 1] as const) {
        const jg = ctx.createLinearGradient(s * 24, 72, s * 28, 72 + flame);
        jg.addColorStop(0, '#ffffff');
        jg.addColorStop(0.35, '#38bdf8');
        jg.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = jg;
        ctx.beginPath();
        ctx.moveTo(s * 16, 74);
        ctx.lineTo(s * 34, 74);
        ctx.lineTo(s * 26, 74 + flame);
        ctx.closePath();
        ctx.fill();
    }

    // Armored Legs (Gold thighs + Red boots)
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 8, 22);
        ctx.lineTo(s * 32, 22);
        ctx.lineTo(s * 36, 76);
        ctx.lineTo(s * 14, 76);
        ctx.closePath();
        fillStroke(ctx, redMetal, 3.2);
        ctx.beginPath();
        ctx.ellipse(s * 22, 36, 10, 14, s * 0.1, 0, Math.PI * 2);
        fillStroke(ctx, goldMetal, 2.5);
    }

    // Sculpted Mk-85 Torso & Shoulder Pauldrons
    ctx.beginPath();
    ctx.moveTo(-48, -56);
    ctx.lineTo(48, -56);
    ctx.lineTo(36, 26);
    ctx.lineTo(-36, 26);
    ctx.closePath();
    fillStroke(ctx, redMetal, 3.5);

    // Gold chest plates & ab armor ribs
    ctx.beginPath();
    ctx.moveTo(-36, -50);
    ctx.lineTo(-10, -24);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-34, -22);
    ctx.closePath();
    fillStroke(ctx, goldMetal, 2.4);
    ctx.beginPath();
    ctx.moveTo(36, -50);
    ctx.lineTo(10, -24);
    ctx.lineTo(10, -10);
    ctx.lineTo(34, -22);
    ctx.closePath();
    fillStroke(ctx, goldMetal, 2.4);

    // Glowing Hex/Triangular Chest Arc Reactor
    const arcGlow = ctx.createRadialGradient(0, -32, 2, 0, -32, 28);
    arcGlow.addColorStop(0, '#ffffff');
    arcGlow.addColorStop(0.4, '#67e8f9');
    arcGlow.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = arcGlow;
    ctx.beginPath();
    ctx.arc(0, -32, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-14, -40);
    ctx.lineTo(14, -40);
    ctx.lineTo(0, -17);
    ctx.closePath();
    fillStroke(ctx, '#cffafe', 2.8, '#0284c7');
    ctx.beginPath();
    ctx.moveTo(-8, -37);
    ctx.lineTo(8, -37);
    ctx.lineTo(0, -24);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Raised & aiming Repulsor Arms
    for (const s of [-1, 1] as const) {
        // Shoulder pauldron
        ctx.beginPath();
        ctx.ellipse(s * 50, -48, 17, 14, s * 0.3, 0, Math.PI * 2);
        fillStroke(ctx, redMetal, 3.2);
        // Arm & Gauntlet
        ctx.beginPath();
        ctx.moveTo(s * 52, -40);
        ctx.lineTo(s * 76, -8);
        ctx.lineTo(s * 68, 22);
        ctx.lineTo(s * 44, -6);
        ctx.closePath();
        fillStroke(ctx, goldMetal, 3.2);
        // Palm Repulsor Blast!
        const px = s * 73;
        const py = 12;
        const rg = ctx.createRadialGradient(px, py, 2, px, py, 22);
        rg.addColorStop(0, '#ffffff');
        rg.addColorStop(0.45, '#38bdf8');
        rg.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(px, py, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        fillStroke(ctx, '#ffffff', 2, '#0284c7');
    }

    // Iconic Angular Iron Man Helmet (Red Crown + Gold Faceplate + Glowing Cyan Eyes)
    ctx.beginPath();
    ctx.ellipse(0, -80, 23, 27, 0, 0, Math.PI * 2);
    fillStroke(ctx, redMetal, 3.5);

    ctx.beginPath();
    ctx.moveTo(-17, -96);
    ctx.lineTo(-6, -90);
    ctx.lineTo(6, -90);
    ctx.lineTo(17, -96);
    ctx.lineTo(18, -68);
    ctx.lineTo(9, -56);
    ctx.lineTo(-9, -56);
    ctx.lineTo(-18, -68);
    ctx.closePath();
    fillStroke(ctx, goldMetal, 2.8);

    // Glowing Cyan Eye Slits + Mouth Slit
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 4, -79);
        ctx.lineTo(s * 15, -83);
        ctx.lineTo(s * 14, -76);
        ctx.lineTo(s * 4, -75);
        ctx.closePath();
        fillStroke(ctx, '#e0f2fe', 1.6, '#0284c7');
    }
    ctx.beginPath();
    ctx.moveTo(-8, -64);
    ctx.lineTo(8, -64);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.restore();
}

function drawCaptainAmericaPortrait(ctx: CanvasRenderingContext2D, t: number, reduced: boolean) {
    const navy = ctx.createLinearGradient(-45, -60, 45, 70);
    navy.addColorStop(0, '#2563eb');
    navy.addColorStop(0.6, '#1d4ed8');
    navy.addColorStop(1, '#1e3a8a');

    // Legs & Red Tactical Boots
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 8, 22);
        ctx.lineTo(s * 34, 22);
        ctx.lineTo(s * 40, 86);
        ctx.lineTo(s * 14, 86);
        ctx.closePath();
        fillStroke(ctx, navy, 3.2);
        ctx.beginPath();
        ctx.rect(s > 0 ? 14 : -40, 58, 26, 28);
        fillStroke(ctx, '#b91c1c', 3);
    }

    // Broad Heroic Torso + Stripes + White Chest Star
    ctx.beginPath();
    ctx.moveTo(-46, -54);
    ctx.lineTo(46, -54);
    ctx.lineTo(34, 24);
    ctx.lineTo(-34, 24);
    ctx.closePath();
    fillStroke(ctx, navy, 3.5);

    // Red & White torso stripes
    for (const sx of [-18, -6, 6, 18]) {
        ctx.fillStyle = Math.abs(sx) === 18 ? '#dc2626' : '#f8fafc';
        ctx.fillRect(sx - 5, -14, 10, 32);
    }
    // Brown utility belt
    ctx.beginPath();
    ctx.rect(-36, 14, 72, 12);
    fillStroke(ctx, '#78350f', 2.8);

    // Crisp White Star on Chest
    drawStar(ctx, 0, -34, 15, 6);
    fillStroke(ctx, '#f8fafc', 2.4);

    // Right arm raised heroically / Left arm holding Shield
    ctx.beginPath();
    ctx.moveTo(-46, -50);
    ctx.lineTo(-76, -14);
    ctx.lineTo(-64, 14);
    ctx.lineTo(-38, -20);
    ctx.closePath();
    fillStroke(ctx, navy, 3.2);
    ctx.beginPath();
    ctx.arc(-70, 6, 12, 0, Math.PI * 2);
    fillStroke(ctx, '#b91c1c', 3);

    // Winged 'A' Helmet + Determined Chin
    ctx.beginPath();
    ctx.ellipse(0, -78, 21, 25, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#f1b78e', 3.2);
    // Blue cowl top
    ctx.beginPath();
    ctx.arc(0, -82, 22, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(14, -72);
    ctx.lineTo(0, -75);
    ctx.lineTo(-14, -72);
    ctx.closePath();
    fillStroke(ctx, navy, 3.2);
    // Wings on helmet sides
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 20, -84);
        ctx.lineTo(s * 31, -95);
        ctx.lineTo(s * 26, -77);
        ctx.closePath();
        fillStroke(ctx, '#f8fafc', 2.2);
    }
    // Bold White 'A'
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('A', 0, -92);
    // Eyes & stern mouth
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-7, -77, 2.3, 0, Math.PI * 2);
    ctx.arc(7, -77, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-7, -64);
    ctx.lineTo(7, -65);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Huge Iconic Concentric Vibranium Star Shield (Gleaming Foreground!)
    const sx = 36;
    const sy = -2;
    const shieldPulse = reduced ? 0 : Math.sin(t * 5) * 1.5;
    ctx.save();
    ctx.translate(sx, sy + shieldPulse);
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    fillStroke(ctx, '#dc2626', 3.6);
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    fillStroke(ctx, '#e2e8f0', 2);
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    fillStroke(ctx, '#dc2626', 2);
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    fillStroke(ctx, '#1d4ed8', 2);
    drawStar(ctx, 0, 0, 13, 5.2);
    fillStroke(ctx, '#ffffff', 1.4);

    // Metallic diagonal sheen streak across shield
    ctx.beginPath();
    ctx.moveTo(-28, -32);
    ctx.lineTo(-10, -42);
    ctx.lineTo(28, 30);
    ctx.lineTo(10, 40);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fill();
    ctx.restore();
}

function drawThorPortrait(ctx: CanvasRenderingContext2D, t: number, reduced: boolean) {
    const capeWave = reduced ? 0 : Math.sin(t * 6) * 6;
    // Billowing Crimson Cape
    const capeGrad = ctx.createLinearGradient(0, -60, 0, 95);
    capeGrad.addColorStop(0, '#ef4444');
    capeGrad.addColorStop(1, '#7f1d1d');
    ctx.beginPath();
    ctx.moveTo(-46, -54);
    ctx.lineTo(46, -54);
    ctx.quadraticCurveTo(78 + capeWave, 20, 68 + capeWave, 92);
    ctx.lineTo(-68 + capeWave, 92);
    ctx.quadraticCurveTo(-78 + capeWave, 20, -46, -54);
    ctx.closePath();
    fillStroke(ctx, capeGrad, 3.4);

    // Asgardian Armor & Legs
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 8, 22);
        ctx.lineTo(s * 34, 22);
        ctx.lineTo(s * 38, 86);
        ctx.lineTo(s * 12, 86);
        ctx.closePath();
        fillStroke(ctx, '#1e293b', 3.2);
    }

    const armorGrad = ctx.createLinearGradient(-40, -56, 40, 26);
    armorGrad.addColorStop(0, '#475569');
    armorGrad.addColorStop(1, '#0f172a');
    ctx.beginPath();
    ctx.moveTo(-46, -54);
    ctx.lineTo(46, -54);
    ctx.lineTo(36, 26);
    ctx.lineTo(-36, 26);
    ctx.closePath();
    fillStroke(ctx, armorGrad, 3.5);

    // 6 Iconic Silver Armor Discs on chest
    for (const ry of [-40, -18, 4]) {
        for (const rx of [-18, 18]) {
            ctx.beginPath();
            ctx.arc(rx, ry, 8.5, 0, Math.PI * 2);
            fillStroke(ctx, '#cbd5e1', 2.2);
        }
    }

    // Flowing Golden Hair + Winged Norse Helm + Glowing Lightning Eyes + Beard
    ctx.beginPath();
    ctx.moveTo(-28, -88);
    ctx.quadraticCurveTo(-36, -58, -22, -46);
    ctx.lineTo(22, -46);
    ctx.quadraticCurveTo(36, -58, 28, -88);
    ctx.closePath();
    fillStroke(ctx, '#eab308', 3);

    ctx.beginPath();
    ctx.ellipse(0, -78, 21, 24, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#f1b78e', 3.2);
    // Golden beard
    ctx.beginPath();
    ctx.moveTo(-16, -68);
    ctx.quadraticCurveTo(0, -52, 16, -68);
    ctx.lineTo(12, -57);
    ctx.quadraticCurveTo(0, -49, -12, -57);
    ctx.closePath();
    fillStroke(ctx, '#ca8a04', 2.2);

    // Silver Norse Helmet & Wings
    ctx.beginPath();
    ctx.arc(0, -84, 22, Math.PI, 0);
    ctx.closePath();
    fillStroke(ctx, '#cbd5e1', 3);
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 20, -86);
        ctx.lineTo(s * 42, -108);
        ctx.lineTo(s * 34, -84);
        ctx.lineTo(s * 21, -78);
        ctx.closePath();
        fillStroke(ctx, '#f1f5f9', 2.6);
        // Odinforce glowing cyan eyes
        ctx.beginPath();
        ctx.arc(s * 8, -77, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#67e8f9';
        ctx.fill();
    }

    // Raised Right Arm wielding Mjolnir + Crackling Lightning!
    ctx.beginPath();
    ctx.moveTo(42, -50);
    ctx.lineTo(74, -82);
    ctx.lineTo(62, -94);
    ctx.lineTo(34, -36);
    ctx.closePath();
    fillStroke(ctx, '#f1b78e', 3.2);

    // Mjolnir Hammer Head + Handle
    ctx.beginPath();
    ctx.rect(63, -102, 10, 26);
    fillStroke(ctx, '#78350f', 2.4);
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(46, -126, 44, 26, 5) : ctx.rect(46, -126, 44, 26);
    fillStroke(ctx, '#94a3b8', 3.4);

    // Crackling cyan Bifrost lightning arcs from Mjolnir
    const zig = reduced ? 0 : Math.sin(t * 25) * 6;
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 3.5;
    for (const [dx, dy] of [[-52, -32], [44, -36], [52, 16]]) {
        ctx.beginPath();
        ctx.moveTo(68, -114);
        ctx.lineTo(68 + dx * 0.5 + zig, -114 + dy * 0.5);
        ctx.lineTo(68 + dx, -114 + dy);
        ctx.stroke();
    }
}

function drawSpideyPortrait(ctx: CanvasRenderingContext2D, t: number, reduced: boolean) {
    const swingTilt = reduced ? 0 : Math.sin(t * 3.8) * 0.06;
    ctx.save();
    ctx.rotate(swingTilt);

    // Taut White Silk Web Line shooting diagonally skyward!
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(58, -54);
    ctx.lineTo(118, -138);
    ctx.stroke();

    // Crouched dynamic acrobatic legs (Royal Blue + Red Boots)
    ctx.beginPath();
    ctx.moveTo(-18, 12);
    ctx.lineTo(-56, 36);
    ctx.lineTo(-42, 76);
    ctx.lineTo(-16, 44);
    ctx.closePath();
    fillStroke(ctx, '#1d4ed8', 3.2);
    ctx.beginPath();
    ctx.moveTo(16, 12);
    ctx.lineTo(54, 42);
    ctx.lineTo(34, 82);
    ctx.lineTo(14, 44);
    ctx.closePath();
    fillStroke(ctx, '#1d4ed8', 3.2);

    // Red Boots
    ctx.beginPath();
    ctx.ellipse(-44, 70, 12, 16, 0.3, 0, Math.PI * 2);
    fillStroke(ctx, '#dc2626', 3);
    ctx.beginPath();
    ctx.ellipse(36, 74, 12, 16, -0.3, 0, Math.PI * 2);
    fillStroke(ctx, '#dc2626', 3);

    // Torso (Red center + Blue side panels)
    ctx.beginPath();
    ctx.moveTo(-34, -46);
    ctx.lineTo(34, -46);
    ctx.lineTo(24, 20);
    ctx.lineTo(-24, 20);
    ctx.closePath();
    fillStroke(ctx, '#1d4ed8', 3.4);

    ctx.beginPath();
    ctx.moveTo(-22, -46);
    ctx.lineTo(22, -46);
    ctx.lineTo(14, 20);
    ctx.lineTo(-14, 20);
    ctx.closePath();
    fillStroke(ctx, '#dc2626', 2.8);

    // Chest Spider Emblem
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, -18, 6, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const s of [-1, 1] as const) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(s * 4, -22); ctx.lineTo(s * 16, -34);
        ctx.moveTo(s * 5, -18); ctx.lineTo(s * 17, -20);
        ctx.moveTo(s * 5, -14); ctx.lineTo(s * 16, -6);
        ctx.stroke();
    }

    // Agile Web-shooting Arms
    ctx.beginPath();
    ctx.moveTo(28, -42);
    ctx.lineTo(62, -56);
    ctx.lineTo(54, -42);
    ctx.lineTo(22, -26);
    ctx.closePath();
    fillStroke(ctx, '#dc2626', 3.2);
    ctx.beginPath();
    ctx.moveTo(-28, -42);
    ctx.lineTo(-64, -8);
    ctx.lineTo(-54, 4);
    ctx.lineTo(-22, -24);
    ctx.closePath();
    fillStroke(ctx, '#dc2626', 3.2);

    // Masked Head + Black Spider-Web Grid + Large Expressive White Lenses!
    ctx.beginPath();
    ctx.ellipse(0, -72, 24, 28, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#dc2626', 3.6);

    // Crisp radial web pattern on mask
    ctx.strokeStyle = 'rgba(15,23,42,0.72)';
    ctx.lineWidth = 1.6;
    for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(0, -72);
        ctx.lineTo(Math.cos(ang) * 22, -72 + Math.sin(ang) * 26);
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, -72, 14, 0, Math.PI * 2);
    ctx.stroke();

    // Big iconic Spidey black-rimmed white eyes
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 4, -67);
        ctx.quadraticCurveTo(s * 12, -84, s * 20, -78);
        ctx.quadraticCurveTo(s * 18, -63, s * 4, -67);
        ctx.closePath();
        fillStroke(ctx, '#ffffff', 4.2, INK);
    }

    ctx.restore();
}

function drawBlackPantherPortrait(ctx: CanvasRenderingContext2D, t: number, reduced: boolean) {
    const suit = ctx.createLinearGradient(-40, -90, 40, 80);
    suit.addColorStop(0, '#334155');
    suit.addColorStop(0.5, '#0f172a');
    suit.addColorStop(1, '#020617');
    const pulse = reduced ? 0.85 : 0.65 + 0.35 * Math.sin(t * 7);

    // Legs
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 8, 20);
        ctx.lineTo(s * 34, 20);
        ctx.lineTo(s * 40, 84);
        ctx.lineTo(s * 14, 84);
        ctx.closePath();
        fillStroke(ctx, suit, 3.2);
    }

    // Sleek Vibranium Torso + Glowing Violet Kinetic Veins
    ctx.beginPath();
    ctx.moveTo(-42, -52);
    ctx.lineTo(42, -52);
    ctx.lineTo(30, 24);
    ctx.lineTo(-30, 24);
    ctx.closePath();
    fillStroke(ctx, suit, 3.5);

    ctx.strokeStyle = `rgba(192, 132, 252, ${pulse})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-26, -38); ctx.lineTo(-8, -14); ctx.lineTo(-14, 12);
    ctx.moveTo(26, -38); ctx.lineTo(8, -14); ctx.lineTo(14, 12);
    ctx.stroke();

    // Wakandan Silver Fang Necklace around collar
    for (const ax of [-22, -11, 0, 11, 22]) {
        ctx.beginPath();
        ctx.moveTo(ax - 4, -52);
        ctx.lineTo(ax + 4, -52);
        ctx.lineTo(ax, -40);
        ctx.closePath();
        fillStroke(ctx, '#e2e8f0', 1.8);
    }

    // Slashing Claw Arms + Triple Vibranium Claws
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 40, -48);
        ctx.lineTo(s * 70, -14);
        ctx.lineTo(s * 54, 12);
        ctx.lineTo(s * 30, -18);
        ctx.closePath();
        fillStroke(ctx, suit, 3.2);

        for (const off of [-6, 0, 6]) {
            ctx.beginPath();
            ctx.moveTo(s * 56, 4 + off);
            ctx.lineTo(s * 82, 18 + off);
            ctx.strokeStyle = '#e9d5ff';
            ctx.lineWidth = 3.2;
            ctx.stroke();
        }
    }

    // Pointed Panther Mask + Silver Trim + Violet Eyes
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 10, -96);
        ctx.lineTo(s * 22, -116);
        ctx.lineTo(s * 24, -84);
        ctx.closePath();
        fillStroke(ctx, suit, 3);
    }
    ctx.beginPath();
    ctx.ellipse(0, -76, 22, 25, 0, 0, Math.PI * 2);
    fillStroke(ctx, suit, 3.5);
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 4, -78);
        ctx.lineTo(s * 16, -83);
        ctx.lineTo(s * 13, -74);
        ctx.closePath();
        fillStroke(ctx, '#f3e8ff', 1.6, '#9333ea');
    }
}

function drawBlackWidowPortrait(ctx: CanvasRenderingContext2D, t: number, reduced: boolean) {
    const suit = '#1e293b';
    const stingGlow = reduced ? 1 : 0.7 + 0.3 * Math.sin(t * 14);

    // Flowing Auburn Hair behind shoulders
    ctx.beginPath();
    ctx.ellipse(0, -68, 34, 38, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#991b1b', 3.2);

    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 6, 20);
        ctx.lineTo(s * 28, 20);
        ctx.lineTo(s * 32, 86);
        ctx.lineTo(s * 10, 86);
        ctx.closePath();
        fillStroke(ctx, suit, 3);
    }

    // Sleek Tactical Catsuit Torso + Red Hourglass Buckle
    ctx.beginPath();
    ctx.moveTo(-34, -50);
    ctx.lineTo(34, -50);
    ctx.lineTo(24, 22);
    ctx.lineTo(-24, 22);
    ctx.closePath();
    fillStroke(ctx, suit, 3.4);

    // Red Hourglass Emblem on Belt
    ctx.beginPath();
    ctx.moveTo(-8, 10); ctx.lineTo(8, 10); ctx.lineTo(0, 18);
    ctx.lineTo(8, 26); ctx.lineTo(-8, 26); ctx.lineTo(0, 18);
    ctx.closePath();
    fillStroke(ctx, '#ef4444', 2);

    // Outstretched Arms holding Glowing Cyan Widow's Bite Electro-Batons!
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 34, -44);
        ctx.lineTo(s * 68, -10);
        ctx.lineTo(s * 58, 4);
        ctx.lineTo(s * 28, -22);
        ctx.closePath();
        fillStroke(ctx, suit, 3);

        const bx = s * 66;
        const by = -4;
        ctx.beginPath();
        ctx.arc(bx, by, 16, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(34,211,238,${0.42 * stingGlow})`;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(bx - s * 10, by - 16);
        ctx.lineTo(bx + s * 12, by + 16);
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 4.5;
        ctx.stroke();
    }

    // Face + Auburn Hair Bangs
    ctx.beginPath();
    ctx.ellipse(0, -76, 19, 23, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#f1b78e', 3);
    ctx.beginPath();
    ctx.arc(0, -84, 21, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(8, -76, 0, -80);
    ctx.quadraticCurveTo(-8, -76, -21, -84);
    ctx.closePath();
    fillStroke(ctx, '#b91c1c', 2.4);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-7, -75, 2.2, 0, Math.PI * 2);
    ctx.arc(7, -75, 2.2, 0, Math.PI * 2);
    ctx.fill();
}

function drawDoctorStrangePortrait(ctx: CanvasRenderingContext2D, t: number, reduced: boolean) {
    const hover = reduced ? 0 : Math.sin(t * 3.5) * 4;
    ctx.save();
    ctx.translate(0, hover);

    // Iconic High-Collared Crimson Cloak of Levitation
    const capeGrad = ctx.createLinearGradient(0, -90, 0, 92);
    capeGrad.addColorStop(0, '#dc2626');
    capeGrad.addColorStop(1, '#7f1d1d');
    ctx.beginPath();
    ctx.moveTo(-48, -94);
    ctx.lineTo(-22, -62);
    ctx.lineTo(22, -62);
    ctx.lineTo(48, -94);
    ctx.quadraticCurveTo(78, 12, 64, 88);
    ctx.lineTo(-64, 88);
    ctx.quadraticCurveTo(-78, 12, -48, -94);
    ctx.closePath();
    fillStroke(ctx, capeGrad, 3.5);

    // Sorcerer Supreme Navy/Teal Tunic
    ctx.beginPath();
    ctx.moveTo(-36, -54);
    ctx.lineTo(36, -54);
    ctx.lineTo(42, 76);
    ctx.lineTo(-42, 76);
    ctx.closePath();
    fillStroke(ctx, '#1e3a8a', 3.4);

    // Eye of Agamotto Golden Amulet with Glowing Green Time Stone
    ctx.beginPath();
    ctx.ellipse(0, -34, 12, 9, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#fbbf24', 2.6);
    ctx.beginPath();
    ctx.arc(0, -34, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#4ade80';
    ctx.fill();

    // Head with Dark Hair + Silver-White Temple Streaks + Goatee
    ctx.beginPath();
    ctx.ellipse(0, -76, 19, 23, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#f1b78e', 3.2);
    ctx.beginPath();
    ctx.arc(0, -83, 20, Math.PI, 0);
    ctx.closePath();
    fillStroke(ctx, '#1e293b', 2.5);
    // Silver temple streaks
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-20, -84, 5, 10);
    ctx.fillRect(15, -84, 5, 10);
    // Goatee & Mustache
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-7, -64); ctx.lineTo(7, -64); ctx.lineTo(0, -54); ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-6, -75, 2.2, 0, Math.PI * 2);
    ctx.arc(6, -75, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Twin Spinning Golden Eldritch Mandalas held in front!
    const spin = reduced ? 0.3 : t * 2.4;
    for (const s of [-1, 1] as const) {
        const mx = s * 56;
        const my = -8;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(spin * s);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeRect(-18, -18, 36, 36);
        ctx.rotate(Math.PI / 4);
        ctx.strokeRect(-18, -18, 36, 36);
        ctx.restore();
    }

    ctx.restore();
}

function drawScarletWitchPortrait(ctx: CanvasRenderingContext2D, t: number, reduced: boolean) {
    const hover = reduced ? 0 : Math.sin(t * 3.8) * 4;
    ctx.save();
    ctx.translate(0, hover);

    // Dark Crimson Coat & Auburn Hair
    ctx.beginPath();
    ctx.moveTo(-38, -50);
    ctx.lineTo(38, -50);
    ctx.lineTo(58, 86);
    ctx.lineTo(-58, 86);
    ctx.closePath();
    fillStroke(ctx, '#881337', 3.4);

    ctx.beginPath();
    ctx.ellipse(0, -68, 34, 38, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#7c2d12', 3);

    // Scarlet Armored Corset Bodice
    ctx.beginPath();
    ctx.moveTo(-30, -52);
    ctx.lineTo(30, -52);
    ctx.lineTo(20, 24);
    ctx.lineTo(-20, 24);
    ctx.closePath();
    fillStroke(ctx, '#e11d48', 3.2);

    // Face + Glowing Crimson Eyes + Iconic Scarlet M-Tiara Crown!
    ctx.beginPath();
    ctx.ellipse(0, -76, 19, 23, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#f1b78e', 3);

    ctx.beginPath();
    ctx.moveTo(-22, -84);
    ctx.lineTo(-26, -114);
    ctx.lineTo(-10, -96);
    ctx.lineTo(0, -104);
    ctx.lineTo(10, -96);
    ctx.lineTo(26, -114);
    ctx.lineTo(22, -84);
    ctx.lineTo(0, -79);
    ctx.closePath();
    fillStroke(ctx, '#e11d48', 2.8);

    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.arc(s * 7, -75, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = '#fb7185';
        ctx.fill();
    }

    // Swirling Chaos Magic Spheres
    for (const s of [-1, 1] as const) {
        const cx = s * 58;
        const cy = -10 + (reduced ? 0 : Math.sin(t * 6 + s) * 6);
        const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
        cg.addColorStop(0, '#ffffff');
        cg.addColorStop(0.35, '#fb7185');
        cg.addColorStop(1, 'rgba(225,29,72,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

function drawWolverinePortrait(ctx: CanvasRenderingContext2D, t: number, reduced: boolean) {
    const slash = reduced ? 0 : Math.sin(t * 7) * 3;
    const yelGrad = ctx.createLinearGradient(-40, -60, 40, 70);
    yelGrad.addColorStop(0, '#fde047');
    yelGrad.addColorStop(1, '#eab308');

    // Legs & Blue Boots
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 8, 20);
        ctx.lineTo(s * 34, 20);
        ctx.lineTo(s * 40, 84);
        ctx.lineTo(s * 14, 84);
        ctx.closePath();
        fillStroke(ctx, yelGrad, 3.2);
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(s > 0 ? 14 : -40, 56, 26, 28);
    }

    // Classic Yellow & Blue X-Suit Torso + Tiger Stripes + Red Belt
    ctx.beginPath();
    ctx.moveTo(-46, -54);
    ctx.lineTo(46, -54);
    ctx.lineTo(34, 24);
    ctx.lineTo(-34, 24);
    ctx.closePath();
    fillStroke(ctx, yelGrad, 3.5);

    // Tiger stripes
    ctx.fillStyle = INK;
    for (const sy of [-32, -16, 0]) {
        ctx.beginPath();
        ctx.moveTo(-40, sy); ctx.lineTo(-14, sy + 6); ctx.lineTo(-36, sy + 9); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(40, sy); ctx.lineTo(14, sy + 6); ctx.lineTo(36, sy + 9); ctx.closePath(); ctx.fill();
    }
    // Red X-Belt
    ctx.beginPath();
    ctx.rect(-34, 14, 68, 12);
    fillStroke(ctx, '#dc2626', 2.8);

    // Muscular Arms + Triple Gleaming Adamantium Claws!
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.ellipse(s * 46, -46, 16, 14, s * 0.3, 0, Math.PI * 2);
        fillStroke(ctx, '#1d4ed8', 3);

        ctx.beginPath();
        ctx.moveTo(s * 48, -36);
        ctx.lineTo(s * 70, 6 + slash * s);
        ctx.lineTo(s * 50, 20 + slash * s);
        ctx.lineTo(s * 34, -14);
        ctx.closePath();
        fillStroke(ctx, '#f1b78e', 3.2);

        // 3 Curved Metallic Adamantium Claws
        for (const cOff of [-7, 0, 7]) {
            ctx.beginPath();
            ctx.moveTo(s * 60, 10 + cOff + slash * s);
            ctx.lineTo(s * 98, 22 + cOff + slash * s);
            ctx.lineTo(s * 62, 14 + cOff + slash * s);
            ctx.closePath();
            fillStroke(ctx, '#f8fafc', 2.2, '#334155');
        }
    }

    // Iconic Yellow Mask + Flared Black Cowl Wings + Snarling Exposed Jaw
    ctx.beginPath();
    ctx.ellipse(0, -76, 22, 26, 0, 0, Math.PI * 2);
    fillStroke(ctx, yelGrad, 3.5);
    // Exposed jaw
    ctx.beginPath();
    ctx.ellipse(0, -63, 14, 10, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#f1b78e', 2.4);
    // Snarling white teeth
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-9, -65, 18, 6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-9, -65, 18, 6);

    // Wide Flared Black Mask Wings + White Eyes
    for (const s of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(s * 4, -76);
        ctx.lineTo(s * 40, -112);
        ctx.lineTo(s * 24, -70);
        ctx.closePath();
        fillStroke(ctx, '#0f172a', 3);

        ctx.beginPath();
        ctx.moveTo(s * 6, -77);
        ctx.lineTo(s * 17, -83);
        ctx.lineTo(s * 15, -74);
        ctx.closePath();
        fillStroke(ctx, '#ffffff', 1.5);
    }
}

export function drawMarvelHeroPortrait(
    ctx: CanvasRenderingContext2D,
    kind: MarvelHeroKind,
    opts: MarvelPortraitOpts,
): void {
    const unit = opts.scale / 100;
    const reduced = !!opts.reducedMotion;
    const t = opts.timeSec;

    ctx.save();
    ctx.translate(opts.cx, opts.cy);
    ctx.scale(unit, unit);

    switch (kind) {
        case 'hero_hulk':
            drawHulkPortrait(ctx, t, reduced);
            break;
        case 'hero_iron':
            drawIronManPortrait(ctx, t, reduced);
            break;
        case 'hero_cap':
            drawCaptainAmericaPortrait(ctx, t, reduced);
            break;
        case 'hero_thor':
            drawThorPortrait(ctx, t, reduced);
            break;
        case 'hero_spidey':
            drawSpideyPortrait(ctx, t, reduced);
            break;
        case 'hero_panther':
            drawBlackPantherPortrait(ctx, t, reduced);
            break;
        case 'hero_widow':
            drawBlackWidowPortrait(ctx, t, reduced);
            break;
        case 'hero_strange':
            drawDoctorStrangePortrait(ctx, t, reduced);
            break;
        case 'hero_scarlet':
            drawScarletWitchPortrait(ctx, t, reduced);
            break;
        case 'hero_wolverine':
            drawWolverinePortrait(ctx, t, reduced);
            break;
    }

    ctx.restore();
}
