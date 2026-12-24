import type { Application } from 'pixi.js';

export type DevUiScaleSetting = 'auto' | 1.25 | 1.5 | 2 | 2.5;

export interface DevUiScaleOption {
    id: DevUiScaleSetting;
    label: string;
    shortLabel: string;
    tag: string;
}

export const DEV_UI_SCALE_OPTIONS: ReadonlyArray<DevUiScaleOption> = [
    { id: 'auto', label: 'Auto (Default)', shortLabel: 'Auto', tag: 'auto' },
    { id: 1.25, label: '1.25x', shortLabel: '1.25x', tag: '1.25x' },
    { id: 1.5, label: '1.5x', shortLabel: '1.5x', tag: '1.5x' },
    { id: 2, label: '2x', shortLabel: '2x', tag: '2x' },
    { id: 2.5, label: '2.5x', shortLabel: '2.5x', tag: '2.5x' },
];

export type DevUiScaleSurfaceKind =
    | 'small_popup'
    | 'rich_modal'
    | 'settings_tour'
    | 'howto'
    | 'coach_card'
    | 'notice'
    | 'demo_menu';

export interface DevEffectiveUiScaleInfo {
    setting: DevUiScaleSetting;
    scale: number;
    active: boolean;
    surfaceKind: DevUiScaleSurfaceKind | null;
    fallback1x?: boolean;
}

export interface PixiReadableMinimums {
    sw: number;
    sh: number;
    resolution: number;
    effW: number;
    effH: number;
    minBodyOutPx: number;
    minTitleOutPx: number;
    minButtonOutH: number;
    minBodyPx: number;
    minTitlePx: number;
    minButtonH: number;
    maxCardW: number;
    maxCardH: number;
}

export interface PixiResolvedUiScale {
    active: boolean;
    setting: DevUiScaleSetting;
    scale: number;
    normalScale: number;
    mins: PixiReadableMinimums;
    fallback1x?: boolean;
}

let devUiScaleFallback1x = false;

export function isDevUiScaleFallback1x(): boolean {
    return devUiScaleFallback1x;
}

export function setDevUiScaleFallback1x(active: boolean): boolean {
    if (devUiScaleFallback1x === active) return false;
    devUiScaleFallback1x = active;
    return true;
}

export function formatUiScaleFactor(scale: number): string {
    const safe = Number.isFinite(scale) && scale > 0 ? Math.round(scale * 100) / 100 : 1;
    if (Math.abs(safe - Math.round(safe * 10) / 10) < 0.005) {
        return `${safe.toFixed(1)}x`;
    }
    return `${safe.toFixed(2).replace(/0$/, '')}x`;
}

export function formatDevUiScaleReadout(info: DevEffectiveUiScaleInfo): string {
    if (info.fallback1x || devUiScaleFallback1x) {
        return '1.0x (fallback)';
    }
    if (!info.active) {
        return info.setting === 'auto' ? 'Auto (recording/lesson only)' : `${formatUiScaleFactor(info.setting)} (recording/lesson only)`;
    }
    const factor = formatUiScaleFactor(info.scale);
    return info.setting === 'auto' ? `Auto ${factor}` : factor;
}

export function computeReadableMinimums(
    sw: number,
    sh: number,
    resolution: number,
): PixiReadableMinimums {
    const safeSw = Math.max(1, sw);
    const safeSh = Math.max(1, sh);
    const res = Number.isFinite(resolution) && resolution > 0 ? resolution : 1;
    const effW = Math.max(1, safeSw * res);
    const effH = Math.max(1, safeSh * res);

    // Auto target minimums in actual recording/canvas pixels:
    // - Body >= max(12px, ceil(2.4% of canvas height))
    // - Title >= max(body + 2px, ceil(3.0% of canvas height))
    // - Buttons >= ceil(5.0% of canvas height)
    const minBodyOutPx = Math.max(12, Math.ceil(effH * 0.024));
    const minTitleOutPx = Math.max(minBodyOutPx + 2, Math.ceil(effH * 0.03));
    const minButtonOutH = Math.ceil(effH * 0.05);

    const minBodyPx = Math.ceil(minBodyOutPx / res);
    const minTitlePx = Math.ceil(minTitleOutPx / res);
    const minButtonH = Math.ceil(minButtonOutH / res);

    return {
        sw: safeSw,
        sh: safeSh,
        resolution: res,
        effW,
        effH,
        minBodyOutPx,
        minTitleOutPx,
        minButtonOutH,
        minBodyPx,
        minTitlePx,
        minButtonH,
        maxCardW: Math.floor(safeSw * 0.92),
        maxCardH: Math.floor(safeSh * 0.92),
    };
}

export function resolvePixiCanvasResolution(
    app: Application | null | undefined,
    recordingActive: boolean,
    recordingResolution: number,
): number {
    const rRes = (app?.renderer as any)?.resolution;
    if (typeof rRes === 'number' && Number.isFinite(rRes) && rRes > 0) {
        return rRes;
    }
    if (recordingActive && Number.isFinite(recordingResolution) && recordingResolution > 0) {
        return recordingResolution;
    }
    return 1;
}

export function computeTargetUiScale(params: {
    active: boolean;
    setting: DevUiScaleSetting;
    normalScale: number;
    sw: number;
    sh: number;
    resolution: number;
    baseBodyFont: number;
    baseTitleFont: number;
    baseButtonH: number;
    maxAutoScale?: number;
}): PixiResolvedUiScale {
    const mins = computeReadableMinimums(params.sw, params.sh, params.resolution);
    if (!params.active) {
        return {
            active: false,
            setting: params.setting,
            scale: params.normalScale,
            normalScale: params.normalScale,
            mins,
            fallback1x: false,
        };
    }

    if (devUiScaleFallback1x) {
        return {
            active: true,
            setting: params.setting,
            scale: 1,
            normalScale: Math.min(1, params.normalScale),
            fallback1x: true,
            mins: {
                ...mins,
                minBodyOutPx: Math.min(mins.minBodyOutPx, 12),
                minTitleOutPx: Math.min(mins.minTitleOutPx, 14),
                minButtonOutH: Math.min(mins.minButtonOutH, 36),
                minBodyPx: 11,
                minTitlePx: 13,
                minButtonH: 36,
            },
        };
    }

    if (params.setting !== 'auto') {
        const requested = Math.max(1, params.setting);
        // Apply multiplier to baseline (normalized >= 1 on standard stage so 1.25x..2.5x feels crisp and predictable)
        const scaled = Math.max(params.normalScale, requested);
        return {
            active: true,
            setting: params.setting,
            scale: scaled,
            normalScale: params.normalScale,
            mins,
        };
    }

    const bodyRatio = params.baseBodyFont > 0 ? mins.minBodyPx / params.baseBodyFont : 1;
    const titleRatio = params.baseTitleFont > 0 ? mins.minTitlePx / params.baseTitleFont : 1;
    const btnRatio = params.baseButtonH > 0 ? mins.minButtonH / params.baseButtonH : 1;
    const rawAuto = Math.max(params.normalScale, bodyRatio, titleRatio, btnRatio);
    const maxCap = params.maxAutoScale ?? 2.6;
    return {
        active: true,
        setting: 'auto',
        scale: Math.max(params.normalScale, Math.min(maxCap, rawAuto)),
        normalScale: params.normalScale,
        mins,
    };
}

export interface DemoHudLabelMetrics {
    resolved: PixiResolvedUiScale;
    floorOutPx: number;
    targetOutPx: number;
    stageCssFontPx: number;
    designFontPx: number;
    pctOfCanvasHeight: number;
}

/**
 * Computes Demo sandbox HUD label font metrics scaled with Dev UI scale and guaranteed
 * to stay >= 2.4% of effective output canvas height (unless emergency 1x fallback is active).
 */
export function computeDemoHudMetrics(params: {
    sw: number;
    sh: number;
    resolution: number;
    setting: DevUiScaleSetting;
    stageUnit?: number;
    baseCssPx?: number;
    maxAutoScale?: number;
}): DemoHudLabelMetrics {
    const baseCssPx = params.baseCssPx ?? 13;
    const u = Number.isFinite(params.stageUnit) && (params.stageUnit ?? 0) > 0.01 ? (params.stageUnit as number) : 1;
    const resolved = computeTargetUiScale({
        active: true,
        setting: params.setting,
        normalScale: 1,
        sw: params.sw,
        sh: params.sh,
        resolution: params.resolution,
        baseBodyFont: baseCssPx,
        baseTitleFont: 16,
        baseButtonH: 34,
        maxAutoScale: params.maxAutoScale ?? 2.5,
    });
    const floorOutPx = resolved.fallback1x
        ? Math.min(resolved.mins.minBodyOutPx, 12)
        : Math.max(12, Math.ceil(resolved.mins.effH * 0.024));
    const minStageCssPx = Math.ceil(floorOutPx / resolved.mins.resolution);
    const stageCssFontPx = Math.max(minStageCssPx, Math.round(baseCssPx * resolved.scale));
    const designFontPx = Math.max(Math.ceil(minStageCssPx / u), Math.round(stageCssFontPx / u));
    const targetOutPx = Math.round(stageCssFontPx * resolved.mins.resolution * 100) / 100;
    const pctOfCanvasHeight = Math.round((targetOutPx / Math.max(1, resolved.mins.effH)) * 10000) / 100;
    return {
        resolved,
        floorOutPx,
        targetOutPx,
        stageCssFontPx,
        designFontPx,
        pctOfCanvasHeight,
    };
}

