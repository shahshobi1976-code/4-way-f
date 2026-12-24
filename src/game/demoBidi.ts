// Single-pass bidi/RTL text helpers for Demo-only Pixi board text (nameplates, turn label, notices, HUD).
// Normal (non-Demo) gameplay does not call these helpers.

import type { TextStyleOptions } from 'pixi.js';
import { isRtlLang } from '../i18n';
import {
    POPUP_FONT_FAMILY,
    formatBidiText,
    resolvePopupTextLayout,
    shouldApplyRtlBidi,
} from './pixiPopup';

export const DEMO_RTL_CHECK_LANGS = ['ur', 'ar', 'fa'] as const;
const RTL_SCRIPT_RE = /[\u0590-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

export function hasRtlScriptChars(text: string): boolean {
    return Boolean(text && RTL_SCRIPT_RE.test(text));
}

export interface DemoBoardBidiTextResult {
    text: string;
    letterSpacing: number;
    fontFamily: string;
    useRtl: boolean;
    hasRtl: boolean;
}

export interface DemoBoardWrappedTextResult extends DemoBoardBidiTextResult {
    wordWrap: boolean;
}

/**
 * Formats a single-line board label (normal or Demo gameplay) using the exact
 * same `formatBidiText` path as popups and Coach captions, applied once.
 * - Pure LTR text keeps exact `baseLetterSpacing` and `baseFontFamily`.
 * - Any text containing RTL script chars (including RTL player names inside LTR UI)
 *   gets `letterSpacing: 0` and `POPUP_FONT_FAMILY` so Pixi v8's `_drawLetterSpacing`
 *   never splits or reverses RTL characters left-to-right.
 */
export function resolveBoardBidiText(
    rawText: string,
    lang: string,
    baseLetterSpacing = 0,
    baseFontFamily = 'Arial Black, Impact, sans-serif',
): DemoBoardBidiTextResult {
    const hasRtl = hasRtlScriptChars(rawText);
    if (!hasRtl) {
        return {
            text: rawText,
            letterSpacing: baseLetterSpacing,
            fontFamily: baseFontFamily,
            useRtl: false,
            hasRtl: false,
        };
    }
    const rtl = isRtlLang(lang);
    const hasLatin = /[A-Za-z]/.test(rawText);
    const useRtl = rtl ? shouldApplyRtlBidi(rawText, true) : !hasLatin;
    const text = useRtl ? formatBidiText(rawText, true) : rawText;
    return {
        text,
        letterSpacing: 0,
        fontFamily: POPUP_FONT_FAMILY,
        useRtl,
        hasRtl: true,
    };
}

/**
 * Formats a potentially wrapped board label (normal or Demo gameplay) using the
 * exact same `resolvePopupTextLayout` path as popups, applied once.
 * Pure LTR text is returned unchanged with its original font and letterSpacing.
 */
export function resolveBoardWrappedText(
    rawText: string,
    lang: string,
    styleOpts: Partial<TextStyleOptions>,
    baseFontFamily = 'Arial, sans-serif',
): DemoBoardWrappedTextResult {
    const hasRtl = hasRtlScriptChars(rawText);
    if (!hasRtl) {
        return {
            text: rawText,
            wordWrap: Boolean(styleOpts.wordWrap),
            letterSpacing: styleOpts.letterSpacing ?? 0,
            fontFamily: baseFontFamily,
            useRtl: false,
            hasRtl: false,
        };
    }
    const rtl = isRtlLang(lang);
    const hasLatin = /[A-Za-z]/.test(rawText);
    if (rtl || !hasLatin) {
        const resolved = resolvePopupTextLayout(
            rawText,
            {
                ...styleOpts,
                fontFamily: POPUP_FONT_FAMILY,
            },
            true,
        );
        return {
            text: resolved.text,
            wordWrap: resolved.wordWrap,
            letterSpacing: 0,
            fontFamily: POPUP_FONT_FAMILY,
            useRtl: resolved.useRtl,
            hasRtl: true,
        };
    }
    // Mixed LTR-dominant text containing an RTL player name (e.g. "Waiting for محمد..."):
    // keep LTR base order while disabling letterSpacing and enabling the Arabic font stack
    // so the embedded RTL name shapes cleanly without reversal.
    return {
        text: rawText,
        wordWrap: Boolean(styleOpts.wordWrap),
        letterSpacing: 0,
        fontFamily: POPUP_FONT_FAMILY,
        useRtl: false,
        hasRtl: true,
    };
}

/**
 * Formats a single-line Demo board label (always uses POPUP_FONT_FAMILY for full
 * 20-language glyph coverage including Indic/CJK).
 */
export function resolveDemoBoardBidiText(
    rawText: string,
    lang: string,
    baseLetterSpacing = 0,
): DemoBoardBidiTextResult {
    return resolveBoardBidiText(rawText, lang, baseLetterSpacing, POPUP_FONT_FAMILY);
}

/**
 * Formats a potentially wrapped Demo board label (always uses POPUP_FONT_FAMILY).
 */
export function resolveDemoBoardWrappedText(
    rawText: string,
    lang: string,
    styleOpts: Partial<TextStyleOptions>,
): DemoBoardWrappedTextResult {
    return resolveBoardWrappedText(rawText, lang, styleOpts, POPUP_FONT_FAMILY);
}

export function stripBidiIsolates(text: string): string {
    return (text || '').replace(/[\u2066\u2067\u2068\u2069\u200E\u200F]/g, '');
}

export interface RtlNameplateVerification {
    ok: boolean;
    reason?: string;
    logicalText: string;
    expectedText: string;
    letterSpacing: number;
    hasSingleRliWrap: boolean;
    rightMostGlyph: string;
    expectedFirstGlyph: string;
}

/**
 * Verifies that a Pixi nameplate Text object's string + style will render an RTL
 * seat name in correct logical order (first logical letter rendered right-most)
 * without double-wrapping or Pixi `_drawLetterSpacing` LTR reversal.
 */
export function verifyRenderedRtlNameplateText(
    renderedText: string,
    expectedRawName: string,
    letterSpacing: number,
    fontFamily?: string,
): RtlNameplateVerification {
    const expectedChars = Array.from(expectedRawName);
    const expectedFirstGlyph = expectedChars[0] ?? '';
    const hasSingleRliWrap =
        renderedText.startsWith('\u2067') &&
        renderedText.endsWith('\u2069') &&
        !renderedText.startsWith('\u2067\u2067') &&
        !renderedText.endsWith('\u2069\u2069');
    const logicalText = stripBidiIsolates(renderedText);
    const logicalChars = Array.from(logicalText);

    // When letterSpacing > 0 (and experimentalLetterSpacing is false, Pixi v8 default),
    // CanvasTextGenerator._drawLetterSpacing emits graphemes one-by-one LTR, placing
    // the LAST logical char at the right-most position and flipping the word visually.
    const drawsCharByCharLtr = Number(letterSpacing || 0) !== 0;
    const rightMostGlyph = drawsCharByCharLtr
        ? (logicalChars[logicalChars.length - 1] ?? '')
        : (logicalChars[0] ?? '');

    if (drawsCharByCharLtr) {
        return {
            ok: false,
            reason: `letterSpacing=${letterSpacing} triggers Pixi LTR char-by-char reversal`,
            logicalText,
            expectedText: expectedRawName,
            letterSpacing,
            hasSingleRliWrap,
            rightMostGlyph,
            expectedFirstGlyph,
        };
    }
    if (!hasSingleRliWrap) {
        return {
            ok: false,
            reason: renderedText.startsWith('\u2067\u2067')
                ? 'double-wrapped RTL isolate'
                : 'missing single U+2067..U+2069 RTL isolate',
            logicalText,
            expectedText: expectedRawName,
            letterSpacing,
            hasSingleRliWrap,
            rightMostGlyph,
            expectedFirstGlyph,
        };
    }
    if (logicalText !== expectedRawName) {
        return {
            ok: false,
            reason: `logical order mismatch: got "${logicalText}", expected "${expectedRawName}"`,
            logicalText,
            expectedText: expectedRawName,
            letterSpacing,
            hasSingleRliWrap,
            rightMostGlyph,
            expectedFirstGlyph,
        };
    }
    if (fontFamily && !fontFamily.includes('Noto Sans Arabic') && !fontFamily.includes('Noto Naskh Arabic')) {
        return {
            ok: false,
            reason: `fontFamily missing Arabic/Persian/Urdu stack: "${fontFamily}"`,
            logicalText,
            expectedText: expectedRawName,
            letterSpacing,
            hasSingleRliWrap,
            rightMostGlyph,
            expectedFirstGlyph,
        };
    }
    return {
        ok: true,
        logicalText,
        expectedText: expectedRawName,
        letterSpacing,
        hasSingleRliWrap,
        rightMostGlyph,
        expectedFirstGlyph,
    };
}
