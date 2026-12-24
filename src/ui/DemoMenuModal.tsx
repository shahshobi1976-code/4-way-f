import { useEffect, useState } from 'react';
import { isRtlLang, tr } from '../i18n';
import { store, useStore } from '../state/store';
import {
    getDevUiScaleSetting,
    isDevUiScaleEffectivelyActive,
    openDemoLesson,
    setDevEffectiveUiScale,
    subscribeDevCoachLessonActive,
    subscribeDevRecordingMode,
    subscribeDevUiScaleSetting,
} from '../game/bus';
import { computeReadableMinimums, computeTargetUiScale } from '../game/devUiScale';
import { activateDevUiScaleFallback1x, finishDevWatchdog } from '../game/devDiagnostics';
import {
    DEMO_LESSON_SLOTS,
    DEMO_RULE_ITEMS,
    DEMO_STRATEGY_ITEMS,
    type DemoLessonSlot,
    type DemoRuleMenuItem,
    type DemoStrategyMenuItem,
} from '../game/demoLessons';
import { FULL_PLAYLIST_RANGE } from '../game/demoPlaylist';
import { Modal } from './kit';

export function DemoMenuModal({
    onClose,
    sampleOnly = false,
}: {
    onClose: () => void;
    sampleOnly?: boolean;
}) {
    const lang = useStore((s) => s.settings.lang);
    const rtl = isRtlLang(lang);
    const [view, setView] = useState<'main' | 'rules' | 'strategy'>('main');
    const [soonNotice, setSoonNotice] = useState<string | null>(null);
    const [uiScaleTick, setUiScaleTick] = useState(0);
    const [viewport, setViewport] = useState(() => ({
        w: typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280,
        h: typeof window !== 'undefined' ? window.innerHeight || 720 : 720,
    }));

    useEffect(() => {
        const bump = () => setUiScaleTick((t) => t + 1);
        const onResize = () => {
            setViewport({
                w: window.innerWidth || 1280,
                h: window.innerHeight || 720,
            });
        };
        const u1 = subscribeDevRecordingMode(bump);
        const u2 = subscribeDevUiScaleSetting(bump);
        const u3 = subscribeDevCoachLessonActive(bump);
        if (typeof window !== 'undefined') {
            window.addEventListener('resize', onResize);
        }
        return () => {
            u1();
            u2();
            u3();
            if (typeof window !== 'undefined') {
                window.removeEventListener('resize', onResize);
            }
        };
    }, []);

    useEffect(() => {
        finishDevWatchdog('popup_open');
    }, []);

    void uiScaleTick;
    const uiScaleActive = isDevUiScaleEffectivelyActive();
    const uiSetting = getDevUiScaleSetting();
    let resolvedUi: ReturnType<typeof computeTargetUiScale>;
    try {
        resolvedUi = computeTargetUiScale({
            active: uiScaleActive,
            setting: uiSetting,
            normalScale: 1,
            sw: viewport.w,
            sh: viewport.h,
            resolution: 1,
            baseBodyFont: 12,
            baseTitleFont: 14,
            baseButtonH: 40,
            maxAutoScale: 2.1,
        });
    } catch (err) {
        activateDevUiScaleFallback1x('DemoMenuModal', err, { stepId: 'demo_menu', language: lang });
        resolvedUi = {
            active: uiScaleActive,
            setting: uiSetting,
            scale: 1,
            normalScale: 1,
            mins: computeReadableMinimums(viewport.w, viewport.h, 1),
            fallback1x: true,
        };
    }

    useEffect(() => {
        if (uiScaleActive) {
            setDevEffectiveUiScale({
                setting: uiSetting,
                scale: resolvedUi.scale,
                active: true,
                surfaceKind: 'demo_menu',
                fallback1x: resolvedUi.fallback1x,
            });
        }
    }, [uiScaleActive, uiSetting, resolvedUi.scale, resolvedUi.fallback1x]);

    const demoScale = uiScaleActive ? resolvedUi.scale : 1;
    const bodyFontPx = uiScaleActive ? Math.max(resolvedUi.mins.minBodyOutPx, Math.round(13 * demoScale)) : undefined;
    const subFontPx = uiScaleActive ? Math.max(resolvedUi.mins.minBodyOutPx, Math.round(12 * demoScale)) : undefined;
    const titleFontPx = uiScaleActive ? Math.max(resolvedUi.mins.minTitleOutPx, Math.round(15 * demoScale)) : undefined;
    const btnMinH = uiScaleActive ? Math.max(resolvedUi.mins.minButtonOutH, Math.round(44 * demoScale)) : undefined;

    const handleSlotClick = (slot: DemoLessonSlot) => {
        if (!slot.available) {
            setSoonNotice(`${slot.icon} ${tr(lang, slot.titleKey)} — ${tr(lang, 'demoComingSoon')}`);
            return;
        }
        setSoonNotice(null);
        if (slot.id === 'rules') {
            setView('rules');
            return;
        }
        if (slot.id === 'strategy') {
            setView('strategy');
            return;
        }
        if (sampleOnly) {
            onClose();
        }
        if (slot.id === 'howto') {
            openDemoLesson({ lessonId: 'howto_basics', autoPlay: true });
            return;
        }
        if (slot.id === 'settings_tour') {
            store.patch({ modal: 'settings_tour' });
            return;
        }
        if (slot.id === 'play_all') {
            openDemoLesson({
                lessonId: 'howto_basics',
                startStep: 0,
                autoPlay: true,
                playlistRange: FULL_PLAYLIST_RANGE,
            });
        }
    };

    const handleLessonItemClick = (item: DemoRuleMenuItem | DemoStrategyMenuItem) => {
        if (!item.available || !item.activeLessonId) {
            setSoonNotice(`${item.icon} ${tr(lang, item.titleKey)} — ${tr(lang, 'demoComingSoon')}`);
            return;
        }
        setSoonNotice(null);
        if (sampleOnly) {
            onClose();
        }
        openDemoLesson({ lessonId: item.activeLessonId, autoPlay: true });
    };

    const modalTitle =
        view === 'rules'
            ? `📜 ${tr(lang, 'demoRulesTitle')}`
            : view === 'strategy'
            ? `🧠 ${tr(lang, 'demoStrategyTitle')}`
            : `🎬 ${tr(lang, 'demoMenuTitle')}`;

    const activeListItems: readonly (DemoRuleMenuItem | DemoStrategyMenuItem)[] =
        view === 'strategy' ? DEMO_STRATEGY_ITEMS : DEMO_RULE_ITEMS;

    return (
        <Modal
            title={modalTitle}
            onClose={onClose}
            wide
            maxWidthOverride={uiScaleActive ? '92vw' : undefined}
            titleFontPx={titleFontPx}
            closeSizePx={btnMinH ? Math.min(44, btnMinH) : undefined}
        >
            <div dir={rtl ? 'rtl' : 'ltr'} className="flex flex-col gap-2.5">
                {view !== 'main' ? (
                    <div className="flex items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                setSoonNotice(null);
                                setView('main');
                            }}
                            style={subFontPx ? { fontSize: `${subFontPx}px` } : undefined}
                            className="btn-sec-blue px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer"
                        >
                            {rtl ? '→' : '←'} {tr(lang, 'demoRulesBack')}
                        </button>
                        <p
                            className="text-xs text-[#94a3b8] truncate"
                            style={subFontPx ? { fontSize: `${subFontPx}px`, lineHeight: 1.4 } : undefined}
                        >
                            {tr(lang, view === 'strategy' ? 'demoStrategyDesc' : 'demoRulesDesc')}
                        </p>
                    </div>
                ) : (
                    <p
                        className="text-xs text-[#94a3b8]"
                        style={subFontPx ? { fontSize: `${subFontPx}px`, lineHeight: 1.4 } : undefined}
                    >
                        {tr(lang, 'demoMenuSub')}
                    </p>
                )}

                {soonNotice && (
                    <div
                        className="rounded-xl border border-[#ffb703]/60 bg-[#2a1805]/90 px-3 py-2 text-xs font-bold text-[#fde68a]"
                        style={subFontPx ? { fontSize: `${subFontPx}px` } : undefined}
                    >
                        {soonNotice}
                    </div>
                )}

                {view === 'main' ? (
                    <div className="flex flex-col gap-2">
                        {DEMO_LESSON_SLOTS.map((slot) => (
                            <button
                                key={slot.id}
                                type="button"
                                onClick={() => handleSlotClick(slot)}
                                style={btnMinH ? { minHeight: `${btnMinH}px`, padding: `${Math.round(10 * Math.min(1.5, demoScale))}px ${Math.round(14 * Math.min(1.5, demoScale))}px` } : undefined}
                                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all cursor-pointer ${
                                    slot.available
                                        ? 'bg-[#05121d] hover:bg-[#081f30] border-[#0297DE]/55 hover:border-[#38bdf8]'
                                        : 'bg-[#05121d]/65 hover:bg-[#081f30]/65 border-[#0297DE]/25 opacity-85'
                                }`}
                            >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <span
                                        className="text-2xl shrink-0"
                                        style={uiScaleActive ? { fontSize: `${Math.round(24 * Math.min(1.8, demoScale))}px` } : undefined}
                                    >
                                        {slot.icon}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div
                                            className={`font-black text-sm text-[#f8fafc] ${rtl ? 'text-right' : 'text-left'}`}
                                            style={titleFontPx ? { fontSize: `${Math.max(bodyFontPx ?? 14, Math.round(14 * demoScale))}px` } : undefined}
                                        >
                                            {tr(lang, slot.titleKey)}
                                        </div>
                                        <div
                                            className={`text-xs text-[#94a3b8] line-clamp-2 ${rtl ? 'text-right' : 'text-left'}`}
                                            style={subFontPx ? { fontSize: `${subFontPx}px`, lineHeight: 1.35 } : undefined}
                                        >
                                            {tr(lang, slot.descKey)}
                                        </div>
                                    </div>
                                </div>

                                {slot.available ? (
                                    <span
                                        className="shrink-0 rounded-lg bg-[#fc734d] text-[#02070A] font-black text-xs px-3 py-1.5 shadow"
                                        style={subFontPx ? { fontSize: `${subFontPx}px` } : undefined}
                                    >
                                        ▶ {tr(lang, 'demoWatchBtn')}
                                    </span>
                                ) : (
                                    <span
                                        className="shrink-0 rounded-lg border border-[#ffb703]/55 bg-[#2a1805] text-[#ffb703] font-black text-[11px] px-2.5 py-1"
                                        style={subFontPx ? { fontSize: `${Math.max(11, Math.round(subFontPx * 0.92))}px` } : undefined}
                                    >
                                        {tr(lang, 'demoComingSoon')}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col gap-2 max-h-[55vh] overflow-y-auto pr-1">
                        {activeListItems.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => handleLessonItemClick(item)}
                                style={btnMinH ? { minHeight: `${btnMinH}px`, padding: `${Math.round(9 * Math.min(1.5, demoScale))}px ${Math.round(12 * Math.min(1.5, demoScale))}px` } : undefined}
                                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
                                    item.available
                                        ? 'bg-[#05121d] hover:bg-[#081f30] border-[#0297DE]/55 hover:border-[#38bdf8]'
                                        : 'bg-[#05121d]/65 hover:bg-[#081f30]/65 border-[#0297DE]/25 opacity-85'
                                }`}
                            >
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <span
                                        className="text-xl shrink-0"
                                        style={uiScaleActive ? { fontSize: `${Math.round(20 * Math.min(1.8, demoScale))}px` } : undefined}
                                    >
                                        {item.icon}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div
                                            className={`font-black text-sm text-[#f8fafc] ${rtl ? 'text-right' : 'text-left'}`}
                                            style={titleFontPx ? { fontSize: `${Math.max(bodyFontPx ?? 13, Math.round(13.5 * demoScale))}px` } : undefined}
                                        >
                                            {tr(lang, item.titleKey)}
                                        </div>
                                        <div
                                            className={`text-xs text-[#94a3b8] line-clamp-2 ${rtl ? 'text-right' : 'text-left'}`}
                                            style={subFontPx ? { fontSize: `${subFontPx}px`, lineHeight: 1.35 } : undefined}
                                        >
                                            {tr(lang, item.descKey)}
                                        </div>
                                    </div>
                                </div>

                                {item.available ? (
                                    <span
                                        className="shrink-0 rounded-lg bg-[#fc734d] text-[#02070A] font-black text-xs px-3 py-1.5 shadow"
                                        style={subFontPx ? { fontSize: `${subFontPx}px` } : undefined}
                                    >
                                        ▶ {tr(lang, 'demoWatchBtn')}
                                    </span>
                                ) : (
                                    <span
                                        className="shrink-0 rounded-lg border border-[#ffb703]/55 bg-[#2a1805] text-[#ffb703] font-black text-[11px] px-2.5 py-1"
                                        style={subFontPx ? { fontSize: `${Math.max(11, Math.round(subFontPx * 0.92))}px` } : undefined}
                                    >
                                        {tr(lang, 'demoComingSoon')}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                )}

                <button
                    type="button"
                    onClick={onClose}
                    style={
                        btnMinH && bodyFontPx
                            ? { minHeight: `${btnMinH}px`, fontSize: `${bodyFontPx}px` }
                            : undefined
                    }
                    className="btn-sec-blue w-full py-2.5 rounded-xl text-xs font-black cursor-pointer mt-1"
                >
                    {tr(lang, 'close')}
                </button>
            </div>
        </Modal>
    );
}
