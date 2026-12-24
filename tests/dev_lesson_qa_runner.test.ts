import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
    buildQaReportText,
    buildQaStepTasks,
    estimateQaRunDurationSec,
    formatQaDuration,
    runQaBatch,
    type QaBatchDriver,
    type QaRestoreSnapshot,
    type QaStepTask,
} from '../src/dev/devLessonQaRunner';
import { DevLessonQaPanel } from '../src/dev/DevLessonQaPanel';
import {
    DEMO_RTL_CHECK_LANGS,
    resolveDemoBoardBidiText,
    verifyRenderedRtlNameplateText,
} from '../src/game/demoBidi';
import { getDemoLessonStepText, getDemoSeatColorName } from '../src/game/demoLessonText';
import { clearDevLessonQaProbes, recordDevLessonQaProbe, type DevLessonQaStepProbe } from '../src/game/bus';
import { LANGS } from '../src/i18n';

function assert(cond: unknown, msg: string): void {
    if (!cond) {
        console.error('❌ DEV LESSON QA RUNNER TEST FAILED:', msg);
        process.exit(1);
    }
}

async function main() {
    clearDevLessonQaProbes();

    // 1. Canonical playlist task list must cover all 24 lessons & 207 steps
    const allTasks = buildQaStepTasks();
    const lessonIds = new Set(allTasks.map((t) => t.lessonId));
    assert(lessonIds.size === 24, `Expected 24 lessons in QA task list, got ${lessonIds.size}`);
    assert(allTasks.length === 207, `Expected 207 total QA steps, got ${allTasks.length}`);
    const est1 = estimateQaRunDurationSec(allTasks.length, 1);
    const est20 = estimateQaRunDurationSec(allTasks.length, LANGS.length);
    assert(est1 > 0 && est20 > est1, `Expected all-20 estimate (${est20}s) > single (${est1}s)`);
    assert(formatQaDuration(est20).startsWith('~'), 'Duration label should start with ~');

    // 2. Run QA headlessly on 3 lessons in 3 languages (en, fa, ur) with 1 deliberately broken target,
    //    1 deliberately mismatched spotlight (>2px delta), and 1 deliberately timing-out step.
    const targetLessons = ['howto_basics', 'rule_gul_or_pass', 'rule_save_your_token'] as const;
    const targetLangs = ['en', 'fa', 'ur'] as const;
    const subsetTasks = buildQaStepTasks({ lessonIds: targetLessons });
    assert(subsetTasks.length >= 13, `Expected >=13 steps across 3 lessons, got ${subsetTasks.length}`);

    const brokenTargetStep = subsetTasks.find((t) => t.lessonId === 'howto_basics' && t.stepIndex === 1)!;
    const badSpotlightStep = subsetTasks.find((t) => t.lessonId === 'rule_gul_or_pass' && t.expectedPopup)!;
    const timeoutStep = subsetTasks.find((t) => t.lessonId === 'rule_save_your_token' && t.stepIndex === 0)!;
    assert(Boolean(brokenTargetStep && badSpotlightStep && timeoutStep), 'Test fixture steps missing');

    const initialSnapshot: QaRestoreSnapshot = {
        phase: 'menu',
        lang: 'fr',
        demoPreviewLang: null,
        uiScaleSetting: 1.5,
        hadModal: null,
    };
    let currentLang = initialSnapshot.lang;
    let currentScale: string = String(initialSnapshot.uiScaleSetting);
    let restoredSnapshot: QaRestoreSnapshot | null = null;
    let sawAutoScale = false;

    const makeRtlCheck = () => {
        const langs: Record<'ur' | 'ar' | 'fa', boolean> = { ur: true, ar: true, fa: true };
        for (const c of DEMO_RTL_CHECK_LANGS) {
            for (let seat = 0; seat < 4; seat++) {
                const expected = getDemoSeatColorName(c, seat).toUpperCase();
                const fmt = resolveDemoBoardBidiText(expected, c, 0.75);
                if (!verifyRenderedRtlNameplateText(fmt.text, expected, fmt.letterSpacing, fmt.fontFamily).ok) {
                    langs[c] = false;
                }
            }
        }
        return { ok: langs.ur && langs.ar && langs.fa, langs };
    };

    const driver: QaBatchDriver = {
        getSnapshotState: () => ({ ...initialSnapshot }),
        setLanguage: (l: string) => {
            currentLang = l;
        },
        setUiScaleAuto: () => {
            currentScale = 'auto';
            sawAutoScale = true;
        },
        openAndProbeStep: async (task: QaStepTask, lang: string): Promise<DevLessonQaStepProbe> => {
            if (task.lessonId === timeoutStep.lessonId && task.stepId === timeoutStep.stepId && lang === 'ur') {
                // Deliberately exceed timeoutMs (120ms in test) to verify timeout recovery
                await new Promise((r) => setTimeout(r, 300));
            }
            const copy = getDemoLessonStepText(task.lessonId as any, task.stepId, lang);
            const isBrokenTarget =
                task.lessonId === brokenTargetStep.lessonId &&
                task.stepId === brokenTargetStep.stepId &&
                lang === 'en';
            const isBadSpot =
                task.lessonId === badSpotlightStep.lessonId &&
                task.stepId === badSpotlightStep.stepId &&
                lang === 'fa';
            const rtl = makeRtlCheck();
            const probe: DevLessonQaStepProbe = {
                lessonId: task.lessonId,
                stepId: task.stepId,
                stepIndex: task.stepIndex,
                captionLength: copy.title.length + copy.text.length,
                targetFound: !isBrokenTarget,
                popupOpen: task.expectedPopup,
                buttonHeightPx: 42,
                minButtonHPx: 36,
                bodyFontPx: 14,
                minBodyFontPx: 12,
                sizeOk: true,
                spotlightMatchesTarget: isBrokenTarget ? undefined : !isBadSpot,
                spotlightMaxDeltaPx: isBrokenTarget ? undefined : isBadSpot ? 9.5 : 0.5,
                rtlNameplateOk: rtl.ok,
                rtlNameplateLangs: rtl.langs,
                lang,
                viewport: '1280x720',
                uiScale: 'Auto 1.07x',
                expectedPopup: task.expectedPopup,
                targetRectPx: isBrokenTarget ? null : { x: 100, y: 200, width: 120, height: 48 },
                spotlightRectPx: isBrokenTarget
                    ? null
                    : isBadSpot
                    ? { x: 109.5, y: 200, width: 120, height: 48 }
                    : { x: 100, y: 200, width: 120, height: 48 },
                updatedAt: Date.now(),
            };
            recordDevLessonQaProbe(probe);
            return probe;
        },
        restoreState: (snap: QaRestoreSnapshot) => {
            restoredSnapshot = snap;
            currentLang = snap.lang;
            currentScale = String(snap.uiScaleSetting);
        },
    };

    const ac = new AbortController();
    const runOut = await runQaBatch({
        driver,
        tasks: subsetTasks,
        langs: targetLangs,
        signal: ac.signal,
        timeoutMs: 120,
    });

    assert(sawAutoScale, 'Driver must force UI scale to Auto during QA run');
    assert(restoredSnapshot !== null && restoredSnapshot.lang === 'fr' && restoredSnapshot.uiScaleSetting === 1.5, 'Driver must restore previous lang and UI scale in finally');
    assert(currentLang === 'fr' && currentScale === '1.5', 'Runtime lang/scale must be restored after QA run');
    assert(!runOut.stoppedByUser, 'Full run must not report stoppedByUser');
    assert(runOut.results.length === subsetTasks.length * targetLangs.length, `Expected ${subsetTasks.length * targetLangs.length} results, got ${runOut.results.length}`);

    // Verify deliberate failures were reported accurately
    const targetFail = runOut.results.find(
        (r) => r.lessonId === brokenTargetStep.lessonId && r.stepId === brokenTargetStep.stepId && r.lang === 'en',
    )!;
    assert(!targetFail.evaluation.passed, 'Broken target step MUST fail');
    assert(targetFail.evaluation.failures.some((f) => f.check === 'target_not_found'), 'Must report target_not_found');

    const spotFail = runOut.results.find(
        (r) => r.lessonId === badSpotlightStep.lessonId && r.stepId === badSpotlightStep.stepId && r.lang === 'fa',
    )!;
    assert(!spotFail.evaluation.passed, 'Bad spotlight step MUST fail');
    const spotDetail = spotFail.evaluation.failures.find((f) => f.check === 'spotlight_mismatch');
    assert(Boolean(spotDetail && spotDetail.deltaPx === 9.5), `Expected spotlight deltaPx=9.5, got ${spotDetail?.deltaPx}`);

    const timeoutFail = runOut.results.find(
        (r) => r.lessonId === timeoutStep.lessonId && r.stepId === timeoutStep.stepId && r.lang === 'ur',
    )!;
    assert(timeoutFail.evaluation.isTimeout && timeoutFail.probe.status === 'timeout', 'Timed-out step must be marked status=timeout');
    assert(timeoutFail.evaluation.failures.some((f) => f.check === 'timeout'), 'Must report timeout failure');

    const passedCount = runOut.results.filter((r) => r.evaluation.passed).length;
    assert(
        passedCount === runOut.results.length - 3,
        `Expected exactly 3 deliberate failures, got ${runOut.results.length - passedCount}`,
    );

    // 3. Verify plain-text report format
    const report = buildQaReportText(
        { viewport: '1280x720', uiScale: 'Auto 1.07x', langs: [...targetLangs] },
        runOut.results,
    );
    const firstLine = report.split('\n')[0];
    assert(
        firstLine.includes(`checked=${runOut.results.length}`) &&
            firstLine.includes('failed=3') &&
            firstLine.includes('target=1') &&
            firstLine.includes('spotlight=1') &&
            firstLine.includes('timeout=1'),
        `Report summary line incorrect: ${firstLine}`,
    );
    assert(report.includes(`lesson=${brokenTargetStep.lessonId}`), 'Report missing broken target lesson');
    assert(report.includes(`delta=9.5px`), 'Report missing spotlight delta in px');
    assert(report.includes(`check=timeout`), 'Report missing timeout entry');

    // 4. Verify rendered DevLessonQaPanel replaces "open to verify" on every checked step (zero left in checked lessons)
    const html = renderToStaticMarkup(
        React.createElement(DevLessonQaPanel, {
            activeLang: 'en',
            onOpenDemoStep: () => {},
            onOpenSettingsTourStep: () => {},
            qaProgress: {
                running: false,
                done: runOut.results.length,
                total: runOut.results.length,
                currentLessonId: '',
                currentStepId: '',
                currentLang: '',
                elapsedMs: runOut.elapsedMs,
                langCount: targetLangs.length,
                viewport: '1280x720',
                uiScale: 'Auto 1.07x',
                stoppedByUser: false,
                finished: true,
            },
            qaResults: runOut.results,
            qaRunLangs: [...targetLangs],
            onRunAllChecks: () => {},
            onStopChecks: () => {},
        }),
    );
    assert(html.includes(`Live Checked:`), 'Summary must display Live Checked');
    assert(html.includes('Run all checks'), 'Panel must render Run all checks button');
    assert(html.includes('Copy report'), 'Panel must render Copy report button');
    // Expanded default lesson is howto_basics — all its rows were checked so NO "open to verify" may remain
    assert(!html.includes('open to verify'), `Expected zero "open to verify" cells in expanded checked lesson howto_basics`);

    // 5. Verify Stop (AbortController) stops cleanly and still restores state
    const abortCtrl = new AbortController();
    let abortedRestored = false;
    const stopOut = await runQaBatch({
        driver: {
            getSnapshotState: () => ({ ...initialSnapshot }),
            setLanguage: () => {},
            setUiScaleAuto: () => {},
            openAndProbeStep: async (task) => {
                if (task.stepIndex >= 1) abortCtrl.abort();
                return {
                    lessonId: task.lessonId,
                    stepId: task.stepId,
                    stepIndex: task.stepIndex,
                    captionLength: 10,
                    targetFound: true,
                    popupOpen: task.expectedPopup,
                    buttonHeightPx: 40,
                    minButtonHPx: 36,
                    bodyFontPx: 14,
                    minBodyFontPx: 12,
                    sizeOk: true,
                    spotlightMatchesTarget: true,
                    spotlightMaxDeltaPx: 0,
                    lang: 'en',
                    viewport: '1280x720',
                    uiScale: 'Auto 1.07x',
                    expectedPopup: task.expectedPopup,
                    updatedAt: Date.now(),
                };
            },
            restoreState: () => {
                abortedRestored = true;
            },
        },
        tasks: subsetTasks,
        langs: ['en'],
        signal: abortCtrl.signal,
        timeoutMs: 200,
    });
    assert(stopOut.stoppedByUser, 'Abort must mark stoppedByUser=true');
    assert(stopOut.results.length < subsetTasks.length, 'Abort must stop before finishing all tasks');
    assert(abortedRestored, 'Abort must still restore state');

    console.log(
        `✅ PASS: dev_lesson_qa_runner (3 lessons x 3 langs = ${runOut.results.length} checks, 3 deliberate failures [target/spotlight Δ9.5px/timeout] caught, 0 "open to verify" left, report summary & Abort restore verified)`,
    );
}

void main();
