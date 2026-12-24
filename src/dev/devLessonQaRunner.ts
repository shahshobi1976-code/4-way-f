// Pure, headless-compatible batch runner and report builder for the dev-only Lesson QA panel.
// Zero gameplay/server imports or side effects — driven either by DevPopupTestMenu in-browser
// or by a headless mock driver in unit tests.

import type { DevLessonQaStepProbe, DevUiScaleSetting } from '../game/bus';
import { ACTIVE_DEMO_LESSONS, type ActiveDemoLessonId } from '../game/demoLessonData';
import { DEMO_PLAYLIST_ITEMS } from '../game/demoPlaylist';
import { SETTINGS_REGISTRY } from '../game/settingsRegistry';

export const QA_STEP_TIMEOUT_MS = 5000;
export const QA_SPOTLIGHT_TOLERANCE_PX = 2;
export const QA_EST_SEC_PER_STEP = 0.25;

export interface QaStepTask {
    lessonId: string;
    lessonKind: 'demo_board' | 'settings_tour';
    stepId: string;
    stepIndex: number; // 0-based
    targetId: string;
    expectedPopup: boolean;
}

export type QaFailureCheck =
    | 'timeout'
    | 'target_not_found'
    | 'popup_not_open'
    | 'size_too_small'
    | 'spotlight_mismatch'
    | 'rtl_nameplate_order';

export interface QaCheckFailure {
    check: QaFailureCheck;
    reason: string;
    values: string;
    deltaPx?: number;
}

export interface QaEvaluation {
    passed: boolean;
    isTimeout: boolean;
    failures: QaCheckFailure[];
}

export interface QaRunResult {
    lessonId: string;
    lessonKind: 'demo_board' | 'settings_tour';
    stepId: string;
    stepIndex: number;
    lang: string;
    viewport: string;
    uiScale: string;
    probe: DevLessonQaStepProbe;
    evaluation: QaEvaluation;
}

export interface QaRunProgress {
    running: boolean;
    done: number;
    total: number;
    currentLessonId: string;
    currentStepId: string;
    currentLang: string;
    elapsedMs: number;
    langCount: number;
    viewport: string;
    uiScale: string;
    stoppedByUser: boolean;
    finished: boolean;
}

export interface QaRestoreSnapshot {
    phase: string;
    lang: string;
    demoPreviewLang: string | null;
    uiScaleSetting: DevUiScaleSetting;
    hadModal: string | null;
}

export interface QaBatchDriver {
    getSnapshotState(): QaRestoreSnapshot;
    setLanguage(lang: string): void;
    setUiScaleAuto(): void;
    openAndProbeStep(
        task: QaStepTask,
        lang: string,
        signal: AbortSignal,
        timeoutMs: number,
    ): Promise<DevLessonQaStepProbe>;
    restoreState(snapshot: QaRestoreSnapshot): void;
}

export interface QaReportMeta {
    viewport: string;
    uiScale: string;
    langs: string[];
    stoppedByUser?: boolean;
    elapsedMs?: number;
}

/** Builds the canonical ordered list of all QA step tasks across the 24 lessons (207 steps). */
export function buildQaStepTasks(opts?: { lessonIds?: readonly string[] }): QaStepTask[] {
    const allowed = opts?.lessonIds ? new Set(opts.lessonIds) : null;
    const tasks: QaStepTask[] = [];
    for (const item of DEMO_PLAYLIST_ITEMS) {
        if (item.kind === 'settings_tour') {
            if (allowed && !allowed.has('settings_tour')) continue;
            for (let idx = 0; idx < SETTINGS_REGISTRY.length; idx++) {
                const entry = SETTINGS_REGISTRY[idx];
                tasks.push({
                    lessonId: 'settings_tour',
                    lessonKind: 'settings_tour',
                    stepId: entry.id,
                    stepIndex: idx,
                    targetId: entry.id,
                    expectedPopup: true,
                });
            }
            continue;
        }
        const lessonId = item.lessonId as ActiveDemoLessonId;
        if (allowed && !allowed.has(lessonId)) continue;
        const def = ACTIVE_DEMO_LESSONS[lessonId];
        if (!def) continue;
        for (let idx = 0; idx < def.steps.length; idx++) {
            const st = def.steps[idx];
            tasks.push({
                lessonId: def.id,
                lessonKind: 'demo_board',
                stepId: st.id,
                stepIndex: idx,
                targetId: st.targetId,
                expectedPopup: Boolean(st.demoEffect),
            });
        }
    }
    return tasks;
}

export function estimateQaRunDurationSec(stepCount: number, langCount: number): number {
    return Math.max(1, Math.round(stepCount * langCount * QA_EST_SEC_PER_STEP));
}

export function formatQaDuration(totalSec: number): string {
    const s = Math.max(0, Math.round(totalSec));
    if (s < 60) return `~${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem === 0 ? `~${m}m` : `~${m}m ${rem}s`;
}

function fmtRect(r?: { x: number; y: number; width: number; height: number } | null): string {
    if (!r) return 'null';
    return `[x=${Math.round(r.x)}, y=${Math.round(r.y)}, w=${Math.round(r.width)}, h=${Math.round(r.height)}]`;
}

/** Evaluates a single live QA probe against all required checks and returns exact failure details. */
export function evaluateQaProbe(probe: DevLessonQaStepProbe): QaEvaluation {
    const failures: QaCheckFailure[] = [];
    if (probe.status === 'timeout') {
        failures.push({
            check: 'timeout',
            reason: probe.timeoutError || `Step timed out after ${QA_STEP_TIMEOUT_MS}ms`,
            values: `timeout=${QA_STEP_TIMEOUT_MS}ms`,
        });
        return { passed: false, isTimeout: true, failures };
    }

    if (!probe.targetFound) {
        failures.push({
            check: 'target_not_found',
            reason: 'Target rect not found on rendered scene/popup',
            values: `targetFound=false targetRect=${fmtRect(probe.targetRectPx)}`,
        });
    }

    if (probe.expectedPopup && !probe.popupOpen) {
        failures.push({
            check: 'popup_not_open',
            reason: 'Expected popup/overlay was not open',
            values: `expectedPopup=true popupOpen=false`,
        });
    }

    if (!probe.sizeOk) {
        const parts: string[] = [];
        if (probe.buttonHeightPx < probe.minButtonHPx) {
            parts.push(`btnH=${probe.buttonHeightPx}px < min=${probe.minButtonHPx}px`);
        }
        if (probe.bodyFontPx < probe.minBodyFontPx) {
            parts.push(`bodyFont=${probe.bodyFontPx}px < min=${probe.minBodyFontPx}px`);
        }
        if (parts.length === 0) {
            parts.push(
                `btnH=${probe.buttonHeightPx}px (min ${probe.minButtonHPx}px), bodyFont=${probe.bodyFontPx}px (min ${probe.minBodyFontPx}px)`,
            );
        }
        const delta = Math.max(
            0,
            probe.minButtonHPx - probe.buttonHeightPx,
            probe.minBodyFontPx - probe.bodyFontPx,
        );
        failures.push({
            check: 'size_too_small',
            reason: `Caption card button/font below minimum (${parts.join(', ')})`,
            values: parts.join('; '),
            deltaPx: Math.round(delta * 100) / 100,
        });
    }

    if (probe.spotlightMatchesTarget === false) {
        const delta =
            typeof probe.spotlightMaxDeltaPx === 'number' && Number.isFinite(probe.spotlightMaxDeltaPx)
                ? probe.spotlightMaxDeltaPx
                : undefined;
        const deltaText = delta !== undefined ? `${delta}px` : 'unmeasured';
        failures.push({
            check: 'spotlight_mismatch',
            reason: `Spotlight rect does not match target within ${QA_SPOTLIGHT_TOLERANCE_PX}px (delta=${deltaText})`,
            values: `delta=${deltaText} target=${fmtRect(probe.targetRectPx)} spotlight=${fmtRect(probe.spotlightRectPx)}`,
            deltaPx: delta,
        });
    }

    if (probe.rtlNameplateOk === false) {
        const badLangs = probe.rtlNameplateLangs
            ? (['ur', 'ar', 'fa'] as const).filter((c) => !probe.rtlNameplateLangs?.[c])
            : [];
        failures.push({
            check: 'rtl_nameplate_order',
            reason: `RTL nameplate order check failed${badLangs.length ? ` (${badLangs.join(', ')})` : ''}`,
            values: probe.rtlNameplateLangs
                ? `ur=${probe.rtlNameplateLangs.ur ? 'ok' : 'FAIL'} ar=${probe.rtlNameplateLangs.ar ? 'ok' : 'FAIL'} fa=${probe.rtlNameplateLangs.fa ? 'ok' : 'FAIL'}`
                : 'rtlNameplateOk=false',
        });
    }

    return {
        passed: failures.length === 0,
        isTimeout: false,
        failures,
    };
}

export function qaResultKey(lessonId: string, stepId: string, lang: string): string {
    return `${lang}:${lessonId}:${stepId}`;
}

export function qaStepKey(lessonId: string, stepId: string): string {
    return `${lessonId}:${stepId}`;
}

/** Formats a plain-text QA report with a one-line summary at top and full details per failure. */
export function buildQaReportText(meta: QaReportMeta, results: readonly QaRunResult[]): string {
    const counts: Record<QaFailureCheck, number> = {
        timeout: 0,
        target_not_found: 0,
        popup_not_open: 0,
        size_too_small: 0,
        spotlight_mismatch: 0,
        rtl_nameplate_order: 0,
    };
    let passed = 0;
    let failed = 0;
    for (const r of results) {
        if (r.evaluation.passed) {
            passed++;
        } else {
            failed++;
            for (const f of r.evaluation.failures) {
                counts[f.check]++;
            }
        }
    }
    const langsSummary = meta.langs.length > 5 ? `${meta.langs.length} langs (${meta.langs.join(',')})` : meta.langs.join(',');
    const stoppedTag = meta.stoppedByUser ? ' [STOPPED]' : '';
    const summaryLine =
        `QA Summary${stoppedTag}: checked=${results.length} passed=${passed} failed=${failed} | ` +
        `failures: target=${counts.target_not_found} popup=${counts.popup_not_open} size=${counts.size_too_small} ` +
        `spotlight=${counts.spotlight_mismatch} rtl=${counts.rtl_nameplate_order} timeout=${counts.timeout} | ` +
        `viewport=${meta.viewport} uiScale=${meta.uiScale} langs=${langsSummary}`;

    const lines: string[] = [summaryLine];
    if (failed === 0) {
        lines.push('No issues found.');
        return lines.join('\n');
    }

    lines.push('');
    lines.push('Failures:');
    for (const r of results) {
        if (r.evaluation.passed) continue;
        for (const f of r.evaluation.failures) {
            const deltaPart = typeof f.deltaPx === 'number' ? ` delta=${f.deltaPx}px` : '';
            lines.push(
                `- lesson=${r.lessonId} step=${r.stepId} lang=${r.lang} viewport=${r.viewport} uiScale=${r.uiScale} ` +
                    `check=${f.check}${deltaPart} values=[${f.values}] reason="${f.reason}"`,
            );
        }
    }
    return lines.join('\n');
}

function createTimeoutProbe(task: QaStepTask, lang: string, errMsg: string): DevLessonQaStepProbe {
    return {
        lessonId: task.lessonId,
        stepId: task.stepId,
        stepIndex: task.stepIndex,
        captionLength: 0,
        targetFound: false,
        popupOpen: false,
        buttonHeightPx: 0,
        minButtonHPx: 0,
        bodyFontPx: 0,
        minBodyFontPx: 0,
        sizeOk: false,
        spotlightMatchesTarget: undefined,
        spotlightMaxDeltaPx: undefined,
        rtlNameplateOk: undefined,
        rtlNameplateLangs: undefined,
        lang,
        expectedPopup: task.expectedPopup,
        status: 'timeout',
        timeoutError: errMsg,
        updatedAt: Date.now(),
    };
}

function runWithTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    signal: AbortSignal,
    label: string,
): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        if (signal.aborted) {
            reject(new Error('ABORTED'));
            return;
        }
        let settled = false;
        const onAbort = () => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            reject(new Error('ABORTED'));
        };
        const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            signal.removeEventListener('abort', onAbort);
            reject(new Error(`timeout after ${timeoutMs}ms opening ${label}`));
        }, Math.max(50, timeoutMs));
        signal.addEventListener('abort', onAbort, { once: true });
        promise.then(
            (val) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                signal.removeEventListener('abort', onAbort);
                resolve(val);
            },
            (err) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                signal.removeEventListener('abort', onAbort);
                reject(err);
            },
        );
    });
}

export interface RunQaBatchOptions {
    driver: QaBatchDriver;
    tasks: readonly QaStepTask[];
    langs: readonly string[];
    signal: AbortSignal;
    timeoutMs?: number;
    onProgress?: (progress: QaRunProgress) => void;
    onResult?: (result: QaRunResult) => void;
}

/**
 * Runs every step across every requested language sequentially with per-step timeout isolation,
 * and always restores the caller's previous screen, language, and UI scale in `finally`.
 */
export async function runQaBatch(opts: RunQaBatchOptions): Promise<{
    results: QaRunResult[];
    stoppedByUser: boolean;
    elapsedMs: number;
    viewport: string;
    uiScale: string;
}> {
    const {
        driver,
        tasks,
        langs,
        signal,
        timeoutMs = QA_STEP_TIMEOUT_MS,
        onProgress,
        onResult,
    } = opts;
    const snapshot = driver.getSnapshotState();
    const total = tasks.length * langs.length;
    const results: QaRunResult[] = [];
    const startedAt = Date.now();
    let done = 0;
    let lastViewport = 'unknown';
    let lastUiScale = 'Auto';
    let stoppedByUser = false;

    try {
        driver.setUiScaleAuto();

        for (const lang of langs) {
            if (signal.aborted) {
                stoppedByUser = true;
                break;
            }
            driver.setLanguage(lang);

            for (const task of tasks) {
                if (signal.aborted) {
                    stoppedByUser = true;
                    break;
                }
                onProgress?.({
                    running: true,
                    done,
                    total,
                    currentLessonId: task.lessonId,
                    currentStepId: task.stepId,
                    currentLang: lang,
                    elapsedMs: Date.now() - startedAt,
                    langCount: langs.length,
                    viewport: lastViewport,
                    uiScale: lastUiScale,
                    stoppedByUser: false,
                    finished: false,
                });

                let probe: DevLessonQaStepProbe;
                try {
                    const rawProbe = await runWithTimeout(
                        driver.openAndProbeStep(task, lang, signal, timeoutMs),
                        timeoutMs,
                        signal,
                        `${task.lessonId}:${task.stepId} (${lang})`,
                    );
                    probe = {
                        ...rawProbe,
                        lang: rawProbe.lang || lang,
                        expectedPopup:
                            rawProbe.expectedPopup !== undefined
                                ? rawProbe.expectedPopup
                                : task.expectedPopup,
                        status:
                            rawProbe.status === 'timeout'
                                ? 'timeout'
                                : undefined,
                    };
                } catch (err: any) {
                    if (signal.aborted || err?.message === 'ABORTED') {
                        stoppedByUser = true;
                        break;
                    }
                    const msg =
                        err instanceof Error
                            ? err.message
                            : typeof err === 'string'
                            ? err
                            : String(err || 'Step failed to open');
                    probe = createTimeoutProbe(task, lang, msg);
                }

                if (probe.viewport) lastViewport = probe.viewport;
                if (probe.uiScale) lastUiScale = probe.uiScale;
                const evaluation = evaluateQaProbe(probe);
                probe.status = evaluation.isTimeout ? 'timeout' : evaluation.passed ? 'ok' : 'fail';

                const result: QaRunResult = {
                    lessonId: task.lessonId,
                    lessonKind: task.lessonKind,
                    stepId: task.stepId,
                    stepIndex: task.stepIndex,
                    lang,
                    viewport: probe.viewport || lastViewport,
                    uiScale: probe.uiScale || lastUiScale,
                    probe,
                    evaluation,
                };
                results.push(result);
                done++;
                onResult?.(result);

                onProgress?.({
                    running: true,
                    done,
                    total,
                    currentLessonId: task.lessonId,
                    currentStepId: task.stepId,
                    currentLang: lang,
                    elapsedMs: Date.now() - startedAt,
                    langCount: langs.length,
                    viewport: lastViewport,
                    uiScale: lastUiScale,
                    stoppedByUser: false,
                    finished: false,
                });
            }
            if (stoppedByUser) break;
        }
    } finally {
        try {
            driver.restoreState(snapshot);
        } catch {
            // Never leave caller broken if restore throws
        }
    }

    const elapsedMs = Date.now() - startedAt;
    onProgress?.({
        running: false,
        done,
        total,
        currentLessonId: '',
        currentStepId: '',
        currentLang: '',
        elapsedMs,
        langCount: langs.length,
        viewport: lastViewport,
        uiScale: lastUiScale,
        stoppedByUser,
        finished: true,
    });

    return {
        results,
        stoppedByUser,
        elapsedMs,
        viewport: lastViewport,
        uiScale: lastUiScale,
    };
}
