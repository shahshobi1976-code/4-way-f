import { Container, type Application } from 'pixi.js';
import {
    ACTIVE_DEMO_LESSONS,
    ALL_DEMO_RULE_SEEDS,
    type ActiveDemoLessonId,
    type DemoRuleSeedId,
    type DemoStepEffect,
} from '../src/game/demoLessonData';
import {
    DEMO_BLUE_NAME_BY_LANG,
    DEMO_LESSON_TEXT_BY_LANG,
    DEMO_LESSON_TEXT_EN,
    DEMO_RULE_META_EN,
    DEMO_UI_TEXT_EN,
    getDemoLessonStepText,
    getDemoSeatColorName,
    getDemoStepNoticeText,
    getDemoUiText,
    getExpectedDemoStepCount,
    getMissingDemoLessonTextReport,
    type DemoUiTextDict,
} from '../src/game/demoLessonText';
import { DEMO_NOTICE_TEXT_BATCH1, DEMO_UI_TEXT_BATCH1, type DemoNoticeEntry } from '../src/game/demoLessonTextBatch1';
import { DEMO_NOTICE_TEXT_BATCH2A, DEMO_UI_TEXT_BATCH2A } from '../src/game/demoLessonTextBatch2a';
import { DEMO_NOTICE_TEXT_BATCH2B, DEMO_UI_TEXT_BATCH2B } from '../src/game/demoLessonTextBatch2b';
import { DEMO_NOTICE_TEXT_BATCH3A, DEMO_UI_TEXT_BATCH3A } from '../src/game/demoLessonTextBatch3a';
import { DEMO_NOTICE_TEXT_BATCH3B, DEMO_UI_TEXT_BATCH3B } from '../src/game/demoLessonTextBatch3b';
import { DEMO_RULE_ITEMS } from '../src/game/demoLessons';
import { setDevRecordingMode, setDevUiScaleSetting } from '../src/game/bus';
import { computeDemoHudMetrics, type DevUiScaleSetting } from '../src/game/devUiScale';
import {
    computeCaptionCardPlacement,
    createPixiCoach,
    type PixiCoachController,
    type PixiCoachLesson,
    type PixiCoachRect,
} from '../src/game/pixiCoach';
import {
    POPUP_FONT_FAMILY,
    createPixiPopup,
    formatBidiText,
    resolvePopupTextLayout,
    type PixiPopupConfig,
} from '../src/game/pixiPopup';
import { DEMO_COACH_EN, DEMO_COACH_TRANSLATIONS } from '../src/ui/demoCoachI18n';
import { LANGS, isRtlLang, tr } from '../src/i18n';

function assert(cond: unknown, msg: string): void {
    if (!cond) {
        console.error('❌ DEMO LESSON TEXT TEST FAILED:', msg);
        process.exit(1);
    }
}

// Headless DOM/Canvas shim matching tests/demo_popup_coach_geometry.test.ts
if (!(globalThis as any).CanvasRenderingContext2D) {
    (globalThis as any).CanvasRenderingContext2D = function CanvasRenderingContext2D() {};
}
if (!(globalThis as any).document) {
    const fakeCtx: any = {
        font: '12px sans-serif',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        fillStyle: '#fff',
        strokeStyle: '#000',
        lineWidth: 1,
        measureText: (txt: string) => {
            const match = /(\d+(?:\.\d+)?)px/.exec(String(fakeCtx.font || '12px'));
            const px = match ? Number(match[1]) : 12;
            return {
                width: Math.max(8, (txt?.length || 1) * px * 0.56),
                actualBoundingBoxAscent: px * 0.8,
                actualBoundingBoxDescent: px * 0.25,
                fontBoundingBoxAscent: px * 0.9,
                fontBoundingBoxDescent: px * 0.25,
            };
        },
        fillText: () => {},
        strokeText: () => {},
        clearRect: () => {},
        save: () => {},
        restore: () => {},
        scale: () => {},
        setTransform: () => {},
    };
    (globalThis as any).document = {
        createElement: (tag: string) =>
            tag === 'canvas' ? { width: 256, height: 64, getContext: () => fakeCtx } : {},
        addEventListener: () => {},
        removeEventListener: () => {},
    };
}
if (!(globalThis as any).window) {
    (globalThis as any).window = {
        addEventListener: () => {},
        removeEventListener: () => {},
        requestAnimationFrame: () => 1,
        cancelAnimationFrame: () => {},
        setTimeout: () => 1,
        clearTimeout: () => {},
        devicePixelRatio: 1,
    };
}

function makeMockApp(sw: number, sh: number): Application {
    return {
        screen: { width: sw, height: sh },
        renderer: { resolution: 1, render: () => {} },
        stage: new Container(),
        ticker: { add: () => {}, remove: () => {} },
    } as unknown as Application;
}

function overlapArea(a: PixiCoachRect, b: PixiCoachRect): number {
    const ox = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
    const oy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
    return ox * oy;
}

function extractPlaceholders(s: string): string[] {
    const matches = s.match(/\{[a-zA-Z0-9_]+\}/g) ?? [];
    return [...new Set(matches)].sort();
}

const BANNED_CODE_ID_RE =
    /\b(setting\.[a-z0-9_.]+|howto\.[a-z0-9_.]+|demo_[a-z0-9_]+|base_spot_[a-z0-9_]+|token_[0-3]_[0-3]|home_col_[0-3]_[0-9]+)\b/i;

const ALL_REQUIRED_LANGS = LANGS.map((l) => l.code);
const ALL_TRANSLATED_LANGS = ALL_REQUIRED_LANGS.filter((code) => code !== 'en');
const CJK_LANGS = new Set(['zh', 'ja', 'ko']);
const FA_ARABIC_LEAK_RE = /[\u0643\u064A]/; // Arabic Kaf (ك) or Yeh (ي) — must use Persian ک / ی

const ALL_UI_TEXT: Record<string, DemoUiTextDict> = {
    ...DEMO_UI_TEXT_BATCH1,
    ...DEMO_UI_TEXT_BATCH2A,
    ...DEMO_UI_TEXT_BATCH2B,
    ...DEMO_UI_TEXT_BATCH3A,
    ...DEMO_UI_TEXT_BATCH3B,
};
const ALL_NOTICE_TEXT: Record<string, Record<string, DemoNoticeEntry>> = {
    ...DEMO_NOTICE_TEXT_BATCH1,
    ...DEMO_NOTICE_TEXT_BATCH2A,
    ...DEMO_NOTICE_TEXT_BATCH2B,
    ...DEMO_NOTICE_TEXT_BATCH3A,
    ...DEMO_NOTICE_TEXT_BATCH3B,
};

// 1. Validate every step in ACTIVE_DEMO_LESSONS for ALL 20 languages
let totalActiveSteps = 0;
let longestTitle = '';
let longestText = '';
const noticeStepIds: string[] = [];

const longestByLang: Record<string, { titleLen: number; title: string; textLen: number; text: string; lessonStep: string }> = {};
for (const lang of ALL_REQUIRED_LANGS) {
    longestByLang[lang] = { titleLen: 0, title: '', textLen: 0, text: '', lessonStep: '' };
}

for (const lessonId of Object.keys(ACTIVE_DEMO_LESSONS) as ActiveDemoLessonId[]) {
    const def = ACTIVE_DEMO_LESSONS[lessonId];
    const enDict = DEMO_LESSON_TEXT_EN[lessonId];
    assert(enDict && typeof enDict === 'object', `Missing DEMO_LESSON_TEXT_EN dictionary for ${lessonId}`);

    for (const step of def.steps) {
        totalActiveSteps++;
        if (step.noticeBanner) noticeStepIds.push(step.id);

        for (const lang of ALL_REQUIRED_LANGS) {
            const dict = DEMO_LESSON_TEXT_BY_LANG[lang]?.[lessonId];
            assert(dict && typeof dict === 'object', `Missing ${lang} dictionary for ${lessonId}`);
            const entry = dict[step.id];
            assert(entry && entry.title.trim().length > 0, `${lang} ${lessonId}.${step.id}: missing title`);
            assert(entry && entry.text.trim().length > 0, `${lang} ${lessonId}.${step.id}: missing text`);
            assert(!BANNED_CODE_ID_RE.test(entry.title), `${lang} ${lessonId}.${step.id}: code identifier leaked in title`);
            assert(!BANNED_CODE_ID_RE.test(entry.text), `${lang} ${lessonId}.${step.id}: code identifier leaked in text`);

            if (lang === 'fa') {
                assert(!FA_ARABIC_LEAK_RE.test(entry.title), `fa ${lessonId}.${step.id}: Arabic ك/ي leaked in title`);
                assert(!FA_ARABIC_LEAK_RE.test(entry.text), `fa ${lessonId}.${step.id}: Arabic ك/ي leaked in text`);
            }

            if (lang === 'en') {
                assert(entry.title.length <= 42, `en ${lessonId}.${step.id}: title too long (${entry.title.length} > 42)`);
                assert(entry.text.length <= 160, `en ${lessonId}.${step.id}: text too long (${entry.text.length} > 160)`);
                if (entry.title.length > longestTitle.length) longestTitle = entry.title;
                if (entry.text.length > longestText.length) longestText = entry.text;
            } else {
                assert(entry.text.length <= 130, `${lang} ${lessonId}.${step.id}: text too long (${entry.text.length} > 130)`);
                if (CJK_LANGS.has(lang)) {
                    assert(entry.text.length <= 50, `${lang} ${lessonId}.${step.id}: CJK caption too wide (${entry.text.length} > 50 chars)`);
                }
            }

            if (entry.title.length > longestByLang[lang].titleLen) {
                longestByLang[lang].titleLen = entry.title.length;
                longestByLang[lang].title = entry.title;
            }
            if (entry.text.length > longestByLang[lang].textLen) {
                longestByLang[lang].textLen = entry.text.length;
                longestByLang[lang].text = entry.text;
                longestByLang[lang].lessonStep = `${lessonId}.${step.id}`;
            }

            const resolved = getDemoLessonStepText(lessonId, step.id, lang);
            assert(resolved.title === entry.title && resolved.text === entry.text, `getDemoLessonStepText mismatch for ${lang} ${lessonId}.${step.id}`);
        }
    }
}

assert(
    totalActiveSteps === getExpectedDemoStepCount() && totalActiveSteps === 99,
    `Expected 99 active demo steps, got ${totalActiveSteps} (expected count=${getExpectedDemoStepCount()})`,
);

// 2. Validate every rule metadata entry matches ALL_DEMO_RULE_SEEDS & DEMO_RULE_ITEMS
const ruleSpecs = ALL_DEMO_RULE_SEEDS.filter((s) => s.category === 'rules');
assert(ruleSpecs.length === 13 && DEMO_RULE_ITEMS.length === 13, 'Expected 13 rule catalog items');
for (const spec of ruleSpecs) {
    const ruleId = spec.id as DemoRuleSeedId;
    const meta = DEMO_RULE_META_EN[ruleId];
    assert(meta && meta.title.trim().length > 0 && meta.desc.trim().length > 0, `Missing DEMO_RULE_META_EN entry for ${ruleId}`);
    assert(!BANNED_CODE_ID_RE.test(meta.title) && !BANNED_CODE_ID_RE.test(meta.desc), `Code identifier leaked in meta for ${ruleId}`);
    const menuItem = DEMO_RULE_ITEMS.find((item) => item.id === ruleId);
    assert(Boolean(menuItem), `Missing DEMO_RULE_ITEMS entry for ${ruleId}`);
}

// 3. Validate Demo-only UI texts (popups, HUD pills, Play All) for all 19 translated languages
const uiKeys = Object.keys(DEMO_UI_TEXT_EN) as Array<keyof DemoUiTextDict>;
for (const key of uiKeys) {
    const enVal = DEMO_UI_TEXT_EN[key];
    assert(typeof enVal === 'string' && enVal.trim().length > 0, `Missing DEMO_UI_TEXT_EN.${key}`);
    const enVars = extractPlaceholders(enVal);
    for (const lang of ALL_TRANSLATED_LANGS) {
        const locVal = ALL_UI_TEXT[lang]?.[key];
        assert(typeof locVal === 'string' && locVal.trim().length > 0, `Missing UI text ${lang}.${key}`);
        assert(!BANNED_CODE_ID_RE.test(locVal), `Code identifier leaked in UI text ${lang}.${key}`);
        if (lang === 'fa') {
            assert(!FA_ARABIC_LEAK_RE.test(locVal), `Arabic ك/ي leaked in UI text fa.${key}`);
        }
        const locVars = extractPlaceholders(locVal);
        assert(
            JSON.stringify(enVars) === JSON.stringify(locVars),
            `Placeholder mismatch in UI text ${lang}.${key}: expected ${enVars.join(',')}, got ${locVars.join(',')}`,
        );
    }
}

// 4. Validate all Demo notice/toast/rivalry banner steps for all 19 translated languages
for (const stepId of noticeStepIds) {
    const step = Object.values(ACTIVE_DEMO_LESSONS)
        .flatMap((l) => l.steps)
        .find((s) => s.id === stepId)!;
    const fb = step.noticeBanner!;
    for (const lang of ALL_TRANSLATED_LANGS) {
        const loc = ALL_NOTICE_TEXT[lang]?.[stepId];
        assert(loc && typeof loc === 'object', `Missing notice text ${lang}.${stepId}`);
        if (fb.captureNotice) {
            assert(Boolean(loc.captureNotice?.trim()), `Missing captureNotice in ${lang}.${stepId}`);
            assert(!BANNED_CODE_ID_RE.test(loc.captureNotice!), `Code identifier leaked in ${lang}.${stepId}.captureNotice`);
            if (lang === 'fa') assert(!FA_ARABIC_LEAK_RE.test(loc.captureNotice!), `Arabic ك/ي leaked in fa.${stepId}.captureNotice`);
        }
        if (fb.toastMessage) {
            assert(Boolean(loc.toastMessage?.trim()), `Missing toastMessage in ${lang}.${stepId}`);
            assert(!BANNED_CODE_ID_RE.test(loc.toastMessage!), `Code identifier leaked in ${lang}.${stepId}.toastMessage`);
            if (lang === 'fa') assert(!FA_ARABIC_LEAK_RE.test(loc.toastMessage!), `Arabic ك/ي leaked in fa.${stepId}.toastMessage`);
        }
        if (fb.rivalryBanner) {
            assert(
                Boolean(loc.rivalryBanner?.title?.trim() && loc.rivalryBanner?.message?.trim()),
                `Missing rivalryBanner title/message in ${lang}.${stepId}`,
            );
            assert(!BANNED_CODE_ID_RE.test(loc.rivalryBanner!.title), `Code identifier leaked in ${lang}.${stepId}.rivalryBanner.title`);
            assert(!BANNED_CODE_ID_RE.test(loc.rivalryBanner!.message), `Code identifier leaked in ${lang}.${stepId}.rivalryBanner.message`);
            if (lang === 'fa') {
                assert(!FA_ARABIC_LEAK_RE.test(loc.rivalryBanner!.title), `Arabic ك/ي leaked in fa.${stepId}.rivalryBanner.title`);
                assert(!FA_ARABIC_LEAK_RE.test(loc.rivalryBanner!.message), `Arabic ك/ي leaked in fa.${stepId}.rivalryBanner.message`);
            }
        }
        const resolved = getDemoStepNoticeText(stepId, lang, fb);
        assert(Boolean(resolved), `getDemoStepNoticeText returned undefined for ${lang}.${stepId}`);
    }
}

// 5. Validate all DEMO_COACH_EN keys exist and are non-empty for ALL 20 languages
const coachKeys = Object.keys(DEMO_COACH_EN);
for (const lang of ALL_REQUIRED_LANGS) {
    const dict = DEMO_COACH_TRANSLATIONS[lang];
    assert(dict && typeof dict === 'object', `Missing DEMO_COACH_TRANSLATIONS.${lang}`);
    for (const k of coachKeys) {
        assert(typeof dict[k] === 'string' && dict[k].trim().length > 0, `Missing DEMO_COACH_TRANSLATIONS.${lang}.${k}`);
        assert(!BANNED_CODE_ID_RE.test(dict[k]), `Code identifier leaked in DEMO_COACH_TRANSLATIONS.${lang}.${k}`);
        if (lang === 'fa') {
            assert(!FA_ARABIC_LEAK_RE.test(dict[k]), `Arabic ك/ي leaked in DEMO_COACH_TRANSLATIONS.fa.${k}`);
        }
    }
}

// 6. Validate missing-text report: ALL 20 languages MUST have 0 missing steps (no English fallback allowance)
const report = getMissingDemoLessonTextReport();
const countsLog: string[] = [];
for (const { code: lang } of LANGS) {
    assert(typeof report[lang] === 'number', `Missing report entry for ${lang}`);
    const present = totalActiveSteps - report[lang];
    assert(report[lang] === 0, `Expected 0 missing demo steps for ${lang}, got ${report[lang]}`);
    countsLog.push(`${lang}=${present}/${totalActiveSteps}(miss:${report[lang]})`);
}
console.log(`Demo lesson step translation counts (${LANGS.length} languages):`);
console.log(`  ${countsLog.join(', ')}`);
console.log(`Demo UI/Coach/Notice counts (all ${LANGS.length} langs): uiKeys=${uiKeys.length}, coachKeys=${coachKeys.length}, noticeSteps=${noticeStepIds.length}`);
console.log('Longest caption per translated language:');
for (const lang of ALL_REQUIRED_LANGS) {
    const l = longestByLang[lang];
    console.log(`  ${lang}: title=${l.titleLen} ("${l.title}") | text=${l.textLen} [${l.lessonStep}] ("${l.text}")`);
}

// 7. Caption card text wrap fit sanity check for ALL 20 languages in portrait & landscape
for (const lang of ALL_REQUIRED_LANGS) {
    const rtl = isRtlLang(lang);
    const l = longestByLang[lang];
    for (const [label, innerW] of [
        ['portrait', 260],
        ['landscape', 340],
    ] as const) {
        const titleFit = resolvePopupTextLayout(
            formatBidiText(l.title, rtl),
            {
                wordWrap: true,
                wordWrapWidth: innerW,
                fontSize: 16,
                fontWeight: '900',
                fontFamily: POPUP_FONT_FAMILY,
                align: rtl ? 'right' : 'left',
            },
            rtl,
        );
        const bodyFit = resolvePopupTextLayout(
            formatBidiText(l.text, rtl),
            {
                wordWrap: true,
                wordWrapWidth: innerW,
                fontSize: 13.5,
                fontWeight: '600',
                fontFamily: POPUP_FONT_FAMILY,
                align: rtl ? 'right' : 'left',
            },
            rtl,
        );
        const titleLines = titleFit.text.split('\n').length;
        const bodyLines = bodyFit.text.split('\n').length;
        assert(titleLines <= 3, `${lang} ${label} longest demo title wrapped to ${titleLines} lines`);
        assert(bodyLines <= 6, `${lang} ${label} longest demo body wrapped to ${bodyLines} lines`);
    }
}

// 8. Validate 20-language neutral seat names (Red/Green/Yellow/Blue)
for (const { code: lang } of LANGS) {
    const blue = DEMO_BLUE_NAME_BY_LANG[lang];
    assert(typeof blue === 'string' && blue.trim().length > 0, `Missing DEMO_BLUE_NAME_BY_LANG entry for ${lang}`);
    assert(getDemoSeatColorName(lang, 3) === blue, `getDemoSeatColorName seat 3 mismatch for ${lang}`);
    for (let s = 0; s < 4; s++) {
        const nm = getDemoSeatColorName(lang, s);
        assert(typeof nm === 'string' && nm.trim().length > 0, `Empty seat ${s} name for ${lang}`);
    }
}

// 9. Headless Pixi caption + popup fit test for ALL 6 languages (en, ur, hi, es, fr, ar)
//    at Auto UI scale across 1280x720, 960x540, 640x360, and portrait 360x640
function computeDemoReserve(sw: number, sh: number): number {
    const isPortrait = sw < sh;
    return Math.round(
        isPortrait
            ? Math.min(sh * 0.50, Math.max(220, sh * 0.45))
            : sh <= 420
            ? sh * 0.55
            : sh <= 580
            ? sh * 0.45
            : Math.max(190, sh * 0.40),
    );
}

function buildDemoPopupConfig(
    effect: DemoStepEffect,
    getBottomReservePx: () => number,
    onLayoutChange: () => void,
    activeLang: string,
): PixiPopupConfig {
    const rtl = isRtlLang(activeLang);
    const nameOf = (seat: number) => getDemoSeatColorName(activeLang, seat);
    const noop = () => {};
    const common = { rtl, backdropAlpha: 0.72, getBottomReservePx, onLayoutChange };
    switch (effect) {
        case 'abandoned_pair_forfeit':
            return {
                ...common,
                icon: '⚠️',
                title: tr(activeLang, 'abandonedT'),
                body: tr(activeLang, 'abandonedS', { n: nameOf(0) }),
                borderColor: 0xffb703,
                maxWidth: 440,
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: noop }],
            };
        case 'show_skip_warn':
            return {
                ...common,
                icon: '⚠️',
                title: tr(activeLang, 'skipWarnTitle'),
                body: tr(activeLang, 'skipWarnBody'),
                borderColor: 0xfc734d,
                maxWidth: 440,
                buttonLayout: 'responsive',
                buttons: [
                    { id: 'back', icon: '↩️', label: tr(activeLang, 'skipGoBack'), variant: 'secondary', onClick: noop },
                    { id: 'continue', icon: '⚠️', label: tr(activeLang, 'skipContinue'), variant: 'danger', onClick: noop },
                ],
            };
        case 'penalty_forfeit':
            return {
                ...common,
                icon: '🚨',
                title: tr(activeLang, 'penT'),
                body: `${tr(activeLang, 'penS', { n: nameOf(0) })} (${getDemoUiText('penaltyTokenCount', activeLang, { n: '2' })})`,
                borderColor: 0xff1e42,
                maxWidth: 440,
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'danger', onClick: noop }],
            };
        case 'show_save_token_frozen':
            return {
                ...common,
                icon: '🛡️',
                title: tr(activeLang, 'saveTokenTitle'),
                badgeText: tr(activeLang, 'saveTokenUsesLeft', { n: '2' }),
                body: tr(activeLang, 'saveTokenBodyFree', { attacker: nameOf(1), victim: nameOf(0) }),
                countdownText: tr(activeLang, 'saveAutoCaptureIn', { s: '12' }),
                borderColor: 0x00ff66,
                maxWidth: 460,
                buttonLayout: 'responsive',
                buttons: [
                    { id: 'save', icon: '🛡️', label: tr(activeLang, 'saveTokenBtnFree'), variant: 'primary', onClick: noop },
                    { id: 'capture', label: tr(activeLang, 'saveAcceptCapture'), variant: 'secondary', onClick: noop },
                ],
            };
        case 'show_save_token_saved':
            return {
                ...common,
                icon: '🛡️',
                title: getDemoUiText('saveSavedTitle', activeLang),
                badgeText: tr(activeLang, 'saveTokenUsesLeft', { n: '1' }),
                body: getDemoUiText('saveSavedBody', activeLang, { victim: nameOf(0), attacker: nameOf(1) }),
                borderColor: 0x00ff66,
                maxWidth: 440,
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: noop }],
            };
        case 'show_gul_prompt':
            return {
                ...common,
                icon: '🏰',
                title: tr(activeLang, 'gulTitle'),
                subtitle: tr(activeLang, 'gulSub'),
                body: tr(activeLang, 'gulDesc'),
                borderColor: 0xffb703,
                maxWidth: 480,
                buttonLayout: 'responsive',
                buttons: [
                    { id: 'gul', icon: '🏆', label: tr(activeLang, 'gulEnter'), sublabel: tr(activeLang, 'gulEnterSub'), variant: 'primary', onClick: noop },
                    { id: 'pass', icon: '🛑', label: tr(activeLang, 'gulPass'), sublabel: tr(activeLang, 'gulPassSub'), variant: 'secondary', onClick: noop },
                ],
            };
        case 'show_gul_pass_result':
            return {
                ...common,
                icon: '🛑',
                title: getDemoUiText('gulPassedTitle', activeLang),
                body: getDemoUiText('gulPassedBody', activeLang, { n: nameOf(0) }),
                borderColor: 0x0297de,
                maxWidth: 440,
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'secondary', onClick: noop }],
            };
        case 'show_lucky7_popup':
            return {
                ...common,
                icon: '✨7',
                title: tr(activeLang, 'luckyT'),
                subtitle: '4 + 3 → 6 + 6',
                body: tr(activeLang, 'luckyS'),
                borderColor: 0xffb703,
                maxWidth: 420,
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: noop }],
            };
        case 'show_colored_path_win_popup':
            return {
                ...common,
                icon: '🏁',
                title: getDemoUiText('coloredWinTitle', activeLang),
                subtitle: getDemoUiText('coloredWinSub', activeLang, { n: nameOf(0) }),
                body: getDemoUiText('coloredWinBody', activeLang),
                borderColor: 0x22c55e,
                maxWidth: 450,
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: noop }],
            };
        case 'show_demo_win_banner':
            return {
                ...common,
                icon: '🏆',
                title: getDemoUiText('fourthWinTitle', activeLang),
                subtitle: getDemoUiText('fourthWinSub', activeLang),
                body: getDemoUiText('fourthWinBody', activeLang),
                borderColor: 0x22c55e,
                maxWidth: 450,
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: noop }],
            };
        case 'show_gul_autopass_popup':
            return {
                ...common,
                icon: '⏳',
                title: getDemoUiText('gulAutoPassTitle', activeLang),
                subtitle: getDemoUiText('gulAutoPassSub', activeLang),
                body: getDemoUiText('gulAutoPassBody', activeLang, { n: nameOf(0) }),
                borderColor: 0xff1e42,
                maxWidth: 450,
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'secondary', onClick: noop }],
            };
        case 'accept_skip_warn_move':
            return {
                ...common,
                title: tr(activeLang, 'skipWarnTitle'),
                body: tr(activeLang, 'skipWarnBody'),
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: noop }],
            };
    }
}

const FIT_VIEWPORTS = [
    { w: 1280, h: 720, label: '1280x720' },
    { w: 960, h: 540, label: '960x540' },
    { w: 640, h: 360, label: '640x360' },
    { w: 360, h: 640, label: '360x640-portrait' },
] as const;

const popupSteps = Object.values(ACTIVE_DEMO_LESSONS).flatMap((lesson) =>
    lesson.steps
        .filter((st) => Boolean(st.demoEffect && st.demoEffect !== 'accept_skip_warn_move'))
        .map((st) => ({ lessonId: lesson.id, step: st })),
);

setDevUiScaleSetting('auto');
let checkedLangPopupPairs = 0;
let checkedLangLongestCaptions = 0;

for (const lang of ALL_REQUIRED_LANGS) {
    const rtl = isRtlLang(lang);
    const l = longestByLang[lang];

    for (const vp of FIT_VIEWPORTS) {
        setDevRecordingMode({ active: true, width: vp.w, height: vp.h, resolution: 1, landscape: vp.w >= vp.h });
        const minBtnH = Math.ceil(vp.h * 0.05);

        // 9a. Longest caption card for this language fits inside viewport with >=5% button height
        {
            const app = makeMockApp(vp.w, vp.h);
            const coachLayer = new Container();
            app.stage.addChild(coachLayer);
            const coach = createPixiCoach(app, coachLayer);
            const lesson: PixiCoachLesson = {
                id: `fit_longest_${lang}`,
                totalSteps: 1,
                getStep: () => ({
                    id: 'longest',
                    targetId: 'board_sample',
                    title: l.title,
                    text: l.text,
                }),
                resolveTargetRect: () => ({ x: Math.round(vp.w * 0.15), y: Math.round(vp.h * 0.18), width: 72, height: 72 }),
                resolveAvoidRects: () => [],
                resolveHardAvoidRects: () => [],
            };
            coach.show({ lesson, lang, autoPlay: false });
            const metrics = coach.getCaptionCardMetrics();
            assert(metrics !== null, `[${lang} ${vp.label} longest] caption card metrics missing`);
            const c = metrics!.cardRect;
            assert(c.x >= -1 && c.y >= -1 && c.x + c.width <= vp.w + 1 && c.y + c.height <= vp.h + 1, `[${lang} ${vp.label} longest] caption clipped outside viewport: ${JSON.stringify(c)}`);
            assert(metrics!.buttonHeightPx >= minBtnH, `[${lang} ${vp.label} longest] button height ${metrics!.buttonHeightPx} < ${minBtnH} (5% of ${vp.h})`);
            coach.hide();
            checkedLangLongestCaptions++;
        }

        // 9b. Every Demo popup step in this language has zero popup/caption overlap & >=5% button height
        for (const { lessonId, step } of popupSteps) {
            const tag = `[${lang} ${vp.label} ${lessonId}/${step.id}]`;
            const app = makeMockApp(vp.w, vp.h);
            const popupLayer = new Container();
            const coachLayer = new Container();
            app.stage.addChild(popupLayer, coachLayer);

            let coachRef: PixiCoachController | null = null;
            const popup = createPixiPopup(app, popupLayer);
            const coach = createPixiCoach(app, coachLayer);
            coachRef = coach;

            popup.show(
                buildDemoPopupConfig(
                    step.demoEffect!,
                    () => computeDemoReserve(app.screen.width, app.screen.height),
                    () => coachRef?.refreshOverlay(),
                    lang,
                ),
            );
            const cardBounds = popup.getCardBounds();
            assert(cardBounds !== null, `${tag}: popup card bounds missing`);

            const txt = getDemoLessonStepText(lessonId as ActiveDemoLessonId, step.id, lang);
            const targetId = step.targetId;
            const lesson: PixiCoachLesson = {
                id: `fit_${lessonId}`,
                totalSteps: 1,
                getStep: () => ({
                    id: step.id,
                    targetId,
                    title: txt.title,
                    text: txt.text,
                }),
                resolveTargetRect: () => {
                    if (targetId.startsWith('popup_btn:')) {
                        return popup.getButtonBounds(targetId.slice('popup_btn:'.length)) ?? popup.getCardBounds();
                    }
                    return popup.getCardBounds();
                },
                resolveAvoidRects: () => [],
                resolveHardAvoidRects: () => {
                    const b = popup.getCardBounds();
                    return b ? [b] : [];
                },
            };
            coach.show({ lesson, lang, autoPlay: false });
            const metrics = coach.getCaptionCardMetrics();
            assert(metrics !== null, `${tag}: coach card metrics missing`);
            const c = metrics!.cardRect;
            assert(c.x >= -1 && c.y >= -1 && c.x + c.width <= vp.w + 1 && c.y + c.height <= vp.h + 1, `${tag}: caption card clipped outside ${vp.label}: ${JSON.stringify(c)}`);
            assert(metrics!.buttonHeightPx >= minBtnH, `${tag}: button height ${metrics!.buttonHeightPx} < ${minBtnH} (5%)`);
            const ov = overlapArea(c, cardBounds!);
            assert(ov === 0, `${tag}: caption card overlapped popup by ${ov}px² (card=${JSON.stringify(c)}, popup=${JSON.stringify(cardBounds)})`);
            coach.hide();
            popup.hide();
            checkedLangPopupPairs++;
        }
    }
}
setDevRecordingMode({ active: false });

// 10. Verify Coach caption card placement never overlaps hardAvoidRects (banners/toasts/popups)
const overlapCases: Array<{
    name: string;
    sw: number;
    sh: number;
    cardW: number;
    cardH: number;
    target: PixiCoachRect;
    hardAvoidRects: PixiCoachRect[];
}> = [
    {
        name: 'landscape_1280x720_capture_banner',
        sw: 1280,
        sh: 720,
        cardW: 420,
        cardH: 180,
        target: { x: 260, y: 260, width: 90, height: 90 },
        hardAvoidRects: [{ x: 340, y: 12, width: 600, height: 52 }],
    },
    {
        name: 'landscape_960x540_toast_bottom',
        sw: 960,
        sh: 540,
        cardW: 360,
        cardH: 150,
        target: { x: 180, y: 190, width: 80, height: 80 },
        hardAvoidRects: [{ x: 220, y: 468, width: 520, height: 56 }],
    },
    {
        name: 'landscape_640x360_popup_banner',
        sw: 640,
        sh: 360,
        cardW: 320,
        cardH: 120,
        target: { x: 140, y: 24, width: 360, height: 180 },
        hardAvoidRects: [{ x: 100, y: 8, width: 440, height: 42 }],
    },
    {
        name: 'portrait_720x1280_capture_banner',
        sw: 720,
        sh: 1280,
        cardW: 440,
        cardH: 200,
        target: { x: 240, y: 480, width: 120, height: 120 },
        hardAvoidRects: [
            { x: 60, y: 16, width: 600, height: 64 },
            { x: 210, y: 1180, width: 300, height: 60 },
        ],
    },
    {
        name: 'portrait_360x640_toast_banner',
        sw: 360,
        sh: 640,
        cardW: 310,
        cardH: 150,
        target: { x: 110, y: 200, width: 140, height: 90 },
        hardAvoidRects: [{ x: 16, y: 568, width: 328, height: 56 }],
    },
];

for (const tc of overlapCases) {
    const placed = computeCaptionCardPlacement({
        target: tc.target,
        cardW: tc.cardW,
        cardH: tc.cardH,
        screenW: tc.sw,
        screenH: tc.sh,
        margin: 8,
        gap: 24,
        hardAvoidRects: tc.hardAvoidRects,
    });
    const cardRect: PixiCoachRect = { x: placed.x, y: placed.y, width: tc.cardW, height: tc.cardH };
    assert(overlapArea(cardRect, tc.target) === 0, `${tc.name}: caption overlapped target`);
    for (const blk of tc.hardAvoidRects) {
        assert(overlapArea(cardRect, blk) === 0, `${tc.name}: caption overlapped hardAvoid banner/toast ${JSON.stringify(blk)} with card ${JSON.stringify(cardRect)}`);
    }
}

// 11. Demo HUD label size floor (>= 2.4% of effective canvas height) at 960x540 & 640x360 across all Dev UI scales
const hudTestCases = [
    { label: 'Direct 1280x720 (@1.0)', sw: 1280, sh: 720, res: 1.0 },
    { label: 'Balanced 960x540 (stage 1280x720 @0.75)', sw: 1280, sh: 720, res: 0.75 },
    { label: 'Light 640x360 (stage 1280x720 @0.5)', sw: 1280, sh: 720, res: 0.5 },
    { label: 'Direct 960x540 (@1.0)', sw: 960, sh: 540, res: 1.0 },
    { label: 'Direct 640x360 (@1.0)', sw: 640, sh: 360, res: 1.0 },
    { label: 'Portrait 360x640 (@1.0)', sw: 360, sh: 640, res: 1.0 },
];
const hudScales: DevUiScaleSetting[] = ['auto', 1.25, 1.5, 2, 2.5];
console.log('Demo HUD label output sizes (>= 2.4% canvas height):');
for (const tc of hudTestCases) {
    const parts: string[] = [];
    for (const s of hudScales) {
        const m = computeDemoHudMetrics({ sw: tc.sw, sh: tc.sh, resolution: tc.res, setting: s, stageUnit: 1, baseCssPx: 13 });
        assert(
            m.pctOfCanvasHeight >= 2.4,
            `${tc.label} scale=${s}: output ${m.targetOutPx}px is ${m.pctOfCanvasHeight}% (< 2.4%)`,
        );
        parts.push(`${s}=${m.targetOutPx}px(${m.pctOfCanvasHeight}%)`);
    }
    console.log(`  ${tc.label}: ${parts.join(', ')}`);
}

// 12. Rule 6.8 compliance: no team-up / ally / cooperation wording in Strategy, Rules & How to Play across all 20 languages
const BANNED_COOP_RE =
    /\bteam[\s-]?up\b|\bteaming\b|\bjoin forces\b|\bgang[\s-]?up\b|\bwork together\b|\bworking together\b|\bkeep the race alive\b|\bthe whole table\b|\bboth allies\b|\balliance\b|全场围剿|تجتمع الطاولة|cả bàn cùng|همه میز|toda la mesa|toute la table|toda a mesa|весь стол|tüm masa/i;

for (const lang of ALL_REQUIRED_LANGS) {
    const langDict = DEMO_LESSON_TEXT_BY_LANG[lang];
    assert(Boolean(langDict), `Rule 6.8 check: missing dictionary for ${lang}`);
    for (const [lessonId, steps] of Object.entries(langDict)) {
        for (const [stepId, entry] of Object.entries(steps)) {
            const combined = `${entry.title} | ${entry.text}`;
            assert(
                !BANNED_COOP_RE.test(combined),
                `Rule 6.8 violation in ${lang} ${lessonId}.${stepId}: ${combined}`,
            );
        }
    }
    const s4 = langDict.strat_leader_dethrone?.strat_lead_strike_leader;
    assert(Boolean(s4 && s4.title.trim() && s4.text.trim()), `Missing strat_lead_strike_leader in ${lang}`);
    if (lang === 'en') {
        assert(
            /solo/i.test(s4.text) && /no teams/i.test(s4.text),
            `en strat_lead_strike_leader must clarify solo play / no teams: ${s4.text}`,
        );
        assert(
            !/team/i.test(s4.title) && !/everyone/i.test(s4.title),
            `en strat_lead_strike_leader title must not mention team/everyone: ${s4.title}`,
        );
    }
    if (lang === 'fa') {
        assert(!FA_ARABIC_LEAK_RE.test(s4.title) && !FA_ARABIC_LEAK_RE.test(s4.text), `fa strat_lead_strike_leader leaked Arabic ك/ي`);
    }
}

console.log(
    `✅ PASS: demo_lessons_text (${totalActiveSteps} steps, ALL ${ALL_REQUIRED_LANGS.length} langs=${ALL_REQUIRED_LANGS.join('/')}, ${checkedLangLongestCaptions} longest-caption fits, ${checkedLangPopupPairs} popup+caption fits, ${noticeStepIds.length} notices, ${uiKeys.length} UI keys, ${coachKeys.length} coach keys, 20-lang seat names, HUD >=2.4% floor, rule 6.8 solo-play check)`,
);
