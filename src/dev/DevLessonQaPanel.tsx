import { useEffect, useMemo, useState } from 'react';
import {
    getAllDevLessonQaProbes,
    getDevEffectiveUiScale,
    getDevUiScaleSetting,
    subscribeDevLessonQaProbes,
} from '../game/bus';
import { ACTIVE_DEMO_LESSONS, type ActiveDemoLessonId } from '../game/demoLessonData';
import { getDemoLessonStepText, getDemoSeatColorName } from '../game/demoLessonText';
import {
    DEMO_RTL_CHECK_LANGS,
    resolveDemoBoardBidiText,
    verifyRenderedRtlNameplateText,
} from '../game/demoBidi';
import { DEMO_PLAYLIST_ITEMS, getPlaylistItemTitle } from '../game/demoPlaylist';
import { formatDevUiScaleReadout } from '../game/devUiScale';
import { SETTINGS_REGISTRY } from '../game/settingsRegistry';
import { getSettingsTourText } from '../game/settingsTourText';
import { LANGS } from '../i18n';
import {
    buildQaReportText,
    estimateQaRunDurationSec,
    evaluateQaProbe,
    formatQaDuration,
    qaStepKey,
    type QaCheckFailure,
    type QaRunProgress,
    type QaRunResult,
} from './devLessonQaRunner';

export type QaLangMode = 'current' | 'all20';

interface DevLessonQaPanelProps {
    activeLang: string;
    onOpenDemoStep: (lessonId: ActiveDemoLessonId, stepOneBased: number) => void;
    onOpenSettingsTourStep: (stepOneBased: number) => void;
    qaProgress: QaRunProgress | null;
    qaResults: readonly QaRunResult[];
    qaRunLangs: readonly string[];
    onRunAllChecks: (mode: QaLangMode) => void;
    onStopChecks: () => void;
}

interface QaRow {
    lessonId: string;
    lessonKind: 'demo_board' | 'settings_tour';
    stepId: string;
    stepIndex: number;
    targetId: string;
    captionLength: number;
    hasPopupStatic: boolean;
    targetValidStatic: boolean;
}

const VALID_DEMO_TARGET_RE =
    /^(center_home|56|dice_tray|die_[01]|hud_progress|hud_timer|hud_wish|hud_rivalry|popup_card|popup_btn_[a-z0-9_]+|notice_(capture|rivalry|toast|offline)|board_global_\d+|board_seat_[0-3]_\d+|home_col_[0-3]_[0-4]|base_spot_[0-3]_[0-3]|token_[0-3]_[0-3]|plate_[0-3])$/;

function readCurrentViewportLabel(): string {
    if (typeof window === 'undefined') return 'unknown';
    const w = Math.max(1, Math.round(window.visualViewport?.width || window.innerWidth || 0));
    const h = Math.max(1, Math.round(window.visualViewport?.height || window.innerHeight || 0));
    return `${w}x${h}`;
}

function readCurrentUiScaleLabel(progress: QaRunProgress | null): string {
    if (progress?.uiScale && progress.uiScale !== 'Auto') return progress.uiScale;
    const eff = getDevEffectiveUiScale();
    if (eff.active) return formatDevUiScaleReadout(eff);
    const setting = getDevUiScaleSetting();
    return setting === 'auto' ? 'Auto' : `${setting}x`;
}

export function DevLessonQaPanel({
    activeLang,
    onOpenDemoStep,
    onOpenSettingsTourStep,
    qaProgress,
    qaResults,
    qaRunLangs,
    onRunAllChecks,
    onStopChecks,
}: DevLessonQaPanelProps) {
    const [probeTick, setProbeTick] = useState(0);
    const [filter, setFilter] = useState<'all' | 'popups' | 'issues'>('all');
    const [langMode, setLangMode] = useState<QaLangMode>('current');
    const [expandedLessonId, setExpandedLessonId] = useState<string>('howto_basics');
    const [reportCopied, setReportCopied] = useState(false);

    useEffect(() => {
        return subscribeDevLessonQaProbes(() => setProbeTick((t) => t + 1));
    }, []);

    void probeTick;
    const probes = getAllDevLessonQaProbes();

    const sections: Array<{
        lessonId: string;
        kind: 'demo_board' | 'settings_tour';
        title: string;
        rows: QaRow[];
    }> = useMemo(
        () =>
            DEMO_PLAYLIST_ITEMS.map((item) => {
                const title = getPlaylistItemTitle(item, activeLang);
                if (item.kind === 'settings_tour') {
                    const rows: QaRow[] = SETTINGS_REGISTRY.map((entry, idx) => {
                        const copy = getSettingsTourText(entry.id, activeLang);
                        return {
                            lessonId: 'settings_tour',
                            lessonKind: 'settings_tour',
                            stepId: entry.id,
                            stepIndex: idx,
                            targetId: entry.id,
                            captionLength: copy.title.length + copy.text.length,
                            hasPopupStatic: true,
                            targetValidStatic: Boolean(entry.id),
                        };
                    });
                    return { lessonId: 'settings_tour', kind: 'settings_tour', title, rows };
                }
                const def = ACTIVE_DEMO_LESSONS[item.lessonId as ActiveDemoLessonId];
                const rows: QaRow[] = def.steps.map((st, idx) => {
                    const copy = getDemoLessonStepText(def.id, st.id, activeLang);
                    return {
                        lessonId: def.id,
                        lessonKind: 'demo_board',
                        stepId: st.id,
                        stepIndex: idx,
                        targetId: st.targetId,
                        captionLength: copy.title.length + copy.text.length,
                        hasPopupStatic: Boolean(st.demoEffect),
                        targetValidStatic: VALID_DEMO_TARGET_RE.test(st.targetId),
                    };
                });
                return { lessonId: def.id, kind: 'demo_board', title, rows };
            }),
        [activeLang],
    );

    const staticRtlLangs: Record<'ur' | 'ar' | 'fa', boolean> = useMemo(() => {
        const res: Record<'ur' | 'ar' | 'fa', boolean> = { ur: true, ar: true, fa: true };
        for (const rtlCode of DEMO_RTL_CHECK_LANGS) {
            for (let seat = 0; seat < 4; seat++) {
                const expected = getDemoSeatColorName(rtlCode, seat).toUpperCase();
                const fmt = resolveDemoBoardBidiText(expected, rtlCode, 0.75);
                const v = verifyRenderedRtlNameplateText(
                    fmt.text,
                    expected,
                    fmt.letterSpacing,
                    fmt.fontFamily,
                );
                if (!v.ok) res[rtlCode] = false;
            }
        }
        return res;
    }, []);

    // Group batch results by lessonId:stepId so multi-language runs aggregate per row cleanly
    const batchResultsByStep = useMemo(() => {
        const map = new Map<string, QaRunResult[]>();
        for (const r of qaResults) {
            const k = qaStepKey(r.lessonId, r.stepId);
            const arr = map.get(k);
            if (arr) arr.push(r);
            else map.set(k, [r]);
        }
        return map;
    }, [qaResults]);

    const totalSteps = sections.reduce((sum, s) => sum + s.rows.length, 0);
    const totalPopups = sections.reduce(
        (sum, s) => sum + s.rows.filter((r) => r.hasPopupStatic && s.kind === 'demo_board').length,
        0,
    );

    const isRunning = Boolean(qaProgress?.running);
    const estSingleSec = estimateQaRunDurationSec(totalSteps, 1);
    const estAll20Sec = estimateQaRunDurationSec(totalSteps, LANGS.length);
    const displayViewport = qaProgress?.viewport && qaProgress.viewport !== 'unknown'
        ? qaProgress.viewport
        : readCurrentViewportLabel();
    const displayUiScale = readCurrentUiScaleLabel(qaProgress);

    // Build effective result list for summary & report (prefers batch results if a run has occurred,
    // otherwise converts any manually-opened live probes into QaRunResult entries).
    const effectiveResults: QaRunResult[] = useMemo(() => {
        if (qaResults.length > 0) return [...qaResults];
        const fromProbes: QaRunResult[] = [];
        for (const p of probes.values()) {
            fromProbes.push({
                lessonId: p.lessonId,
                lessonKind: p.lessonId === 'settings_tour' ? 'settings_tour' : 'demo_board',
                stepId: p.stepId,
                stepIndex: p.stepIndex,
                lang: p.lang || activeLang,
                viewport: p.viewport || displayViewport,
                uiScale: p.uiScale || displayUiScale,
                probe: p,
                evaluation: evaluateQaProbe(p),
            });
        }
        return fromProbes;
    }, [qaResults, probes, activeLang, displayViewport, displayUiScale]);

    const liveCheckedCount = effectiveResults.length;
    const failedCount = effectiveResults.filter((r) => !r.evaluation.passed).length;
    const timeoutCount = effectiveResults.filter((r) => r.evaluation.isTimeout).length;

    const handleCopyReport = async () => {
        const metaLangs = qaRunLangs.length > 0 ? [...qaRunLangs] : [activeLang];
        const report = buildQaReportText(
            {
                viewport: displayViewport,
                uiScale: displayUiScale,
                langs: metaLangs,
                stoppedByUser: qaProgress?.stoppedByUser,
                elapsedMs: qaProgress?.elapsedMs,
            },
            effectiveResults,
        );
        const markDone = () => {
            setReportCopied(true);
            window.setTimeout(() => setReportCopied(false), 1800);
        };
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(report);
                markDone();
                return;
            }
        } catch {
            // Fall through to textarea copy fallback
        }
        try {
            const ta = document.createElement('textarea');
            ta.value = report;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            markDone();
        } catch {
            // Safe ignore if clipboard is unavailable
        }
    };

    const pct =
        qaProgress && qaProgress.total > 0
            ? Math.min(100, Math.round((qaProgress.done / qaProgress.total) * 100))
            : 0;

    return (
        <div className="flex flex-col gap-2">
            {/* Batch QA Runner toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#38bdf8]/45 px-3 py-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        aria-label="QA check language scope"
                        value={langMode}
                        disabled={isRunning}
                        onChange={(e) => setLangMode(e.target.value as QaLangMode)}
                        className="rounded-md bg-[#02070A] border border-[#ffb703]/50 px-2 py-1 text-[10px] font-bold text-[#ffb703] outline-none cursor-pointer disabled:opacity-50"
                    >
                        <option value="current">
                            Current ({activeLang.toUpperCase()}) • {totalSteps} steps ({formatQaDuration(estSingleSec)})
                        </option>
                        <option value="all20">
                            All {LANGS.length} languages • {totalSteps * LANGS.length} checks ({formatQaDuration(estAll20Sec)})
                        </option>
                    </select>

                    {!isRunning ? (
                        <button
                            type="button"
                            id="dev-lesson-qa-run-all-btn"
                            onClick={() => onRunAllChecks(langMode)}
                            className="rounded-md bg-[#00ff66] hover:brightness-110 text-[#02070A] px-2.5 py-1 text-[10px] font-black cursor-pointer"
                        >
                            ▶ Run all checks
                        </button>
                    ) : (
                        <button
                            type="button"
                            id="dev-lesson-qa-stop-btn"
                            onClick={onStopChecks}
                            className="rounded-md bg-[#ff1e42] hover:brightness-110 text-white px-2.5 py-1 text-[10px] font-black cursor-pointer"
                        >
                            ⏹ Stop
                        </button>
                    )}

                    <button
                        type="button"
                        id="dev-lesson-qa-copy-report-btn"
                        disabled={liveCheckedCount === 0}
                        onClick={() => void handleCopyReport()}
                        className={`rounded-md border px-2.5 py-1 text-[10px] font-black cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            reportCopied
                                ? 'border-[#00ff66] bg-[#00ff66]/20 text-[#00ff66]'
                                : 'border-[#38bdf8]/60 bg-[#02070A] text-[#38bdf8] hover:text-white'
                        }`}
                    >
                        {reportCopied ? '✓ Report copied' : '📋 Copy report'}
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-300">
                    <span title="Canvas size used for QA checks">
                        Canvas: <b className="text-[#f8fafc]">{displayViewport}</b>
                    </span>
                    <span title="UI scale used for QA checks (forced Auto during Run all checks)">
                        Scale: <b className="text-[#ffb703]">{displayUiScale}</b>
                    </span>
                </div>
            </div>

            {/* Live progress bar */}
            {qaProgress && (isRunning || qaProgress.finished) && (
                <div className="flex flex-col gap-1 rounded-lg bg-[#02070A] border border-[#0297DE]/35 px-3 py-1.5 text-[10px]">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                        <span className={isRunning ? 'text-[#38bdf8] font-bold' : qaProgress.stoppedByUser ? 'text-[#ffb703] font-bold' : 'text-[#00ff66] font-bold'}>
                            {isRunning
                                ? `Running: ${qaProgress.done} of ${qaProgress.total} (${pct}%)`
                                : qaProgress.stoppedByUser
                                ? `Stopped: ${qaProgress.done} of ${qaProgress.total}`
                                : `Complete: ${qaProgress.done} of ${qaProgress.total} checked`}
                        </span>
                        <span className="text-slate-400">
                            {isRunning && qaProgress.currentLessonId
                                ? `[${qaProgress.currentLang.toUpperCase()}] ${qaProgress.currentLessonId}:${qaProgress.currentStepId}`
                                : `${(qaProgress.elapsedMs / 1000).toFixed(1)}s`}
                        </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded bg-[#05121d]">
                        <div
                            className={`h-full transition-all ${
                                isRunning ? 'bg-[#38bdf8]' : failedCount > 0 ? 'bg-[#ff8866]' : 'bg-[#00ff66]'
                            }`}
                            style={{ width: `${pct}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Summary & filter line */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#05121d] border border-[#0297DE]/45 px-3 py-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-3 text-slate-300 font-bold">
                    <span>Lessons: <b className="text-[#f8fafc]">{sections.length}</b></span>
                    <span>Steps: <b className="text-[#f8fafc]">{totalSteps}</b></span>
                    <span>Demo Popups: <b className="text-[#ffb703]">{totalPopups}</b></span>
                    <span>Live Checked: <b className="text-[#38bdf8]">{liveCheckedCount}</b></span>
                    <span className={failedCount > 0 ? 'text-[#ff8866]' : 'text-[#00ff66]'}>
                        Issues: <b>{failedCount}</b>
                        {timeoutCount > 0 ? ` (${timeoutCount} timeout)` : ''}
                    </span>
                </div>
                <div className="flex items-center gap-1">
                    {(['all', 'popups', 'issues'] as const).map((f) => (
                        <button
                            key={f}
                            type="button"
                            onClick={() => setFilter(f)}
                            className={`rounded-md px-2 py-0.5 text-[10px] font-black capitalize cursor-pointer ${
                                filter === f
                                    ? 'bg-[#38bdf8] text-[#02070A]'
                                    : 'bg-[#02070A] text-slate-300 border border-[#0297DE]/35 hover:text-white'
                            }`}
                        >
                            {f === 'popups' ? 'Popup steps' : f === 'issues' ? 'Issues only' : 'All'}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex flex-col gap-1.5 max-h-[46vh] overflow-y-auto pr-1">
                {sections.map((section) => {
                    const filteredRows = section.rows.filter((r) => {
                        const batchList = batchResultsByStep.get(qaStepKey(r.lessonId, r.stepId));
                        const probe = probes.get(qaStepKey(r.lessonId, r.stepId));
                        if (filter === 'popups') return r.hasPopupStatic;
                        if (filter === 'issues') {
                            if (batchList && batchList.length > 0) {
                                return batchList.some((res) => !res.evaluation.passed);
                            }
                            if (probe) {
                                return !evaluateQaProbe(probe).passed;
                            }
                            return (
                                !r.targetValidStatic ||
                                (r.lessonKind === 'demo_board' &&
                                    !(staticRtlLangs.ur && staticRtlLangs.ar && staticRtlLangs.fa))
                            );
                        }
                        return true;
                    });
                    if (filteredRows.length === 0) return null;
                    const isOpen = expandedLessonId === section.lessonId || filter !== 'all';

                    return (
                        <div
                            key={section.lessonId}
                            className="rounded-xl border border-[#0297DE]/35 bg-[#05121d] overflow-hidden"
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    setExpandedLessonId(isOpen && filter === 'all' ? '' : section.lessonId)
                                }
                                className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[#081f30] cursor-pointer"
                            >
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-[11px] font-black text-[#f8fafc] truncate">
                                        {section.title}
                                    </span>
                                    <span className="text-[10px] font-mono text-slate-400">
                                        ({filteredRows.length}/{section.rows.length})
                                    </span>
                                </div>
                                <span className="text-[10px] font-black text-[#38bdf8] shrink-0">
                                    {isOpen ? '▼' : '▶'}
                                </span>
                            </button>

                            {isOpen && (
                                <div className="border-t border-[#0297DE]/25 overflow-x-auto">
                                    <table className="w-full text-[10px] text-left">
                                        <thead className="bg-[#02070A] text-slate-400 uppercase">
                                            <tr>
                                                <th className="px-2 py-1">Step</th>
                                                <th className="px-2 py-1">Caption len</th>
                                                <th className="px-2 py-1">Target found</th>
                                                <th className="px-2 py-1">Popup open</th>
                                                <th className="px-2 py-1">Card/btn size OK</th>
                                                <th className="px-2 py-1">Spotlight matches target</th>
                                                <th className="px-2 py-1">RTL nameplate order OK</th>
                                                <th className="px-2 py-1 text-right">Open</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#0297DE]/15">
                                            {filteredRows.map((row) => {
                                                const batchList = batchResultsByStep.get(qaStepKey(row.lessonId, row.stepId));
                                                const hasBatch = Boolean(batchList && batchList.length > 0);
                                                const failingBatch = hasBatch
                                                    ? batchList!.filter((b) => !b.evaluation.passed)
                                                    : [];
                                                const repProbe = hasBatch
                                                    ? (failingBatch[0]?.probe ?? batchList![batchList!.length - 1].probe)
                                                    : probes.get(qaStepKey(row.lessonId, row.stepId));
                                                const isTimeout = Boolean(
                                                    hasBatch
                                                        ? batchList!.some((b) => b.evaluation.isTimeout)
                                                        : repProbe?.status === 'timeout',
                                                );

                                                const rowFailures: Array<{ lang: string; failure: QaCheckFailure }> = [];
                                                if (hasBatch) {
                                                    for (const b of failingBatch) {
                                                        for (const f of b.evaluation.failures) {
                                                            rowFailures.push({ lang: b.lang, failure: f });
                                                        }
                                                    }
                                                } else if (repProbe) {
                                                    for (const f of evaluateQaProbe(repProbe).failures) {
                                                        rowFailures.push({ lang: repProbe.lang || activeLang, failure: f });
                                                    }
                                                }

                                                const targetFound = isTimeout
                                                    ? false
                                                    : hasBatch
                                                    ? batchList!.every((b) => b.probe.targetFound)
                                                    : repProbe
                                                    ? repProbe.targetFound
                                                    : row.targetValidStatic;
                                                const popupOpen = hasBatch
                                                    ? batchList!.some((b) => b.probe.expectedPopup)
                                                        ? batchList!.every((b) => !b.probe.expectedPopup || b.probe.popupOpen)
                                                        : batchList!.some((b) => b.probe.popupOpen)
                                                    : repProbe
                                                    ? repProbe.popupOpen
                                                    : row.hasPopupStatic;
                                                const sizeOkAll = hasBatch
                                                    ? batchList!.every((b) => !b.evaluation.isTimeout && b.probe.sizeOk)
                                                    : repProbe?.sizeOk;
                                                const sizeOkLabel = isTimeout
                                                    ? 'timeout'
                                                    : repProbe
                                                    ? sizeOkAll
                                                        ? `yes (${repProbe.buttonHeightPx}px)`
                                                        : `no (${repProbe.buttonHeightPx}<${repProbe.minButtonHPx}px)`
                                                    : 'open to verify';

                                                const spotMeasured = Boolean(
                                                    isTimeout ||
                                                        (hasBatch
                                                            ? batchList!.some((b) => typeof b.probe.spotlightMatchesTarget === 'boolean')
                                                            : repProbe && typeof repProbe.spotlightMatchesTarget === 'boolean'),
                                                );
                                                const spotOkAll = hasBatch
                                                    ? batchList!.every((b) => b.probe.spotlightMatchesTarget !== false)
                                                    : repProbe?.spotlightMatchesTarget !== false;
                                                const worstSpotDelta = hasBatch
                                                    ? batchList!.reduce<number | undefined>((maxD, b) => {
                                                          const d = b.probe.spotlightMaxDeltaPx;
                                                          if (typeof d !== 'number' || !Number.isFinite(d)) return maxD;
                                                          return maxD === undefined || d > maxD ? d : maxD;
                                                      }, undefined)
                                                    : repProbe?.spotlightMaxDeltaPx;
                                                const spotLabel = isTimeout
                                                    ? 'timeout'
                                                    : spotMeasured
                                                    ? spotOkAll
                                                        ? typeof worstSpotDelta === 'number'
                                                            ? `yes (${worstSpotDelta}px)`
                                                            : 'yes'
                                                        : typeof worstSpotDelta === 'number'
                                                        ? `no (${worstSpotDelta}px)`
                                                        : 'no'
                                                    : 'open to verify';

                                                return (
                                                    <tr key={row.stepId} className="hover:bg-[#081f30]/60 align-top">
                                                        <td className="px-2 py-1 font-mono text-[#f8fafc] whitespace-nowrap">
                                                            <div>#{row.stepIndex + 1} {row.stepId}</div>
                                                            {rowFailures.length > 0 && (
                                                                <div className="mt-0.5 flex flex-col gap-0.5 text-[9px] text-[#ff8866] font-sans whitespace-normal max-w-[260px]">
                                                                    {rowFailures.slice(0, 4).map((rf, fi) => (
                                                                        <span key={fi}>
                                                                            [{rf.lang.toUpperCase()}] {rf.failure.check}
                                                                            {typeof rf.failure.deltaPx === 'number' ? ` (Δ${rf.failure.deltaPx}px)` : ''}: {rf.failure.reason}
                                                                        </span>
                                                                    ))}
                                                                    {rowFailures.length > 4 && (
                                                                        <span>+{rowFailures.length - 4} more failure(s) (use Copy report)</span>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-2 py-1 font-mono text-slate-200">
                                                            {repProbe && !isTimeout ? repProbe.captionLength : row.captionLength}
                                                        </td>
                                                        <td
                                                            className={`px-2 py-1 font-black whitespace-nowrap ${
                                                                targetFound ? 'text-[#00ff66]' : 'text-[#ff1e42]'
                                                            }`}
                                                        >
                                                            {isTimeout ? 'timeout' : targetFound ? 'yes' : 'no'}
                                                        </td>
                                                        <td
                                                            className={`px-2 py-1 font-bold whitespace-nowrap ${
                                                                popupOpen ? 'text-[#ffb703]' : 'text-slate-400'
                                                            }`}
                                                        >
                                                            {isTimeout ? 'timeout' : popupOpen ? 'yes' : 'no'}
                                                        </td>
                                                        <td
                                                            className={`px-2 py-1 font-black whitespace-nowrap ${
                                                                isTimeout
                                                                    ? 'text-[#ff1e42]'
                                                                    : repProbe
                                                                    ? sizeOkAll
                                                                        ? 'text-[#00ff66]'
                                                                        : 'text-[#ff1e42]'
                                                                    : 'text-slate-400'
                                                            }`}
                                                        >
                                                            {sizeOkLabel}
                                                        </td>
                                                        <td
                                                            className={`px-2 py-1 font-black whitespace-nowrap ${
                                                                isTimeout
                                                                    ? 'text-[#ff1e42]'
                                                                    : spotMeasured
                                                                    ? spotOkAll
                                                                        ? 'text-[#00ff66]'
                                                                        : 'text-[#ff1e42]'
                                                                    : 'text-slate-400'
                                                            }`}
                                                        >
                                                            {spotLabel}
                                                        </td>
                                                        {(() => {
                                                            if (row.lessonKind === 'settings_tour') {
                                                                return (
                                                                    <td className="px-2 py-1 font-mono text-slate-500 whitespace-nowrap">
                                                                        n/a
                                                                    </td>
                                                                );
                                                            }
                                                            if (isTimeout) {
                                                                return (
                                                                    <td className="px-2 py-1 font-mono font-black text-[#ff1e42] whitespace-nowrap">
                                                                        timeout
                                                                    </td>
                                                                );
                                                            }
                                                            const rtlLangs = repProbe?.rtlNameplateLangs ?? staticRtlLangs;
                                                            const allOk = rtlLangs.ur && rtlLangs.ar && rtlLangs.fa;
                                                            const label = DEMO_RTL_CHECK_LANGS.map(
                                                                (c) => `${c}:${rtlLangs[c] ? '✓' : '✗'}`,
                                                            ).join(' ');
                                                            return (
                                                                <td
                                                                    className={`px-2 py-1 font-mono font-black whitespace-nowrap ${
                                                                        allOk ? 'text-[#00ff66]' : 'text-[#ff1e42]'
                                                                    }`}
                                                                >
                                                                    {label}
                                                                </td>
                                                            );
                                                        })()}
                                                        <td className="px-2 py-1 text-right">
                                                            <button
                                                                type="button"
                                                                disabled={isRunning}
                                                                onClick={() => {
                                                                    if (row.lessonKind === 'settings_tour') {
                                                                        onOpenSettingsTourStep(row.stepIndex + 1);
                                                                    } else {
                                                                        onOpenDemoStep(
                                                                            row.lessonId as ActiveDemoLessonId,
                                                                            row.stepIndex + 1,
                                                                        );
                                                                    }
                                                                }}
                                                                className="rounded bg-[#fc734d] hover:brightness-110 disabled:opacity-40 text-[#02070A] px-2 py-0.5 text-[10px] font-black cursor-pointer"
                                                            >
                                                                Open
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    );
                })}
                {filter === 'issues' && failedCount === 0 && liveCheckedCount > 0 && (
                    <div className="rounded-xl border border-[#00ff66]/40 bg-[#05121d] px-3 py-4 text-center text-[11px] font-bold text-[#00ff66]">
                        ✓ Zero issues found across {liveCheckedCount} checked step(s).
                    </div>
                )}
            </div>
        </div>
    );
}
