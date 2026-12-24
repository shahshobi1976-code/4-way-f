import { Text, TextStyle } from 'pixi.js';
import { CanvasTextGenerator } from '../node_modules/pixi.js/lib/scene/text/canvas/CanvasTextGenerator.mjs';
import {
    DEMO_RTL_CHECK_LANGS,
    resolveBoardBidiText,
    resolveBoardWrappedText,
    resolveDemoBoardBidiText,
    resolveDemoBoardWrappedText,
    stripBidiIsolates,
    verifyRenderedRtlNameplateText,
} from '../src/game/demoBidi';
import { getDemoSeatColorName, getDemoUiText } from '../src/game/demoLessonText';
import { POPUP_FONT_FAMILY } from '../src/game/pixiPopup';
import { LANGS, colorName, isRtlLang, tr } from '../src/i18n';

function assert(cond: unknown, msg: string): void {
    if (!cond) {
        console.error('❌ DEMO RTL NAMEPLATES TEST FAILED:', msg);
        process.exit(1);
    }
}

interface DrawCall {
    kind: 'fill' | 'stroke';
    text: string;
    x: number;
    y: number;
}

// Install headless Canvas 2D shim that records every fillText / strokeText call
const drawCalls: DrawCall[] = [];
const makeFakeCtx = () => {
    const ctx: any = {
        font: '19px sans-serif',
        direction: 'ltr',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        fillStyle: '#fff',
        strokeStyle: '#000',
        lineWidth: 1,
        globalAlpha: 1,
        shadowColor: 'transparent',
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        lineJoin: 'round',
        lineCap: 'round',
        miterLimit: 10,
        measureText: (txt: string) => {
            const match = /(\d+(?:\.\d+)?)px/.exec(String(ctx.font || '19px'));
            const px = match ? Number(match[1]) : 19;
            // Assign deterministic non-zero advance per grapheme so x-ordering reflects real LTR advance
            const visible = stripBidiIsolates(txt || '');
            const w = Math.max(0, Array.from(visible).length * px * 0.6);
            return {
                width: w,
                actualBoundingBoxLeft: 0,
                actualBoundingBoxRight: w,
                actualBoundingBoxAscent: px * 0.8,
                actualBoundingBoxDescent: px * 0.25,
                fontBoundingBoxAscent: px * 0.9,
                fontBoundingBoxDescent: px * 0.25,
            };
        },
        fillText: (text: string, x: number, y: number) => {
            drawCalls.push({ kind: 'fill', text, x, y });
        },
        strokeText: (text: string, x: number, y: number) => {
            drawCalls.push({ kind: 'stroke', text, x, y });
        },
        clearRect: () => {},
        save: () => {},
        restore: () => {},
        scale: () => {},
        setTransform: () => {},
        translate: () => {},
    };
    return ctx;
};

if (!(globalThis as any).CanvasRenderingContext2D) {
    (globalThis as any).CanvasRenderingContext2D = function CanvasRenderingContext2D() {};
}
const sharedFakeCtx = makeFakeCtx();
if (!(globalThis as any).document) {
    (globalThis as any).document = {
        createElement: (tag: string) =>
            tag === 'canvas'
                ? {
                      width: 512,
                      height: 128,
                      getContext: () => sharedFakeCtx,
                  }
                : {},
        addEventListener: () => {},
        removeEventListener: () => {},
    };
}
if (!(globalThis as any).OffscreenCanvas) {
    (globalThis as any).OffscreenCanvas = undefined;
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

function renderThroughPixiTextGenerator(pixiText: Text): DrawCall[] {
    drawCalls.length = 0;
    const style = pixiText.style as TextStyle;
    const ctxWrap = { canvas: { width: 512, height: 128 }, context: sharedFakeCtx };
    // Invoke Pixi v8's exact CanvasTextGenerator._drawLetterSpacing path
    (CanvasTextGenerator as any)._drawLetterSpacing(
        pixiText.text,
        style,
        ctxWrap,
        0,
        24,
        false,
        0,
    );
    return drawCalls.filter((c) => c.kind === 'fill');
}

// 1. Prove the OLD buggy nameplate config (raw RTL + letterSpacing: 0.75) FAILS logical order
//    and literally places the LAST logical letter at the right-most x position in Pixi v8.
let oldFailuresCaught = 0;
for (const lang of DEMO_RTL_CHECK_LANGS) {
    for (let seat = 0; seat < 4; seat++) {
        const expected = getDemoSeatColorName(lang, seat).toUpperCase();
        const oldPlate = new Text({
            text: expected,
            style: {
                fontFamily: 'Arial Black, Impact, sans-serif',
                fontSize: 19,
                fontWeight: '900',
                fill: 0xffffff,
                stroke: { color: 0x1a1a1a, width: 4 },
                letterSpacing: 0.75,
            },
        });
        const calls = renderThroughPixiTextGenerator(oldPlate);
        assert(calls.length > 1, `Expected old config for ${lang}[${seat}] ("${expected}") to split into char-by-char LTR calls, got ${calls.length}`);
        const sortedByX = [...calls].sort((a, b) => a.x - b.x);
        const leftMostDrawn = sortedByX[0].text;
        const rightMostDrawn = sortedByX[sortedByX.length - 1].text;
        const expectedChars = Array.from(expected);
        const firstLogical = expectedChars[0];
        const lastLogical = expectedChars[expectedChars.length - 1];
        assert(
            leftMostDrawn === firstLogical &&
                rightMostDrawn === lastLogical &&
                (firstLogical === lastLogical || rightMostDrawn !== firstLogical),
            `Expected old bug to flip ${lang}[${seat}] ("${expected}") LTR (leftMost=${firstLogical}, rightMost=${lastLogical}), got leftMost=${leftMostDrawn}, rightMost=${rightMostDrawn}`,
        );
        const verifyOld = verifyRenderedRtlNameplateText(
            oldPlate.text,
            expected,
            Number(oldPlate.style.letterSpacing ?? 0),
            String(oldPlate.style.fontFamily ?? ''),
        );
        assert(!verifyOld.ok, `Verifier MUST fail on old buggy nameplate for ${lang}[${seat}] ("${expected}")`);
        oldFailuresCaught++;
    }
}
assert(oldFailuresCaught === 12, `Expected 12/12 old-behavior failures caught, got ${oldFailuresCaught}`);

// 2. Prove the FIXED Demo nameplate path renders a SINGLE fillText call containing the exact
//    \u2067...\u2069 isolated logical string (first logical letter is right-most in UAX #9 RTL run).
const sampleLog: string[] = [];
for (const lang of DEMO_RTL_CHECK_LANGS) {
    for (let seat = 0; seat < 4; seat++) {
        const expected = getDemoSeatColorName(lang, seat).toUpperCase();
        const fmt = resolveDemoBoardBidiText(expected, lang, 0.75);
        const fixedPlate = new Text({
            text: fmt.text,
            style: {
                fontFamily: fmt.fontFamily,
                fontSize: 19,
                fontWeight: '900',
                fill: 0xffffff,
                stroke: { color: 0x1a1a1a, width: 4 },
                letterSpacing: fmt.letterSpacing,
            },
        });
        const verify = verifyRenderedRtlNameplateText(
            fixedPlate.text,
            expected,
            Number(fixedPlate.style.letterSpacing ?? 0),
            String(fixedPlate.style.fontFamily ?? ''),
        );
        assert(verify.ok, `Fixed Demo nameplate failed for ${lang}[${seat}] ("${expected}"): ${verify.reason}`);

        // Idempotency check: calling resolveDemoBoardBidiText a second time must never double-wrap
        const twice = resolveDemoBoardBidiText(fmt.text, lang, 0.75);
        assert(twice.text === fmt.text, `Double-call changed ${lang}[${seat}] text: "${fmt.text}" -> "${twice.text}"`);
        assert(!twice.text.startsWith('\u2067\u2067'), `Double-wrapped isolate in ${lang}[${seat}]`);

        // Confirm Pixi CanvasTextGenerator emits ONE unsplit fillText call with exact logical order
        const calls = renderThroughPixiTextGenerator(fixedPlate);
        assert(calls.length === 1, `Expected 1 single shaped fillText call for ${lang}[${seat}], got ${calls.length}`);
        const emitted = calls[0].text;
        assert(emitted.startsWith('\u2067') && emitted.endsWith('\u2069'), `Missing RTL isolate on Pixi fillText payload for ${lang}[${seat}]`);
        const logical = stripBidiIsolates(emitted);
        assert(logical === expected, `Pixi fillText logical mismatch for ${lang}[${seat}]: got "${logical}", expected "${expected}"`);
        const firstLogical = Array.from(expected)[0];
        assert(verify.rightMostGlyph === firstLogical, `Expected right-most glyph "${firstLogical}", got "${verify.rightMostGlyph}"`);
        sampleLog.push(`${lang}[${seat}]=${logical}(first→right:${firstLogical})`);
    }
}

// 3. Verify all 20 languages through Demo nameplate + Demo turn label + Demo HUD pills
for (const { code: lang } of LANGS) {
    const rtl = isRtlLang(lang);
    for (let seat = 0; seat < 4; seat++) {
        const expected = getDemoSeatColorName(lang, seat).toUpperCase();
        const fmt = resolveDemoBoardBidiText(expected, lang, 0.75);
        if (rtl) {
            assert(fmt.letterSpacing === 0, `${lang}[${seat}] RTL must use letterSpacing=0`);
            assert(fmt.text.startsWith('\u2067') && fmt.text.endsWith('\u2069'), `${lang}[${seat}] RTL must be RLI-isolated`);
            assert(stripBidiIsolates(fmt.text) === expected, `${lang}[${seat}] RTL logical text altered`);
        } else {
            assert(fmt.letterSpacing === 0.75, `${lang}[${seat}] LTR should keep letterSpacing=0.75`);
            assert(fmt.text === expected, `${lang}[${seat}] LTR text must remain untouched`);
            assert(!/[\u2066\u2067\u2069]/.test(fmt.text), `${lang}[${seat}] LTR text must not have bidi isolates`);
        }
    }

    // Demo turn label (mixed emoji + seat name)
    const rawTurn = `🎲 ${tr(lang, 'turn', { n: getDemoSeatColorName(lang, 0) })}`;
    const wrapped = resolveDemoBoardWrappedText(rawTurn, lang, {
        fontSize: 16,
        fontWeight: '800',
        wordWrap: true,
        wordWrapWidth: 320,
        align: 'center',
    });
    if (rtl) {
        assert(wrapped.letterSpacing === 0, `${lang} turnTxt must use letterSpacing=0`);
        assert(wrapped.text.includes('\u2067') && wrapped.text.includes('\u2069'), `${lang} turnTxt must be RLI-isolated`);
    }
    assert(stripBidiIsolates(wrapped.text).replace(/\n/g, ' ').includes(getDemoSeatColorName(lang, 0)), `${lang} turnTxt lost seat name`);

    // Demo HUD pill (e.g. bonusTurnReady)
    const hudRaw = getDemoUiText('bonusTurnReady', lang);
    const hudFmt = resolveDemoBoardBidiText(hudRaw, lang, 0);
    assert(hudFmt.letterSpacing === 0, `${lang} HUD pill letterSpacing must be 0`);
    assert(stripBidiIsolates(hudFmt.text) === hudRaw, `${lang} HUD pill logical order mismatch`);
}

// 4. Normal gameplay RTL nameplates, speech bubble header/body, and turnTxt for ur/ar/fa
//    Note: normal gameplay seat 3 uses colorName(lang, 3) (ur: آسمانی, ar: سماوي, fa: فیروزه‌ای).
const NORMAL_PLATE_FONT = 'Arial Black, Impact, sans-serif';
const NORMAL_TEXT_FONT = 'Arial, sans-serif';
const normalRtlLog: string[] = [];
for (const lang of DEMO_RTL_CHECK_LANGS) {
    for (let seat = 0; seat < 4; seat++) {
        const expected = colorName(lang, seat).toUpperCase();
        const fmt = resolveBoardBidiText(expected, lang, 0.75, NORMAL_PLATE_FONT);
        const plateText = new Text({
            text: fmt.text,
            style: {
                fontFamily: fmt.fontFamily,
                fontSize: 19,
                fontWeight: '900',
                fill: 0xffffff,
                stroke: { color: 0x1a1a1a, width: 4 },
                letterSpacing: fmt.letterSpacing,
            },
        });
        const verify = verifyRenderedRtlNameplateText(
            plateText.text,
            expected,
            Number(plateText.style.letterSpacing ?? 0),
            String(plateText.style.fontFamily ?? ''),
        );
        assert(verify.ok, `Normal nameplate failed for ${lang}[${seat}] ("${expected}"): ${verify.reason}`);
        const twice = resolveBoardBidiText(fmt.text, lang, 0.75, NORMAL_PLATE_FONT);
        assert(twice.text === fmt.text && !twice.text.startsWith('\u2067\u2067'), `Normal nameplate not idempotent for ${lang}[${seat}]`);
        const calls = renderThroughPixiTextGenerator(plateText);
        assert(calls.length === 1, `Normal nameplate ${lang}[${seat}] must emit 1 fillText call, got ${calls.length}`);
        assert(stripBidiIsolates(calls[0].text) === expected, `Normal nameplate ${lang}[${seat}] logical mismatch`);
        normalRtlLog.push(`${lang}[${seat}]=${expected}`);

        // Normal speech bubble header: "🗣️ <name>" (base letterSpacing 0.4, Arial)
        const rawHeader = `🗣️ ${colorName(lang, seat)}`;
        const hFmt = resolveBoardBidiText(rawHeader, lang, 0.4, NORMAL_TEXT_FONT);
        assert(hFmt.letterSpacing === 0, `Speech header ${lang}[${seat}] must use letterSpacing=0`);
        assert(hFmt.fontFamily === POPUP_FONT_FAMILY, `Speech header ${lang}[${seat}] must use POPUP_FONT_FAMILY`);
        assert(hFmt.text.startsWith('\u2067') && hFmt.text.endsWith('\u2069'), `Speech header ${lang}[${seat}] must be RLI-isolated`);
        assert(stripBidiIsolates(hFmt.text) === rawHeader, `Speech header ${lang}[${seat}] logical mismatch`);
        const hNode = new Text({
            text: hFmt.text,
            style: { fontFamily: hFmt.fontFamily, fontSize: 12, fontWeight: '900', letterSpacing: hFmt.letterSpacing },
        });
        assert(renderThroughPixiTextGenerator(hNode).length === 1, `Speech header ${lang}[${seat}] must emit 1 fillText call`);
    }

    // Normal speech bubble body
    const rawBody = tr(lang, 'abandonedS', { n: colorName(lang, 0) });
    const bFmt = resolveBoardWrappedText(
        rawBody,
        lang,
        { fontSize: 13.5, fontWeight: '700', wordWrap: true, wordWrapWidth: 220, lineHeight: 17 },
        NORMAL_TEXT_FONT,
    );
    assert(bFmt.letterSpacing === 0, `Speech body ${lang} must use letterSpacing=0`);
    assert(bFmt.fontFamily === POPUP_FONT_FAMILY, `Speech body ${lang} must use POPUP_FONT_FAMILY`);
    assert(stripBidiIsolates(bFmt.text).replace(/\n/g, ' ').includes(colorName(lang, 0)), `Speech body ${lang} lost seat name`);

    // Normal turnTxt paths: local turn, AI rolling, online waiting, penalty
    const turnSamples = [
        `🎲 ${tr(lang, 'turn', { n: colorName(lang, 1) })}`,
        `🤖 🎲 ${colorName(lang, 2)} is rolling...`,
        `⏳ Waiting for 🎲 ${colorName(lang, 3)}...`,
        `⚠️ ${tr(lang, 'abandonedS', { n: colorName(lang, 0) })}`,
        `⚠️ PENALTY: ${colorName(lang, 0)} missed a capture! Token(s) sent back to base!`,
    ];
    for (const sample of turnSamples) {
        const tFmt = resolveBoardWrappedText(
            sample,
            lang,
            { fontSize: 13, fontWeight: '800', wordWrap: true, wordWrapWidth: 320, align: 'center' },
            NORMAL_TEXT_FONT,
        );
        assert(tFmt.letterSpacing === 0, `Normal turnTxt (${lang}) must use letterSpacing=0 for "${sample}"`);
        assert(tFmt.fontFamily === POPUP_FONT_FAMILY, `Normal turnTxt (${lang}) must use POPUP_FONT_FAMILY for "${sample}"`);
        for (const line of tFmt.text.split('\n')) {
            const tNode = new Text({
                text: line,
                style: { fontFamily: tFmt.fontFamily, fontSize: 13, fontWeight: '800', letterSpacing: tFmt.letterSpacing },
            });
            assert(renderThroughPixiTextGenerator(tNode).length === 1, `Normal turnTxt line must emit 1 fillText call for "${line}"`);
        }
        assert(
            !tFmt.text.startsWith('\u2067\u2067') && !tFmt.text.endsWith('\u2069\u2069'),
            `Normal turnTxt double-wrapped isolate for "${sample}"`,
        );
    }
}

// 5. Mixed-script player names (Latin in RTL UI, RTL in EN UI, digits, emoji, spaces, mixed Latin+RTL)
// 5a. Pure Latin player name in RTL UI -> MUST stay unchanged LTR (letterSpacing 0.75, normal plate font)
for (const lang of DEMO_RTL_CHECK_LANGS) {
    const latinPlate = 'ALEX 42';
    const fmt = resolveBoardBidiText(latinPlate, lang, 0.75, NORMAL_PLATE_FONT);
    assert(fmt.text === latinPlate, `Latin name in ${lang} UI must stay unchanged`);
    assert(fmt.letterSpacing === 0.75, `Latin name in ${lang} UI must keep letterSpacing=0.75`);
    assert(fmt.fontFamily === NORMAL_PLATE_FONT, `Latin name in ${lang} UI must keep normal plate font`);
    assert(!/[\u2066\u2067\u2069\u200E\u200F]/.test(fmt.text), `Latin name in ${lang} UI must have no bidi isolates`);

    const latinHeader = '🗣️ Alex 42';
    const hFmt = resolveBoardBidiText(latinHeader, lang, 0.4, NORMAL_TEXT_FONT);
    assert(hFmt.text === latinHeader, `Latin speech header in ${lang} UI must stay unchanged`);
    assert(hFmt.letterSpacing === 0.4, `Latin speech header in ${lang} UI must keep letterSpacing=0.4`);
    assert(hFmt.fontFamily === NORMAL_TEXT_FONT, `Latin speech header in ${lang} UI must keep Arial`);

    const waitingLatin = '⏳ Waiting for 🎲 Alex...';
    const wFmt = resolveBoardWrappedText(waitingLatin, lang, { fontSize: 13, wordWrap: false }, NORMAL_TEXT_FONT);
    assert(wFmt.text === waitingLatin, `Online LTR wait text in ${lang} UI must stay unchanged`);
    assert(wFmt.fontFamily === NORMAL_TEXT_FONT, `Online LTR wait text in ${lang} UI must keep Arial`);
}

// 5b. Standalone RTL names (including digits, emoji, spaces) in English UI -> shaped single-call, no reversal
const standaloneRtlNames = ['محمد', 'سعد 77', '🏆 فاطمہ 2', 'علی رضا'];
for (const rawName of standaloneRtlNames) {
    const fmt = resolveBoardBidiText(rawName.toUpperCase(), 'en', 0.75, NORMAL_PLATE_FONT);
    assert(fmt.letterSpacing === 0, `RTL name "${rawName}" in en UI must use letterSpacing=0`);
    assert(fmt.fontFamily === POPUP_FONT_FAMILY, `RTL name "${rawName}" in en UI must use POPUP_FONT_FAMILY`);
    assert(fmt.text.startsWith('\u2067') && fmt.text.endsWith('\u2069'), `RTL name "${rawName}" in en UI must be RLI-isolated`);
    assert(stripBidiIsolates(fmt.text) === rawName.toUpperCase(), `RTL name "${rawName}" in en UI logical mismatch`);
    const twice = resolveBoardBidiText(fmt.text, 'en', 0.75, NORMAL_PLATE_FONT);
    assert(twice.text === fmt.text && !twice.text.startsWith('\u2067\u2067'), `RTL name "${rawName}" not idempotent`);
    const node = new Text({
        text: fmt.text,
        style: { fontFamily: fmt.fontFamily, fontSize: 19, fontWeight: '900', letterSpacing: fmt.letterSpacing },
    });
    const calls = renderThroughPixiTextGenerator(node);
    assert(calls.length === 1, `RTL name "${rawName}" in en UI must emit 1 fillText call, got ${calls.length}`);

    // Speech bubble header in en UI with RTL player name
    const hFmt = resolveBoardBidiText(`🗣️ ${rawName}`, 'en', 0.4, NORMAL_TEXT_FONT);
    assert(hFmt.letterSpacing === 0 && hFmt.fontFamily === POPUP_FONT_FAMILY, `Speech header for "${rawName}" in en UI failed`);
    assert(stripBidiIsolates(hFmt.text) === `🗣️ ${rawName}`, `Speech header logical mismatch for "${rawName}"`);
}

// 5c. Mixed Latin + RTL names in en and ar UIs -> letterSpacing=0, POPUP_FONT_FAMILY, single fillText call
const mixedCases: Array<{ name: string; lang: string }> = [
    { name: 'ALI احمد', lang: 'en' },
    { name: 'ALI احمد', lang: 'ar' },
    { name: 'علي PRO 9', lang: 'ar' },
    { name: 'علي PRO 9', lang: 'en' },
    { name: 'ALEXANDER احمد', lang: 'ar' },
];
for (const { name, lang } of mixedCases) {
    const fmt = resolveBoardBidiText(name, lang, 0.75, NORMAL_PLATE_FONT);
    assert(fmt.letterSpacing === 0, `Mixed name "${name}" (${lang}) must use letterSpacing=0`);
    assert(fmt.fontFamily === POPUP_FONT_FAMILY, `Mixed name "${name}" (${lang}) must use POPUP_FONT_FAMILY`);
    assert(stripBidiIsolates(fmt.text) === name, `Mixed name "${name}" (${lang}) logical mismatch`);
    const twice = resolveBoardBidiText(fmt.text, lang, 0.75, NORMAL_PLATE_FONT);
    assert(twice.text === fmt.text && !twice.text.startsWith('\u2067\u2067'), `Mixed name "${name}" (${lang}) not idempotent`);
    const node = new Text({
        text: fmt.text,
        style: { fontFamily: fmt.fontFamily, fontSize: 19, fontWeight: '900', letterSpacing: fmt.letterSpacing },
    });
    const calls = renderThroughPixiTextGenerator(node);
    assert(calls.length === 1, `Mixed name "${name}" (${lang}) must emit 1 fillText call, got ${calls.length}`);
}

// 5d. Online turnTxt with RTL player name inside English UI
const onlineRtlWait = '⏳ Waiting for 🎲 محمد...';
const waitFmt = resolveBoardWrappedText(
    onlineRtlWait,
    'en',
    { fontSize: 13, fontWeight: '800', wordWrap: false },
    NORMAL_TEXT_FONT,
);
assert(waitFmt.letterSpacing === 0, 'Online wait text with RTL name must use letterSpacing=0');
assert(waitFmt.fontFamily === POPUP_FONT_FAMILY, 'Online wait text with RTL name must use POPUP_FONT_FAMILY');
assert(stripBidiIsolates(waitFmt.text) === onlineRtlWait, 'Online wait text with RTL name logical mismatch');
const waitNode = new Text({
    text: waitFmt.text,
    style: { fontFamily: waitFmt.fontFamily, fontSize: 13, fontWeight: '800', letterSpacing: waitFmt.letterSpacing },
});
assert(renderThroughPixiTextGenerator(waitNode).length === 1, 'Online wait text with RTL name must emit 1 fillText call');

// 6. LTR regression check: en, es, fr, de, zh normal nameplates MUST remain completely untouched
const LTR_REGRESSION_LANGS = ['en', 'es', 'fr', 'de', 'zh'] as const;
let ltrChecked = 0;
for (const lang of LTR_REGRESSION_LANGS) {
    for (let seat = 0; seat < 4; seat++) {
        const expected = colorName(lang, seat).toUpperCase();
        const fmt = resolveBoardBidiText(expected, lang, 0.75, NORMAL_PLATE_FONT);
        assert(fmt.text === expected, `LTR regression: ${lang}[${seat}] string changed "${expected}" -> "${fmt.text}"`);
        assert(fmt.letterSpacing === 0.75, `LTR regression: ${lang}[${seat}] letterSpacing changed to ${fmt.letterSpacing}`);
        assert(fmt.fontFamily === NORMAL_PLATE_FONT, `LTR regression: ${lang}[${seat}] fontFamily changed to "${fmt.fontFamily}"`);
        assert(!fmt.hasRtl && !fmt.useRtl, `LTR regression: ${lang}[${seat}] unexpectedly flagged RTL`);
        assert(!/[\u2066\u2067\u2068\u2069\u200E\u200F]/.test(fmt.text), `LTR regression: ${lang}[${seat}] contains bidi controls`);
        ltrChecked++;
    }
}
assert(ltrChecked === 20, `Expected 20 LTR regression nameplates checked, got ${ltrChecked}`);

console.log(`Old buggy behavior caught: ${oldFailuresCaught}/12 RTL seat nameplates flipped under letterSpacing=0.75`);
console.log(`Fixed Demo RTL nameplates: ${sampleLog.join(', ')}`);
console.log(`Fixed Normal RTL nameplates: ${normalRtlLog.join(', ')}`);
console.log(
    '✅ PASS: demo_rtl_nameplates (12/12 old-bug caught, 12/12 Demo + 12/12 Normal ur/ar/fa nameplates, speech headers/bodies, turnTxt, mixed names, 20-lang Demo & 20/20 LTR regression verified)',
);
