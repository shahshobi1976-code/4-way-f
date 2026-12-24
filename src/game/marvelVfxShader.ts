// Custom WebGL GLSL shader engine & 3D-cinematic Canvas2D fallback for Cosmic Guardian Victory Celebrations.
import { MARVEL_HERO_KINDS, type MarvelHeroKind } from './marvelTokens';

export interface MarvelCameraShake {
    x: number;
    y: number;
    rotDeg: number;
    impactPulse: number; // 0..1 peak right at impact slam / thunder strike
}

export function getMarvelHeroShaderIndex(kind: MarvelHeroKind): number {
    const idx = MARVEL_HERO_KINDS.indexOf(kind);
    return idx >= 0 ? idx : 0;
}

/**
 * Computes synchronized 3D cinematic camera shake & impact pulse for Cosmic Guardian victories.
 * Jade Colossus triggers heavy periodic seismic ground slams; Storm Titan triggers lightning thunderclaps;
 * Sky Blazer / Cyber Fang / Aegis Knight pulse on initial guardian burst and periodic shockwaves.
 */
export function computeMarvelVictoryCameraShake(
    kind: MarvelHeroKind,
    timeSec: number,
    reducedMotion = false,
): MarvelCameraShake {
    if (reducedMotion) {
        return { x: 0, y: 0, rotDeg: 0, impactPulse: 0.2 };
    }
    if (kind === 'hero_hulk') {
        // Heavy initial smash at t=0 + repeating seismic slams every 1.25s
        const cycle = timeSec < 0.5 ? timeSec : (timeSec - 0.5) % 1.25;
        const slamEnv = Math.exp(-cycle * 5.8);
        const amp = 14 * slamEnv;
        return {
            x: Math.sin(timeSec * 58) * amp,
            y: Math.cos(timeSec * 71) * amp * 0.85,
            rotDeg: Math.sin(timeSec * 44) * 1.4 * slamEnv,
            impactPulse: Math.min(1, slamEnv * 1.1),
        };
    }
    if (kind === 'hero_thor') {
        const cycle = timeSec < 0.4 ? timeSec : (timeSec - 0.4) % 1.35;
        const strikeEnv = Math.exp(-cycle * 7.2);
        const amp = 9 * strikeEnv;
        return {
            x: Math.sin(timeSec * 66) * amp,
            y: Math.cos(timeSec * 52) * amp * 0.65,
            rotDeg: Math.sin(timeSec * 49) * 0.85 * strikeEnv,
            impactPulse: Math.min(1, strikeEnv),
        };
    }
    if (kind === 'hero_iron' || kind === 'hero_wolverine' || kind === 'hero_cap') {
        const cycle = timeSec < 0.35 ? timeSec : (timeSec - 0.35) % 1.5;
        const burstEnv = Math.exp(-cycle * 6.5);
        const amp = 5.5 * burstEnv;
        return {
            x: Math.sin(timeSec * 54) * amp,
            y: Math.cos(timeSec * 62) * amp * 0.5,
            rotDeg: Math.sin(timeSec * 40) * 0.45 * burstEnv,
            impactPulse: Math.min(1, burstEnv * 0.85),
        };
    }
    const env = Math.exp(-timeSec * 3.5);
    return {
        x: Math.sin(timeSec * 42) * 3.5 * env,
        y: Math.cos(timeSec * 48) * 2.5 * env,
        rotDeg: 0,
        impactPulse: Math.max(0.18, env),
    };
}

function rgbTuple(color: number | string | undefined, fallback: [number, number, number]): [number, number, number] {
    if (typeof color === 'number' && Number.isFinite(color)) {
        const c = Math.max(0, Math.min(0xffffff, Math.round(color)));
        return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
    }
    if (typeof color === 'string') {
        const clean = color.trim().replace('#', '');
        if (/^[0-9a-fA-F]{6}$/.test(clean)) {
            const c = parseInt(clean, 16);
            return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
        }
    }
    return fallback;
}

export const MARVEL_VFX_VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

export const MARVEL_VFX_FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_resolution;
uniform float u_heroIdx;
uniform vec3 u_seatColor;
uniform vec3 u_heroColor;
uniform float u_impact;
uniform float u_shake;

float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.05;
        a *= 0.5;
    }
    return v;
}

// Distance to cracked Voronoi borders for Hulk's seismic impact crater
float voronoiEdge(vec2 x) {
    vec2 n = floor(x);
    vec2 f = fract(x);
    float md = 8.0;
    vec2 mr = vec2(0.0);
    vec2 mg = vec2(0.0);
    for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + 17.3));
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md) {
                md = d;
                mr = r;
                mg = g;
            }
        }
    }
    md = 8.0;
    for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
            vec2 g = mg + vec2(float(i), float(j));
            vec2 o = vec2(hash21(n + g), hash21(n + g + 17.3));
            vec2 r = g + o - f;
            if (dot(mr - r, mr - r) > 0.0001) {
                md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
            }
        }
    }
    return md;
}

float hexLattice(vec2 p) {
    p *= vec2(1.0, 1.73205);
    vec2 g = floor(p);
    vec2 f = fract(p) - 0.5;
    float c = abs(f.x) + abs(f.y);
    vec2 a = abs(fract(p + 0.5) - 0.5);
    return min(max(a.x * 1.1547, a.y), c * 0.58);
}

void main() {
    vec2 aspect = vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0);
    vec2 shakeOff = vec2(sin(u_time * 57.0), cos(u_time * 69.0)) * 0.018 * u_shake;
    vec2 uv = (v_uv - 0.5) * aspect + shakeOff;
    vec2 center = vec2(0.0, -0.02);
    vec2 p = uv - center;
    float r = length(p);
    float ang = atan(p.y, p.x);

    // Cinema dark vignette backdrop + volumetric hero rays
    vec3 col = vec3(0.02, 0.03, 0.07) * (1.0 - smoothstep(0.15, 1.25, r));
    float rayNoise = fbm(vec2(ang * 4.0 + u_time * 0.45, r * 2.5 - u_time * 1.4));
    float godRays = pow(max(0.0, sin(ang * 8.0 + u_time * 0.8) * 0.5 + 0.5), 2.5) * rayNoise * exp(-r * 1.35);
    col += mix(u_seatColor, u_heroColor, 0.65) * godRays * 0.42;

    // 3D Perspective Ground Plane (y < -0.10)
    float hasFloor = step(p.y, -0.06);
    float pz = 0.35 / max(0.03, -p.y - 0.04);
    vec2 floorUV = vec2(p.x * pz, pz);
    float floorFade = exp(-pz * 0.24) * hasFloor;

    int hid = int(floor(u_heroIdx + 0.5));

    if (hid == 0) {
        // SKY BLAZER: Thruster Ion Flares & 3D Hologram Rings
        float anamorphic = exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 1.8) * (0.65 + 0.35 * sin(u_time * 16.0));
        float flareCore = exp(-r * 5.5);
        // Twin plasma cones shooting from left & right hands
        vec2 pL = p - vec2(-0.32, 0.02);
        vec2 pR = p - vec2(0.32, 0.02);
        float coneL = exp(-abs(pL.y) * 18.0 / max(0.08, -pL.x + 0.1)) * step(pL.x, 0.05) * (0.6 + 0.4 * fbm(pL * 12.0 + u_time * 9.0));
        float coneR = exp(-abs(pR.y) * 18.0 / max(0.08, pR.x + 0.1)) * step(-0.05, pR.x) * (0.6 + 0.4 * fbm(pR * 12.0 - u_time * 9.0));
        // Holographic 3D targeting reticle rings
        float hudRing1 = smoothstep(0.014, 0.0, abs(r - 0.42)) * step(0.1, sin(ang * 6.0 + u_time * 2.5));
        float hudRing2 = smoothstep(0.010, 0.0, abs(r - 0.60)) * step(-0.2, cos(ang * 12.0 - u_time * 3.2));
        float floorHex = smoothstep(0.04, 0.0, abs(hexLattice(floorUV * 1.4) - 0.45)) * floorFade;

        vec3 cyan = vec3(0.35, 0.90, 1.0);
        vec3 gold = vec3(1.0, 0.80, 0.20);
        col += cyan * (anamorphic * 1.35 + flareCore * 0.9 + (coneL + coneR) * 0.85 + hudRing1 * 0.7 + floorHex * 0.55);
        col += gold * (hudRing2 * 0.65 + flareCore * 0.25);
        col += vec3(1.0) * (exp(-r * 11.0) * 0.65 + anamorphic * 0.55);
    } else if (hid == 2) {
        // STORM TITAN: Hammer Arc Lightning & Skybridge Storm
        float storm = fbm(p * 3.2 + vec2(u_time * 0.9, -u_time * 0.6));
        col += vec3(0.05, 0.22, 0.42) * storm * exp(-r * 0.8) * 0.7;
        // 5 high-voltage branching electric arcs radiating from Storm Hammer
        for (int b = 0; b < 5; b++) {
            float fb = float(b);
            float baseAng = fb * 1.2566 + floor(u_time * 8.0 + fb) * 0.75;
            vec2 dir = vec2(cos(baseAng), sin(baseAng));
            vec2 perp = vec2(-dir.y, dir.x);
            float proj = dot(p, dir);
            float distSide = dot(p, perp);
            float zig = (fbm(vec2(proj * 9.0, u_time * 18.0 + fb * 3.1)) - 0.5) * 0.16;
            float bolt = exp(-abs(distSide - zig) * 58.0) * smoothstep(-0.02, 0.08, proj) * exp(-proj * 1.15);
            col += vec3(0.35, 0.92, 1.0) * bolt * (0.9 + u_impact * 0.8);
            col += vec3(1.0) * exp(-abs(distSide - zig) * 140.0) * smoothstep(0.0, 0.06, proj) * exp(-proj * 1.4);
        }
        // 3D Celestial Rune Ring on ground plane
        float fR = length(floorUV - vec2(0.0, 1.35));
        float bifrost = smoothstep(0.08, 0.0, abs(fR - 0.95)) * floorFade;
        vec3 rainbow = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + atan(floorUV.y - 1.35, floorUV.x) * 2.0 + u_time * 3.0);
        col += mix(vec3(0.4, 0.95, 1.0), rainbow, 0.45) * bifrost * 1.15;
    } else if (hid == 3) {
        // JADE COLOSSUS: Screen-Shaking Seismic Impact Crater Waves & Molten Energy Fissures
        vec2 craterUV = (floorUV - vec2(0.0, 1.25)) * 2.1;
        float vEdge = voronoiEdge(craterUV);
        float cR = length(floorUV - vec2(0.0, 1.25));
        float crackGlow = exp(-vEdge * 18.0) * exp(-cR * 0.48) * floorFade;
        // Expanding supersonic shockwave crater rings
        float wave1 = fract(u_time * 0.8);
        float wave2 = fract(u_time * 0.8 + 0.5);
        float ring1 = exp(-abs(r - wave1 * 1.1) * 26.0) * (1.0 - wave1);
        float ring2 = exp(-abs(cR - wave2 * 2.4) * 10.0) * (1.0 - wave2) * floorFade;
        // Rising emerald dust & energy particles
        float dust = pow(fbm(vec2(p.x * 5.0, p.y * 5.0 - u_time * 2.2)), 3.0) * exp(-r * 1.1);

        vec3 gammaGreen = vec3(0.22, 1.0, 0.42);
        vec3 hotCore = vec3(0.85, 1.0, 0.72);
        col += gammaGreen * (crackGlow * (1.25 + u_impact * 1.1) + (ring1 + ring2) * 0.95 + dust * 0.85);
        col += hotCore * exp(-vEdge * 42.0) * exp(-cR * 0.6) * floorFade * (0.9 + u_impact);
    } else if (hid == 4) {
        // NEON ACROBAT: 3D Dimensional Grapple-Portal & Chromatic Halftone Pulse
        float spinAng = ang + u_time * 0.65;
        float spokes = exp(-abs(sin(spinAng * 6.0)) * 22.0) * exp(-r * 0.9);
        float spiral = exp(-abs(sin(r * 22.0 - u_time * 5.0 + sin(spinAng * 6.0) * 0.4)) * 9.0) * exp(-r * 1.1);
        float portal = exp(-abs(r - 0.52) * 18.0);
        col += vec3(1.0, 0.22, 0.28) * (portal * 0.95 + spiral * 0.55);
        col += vec3(0.25, 0.85, 1.0) * (spokes * 0.8 + exp(-abs(r - 0.56) * 24.0) * 0.65);
    } else if (hid == 7 || hid == 8) {
        // ASTRAL SAGE (7) / STARLIGHT MYSTIC (8): Rotating Arcane Mandala / Starlight Hex
        bool isStrange = (hid == 7);
        vec3 mainCol = isStrange ? vec3(1.0, 0.75, 0.18) : vec3(0.98, 0.16, 0.38);
        vec3 secCol = isStrange ? vec3(0.25, 0.95, 0.52) : vec3(1.0, 0.52, 0.72);
        float a1 = ang + u_time * 0.9;
        float a2 = ang - u_time * 1.3;
        float poly4 = max(abs(cos(a1) * r), abs(sin(a1) * r));
        float sq1 = exp(-abs(poly4 - 0.36) * 42.0);
        float poly4b = max(abs(cos(a2 + 0.785) * r), abs(sin(a2 + 0.785) * r));
        float sq2 = exp(-abs(poly4b - 0.36) * 42.0);
        float ring = exp(-abs(r - 0.52) * 32.0) + exp(-abs(r - 0.28) * 36.0);
        float chaosWarp = fbm(p * 4.5 + vec2(sin(u_time * 1.5), cos(u_time * 1.2)));
        col += mainCol * (sq1 + sq2 + ring * 0.85 + chaosWarp * exp(-r * 1.2) * (isStrange ? 0.35 : 0.9));
        col += secCol * (exp(-r * 6.0) * 0.55);
    } else if (hid == 5 || hid == 9) {
        // NIGHT JAGUAR (5) / CYBER FANG (9): Kinetic Hex Wave & Triple Slash Beams
        bool isPanther = (hid == 5);
        vec3 slashCol = isPanther ? vec3(0.75, 0.45, 1.0) : vec3(1.0, 0.82, 0.22);
        float hex = smoothstep(0.04, 0.0, abs(hexLattice(p * 4.5) - 0.45)) * exp(-abs(r - fract(u_time * 0.7) * 1.2) * 8.0);
        col += slashCol * hex * (isPanther ? 1.15 : 0.45);
        for (int k = -1; k <= 1; k++) {
            float off = float(k) * 0.095;
            float slash = exp(-abs((p.y - p.x * 0.55) - off) * 46.0) * exp(-abs(p.x) * 1.4);
            col += mix(slashCol, vec3(1.0), 0.55) * slash * (0.85 + u_impact * 0.6);
        }
    } else {
        // AEGIS KNIGHT (1) / CRIMSON AGENT (6): Concentric Kinetic Shockwaves & Energy Flares
        float w1 = fract(u_time * 0.9);
        float w2 = fract(u_time * 0.9 + 0.45);
        float r1 = exp(-abs(r - w1 * 1.15) * 24.0) * (1.0 - w1);
        float r2 = exp(-abs(r - w2 * 1.15) * 24.0) * (1.0 - w2);
        float crossFlare = exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 2.2) + exp(-abs(p.x) * 24.0) * exp(-abs(p.y) * 2.2);
        col += u_heroColor * (r1 * 1.1 + crossFlare * 0.65);
        col += u_seatColor * (r2 * 0.95);
        col += vec3(1.0) * exp(-r * 6.5) * 0.5;
    }

    // Subtle filmic tone-map + radial alpha envelope
    col = col / (1.0 + col * 0.45);
    float alpha = clamp(0.55 + length(col) * 0.75, 0.55, 0.96);
    gl_FragColor = vec4(col, alpha);
}
`;

export interface MarvelVfxController {
    readonly backend: 'webgl' | 'canvas2d';
    render(timeSec: number, kind: MarvelHeroKind, seatColor: number | string | undefined, heroColor: number | string | undefined, reducedMotion?: boolean): MarvelCameraShake;
    resize(width: number, height: number, dpr?: number): void;
    destroy(): void;
}

export function createMarvelVfxRenderer(canvas: HTMLCanvasElement): MarvelVfxController {
    let gl: WebGLRenderingContext | null = null;
    try {
        gl = (canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true })
            || canvas.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: true, antialias: true })) as WebGLRenderingContext | null;
    } catch {
        gl = null;
    }

    if (gl) {
        const compile = (type: number, src: string) => {
            const sh = gl!.createShader(type);
            if (!sh) return null;
            gl!.shaderSource(sh, src);
            gl!.compileShader(sh);
            if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS)) {
                gl!.deleteShader(sh);
                return null;
            }
            return sh;
        };

        const vs = compile(gl.VERTEX_SHADER, MARVEL_VFX_VERTEX_SHADER);
        const fs = compile(gl.FRAGMENT_SHADER, MARVEL_VFX_FRAGMENT_SHADER);
        const prog = vs && fs ? gl.createProgram() : null;
        if (vs && fs && prog) {
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.linkProgram(prog);
            if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
                const buf = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, buf);
                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

                const locPos = gl.getAttribLocation(prog, 'a_pos');
                const locTime = gl.getUniformLocation(prog, 'u_time');
                const locRes = gl.getUniformLocation(prog, 'u_resolution');
                const locHeroIdx = gl.getUniformLocation(prog, 'u_heroIdx');
                const locSeatCol = gl.getUniformLocation(prog, 'u_seatColor');
                const locHeroCol = gl.getUniformLocation(prog, 'u_heroColor');
                const locImpact = gl.getUniformLocation(prog, 'u_impact');
                const locShake = gl.getUniformLocation(prog, 'u_shake');

                return {
                    backend: 'webgl',
                    resize(width: number, height: number, dpr = 1) {
                        const scale = Math.min(2, Math.max(1, dpr));
                        canvas.width = Math.max(1, Math.round(width * scale));
                        canvas.height = Math.max(1, Math.round(height * scale));
                        gl!.viewport(0, 0, canvas.width, canvas.height);
                    },
                    render(timeSec, kind, seatColor, heroColor, reducedMotion = false) {
                        const shake = computeMarvelVictoryCameraShake(kind, timeSec, reducedMotion);
                        const sc = rgbTuple(seatColor, [0.95, 0.78, 0.15]);
                        const hc = rgbTuple(heroColor, [0.22, 0.74, 0.97]);
                        gl!.useProgram(prog);
                        gl!.bindBuffer(gl!.ARRAY_BUFFER, buf);
                        gl!.enableVertexAttribArray(locPos);
                        gl!.vertexAttribPointer(locPos, 2, gl!.FLOAT, false, 0, 0);
                        gl!.uniform1f(locTime, reducedMotion ? 0.4 : timeSec);
                        gl!.uniform2f(locRes, canvas.width, canvas.height);
                        gl!.uniform1f(locHeroIdx, getMarvelHeroShaderIndex(kind));
                        gl!.uniform3f(locSeatCol, sc[0], sc[1], sc[2]);
                        gl!.uniform3f(locHeroCol, hc[0], hc[1], hc[2]);
                        gl!.uniform1f(locImpact, shake.impactPulse);
                        gl!.uniform1f(locShake, reducedMotion ? 0 : Math.min(1, Math.hypot(shake.x, shake.y) / 14));
                        gl!.clearColor(0, 0, 0, 0);
                        gl!.clear(gl!.COLOR_BUFFER_BIT);
                        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
                        return shake;
                    },
                    destroy() {
                        gl!.deleteBuffer(buf);
                        gl!.deleteProgram(prog);
                        gl!.deleteShader(vs);
                        gl!.deleteShader(fs);
                    },
                };
            }
            gl.deleteProgram(prog);
        }
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
    }

    // High-contrast 3D-perspective Canvas2D shader fallback (software/headless environments)
    const ctx = canvas.getContext('2d');
    return {
        backend: 'canvas2d',
        resize(width: number, height: number, dpr = 1) {
            const scale = Math.min(2, Math.max(1, dpr));
            canvas.width = Math.max(1, Math.round(width * scale));
            canvas.height = Math.max(1, Math.round(height * scale));
            ctx?.setTransform(scale, 0, 0, scale, 0, 0);
        },
        render(timeSec, kind, seatColor, heroColor, reducedMotion = false) {
            const shake = computeMarvelVictoryCameraShake(kind, timeSec, reducedMotion);
            if (!ctx) return shake;
            const w = canvas.clientWidth || canvas.width;
            const h = canvas.clientHeight || canvas.height;
            const cx = w * 0.5 + shake.x * 0.4;
            const cy = h * 0.5 + shake.y * 0.4;
            const minDim = Math.min(w, h);
            const hc = rgbTuple(heroColor, [0.22, 0.74, 0.97]);
            const cssHero = `rgb(${Math.round(hc[0] * 255)},${Math.round(hc[1] * 255)},${Math.round(hc[2] * 255)})`;
            const sc = rgbTuple(seatColor, [0.95, 0.78, 0.15]);
            const cssSeat = `rgb(${Math.round(sc[0] * 255)},${Math.round(sc[1] * 255)},${Math.round(sc[2] * 255)})`;

            ctx.clearRect(0, 0, w, h);
            const bg = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, minDim * 0.65);
            bg.addColorStop(0, cssHero);
            bg.addColorStop(0.55, cssSeat);
            bg.addColorStop(1, 'rgba(4,7,18,0.85)');
            ctx.save();
            ctx.globalAlpha = 0.68;
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
            return shake;
        },
        destroy() {
            // nothing to dispose for 2d context
        },
    };
}
