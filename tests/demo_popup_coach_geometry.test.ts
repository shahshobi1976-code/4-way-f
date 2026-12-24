import * as fs from 'node:fs';
import * as path from 'node:path';
import { Container, Graphics, type Application } from 'pixi.js';
import { ACTIVE_DEMO_LESSONS, type DemoStepEffect } from '../src/game/demoLessonData';
import { getDemoLessonStepText } from '../src/game/demoLessonText';
import { DEMO_LESSON_SLOTS } from '../src/game/demoLessons';
import {
    DEMO_PLAYLIST_ITEMS,
    DEMO_PLAYLIST_TOTAL_STEPS,
    FULL_PLAYLIST_RANGE,
    PLAY_ALL_CHUNKS,
    countStepsInPlaylistRange,
    formatPlaylistTitleCard,
} from '../src/game/demoPlaylist';
import { setDevRecordingMode, setDevUiScaleSetting, type DevUiScaleSetting } from '../src/game/bus';
import { computeReadableMinimums } from '../src/game/devUiScale';
import {
    createPixiCoach,
    doesSpotlightMatchTarget,
    type PixiCoachController,
    type PixiCoachLesson,
    type PixiCoachRect,
} from '../src/game/pixiCoach';
import { createPixiPopup, type PixiPopupConfig } from '../src/game/pixiPopup';
import { PIXI_SCRIPT_POPUP_OPTIONS, PRESET_RECORDING_SCRIPTS, isAutoPlayablePixiPopup } from '../src/dev/DevRecordingScripts';
import { isRtlLang, tr } from '../src/i18n';

function assert(cond: unknown, msg: string) {
    if (!cond) {
        console.error('❌ ASSERTION FAILED:', msg);
        process.exit(1);
    }
}

// Headless DOM/Canvas shim matching tests/pixi_render_guard.test.ts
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

function rectOverlapArea(a: PixiCoachRect, b: PixiCoachRect): number {
    const ox = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
    const oy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
    return ox * oy;
}

/**
 * Walks the real Pixi scene graph inside a popup container and reads the target
 * Graphics node's live global bounds via Pixi's getBounds().
 */
function findLabeledGraphics(root: Container, label: string): Graphics | null {
    if (root.label === label && root instanceof Graphics) {
        return root;
    }
    for (const child of root.children) {
        if (child.label === label && child instanceof Graphics) {
            return child;
        }
        if (child instanceof Container) {
            const found = findLabeledGraphics(child, label);
            if (found) return found;
        }
    }
    return null;
}

function readActualPixiNodeBounds(node: Graphics): PixiCoachRect {
    const b = node.getBounds();
    return {
        x: Math.round(b.minX),
        y: Math.round(b.minY),
        width: Math.round(b.maxX - b.minX),
        height: Math.round(b.maxY - b.minY),
    };
}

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

function buildPopupConfigForEffect(
    effect: DemoStepEffect,
    getReserve: () => number,
    onLayoutChange?: () => void,
    activeLang = 'en',
): PixiPopupConfig {
    const rtl = isRtlLang(activeLang);
    const noop = () => {};
    const common = {
        rtl,
        getBottomReservePx: getReserve,
        onLayoutChange,
    };
    switch (effect) {
        case 'abandoned_pair_forfeit':
            return {
                ...common,
                icon: '⚠️',
                title: tr(activeLang, 'abandonedT'),
                body: tr(activeLang, 'abandonedS', { n: 'Red' }),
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
                body: `${tr(activeLang, 'penS', { n: 'Red' })} (2 token(s))`,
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
                body: tr(activeLang, 'saveTokenBodyFree', { attacker: 'Green', victim: 'Red' }),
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
                title: 'TOKEN SAVED!',
                badgeText: tr(activeLang, 'saveTokenUsesLeft', { n: '1' }),
                body: 'Red stayed protected with a Free Save shield. Green gets no bonus turn!',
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
                title: 'PASSED',
                body: 'Red passed the turn and stayed at square 52. Timer expiry also auto-PASSes!',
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
                title: 'COLOURED PATH WIN!',
                subtitle: 'Red • All 4 tokens on 51–56',
                body: 'Demo preview celebration only — no real victory screen, ranking update, or saved stats.',
                borderColor: 0x22c55e,
                maxWidth: 450,
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: noop }],
            };
        case 'show_demo_win_banner':
            return {
                ...common,
                icon: '🏆',
                title: '4TH TOKEN FINISHED!',
                subtitle: 'Gul or Pass prompt skipped',
                body: 'The final winning token finishes directly (demo preview only — no persistence or victory screen).',
                borderColor: 0x22c55e,
                maxWidth: 450,
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'primary', onClick: noop }],
            };
        case 'show_gul_autopass_popup':
            return {
                ...common,
                icon: '⏳',
                title: 'GUL TIMEOUT: AUTO-PASS',
                subtitle: 'Timer reached 0s',
                body: 'The turn timer expired while Gul or Pass was open, so Red auto-PASSed and kept the token safe.',
                borderColor: 0xff1e42,
                maxWidth: 450,
                buttons: [{ id: 'ok', label: tr(activeLang, 'ok'), variant: 'secondary', onClick: noop }],
            };
        case 'accept_skip_warn_move':
            return {
                ...common,
                title: 'Skip Warning Accepted',
                body: 'Moving without capturing.',
                buttons: [{ id: 'ok', label: 'OK', variant: 'primary', onClick: noop }],
            };
    }
}

// ---------------------------------------------------------------------------
// A: Live Pixi getBounds() vs Coach drawn spotlight rect across ALL Demo popup
//    steps, viewports (1280x720, 960x540, 640x360, 360x640), and UI scales
//    (Auto, 1.5x, 2x) with strict 2 px tolerance.
// ---------------------------------------------------------------------------
const VIEWPORTS: ReadonlyArray<{ w: number; h: number; label: string }> = [
    { w: 1280, h: 720, label: '1280x720' },
    { w: 960, h: 540, label: '960x540' },
    { w: 640, h: 360, label: '640x360' },
    { w: 360, h: 640, label: '360x640-portrait' },
];
const UI_SCALES: ReadonlyArray<{ setting: DevUiScaleSetting; label: string }> = [
    { setting: 'auto', label: 'Auto' },
    { setting: 1.5, label: '1.5x' },
    { setting: 2, label: '2x' },
];
const TOLERANCE_PX = 2;

const popupSteps = Object.values(ACTIVE_DEMO_LESSONS).flatMap((lesson) =>
    lesson.steps
        .filter((st) => Boolean(st.demoEffect && st.demoEffect !== 'accept_skip_warn_move'))
        .map((st) => ({ lessonId: lesson.id, step: st })),
);

assert(popupSteps.length === 17, `Expected 17 Demo popup steps, got ${popupSteps.length}`);

let checkedPopupCards = 0;
let checkedPopupButtons = 0;

for (const uiScale of UI_SCALES) {
    setDevUiScaleSetting(uiScale.setting);

    for (const vp of VIEWPORTS) {
        setDevRecordingMode({ active: true, width: vp.w, height: vp.h, resolution: 1, landscape: vp.w >= vp.h });
        const mins = computeReadableMinimums(vp.w, vp.h, 1);
        const minBtnH = Math.ceil(vp.h * 0.05);

        for (const { lessonId, step } of popupSteps) {
            const tag = `[${uiScale.label} ${vp.label} ${lessonId}/${step.id}]`;
            const app = makeMockApp(vp.w, vp.h);
            const popupLayer = new Container();
            const coachLayer = new Container();
            app.stage.addChild(popupLayer, coachLayer);

            let coachRef: PixiCoachController | null = null;
            const popup = createPixiPopup(app, popupLayer);
            const coach = createPixiCoach(app, coachLayer);
            coachRef = coach;

            const popCfg = buildPopupConfigForEffect(
                step.demoEffect!,
                () => computeDemoReserve(app.screen.width, app.screen.height),
                () => coachRef?.refreshOverlay(),
                'en',
            );
            popup.show(popCfg);

            // Real rendered card body Graphics node -> direct getBounds()
            const cardBgNode = findLabeledGraphics(popup.container, 'popup_card_bg');
            assert(cardBgNode !== null, `${tag}: popup_card_bg Graphics node must exist in scene graph`);
            const actualCardBounds = readActualPixiNodeBounds(cardBgNode!);
            const apiCardBounds = popup.getCardBounds();
            assert(apiCardBounds !== null, `${tag}: popup.getCardBounds() must return rect`);
            assert(
                Math.abs(apiCardBounds!.x - actualCardBounds.x) <= 1 &&
                    Math.abs(apiCardBounds!.y - actualCardBounds.y) <= 1 &&
                    Math.abs(apiCardBounds!.width - actualCardBounds.width) <= 1 &&
                    Math.abs(apiCardBounds!.height - actualCardBounds.height) <= 1,
                `${tag}: getCardBounds ${JSON.stringify(apiCardBounds)} drifted from live getBounds ${JSON.stringify(actualCardBounds)}`,
            );

            // Verify card stays inside viewport
            assert(
                actualCardBounds.x >= -1 &&
                    actualCardBounds.y >= -1 &&
                    actualCardBounds.x + actualCardBounds.width <= vp.w + 1 &&
                    actualCardBounds.y + actualCardBounds.height <= vp.h + 1,
                `${tag}: popup card out of bounds ${JSON.stringify(actualCardBounds)}`,
            );

            const copy = getDemoLessonStepText(lessonId, step.id, 'en');
            const cardTargetLesson: PixiCoachLesson = {
                id: lessonId,
                totalSteps: 1,
                getStep: () => ({
                    id: step.id,
                    targetId: 'popup_card',
                    title: copy.title,
                    text: copy.text,
                }),
                resolveTargetRect: () => popup.getCardBounds(),
                resolveAvoidRects: () => [],
                resolveHardAvoidRects: () => [],
            };

            coach.show({ lesson: cardTargetLesson, lang: 'en', autoPlay: false });
            const cardMetrics = coach.getCaptionCardMetrics();
            assert(cardMetrics !== null, `${tag}: coach metrics must exist`);
            assert(
                cardMetrics!.buttonHeightPx >= minBtnH,
                `${tag}: coach btn height ${cardMetrics!.buttonHeightPx}px < 5% (${minBtnH}px)`,
            );
            assert(
                cardMetrics!.bodyFontPx >= mins.minBodyPx,
                `${tag}: coach body font ${cardMetrics!.bodyFontPx}px < ${mins.minBodyPx}px`,
            );
            assert(
                cardMetrics!.titleFontPx >= mins.minTitlePx,
                `${tag}: coach title font ${cardMetrics!.titleFontPx}px < ${mins.minTitlePx}px`,
            );
            assert(
                rectOverlapArea(cardMetrics!.cardRect, actualCardBounds) === 0,
                `${tag}: popup & coach card must not overlap`,
            );

            const cardSpotCheck = doesSpotlightMatchTarget(
                coach.getSpotlightRect(),
                actualCardBounds,
                vp.w,
                vp.h,
                cardMetrics!.scale,
                TOLERANCE_PX,
            );
            assert(
                cardSpotCheck.matches,
                `${tag}: card spotlight delta ${cardSpotCheck.maxDeltaPx}px > ${TOLERANCE_PX}px (spot=${JSON.stringify(coach.getSpotlightRect())} actual=${JSON.stringify(actualCardBounds)})`,
            );
            checkedPopupCards++;

            // Check EVERY button inside this popup against real Graphics.getBounds()
            for (const btn of popCfg.buttons) {
                const btnTag = `${tag}[btn=${btn.id}]`;
                const btnBgNode = findLabeledGraphics(popup.container, `popup_btn_bg_${btn.id}`);
                assert(btnBgNode !== null, `${btnTag}: popup_btn_bg_${btn.id} Graphics node missing`);
                const actualBtnBounds = readActualPixiNodeBounds(btnBgNode!);
                const apiBtnBounds = popup.getButtonBounds(btn.id);
                assert(apiBtnBounds !== null, `${btnTag}: getButtonBounds returned null`);
                assert(
                    Math.abs(apiBtnBounds!.x - actualBtnBounds.x) <= 1 &&
                        Math.abs(apiBtnBounds!.y - actualBtnBounds.y) <= 1 &&
                        Math.abs(apiBtnBounds!.width - actualBtnBounds.width) <= 1 &&
                        Math.abs(apiBtnBounds!.height - actualBtnBounds.height) <= 1,
                    `${btnTag}: getButtonBounds ${JSON.stringify(apiBtnBounds)} drifted from live getBounds ${JSON.stringify(actualBtnBounds)}`,
                );

                const btnLesson: PixiCoachLesson = {
                    id: lessonId,
                    totalSteps: 1,
                    getStep: () => ({
                        id: `${step.id}_${btn.id}`,
                        targetId: `popup_btn_${btn.id}`,
                        title: copy.title,
                        text: copy.text,
                    }),
                    resolveTargetRect: () => popup.getButtonBounds(btn.id),
                    resolveAvoidRects: () => [],
                    resolveHardAvoidRects: () => [],
                };
                coach.show({ lesson: btnLesson, lang: 'en', autoPlay: false });
                const btnMetrics = coach.getCaptionCardMetrics();
                const drawnSpot = coach.getSpotlightRect();
                const btnSpotCheck = doesSpotlightMatchTarget(
                    drawnSpot,
                    actualBtnBounds,
                    vp.w,
                    vp.h,
                    btnMetrics!.scale,
                    TOLERANCE_PX,
                );
                assert(
                    btnSpotCheck.matches,
                    `${btnTag}: spotlight delta ${btnSpotCheck.maxDeltaPx}px > ${TOLERANCE_PX}px (spot=${JSON.stringify(drawnSpot)} actual=${JSON.stringify(actualBtnBounds)})`,
                );

                // Negative regression guard: a small board square (like the old center_home bug)
                // left of & below the OK button MUST fail doesSpotlightMatchTarget!
                if (step.demoEffect === 'show_demo_win_banner' && btn.id === 'ok') {
                    const fakeCenterHomeRect: PixiCoachRect = {
                        x: Math.max(0, actualBtnBounds.x - Math.round(vp.w * 0.14)),
                        y: Math.min(vp.h - 40, actualBtnBounds.y + actualBtnBounds.height + 24),
                        width: 44,
                        height: 44,
                    };
                    const bugCheck = doesSpotlightMatchTarget(
                        drawnSpot,
                        fakeCenterHomeRect,
                        vp.w,
                        vp.h,
                        btnMetrics!.scale,
                        TOLERANCE_PX,
                    );
                    assert(
                        !bugCheck.matches,
                        `${btnTag}: negative guard failed — wrong board square should not match OK button spotlight`,
                    );
                }

                checkedPopupButtons++;
            }

            coach.destroy();
            popup.destroy();
        }
    }
}

// ---------------------------------------------------------------------------
// A.3: Verify live recompute on resize & language change (en -> fa RTL) on
//      the "4th Token Finished!" popup targeting the OK button.
// ---------------------------------------------------------------------------
{
    setDevUiScaleSetting('auto');
    setDevRecordingMode({ active: true, width: 1280, height: 720, resolution: 1, landscape: true });
    const app = makeMockApp(1280, 720);
    const popupLayer = new Container();
    const coachLayer = new Container();
    app.stage.addChild(popupLayer, coachLayer);

    let coachRef: PixiCoachController | null = null;
    const popup = createPixiPopup(app, popupLayer);
    const coach = createPixiCoach(app, coachLayer);
    coachRef = coach;

    const getReserve = () => computeDemoReserve(app.screen.width, app.screen.height);
    const onPopupLayout = () => coachRef?.refreshOverlay();

    popup.show(buildPopupConfigForEffect('show_demo_win_banner', getReserve, onPopupLayout, 'en'));
    const winLesson: PixiCoachLesson = {
        id: 'rule_gul_or_pass',
        totalSteps: 1,
        getStep: () => {
            const c = getDemoLessonStepText('rule_gul_or_pass', 'gul_final_no_prompt_win', 'en');
            return { id: 'gul_final_no_prompt_win', targetId: 'popup_btn_ok', title: c.title, text: c.text };
        },
        resolveTargetRect: () => popup.getButtonBounds('ok'),
        resolveAvoidRects: () => [],
        resolveHardAvoidRects: () => [],
    };
    coach.show({ lesson: winLesson, lang: 'en', autoPlay: false });

    const spotBeforeResize = coach.getSpotlightRect()!;
    const okNodeBefore = findLabeledGraphics(popup.container, 'popup_btn_bg_ok')!;
    const okBefore = readActualPixiNodeBounds(okNodeBefore);

    // Resize 1280x720 -> 640x360 -> 360x640
    for (const nextVp of [
        { w: 640, h: 360, label: '640x360' },
        { w: 360, h: 640, label: '360x640' },
    ]) {
        (app.screen as any).width = nextVp.w;
        (app.screen as any).height = nextVp.h;
        setDevRecordingMode({ active: true, width: nextVp.w, height: nextVp.h, resolution: 1, landscape: nextVp.w >= nextVp.h });
        popup.resize();
        coach.resize();
        const okNodeNow = findLabeledGraphics(popup.container, 'popup_btn_bg_ok')!;
        const okNow = readActualPixiNodeBounds(okNodeNow);
        const m = coach.getCaptionCardMetrics()!;
        const chk = doesSpotlightMatchTarget(coach.getSpotlightRect(), okNow, nextVp.w, nextVp.h, m.scale, TOLERANCE_PX);
        assert(chk.matches, `Resize -> ${nextVp.label}: spotlight delta ${chk.maxDeltaPx}px > ${TOLERANCE_PX}px`);
    }

    // Confirm a stale pre-resize spotlight rect does NOT match the resized button
    const staleCheck = doesSpotlightMatchTarget(
        spotBeforeResize,
        readActualPixiNodeBounds(findLabeledGraphics(popup.container, 'popup_btn_bg_ok')!),
        360,
        640,
        coach.getCaptionCardMetrics()!.scale,
        TOLERANCE_PX,
    );
    assert(!staleCheck.matches, 'Stale pre-shrink 1280x720 spotlight must NOT match resized 360x640 button');
    assert(okBefore.y !== readActualPixiNodeBounds(findLabeledGraphics(popup.container, 'popup_btn_bg_ok')!).y, 'OK button must move on resize');

    // Language switch to Persian (RTL)
    popup.show(buildPopupConfigForEffect('show_demo_win_banner', getReserve, onPopupLayout, 'fa'));
    coach.setLang('fa');
    const okNodeFa = findLabeledGraphics(popup.container, 'popup_btn_bg_ok')!;
    const okFa = readActualPixiNodeBounds(okNodeFa);
    const faChk = doesSpotlightMatchTarget(
        coach.getSpotlightRect(),
        okFa,
        360,
        640,
        coach.getCaptionCardMetrics()!.scale,
        TOLERANCE_PX,
    );
    assert(faChk.matches, `Language switch -> fa (RTL): spotlight delta ${faChk.maxDeltaPx}px > ${TOLERANCE_PX}px`);

    coach.destroy();
    popup.destroy();
}

// Reset dev overrides
setDevUiScaleSetting('auto');
setDevRecordingMode({ active: false });

// Verify ludoScene.ts routes Gul-or-Pass popup steps to real popup button/card live bounds
const ludoSceneSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/ludoScene.ts'), 'utf8');
assert(
    ludoSceneSrc.includes("activeDemoEffect === 'show_demo_win_banner' && targetId === 'center_home'"),
    'ludoScene must resolve show_demo_win_banner step to live OK button bounds',
);
assert(
    ludoSceneSrc.includes("activeDemoEffect === 'show_gul_pass_result' && targetId === 'token_0_0'"),
    'ludoScene must resolve show_gul_pass_result step to live popup card bounds',
);
assert(
    ludoSceneSrc.includes('getBottomReservePx: computeDemoPopupReservePx'),
    'ludoScene must pass dynamic getBottomReservePx to Demo popups',
);
assert(
    ludoSceneSrc.includes('openDemoPopupForEffect(activeDemoEffect, lang)'),
    'ludoScene setDemoLang must rebuild active Demo popup in the new language',
);

console.log(
    `✅ A passed: ${checkedPopupCards} popup cards & ${checkedPopupButtons} popup buttons matched live Pixi getBounds() within ${TOLERANCE_PX}px across 4 viewports x 3 UI scales (Auto, 1.5x, 2x) + resize + fa RTL switch`,
);

// ---------------------------------------------------------------------------
// B: Play All playlist, chunk coverage, recording presets, Strategy enabled
// ---------------------------------------------------------------------------
assert(DEMO_PLAYLIST_ITEMS.length === 24, `Playlist must have 24 items (got ${DEMO_PLAYLIST_ITEMS.length})`);
assert(DEMO_PLAYLIST_ITEMS[0].lessonId === 'howto_basics', 'Playlist starts with howto_basics');
assert(DEMO_PLAYLIST_ITEMS[23].lessonId === 'settings_tour', 'Playlist ends with settings_tour');
assert(DEMO_PLAYLIST_ITEMS[23].totalSteps === 108, 'Settings Tour segment has 108 steps');
assert(DEMO_PLAYLIST_TOTAL_STEPS === 207, `Playlist total steps expected 207 (got ${DEMO_PLAYLIST_TOTAL_STEPS})`);
assert(countStepsInPlaylistRange(FULL_PLAYLIST_RANGE) === DEMO_PLAYLIST_TOTAL_STEPS, 'FULL_PLAYLIST_RANGE covers all 207 steps');

assert(PLAY_ALL_CHUNKS.length === 4, 'PLAY_ALL_CHUNKS must produce 4 parts');
const chunkSum = PLAY_ALL_CHUNKS.reduce((s, c) => s + c.stepCount, 0);
assert(chunkSum === DEMO_PLAYLIST_TOTAL_STEPS, `Chunk step sum ${chunkSum} !== ${DEMO_PLAYLIST_TOTAL_STEPS}`);
for (let i = 0; i < PLAY_ALL_CHUNKS.length; i++) {
    const c = PLAY_ALL_CHUNKS[i];
    assert(c.stepCount >= 48 && c.stepCount <= 55, `Chunk ${c.id} should be balanced (~51-52 steps), got ${c.stepCount}`);
    const preset = PRESET_RECORDING_SCRIPTS.find((p) => p.id === c.id);
    assert(Boolean(preset && preset.slug.includes('playlist')), `Preset '${c.id}' must exist with slug containing 'playlist'`);
    assert(preset!.steps[0].popup === 'demo_play_all', `Preset '${c.id}' must run demo_play_all`);
}
const fullPreset = PRESET_RECORDING_SCRIPTS.find((p) => p.id === 'play_all');
assert(Boolean(fullPreset && fullPreset.slug.includes('playlist')), 'Full play_all preset must exist with slug containing playlist');
assert(PIXI_SCRIPT_POPUP_OPTIONS.some((o) => o.kind === 'demo_play_all'), 'demo_play_all registered in script options');
assert(isAutoPlayablePixiPopup('demo_play_all'), 'demo_play_all is auto-playable');
assert(
    formatPlaylistTitleCard(0, 24, 'How to Play') === 'Lesson 1 of 24: How to Play',
    'formatPlaylistTitleCard formats title card accurately',
);

const slotMap = new Map(DEMO_LESSON_SLOTS.map((s) => [s.id, s]));
assert(slotMap.get('play_all')?.available === true && slotMap.get('play_all')?.comingSoon === false, 'Play All slot is enabled');
assert(slotMap.get('strategy')?.available === true && slotMap.get('strategy')?.comingSoon === false, 'Strategy slot is enabled');
console.log(
    `✅ B passed: Play All playlist (24 lessons, ${DEMO_PLAYLIST_TOTAL_STEPS} steps) chunks = [${PLAY_ALL_CHUNKS.map((c) => c.stepCount).join(', ')}]`,
);

// ---------------------------------------------------------------------------
// C: Dev-only Lesson QA screen guard + spotlight matches target column
// ---------------------------------------------------------------------------
const mainMenuSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/MainMenu.tsx'), 'utf8');
const demoMenuSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/DemoMenuModal.tsx'), 'utf8');
const devMenuSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/dev/DevPopupTestMenu.tsx'), 'utf8');
const qaPanelSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/dev/DevLessonQaPanel.tsx'), 'utf8');
assert(!mainMenuSrc.includes('DevLessonQaPanel') && !mainMenuSrc.includes('Lesson QA'), 'MainMenu must NOT expose Lesson QA');
assert(!demoMenuSrc.includes('DevLessonQaPanel') && !demoMenuSrc.includes('Lesson QA'), 'DemoMenuModal must NOT expose Lesson QA');
assert(devMenuSrc.includes('DevLessonQaPanel') && devMenuSrc.includes('Lesson QA'), 'DevPopupTestMenu must host Lesson QA tab');
assert(qaPanelSrc.includes('Spotlight matches target'), 'DevLessonQaPanel must include "Spotlight matches target" column');
console.log('✅ C passed: Lesson QA screen is strictly dev-only inside DevPopupTestMenu with Spotlight matches target column');

// ---------------------------------------------------------------------------
// D: Popup close/auto-close clears spotlight & pointer (caption card fallback)
// ---------------------------------------------------------------------------
{
    const ludoSceneSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/ludoScene.ts'), 'utf8');
    const popupCardBlock = ludoSceneSrc.slice(
        ludoSceneSrc.indexOf("if (targetId === 'popup_card') {"),
        ludoSceneSrc.indexOf("if (targetId === 'notice_capture')"),
    );
    assert(
        popupCardBlock.includes('if (!pixiPopup.isVisible()) return null;') &&
            !popupCardBlock.includes('Math.round(sw * 0.24)'),
        'ludoScene resolveBoardTargetRect must return null for popup_card/popup_btn_* when popup is hidden (no fake fallback rect)',
    );
    assert(
        ludoSceneSrc.includes('onHide: handleHide'),
        'ludoScene openDemoPopupForEffect must wire onHide so coach overlay clears/re-resolves when a Demo popup closes',
    );

    const findPointerContainer = (root: Container): Container | null => {
        if ((root as unknown as { __controlId?: string }).__controlId === 'coach.pointer') return root;
        for (const ch of root.children) {
            if (ch instanceof Container) {
                const hit = findPointerContainer(ch);
                if (hit) return hit;
            }
        }
        return null;
    };

    // Exercise every lesson whose last step opens/targets a popup, starting with strat_endgame_gul in zh
    const popupLastStepCases: Array<{
        lessonId: keyof typeof ACTIVE_DEMO_LESSONS;
        lang: string;
        targetId: string;
        fallbackBoardRect?: { x: number; y: number; width: number; height: number };
    }> = [
        { lessonId: 'strat_endgame_gul', lang: 'zh', targetId: 'popup_card' },
        { lessonId: 'rule_colored_path_win', lang: 'en', targetId: 'popup_card' },
        { lessonId: 'rule_turn_timer', lang: 'en', targetId: 'popup_card' },
        { lessonId: 'strat_captures_targets', lang: 'en', targetId: 'popup_card' },
        { lessonId: 'strat_penalty_purpose', lang: 'en', targetId: 'popup_card' },
        {
            lessonId: 'rule_gul_or_pass',
            lang: 'en',
            targetId: 'center_home',
            fallbackBoardRect: { x: 260, y: 260, width: 120, height: 120 },
        },
    ];

    // Also verify popup-step coverage for Lucky 7 / Wish, Save Your Token, and Capture Warning lessons
    for (const id of [
        'strat_lucky7_wish',
        'rule_lucky7_and_wish',
        'rule_save_your_token',
        'rule_capture_quota_penalty',
    ] as const) {
        const lesson = ACTIVE_DEMO_LESSONS[id];
        assert(
            lesson.steps.some((s) => s.targetId === 'popup_card' && Boolean(s.demoEffect)),
            `Expected popup_card step with demoEffect in ${id}`,
        );
    }

    const savedRaf = (globalThis.window as { requestAnimationFrame?: unknown }).requestAnimationFrame;
    const savedCancelRaf = (globalThis.window as { cancelAnimationFrame?: unknown }).cancelAnimationFrame;
    const rafQueue: Array<(t: number) => void> = [];
    (globalThis.window as unknown as { requestAnimationFrame: (cb: (t: number) => void) => number }).requestAnimationFrame = (cb) => {
        rafQueue.push(cb);
        return rafQueue.length;
    };
    (globalThis.window as unknown as { cancelAnimationFrame: (id: number) => void }).cancelAnimationFrame = () => {};

    try {
        for (const tc of popupLastStepCases) {
            const lesson = ACTIVE_DEMO_LESSONS[tc.lessonId];
            const lastIdx = lesson.steps.length - 1;
            const lastStep = lesson.steps[lastIdx];
            const app = makeMockApp(1280, 720);
            const popupLayer = new Container();
            const coachLayer = new Container();
            app.stage.addChild(popupLayer, coachLayer);

            const popup = createPixiPopup(app, popupLayer);
            const coach = createPixiCoach(app, coachLayer);
            let popupOpen = false;
            let activeEffect: string | null = lastStep.demoEffect ?? null;

            const resolveTarget = (): { x: number; y: number; width: number; height: number } | null => {
                if (tc.targetId === 'popup_card') {
                    return popup.isVisible() ? popup.getCardBounds() : null;
                }
                if (popup.isVisible() && activeEffect === 'show_demo_win_banner' && tc.targetId === 'center_home') {
                    return popup.getButtonBounds('ok');
                }
                return tc.fallbackBoardRect ?? null;
            };

            const copy = getDemoLessonStepText(tc.lessonId, lastStep.id, tc.lang);
            coach.show({
                lesson: {
                    id: tc.lessonId,
                    totalSteps: lesson.steps.length,
                    getStep: () => ({ id: lastStep.id, targetId: tc.targetId, title: copy.title, text: copy.text }),
                    resolveTargetRect: resolveTarget,
                },
                lang: tc.lang,
                startStep: lastIdx,
                autoPlay: false,
            });

            const ptr = findPointerContainer(coach.container);
            assert(ptr !== null, `${tc.lessonId}: coach pointer container missing`);

            // 1. Before popup opens: popup_card targets show caption card only (no spotlight, no pointer)
            if (tc.targetId === 'popup_card') {
                assert(coach.getSpotlightRect() === null, `${tc.lessonId}: spotlight must be null before popup opens`);
                assert(coach.getHighlightedTargetRect() === null, `${tc.lessonId}: target must be null before popup opens`);
                assert(ptr!.visible === false, `${tc.lessonId}: pointer must be hidden before popup opens`);
                assert(coach.getCaptionCardMetrics() !== null, `${tc.lessonId}: caption card must stay visible without popup`);
            }

            // 2. Open popup: spotlight & pointer appear over the live popup bounds
            popupOpen = true;
            popup.show({
                icon: '🏆',
                title: copy.title,
                body: copy.text,
                borderColor: 0x22c55e,
                titleColor: 0x4ade80,
                backdropAlpha: 0.64,
                maxWidth: 450,
                getBottomReservePx: () => Math.max(190, Math.round(720 * 0.40)),
                onLayoutChange: () => {
                    if (popupOpen) coach.refreshOverlay();
                },
                onHide: () => {
                    popupOpen = false;
                    activeEffect = null;
                    coach.refreshOverlay();
                },
                buttons: [{ id: 'ok', label: 'OK', variant: 'primary', onClick: () => {} }],
            });
            assert(coach.getSpotlightRect() !== null, `${tc.lessonId}: spotlight must show while popup is open`);
            const openSpot = coach.getSpotlightRect()!;
            assert(ptr!.visible === true, `${tc.lessonId}: pointer must show while popup is open`);

            // 3. Dismiss/close popup via hide() -> onHide clears/re-resolves spotlight & pointer immediately
            popup.hide();
            if (tc.targetId === 'popup_card') {
                assert(coach.getSpotlightRect() === null, `${tc.lessonId}: spotlight must clear after popup closes`);
                assert(coach.getHighlightedTargetRect() === null, `${tc.lessonId}: target must clear after popup closes`);
                assert(ptr!.visible === false, `${tc.lessonId}: pointer must hide after popup closes`);
                assert(coach.getCaptionCardMetrics() !== null, `${tc.lessonId}: caption card must remain visible after popup closes`);
            } else {
                const reResolved = coach.getHighlightedTargetRect();
                assert(
                    reResolved !== null &&
                        tc.fallbackBoardRect !== undefined &&
                        reResolved.x === tc.fallbackBoardRect.x &&
                        reResolved.y === tc.fallbackBoardRect.y,
                    `${tc.lessonId}: target must re-resolve back to ${tc.targetId} after popup closes`,
                );
                assert(
                    coach.getSpotlightRect() !== null && coach.getSpotlightRect()!.y !== openSpot.y,
                    `${tc.lessonId}: spotlight must move off old popup bounds after close`,
                );
            }

            // 4. Even if a popup disappears WITHOUT firing onHide, next animation frame clears spotlight & pointer
            if (tc.targetId === 'popup_card') {
                popupOpen = true;
                rafQueue.length = 0;
                popup.show({
                    icon: '🏆',
                    title: copy.title,
                    body: copy.text,
                    borderColor: 0x22c55e,
                    titleColor: 0x4ade80,
                    backdropAlpha: 0.64,
                    maxWidth: 450,
                    getBottomReservePx: () => Math.max(190, Math.round(720 * 0.40)),
                    onLayoutChange: () => coach.refreshOverlay(),
                    buttons: [{ id: 'ok', label: 'OK', variant: 'primary', onClick: () => {} }],
                });
                assert(coach.getSpotlightRect() !== null && ptr!.visible === true, `${tc.lessonId}: popup reopened with spotlight`);
                // Hide without onHide callback, then pump one queued animation frame
                popup.hide();
                const cb = rafQueue.pop();
                assert(typeof cb === 'function', `${tc.lessonId}: expected queued coach anim frame`);
                cb!(performance.now());
                assert(coach.getSpotlightRect() === null, `${tc.lessonId}: anim loop must clear stale spotlight if popup vanishes silently`);
                assert(ptr!.visible === false, `${tc.lessonId}: anim loop must hide stale pointer if popup vanishes silently`);
            }

            coach.destroy();
            popup.destroy();
        }
    } finally {
        (globalThis.window as unknown as { requestAnimationFrame?: unknown }).requestAnimationFrame = savedRaf;
        (globalThis.window as unknown as { cancelAnimationFrame?: unknown }).cancelAnimationFrame = savedCancelRaf;
    }

    console.log(
        `✅ D passed: ${popupLastStepCases.length} popup last-step cases (incl. strat_endgame_gul zh) clear/re-resolve spotlight & pointer on popup close`,
    );
}

// ============================================================================
// PART E: Regression tests for FIX 2 (board rotation spotlight/pointer deferral)
//         and FIX 3 (single pointer, cleared on step change, never overlaps card)
// ============================================================================
{
    const ludoSceneSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/ludoScene.ts'), 'utf8');
    const hostSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/DemoLessonHost.tsx'), 'utf8');
    assert(
        ludoSceneSrc.includes('isDemoBoardRotating()') &&
            ludoSceneSrc.includes('Math.abs(wrap180(targetYaw - yaw)) > 0.6'),
        'ludoScene.ts must expose isDemoBoardRotating checking yaw/pitch settle delta',
    );
    assert(
        hostSrc.includes('isBoardRotating()') && hostSrc.includes('scene.isDemoBoardRotating?.()'),
        'DemoLessonHost.tsx must wire scene.isDemoBoardRotating into coachLesson',
    );

    const findByControlId = (node: unknown, id: string): Array<Record<string, unknown>> => {
        const out: Array<Record<string, unknown>> = [];
        const walk = (cur: unknown) => {
            if (!cur || typeof cur !== 'object') return;
            const rec = cur as Record<string, unknown>;
            if (rec.__controlId === id) out.push(rec);
            if (Array.isArray(rec.children)) {
                for (const ch of rec.children) walk(ch);
            }
        };
        walk(node);
        return out;
    };

    const rafQueue: FrameRequestCallback[] = [];
    const savedRaf = (globalThis.window as unknown as { requestAnimationFrame?: unknown }).requestAnimationFrame;
    const savedCancelRaf = (globalThis.window as unknown as { cancelAnimationFrame?: unknown }).cancelAnimationFrame;
    (globalThis.window as unknown as { requestAnimationFrame: (cb: FrameRequestCallback) => number }).requestAnimationFrame = (
        cb: FrameRequestCallback,
    ) => {
        rafQueue.push(cb);
        return rafQueue.length;
    };
    (globalThis.window as unknown as { cancelAnimationFrame: (id: number) => void }).cancelAnimationFrame = () => {};

    try {
        const app = {
            screen: { width: 1280, height: 720 },
            renderer: { width: 1280, height: 720, resolution: 1 },
            render: () => {},
        } as unknown as Application;
        const parent = new Container();

        // FIX 2: board-space step waits for camera rotation before showing spotlight & pointer
        let rotating = true;
        const settledRect: PixiCoachRect = { x: 860, y: 140, width: 58, height: 58 };
        const staleRect: PixiCoachRect = { x: 180, y: 460, width: 58, height: 58 };
        const noticeRect: PixiCoachRect = { x: 420, y: 48, width: 440, height: 58 };
        const rotCoach = createPixiCoach(app, parent);
        rotCoach.show({
            lesson: {
                id: 'strat_leader_dethrone',
                totalSteps: 2,
                getStep(idx) {
                    if (idx === 0) {
                        return {
                            id: 'strat_lead_strike_leader',
                            targetId: 'board_seat_0_48',
                            title: 'Strike the Leader',
                            text: "When trailing, target the leader's exposed tokens before distant rivals.",
                        };
                    }
                    return {
                        id: 'rivalry_leader_hit',
                        targetId: 'notice_rivalry',
                        title: 'Leader Hit',
                        text: 'Banner stays fixed while rotating.',
                    };
                },
                resolveTargetRect(step) {
                    if (step.targetId === 'notice_rivalry') return noticeRect;
                    return rotating ? staleRect : settledRect;
                },
                isBoardRotating() {
                    return rotating;
                },
            },
            lang: 'en',
            startStep: 0,
            autoPlay: false,
        });

        const rotPtrs = findByControlId(parent, 'coach.pointer');
        assert(rotPtrs.length === 1, `FIX 2: expected exactly 1 coach.pointer, got ${rotPtrs.length}`);
        assert(rotCoach.getSpotlightRect() === null, 'FIX 2: spotlight must stay hidden while board rotates');
        assert(rotPtrs[0].visible === false, 'FIX 2: pointer must stay hidden while board rotates');
        assert(rotCoach.getCaptionCardMetrics() !== null, 'FIX 2: caption card remains visible while board rotates');

        // Rotation finishes -> next animation frame re-resolves spotlight & pointer onto settled target
        rotating = false;
        const rotCb = rafQueue.pop();
        assert(typeof rotCb === 'function', 'FIX 2: expected queued animation frame while waiting for rotation');
        rotCb!(performance.now());
        const afterRot = rotCoach.getHighlightedTargetRect();
        assert(
            afterRot !== null && afterRot.x === settledRect.x && afterRot.y === settledRect.y,
            `FIX 2: spotlight must snap to settled target after rotation, got ${JSON.stringify(afterRot)}`,
        );
        assert(rotPtrs[0].visible === true, 'FIX 2: pointer must show after board rotation completes');

        // Screen-space target (notice_rivalry) must NOT be hidden by board rotation
        rotating = true;
        rotCoach.goToStep(1, { manual: true });
        assert(
            rotCoach.getSpotlightRect() !== null && rotPtrs[0].visible === true,
            'FIX 2: screen-space notice_rivalry must keep spotlight/pointer while board rotates',
        );
        rotCoach.destroy();

        // FIX 3: strictly 1 pointer, cleared immediately on step change, spawns at new target without gliding over card/Next/Finish
        const p2 = new Container();
        let pendingStepReady: (() => void) | null = null;
        const stepRects: PixiCoachRect[] = [
            { x: 180, y: 120, width: 64, height: 64 },
            { x: 960, y: 120, width: 64, height: 64 },
            { x: 600, y: 140, width: 64, height: 64 },
        ];
        const ptrCoach = createPixiCoach(app, p2);
        ptrCoach.show({
            lesson: {
                id: 'fix3_pointer_test',
                totalSteps: 3,
                getStep(idx) {
                    return {
                        id: `s_${idx}`,
                        targetId: `board_seat_0_${idx + 1}`,
                        title: `Step ${idx + 1}`,
                        text: 'Pointer must be unique and clear on step change.',
                    };
                },
                prepareStep(idx, _step, _l, onReady) {
                    if (idx === 1) {
                        pendingStepReady = onReady;
                    } else {
                        onReady();
                    }
                },
                resolveTargetRect(step) {
                    const n = Number(step.id.slice(2));
                    return stepRects[n] ?? null;
                },
            },
            lang: 'en',
            startStep: 0,
            autoPlay: false,
        });

        const ptrs = findByControlId(p2, 'coach.pointer');
        assert(ptrs.length === 1, `FIX 3: expected exactly 1 coach.pointer container, got ${ptrs.length}`);
        const ptr = ptrs[0] as unknown as Container;
        assert(ptr.children.length === 1, `FIX 3: expected exactly 1 pointer graphic child, got ${ptr.children.length}`);
        assert(ptr.visible === true, 'FIX 3: pointer must show on step 0');

        const step0Pos = { x: ptr.position.x, y: ptr.position.y };

        // Start async transition to step 1: old pointer MUST be cleared immediately before step 1 finishes preparing
        ptrCoach.goToStep(1, { manual: true });
        assert(ptr.visible === false, 'FIX 3: old pointer must hide immediately on step change');
        assert(ptrCoach.getSpotlightRect() === null, 'FIX 3: old spotlight must clear immediately on step change');

        // Inject a stray extra child and ensure refresh strips it back to 1
        ptr.addChild(new Container());
        assert(pendingStepReady !== null, 'FIX 3: step 1 prepareStep callback should be pending');
        pendingStepReady!();
        assert(findByControlId(p2, 'coach.pointer').length === 1, 'FIX 3: only 1 coach.pointer container allowed');
        assert(ptr.children.length === 1, `FIX 3: stray pointer child must be removed, got ${ptr.children.length}`);
        assert(ptr.visible === true, 'FIX 3: pointer must show once step 1 is ready');
        // New pointer must NOT start at old step 0 position (would sweep across caption card/Next button)
        assert(
            Math.hypot(ptr.position.x - step0Pos.x, ptr.position.y - step0Pos.y) > 200,
            `FIX 3: step 1 pointer must spawn near step 1 target, not old step 0 pos ${JSON.stringify(step0Pos)} vs ${JSON.stringify({ x: ptr.position.x, y: ptr.position.y })}`,
        );

        // Step 2 (last step, Finish button visible): pointer position must never lie inside cardRect
        ptrCoach.goToStep(2, { manual: true });
        const cardM = ptrCoach.getCaptionCardMetrics();
        assert(cardM !== null, 'FIX 3: step 2 caption card metrics required');
        const cRect = cardM!.cardRect;
        const insideCard =
            ptr.visible &&
            ptr.position.x >= cRect.x &&
            ptr.position.x <= cRect.x + cRect.width &&
            ptr.position.y >= cRect.y &&
            ptr.position.y <= cRect.y + cRect.height;
        assert(!insideCard, `FIX 3: pointer must never sit over caption card/Finish button (${JSON.stringify({ px: ptr.position.x, py: ptr.position.y, cRect })})`);

        ptrCoach.destroy();
    } finally {
        (globalThis.window as unknown as { requestAnimationFrame?: unknown }).requestAnimationFrame = savedRaf;
        (globalThis.window as unknown as { cancelAnimationFrame?: unknown }).cancelAnimationFrame = savedCancelRaf;
    }

    console.log('✅ E passed: board rotation defers spotlight/pointer until settle; single pointer clears on step change and stays off card buttons');
}
