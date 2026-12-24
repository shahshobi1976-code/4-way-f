import { Container, Graphics, Rectangle, Sprite, Texture, type Application } from 'pixi.js';
import { LANGUAGE_OPTIONS, isRtlLang, tr } from '../i18n';
import { registerDevActiveScrollPanel } from './bus';
import { runWithDevUiScaleFallback } from './devDiagnostics';
import { isInsideIframe, requestMicrophonePermission } from './audioCapture';
import { BG_NAMES } from './draw';
import {
    BGM_TRACKS,
    DEFAULT_BGM_TRACK,
    clearSong,
    ensureThemeMusicForTokenStyle,
    setBgmTrack,
    setMusicOn,
    setSong,
    stopMusic,
} from './music';
import {
    createPixiChipGroup,
    createPixiDropdown,
    createPixiIconButton,
    createPixiSectionHeader,
    createPixiSlider,
    createPixiToggle,
    findPixiControlById,
    getPixiControlId,
    tagControlId,
    type PixiDropdownHandle,
} from './pixiFormControls';
import {
    hasVisibleAncestorChain,
    markParentRenderGroupDirty,
    safeDestroyPixiChild,
    scheduleSafePixiRender,
} from './pixiApp';
import type { PixiInfoAutoPlayMode, PixiInfoModalController, PixiInfoModalShowConfig } from './pixiInfoModals';
import {
    PIXI_AUTO_SPEED_FACTOR,
    POPUP_FONT_FAMILY,
    computeAutoPlayReadMs,
    createPixiPopup,
    createPixiScrollPanel,
    createPopupText,
    type PixiAutoPlaySpeed,
    type PixiPopupController,
    type PixiScrollCacheEntry,
    type PixiScrollCullEntry,
    type PixiScrollPanelController,
} from './pixiPopup';
import { COLORS } from './rules';
import * as sfx from './sfx';
import {
    SETTINGS_CONTROL_IDS,
    getArenaSettingId,
    getBgLabelKey,
    getBoardLabelKey,
    getBoardSettingId,
    getDiceLabelKey,
    getDiceSettingId,
    getMusicTrackLabelKey,
    getMusicTrackSettingId,
    getTokenLabelKey,
    getTokenSettingId,
    staticSettingId,
} from './settingsRegistry';
import { BOARD_THEME_LIST, DICE_STYLE_LIST, resolveBoardTheme, type BoardThemeId, type DiceStyleId } from './themes';
import { drawFullScreenTokenCelebration } from './tokenCanvasPreview';
import { onPortraitAssetsReady, preloadCharacterPortraits } from './tokenPortraitAssets';
import {
    TOKEN_STYLE_LIST,
    normalizeTokenStyleId,
    resolveSeatTokenKind,
    type HumanGenderMode,
    type TokenStyleId,
} from './tokens';
import { multiplayerClient } from '../network/multiplayerClient';
import { buildSampleProgression } from '../dev/devModalSampleData';
import { isRewardedAdsEnabled, preloadRewardedAd, showRewardedAd, subscribeAdService } from '../sdk/adService';
import {
    getEffectiveStreakCount,
    getProgression,
    getUnlockGemCost,
    resetProgressionForTest,
    subscribeProgression,
    unlockSpecificItem,
    unlockWithStreakCurrency,
    type UnlockCategory,
} from '../sdk/progression';
import {
    clearDeviceStorageSafely,
    getAiAdaptationSummary,
    loadAdaptiveAiProfile,
    subscribeAdaptiveAiProfile,
} from '../state/aiAdaptiveProfile';
import { clearMatchHistory } from '../state/matchHistory';
import { store, updatePrefs, type MicPermissionState } from '../state/store';

export { SETTINGS_CONTROL_IDS };

export type TokenCategoryTab = 'all' | 'marvel' | 'human' | 'animal';

export interface PixiControlRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface PixiSampleConditionalPatch {
    micDenied?: boolean;
    songName?: string | null;
    clearPromptOpen?: boolean;
    tokenCategoryTab?: TokenCategoryTab;
}

export interface PixiSettingsModalController extends PixiInfoModalController {
    scrollToItem(index: number, duration?: number, align?: 'top' | 'center' | 'nearest'): void;
    getSectionIds(): string[];
    scrollToControlById(id: string, durationMs?: number, onArrived?: () => void): boolean;
    getControlBounds(id: string): PixiControlRect | null;
    getSiblingControlBounds(excludeId?: string): PixiControlRect[];
    setSampleConditionalState(patch: PixiSampleConditionalPatch): void;
    getScrollY(): number;
}

interface SettingsAutoPlayTarget {
    id: string;
    container: Container;
    charCount: number;
    drawHighlight: (active: boolean) => void;
}

interface SettingsSampleState {
    rotate: boolean;
    tilt: number;
    timerEnabled: boolean;
    timerSec: number;
    lang: string;
    captureWarningMode: 'first3' | 'always' | 'off';
    sound: boolean;
    aiMute: boolean;
    bg: number;
    boardTheme: BoardThemeId;
    tokenStyle: TokenStyleId;
    humanGenderMode: HumanGenderMode;
    tokenCategoryTab: TokenCategoryTab;
    diceStyle: DiceStyleId;
    unlockedBgs: number[];
    unlockedBoardThemes: BoardThemeId[];
    unlockedTokens: TokenStyleId[];
    unlockedDiceStyles: DiceStyleId[];
    music: boolean;
    bgmTrack: string;
    songName: string | null;
    micPermission: MicPermissionState;
    micDeviceLabel: string | null;
    micError: string | null;
    gems: number;
    streak: number;
    aiLevel: number;
    clearPromptOpen: boolean;
    clearFeedback: { kind: 'kept' | 'reset'; text: string } | null;
    bannerNote: string | null;
}

interface MusicSampleState {
    lang: string;
    music: boolean;
    bgmTrack: string;
    songName: string | null;
    bannerNote: string | null;
}

class SettingsAutoPlayHelper {
    mode: PixiInfoAutoPlayMode = 'off';
    speed: PixiAutoPlaySpeed = 'normal';
    resumeIdx = 0;
    highlightedIdx: number | null = null;
    private timer: number | null = null;
    private items: SettingsAutoPlayTarget[] = [];
    private getScrollPanel: () => PixiScrollPanelController | null;
    private onPauseUiRefresh: () => void;
    private onModeChange: (m: PixiInfoAutoPlayMode) => void;
    private isActiveVisible: () => boolean;
    private requestRender: () => void;

    constructor(opts: {
        getScrollPanel: () => PixiScrollPanelController | null;
        onPauseUiRefresh: () => void;
        onModeChange: (m: PixiInfoAutoPlayMode) => void;
        isActiveVisible: () => boolean;
        requestRender: () => void;
    }) {
        this.getScrollPanel = opts.getScrollPanel;
        this.onPauseUiRefresh = opts.onPauseUiRefresh;
        this.onModeChange = opts.onModeChange;
        this.isActiveVisible = opts.isActiveVisible;
        this.requestRender = opts.requestRender;
    }

    clearTimer() {
        if (this.timer !== null) {
            window.clearTimeout(this.timer);
            this.timer = null;
        }
    }

    setItems(items: SettingsAutoPlayTarget[]) {
        this.items = items;
        if (this.highlightedIdx !== null) {
            this.applyHighlight(this.highlightedIdx);
        }
    }

    applyHighlight(activeIdx: number | null) {
        this.highlightedIdx = activeIdx;
        if (this.items.length === 0) return;
        this.items.forEach((it, idx) => {
            if (!it.container || it.container.destroyed) return;
            if (activeIdx === null) {
                it.container.alpha = 1;
                it.drawHighlight(false);
            } else {
                const isAct = idx === activeIdx;
                it.container.alpha = isAct ? 1 : 0.46;
                it.drawHighlight(isAct);
            }
        });
        this.requestRender();
    }

    pauseFromUser() {
        if (this.mode !== 'playing') return;
        this.clearTimer();
        this.getScrollPanel()?.stopAnimation();
        this.mode = 'paused';
        this.onModeChange('paused');
        this.onPauseUiRefresh();
    }

    scheduleFrom(startIdx: number) {
        this.clearTimer();
        if (this.mode !== 'playing' || !this.isActiveVisible()) return;
        if (this.items.length === 0) {
            this.stop(true);
            return;
        }
        const safeIdx = Math.max(0, Math.min(this.items.length - 1, startIdx));
        this.resumeIdx = safeIdx;
        this.applyHighlight(safeIdx);

        const sp = this.getScrollPanel();
        const scrollDur = Math.max(300, Math.round(520 / PIXI_AUTO_SPEED_FACTOR[this.speed]));
        if (sp && sp.getMaxScrollY() > 1) {
            const targetItem = this.items[safeIdx];
            const align: 'top' | 'center' =
                safeIdx === 0 || (targetItem && targetItem.container.height > sp.getViewportHeight() * 0.65)
                    ? 'top'
                    : 'center';
            sp.scrollToItem(safeIdx, scrollDur, align, 'ease');
        }

        const readMs = computeAutoPlayReadMs(this.items[safeIdx]?.charCount ?? 45, this.speed);
        this.timer = window.setTimeout(() => {
            if (this.mode !== 'playing' || !this.isActiveVisible()) return;
            const next = safeIdx + 1;
            if (next < this.items.length) {
                this.scheduleFrom(next);
            } else {
                this.applyHighlight(null);
                const endWait = Math.max(550, Math.round(1500 / PIXI_AUTO_SPEED_FACTOR[this.speed]));
                this.timer = window.setTimeout(() => {
                    if (this.mode !== 'playing' || !this.isActiveVisible()) return;
                    this.stop(true);
                }, endWait);
            }
        }, readMs);
    }

    start(enabled: boolean, speed?: PixiAutoPlaySpeed) {
        if (speed) this.speed = speed;
        this.clearTimer();
        this.getScrollPanel()?.stopAnimation();
        this.mode = enabled ? 'playing' : 'off';
        if (!enabled) {
            this.resumeIdx = 0;
            this.applyHighlight(null);
        }
        this.onModeChange(this.mode);
        if (enabled && this.isActiveVisible()) {
            this.scheduleFrom(0);
        }
    }

    setSpeed(speed: PixiAutoPlaySpeed) {
        if (this.speed === speed) return;
        this.speed = speed;
        if (this.mode === 'playing' && this.isActiveVisible()) {
            this.scheduleFrom(this.resumeIdx);
        }
    }

    resume() {
        if (this.mode !== 'paused' || !this.isActiveVisible()) return;
        this.mode = 'playing';
        this.onModeChange('playing');
        this.onPauseUiRefresh();
        this.scheduleFrom(this.resumeIdx);
    }

    stop(notify = false) {
        const prev = this.mode;
        this.clearTimer();
        this.getScrollPanel()?.stopAnimation();
        this.mode = 'off';
        this.resumeIdx = 0;
        this.applyHighlight(null);
        if (notify && prev !== 'off') {
            this.onModeChange('off');
        }
    }
}

function openCurrentAppInNewTab(): void {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    try {
        const anchor = document.createElement('a');
        anchor.href = window.location.href;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.style.display = 'none';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
    } catch {
        // Ignore blocked popup/tab environments
    }
}

function triggerHiddenAudioFileInput(
    onFileSelected: (file: File) => void,
    cleanupBag: Set<() => void>,
): void {
    if (typeof document === 'undefined' || !document.body) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*';
    input.tabIndex = -1;
    input.setAttribute('aria-hidden', 'true');
    input.style.display = 'none';

    let removed = false;
    const removeInput = () => {
        if (removed) return;
        removed = true;
        cleanupBag.delete(removeInput);
        try {
            input.removeEventListener('change', onChange);
            input.removeEventListener('cancel', onCancel);
            input.parentNode?.removeChild(input);
        } catch {}
    };
    const onChange = () => {
        const f = input.files?.[0];
        removeInput();
        if (f) onFileSelected(f);
    };
    const onCancel = () => {
        removeInput();
    };

    cleanupBag.add(removeInput);
    input.addEventListener('change', onChange);
    input.addEventListener('cancel', onCancel);
    document.body.appendChild(input);
    input.click();
}

function createSelectableItemChip(opts: {
    id: string;
    label: string;
    active: boolean;
    width: number;
    minH?: number;
    scale: number;
    rtl: boolean;
    onClick: () => void;
    requestRender: () => void;
}): { node: Container; height: number } {
    const { id, label, active, width, minH = 40, scale, rtl, onClick, requestRender } = opts;
    const c = new Container();
    tagControlId(c, id);
    c.eventMode = 'static';
    c.cursor = 'pointer';

    const txt = createPopupText(
        label,
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize: Math.round(10.8 * scale),
            fontWeight: active ? '900' : '800',
            fill: active ? 0x02070a : 0xf8fafc,
            align: 'center',
            wordWrap: true,
            wordWrapWidth: Math.max(40, width - 12),
        },
        rtl,
    );
    txt.anchor.set(0.5);
    txt.eventMode = 'none';

    const h = Math.max(minH, Math.round(minH * scale), Math.ceil(txt.height) + 12);
    c.hitArea = new Rectangle(0, 0, width, h);

    const bg = new Graphics();
    let lastChipKey = '';
    const draw = (hover: boolean, press: boolean) => {
        if (bg.destroyed || txt.destroyed) return;
        const key = `${active ? 1 : 0}|${hover ? 1 : 0}|${press ? 1 : 0}`;
        if (key === lastChipKey) return;
        lastChipKey = key;
        bg.clear();
        bg.roundRect(0, 0, width, h, 10).fill({
            color: active ? 0x0297de : press ? 0x05121d : hover ? 0x0f3450 : 0x081f30,
            alpha: active ? 0.98 : 0.92,
        });
        bg.roundRect(0, 0, width, h, 10).stroke({
            color: active ? 0x38bdf8 : hover ? 0x38bdf8 : 0x0297de,
            width: active ? 2 : 1.15,
            alpha: active ? 1 : hover ? 0.78 : 0.4,
        });
    };
    draw(false, false);
    txt.position.set(width / 2, h / 2);
    c.addChild(bg, txt);

    c.on('pointerover', () => {
        draw(true, false);
        requestRender();
    });
    c.on('pointerout', () => {
        draw(false, false);
        requestRender();
    });
    c.on('pointerdown', (e) => {
        e.stopPropagation();
        draw(true, true);
        requestRender();
    });
    c.on('pointerup', (e) => {
        e.stopPropagation();
        draw(true, false);
        requestRender();
    });
    c.on('pointerupoutside', () => {
        draw(false, false);
        requestRender();
    });
    c.on('pointertap', (e) => {
        e.stopPropagation();
        onClick();
    });

    return { node: c, height: h };
}

function createLockedItemCard(opts: {
    id: string;
    label: string;
    gemCost: number;
    canAfford: boolean;
    rewardedAdsOn: boolean;
    adButtonLabel: string;
    amberBorder?: boolean;
    width: number;
    scale: number;
    rtl: boolean;
    onGemClick: () => void;
    onAdClick: () => void;
    requestRender: () => void;
}): { node: Container; height: number } {
    const {
        id,
        label,
        gemCost,
        canAfford,
        rewardedAdsOn,
        adButtonLabel,
        amberBorder = false,
        width,
        scale,
        rtl,
        onGemClick,
        onAdClick,
        requestRender,
    } = opts;

    const c = new Container();
    tagControlId(c, id);

    const padX = Math.round(7 * scale);
    const padY = Math.round(6 * scale);
    const innerW = Math.max(56, width - padX * 2);

    const titleNode = createPopupText(
        `🔒 ${label}`,
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize: Math.round(10.2 * scale),
            fontWeight: '800',
            fill: 0xf8fafc,
            align: rtl ? 'right' : 'left',
            wordWrap: true,
            wordWrapWidth: innerW,
        },
        rtl,
    );
    titleNode.alpha = 0.88;
    titleNode.eventMode = 'none';
    titleNode.anchor.set(rtl ? 1 : 0, 0);
    titleNode.position.set(rtl ? width - padX : padX, padY);

    const btnGap = Math.round(5 * scale);
    const gemBtnW = Math.max(44, Math.round(innerW * 0.36));
    const adBtnW = Math.max(54, innerW - gemBtnW - btnGap);
    const btnH = Math.max(24, Math.round(24 * scale));

    const makeMiniActionBtn = (btnOpts: {
        w: number;
        text: string;
        fill: number;
        hoverFill: number;
        border: number;
        textColor: number;
        onClick: () => void;
    }): Container => {
        const bc = new Container();
        bc.eventMode = 'static';
        bc.cursor = 'pointer';
        bc.hitArea = new Rectangle(0, 0, btnOpts.w, btnH);

        const bbg = new Graphics();
        const btxt = createPopupText(
            btnOpts.text,
            {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: Math.round(9 * scale),
                fontWeight: '900',
                fill: btnOpts.textColor,
                align: 'center',
                wordWrap: true,
                wordWrapWidth: Math.max(30, btnOpts.w - 6),
            },
            rtl,
        );
        btxt.anchor.set(0.5);
        btxt.position.set(btnOpts.w / 2, btnH / 2);
        btxt.eventMode = 'none';

        let lastMiniKey = '';
        const drawMini = (hover: boolean, press: boolean) => {
            if (bbg.destroyed) return;
            const key = `${hover ? 1 : 0}|${press ? 1 : 0}`;
            if (key === lastMiniKey) return;
            lastMiniKey = key;
            bbg.clear();
            bbg.roundRect(0, 0, btnOpts.w, btnH, 6).fill({
                color: press ? 0x05121d : hover ? btnOpts.hoverFill : btnOpts.fill,
                alpha: 0.97,
            });
            bbg.roundRect(0, 0, btnOpts.w, btnH, 6).stroke({
                color: btnOpts.border,
                width: 1.1,
                alpha: hover ? 0.95 : 0.72,
            });
        };
        drawMini(false, false);
        bc.addChild(bbg, btxt);

        bc.on('pointerover', () => {
            drawMini(true, false);
            requestRender();
        });
        bc.on('pointerout', () => {
            drawMini(false, false);
            requestRender();
        });
        bc.on('pointerdown', (e) => {
            e.stopPropagation();
            drawMini(true, true);
            requestRender();
        });
        bc.on('pointerup', (e) => {
            e.stopPropagation();
            drawMini(true, false);
            requestRender();
        });
        bc.on('pointerupoutside', () => {
            drawMini(false, false);
            requestRender();
        });
        bc.on('pointertap', (e) => {
            e.stopPropagation();
            btnOpts.onClick();
        });
        return bc;
    };

    const gemBtn = makeMiniActionBtn({
        w: gemBtnW,
        text: `💎 ${gemCost}`,
        fill: canAfford ? 0xcbd5e1 : 0x081f30,
        hoverFill: canAfford ? 0xf8fafc : 0x0f3450,
        border: canAfford ? 0xf8fafc : 0x0297de,
        textColor: canAfford ? 0x02070a : 0x38bdf8,
        onClick: onGemClick,
    });

    const adBtn = makeMiniActionBtn({
        w: adBtnW,
        text: rewardedAdsOn ? adButtonLabel : `🎁 ${adButtonLabel}`,
        fill: 0xfc734d,
        hoverFill: 0xff8866,
        border: 0xffb703,
        textColor: 0x02070a,
        onClick: onAdClick,
    });

    const row2Y = padY + Math.ceil(titleNode.height) + Math.round(5 * scale);
    if (rtl) {
        adBtn.position.set(padX, row2Y);
        gemBtn.position.set(padX + adBtnW + btnGap, row2Y);
    } else {
        gemBtn.position.set(padX, row2Y);
        adBtn.position.set(padX + gemBtnW + btnGap, row2Y);
    }

    const totalH = row2Y + btnH + padY;
    const cardBg = new Graphics();
    cardBg.roundRect(0, 0, width, totalH, 10).fill({ color: 0x05121d, alpha: 0.94 });
    cardBg.roundRect(0, 0, width, totalH, 10).stroke({
        color: amberBorder ? 0xffb703 : 0x0297de,
        width: 1.15,
        alpha: amberBorder ? 0.42 : 0.3,
    });

    const staticCardC = new Container();
    staticCardC.addChild(cardBg, titleNode);

    c.addChild(staticCardC, gemBtn, adBtn);
    return { node: c, height: totalH };
}

function createTwoColumnGrid(opts: {
    width: number;
    gapX: number;
    gapY: number;
    rtl: boolean;
    renderItem: (colW: number, idx: number) => { node: Container; height: number };
    count: number;
}): { node: Container; height: number; rows: Array<{ node: Container; y: number; height: number }> } {
    const { width, gapX, gapY, rtl, renderItem, count } = opts;
    const cols = width >= 220 ? 2 : 1;
    const colW = cols === 2 ? Math.floor((width - gapX) / 2) : width;
    const container = new Container();
    const rows: Array<{ node: Container; y: number; height: number }> = [];
    let cy = 0;

    for (let i = 0; i < count; i += cols) {
        const leftIdx = i;
        const rightIdx = i + 1 < count && cols === 2 ? i + 1 : -1;
        const first = renderItem(colW, leftIdx);
        const second = rightIdx >= 0 ? renderItem(colW, rightIdx) : null;
        const rowH = Math.max(first.height, second ? second.height : 0);

        const rowC = new Container();
        rowC.y = cy;
        if (cols === 2 && rtl) {
            first.node.position.set(colW + gapX, 0);
            rowC.addChild(first.node);
            if (second) {
                second.node.position.set(0, 0);
                rowC.addChild(second.node);
            }
        } else {
            first.node.position.set(0, 0);
            rowC.addChild(first.node);
            if (second) {
                second.node.position.set(colW + gapX, 0);
                rowC.addChild(second.node);
            }
        }
        container.addChild(rowC);
        rows.push({ node: rowC, y: cy, height: rowH });
        cy += rowH + (i + cols < count ? gapY : 0);
    }

    return { node: container, height: cy, rows };
}

function createTokenMiniPreviewSprite(opts: {
    size: number;
    tokenStyle: TokenStyleId;
    gender: HumanGenderMode;
    isVisible: () => boolean;
    isInViewport?: () => boolean;
    subscribeViewport?: (cb: () => void) => () => void;
    requestRender: () => void;
    cleanupBag: Set<() => void>;
}): Container {
    const { size, tokenStyle, gender, isVisible, isInViewport, subscribeViewport, requestRender, cleanupBag } = opts;
    const wrapper = new Container();
    wrapper.eventMode = 'none';

    const bg = new Graphics();
    bg.roundRect(0, 0, size, size, Math.round(size * 0.24)).fill({ color: 0x02070a, alpha: 0.96 });
    bg.roundRect(0, 0, size, size, Math.round(size * 0.24)).stroke({
        color: 0x0297de,
        width: 1.5,
        alpha: 0.55,
    });
    wrapper.addChild(bg);

    if (typeof document === 'undefined' || typeof window === 'undefined') {
        return wrapper;
    }

    preloadCharacterPortraits();

    const canvas = document.createElement('canvas');
    const canvasDim = 128;
    canvas.width = canvasDim;
    canvas.height = canvasDim;
    const ctx = canvas.getContext('2d');
    if (!ctx) return wrapper;

    const charId = resolveSeatTokenKind(tokenStyle, 0);
    const resolvedGender: 'girl' | 'boy' = gender === 'girl' ? 'girl' : 'boy';
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now();

    const drawFrame = (nowMs: number) => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvasDim, canvasDim);
        drawFullScreenTokenCelebration(ctx, canvasDim, canvasDim, {
            charId,
            seatColor: COLORS[0],
            gender: resolvedGender,
            timeSec: (nowMs - started) / 1000,
            progress: 1,
            kind: 'center_home',
        });
    };
    drawFrame(started);

    const tex = Texture.from(canvas);
    const spr = new Sprite(tex);
    spr.width = size - 2;
    spr.height = size - 2;
    spr.position.set(1, 1);

    const mask = new Graphics();
    mask.roundRect(1, 1, size - 2, size - 2, Math.max(4, Math.round(size * 0.22))).fill(0xffffff);
    spr.mask = mask;
    wrapper.addChild(mask, spr);

    let rafId = 0;
    let disposed = false;
    let lastDrawMs = started;

    const shouldAnimate = () => !disposed && isVisible() && (!isInViewport || isInViewport());

    const scheduleNextRaf = () => {
        if (rafId !== 0 || !shouldAnimate()) return;
        rafId = window.requestAnimationFrame(tickPreview);
    };

    const unsubPortraits = onPortraitAssetsReady(() => {
        if (disposed) return;
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        drawFrame(now);
        tex.source.update();
        if (!isInViewport || isInViewport()) {
            requestRender();
        }
    });

    const tickPreview = (nowMs: number) => {
        rafId = 0;
        if (!shouldAnimate()) return;
        if (nowMs - lastDrawMs >= 80) {
            lastDrawMs = nowMs;
            drawFrame(nowMs);
            tex.source.update();
            requestRender();
        }
        scheduleNextRaf();
    };

    const syncVisibility = () => {
        if (disposed) return;
        if (shouldAnimate()) {
            const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
            if (now - lastDrawMs >= 80) {
                lastDrawMs = now;
                drawFrame(now);
                tex.source.update();
                requestRender();
            }
            scheduleNextRaf();
        } else if (rafId !== 0) {
            try {
                window.cancelAnimationFrame(rafId);
            } catch {}
            rafId = 0;
        }
    };

    const unsubViewport = subscribeViewport ? subscribeViewport(syncVisibility) : () => {};
    scheduleNextRaf();

    const cleanup = () => {
        if (disposed) return;
        disposed = true;
        cleanupBag.delete(cleanup);
        if (rafId !== 0) {
            try {
                window.cancelAnimationFrame(rafId);
            } catch {}
            rafId = 0;
        }
        try {
            unsubViewport();
        } catch {}
        try {
            unsubPortraits();
        } catch {}
        try {
            spr.mask = null;
            tex.destroy(true);
        } catch {}
    };
    cleanupBag.add(cleanup);

    return wrapper;
}

interface SharedMusicView {
    lang: string;
    music: boolean;
    bgmTrack: string;
    songName: string | null;
}

interface SectionBuiltChild {
    node: Container;
    y: number;
    height: number;
    subRows?: Array<{ node: Container; y: number; height: number }>;
}

function buildPixiMusicControls(opts: {
    innerW: number;
    scale: number;
    rtl: boolean;
    includeHeader: boolean;
    view: SharedMusicView;
    onToggleMusic: (next: boolean) => void;
    onSelectTrack: (trackId: string, label: string) => void;
    onChooseFile: (file: File) => void;
    onChooseSampleFile: () => void;
    onRemoveFile: () => void;
    isSample: boolean;
    requestRender: () => void;
    cleanupBag: Set<() => void>;
}): { children: SectionBuiltChild[]; height: number; charCount: number } {
    const {
        innerW,
        scale,
        rtl,
        includeHeader,
        view,
        onToggleMusic,
        onSelectTrack,
        onChooseFile,
        onChooseSampleFile,
        onRemoveFile,
        isSample,
        requestRender,
        cleanupBag,
    } = opts;
    const lang = view.lang;
    const activeTrackId = view.bgmTrack || DEFAULT_BGM_TRACK;

    let sy = 0;
    const ch: SectionBuiltChild[] = [];

    if (includeHeader) {
        const hdr = createPixiSectionHeader({
            id: 'header.music',
            icon: '🎵',
            title: tr(lang, 'musicTitle'),
            width: innerW,
            scale,
            rtl,
        });
        ch.push({ node: hdr.container, y: sy, height: hdr.height });
        sy += hdr.height + Math.round(8 * scale);
    }

    const musicToggle = createPixiToggle({
        id: staticSettingId('setting.music.enabled'),
        label: `🎵 ${tr(lang, 'settingsMusicToggle')}`,
        value: view.music,
        width: innerW,
        scale,
        rtl,
        onChange: onToggleMusic,
        requestRender,
    });
    ch.push({ node: musicToggle.container, y: sy, height: musicToggle.height });
    sy += musicToggle.height + Math.round(8 * scale);

    const subLbl = createPopupText(
        `🎶 ${tr(lang, 'settingsMusicSoundtracks')}`,
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize: Math.round(11 * scale),
            fontWeight: '800',
            fill: 0x38bdf8,
            align: rtl ? 'right' : 'left',
            wordWrap: true,
            wordWrapWidth: innerW,
        },
        rtl,
    );
    subLbl.anchor.set(rtl ? 1 : 0, 0);
    subLbl.position.set(rtl ? innerW : 0, 0);
    const subLblH = Math.ceil(subLbl.height);
    ch.push({ node: subLbl, y: sy, height: subLblH });
    sy += subLblH + Math.round(6 * scale);

    const tracksGrid = createTwoColumnGrid({
        width: innerW,
        gapX: Math.round(6 * scale),
        gapY: Math.round(6 * scale),
        rtl,
        count: BGM_TRACKS.length,
        renderItem: (colW, idx) => {
            const track = BGM_TRACKS[idx];
            const trackLabel = tr(lang, getMusicTrackLabelKey(track.id));
            return createSelectableItemChip({
                id: getMusicTrackSettingId(track.id),
                label: `🎧 ${trackLabel}`,
                active: activeTrackId === track.id && !view.songName && view.music,
                width: colW,
                minH: 40,
                scale,
                rtl,
                onClick: () => onSelectTrack(track.id, trackLabel),
                requestRender,
            });
        },
    });
    ch.push({ node: tracksGrid.node, y: sy, height: tracksGrid.height, subRows: tracksGrid.rows });
    sy += tracksGrid.height + Math.round(9 * scale);

    const chooseBtn = createPixiIconButton({
        id: staticSettingId('setting.music.chooseFile'),
        icon: '📁',
        label: tr(lang, 'settingsMusicChooseFile'),
        variant: 'secondary',
        width: innerW,
        minH: 42,
        scale: scale * 0.94,
        rtl,
        onClick: () => {
            if (isSample) {
                onChooseSampleFile();
            } else {
                triggerHiddenAudioFileInput(onChooseFile, cleanupBag);
            }
        },
        requestRender,
    });
    ch.push({ node: chooseBtn.container, y: sy, height: chooseBtn.height });
    sy += chooseBtn.height;

    if (view.songName) {
        sy += Math.round(7 * scale);
        const rmBtnW = Math.min(Math.round(138 * scale), Math.max(96, Math.round(innerW * 0.42)));
        const rmBtn = createPixiIconButton({
            id: staticSettingId('setting.music.removeFile'),
            label: tr(lang, 'settingsMusicRemoveFile'),
            variant: 'danger',
            width: rmBtnW,
            minH: 34,
            scale: scale * 0.86,
            rtl,
            onClick: onRemoveFile,
            requestRender,
        });
        const songTextW = Math.max(70, innerW - rmBtnW - Math.round(16 * scale));
        const songTxt = createPopupText(
            `🎶 ${view.songName}`,
            {
                fontFamily: POPUP_FONT_FAMILY,
                fontSize: Math.round(10.5 * scale),
                fontWeight: '700',
                fill: 0xf8fafc,
                align: rtl ? 'right' : 'left',
                wordWrap: true,
                wordWrapWidth: songTextW,
            },
            rtl,
        );
        const rowPad = Math.round(7 * scale);
        const rowH = Math.max(Math.ceil(songTxt.height) + rowPad * 2, rmBtn.height + rowPad * 2);
        const rowC = new Container();
        const rowBg = new Graphics();
        rowBg.roundRect(0, 0, innerW, rowH, 10).fill({ color: 0x05121d, alpha: 0.94 });
        rowBg.roundRect(0, 0, innerW, rowH, 10).stroke({ color: 0x0297de, width: 1.1, alpha: 0.35 });
        if (rtl) {
            rmBtn.container.position.set(rowPad, Math.round((rowH - rmBtn.height) / 2));
            songTxt.anchor.set(1, 0.5);
            songTxt.position.set(innerW - rowPad, rowH / 2);
        } else {
            songTxt.anchor.set(0, 0.5);
            songTxt.position.set(rowPad, rowH / 2);
            rmBtn.container.position.set(innerW - rmBtnW - rowPad, Math.round((rowH - rmBtn.height) / 2));
        }
        const staticRowC = new Container();
        staticRowC.addChild(rowBg, songTxt);
        rowC.addChild(staticRowC, rmBtn.container);
        ch.push({ node: rowC, y: sy, height: rowH });
        sy += rowH;
    }

    sy += Math.round(8 * scale);
    const disclaimerTxt = createPopupText(
        tr(lang, 'settingsMusicDisclaimer'),
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize: Math.round(9.5 * scale),
            fontWeight: '600',
            fill: 0x94a3b8,
            align: rtl ? 'right' : 'left',
            wordWrap: true,
            wordWrapWidth: innerW,
            lineHeight: Math.round(13.5 * scale),
        },
        rtl,
    );
    disclaimerTxt.anchor.set(rtl ? 1 : 0, 0);
    disclaimerTxt.position.set(rtl ? innerW : 0, 0);
    const discH = Math.ceil(disclaimerTxt.height);
    ch.push({ node: disclaimerTxt, y: sy, height: discH });
    sy += discH;

    return { children: ch, height: sy, charCount: 82 };
}

export function createPixiSettingsPopup(
    app: Application,
    parentLayer: Container,
): PixiSettingsModalController {
    const popup: PixiPopupController = createPixiPopup(app, parentLayer);
    let currentConfig: PixiInfoModalShowConfig | null = null;
    let activeScrollPanel: PixiScrollPanelController | null = null;
    let savedScrollY = 0;
    let clearPromptOpen = false;
    let clearFeedback: { kind: 'kept' | 'reset'; text: string } | null = null;
    let liveTokenCategoryTab: TokenCategoryTab = 'all';
    let isSliderDragging = false;
    let openDropdowns: PixiDropdownHandle<any>[] = [];
    let sectionIds: string[] = [];
    let sampleState: SettingsSampleState | null = null;
    let previewSeat = 0;
    const cleanupBag = new Set<() => void>();
    let unsubStore = () => {};
    let unsubProg = () => {};
    let unsubAi = () => {};
    let unsubAds = () => {};
    let destroyed = false;

    const runExtraCleanups = () => {
        for (const fn of Array.from(cleanupBag)) {
            try {
                fn();
            } catch {}
        }
        cleanupBag.clear();
    };

    const cleanupScrollPanel = () => {
        runExtraCleanups();
        for (const dd of openDropdowns) {
            try {
                dd.close();
            } catch {}
        }
        openDropdowns = [];
        if (activeScrollPanel) {
            registerDevActiveScrollPanel('settings', null);
            try {
                activeScrollPanel.destroy();
            } catch {}
            activeScrollPanel = null;
        }
    };

    const closeAllOtherDropdowns = (except: PixiDropdownHandle<any>) => {
        for (const dd of openDropdowns) {
            if (dd !== except && dd.isOpen()) {
                dd.close();
            }
        }
    };

    const autoPlayHelper = new SettingsAutoPlayHelper({
        getScrollPanel: () => activeScrollPanel,
        onPauseUiRefresh: () => renderPopup(true),
        onModeChange: (mode) => currentConfig?.onAutoPlayChange?.(mode),
        isActiveVisible: () => !destroyed && popup.isVisible(),
        requestRender: () => {
            if (!destroyed) scheduleSafePixiRender(app);
        },
    });

    const createInitialSampleState = (lang: string): SettingsSampleState => {
        const sampleProg = buildSampleProgression();
        return {
            rotate: true,
            tilt: 52,
            timerEnabled: true,
            timerSec: 60,
            lang,
            captureWarningMode: 'first3',
            sound: true,
            aiMute: false,
            bg: 0,
            boardTheme: 'classic',
            tokenStyle: 'default',
            humanGenderMode: 'auto',
            tokenCategoryTab: 'all',
            diceStyle: 'classic',
            unlockedBgs: sampleProg.unlockedBgs.slice(),
            unlockedBoardThemes: sampleProg.unlockedBoardThemes.slice(),
            unlockedTokens: sampleProg.unlockedTokens.slice(),
            unlockedDiceStyles: sampleProg.unlockedDiceStyles.slice(),
            music: true,
            bgmTrack: DEFAULT_BGM_TRACK,
            songName: null,
            micPermission: 'prompt',
            micDeviceLabel: null,
            micError: null,
            gems: sampleProg.dailyStreak.streakCurrency,
            streak: sampleProg.dailyStreak.count,
            aiLevel: 4,
            clearPromptOpen: false,
            clearFeedback: null,
            bannerNote: null,
        };
    };

    const handleExitToMainMenu = () => {
        if (!currentConfig) return;
        if (currentConfig.sampleMode) {
            if (sampleState) {
                sampleState.bannerNote = tr(sampleState.lang, 'sampleDataBanner');
                renderPopup(true);
            }
            return;
        }
        stopMusic();
        if (multiplayerClient.roomCode) {
            multiplayerClient.leaveRoom();
        }
        store.patch({
            modal: null,
            returnModal: null,
            phase: 'menu',
            result: null,
            matchOver: false,
            winner: null,
            winAnimationCompleted: false,
            matchStartedAt: null,
            matchDurationSec: null,
            popup: null,
            tokenCelebration: null,
        });
    };

    const handleMainMenuButton = () => {
        if (!currentConfig) return;
        if (currentConfig.sampleMode) {
            autoPlayHelper.stop(true);
            currentConfig.onClose();
            return;
        }
        const snap = store.get();
        if (snap.phase === 'playing') {
            handleExitToMainMenu();
        } else {
            autoPlayHelper.stop(true);
            store.patch({ modal: null, returnModal: null });
        }
    };

    const renderPopup = (preserveScroll = false) => {
        if (destroyed || !currentConfig) return;
        const cfg = currentConfig;
        const isSample = Boolean(cfg.sampleMode);
        const snap = store.get();
        const prog = isSample ? null : getProgression();
        const aiProfile = isSample ? null : loadAdaptiveAiProfile();
        const aiSummary = aiProfile ? getAiAdaptationSummary(aiProfile) : null;

        const lang = isSample && sampleState ? sampleState.lang : snap.settings.lang || cfg.lang || 'en';
        const rtl = isRtlLang(lang);
        const rewardedAdsOn = isRewardedAdsEnabled();

        const settingsView =
            isSample && sampleState
                ? {
                      rotate: sampleState.rotate,
                      tilt: sampleState.tilt,
                      timerEnabled: sampleState.timerEnabled,
                      timerSec: sampleState.timerSec,
                      lang: sampleState.lang,
                      captureWarningMode: sampleState.captureWarningMode,
                      sound: sampleState.sound,
                      aiMute: sampleState.aiMute,
                      bg: sampleState.bg,
                      boardTheme: sampleState.boardTheme,
                      tokenStyle: sampleState.tokenStyle,
                      humanGenderMode: sampleState.humanGenderMode,
                      tokenCategoryTab: sampleState.tokenCategoryTab,
                      diceStyle: sampleState.diceStyle,
                      unlockedBgs: sampleState.unlockedBgs,
                      unlockedBoardThemes: sampleState.unlockedBoardThemes,
                      unlockedTokens: sampleState.unlockedTokens,
                      unlockedDiceStyles: sampleState.unlockedDiceStyles,
                      music: sampleState.music,
                      bgmTrack: sampleState.bgmTrack,
                      songName: sampleState.songName,
                      gems: sampleState.gems,
                      streak: sampleState.streak,
                      aiLevel: sampleState.aiLevel,
                      micPermission: sampleState.micPermission,
                      micDeviceLabel: sampleState.micDeviceLabel,
                      micError: sampleState.micError,
                      promptOpen: sampleState.clearPromptOpen,
                      feedback: sampleState.clearFeedback,
                      inMatch: true,
                  }
                : {
                      rotate: snap.settings.rotate,
                      tilt: snap.settings.tilt,
                      timerEnabled: snap.settings.timerEnabled,
                      timerSec: snap.settings.timerSec,
                      lang,
                      captureWarningMode: snap.settings.captureWarningMode || 'first3',
                      sound: snap.settings.sound,
                      aiMute: snap.settings.aiMute,
                      bg: snap.settings.bg,
                      boardTheme: resolveBoardTheme(snap.settings.boardTheme).id,
                      tokenStyle: normalizeTokenStyleId(snap.settings.tokenStyle),
                      humanGenderMode: (snap.settings.humanGenderMode || 'auto') as HumanGenderMode,
                      tokenCategoryTab: liveTokenCategoryTab,
                      diceStyle: (snap.settings.diceStyle || 'classic') as DiceStyleId,
                      unlockedBgs: prog ? prog.unlockedBgs : [0],
                      unlockedBoardThemes: prog ? prog.unlockedBoardThemes : (['classic'] as BoardThemeId[]),
                      unlockedTokens: prog ? prog.unlockedTokens : (['default'] as TokenStyleId[]),
                      unlockedDiceStyles: prog ? prog.unlockedDiceStyles : (['classic'] as DiceStyleId[]),
                      music: snap.settings.music,
                      bgmTrack: snap.settings.bgmTrack || DEFAULT_BGM_TRACK,
                      songName: snap.settings.songName,
                      gems: prog ? prog.dailyStreak.streakCurrency : 0,
                      streak: getEffectiveStreakCount(),
                      aiLevel: aiSummary ? aiSummary.level : 1,
                      micPermission: snap.micPermission,
                      micDeviceLabel: snap.micDeviceLabel,
                      micError: snap.micError,
                      promptOpen: clearPromptOpen,
                      feedback: clearFeedback,
                      inMatch: snap.phase === 'playing',
                  };

        savedScrollY = preserveScroll && activeScrollPanel ? activeScrollPanel.getScrollY() : 0;
        cleanupScrollPanel();

        const reqRender = () => {
            if (!destroyed) scheduleSafePixiRender(app);
        };

        const applySampleUnlock = (category: UnlockCategory, itemId: string | number, onUnlocked: () => void) => {
            if (!sampleState) return;
            if (category === 'bg') {
                const bgIdx = Number(itemId);
                if (!sampleState.unlockedBgs.includes(bgIdx)) sampleState.unlockedBgs.push(bgIdx);
            } else if (category === 'board') {
                const bId = itemId as BoardThemeId;
                if (!sampleState.unlockedBoardThemes.includes(bId)) sampleState.unlockedBoardThemes.push(bId);
            } else if (category === 'token') {
                const tId = itemId as TokenStyleId;
                if (!sampleState.unlockedTokens.includes(tId)) sampleState.unlockedTokens.push(tId);
            } else if (category === 'dice') {
                const dId = itemId as DiceStyleId;
                if (!sampleState.unlockedDiceStyles.includes(dId)) sampleState.unlockedDiceStyles.push(dId);
            }
            onUnlocked();
        };

        const handleWatchAdUnlock = (
            category: UnlockCategory,
            itemId: string | number,
            itemLabel: string,
            onUnlocked: () => void,
        ) => {
            if (isSample && sampleState) {
                applySampleUnlock(category, itemId, onUnlocked);
                sampleState.bannerNote = tr(lang, 'previewUnlockedMsg', { item: itemLabel });
                renderPopup(true);
                return;
            }
            showRewardedAd({
                placement: `settings_unlock_${category}`,
                title: tr(lang, 'settingsUnlockTitle', { item: itemLabel }),
                rewardLabel: tr(lang, 'settingsUnlockRewardLabel', { item: itemLabel }),
                onAdComplete: () => {
                    unlockSpecificItem(category, itemId);
                    onUnlocked();
                    multiplayerClient.showToast(tr(lang, 'settingsUnlockToast', { item: itemLabel }), 'info');
                },
                onAdError: (reason) => {
                    multiplayerClient.showToast(reason || tr(lang, 'settingsUnlockAdError'), 'warn');
                },
            });
        };

        const handleGemUnlock = (
            category: UnlockCategory,
            itemId: string | number,
            itemLabel: string,
            onUnlocked: () => void,
        ) => {
            const gemCost = getUnlockGemCost(category, itemId);
            if (isSample && sampleState) {
                if (sampleState.gems < gemCost) {
                    sampleState.bannerNote = tr(lang, 'notEnoughGemsMsg', { n: String(gemCost - sampleState.gems) });
                    renderPopup(true);
                    return;
                }
                sampleState.gems -= gemCost;
                applySampleUnlock(category, itemId, onUnlocked);
                sampleState.bannerNote = tr(lang, 'previewUnlockedMsg', { item: itemLabel });
                renderPopup(true);
                return;
            }
            const res = unlockWithStreakCurrency(category, itemId);
            if (res.ok) {
                sfx.fanfare();
                onUnlocked();
                multiplayerClient.showToast(tr(lang, 'settingsUnlockGemToast', { item: itemLabel }), 'info');
            } else {
                const curGems = prog ? prog.dailyStreak.streakCurrency : 0;
                const msg =
                    curGems < gemCost
                        ? tr(lang, 'notEnoughGemsMsg', { n: String(gemCost - curGems) })
                        : tr(lang, 'settingsUnlockNeedMoreGems');
                multiplayerClient.showToast(msg, 'warn');
            }
        };

        const createSectionCard = (
            secId: string,
            innerW: number,
            _scale: number,
            pad: number,
            buildContent: (cw: number) => {
                children: SectionBuiltChild[];
                height: number;
                charCount: number;
            },
        ): SettingsAutoPlayTarget & {
            y: number;
            width: number;
            height: number;
            staticLayer: Container;
            collectCullEntries: (secY: number, out: PixiScrollCullEntry[]) => void;
        } => {
            const cw = Math.max(120, innerW - pad * 2);
            const built = buildContent(cw);
            const totalH = pad * 2 + built.height;

            const cardC = new Container();
            cardC.label = secId;

            const staticLayer = new Container();
            const bg = new Graphics();
            bg.roundRect(0, 0, innerW, totalH, 13).fill({ color: 0x030e18, alpha: 0.84 });
            bg.roundRect(0, 0, innerW, totalH, 13).stroke({ color: 0x0297de, width: 1.1, alpha: 0.28 });
            staticLayer.addChild(bg);

            const firstChild = built.children[0];
            const firstIsHeader =
                Boolean(firstChild) &&
                !firstChild.subRows &&
                Boolean(getPixiControlId(firstChild.node)?.startsWith('header.'));
            if (firstIsHeader) {
                firstChild.node.position.set(pad, pad + firstChild.y);
                staticLayer.addChild(firstChild.node);
            }

            const contentLayer = new Container();
            contentLayer.position.set(pad, pad);
            const startIdx = firstIsHeader ? 1 : 0;
            for (let i = startIdx; i < built.children.length; i++) {
                const ch = built.children[i];
                ch.node.y = ch.y;
                contentLayer.addChild(ch.node);
            }

            const hiBorder = new Graphics();
            hiBorder.eventMode = 'none';
            let lastHi: boolean | null = null;
            const drawBg = (highlighted: boolean) => {
                if (hiBorder.destroyed || lastHi === highlighted) return;
                lastHi = highlighted;
                hiBorder.clear();
                if (highlighted) {
                    hiBorder.roundRect(0, 0, innerW, totalH, 13).stroke({
                        color: 0xffb703,
                        width: 2.4,
                        alpha: 0.98,
                    });
                }
            };

            cardC.addChild(staticLayer, contentLayer, hiBorder);

            const collectCullEntries = (secY: number, out: PixiScrollCullEntry[]) => {
                out.push({ node: staticLayer, y: secY, height: totalH });
                const baseY = secY + pad;
                for (let i = startIdx; i < built.children.length; i++) {
                    const ch = built.children[i];
                    if (ch.subRows && ch.subRows.length > 0) {
                        for (const row of ch.subRows) {
                            out.push({
                                node: row.node,
                                y: baseY + ch.y + row.y,
                                height: row.height,
                            });
                        }
                    } else {
                        out.push({
                            node: ch.node,
                            y: baseY + ch.y,
                            height: ch.height,
                        });
                    }
                }
            };

            return {
                id: secId,
                container: cardC,
                charCount: built.charCount,
                drawHighlight: drawBg,
                collectCullEntries,
                staticLayer,
                width: innerW,
                y: 0,
                height: totalH,
            };
        };

        const swNow = Math.max(1, app.screen?.width || window.innerWidth || 360);
        const shNow = Math.max(1, app.screen?.height || window.innerHeight || 640);
        const isLandscapeNow = swNow >= shNow;
        const modalMaxWidth =
            currentConfig.expandedLandscape
                ? Math.max(isLandscapeNow ? 680 : 280, Math.min(Math.floor(swNow * 0.92), Math.round(swNow * 0.72)))
                : 680;

        runWithDevUiScaleFallback(
            'pixiSettings.renderPopup',
            () => {
                popup.show({
                    icon: '⚙️',
                    title: tr(lang, 'settings'),
                    badgeText: isSample ? tr(lang, 'sampleDataBanner') : undefined,
                    badgeColor: isSample ? 0xffb703 : undefined,
                    rtl,
            wide: true,
            maxWidth: modalMaxWidth,
            minCardWidthRatio: cfg.expandedLandscape ? 0.66 : undefined,
            minCardHeightRatio: cfg.expandedLandscape ? 0.80 : undefined,
            borderColor: 0x0297de,
            titleColor: 0xf8fafc,
            backdropAlpha: 0.86,
            showCloseButton: true,
            headerAction: {
                id: staticSettingId('setting.mainMenu'),
                icon: '🏠',
                label: tr(lang, 'settingsMainMenu'),
                onClick: handleMainMenuButton,
            },
            resumeLabel: tr(lang, 'resumeAutoPlay'),
            autoPlayPaused: autoPlayHelper.mode === 'paused',
            onResumeAutoPlay: () => autoPlayHelper.resume(),
            onClose: () => {
                autoPlayHelper.stop(true);
                cfg.onClose();
            },
            onHide: () => {
                autoPlayHelper.clearTimer();
                cleanupScrollPanel();
            },
            buttons: [],
            renderBody: (ctx) => {
                const sp = createPixiScrollPanel({
                    app,
                    width: ctx.innerW,
                    height: Math.max(76, ctx.maxBodyH),
                    rtl,
                    onUserInteract: () => {
                        for (const dd of openDropdowns) {
                            if (dd.isOpen()) dd.close();
                        }
                        if (autoPlayHelper.mode === 'playing') {
                            autoPlayHelper.pauseFromUser();
                        }
                    },
                    onRequestRender: reqRender,
                });
                activeScrollPanel = sp;
                registerDevActiveScrollPanel('settings', sp);

                const cw = sp.getContentWidth();
                const s = ctx.scale;
                const gapY = Math.round(9 * s);
                const cardPad = Math.round(10 * s);
                let cursorY = 2;

                const autoTargets: SettingsAutoPlayTarget[] = [];
                const cullEntries: PixiScrollCullEntry[] = [];
                const cacheEntries: PixiScrollCacheEntry[] = [];
                const addSection = (
                    sec: SettingsAutoPlayTarget & {
                        y: number;
                        width: number;
                        height: number;
                        staticLayer: Container;
                        collectCullEntries: (secY: number, out: PixiScrollCullEntry[]) => void;
                    },
                ) => {
                    sec.y = cursorY;
                    sec.container.y = cursorY;
                    sp.content.addChild(sec.container);
                    sec.collectCullEntries(cursorY, cullEntries);
                    cacheEntries.push({
                        node: sec.staticLayer,
                        y: cursorY,
                        height: sec.height,
                        width: sec.width,
                    });
                    autoTargets.push(sec);
                    cursorY += sec.height + gapY;
                };

                // Optional Sample Feedback Banner (shown when tapping links/actions/unlocks in Sample Preview)
                if (isSample && sampleState?.bannerNote) {
                    const note = createPopupText(
                        sampleState.bannerNote,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(10.5 * s),
                            fontWeight: '800',
                            fill: 0xffb703,
                            align: 'center',
                            wordWrap: true,
                            wordWrapWidth: Math.max(100, cw - 20),
                        },
                        rtl,
                    );
                    const bh = Math.max(26, Math.ceil(note.height) + 12);
                    const bc = new Container();
                    const bg = new Graphics();
                    bg.roundRect(0, 0, cw, bh, 10).fill({ color: 0x2a1805, alpha: 0.94 });
                    bg.roundRect(0, 0, cw, bh, 10).stroke({ color: 0xffb703, width: 1.2, alpha: 0.75 });
                    note.anchor.set(0.5);
                    note.position.set(cw / 2, bh / 2);
                    bc.addChild(bg, note);
                    bc.y = cursorY;
                    sp.content.addChild(bc);
                    cullEntries.push({ node: bc, y: cursorY, height: bh });
                    cursorY += bh + gapY;
                }

                // ------------------------------------------------------------
                // Section 1: Gems, Streak & Earn Gems CTA
                // ------------------------------------------------------------
                const secGems = createSectionCard('section.gems', cw, s, cardPad, (innerW) => {
                    const btnW = Math.min(Math.round(154 * s), Math.max(96, Math.round(innerW * 0.34)));
                    const infoW = Math.max(64, innerW - btnW - Math.round(8 * s));

                    const gemsText = createPopupText(
                        `💎 ${tr(lang, 'settingsVirtualGems', { n: String(settingsView.gems) })}`,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(12 * s),
                            fontWeight: '900',
                            fill: 0xf8fafc,
                            align: rtl ? 'right' : 'left',
                            wordWrap: true,
                            wordWrapWidth: infoW,
                        },
                        rtl,
                    );
                    const streakText = createPopupText(
                        `🔥 ${tr(lang, 'settingsStreakDays', { n: String(settingsView.streak) })} • ${tr(lang, 'settingsVirtualOnly')}`,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(10 * s),
                            fontWeight: '700',
                            fill: 0xfc734d,
                            align: rtl ? 'right' : 'left',
                            wordWrap: true,
                            wordWrapWidth: infoW,
                        },
                        rtl,
                    );

                    const earnBtn = createPixiIconButton({
                        id: staticSettingId('setting.earnGems'),
                        icon: '🎯',
                        label: tr(lang, 'settingsEarnGems'),
                        variant: 'primary',
                        width: btnW,
                        minH: 40,
                        scale: s * 0.92,
                        rtl,
                        onClick: () => {
                            if (isSample && sampleState) {
                                sampleState.bannerNote = `${tr(lang, 'settingsEarnGems')} → ${tr(lang, 'dailyMissions')} (${tr(lang, 'sampleDataBanner')})`;
                                renderPopup(true);
                            } else {
                                store.openChildModal('missions');
                            }
                        },
                        requestRender: reqRender,
                    });

                    const textH = Math.ceil(gemsText.height) + 4 + Math.ceil(streakText.height);
                    const rowH = Math.max(textH, earnBtn.height);
                    const textStartY = Math.round((rowH - textH) / 2);

                    if (rtl) {
                        gemsText.anchor.set(1, 0);
                        gemsText.position.set(innerW, textStartY);
                        streakText.anchor.set(1, 0);
                        streakText.position.set(innerW, textStartY + Math.ceil(gemsText.height) + 4);
                        earnBtn.container.position.set(0, Math.round((rowH - earnBtn.height) / 2));
                    } else {
                        gemsText.anchor.set(0, 0);
                        gemsText.position.set(0, textStartY);
                        streakText.anchor.set(0, 0);
                        streakText.position.set(0, textStartY + Math.ceil(gemsText.height) + 4);
                        earnBtn.container.position.set(innerW - btnW, Math.round((rowH - earnBtn.height) / 2));
                    }

                    const rowHolder = new Container();
                    rowHolder.addChild(gemsText, streakText, earnBtn.container);

                    return {
                        children: [{ node: rowHolder, y: 0, height: rowH }],
                        height: rowH,
                        charCount: 38,
                    };
                });
                addSection(secGems);

                // ------------------------------------------------------------
                // Section 2: Board & Camera (Rotate + Tilt Slider)
                // ------------------------------------------------------------
                const secBoardCamera = createSectionCard('section.boardCamera', cw, s, cardPad, (innerW) => {
                    const hdr = createPixiSectionHeader({
                        id: 'header.boardCamera',
                        icon: '🎥',
                        title: tr(lang, 'settingsSecBoardCamera'),
                        width: innerW,
                        scale: s,
                        rtl,
                    });
                    const toggleRotate = createPixiToggle({
                        id: staticSettingId('setting.rotate'),
                        label: tr(lang, 'settingsRotateBoard'),
                        value: settingsView.rotate,
                        width: innerW,
                        scale: s,
                        rtl,
                        onChange: (next) => {
                            if (isSample && sampleState) {
                                sampleState.rotate = next;
                            } else {
                                store.patchSettings({ rotate: next });
                            }
                        },
                        requestRender: reqRender,
                    });
                    const sliderTilt = createPixiSlider({
                        id: staticSettingId('setting.tilt'),
                        app,
                        label: tr(lang, 'settingsCameraTilt'),
                        value: settingsView.tilt,
                        min: 20,
                        max: 90,
                        step: 1,
                        unitSuffix: '°',
                        minLabel: tr(lang, 'settingsTiltLowAngle'),
                        maxLabel: tr(lang, 'settingsTiltTopView'),
                        width: innerW,
                        scale: s,
                        rtl,
                        onDragStart: () => {
                            isSliderDragging = true;
                        },
                        onDragEnd: () => {
                            isSliderDragging = false;
                        },
                        onChange: (nextVal) => {
                            if (isSample && sampleState) {
                                sampleState.tilt = nextVal;
                            } else {
                                store.patchSettings({ tilt: nextVal });
                            }
                        },
                        requestRender: reqRender,
                    });

                    let sy = 0;
                    const ch: { node: Container; y: number; height: number }[] = [];
                    ch.push({ node: hdr.container, y: sy, height: hdr.height });
                    sy += hdr.height + Math.round(8 * s);
                    ch.push({ node: toggleRotate.container, y: sy, height: toggleRotate.height });
                    sy += toggleRotate.height + Math.round(8 * s);
                    ch.push({ node: sliderTilt.container, y: sy, height: sliderTilt.height });
                    sy += sliderTilt.height;

                    return { children: ch, height: sy, charCount: 48 };
                });
                addSection(secBoardCamera);

                // ------------------------------------------------------------
                // Section 3: Gameplay & Preferences (Turn Timer, Language, Capture Warning)
                // ------------------------------------------------------------
                const secGameplay = createSectionCard('section.gameplay', cw, s, cardPad, (innerW) => {
                    const hdr = createPixiSectionHeader({
                        id: 'header.gameplay',
                        icon: '⏱️',
                        title: tr(lang, 'settingsSecGameplay'),
                        width: innerW,
                        scale: s,
                        rtl,
                    });

                    const activeTimerChoice: 'off' | 60 | 90 | 120 = !settingsView.timerEnabled
                        ? 'off'
                        : settingsView.timerSec === 90
                        ? 90
                        : settingsView.timerSec === 120
                        ? 120
                        : 60;

                    const timerRight = settingsView.timerEnabled
                        ? `⏳ ${tr(lang, 'settingsTimerSec', { s: String(settingsView.timerSec) })}`
                        : `♾️ ${tr(lang, 'settingsTimerOff')}`;

                    const timerGroup = createPixiChipGroup<'off' | 60 | 90 | 120>({
                        id: staticSettingId('setting.timer'),
                        label: `⏱️ ${tr(lang, 'settingsTurnTimer')}`,
                        rightText: timerRight,
                        rightColor: 0x38bdf8,
                        columns: 4,
                        value: activeTimerChoice,
                        options: [
                            { value: 'off', label: `♾️ ${tr(lang, 'settingsTimerOff')}` },
                            { value: 60, label: tr(lang, 'settingsTimerSec', { s: '60' }) },
                            { value: 90, label: tr(lang, 'settingsTimerSec', { s: '90' }) },
                            { value: 120, label: tr(lang, 'settingsTimerSec', { s: '120' }) },
                        ],
                        width: innerW,
                        scale: s,
                        rtl,
                        onChange: (choice) => {
                            if (choice === 'off') {
                                if (isSample && sampleState) {
                                    sampleState.timerEnabled = false;
                                    renderPopup(true);
                                } else {
                                    store.patchSettings({ timerEnabled: false });
                                }
                            } else {
                                if (isSample && sampleState) {
                                    sampleState.timerEnabled = true;
                                    sampleState.timerSec = choice;
                                    renderPopup(true);
                                } else {
                                    store.patchSettings({ timerEnabled: true, timerSec: choice });
                                }
                            }
                        },
                        requestRender: reqRender,
                    });

                    const langDropdown = createPixiDropdown<string>({
                        id: staticSettingId('setting.language'),
                        app,
                        label: `🌐 ${tr(lang, 'language')}`,
                        value: settingsView.lang,
                        options: LANGUAGE_OPTIONS.map((l) => ({ value: l.code, label: l.label })),
                        width: innerW,
                        scale: s,
                        rtl,
                        overlayParent: ctx.overlayLayer,
                        onOpenChange: (isOpen) => {
                            if (isOpen) {
                                closeAllOtherDropdowns(langDropdown);
                                if (autoPlayHelper.mode === 'playing') {
                                    autoPlayHelper.pauseFromUser();
                                }
                            }
                        },
                        onChange: (nextLang) => {
                            if (isSample && sampleState) {
                                sampleState.lang = nextLang;
                                cfg.lang = nextLang;
                                renderPopup(true);
                            } else {
                                cfg.lang = nextLang;
                                updatePrefs({ language: nextLang });
                            }
                        },
                        requestRender: reqRender,
                    });
                    openDropdowns.push(langDropdown);

                    const capDropdown = createPixiDropdown<'first3' | 'always' | 'off'>({
                        id: staticSettingId('setting.captureWarning'),
                        app,
                        label: `⚠️ ${tr(lang, 'settingsCaptureWarning')}`,
                        value: settingsView.captureWarningMode,
                        options: [
                            { value: 'first3', label: tr(lang, 'settingsCapWarnFirst3') },
                            { value: 'always', label: tr(lang, 'settingsCapWarnAlways') },
                            { value: 'off', label: tr(lang, 'settingsCapWarnOff') },
                        ],
                        width: innerW,
                        scale: s,
                        rtl,
                        overlayParent: ctx.overlayLayer,
                        onOpenChange: (isOpen) => {
                            if (isOpen) {
                                closeAllOtherDropdowns(capDropdown);
                                if (autoPlayHelper.mode === 'playing') {
                                    autoPlayHelper.pauseFromUser();
                                }
                            }
                        },
                        onChange: (mode) => {
                            if (isSample && sampleState) {
                                sampleState.captureWarningMode = mode;
                            } else {
                                store.patchSettings({ captureWarningMode: mode });
                            }
                        },
                        requestRender: reqRender,
                    });
                    openDropdowns.push(capDropdown);

                    let sy = 0;
                    const ch: { node: Container; y: number; height: number }[] = [];
                    ch.push({ node: hdr.container, y: sy, height: hdr.height });
                    sy += hdr.height + Math.round(8 * s);
                    ch.push({ node: timerGroup.container, y: sy, height: timerGroup.height });
                    sy += timerGroup.height + Math.round(10 * s);
                    ch.push({ node: langDropdown.container, y: sy, height: langDropdown.height });
                    sy += langDropdown.height + Math.round(10 * s);
                    ch.push({ node: capDropdown.container, y: sy, height: capDropdown.height });
                    sy += capDropdown.height;

                    return { children: ch, height: sy, charCount: 68 };
                });
                addSection(secGameplay);

                // ------------------------------------------------------------
                // Section 4: Background Arena (17 arenas with gem & ad/free unlock)
                // ------------------------------------------------------------
                const adBtnLabel = rewardedAdsOn ? tr(lang, 'unlockAdLabel') : tr(lang, 'freeUnlockLabel');
                const secArena = createSectionCard('section.arena', cw, s, cardPad, (innerW) => {
                    const hdr = createPixiSectionHeader({
                        id: 'header.arena',
                        icon: '🖼️',
                        title: tr(lang, 'shopCatBg'),
                        rightText: `${settingsView.unlockedBgs.length}/${BG_NAMES.length}`,
                        rightColor: 0xfc734d,
                        width: innerW,
                        scale: s,
                        rtl,
                    });
                    const grid = createTwoColumnGrid({
                        width: innerW,
                        gapX: Math.round(6 * s),
                        gapY: Math.round(6 * s),
                        rtl,
                        count: BG_NAMES.length,
                        renderItem: (colW, i) => {
                            const itemLabel = tr(lang, getBgLabelKey(i));
                            const unlocked = settingsView.unlockedBgs.includes(i);
                            const sid = getArenaSettingId(i);
                            const equipBg = () => {
                                if (isSample && sampleState) {
                                    sampleState.bg = i;
                                    renderPopup(true);
                                } else {
                                    store.patchSettings({ bg: i });
                                }
                            };
                            if (unlocked) {
                                return createSelectableItemChip({
                                    id: sid,
                                    label: itemLabel,
                                    active: settingsView.bg === i,
                                    width: colW,
                                    minH: 40,
                                    scale: s,
                                    rtl,
                                    onClick: equipBg,
                                    requestRender: reqRender,
                                });
                            }
                            const gemCost = getUnlockGemCost('bg', i);
                            return createLockedItemCard({
                                id: sid,
                                label: itemLabel,
                                gemCost,
                                canAfford: settingsView.gems >= gemCost,
                                rewardedAdsOn,
                                adButtonLabel: adBtnLabel,
                                width: colW,
                                scale: s,
                                rtl,
                                onGemClick: () => handleGemUnlock('bg', i, itemLabel, equipBg),
                                onAdClick: () => handleWatchAdUnlock('bg', i, itemLabel, equipBg),
                                requestRender: reqRender,
                            });
                        },
                    });

                    let sy = 0;
                    const ch: SectionBuiltChild[] = [];
                    ch.push({ node: hdr.container, y: sy, height: hdr.height });
                    sy += hdr.height + Math.round(8 * s);
                    ch.push({ node: grid.node, y: sy, height: grid.height, subRows: grid.rows });
                    sy += grid.height;

                    return { children: ch, height: sy, charCount: 95 };
                });
                addSection(secArena);

                // ------------------------------------------------------------
                // Section 5: Board Layout (11 themes with gem & ad/free unlock)
                // ------------------------------------------------------------
                const secBoard = createSectionCard('section.board', cw, s, cardPad, (innerW) => {
                    const hdr = createPixiSectionHeader({
                        id: 'header.board',
                        icon: '🏁',
                        title: tr(lang, 'shopCatBoard'),
                        rightText: `${settingsView.unlockedBoardThemes.length}/${BOARD_THEME_LIST.length}`,
                        rightColor: 0xfc734d,
                        width: innerW,
                        scale: s,
                        rtl,
                    });
                    const grid = createTwoColumnGrid({
                        width: innerW,
                        gapX: Math.round(6 * s),
                        gapY: Math.round(6 * s),
                        rtl,
                        count: BOARD_THEME_LIST.length,
                        renderItem: (colW, idx) => {
                            const theme = BOARD_THEME_LIST[idx];
                            const itemLabel = tr(lang, getBoardLabelKey(theme.id));
                            const unlocked = settingsView.unlockedBoardThemes.includes(theme.id);
                            const sid = getBoardSettingId(theme.id);
                            const equipBoard = () => {
                                if (isSample && sampleState) {
                                    sampleState.boardTheme = theme.id;
                                    renderPopup(true);
                                } else {
                                    store.patchSettings({ boardTheme: theme.id });
                                }
                            };
                            if (unlocked) {
                                return createSelectableItemChip({
                                    id: sid,
                                    label: `${theme.icon} ${itemLabel}`,
                                    active: settingsView.boardTheme === theme.id,
                                    width: colW,
                                    minH: 40,
                                    scale: s,
                                    rtl,
                                    onClick: equipBoard,
                                    requestRender: reqRender,
                                });
                            }
                            const gemCost = getUnlockGemCost('board', theme.id);
                            return createLockedItemCard({
                                id: sid,
                                label: `${theme.icon} ${itemLabel}`,
                                gemCost,
                                canAfford: settingsView.gems >= gemCost,
                                rewardedAdsOn,
                                adButtonLabel: adBtnLabel,
                                width: colW,
                                scale: s,
                                rtl,
                                onGemClick: () => handleGemUnlock('board', theme.id, itemLabel, equipBoard),
                                onAdClick: () => handleWatchAdUnlock('board', theme.id, itemLabel, equipBoard),
                                requestRender: reqRender,
                            });
                        },
                    });

                    let sy = 0;
                    const ch: SectionBuiltChild[] = [];
                    ch.push({ node: hdr.container, y: sy, height: hdr.height });
                    sy += hdr.height + Math.round(8 * s);
                    ch.push({ node: grid.node, y: sy, height: grid.height, subRows: grid.rows });
                    sy += grid.height;

                    return { children: ch, height: sy, charCount: 82 };
                });
                addSection(secBoard);

                // ------------------------------------------------------------
                // Section 6: Token Style (Portrait Preview, Preview SFX, Classic, Tabs, Guardians, Champions + Gender, Animals)
                // ------------------------------------------------------------
                const tokenSecY = cursorY;
                const secTokens = createSectionCard('section.tokens', cw, s, cardPad, (innerW) => {
                    const previewSize = Math.min(Math.round(44 * s), Math.max(32, Math.round(innerW * 0.22)));
                    const previewBtnW = Math.min(Math.round(132 * s), Math.max(82, Math.round(innerW * 0.34)));
                    const titleMaxW = Math.max(64, innerW - previewSize - previewBtnW - Math.round(14 * s));

                    const miniPortrait = createTokenMiniPreviewSprite({
                        size: previewSize,
                        tokenStyle: settingsView.tokenStyle,
                        gender: settingsView.humanGenderMode,
                        isVisible: () => !destroyed && popup.isVisible(),
                        isInViewport: () => !destroyed && sp.isBoundsVisible(tokenSecY + cardPad, previewSize, 48),
                        subscribeViewport: sp.onViewportChange,
                        requestRender: reqRender,
                        cleanupBag,
                    });

                    const tokHeaderTxt = createPopupText(
                        `🎭 ${tr(lang, 'shopCatToken')} (${settingsView.unlockedTokens.length}/${TOKEN_STYLE_LIST.length})`,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(12 * s),
                            fontWeight: '900',
                            fill: 0x38bdf8,
                            align: rtl ? 'right' : 'left',
                            wordWrap: true,
                            wordWrapWidth: titleMaxW,
                        },
                        rtl,
                    );

                    const previewBtn = createPixiIconButton({
                        id: staticSettingId('setting.tokenPreviewBtn'),
                        icon: '🔊',
                        label: tr(lang, 'previewBtn'),
                        variant: 'accent',
                        width: previewBtnW,
                        minH: 36,
                        scale: s * 0.88,
                        rtl,
                        onClick: () => {
                            const seat = previewSeat % 4;
                            previewSeat = (previewSeat + 1) % 4;
                            if (!isSample) {
                                sfx.playTokenPreviewSfx(settingsView.tokenStyle, seat, settingsView.humanGenderMode);
                            } else if (sampleState) {
                                const curLabel = tr(lang, getTokenLabelKey(settingsView.tokenStyle));
                                sampleState.bannerNote = `🔊 ${tr(lang, 'previewBtn')}: ${curLabel}`;
                                renderPopup(true);
                            }
                        },
                        requestRender: reqRender,
                    });

                    const topRowH = Math.max(previewSize, Math.ceil(tokHeaderTxt.height), previewBtn.height);
                    const topRowC = new Container();
                    if (rtl) {
                        miniPortrait.position.set(innerW - previewSize, Math.round((topRowH - previewSize) / 2));
                        tokHeaderTxt.anchor.set(1, 0.5);
                        tokHeaderTxt.position.set(innerW - previewSize - Math.round(8 * s), topRowH / 2);
                        previewBtn.container.position.set(0, Math.round((topRowH - previewBtn.height) / 2));
                    } else {
                        miniPortrait.position.set(0, Math.round((topRowH - previewSize) / 2));
                        tokHeaderTxt.anchor.set(0, 0.5);
                        tokHeaderTxt.position.set(previewSize + Math.round(8 * s), topRowH / 2);
                        previewBtn.container.position.set(innerW - previewBtnW, Math.round((topRowH - previewBtn.height) / 2));
                    }
                    topRowC.addChild(miniPortrait, tokHeaderTxt, previewBtn.container);

                    const classicTokens = TOKEN_STYLE_LIST.filter((t) => t.category === 'classic');
                    const marvelTokens = TOKEN_STYLE_LIST.filter((t) => t.category === 'marvel');
                    const humanTokens = TOKEN_STYLE_LIST.filter((t) => t.category === 'human');
                    const animalTokens = TOKEN_STYLE_LIST.filter((t) => t.category === 'animal');

                    let sy = 0;
                    const ch: SectionBuiltChild[] = [];
                    ch.push({ node: topRowC, y: sy, height: topRowH });
                    sy += topRowH + Math.round(8 * s);

                    for (const tk of classicTokens) {
                        const tkLabel = tr(lang, getTokenLabelKey(tk.id));
                        const chip = createSelectableItemChip({
                            id: getTokenSettingId(tk.id),
                            label: `${tk.icon} ${tkLabel}`,
                            active: settingsView.tokenStyle === tk.id,
                            width: innerW,
                            minH: 40,
                            scale: s,
                            rtl,
                            onClick: () => {
                                if (isSample && sampleState) {
                                    sampleState.tokenStyle = tk.id;
                                    renderPopup(true);
                                } else {
                                    store.patchSettings({ tokenStyle: tk.id });
                                }
                            },
                            requestRender: reqRender,
                        });
                        ch.push({ node: chip.node, y: sy, height: chip.height });
                        sy += chip.height + Math.round(8 * s);
                    }

                    const tabGroup = createPixiChipGroup<TokenCategoryTab>({
                        id: staticSettingId('setting.tokenTab'),
                        columns: 4,
                        value: settingsView.tokenCategoryTab,
                        options: [
                            { value: 'all', label: tr(lang, 'shopSubAll') },
                            { value: 'marvel', label: `🛡️ ${tr(lang, 'shopSubGuardians')}` },
                            { value: 'human', label: `🧍 ${tr(lang, 'shopSubChampions')}` },
                            { value: 'animal', label: `🐾 ${tr(lang, 'shopSubAnimals')}` },
                        ],
                        width: innerW,
                        scale: s * 0.92,
                        rtl,
                        onChange: (nextTab) => {
                            if (isSample && sampleState) {
                                sampleState.tokenCategoryTab = nextTab;
                            } else {
                                liveTokenCategoryTab = nextTab;
                            }
                            renderPopup(true);
                        },
                        requestRender: reqRender,
                    });
                    ch.push({ node: tabGroup.container, y: sy, height: tabGroup.height });
                    sy += tabGroup.height;

                    const renderTokenCategoryGrid = (
                        list: typeof TOKEN_STYLE_LIST,
                        amberLocked: boolean,
                    ) =>
                        createTwoColumnGrid({
                            width: innerW,
                            gapX: Math.round(6 * s),
                            gapY: Math.round(6 * s),
                            rtl,
                            count: list.length,
                            renderItem: (colW, idx) => {
                                const tk = list[idx];
                                const tkLabel = tr(lang, getTokenLabelKey(tk.id));
                                const unlocked = settingsView.unlockedTokens.includes(tk.id);
                                const sid = getTokenSettingId(tk.id);
                                const equipToken = () => {
                                    if (isSample && sampleState) {
                                        sampleState.tokenStyle = tk.id;
                                        renderPopup(true);
                                    } else {
                                        store.patchSettings({ tokenStyle: tk.id });
                                        ensureThemeMusicForTokenStyle(tk.id);
                                    }
                                };
                                if (unlocked) {
                                    return createSelectableItemChip({
                                        id: sid,
                                        label: `${tk.icon} ${tkLabel}`,
                                        active: settingsView.tokenStyle === tk.id,
                                        width: colW,
                                        minH: 40,
                                        scale: s,
                                        rtl,
                                        onClick: equipToken,
                                        requestRender: reqRender,
                                    });
                                }
                                const gemCost = getUnlockGemCost('token', tk.id);
                                return createLockedItemCard({
                                    id: sid,
                                    label: `${tk.icon} ${tkLabel}`,
                                    gemCost,
                                    canAfford: settingsView.gems >= gemCost,
                                    rewardedAdsOn,
                                    adButtonLabel: adBtnLabel,
                                    amberBorder: amberLocked,
                                    width: colW,
                                    scale: s,
                                    rtl,
                                    onGemClick: () => handleGemUnlock('token', tk.id, tkLabel, equipToken),
                                    onAdClick: () => handleWatchAdUnlock('token', tk.id, tkLabel, equipToken),
                                    requestRender: reqRender,
                                });
                            },
                        });

                    if (settingsView.tokenCategoryTab === 'all' || settingsView.tokenCategoryTab === 'marvel') {
                        sy += Math.round(9 * s);
                        const gLbl = createPopupText(
                            tr(lang, 'settingsTokenGuardiansGroup'),
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10.8 * s),
                                fontWeight: '800',
                                fill: 0xfc734d,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: innerW,
                            },
                            rtl,
                        );
                        gLbl.anchor.set(rtl ? 1 : 0, 0);
                        gLbl.position.set(rtl ? innerW : 0, 0);
                        const gLblH = Math.ceil(gLbl.height);
                        ch.push({ node: gLbl, y: sy, height: gLblH });
                        sy += gLblH + Math.round(5 * s);

                        const mGrid = renderTokenCategoryGrid(marvelTokens, true);
                        ch.push({ node: mGrid.node, y: sy, height: mGrid.height, subRows: mGrid.rows });
                        sy += mGrid.height;
                    }

                    if (settingsView.tokenCategoryTab === 'all' || settingsView.tokenCategoryTab === 'human') {
                        sy += Math.round(10 * s);
                        const champStyleGroup = createPixiChipGroup<HumanGenderMode>({
                            id: staticSettingId('setting.championStyle'),
                            label: tr(lang, 'championStyleLabel'),
                            columns: 3,
                            value: settingsView.humanGenderMode,
                            options: [
                                { value: 'auto', label: tr(lang, 'styleAuto') },
                                { value: 'girl', label: tr(lang, 'styleGirl') },
                                { value: 'boy', label: tr(lang, 'styleBoy') },
                            ],
                            width: innerW,
                            scale: s * 0.92,
                            rtl,
                            onChange: (nextGender) => {
                                if (isSample && sampleState) {
                                    sampleState.humanGenderMode = nextGender;
                                    renderPopup(true);
                                } else {
                                    store.patchSettings({ humanGenderMode: nextGender });
                                }
                            },
                            requestRender: reqRender,
                        });
                        ch.push({ node: champStyleGroup.container, y: sy, height: champStyleGroup.height });
                        sy += champStyleGroup.height + Math.round(8 * s);

                        const hLbl = createPopupText(
                            tr(lang, 'settingsTokenChampionsGroup'),
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10.8 * s),
                                fontWeight: '800',
                                fill: 0xcbd5e1,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: innerW,
                            },
                            rtl,
                        );
                        hLbl.anchor.set(rtl ? 1 : 0, 0);
                        hLbl.position.set(rtl ? innerW : 0, 0);
                        const hLblH = Math.ceil(hLbl.height);
                        ch.push({ node: hLbl, y: sy, height: hLblH });
                        sy += hLblH + Math.round(5 * s);

                        const hGrid = renderTokenCategoryGrid(humanTokens, false);
                        ch.push({ node: hGrid.node, y: sy, height: hGrid.height, subRows: hGrid.rows });
                        sy += hGrid.height;
                    }

                    if (settingsView.tokenCategoryTab === 'all' || settingsView.tokenCategoryTab === 'animal') {
                        sy += Math.round(10 * s);
                        const aLbl = createPopupText(
                            tr(lang, 'settingsTokenAnimalsGroup'),
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10.8 * s),
                                fontWeight: '800',
                                fill: 0xcbd5e1,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: innerW,
                            },
                            rtl,
                        );
                        aLbl.anchor.set(rtl ? 1 : 0, 0);
                        aLbl.position.set(rtl ? innerW : 0, 0);
                        const aLblH = Math.ceil(aLbl.height);
                        ch.push({ node: aLbl, y: sy, height: aLblH });
                        sy += aLblH + Math.round(5 * s);

                        const aGrid = renderTokenCategoryGrid(animalTokens, false);
                        ch.push({ node: aGrid.node, y: sy, height: aGrid.height, subRows: aGrid.rows });
                        sy += aGrid.height;
                    }

                    return { children: ch, height: sy, charCount: 118 };
                });
                addSection(secTokens);

                // ------------------------------------------------------------
                // Section 7: Dice Layout / Skins (10 styles with gem & ad/free unlock)
                // ------------------------------------------------------------
                const secDice = createSectionCard('section.dice', cw, s, cardPad, (innerW) => {
                    const hdr = createPixiSectionHeader({
                        id: 'header.dice',
                        icon: '🎲',
                        title: tr(lang, 'shopCatDice'),
                        rightText: `${settingsView.unlockedDiceStyles.length}/${DICE_STYLE_LIST.length}`,
                        rightColor: 0xfc734d,
                        width: innerW,
                        scale: s,
                        rtl,
                    });
                    const grid = createTwoColumnGrid({
                        width: innerW,
                        gapX: Math.round(6 * s),
                        gapY: Math.round(6 * s),
                        rtl,
                        count: DICE_STYLE_LIST.length,
                        renderItem: (colW, idx) => {
                            const ds = DICE_STYLE_LIST[idx];
                            const dsLabel = tr(lang, getDiceLabelKey(ds.id));
                            const unlocked = settingsView.unlockedDiceStyles.includes(ds.id);
                            const sid = getDiceSettingId(ds.id);
                            const equipDice = () => {
                                if (isSample && sampleState) {
                                    sampleState.diceStyle = ds.id;
                                    renderPopup(true);
                                } else {
                                    store.patchSettings({ diceStyle: ds.id });
                                }
                            };
                            if (unlocked) {
                                return createSelectableItemChip({
                                    id: sid,
                                    label: `🎲 ${dsLabel}`,
                                    active: settingsView.diceStyle === ds.id,
                                    width: colW,
                                    minH: 40,
                                    scale: s,
                                    rtl,
                                    onClick: equipDice,
                                    requestRender: reqRender,
                                });
                            }
                            const gemCost = getUnlockGemCost('dice', ds.id);
                            return createLockedItemCard({
                                id: sid,
                                label: dsLabel,
                                gemCost,
                                canAfford: settingsView.gems >= gemCost,
                                rewardedAdsOn,
                                adButtonLabel: adBtnLabel,
                                amberBorder: true,
                                width: colW,
                                scale: s,
                                rtl,
                                onGemClick: () => handleGemUnlock('dice', ds.id, dsLabel, equipDice),
                                onAdClick: () => handleWatchAdUnlock('dice', ds.id, dsLabel, equipDice),
                                requestRender: reqRender,
                            });
                        },
                    });

                    let sy = 0;
                    const ch: SectionBuiltChild[] = [];
                    ch.push({ node: hdr.container, y: sy, height: hdr.height });
                    sy += hdr.height + Math.round(8 * s);
                    ch.push({ node: grid.node, y: sy, height: grid.height, subRows: grid.rows });
                    sy += grid.height;

                    return { children: ch, height: sy, charCount: 80 };
                });
                addSection(secDice);

                // ------------------------------------------------------------
                // Section 8: Music & Soundtracks (shared with Pixi Music Picker)
                // ------------------------------------------------------------
                const secMusic = createSectionCard('section.music', cw, s, cardPad, (innerW) =>
                    buildPixiMusicControls({
                        innerW,
                        scale: s,
                        rtl,
                        includeHeader: true,
                        view: {
                            lang,
                            music: settingsView.music,
                            bgmTrack: settingsView.bgmTrack,
                            songName: settingsView.songName,
                        },
                        isSample,
                        onToggleMusic: (next) => {
                            if (isSample && sampleState) {
                                sampleState.music = next;
                                renderPopup(true);
                            } else {
                                setMusicOn(next);
                            }
                        },
                        onSelectTrack: (trackId, trackLabel) => {
                            if (isSample && sampleState) {
                                sampleState.bgmTrack = trackId;
                                sampleState.songName = null;
                                sampleState.music = true;
                                sampleState.bannerNote = tr(lang, 'settingsSampleTrackToast', { item: trackLabel });
                                renderPopup(true);
                            } else {
                                setBgmTrack(trackId);
                            }
                        },
                        onChooseFile: (f) => setSong(f),
                        onChooseSampleFile: () => {
                            if (!sampleState) return;
                            const sampleLabel = tr(lang, 'settingsMusicSampleFile');
                            sampleState.songName = sampleLabel;
                            sampleState.music = true;
                            sampleState.bannerNote = tr(lang, 'settingsSampleTrackToast', { item: sampleLabel });
                            renderPopup(true);
                        },
                        onRemoveFile: () => {
                            if (isSample && sampleState) {
                                sampleState.songName = null;
                                renderPopup(true);
                            } else {
                                clearSong();
                            }
                        },
                        requestRender: reqRender,
                        cleanupBag,
                    }),
                );
                addSection(secMusic);

                // ------------------------------------------------------------
                // Section 9: Audio & AI Voice
                // ------------------------------------------------------------
                const secAudio = createSectionCard('section.audio', cw, s, cardPad, (innerW) => {
                    const hdr = createPixiSectionHeader({
                        id: 'header.audio',
                        icon: '🔊',
                        title: tr(lang, 'settingsSecAudio'),
                        width: innerW,
                        scale: s,
                        rtl,
                    });
                    const toggleSound = createPixiToggle({
                        id: staticSettingId('setting.sound'),
                        label: `🔊 ${tr(lang, 'settingsSoundEffects')}`,
                        value: settingsView.sound,
                        width: innerW,
                        scale: s,
                        rtl,
                        onChange: (next) => {
                            if (isSample && sampleState) {
                                sampleState.sound = next;
                            } else {
                                store.patchSettings({ sound: next });
                            }
                        },
                        requestRender: reqRender,
                    });
                    const toggleAiVoice = createPixiToggle({
                        id: staticSettingId('setting.aiMute'),
                        label: `🎙️ ${tr(lang, 'settingsAiTalking')}`,
                        value: !settingsView.aiMute,
                        width: innerW,
                        scale: s,
                        rtl,
                        onChange: (next) => {
                            if (isSample && sampleState) {
                                sampleState.aiMute = !next;
                            } else {
                                store.patchSettings({ aiMute: !next });
                                if (!next) sfx.stopSpeech();
                            }
                        },
                        requestRender: reqRender,
                    });

                    let sy = 0;
                    const ch: { node: Container; y: number; height: number }[] = [];
                    ch.push({ node: hdr.container, y: sy, height: hdr.height });
                    sy += hdr.height + Math.round(8 * s);
                    ch.push({ node: toggleSound.container, y: sy, height: toggleSound.height });
                    sy += toggleSound.height + Math.round(8 * s);
                    ch.push({ node: toggleAiVoice.container, y: sy, height: toggleAiVoice.height });
                    sy += toggleAiVoice.height;

                    return { children: ch, height: sy, charCount: 44 };
                });
                addSection(secAudio);

                // ------------------------------------------------------------
                // Section 10: Microphone (Connect / Re-test Mic + iframe Open in New Tab)
                // ------------------------------------------------------------
                const secMic = createSectionCard('section.mic', cw, s, cardPad, (innerW) => {
                    const hdr = createPixiSectionHeader({
                        id: 'header.mic',
                        icon: '🎤',
                        title: tr(lang, 'settingsSecMic'),
                        width: innerW,
                        scale: s,
                        rtl,
                    });

                    const isGranted = settingsView.micPermission === 'granted';
                    const isChecking = settingsView.micPermission === 'checking';
                    const isUnsupported = settingsView.micPermission === 'unsupported';
                    const isDenied = settingsView.micPermission === 'denied';

                    const statusLine = isGranted
                        ? `✓ ${tr(lang, 'settingsMicConnected')}${settingsView.micDeviceLabel ? `: ${settingsView.micDeviceLabel}` : ''}`
                        : isChecking
                        ? `⏳ ${tr(lang, 'settingsMicRequesting')}`
                        : isDenied
                        ? `⚠️ ${tr(lang, 'settingsMicBlocked')}`
                        : isUnsupported
                        ? `⚠️ ${tr(lang, 'settingsMicUnavailable')}`
                        : `🔔 ${tr(lang, 'settingsMicNeeded')}`;

                    const statusColor = isGranted ? 0x00ff66 : isDenied ? 0xff8866 : 0xfc734d;

                    const btnW = Math.min(Math.round(142 * s), Math.max(106, Math.round(innerW * 0.36)));
                    const statusMaxW = Math.max(96, innerW - btnW - Math.round(10 * s));

                    const statusTxt = createPopupText(
                        statusLine,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(11.5 * s),
                            fontWeight: '800',
                            fill: statusColor,
                            align: rtl ? 'right' : 'left',
                            wordWrap: true,
                            wordWrapWidth: statusMaxW,
                        },
                        rtl,
                    );

                    const micBtn = createPixiIconButton({
                        id: staticSettingId('setting.mic'),
                        icon: isGranted ? '🔄' : '🎤',
                        label: isChecking
                            ? tr(lang, 'settingsMicChecking')
                            : isGranted
                            ? tr(lang, 'settingsMicRetest')
                            : tr(lang, 'settingsMicConnect'),
                        variant: isGranted ? 'success' : 'secondary',
                        width: btnW,
                        minH: 40,
                        disabled: isChecking || isUnsupported,
                        scale: s * 0.9,
                        rtl,
                        onClick: () => {
                            if (isSample && sampleState) {
                                sampleState.micPermission = isGranted ? 'prompt' : 'granted';
                                sampleState.micDeviceLabel =
                                    sampleState.micPermission === 'granted' ? 'Built-in Mic (Sample)' : null;
                                sampleState.micError = null;
                                renderPopup(true);
                            } else {
                                void requestMicrophonePermission();
                            }
                        },
                        requestRender: reqRender,
                    });

                    const topRowH = Math.max(Math.ceil(statusTxt.height), micBtn.height);
                    const topRowC = new Container();
                    if (rtl) {
                        statusTxt.anchor.set(1, 0.5);
                        statusTxt.position.set(innerW, topRowH / 2);
                        micBtn.container.position.set(0, Math.round((topRowH - micBtn.height) / 2));
                    } else {
                        statusTxt.anchor.set(0, 0.5);
                        statusTxt.position.set(0, topRowH / 2);
                        micBtn.container.position.set(innerW - btnW, Math.round((topRowH - micBtn.height) / 2));
                    }
                    topRowC.addChild(statusTxt, micBtn.container);

                    let sy = 0;
                    const ch: { node: Container; y: number; height: number }[] = [];
                    ch.push({ node: hdr.container, y: sy, height: hdr.height });
                    sy += hdr.height + Math.round(8 * s);
                    ch.push({ node: topRowC, y: sy, height: topRowH });
                    sy += topRowH;

                    if (settingsView.micError) {
                        sy += Math.round(7 * s);
                        const errTxt = createPopupText(
                            settingsView.micError,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10 * s),
                                fontWeight: '600',
                                fill: 0xfc734d,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: innerW,
                                lineHeight: Math.round(14 * s),
                            },
                            rtl,
                        );
                        errTxt.anchor.set(rtl ? 1 : 0, 0);
                        errTxt.x = rtl ? innerW : 0;
                        const eh = Math.ceil(errTxt.height);
                        ch.push({ node: errTxt, y: sy, height: eh });
                        sy += eh;
                    }

                    if (isDenied && (isInsideIframe() || isSample)) {
                        sy += Math.round(7 * s);
                        const newTabBtn = createPixiIconButton({
                            id: staticSettingId('setting.micNewTab'),
                            icon: '↗',
                            label: tr(lang, 'settingsMicOpenNewTab'),
                            variant: 'secondary',
                            width: innerW,
                            minH: 38,
                            scale: s * 0.9,
                            rtl,
                            onClick: () => {
                                if (isSample && sampleState) {
                                    sampleState.bannerNote = `${tr(lang, 'settingsMicOpenNewTab')} (${tr(lang, 'sampleDataBanner')})`;
                                    renderPopup(true);
                                } else {
                                    openCurrentAppInNewTab();
                                }
                            },
                            requestRender: reqRender,
                        });
                        ch.push({ node: newTabBtn.container, y: sy, height: newTabBtn.height });
                        sy += newTabBtn.height;
                    }

                    return { children: ch, height: sy, charCount: 50 };
                });
                addSection(secMic);

                // ------------------------------------------------------------
                // Section 11: Guides, Stats & Safety Links
                // ------------------------------------------------------------
                const secLinks = createSectionCard('section.links', cw, s, cardPad, (innerW) => {
                    const hdr = createPixiSectionHeader({
                        id: 'header.links',
                        icon: '🧭',
                        title: tr(lang, 'settingsSecLinks'),
                        width: innerW,
                        scale: s,
                        rtl,
                    });

                    const btnHowTo = createPixiIconButton({
                        id: staticSettingId('setting.howto'),
                        icon: '📖',
                        label: tr(lang, 'how'),
                        variant: 'secondary',
                        width: innerW,
                        minH: 42,
                        scale: s,
                        rtl,
                        onClick: () => {
                            if (isSample && sampleState) {
                                sampleState.bannerNote = `${tr(lang, 'how')} (${tr(lang, 'sampleDataBanner')})`;
                                renderPopup(true);
                            } else {
                                store.openChildModal('howto');
                            }
                        },
                        requestRender: reqRender,
                    });

                    const btnHistory = createPixiIconButton({
                        id: staticSettingId('setting.history'),
                        icon: '📊',
                        label: tr(lang, 'settingsHistoryLink'),
                        variant: 'secondary',
                        width: innerW,
                        minH: 42,
                        scale: s,
                        rtl,
                        onClick: () => {
                            if (isSample && sampleState) {
                                sampleState.bannerNote = `${tr(lang, 'settingsHistoryLink')} (${tr(lang, 'sampleDataBanner')})`;
                                renderPopup(true);
                            } else {
                                store.openChildModal('history');
                            }
                        },
                        requestRender: reqRender,
                    });

                    const btnPrivacy = createPixiIconButton({
                        id: staticSettingId('setting.privacy'),
                        icon: '🛡️',
                        label: tr(lang, 'settingsPrivacyLink'),
                        variant: 'secondary',
                        width: innerW,
                        minH: 42,
                        scale: s,
                        rtl,
                        onClick: () => {
                            if (isSample && sampleState) {
                                sampleState.bannerNote = `${tr(lang, 'settingsPrivacyLink')} (${tr(lang, 'sampleDataBanner')})`;
                                renderPopup(true);
                            } else {
                                store.openChildModal('privacy');
                            }
                        },
                        requestRender: reqRender,
                    });

                    let sy = 0;
                    const ch: { node: Container; y: number; height: number }[] = [];
                    ch.push({ node: hdr.container, y: sy, height: hdr.height });
                    sy += hdr.height + Math.round(8 * s);
                    ch.push({ node: btnHowTo.container, y: sy, height: btnHowTo.height });
                    sy += btnHowTo.height + Math.round(7 * s);
                    ch.push({ node: btnHistory.container, y: sy, height: btnHistory.height });
                    sy += btnHistory.height + Math.round(7 * s);
                    ch.push({ node: btnPrivacy.container, y: sy, height: btnPrivacy.height });
                    sy += btnPrivacy.height;

                    return { children: ch, height: sy, charCount: 64 };
                });
                addSection(secLinks);

                // ------------------------------------------------------------
                // Section 12: Clear Data / Reset Storage (Keep AI vs Delete All)
                // ------------------------------------------------------------
                const secData = createSectionCard('section.data', cw, s, cardPad, (innerW) => {
                    const hdr = createPixiSectionHeader({
                        id: 'header.data',
                        icon: '💾',
                        title: tr(lang, 'settingsSecData'),
                        titleColor: 0xff8866,
                        width: innerW,
                        scale: s,
                        rtl,
                    });

                    let sy = 0;
                    const ch: { node: Container; y: number; height: number }[] = [];
                    ch.push({ node: hdr.container, y: sy, height: hdr.height });
                    sy += hdr.height + Math.round(8 * s);

                    const runClear = (deleteAiProfile: boolean) => {
                        if (isSample && sampleState) {
                            sampleState.clearPromptOpen = false;
                            if (deleteAiProfile) {
                                sampleState.aiLevel = 1;
                                sampleState.clearFeedback = {
                                    kind: 'reset',
                                    text: tr(lang, 'settingsClearFeedbackReset'),
                                };
                            } else {
                                sampleState.clearFeedback = {
                                    kind: 'kept',
                                    text: tr(lang, 'settingsClearFeedbackKept'),
                                };
                            }
                            renderPopup(true);
                            return;
                        }

                        clearDeviceStorageSafely({ deleteAiProfile });
                        clearMatchHistory();
                        resetProgressionForTest();
                        store.resetSettingsToDefault();
                        clearPromptOpen = false;
                        const curLang = store.get().settings.lang || 'en';
                        if (deleteAiProfile) {
                            clearFeedback = {
                                kind: 'reset',
                                text: tr(curLang, 'settingsClearFeedbackReset'),
                            };
                        } else {
                            clearFeedback = {
                                kind: 'kept',
                                text: tr(curLang, 'settingsClearFeedbackKept'),
                            };
                        }
                        renderPopup(true);
                    };

                    if (!settingsView.promptOpen) {
                        const clearBtn = createPixiIconButton({
                            id: staticSettingId('setting.clearData'),
                            icon: '🗑️',
                            label: tr(lang, 'settingsClearDataBtn'),
                            variant: 'danger',
                            width: innerW,
                            minH: 42,
                            scale: s,
                            rtl,
                            onClick: () => {
                                if (isSample && sampleState) {
                                    sampleState.clearFeedback = null;
                                    sampleState.clearPromptOpen = true;
                                } else {
                                    clearFeedback = null;
                                    clearPromptOpen = true;
                                }
                                renderPopup(true);
                            },
                            requestRender: reqRender,
                        });
                        ch.push({ node: clearBtn.container, y: sy, height: clearBtn.height });
                        sy += clearBtn.height;
                    } else {
                        const boxPad = Math.round(10 * s);
                        const boxInnerW = Math.max(110, innerW - boxPad * 2);

                        const warnTitle = createPopupText(
                            `⚠️ ${tr(lang, 'settingsClearAiTitle')}`,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(12 * s),
                                fontWeight: '900',
                                fill: 0xffb703,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: boxInnerW,
                            },
                            rtl,
                        );
                        const warnBody = createPopupText(
                            tr(lang, 'settingsClearAiBody', {
                                level: String(settingsView.aiLevel),
                            }),
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10.5 * s),
                                fontWeight: '600',
                                fill: 0xe2e8f0,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: boxInnerW,
                                lineHeight: Math.round(15 * s),
                            },
                            rtl,
                        );

                        const keepBtn = createPixiIconButton({
                            id: staticSettingId('setting.clearKeepAi'),
                            icon: '🛡️',
                            label: tr(lang, 'settingsClearKeepAiBtn'),
                            variant: 'success',
                            width: boxInnerW,
                            minH: 40,
                            scale: s * 0.94,
                            rtl,
                            onClick: () => runClear(false),
                            requestRender: reqRender,
                        });
                        const delAllBtn = createPixiIconButton({
                            id: staticSettingId('setting.clearDeleteAll'),
                            icon: '🗑️',
                            label: tr(lang, 'settingsClearDeleteAllBtn'),
                            variant: 'danger',
                            width: boxInnerW,
                            minH: 40,
                            scale: s * 0.94,
                            rtl,
                            onClick: () => runClear(true),
                            requestRender: reqRender,
                        });
                        const cancelBtn = createPixiIconButton({
                            id: staticSettingId('setting.clearCancel'),
                            label: tr(lang, 'settingsClearCancelBtn'),
                            variant: 'secondary',
                            width: boxInnerW,
                            minH: 38,
                            scale: s * 0.94,
                            rtl,
                            onClick: () => {
                                if (isSample && sampleState) {
                                    sampleState.clearPromptOpen = false;
                                } else {
                                    clearPromptOpen = false;
                                }
                                renderPopup(true);
                            },
                            requestRender: reqRender,
                        });

                        let by = boxPad;
                        warnTitle.anchor.set(rtl ? 1 : 0, 0);
                        warnTitle.position.set(rtl ? innerW - boxPad : boxPad, by);
                        by += Math.ceil(warnTitle.height) + 6;

                        warnBody.anchor.set(rtl ? 1 : 0, 0);
                        warnBody.position.set(rtl ? innerW - boxPad : boxPad, by);
                        by += Math.ceil(warnBody.height) + 10;

                        keepBtn.container.position.set(boxPad, by);
                        by += keepBtn.height + 6;
                        delAllBtn.container.position.set(boxPad, by);
                        by += delAllBtn.height + 6;
                        cancelBtn.container.position.set(boxPad, by);
                        by += cancelBtn.height + boxPad;

                        const boxC = new Container();
                        const boxBg = new Graphics();
                        boxBg.roundRect(0, 0, innerW, by, 10).fill({ color: 0x02070a, alpha: 0.98 });
                        boxBg.roundRect(0, 0, innerW, by, 10).stroke({ color: 0xffb703, width: 1.5, alpha: 0.72 });
                        boxC.addChild(
                            boxBg,
                            warnTitle,
                            warnBody,
                            keepBtn.container,
                            delAllBtn.container,
                            cancelBtn.container,
                        );

                        ch.push({ node: boxC, y: sy, height: by });
                        sy += by;
                    }

                    if (settingsView.feedback) {
                        sy += Math.round(8 * s);
                        const isKept = settingsView.feedback.kind === 'kept';
                        const fbText = createPopupText(
                            settingsView.feedback.text,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10.5 * s),
                                fontWeight: '700',
                                fill: isKept ? 0x00ff66 : 0xffb703,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: Math.max(96, innerW - 20),
                                lineHeight: Math.round(14.5 * s),
                            },
                            rtl,
                        );
                        const fbH = Math.max(34, Math.ceil(fbText.height) + 14);
                        const fbC = new Container();
                        const fbBg = new Graphics();
                        fbBg.roundRect(0, 0, innerW, fbH, 9).fill({
                            color: isKept ? 0x06291a : 0x2a1805,
                            alpha: 0.94,
                        });
                        fbBg.roundRect(0, 0, innerW, fbH, 9).stroke({
                            color: isKept ? 0x00ff66 : 0xffb703,
                            width: 1.2,
                            alpha: 0.65,
                        });
                        fbText.anchor.set(rtl ? 1 : 0, 0.5);
                        fbText.position.set(rtl ? innerW - 10 : 10, fbH / 2);
                        fbC.addChild(fbBg, fbText);

                        ch.push({ node: fbC, y: sy, height: fbH });
                        sy += fbH;
                    }

                    return { children: ch, height: sy, charCount: 54 };
                });
                addSection(secData);

                // ------------------------------------------------------------
                // Section 13 (in-match / sample): Exit to Main Menu
                // ------------------------------------------------------------
                if (settingsView.inMatch) {
                    const secExit = createSectionCard('section.exit', cw, s, cardPad, (innerW) => {
                        const exitBtn = createPixiIconButton({
                            id: staticSettingId('setting.exitMenu'),
                            icon: rtl ? '→' : '←',
                            label: tr(lang, 'settingsExitToMenu'),
                            variant: 'danger',
                            width: innerW,
                            minH: 42,
                            scale: s,
                            rtl,
                            onClick: handleExitToMainMenu,
                            requestRender: reqRender,
                        });
                        return {
                            children: [{ node: exitBtn.container, y: 0, height: exitBtn.height }],
                            height: exitBtn.height,
                            charCount: 30,
                        };
                    });
                    addSection(secExit);
                }

                sectionIds = autoTargets.map((t) => t.id);

                sp.setContentHeight(cursorY + 4);
                sp.setItems(autoTargets.map((t) => t.container));
                autoPlayHelper.setItems(autoTargets);
                if (savedScrollY > 0) {
                    sp.scrollTo(savedScrollY, 0);
                }
                sp.registerCullNodes(cullEntries);
                sp.registerCacheableNodes(cacheEntries);

                markParentRenderGroupDirty(sp.container);
                return {
                    node: sp.container,
                    height: sp.getViewportHeight(),
                };
            },
        });
                reqRender();
            },
            { language: lang },
        );
    };

    const ensureSubscriptions = (sampleMode: boolean) => {
        unsubStore();
        unsubProg();
        unsubAi();
        unsubAds();
        if (sampleMode) {
            unsubStore = () => {};
            unsubProg = () => {};
            unsubAi = () => {};
            unsubAds = () => {};
            return;
        }
        let prevKey = '';
        const makeStoreKey = () => {
            const st = store.get();
            return [
                st.settings.lang,
                st.settings.rotate,
                st.settings.tilt,
                st.settings.timerEnabled,
                st.settings.timerSec,
                st.settings.captureWarningMode,
                st.settings.sound,
                st.settings.aiMute,
                st.settings.bg,
                st.settings.boardTheme,
                st.settings.tokenStyle,
                st.settings.humanGenderMode,
                st.settings.diceStyle,
                st.settings.music,
                st.settings.bgmTrack,
                st.settings.songName || '',
                st.micPermission,
                st.micDeviceLabel || '',
                st.micError || '',
                st.phase,
            ].join('|');
        };
        prevKey = makeStoreKey();
        unsubStore = store.subscribe(() => {
            if (destroyed || !popup.isVisible() || !currentConfig || currentConfig.sampleMode) return;
            const nextKey = makeStoreKey();
            if (nextKey === prevKey) return;
            prevKey = nextKey;
            if (isSliderDragging) return;
            currentConfig.lang = store.get().settings.lang || 'en';
            renderPopup(true);
        });
        unsubProg = subscribeProgression(() => {
            if (!destroyed && popup.isVisible() && currentConfig && !currentConfig.sampleMode) {
                renderPopup(true);
            }
        });
        unsubAi = subscribeAdaptiveAiProfile(() => {
            if (!destroyed && popup.isVisible() && currentConfig && !currentConfig.sampleMode) {
                renderPopup(true);
            }
        });
        unsubAds = subscribeAdService(() => {
            if (!destroyed && popup.isVisible() && currentConfig && !currentConfig.sampleMode) {
                renderPopup(true);
            }
        });
    };

    const computeNodeScreenRect = (node: Container, strictViewportClip: boolean): PixiControlRect | null => {
        if (!hasVisibleAncestorChain(node)) return null;
        const lb = node.getLocalBounds();
        const localX = Number.isFinite(lb.x) ? lb.x : 0;
        const localY = Number.isFinite(lb.y) ? lb.y : 0;
        const localW = Math.max(12, Number.isFinite(lb.width) && lb.width > 0 ? lb.width : 120);
        const localH = Math.max(12, Number.isFinite(lb.height) && lb.height > 0 ? lb.height : 36);
        const rootStop = app.stage ?? popup.container;
        let gx = localX;
        let gy = localY;
        let sx = 1;
        let sy = 1;
        let cur: Container | null = node;
        while (cur) {
            const csx = cur.scale?.x ?? 1;
            const csy = cur.scale?.y ?? 1;
            gx = gx * csx + (cur.x ?? 0);
            gy = gy * csy + (cur.y ?? 0);
            sx *= csx;
            sy *= csy;
            if (cur === rootStop) break;
            cur = (cur.parent as Container | null) ?? null;
        }
        let x = gx;
        let y = gy;
        let w = localW * Math.abs(sx);
        let h = localH * Math.abs(sy);

        const sp = activeScrollPanel;
        if (sp && sp.container && !sp.container.destroyed) {
            let insideSp = false;
            let p: Container | null = node;
            while (p) {
                if (p === sp.content) {
                    insideSp = true;
                    break;
                }
                p = (p.parent as Container | null) ?? null;
            }
            if (insideSp) {
                let vpX = 0;
                let vpY = 0;
                let vpSx = 1;
                let vpSy = 1;
                let sCur: Container | null = sp.container;
                while (sCur) {
                    const csx = sCur.scale?.x ?? 1;
                    const csy = sCur.scale?.y ?? 1;
                    vpX = vpX * csx + (sCur.x ?? 0);
                    vpY = vpY * csy + (sCur.y ?? 0);
                    vpSx *= csx;
                    vpSy *= csy;
                    if (sCur === rootStop) break;
                    sCur = (sCur.parent as Container | null) ?? null;
                }
                const vpW = sp.getContentWidth() * Math.abs(vpSx);
                const vpH = sp.getViewportHeight() * Math.abs(vpSy);
                const clLeft = Math.max(x, vpX);
                const clTop = Math.max(y, vpY);
                const clRight = Math.min(
                    x + w,
                    vpX +
                        Math.max(
                            vpW,
                            sp.container.hitArea ? (sp.container.hitArea as Rectangle).width * Math.abs(vpSx) : w,
                        ),
                );
                const clBottom = Math.min(y + h, vpY + vpH);
                if (clRight > clLeft + 4 && clBottom > clTop + 4) {
                    x = clLeft;
                    y = clTop;
                    w = clRight - clLeft;
                    h = clBottom - clTop;
                } else if (strictViewportClip) {
                    return null;
                }
            }
        }
        return { x, y, width: w, height: h };
    };

    return {
        container: popup.container,
        show(config: PixiInfoModalShowConfig) {
            if (destroyed) return;
            currentConfig = { ...config };
            clearPromptOpen = false;
            clearFeedback = null;
            liveTokenCategoryTab = 'all';
            isSliderDragging = false;
            if (config.sampleMode) {
                sampleState = createInitialSampleState(config.lang || 'en');
            } else {
                sampleState = null;
                void preloadRewardedAd('settings_unlock_dice');
            }
            ensureSubscriptions(Boolean(config.sampleMode));
            renderPopup(false);
            if (config.autoPlay) {
                autoPlayHelper.start(true, config.autoPlaySpeed || 'normal');
            } else {
                autoPlayHelper.stop(false);
            }
        },
        hide() {
            autoPlayHelper.stop(false);
            unsubStore();
            unsubProg();
            unsubAi();
            unsubAds();
            unsubStore = () => {};
            unsubProg = () => {};
            unsubAi = () => {};
            unsubAds = () => {};
            cleanupScrollPanel();
            currentConfig = null;
            sampleState = null;
            popup.hide();
        },
        resize() {
            if (destroyed || !popup.isVisible() || !currentConfig) return;
            renderPopup(true);
        },
        setLang(nextLang: string) {
            if (destroyed || !currentConfig) return;
            if (currentConfig.sampleMode && sampleState) {
                if (sampleState.lang === nextLang && popup.isVisible()) return;
                sampleState.lang = nextLang;
                currentConfig.lang = nextLang;
            } else {
                if (currentConfig.lang === nextLang && popup.isVisible()) return;
                currentConfig.lang = nextLang;
            }
            if (popup.isVisible()) renderPopup(true);
        },
        scrollToItem(index: number, duration = 420, align: 'top' | 'center' | 'nearest' = 'center') {
            if (destroyed || !activeScrollPanel) return;
            activeScrollPanel.scrollToItem(index, duration, align, 'ease');
        },
        getSectionIds() {
            return sectionIds.slice();
        },
        scrollToControlById(id: string, durationMs = 320, onArrived?: () => void) {
            if (destroyed || !popup.isVisible()) {
                onArrived?.();
                return false;
            }
            const sp = activeScrollPanel;
            const node = findPixiControlById(popup.container, id);
            if (!node || node.destroyed) {
                onArrived?.();
                return false;
            }
            if (!sp || !sp.content || sp.content.destroyed) {
                onArrived?.();
                return true;
            }
            let arrived = false;
            let safetyTimer = 0;
            const finishOnce = () => {
                if (arrived) return;
                arrived = true;
                if (safetyTimer) {
                    window.clearTimeout(safetyTimer);
                    safetyTimer = 0;
                }
                onArrived?.();
            };
            let relY = 0;
            let cur: Container | null = node;
            let underContent = false;
            while (cur) {
                if (cur === sp.content) {
                    underContent = true;
                    break;
                }
                relY += cur.y ?? 0;
                cur = (cur.parent as Container | null) ?? null;
            }
            if (!underContent) {
                if (sp.getScrollY() > 2 && id === 'setting.mainMenu') {
                    const dur = Math.min(200, Math.max(0, durationMs));
                    safetyTimer = window.setTimeout(() => {
                        try { sp.scrollTo(0, 0); } catch {}
                        finishOnce();
                    }, Math.max(450, dur + 350));
                    sp.scrollTo(0, dur, 'ease', finishOnce);
                } else {
                    finishOnce();
                }
                return true;
            }
            const lb = node.getLocalBounds();
            const ctrlTop = relY + (Number.isFinite(lb.y) ? lb.y : 0);
            const ctrlH = Math.max(18, Number.isFinite(lb.height) && lb.height > 0 ? lb.height : 40);
            const vh = Math.max(40, sp.getViewportHeight());
            const maxY = Math.max(0, sp.getMaxScrollY());
            const rawTarget = ctrlTop - (vh - ctrlH) / 2;
            const targetY = Math.max(0, Math.min(maxY, Math.round(rawTarget)));
            if (Math.abs(targetY - sp.getScrollY()) <= 2 || durationMs <= 0) {
                sp.scrollTo(targetY, 0);
                finishOnce();
            } else {
                safetyTimer = window.setTimeout(() => {
                    try { sp.scrollTo(targetY, 0); } catch {}
                    finishOnce();
                }, Math.max(500, durationMs + 400));
                sp.scrollTo(targetY, durationMs, 'ease', finishOnce);
            }
            return true;
        },
        getControlBounds(id: string) {
            if (destroyed || !popup.isVisible()) return null;
            const node = findPixiControlById(popup.container, id);
            if (!node || node.destroyed) return null;
            return computeNodeScreenRect(node, false);
        },
        getSiblingControlBounds(excludeId?: string) {
            if (destroyed || !popup.isVisible()) return [];
            const rects: PixiControlRect[] = [];
            const excludedNode = excludeId ? findPixiControlById(popup.container, excludeId) : null;
            const walk = (node: Container) => {
                if (!node || node.destroyed || !node.visible) return;
                if (excludedNode && node === excludedNode) return;
                const cid = getPixiControlId(node);
                if (cid && cid !== excludeId && cid.startsWith('setting.')) {
                    const rect = computeNodeScreenRect(node, true);
                    if (rect) rects.push(rect);
                    return;
                }
                for (const child of node.children) {
                    if (child instanceof Container) {
                        walk(child);
                    }
                }
            };
            walk(popup.container);
            return rects;
        },
        getScrollY() {
            return activeScrollPanel ? activeScrollPanel.getScrollY() : 0;
        },
        setSampleConditionalState(patch: PixiSampleConditionalPatch) {
            if (destroyed || !currentConfig?.sampleMode || !sampleState) return;
            let changed = false;
            if (typeof patch.micDenied === 'boolean') {
                const targetMic: MicPermissionState = patch.micDenied ? 'denied' : 'prompt';
                if (sampleState.micPermission !== targetMic) {
                    sampleState.micPermission = targetMic;
                    changed = true;
                }
            }
            if (patch.songName !== undefined && sampleState.songName !== patch.songName) {
                sampleState.songName = patch.songName;
                changed = true;
            }
            if (typeof patch.clearPromptOpen === 'boolean' && sampleState.clearPromptOpen !== patch.clearPromptOpen) {
                sampleState.clearPromptOpen = patch.clearPromptOpen;
                changed = true;
            }
            if (patch.tokenCategoryTab && sampleState.tokenCategoryTab !== patch.tokenCategoryTab) {
                sampleState.tokenCategoryTab = patch.tokenCategoryTab;
                changed = true;
            }
            if (changed && popup.isVisible()) {
                renderPopup(true);
            }
        },
        setAutoPlay(enabled: boolean, speed?: PixiAutoPlaySpeed) {
            if (destroyed) return;
            autoPlayHelper.start(enabled, speed);
        },
        setAutoPlaySpeed(speed: PixiAutoPlaySpeed) {
            if (destroyed) return;
            autoPlayHelper.setSpeed(speed);
        },
        resumeAutoPlay() {
            if (destroyed) return;
            autoPlayHelper.resume();
        },
        getAutoPlayMode() {
            return autoPlayHelper.mode;
        },
        isVisible() {
            return popup.isVisible();
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            autoPlayHelper.stop(false);
            unsubStore();
            unsubProg();
            unsubAi();
            unsubAds();
            cleanupScrollPanel();
            currentConfig = null;
            sampleState = null;
            popup.destroy();
            safeDestroyPixiChild(popup.container, { children: true });
        },
    };
}

export function createPixiMusicPopup(
    app: Application,
    parentLayer: Container,
): PixiInfoModalController {
    const popup: PixiPopupController = createPixiPopup(app, parentLayer);
    let currentConfig: PixiInfoModalShowConfig | null = null;
    let activeScrollPanel: PixiScrollPanelController | null = null;
    let savedScrollY = 0;
    let sampleState: MusicSampleState | null = null;
    const cleanupBag = new Set<() => void>();
    let unsubStore = () => {};
    let destroyed = false;

    const cleanupScrollPanel = () => {
        for (const fn of Array.from(cleanupBag)) {
            try {
                fn();
            } catch {}
        }
        cleanupBag.clear();
        if (activeScrollPanel) {
            try {
                activeScrollPanel.destroy();
            } catch {}
            activeScrollPanel = null;
        }
    };

    const renderPopup = (preserveScroll = false) => {
        if (destroyed || !currentConfig) return;
        const cfg = currentConfig;
        runWithDevUiScaleFallback(
            'pixiMusic.renderPopup',
            () => {
        const isSample = Boolean(cfg.sampleMode);
        const snap = store.get();
        const lang = isSample && sampleState ? sampleState.lang : snap.settings.lang || cfg.lang || 'en';
        const rtl = isRtlLang(lang);
        const view: SharedMusicView =
            isSample && sampleState
                ? {
                      lang: sampleState.lang,
                      music: sampleState.music,
                      bgmTrack: sampleState.bgmTrack,
                      songName: sampleState.songName,
                  }
                : {
                      lang,
                      music: snap.settings.music,
                      bgmTrack: snap.settings.bgmTrack || DEFAULT_BGM_TRACK,
                      songName: snap.settings.songName,
                  };

        savedScrollY = preserveScroll && activeScrollPanel ? activeScrollPanel.getScrollY() : 0;
        cleanupScrollPanel();

        const reqRender = () => {
            if (!destroyed) scheduleSafePixiRender(app);
        };

        popup.show({
            icon: '🎵',
            title: tr(lang, 'musicTitle'),
            badgeText: isSample ? tr(lang, 'sampleDataBanner') : undefined,
            badgeColor: isSample ? 0xffb703 : undefined,
            rtl,
            wide: false,
            maxWidth: 520,
            borderColor: 0x0297de,
            titleColor: 0xf8fafc,
            backdropAlpha: 0.86,
            showCloseButton: true,
            onClose: () => cfg.onClose(),
            onHide: () => cleanupScrollPanel(),
            buttons: [
                {
                    id: 'close',
                    label: tr(lang, 'close'),
                    variant: 'primary',
                    onClick: () => cfg.onClose(),
                },
            ],
            renderBody: (ctx) => {
                const sp = createPixiScrollPanel({
                    app,
                    width: ctx.innerW,
                    height: Math.max(76, ctx.maxBodyH),
                    rtl,
                    onRequestRender: reqRender,
                });
                activeScrollPanel = sp;
                const cw = sp.getContentWidth();
                const s = ctx.scale;
                let cy = 2;

                const musicCullEntries: PixiScrollCullEntry[] = [];
                if (isSample && sampleState?.bannerNote) {
                    const note = createPopupText(
                        sampleState.bannerNote,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(10.5 * s),
                            fontWeight: '800',
                            fill: 0xffb703,
                            align: 'center',
                            wordWrap: true,
                            wordWrapWidth: Math.max(96, cw - 18),
                        },
                        rtl,
                    );
                    const bh = Math.max(26, Math.ceil(note.height) + 12);
                    const bc = new Container();
                    const bg = new Graphics();
                    bg.roundRect(0, 0, cw, bh, 10).fill({ color: 0x2a1805, alpha: 0.94 });
                    bg.roundRect(0, 0, cw, bh, 10).stroke({ color: 0xffb703, width: 1.2, alpha: 0.75 });
                    note.anchor.set(0.5);
                    note.position.set(cw / 2, bh / 2);
                    bc.addChild(bg, note);
                    bc.y = cy;
                    sp.content.addChild(bc);
                    musicCullEntries.push({ node: bc, y: cy, height: bh });
                    cy += bh + Math.round(8 * s);
                }

                const built = buildPixiMusicControls({
                    innerW: cw,
                    scale: s,
                    rtl,
                    includeHeader: false,
                    view,
                    isSample,
                    onToggleMusic: (next) => {
                        if (isSample && sampleState) {
                            sampleState.music = next;
                            renderPopup(true);
                        } else {
                            setMusicOn(next);
                        }
                    },
                    onSelectTrack: (trackId, trackLabel) => {
                        if (isSample && sampleState) {
                            sampleState.bgmTrack = trackId;
                            sampleState.songName = null;
                            sampleState.music = true;
                            sampleState.bannerNote = tr(lang, 'settingsSampleTrackToast', { item: trackLabel });
                            renderPopup(true);
                        } else {
                            setBgmTrack(trackId);
                        }
                    },
                    onChooseFile: (f) => setSong(f),
                    onChooseSampleFile: () => {
                        if (!sampleState) return;
                        const sampleLabel = tr(lang, 'settingsMusicSampleFile');
                        sampleState.songName = sampleLabel;
                        sampleState.music = true;
                        sampleState.bannerNote = tr(lang, 'settingsSampleTrackToast', { item: sampleLabel });
                        renderPopup(true);
                    },
                    onRemoveFile: () => {
                        if (isSample && sampleState) {
                            sampleState.songName = null;
                            renderPopup(true);
                        } else {
                            clearSong();
                        }
                    },
                    requestRender: reqRender,
                    cleanupBag,
                });

                const card = new Container();
                card.position.set(0, cy);
                for (const ch of built.children) {
                    ch.node.y = ch.y;
                    card.addChild(ch.node);
                    if (ch.subRows && ch.subRows.length > 0) {
                        for (const row of ch.subRows) {
                            musicCullEntries.push({
                                node: row.node,
                                y: cy + ch.y + row.y,
                                height: row.height,
                            });
                        }
                    } else {
                        musicCullEntries.push({
                            node: ch.node,
                            y: cy + ch.y,
                            height: ch.height,
                        });
                    }
                }
                sp.content.addChild(card);
                sp.setContentHeight(cy + built.height + 6);
                sp.registerCullNodes(musicCullEntries);

                if (savedScrollY > 0) {
                    sp.scrollTo(savedScrollY, 0);
                }
                markParentRenderGroupDirty(sp.container);
                return {
                    node: sp.container,
                    height: sp.getViewportHeight(),
                };
            },
        });
        reqRender();
            },
            { stepId: 'music', language: currentConfig?.lang },
        );
    };

    const ensureStoreSub = (sampleMode: boolean) => {
        unsubStore();
        if (sampleMode) {
            unsubStore = () => {};
            return;
        }
        const makeKey = () => {
            const st = store.get();
            return [st.settings.lang, st.settings.music, st.settings.bgmTrack, st.settings.songName || ''].join('|');
        };
        let prevKey = makeKey();
        unsubStore = store.subscribe(() => {
            if (destroyed || !popup.isVisible() || !currentConfig || currentConfig.sampleMode) return;
            const nextKey = makeKey();
            if (nextKey === prevKey) return;
            prevKey = nextKey;
            currentConfig.lang = store.get().settings.lang || 'en';
            renderPopup(true);
        });
    };

    return {
        container: popup.container,
        show(config: PixiInfoModalShowConfig) {
            if (destroyed) return;
            currentConfig = { ...config };
            if (config.sampleMode) {
                sampleState = {
                    lang: config.lang || 'en',
                    music: true,
                    bgmTrack: DEFAULT_BGM_TRACK,
                    songName: null,
                    bannerNote: null,
                };
            } else {
                sampleState = null;
            }
            ensureStoreSub(Boolean(config.sampleMode));
            renderPopup(false);
        },
        hide() {
            unsubStore();
            unsubStore = () => {};
            cleanupScrollPanel();
            currentConfig = null;
            sampleState = null;
            popup.hide();
        },
        resize() {
            if (destroyed || !popup.isVisible() || !currentConfig) return;
            renderPopup(true);
        },
        setLang(nextLang: string) {
            if (destroyed || !currentConfig) return;
            if (currentConfig.sampleMode && sampleState) {
                if (sampleState.lang === nextLang && popup.isVisible()) return;
                sampleState.lang = nextLang;
                currentConfig.lang = nextLang;
            } else {
                if (currentConfig.lang === nextLang && popup.isVisible()) return;
                currentConfig.lang = nextLang;
            }
            if (popup.isVisible()) renderPopup(true);
        },
        setAutoPlay() {},
        setAutoPlaySpeed() {},
        resumeAutoPlay() {},
        getAutoPlayMode() {
            return 'off';
        },
        isVisible() {
            return popup.isVisible();
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            unsubStore();
            cleanupScrollPanel();
            currentConfig = null;
            sampleState = null;
            popup.destroy();
            safeDestroyPixiChild(popup.container, { children: true });
        },
    };
}
