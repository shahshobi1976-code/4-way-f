import { Container } from 'pixi.js';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { LANGS, tr } from '../src/i18n';
import { BG_NAMES } from '../src/game/draw';
import { BGM_TRACKS } from '../src/game/music';
import { BOARD_THEME_LIST, DICE_STYLE_LIST } from '../src/game/themes';
import { TOKEN_STYLE_LIST } from '../src/game/tokens';
import {
    SETTINGS_REGISTRY,
    SETTINGS_REGISTRY_BY_ID,
    STATIC_SETTING_IDS,
    getBgIdSlug,
    getBgLabelKey,
    getBoardLabelKey,
    getDiceLabelKey,
    getMusicTrackLabelKey,
    getTokenLabelKey,
} from '../src/game/settingsRegistry';

import {
    SETTINGS_TOUR_TEXT_EN,
    SETTINGS_TOUR_TRANSLATIONS,
    getSettingsTourCountsByLang,
    getSettingsTourText,
} from '../src/game/settingsTourText';
import { setDevRecordingMode, setDevUiScaleSetting } from '../src/game/bus';
import { findPixiControlById } from '../src/game/pixiFormControls';
import { POPUP_FONT_FAMILY, formatBidiText, resolvePopupTextLayout } from '../src/game/pixiPopup';
import { createPixiSettingsTourPopup } from '../src/game/pixiSettingsTour';
import { getProgression } from '../src/sdk/progression';
import { loadAdaptiveAiProfile } from '../src/state/aiAdaptiveProfile';
import { store } from '../src/state/store';

function fail(msg: string): never {
    console.error('❌ SETTINGS REGISTRY BUILD GUARD FAILED:', msg);
    process.exit(1);
}

function assert(cond: unknown, msg: string): void {
    if (!cond) fail(msg);
}

// 1. Uniqueness & structural integrity
const seenIds = new Set<string>();
for (const entry of SETTINGS_REGISTRY) {
    assert(typeof entry.id === 'string' && entry.id.startsWith('setting.'), `Invalid setting ID format: ${entry.id}`);
    assert(!seenIds.has(entry.id), `Duplicate setting ID in settingsRegistry.ts: ${entry.id}`);
    seenIds.add(entry.id);
    assert(typeof entry.labelKey === 'string' && entry.labelKey.length > 0, `Missing labelKey for ${entry.id}`);
    assert(typeof entry.section === 'string' && entry.section.length > 0, `Missing section for ${entry.id}`);
}

// 2. Catalog completeness: every Arena, Board, Token, Dice, and Music track must have a registry entry
assert(BG_NAMES.length === 17, `Expected 17 BG_NAMES, found ${BG_NAMES.length}`);
BG_NAMES.forEach((name, idx) => {
    const id = `setting.arena.${getBgIdSlug(idx)}`;
    const entry = SETTINGS_REGISTRY_BY_ID.get(id);
    assert(entry && entry.section === 'arena', `Missing registry entry for Background Arena '${name}' (${id})`);
    assert(entry.labelKey === getBgLabelKey(idx), `Label key mismatch for ${id}`);
});

BOARD_THEME_LIST.forEach((theme) => {
    const id = `setting.board.${theme.id}`;
    const entry = SETTINGS_REGISTRY_BY_ID.get(id);
    assert(entry && entry.section === 'board', `Missing registry entry for Board '${theme.id}' (${id})`);
    assert(entry.labelKey === getBoardLabelKey(theme.id), `Label key mismatch for ${id}`);
});

TOKEN_STYLE_LIST.forEach((tk) => {
    const id = `setting.token.${tk.id}`;
    const entry = SETTINGS_REGISTRY_BY_ID.get(id);
    assert(entry && entry.section === 'tokens', `Missing registry entry for Token '${tk.id}' (${id})`);
    assert(entry.labelKey === getTokenLabelKey(tk.id), `Label key mismatch for ${id}`);
});

DICE_STYLE_LIST.forEach((ds) => {
    const id = `setting.dice.${ds.id}`;
    const entry = SETTINGS_REGISTRY_BY_ID.get(id);
    assert(entry && entry.section === 'dice', `Missing registry entry for Dice '${ds.id}' (${id})`);
    assert(entry.labelKey === getDiceLabelKey(ds.id), `Label key mismatch for ${id}`);
});

BGM_TRACKS.forEach((track) => {
    const id = `setting.music.track.${track.id}`;
    const entry = SETTINGS_REGISTRY_BY_ID.get(id);
    assert(entry && entry.section === 'music', `Missing registry entry for Music track '${track.id}' (${id})`);
    assert(entry.labelKey === getMusicTrackLabelKey(track.id), `Label key mismatch for ${id}`);
});

// 3. Every registry entry's labelKey must translate cleanly across all 20 supported languages
for (const entry of SETTINGS_REGISTRY) {
    for (const { code } of LANGS) {
        const resolved = tr(code, entry.labelKey, {
            n: '10',
            s: '60',
            level: '4',
            key: 'k',
            item: 'Sample',
        });
        assert(
            typeof resolved === 'string' && resolved.trim().length > 0 && resolved !== entry.labelKey,
            `Registry labelKey '${entry.labelKey}' (for '${entry.id}') failed translation check in '${code}'`,
        );
    }
}

// 4. Every registry entry MUST have complete Batch 1 + Batch 2 + Batch 3 Settings Tour texts across all 20 languages
const TRANSLATED_TOUR_LANGS = [
    'ur',
    'hi',
    'es',
    'fr',
    'ar',
    'zh',
    'pt',
    'ru',
    'de',
    'it',
    'tr',
    'id',
    'bn',
    'fa',
    'ja',
    'ko',
    'ta',
    'te',
    'vi',
] as const;
const POPULATED_TOUR_LANGS = ['en', ...TRANSLATED_TOUR_LANGS] as const;
const populatedSet = new Set<string>(POPULATED_TOUR_LANGS);
assert(
    POPULATED_TOUR_LANGS.length === LANGS.length,
    `Expected all ${LANGS.length} languages in POPULATED_TOUR_LANGS`,
);

const visualWidth = (str: string): number =>
    Array.from(str).reduce((sum, ch) => sum + ((ch.codePointAt(0) || 0) > 255 ? 2 : 1), 0);

const tourMaxStats: Record<
    string,
    {
        title: number;
        titleId: string;
        text: number;
        vw: number;
        longestId: string;
    }
> = {};
for (const lang of POPULATED_TOUR_LANGS) {
    tourMaxStats[lang] = { title: 0, titleId: '', text: 0, vw: 0, longestId: '' };
    const langMap = SETTINGS_TOUR_TRANSLATIONS[lang];
    assert(Boolean(langMap), `SETTINGS_TOUR_TRANSLATIONS missing container for language '${lang}'`);
    for (const entry of SETTINGS_REGISTRY) {
        const rawItem = langMap[entry.id];
        assert(
            Boolean(rawItem && rawItem.title.trim().length > 0 && rawItem.text.trim().length > 0),
            `Missing or empty Settings Tour '${lang}' explanation text for registry entry '${entry.id}'`,
        );
        assert(
            rawItem.text.length <= 160,
            `Settings Tour '${lang}' explanation for '${entry.id}' exceeds 160 characters (${rawItem.text.length}): ${rawItem.text}`,
        );
        if (lang === 'zh' || lang === 'ja' || lang === 'ko') {
            assert(
                visualWidth(rawItem.text) <= 90,
                `Settings Tour '${lang}' visual width for '${entry.id}' exceeds 90 (${visualWidth(rawItem.text)}): ${rawItem.text}`,
            );
        }
        assert(
            !/setting\.[a-zA-Z0-9_.]+|\{[a-zA-Z0-9_]+\}/.test(`${rawItem.title} ${rawItem.text}`),
            `Settings Tour '${lang}' copy for '${entry.id}' contains code ID or raw placeholder`,
        );
        if (lang === 'fa') {
            assert(
                !/[ككيىةأإؤٹڈڑںےہھ]/.test(`${rawItem.title} ${rawItem.text}`),
                `Settings Tour 'fa' copy for '${entry.id}' contains Arabic/Urdu-only glyph instead of Persian`,
            );
        }
        if (rawItem.title.length > tourMaxStats[lang].title) {
            tourMaxStats[lang].title = rawItem.title.length;
            tourMaxStats[lang].titleId = entry.id;
        }
        if (rawItem.text.length > tourMaxStats[lang].text) {
            tourMaxStats[lang].text = rawItem.text.length;
            tourMaxStats[lang].vw = visualWidth(rawItem.text);
            tourMaxStats[lang].longestId = entry.id;
        }
        const resolved = getSettingsTourText(entry.id, lang);
        assert(
            resolved.title === rawItem.title && resolved.text === rawItem.text,
            `getSettingsTourText('${entry.id}', '${lang}') must return localized '${lang}' entry`,
        );
    }
}
// Verify Persian (fa) RTL bidi isolation & wrapped line integrity (no nested RLI isolates)
{
    const faStep = formatBidiText(tr('fa', 'coachStepOf', { n: '1', total: '108' }), true);
    assert(faStep.includes('\u20661 / 108\u2069'), `Expected isolated ratio in fa step badge: ${JSON.stringify(faStep)}`);
    const faWrapped = resolvePopupTextLayout(
        formatBidiText(SETTINGS_TOUR_TRANSLATIONS.fa['setting.tilt'].text, true),
        { fontFamily: POPUP_FONT_FAMILY, fontSize: 14, wordWrap: true, wordWrapWidth: 260 },
        true,
    );
    assert(!faWrapped.text.includes('\u2067\u2067'), 'Wrapped fa bidi text must not double-nest RLI isolates');
    assert(faWrapped.text.includes('\u2066۲۰°\u2069'), 'Wrapped fa bidi text must keep degree value isolated');
}
for (const { code } of LANGS) {
    assert(Boolean(SETTINGS_TOUR_TRANSLATIONS[code]), `SETTINGS_TOUR_TRANSLATIONS missing container for '${code}'`);
    assert(SETTINGS_TOUR_TEXT_EN[code] === undefined, 'Unexpected language key inside SETTINGS_TOUR_TEXT_EN');
}
const counts = getSettingsTourCountsByLang();
for (const c of counts) {
    assert(
        populatedSet.has(c.code) && c.count === SETTINGS_REGISTRY.length,
        `Tour count for '${c.code}' must match SETTINGS_REGISTRY.length (${SETTINGS_REGISTRY.length}, got ${c.count})`,
    );
}

// 5. Source enforcement: every setting.* ID used in pixiSettingsModal.ts must exist in settingsRegistry.ts
const settingsModalPath = path.resolve(process.cwd(), 'src/game/pixiSettingsModal.ts');
const settingsModalSrc = fs.readFileSync(settingsModalPath, 'utf8');

const literalSettingMatches = Array.from(settingsModalSrc.matchAll(/['"`](setting\.[a-zA-Z0-9_.]+)['"`]/g));
assert(literalSettingMatches.length >= STATIC_SETTING_IDS.length, 'Expected static setting IDs in pixiSettingsModal.ts');
for (const match of literalSettingMatches) {
    const id = match[1];
    assert(
        SETTINGS_REGISTRY_BY_ID.has(id),
        `Setting ID '${id}' in src/game/pixiSettingsModal.ts has NO entry in src/game/settingsRegistry.ts`,
    );
}

for (const staticId of STATIC_SETTING_IDS) {
    assert(
        settingsModalSrc.includes(`'${staticId}'`),
        `Registered static setting ID '${staticId}' is not wired in src/game/pixiSettingsModal.ts`,
    );
}

for (const helperName of [
    'getArenaSettingId(',
    'getBoardSettingId(',
    'getTokenSettingId(',
    'getDiceSettingId(',
    'getMusicTrackSettingId(',
]) {
    assert(
        settingsModalSrc.includes(helperName),
        `src/game/pixiSettingsModal.ts must wire catalog IDs through ${helperName}`,
    );
}

// 6. End-of-tour snapshot & cleanup test: running Settings Tour to Finish, Exit, or Skip
// must leave zero leftover Pixi overlay state and zero mutations to settings, gems, AI profile, or storage.
{
    const hadWin = Object.prototype.hasOwnProperty.call(globalThis, 'window');
    const prevWin = (globalThis as any).window;
    const hadDoc = Object.prototype.hasOwnProperty.call(globalThis, 'document');
    const prevDoc = (globalThis as any).document;
    const hadCtx2d = Object.prototype.hasOwnProperty.call(globalThis, 'CanvasRenderingContext2D');
    const prevCtx2d = (globalThis as any).CanvasRenderingContext2D;
    const hadHtmlCanvas = Object.prototype.hasOwnProperty.call(globalThis, 'HTMLCanvasElement');
    const prevHtmlCanvas = (globalThis as any).HTMLCanvasElement;

    const fakeGrad = { addColorStop: () => {} };
    const baseCtx: Record<string, any> = {
        font: '12px sans-serif',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        fillStyle: '#fff',
        strokeStyle: '#000',
        lineWidth: 1,
        globalAlpha: 1,
        shadowColor: 'transparent',
        shadowBlur: 0,
        measureText(txt: string) {
            const match = /(\d+(?:\.\d+)?)px/.exec(String(this.font || ''));
            const fontPx = match ? parseFloat(match[1]) : 12;
            let width = 0;
            for (const ch of String(txt || '')) {
                const cp = ch.codePointAt(0) || 0;
                if (cp >= 0x200b && cp <= 0x206f) continue;
                if (cp === 0x20) {
                    width += fontPx * 0.28;
                } else if (
                    (cp >= 0x3000 && cp <= 0x9fff) ||
                    (cp >= 0xac00 && cp <= 0xd7af) ||
                    (cp >= 0xf900 && cp <= 0xfaff)
                ) {
                    width += fontPx * 1.02;
                } else if (cp >= 0x0900 && cp <= 0x0d7f) {
                    // Indic scripts (hi, bn, ta, te) tend to have wider conjuncts/matras
                    width += fontPx * 0.88;
                } else if (cp >= 0x0600 && cp <= 0x06ff) {
                    width += fontPx * 0.66;
                } else {
                    width += fontPx * 0.58;
                }
            }
            return {
                width: Math.max(4, width),
                actualBoundingBoxAscent: Math.ceil(fontPx * 0.82),
                actualBoundingBoxDescent: Math.ceil(fontPx * 0.24),
                fontBoundingBoxAscent: Math.ceil(fontPx * 0.92),
                fontBoundingBoxDescent: Math.ceil(fontPx * 0.26),
            };
        },
        createRadialGradient: () => fakeGrad,
        createLinearGradient: () => fakeGrad,
    };
    const fakeCtx: any = new Proxy(baseCtx, {
        get(target, prop) {
            if (prop in target) return target[prop as string];
            return () => {};
        },
    });
    class FakeHTMLCanvasElement {
        width = 256;
        height = 64;
        style: Record<string, any> = {};
        getContext() {
            return fakeCtx;
        }
        toDataURL() {
            return '';
        }
    }

    const memLocalStorage = new Map<string, string>();
    const storageWrites: string[] = [];
    const mockLocalStorage = {
        get length() {
            return memLocalStorage.size;
        },
        key(index: number) {
            return Array.from(memLocalStorage.keys())[index] ?? null;
        },
        getItem(key: string) {
            return memLocalStorage.get(key) ?? null;
        },
        setItem(key: string, value: string) {
            storageWrites.push(`set:${key}`);
            memLocalStorage.set(key, String(value));
        },
        removeItem(key: string) {
            storageWrites.push(`remove:${key}`);
            memLocalStorage.delete(key);
        },
        clear() {
            storageWrites.push('clear');
            memLocalStorage.clear();
        },
    };

    if (!prevCtx2d) {
        (globalThis as any).CanvasRenderingContext2D = function CanvasRenderingContext2D() {};
    }
    if (!prevDoc) {
        if (!prevHtmlCanvas) {
            (globalThis as any).HTMLCanvasElement = FakeHTMLCanvasElement;
        }
        (globalThis as any).document = {
            createElement: (tag: string) =>
                tag === 'canvas'
                    ? new FakeHTMLCanvasElement()
                    : { style: {}, click: () => {}, setAttribute: () => {}, remove: () => {} },
            addEventListener: () => {},
            removeEventListener: () => {},
            body: { appendChild: () => {}, removeChild: () => {} },
        };
    }
    let nextRafId = 1;
    let rafClock = performance.now();
    const rafQueue = new Map<number, (ts: number) => void>();
    const advanceRafFrames = (frames = 5, stepMs = 120) => {
        for (let f = 0; f < frames; f++) {
            rafClock = Math.max(rafClock, performance.now()) + stepMs;
            const batch = Array.from(rafQueue.entries());
            rafQueue.clear();
            for (const [, cb] of batch) {
                cb(rafClock);
            }
        }
    };

    if (!prevWin) {
        (globalThis as any).window = {
            addEventListener: () => {},
            removeEventListener: () => {},
            requestAnimationFrame: (cb: (ts: number) => void) => {
                const id = nextRafId++;
                rafQueue.set(id, cb);
                return id;
            },
            cancelAnimationFrame: (id: number) => {
                rafQueue.delete(id);
            },
            setTimeout: (...args: any[]) => globalThis.setTimeout(...(args as [any, ...any[]])),
            clearTimeout: (id: any) => globalThis.clearTimeout(id),
            innerWidth: 1280,
            innerHeight: 720,
            devicePixelRatio: 1,
            localStorage: mockLocalStorage,
        };
    }

    try {
        const takeSnapshot = () =>
            JSON.stringify({
                modal: store.get().modal,
                settings: store.get().settings,
                progression: getProgression(),
                aiProfile: loadAdaptiveAiProfile(),
                localStorage: Array.from(memLocalStorage.entries()).sort(([a], [b]) => a.localeCompare(b)),
            });

        const beforeSnapshot = takeSnapshot();

        const stage = new Container();
        const layer = new Container();
        stage.addChild(layer);
        const mockApp: any = {
            canvas: {
                addEventListener: () => {},
                removeEventListener: () => {},
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
            },
            screen: { width: 1280, height: 720 },
            renderer: {},
            stage,
            render: () => {},
        };

        const tour = createPixiSettingsTourPopup(mockApp, layer);
        let closeCount = 0;

        const assertCleanClosed = (label: string) => {
            assert(!tour.isVisible(), `${label}: tour.isVisible() must be false`);
            assert(!tour.container.visible, `${label}: tour.container.visible must be false`);
            const cardC = findPixiControlById(tour.container, 'coach.card');
            const ptrC = findPixiControlById(tour.container, 'coach.pointer');
            assert(!cardC || cardC.children.length === 0, `${label}: coach.card must have 0 leftover children`);
            assert(!ptrC || !ptrC.visible, `${label}: coach.pointer must be hidden`);
            assert(
                tour.container.children.every((subLayer) => subLayer.children.every((ch) => !ch.visible)),
                `${label}: all tour popup/coach containers inside sublayers must be hidden`,
            );
            assert(storageWrites.length === 0, `${label}: storage must have 0 writes (saw ${storageWrites.join(', ')})`);
            assert(takeSnapshot() === beforeSnapshot, `${label}: settings/gems/AI/storage snapshot drifted after Settings Tour`);
        };

        // 6a. Complete full 108-step tour via Finish button (including conditional steps & live RTL switch)
        closeCount = 0;
        tour.show({
            lang: 'en',
            startStep: 0,
            autoPlay: true,
            onClose: () => {
                closeCount += 1;
            },
        });
        advanceRafFrames(4, 120);
        tour.goToStep(SETTINGS_REGISTRY.findIndex((e) => e.id === 'setting.micNewTab'), { manual: false });
        advanceRafFrames(4, 120);
        tour.goToStep(SETTINGS_REGISTRY.findIndex((e) => e.id === 'setting.music.removeFile'), { manual: false });
        advanceRafFrames(4, 120);
        tour.goToStep(SETTINGS_REGISTRY.findIndex((e) => e.id === 'setting.clearKeepAi'), { manual: false });
        advanceRafFrames(4, 120);
        tour.setLang('ar');
        advanceRafFrames(4, 120);
        tour.setLang('en');
        advanceRafFrames(4, 120);
        tour.goToStep(SETTINGS_REGISTRY.length - 1, { manual: false });
        advanceRafFrames(5, 120);
        const finishBtn = findPixiControlById(tour.container, 'coach.next');
        assert(finishBtn, '6a: expected coach.next (Finish) button on final step');
        finishBtn!.emit('pointertap', { stopPropagation() {} } as any);
        assert(closeCount === 1, `6a: Finish must trigger onClose exactly once (got ${closeCount})`);
        assertCleanClosed('6a-Finish');

        // 6b. Exit mid-tour
        closeCount = 0;
        tour.show({
            lang: 'en',
            startStep: 0,
            autoPlay: true,
            onClose: () => {
                closeCount += 1;
            },
        });
        advanceRafFrames(4, 120);
        const exitBtn = findPixiControlById(tour.container, 'coach.exit');
        assert(exitBtn, '6b: expected coach.exit button');
        exitBtn!.emit('pointertap', { stopPropagation() {} } as any);
        assert(closeCount === 1, `6b: Exit must trigger onClose exactly once (got ${closeCount})`);
        assertCleanClosed('6b-Exit');

        // 6c. Skip mid-tour
        closeCount = 0;
        tour.show({
            lang: 'en',
            startStep: 0,
            autoPlay: true,
            onClose: () => {
                closeCount += 1;
            },
        });
        advanceRafFrames(4, 120);
        const skipBtn = findPixiControlById(tour.container, 'coach.skip');
        assert(skipBtn, '6c: expected coach.skip button');
        skipBtn!.emit('pointertap', { stopPropagation() {} } as any);
        assert(closeCount === 1, `6c: Skip must trigger onClose exactly once (got ${closeCount})`);
        assertCleanClosed('6c-Skip');

        // 6d. Chunked tour (part 1: steps 1..27) completes cleanly at endStep
        closeCount = 0;
        tour.show({
            lang: 'en',
            startStep: 0,
            endStep: 26,
            autoPlay: true,
            onClose: () => {
                closeCount += 1;
            },
        });
        advanceRafFrames(4, 120);
        tour.goToStep(26, { manual: false });
        advanceRafFrames(5, 120);
        assert(tour.getAutoPlayMode() === 'playing', '6d: programmatic goToStep keeps auto-play playing');
        const chunkFinishBtn = findPixiControlById(tour.container, 'coach.next');
        assert(chunkFinishBtn, '6d: expected Finish button on chunk endStep');
        chunkFinishBtn!.emit('pointertap', { stopPropagation() {} } as any);
        assert(closeCount === 1, `6d: Chunk Finish must trigger onClose once (got ${closeCount})`);
        assertCleanClosed('6d-ChunkFinish');

        // 6e. Caption card fit check across all 20 languages (longest title & longest text)
        // in both landscape and portrait at 960x540 and 640x360 with UI scale 'auto'.
        const fitViewports = [
            { label: '960x540-landscape', w: 960, h: 540 },
            { label: '540x960-portrait', w: 540, h: 960 },
            { label: '640x360-landscape', w: 640, h: 360 },
            { label: '360x640-portrait', w: 360, h: 640 },
        ];
        setDevRecordingMode(true, 1.0);
        setDevUiScaleSetting('auto');
        try {
            for (const vp of fitViewports) {
                mockApp.screen.width = vp.w;
                mockApp.screen.height = vp.h;
                mockApp.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: vp.w, height: vp.h });
                if ((globalThis as any).window) {
                    (globalThis as any).window.innerWidth = vp.w;
                    (globalThis as any).window.innerHeight = vp.h;
                }
                for (const lang of POPULATED_TOUR_LANGS) {
                    const stats = tourMaxStats[lang];
                    const longestTitleIdx = SETTINGS_REGISTRY.findIndex((e) => e.id === stats.titleId);
                    const longestTextIdx = SETTINGS_REGISTRY.findIndex((e) => e.id === stats.longestId);
                    const stepIndices = Array.from(new Set([longestTitleIdx, longestTextIdx])).filter((n) => n >= 0);

                    tour.show({
                        lang,
                        startStep: stepIndices[0] ?? 0,
                        autoPlay: false,
                    });
                    advanceRafFrames(4, 120);

                    for (const stepIdx of stepIndices) {
                        if (tour.getCurrentStepIndex() !== stepIdx) {
                            tour.goToStep(stepIdx, { manual: true });
                            advanceRafFrames(4, 120);
                        }
                        const cardC = findPixiControlById(tour.container, 'coach.card');
                        assert(cardC && cardC.hitArea, `${vp.label}/${lang}/step${stepIdx}: expected visible coach.card`);
                        const ha: any = cardC!.hitArea;
                        const cx = cardC!.position.x;
                        const cy = cardC!.position.y;
                        const cw = ha.width;
                        const ch = ha.height;
                        assert(
                            cx >= 0 && cy >= 0 && cx + cw <= vp.w && cy + ch <= vp.h,
                            `${vp.label}/${lang}/step${stepIdx}: caption card out of canvas bounds (${cx},${cy},${cw}x${ch} vs ${vp.w}x${vp.h})`,
                        );
                        assert(
                            cw <= vp.w * 0.92 + 2 && ch <= vp.h * 0.92 + 2,
                            `${vp.label}/${lang}/step${stepIdx}: caption card exceeds 92% budget (${cw}x${ch} vs ${vp.w}x${vp.h})`,
                        );
                        // Verify internal hierarchy fits inside card (cardBg, stepBadge, titleTxt, bodyTxt, row1, row2)
                        const children = cardC!.children as any[];
                        assert(children.length >= 6, `${vp.label}/${lang}: expected 6 children inside coach.card`);
                        const bodyTxt = children[3];
                        const row1 = children[4];
                        const row2 = children[5];
                        assert(
                            bodyTxt.position.y + bodyTxt.height <= row1.position.y + 1,
                            `${vp.label}/${lang}/step${stepIdx}: body text overlaps button row 1`,
                        );
                        const backBtn = findPixiControlById(cardC!, 'coach.back');
                        const nextBtn = findPixiControlById(cardC!, 'coach.next');
                        assert(backBtn && nextBtn, `${vp.label}/${lang}: missing back/next buttons`);
                        const btnH = (backBtn!.hitArea as any).height;
                        assert(
                            row1.position.y + btnH <= row2.position.y + 1,
                            `${vp.label}/${lang}/step${stepIdx}: row1 overlaps row2`,
                        );
                        assert(
                            row2.position.y + btnH <= ch + 1,
                            `${vp.label}/${lang}/step${stepIdx}: row2 overflows caption card bottom (${row2.position.y + btnH} > ${ch})`,
                        );
                        if (lang === 'ur' || lang === 'ar' || lang === 'fa') {
                            assert(
                                nextBtn!.position.x < backBtn!.position.x,
                                `${vp.label}/${lang}: RTL caption buttons must be mirrored (Next left of Back)`,
                            );
                        }
                        const targetRect = tour.getHighlightedTargetRect();
                        if (targetRect) {
                            const ox = Math.max(0, Math.min(cx + cw, targetRect.x + targetRect.width) - Math.max(cx, targetRect.x));
                            const oy = Math.max(0, Math.min(cy + ch, targetRect.y + targetRect.height) - Math.max(cy, targetRect.y));
                            assert(
                                ox * oy === 0,
                                `${vp.label}/${lang}/step${stepIdx}: caption card overlaps spotlighted target (${ox}x${oy})`,
                            );
                        }
                    }
                    tour.hide();
                }
            }
        } finally {
            setDevRecordingMode(false, null);
            setDevUiScaleSetting('auto');
            mockApp.screen.width = 1280;
            mockApp.screen.height = 720;
            mockApp.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1280, height: 720 });
            if ((globalThis as any).window) {
                (globalThis as any).window.innerWidth = 1280;
                (globalThis as any).window.innerHeight = 720;
            }
        }

        tour.destroy();
        stage.destroy({ children: true });
    } finally {
        if (!prevWin) {
            if (hadWin) (globalThis as any).window = prevWin;
            else delete (globalThis as any).window;
        }
        if (!prevDoc) {
            if (hadDoc) (globalThis as any).document = prevDoc;
            else delete (globalThis as any).document;
        }
        if (!prevCtx2d) {
            if (hadCtx2d) (globalThis as any).CanvasRenderingContext2D = prevCtx2d;
            else delete (globalThis as any).CanvasRenderingContext2D;
        }
        if (!prevHtmlCanvas) {
            if (hadHtmlCanvas) (globalThis as any).HTMLCanvasElement = prevHtmlCanvas;
            else delete (globalThis as any).HTMLCanvasElement;
        }
    }
}

// 7. Font fallback & glyph coverage check for ta, te, bn, ja, ko, fa when system fonts exist
const fontReport: string[] = [];
const fontPaths = {
    arabic: '/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf',
    latin: '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf',
    bengali: '/usr/share/fonts/truetype/noto/NotoSansBengali-Regular.ttf',
    tamil: '/usr/share/fonts/truetype/noto/NotoSansTamil-Regular.ttf',
    telugu: '/usr/share/fonts/truetype/noto/NotoSansTelugu-Regular.ttf',
    unifontJp: '/usr/share/fonts/opentype/unifont/unifont_jp.otf',
};
if (Object.values(fontPaths).every((p) => fs.existsSync(p))) {
    const readSfntCmap = (filePath: string): Set<number> => {
        const buf = fs.readFileSync(filePath);
        const numTables = buf.readUInt16BE(4);
        let cmapOffset = 0;
        for (let i = 0; i < numTables; i++) {
            const off = 12 + i * 16;
            if (buf.toString('ascii', off, off + 4) === 'cmap') {
                cmapOffset = buf.readUInt32BE(off + 8);
                break;
            }
        }
        const cps = new Set<number>();
        const numSub = buf.readUInt16BE(cmapOffset + 2);
        for (let i = 0; i < numSub; i++) {
            const subOff = cmapOffset + 4 + i * 8;
            const plat = buf.readUInt16BE(subOff);
            const enc = buf.readUInt16BE(subOff + 2);
            const off = cmapOffset + buf.readUInt32BE(subOff + 4);
            const fmt = buf.readUInt16BE(off);
            if ((plat === 3 && (enc === 1 || enc === 10)) || plat === 0) {
                if (fmt === 4) {
                    const segCount = buf.readUInt16BE(off + 6) >> 1;
                    const endOff = off + 14;
                    const startOff = endOff + 2 * segCount + 2;
                    const deltaOff = startOff + 2 * segCount;
                    const rangeOff = deltaOff + 2 * segCount;
                    for (let s = 0; s < segCount; s++) {
                        const end = buf.readUInt16BE(endOff + s * 2);
                        const start = buf.readUInt16BE(startOff + s * 2);
                        const delta = buf.readInt16BE(deltaOff + s * 2);
                        const r = buf.readUInt16BE(rangeOff + s * 2);
                        if (start === 0xffff) continue;
                        for (let c = start; c <= end; c++) {
                            let gid = 0;
                            if (r === 0) gid = (c + delta) & 0xffff;
                            else {
                                const idxOff = rangeOff + s * 2 + r + 2 * (c - start);
                                gid = idxOff + 2 <= buf.length ? buf.readUInt16BE(idxOff) : 0;
                                if (gid !== 0) gid = (gid + delta) & 0xffff;
                            }
                            if (gid !== 0) cps.add(c);
                        }
                    }
                } else if (fmt === 12) {
                    const nGroups = buf.readUInt32BE(off + 12);
                    for (let g = 0; g < nGroups; g++) {
                        const gOff = off + 16 + g * 12;
                        const start = buf.readUInt32BE(gOff);
                        const end = buf.readUInt32BE(gOff + 4);
                        for (let c = start; c <= end; c++) cps.add(c);
                    }
                }
            }
        }
        return cps;
    };
    const sets = {
        arabic: readSfntCmap(fontPaths.arabic),
        latin: readSfntCmap(fontPaths.latin),
        bengali: readSfntCmap(fontPaths.bengali),
        tamil: readSfntCmap(fontPaths.tamil),
        telugu: readSfntCmap(fontPaths.telugu),
        unifontJp: readSfntCmap(fontPaths.unifontJp),
    };
    const union = new Set<number>([
        ...sets.arabic,
        ...sets.latin,
        ...sets.bengali,
        ...sets.tamil,
        ...sets.telugu,
        ...sets.unifontJp,
    ]);
    const coachKeys = [
        'coachStepOf',
        'coachBack',
        'coachNext',
        'coachFinish',
        'coachReplay',
        'coachResume',
        'coachAutoOn',
        'coachAutoOff',
        'coachSkip',
        'coachExit',
    ];
    for (const lang of ['ta', 'te', 'bn', 'ja', 'ko', 'fa'] as const) {
        const dict = SETTINGS_TOUR_TRANSLATIONS[lang];
        const chars = new Set<number>();
        for (const e of SETTINGS_REGISTRY) {
            for (const ch of dict[e.id].title + dict[e.id].text) {
                const cp = ch.codePointAt(0)!;
                if (cp > 0x20 && cp !== 0x200c && cp !== 0x200d) chars.add(cp);
            }
        }
        for (const k of coachKeys) {
            for (const ch of tr(lang, k, { n: '1', total: '108' })) {
                const cp = ch.codePointAt(0)!;
                if (cp > 0x20 && cp !== 0x200c && cp !== 0x200d) chars.add(cp);
            }
        }
        const missing = Array.from(chars).filter((cp) => !union.has(cp));
        assert(
            missing.length === 0,
            `Font stack POPUP_FONT_FAMILY missing glyphs for '${lang}': ${missing.map((c) => `U+${c.toString(16)}`).join(', ')}`,
        );
        fontReport.push(`${lang}:${chars.size}/${chars.size}(missing=0)`);
    }
}

console.log(
    `✅ Settings Registry & Tour Texts verified (${SETTINGS_REGISTRY.length} entries; all ${POPULATED_TOUR_LANGS.length} languages 108/108; caption-card fit verified at 960x540 & 640x360 landscape/portrait).`,
);
console.log(
    '   Missing-text report per language:',
    counts.map((c) => `${c.code}:${c.count}/${c.total}(missing=${c.total - c.count})`).join(', '),
);
console.log(
    '   Max lengths (all 20):',
    POPULATED_TOUR_LANGS.map(
        (l) => `${l}(title=${tourMaxStats[l].title}, text=${tourMaxStats[l].text}${l === 'zh' || l === 'ja' || l === 'ko' ? `, vw=${tourMaxStats[l].vw}` : ''}@${tourMaxStats[l].longestId})`,
    ).join(', '),
);
if (fontReport.length) {
    console.log('   Font glyph coverage (Noto Sans + Unifont-JP fallback):', fontReport.join(', '));
}
process.exit(0);
