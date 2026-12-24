import { Container, Graphics, Rectangle, Text, type Application } from 'pixi.js';
import { BG_NAMES } from './draw';
import {
    PIXI_AUTO_SPEED_FACTOR,
    POPUP_FONT_FAMILY,
    POPUP_MONO_FAMILY,
    computeAutoPlayReadMs,
    createPopupText,
    createPixiPopup,
    createPixiScrollPanel,
    getButtonPalette,
    type PixiAutoPlaySpeed,
    type PixiPopupButtonVariant,
    type PixiPopupController,
    type PixiScrollCacheEntry,
    type PixiScrollCullEntry,
    type PixiScrollPanelController,
} from './pixiPopup';
import {
    markParentRenderGroupDirty,
    safeDestroyPixiChild,
    scheduleSafePixiRender,
} from './pixiApp';
import { runWithDevUiScaleFallback } from './devDiagnostics';
import { PRIVACY_POLICY_SECTIONS } from './privacyPolicyData';
import { COLORS } from './rules';
import * as sfx from './sfx';
import { ensureThemeMusicForTokenStyle } from './music';
import { BOARD_THEME_LIST, DICE_STYLE_LIST, resolveBoardTheme, type BoardThemeId, type DiceStyleId } from './themes';
import {
    TOKEN_STYLE_LIST,
    normalizeTokenStyleId,
    type HumanGenderMode,
    type TokenStyleId,
} from './tokens';
import { isRtlLang, tr } from '../i18n';
import { getTranslatedMissionTitle } from '../ui/infoModalsI18n';
import { formatMatchDuration } from '../ui/PostGameSummary';
import { store } from '../state/store';
import {
    clearMatchHistory,
    computeMatchHistorySummary,
    loadMatchHistory,
    subscribeMatchHistory,
    type MatchHistoryRecord,
} from '../state/matchHistory';
import { isRewardedAdsEnabled, preloadRewardedAd, showRewardedAd } from '../sdk/adService';
import {
    BONUS_PROGRESS_GOAL,
    DAILY_CHEST_BASE_GEMS,
    areAllDailyMissionsComplete,
    claimDailyMissionChest,
    ensureDailyMissionsCurrent,
    getEffectiveStreakCount,
    getLocalDateKey,
    getMsUntilLocalMidnight,
    getPreviousLocalDateKey,
    getUnlockGemCost,
    getProgression,
    subscribeProgression,
    unlockSpecificItem,
    unlockWithStreakCurrency,
    type DailyChestClaimResult,
    type ProgressionState,
    type UnlockCategory,
} from '../sdk/progression';
import { buildSampleMatchHistory, buildSampleProgression } from '../dev/devModalSampleData';

export type PixiInfoAutoPlayMode = 'off' | 'playing' | 'paused';

export interface PixiInfoModalShowConfig {
    lang: string;
    sampleMode?: boolean;
    autoPlay?: boolean;
    autoPlaySpeed?: PixiAutoPlaySpeed;
    /** When true in landscape, expands Settings width to >= 60% of canvas width for Coach Tour readability. */
    expandedLandscape?: boolean;
    onClose: () => void;
    onAutoPlayChange?: (mode: PixiInfoAutoPlayMode) => void;
}

export interface PixiInfoModalController {
    readonly container: Container;
    show(config: PixiInfoModalShowConfig): void;
    hide(): void;
    resize(): void;
    setLang(nextLang: string): void;
    setAutoPlay(enabled: boolean, speed?: PixiAutoPlaySpeed): void;
    setAutoPlaySpeed(speed: PixiAutoPlaySpeed): void;
    resumeAutoPlay(): void;
    getAutoPlayMode(): PixiInfoAutoPlayMode;
    isVisible(): boolean;
    destroy(): void;
}

interface AutoPlayItemTarget {
    container: Container;
    charCount: number;
    drawHighlight?: (active: boolean) => void;
}

function hexNumToCss(n: number): number {
    return typeof n === 'number' && Number.isFinite(n) ? n : 0x38bdf8;
}

function formatHistoryDateEn(ts: number): string {
    try {
        return new Date(ts).toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return 'Recent';
    }
}

function formatMidnightTimer(ms: number): string {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

function createInteractiveChip(opts: {
    label: string;
    w: number;
    h?: number;
    fontSize: number;
    rtl: boolean;
    active?: boolean;
    disabled?: boolean;
    fill?: number;
    hoverFill?: number;
    border?: number;
    textColor?: number;
    activeFill?: number;
    activeBorder?: number;
    activeTextColor?: number;
    radius?: number;
    onClick: () => void;
    requestRender: () => void;
}): Container {
    const {
        label,
        w,
        fontSize,
        rtl,
        active = false,
        disabled = false,
        fill = 0x081f30,
        hoverFill = 0x0f3450,
        border = 0x0297de,
        textColor = 0xf8fafc,
        activeFill = 0x0297de,
        activeBorder = 0x38bdf8,
        activeTextColor = 0x02070a,
        radius = 10,
        onClick,
        requestRender,
    } = opts;

    const padX = Math.max(6, Math.round(fontSize * 0.65));
    const txt = createPopupText(
        label,
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize,
            fontWeight: active ? '900' : '800',
            fill: active ? activeTextColor : textColor,
            align: 'center',
            wordWrap: true,
            wordWrapWidth: Math.max(36, w - padX * 2),
        },
        rtl,
    );
    txt.anchor.set(0.5);
    txt.eventMode = 'none';

    const h = Math.max(opts.h ?? 30, Math.ceil(txt.height) + 10);
    const c = new Container();
    c.eventMode = 'static';
    c.cursor = disabled ? 'not-allowed' : 'pointer';
    c.alpha = disabled ? 0.52 : 1;
    c.hitArea = new Rectangle(0, 0, w, h);

    const bg = new Graphics();
    let lastChipKey = '';
    const draw = (hover: boolean, press: boolean) => {
        if (bg.destroyed) return;
        const key = `${hover ? 1 : 0}|${press ? 1 : 0}`;
        if (key === lastChipKey) return;
        lastChipKey = key;
        bg.clear();
        const curFill = active
            ? activeFill
            : press
            ? fill
            : hover && !disabled
            ? hoverFill
            : fill;
        const curBorder = active ? activeBorder : border;
        bg.roundRect(0, 0, w, h, radius).fill({
            color: curFill,
            alpha: active ? 0.96 : hover && !disabled ? 0.96 : 0.88,
        });
        bg.roundRect(0, 0, w, h, radius).stroke({
            color: curBorder,
            width: active ? 1.8 : 1.2,
            alpha: active ? 0.98 : 0.5,
        });
    };
    draw(false, false);

    txt.position.set(w / 2, h / 2);
    c.addChild(bg, txt);

    if (!disabled) {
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
            draw(false, false);
            onClick();
        });
    } else {
        c.on('pointerdown', (e) => e.stopPropagation());
        c.on('pointertap', (e) => e.stopPropagation());
    }

    return c;
}

function createActionButtonBox(opts: {
    label: string;
    w: number;
    minH?: number;
    fontSize: number;
    rtl: boolean;
    variant: PixiPopupButtonVariant | 'success' | 'muted';
    disabled?: boolean;
    onClick: () => void;
    requestRender: () => void;
}): Container {
    const pal =
        opts.variant === 'success'
            ? {
                  fill: 0x06291a,
                  hoverFill: 0x0a3d27,
                  pressFill: 0x041d12,
                  border: 0x00ff66,
                  text: 0x00ff66,
              }
            : opts.variant === 'muted'
            ? {
                  fill: 0x05121d,
                  hoverFill: 0x05121d,
                  pressFill: 0x05121d,
                  border: 0x0297de,
                  text: 0x94a3b8,
              }
            : getButtonPalette(opts.variant);

    const padX = Math.max(8, Math.round(opts.fontSize * 0.7));
    const txt = createPopupText(
        opts.label,
        {
            fontFamily: POPUP_FONT_FAMILY,
            fontSize: opts.fontSize,
            fontWeight: '900',
            fill: pal.text,
            align: 'center',
            wordWrap: true,
            wordWrapWidth: Math.max(60, opts.w - padX * 2),
        },
        opts.rtl,
    );
    txt.anchor.set(0.5);
    txt.eventMode = 'none';

    const h = Math.max(opts.minH ?? 38, Math.ceil(txt.height) + 14);
    const c = new Container();
    c.eventMode = 'static';
    c.cursor = opts.disabled ? 'not-allowed' : 'pointer';
    c.alpha = opts.disabled ? 0.65 : 1;
    c.hitArea = new Rectangle(0, 0, opts.w, h);

    const bg = new Graphics();
    let lastBoxKey = '';
    const draw = (fillColor: number, hiAlpha: number) => {
        if (bg.destroyed) return;
        const key = `${fillColor}|${hiAlpha}`;
        if (key === lastBoxKey) return;
        lastBoxKey = key;
        bg.clear();
        bg.roundRect(0, 0, opts.w, h, 12).fill({ color: fillColor, alpha: 0.96 });
        bg.roundRect(0, 0, opts.w, h, 12).stroke({
            color: pal.border,
            width: opts.variant === 'muted' ? 1.2 : 1.8,
            alpha: opts.variant === 'muted' ? 0.32 : 0.9,
        });
        if (hiAlpha > 0) {
            bg.roundRect(4, 2, Math.max(8, opts.w - 8), Math.max(4, h * 0.34), 8).fill({
                color: 0xffffff,
                alpha: hiAlpha,
            });
        }
    };
    draw(pal.fill, opts.variant === 'muted' ? 0 : 0.1);

    txt.position.set(opts.w / 2, h / 2);
    c.addChild(bg, txt);

    if (!opts.disabled) {
        c.on('pointerover', () => {
            draw(pal.hoverFill, 0.16);
            opts.requestRender();
        });
        c.on('pointerout', () => {
            draw(pal.fill, 0.1);
            opts.requestRender();
        });
        c.on('pointerdown', (e) => {
            e.stopPropagation();
            draw(pal.pressFill, 0.05);
            opts.requestRender();
        });
        c.on('pointerup', (e) => {
            e.stopPropagation();
            draw(pal.hoverFill, 0.14);
            opts.requestRender();
        });
        c.on('pointerupoutside', () => {
            draw(pal.fill, 0.1);
            opts.requestRender();
        });
        c.on('pointertap', (e) => {
            e.stopPropagation();
            draw(pal.fill, 0.1);
            opts.onClick();
        });
    } else {
        c.on('pointerdown', (e) => e.stopPropagation());
        c.on('pointertap', (e) => e.stopPropagation());
    }

    return c;
}

class AutoPlaySequenceHelper {
    mode: PixiInfoAutoPlayMode = 'off';
    speed: PixiAutoPlaySpeed = 'normal';
    resumeIdx = 0;
    highlightedIdx: number | null = null;
    private timer: number | null = null;
    private items: AutoPlayItemTarget[] = [];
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

    setItems(items: AutoPlayItemTarget[]) {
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
                it.drawHighlight?.(false);
            } else {
                const isAct = idx === activeIdx;
                it.container.alpha = isAct ? 1 : 0.42;
                it.drawHighlight?.(isAct);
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
            sp.scrollToItem(safeIdx, scrollDur, safeIdx === 0 ? 'top' : 'center', 'ease');
        }

        const readMs = computeAutoPlayReadMs(this.items[safeIdx]?.charCount ?? 40, this.speed);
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

// ============================================================================
// 1. CASUAL MATCH HISTORY & STATS (Pixi)
// ============================================================================
export function createPixiMatchHistoryPopup(
    app: Application,
    parentLayer: Container,
): PixiInfoModalController {
    type HistoryFilter = 'all' | 'wins' | 'losses' | 'online';

    const popup: PixiPopupController = createPixiPopup(app, parentLayer);
    let currentConfig: PixiInfoModalShowConfig | null = null;
    let activeScrollPanel: PixiScrollPanelController | null = null;
    let savedScrollY = 0;
    let filter: HistoryFilter = 'all';
    let expandedId: string | null = null;
    let confirmClear = false;
    let sampleRecords: MatchHistoryRecord[] = [];
    let unsubHistory: () => void = () => {};
    let destroyed = false;

    const cleanupScrollPanel = () => {
        if (activeScrollPanel) {
            try {
                savedScrollY = activeScrollPanel.getScrollY();
            } catch {}
            activeScrollPanel.destroy();
            activeScrollPanel = null;
        }
    };

    const requestRender = () => {
        if (destroyed) return;
        scheduleSafePixiRender(app);
    };

    const autoHelper = new AutoPlaySequenceHelper({
        getScrollPanel: () => activeScrollPanel,
        onPauseUiRefresh: () => renderPopup(true),
        onModeChange: (m) => currentConfig?.onAutoPlayChange?.(m),
        isActiveVisible: () => !destroyed && popup.isVisible(),
        requestRender,
    });

    const getRecords = (): MatchHistoryRecord[] =>
        currentConfig?.sampleMode ? sampleRecords : loadMatchHistory();

    const handleClose = () => {
        const onClose = currentConfig?.onClose;
        hide();
        onClose?.();
    };

    const renderPopup = (preserveScroll: boolean) => {
        if (destroyed || !currentConfig) return;
        const cfg = currentConfig;
        const lang = cfg.lang || 'en';
        const rtl = isRtlLang(lang);
        if (!preserveScroll) {
            savedScrollY = 0;
        }

        const records = getRecords();
        const summary = computeMatchHistorySummary(records);
        const filtered = records.filter((r) => {
            if (filter === 'wins') return r.won;
            if (filter === 'losses') return !r.won;
            if (filter === 'online') return r.isOnline;
            return true;
        });

        runWithDevUiScaleFallback(
            'pixiMatchHistory.renderPopup',
            () => {
                popup.show({
                    icon: '📊',
                    title: tr(lang, 'historyTitle'),
                    rtl,
            wide: true,
            showCloseButton: true,
            onClose: handleClose,
            borderColor: 0x0297de,
            titleColor: 0xf8fafc,
            backdropAlpha: 0.86,
            autoPlayPaused: autoHelper.mode === 'paused',
            resumeLabel: tr(lang, 'resumeAutoPlay'),
            onResumeAutoPlay: () => autoHelper.resume(),
            onHide: () => {
                cleanupScrollPanel();
            },
            buttons: [
                {
                    id: 'close',
                    label: tr(lang, 'closeBtn'),
                    variant: 'secondary',
                    onClick: handleClose,
                },
            ],
            renderBody: ({ innerW, maxBodyH, scale, compactLandscape }) => {
                if (activeScrollPanel) {
                    savedScrollY = preserveScroll ? activeScrollPanel.getScrollY() : 0;
                    activeScrollPanel.destroy();
                    activeScrollPanel = null;
                }

                const bodyC = new Container();
                let cy = 0;

                // A. CASUAL Banner (+ optional Sample banner)
                const bannerBg = new Graphics();
                const bannerPadX = Math.round(10 * scale);
                const bannerPadY = Math.round(7 * scale);
                const casualBadgeText = createPopupText(
                    'CASUAL',
                    {
                        fontFamily: POPUP_FONT_FAMILY,
                        fontSize: Math.round(9.5 * scale),
                        fontWeight: '900',
                        fill: 0xf8fafc,
                        align: 'center',
                    },
                    false,
                );
                const casualBadgeW = Math.ceil(casualBadgeText.width) + 12;
                const casualBadgeH = Math.max(18, Math.ceil(casualBadgeText.height) + 6);
                const bannerTitleText = createPopupText(
                    tr(lang, 'historyCasualHeader'),
                    {
                        fontFamily: POPUP_FONT_FAMILY,
                        fontSize: Math.round(10.5 * scale),
                        fontWeight: '900',
                        fill: 0x38bdf8,
                        align: rtl ? 'right' : 'left',
                        wordWrap: true,
                        wordWrapWidth: Math.max(120, innerW - bannerPadX * 2 - casualBadgeW - 10),
                    },
                    rtl,
                );
                const bannerSubStr = cfg.sampleMode
                    ? `${tr(lang, 'historyCasualSub')}  •  ${tr(lang, 'sampleDataBanner')}`
                    : tr(lang, 'historyCasualSub');
                const bannerSubText = createPopupText(
                    bannerSubStr,
                    {
                        fontFamily: POPUP_FONT_FAMILY,
                        fontSize: Math.round(9.5 * scale),
                        fontWeight: '700',
                        fill: cfg.sampleMode ? 0xffb703 : 0xcbd5e1,
                        align: rtl ? 'right' : 'left',
                        wordWrap: true,
                        wordWrapWidth: Math.max(120, innerW - bannerPadX * 2),
                    },
                    rtl,
                );
                const row1H = Math.max(casualBadgeH, Math.ceil(bannerTitleText.height));
                const bannerH = bannerPadY * 2 + row1H + 4 + Math.ceil(bannerSubText.height);
                const bannerC = new Container();
                bannerC.position.set(0, cy);
                bannerBg.roundRect(0, 0, innerW, bannerH, 10).fill({ color: 0x05121d, alpha: 0.96 });
                bannerBg.roundRect(0, 0, innerW, bannerH, 10).stroke({
                    color: cfg.sampleMode ? 0xffb703 : 0x0297de,
                    width: 1.2,
                    alpha: 0.42,
                });

                const badgeChipBg = new Graphics();
                const badgeX = rtl ? innerW - bannerPadX - casualBadgeW : bannerPadX;
                const badgeY = bannerPadY + Math.round((row1H - casualBadgeH) / 2);
                badgeChipBg.roundRect(badgeX, badgeY, casualBadgeW, casualBadgeH, 5).fill({ color: 0x0297de, alpha: 0.25 });
                badgeChipBg.roundRect(badgeX, badgeY, casualBadgeW, casualBadgeH, 5).stroke({ color: 0x0297de, width: 1, alpha: 0.6 });
                casualBadgeText.anchor.set(0.5);
                casualBadgeText.position.set(badgeX + casualBadgeW / 2, badgeY + casualBadgeH / 2);

                if (rtl) {
                    bannerTitleText.anchor.set(1, 0.5);
                    bannerTitleText.position.set(badgeX - 8, bannerPadY + row1H / 2);
                    bannerSubText.anchor.set(1, 0);
                    bannerSubText.position.set(innerW - bannerPadX, bannerPadY + row1H + 4);
                } else {
                    bannerTitleText.anchor.set(0, 0.5);
                    bannerTitleText.position.set(badgeX + casualBadgeW + 8, bannerPadY + row1H / 2);
                    bannerSubText.anchor.set(0, 0);
                    bannerSubText.position.set(bannerPadX, bannerPadY + row1H + 4);
                }
                bannerC.addChild(bannerBg, badgeChipBg, casualBadgeText, bannerTitleText, bannerSubText);
                bodyC.addChild(bannerC);
                cy += bannerH + Math.round((compactLandscape ? 6 : 8) * scale);

                // B. Filter Tabs + Clear History row
                const filterDefs: Array<{ id: HistoryFilter; label: string }> = [
                    { id: 'all', label: tr(lang, 'filterAll', { n: String(records.length) }) },
                    { id: 'wins', label: tr(lang, 'filterWins', { n: String(summary.wins) }) },
                    { id: 'losses', label: tr(lang, 'filterLosses', { n: String(summary.losses) }) },
                    { id: 'online', label: tr(lang, 'filterOnline') },
                ];
                const orderedFilters = rtl ? [...filterDefs].reverse() : filterDefs;
                const tabGap = Math.round(5 * scale);
                const tabW = Math.floor((innerW - tabGap * (orderedFilters.length - 1)) / orderedFilters.length);
                let maxTabH = 28;
                const filterNodes = orderedFilters.map((f, idx) => {
                    const chip = createInteractiveChip({
                        label: f.label,
                        w: tabW,
                        h: compactLandscape ? 28 : 32,
                        fontSize: Math.round(10.5 * scale),
                        rtl,
                        active: filter === f.id,
                        onClick: () => {
                            if (filter === f.id) return;
                            filter = f.id;
                            expandedId = null;
                            confirmClear = false;
                            savedScrollY = 0;
                            renderPopup(false);
                        },
                        requestRender,
                    });
                    chip.position.set(idx * (tabW + tabGap), cy);
                    const b = chip.hitArea as Rectangle;
                    maxTabH = Math.max(maxTabH, b.height);
                    return chip;
                });
                filterNodes.forEach((n) => bodyC.addChild(n));
                cy += maxTabH + Math.round(6 * scale);

                if (records.length > 0) {
                    const clrFont = Math.round(10.5 * scale);
                    if (confirmClear) {
                        const actionW = Math.floor((innerW - tabGap) / 2);
                        const confirmBtn = createInteractiveChip({
                            label: tr(lang, 'confirmClearHistoryBtn'),
                            w: actionW,
                            h: compactLandscape ? 28 : 32,
                            fontSize: clrFont,
                            rtl,
                            fill: 0xdc2626,
                            hoverFill: 0xef4444,
                            border: 0xfca5a5,
                            textColor: 0xffffff,
                            onClick: () => {
                                if (cfg.sampleMode) {
                                    sampleRecords = [];
                                } else {
                                    clearMatchHistory();
                                }
                                confirmClear = false;
                                expandedId = null;
                                savedScrollY = 0;
                                renderPopup(false);
                            },
                            requestRender,
                        });
                        const cancelBtn = createInteractiveChip({
                            label: tr(lang, 'cancelBtn'),
                            w: actionW,
                            h: compactLandscape ? 28 : 32,
                            fontSize: clrFont,
                            rtl,
                            onClick: () => {
                                confirmClear = false;
                                renderPopup(true);
                            },
                            requestRender,
                        });
                        const firstX = 0;
                        const secondX = actionW + tabGap;
                        if (rtl) {
                            confirmBtn.position.set(secondX, cy);
                            cancelBtn.position.set(firstX, cy);
                        } else {
                            confirmBtn.position.set(firstX, cy);
                            cancelBtn.position.set(secondX, cy);
                        }
                        bodyC.addChild(confirmBtn, cancelBtn);
                        const btnH = Math.max(
                            (confirmBtn.hitArea as Rectangle).height,
                            (cancelBtn.hitArea as Rectangle).height,
                        );
                        cy += btnH + Math.round(4 * scale);

                        const safeNote = createPopupText(
                            `🛡️ ${tr(lang, 'aiFileSafeNote')}`,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(9.5 * scale),
                                fontWeight: '700',
                                fill: 0x00ff66,
                                align: 'center',
                                wordWrap: true,
                                wordWrapWidth: innerW,
                            },
                            rtl,
                        );
                        safeNote.anchor.set(0.5, 0);
                        safeNote.position.set(innerW / 2, cy);
                        bodyC.addChild(safeNote);
                        cy += Math.ceil(safeNote.height) + Math.round(6 * scale);
                    } else {
                        const clearBtn = createInteractiveChip({
                            label: `🗑️ ${tr(lang, 'clearHistoryBtn')}`,
                            w: innerW,
                            h: compactLandscape ? 28 : 31,
                            fontSize: clrFont,
                            rtl,
                            fill: 0x2d0b14,
                            hoverFill: 0x45101f,
                            border: 0xff1e42,
                            textColor: 0xff8866,
                            onClick: () => {
                                confirmClear = true;
                                renderPopup(true);
                            },
                            requestRender,
                        });
                        clearBtn.position.set(0, cy);
                        bodyC.addChild(clearBtn);
                        cy += (clearBtn.hitArea as Rectangle).height + Math.round(6 * scale);
                    }
                }

                // C. ScrollPanel inside remaining body height
                const scrollAvailH = Math.max(72, maxBodyH - cy);
                const sp = createPixiScrollPanel({
                    app,
                    width: innerW,
                    height: scrollAvailH,
                    rtl,
                    showScrollbar: true,
                    scrollbarWidth: 6,
                    enableKeyboardArrows: true,
                    onUserInteract: () => autoHelper.pauseFromUser(),
                    onRequestRender: requestRender,
                });
                sp.container.position.set(0, cy);
                activeScrollPanel = sp;

                const contentW = sp.getContentWidth();
                const contentX = rtl ? innerW - contentW : 0;
                const itemGap = Math.round(8 * scale);
                let sy = 2;
                const autoTargets: AutoPlayItemTarget[] = [];
                const cullEntries: PixiScrollCullEntry[] = [];

                // Scroll Item 0: Career Summary Grid (6 Core Metrics)
                const summaryWrap = new Container();
                summaryWrap.position.set(contentX, sy);
                const summaryHi = new Graphics();
                summaryHi.eventMode = 'none';
                summaryWrap.addChild(summaryHi);

                const cols = innerW >= 460 ? 3 : 2;
                const cardGap = Math.round(6 * scale);
                const metricW = Math.floor((contentW - cardGap * (cols - 1)) / cols);
                const winRateLabel = `${summary.wins}${tr(lang, 'statWinShort')} / ${summary.losses}${tr(lang, 'statLossShort')} (${summary.winRatePct}%)`;
                const metricItems = [
                    { label: tr(lang, 'statTotalGames'), val: String(summary.totalGames), color: 0xf8fafc },
                    { label: tr(lang, 'statWinsLosses'), val: winRateLabel, color: 0x00ff66 },
                    { label: tr(lang, 'statCapturesMade'), val: String(summary.totalCapturesMade), color: 0x00ff66 },
                    { label: tr(lang, 'statTimesCaptured'), val: String(summary.totalTimesCaptured), color: 0xff8866 },
                    {
                        label: tr(lang, 'statFastestMatch'),
                        val: summary.minDurationSec !== null ? formatMatchDuration(summary.minDurationSec) : '—',
                        color: 0xffb703,
                    },
                    {
                        label: tr(lang, 'statLongestMatch'),
                        val: summary.maxDurationSec !== null ? formatMatchDuration(summary.maxDurationSec) : '—',
                        color: 0x38bdf8,
                    },
                ];

                let my = 0;
                for (let rowStart = 0; rowStart < metricItems.length; rowStart += cols) {
                    const slice = metricItems.slice(rowStart, rowStart + cols);
                    const orderedSlice = rtl ? [...slice].reverse() : slice;
                    let rowH = 0;
                    const builtCells = orderedSlice.map((m) => {
                        const lbl = createPopupText(
                            m.label,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(9.5 * scale),
                                fontWeight: '700',
                                fill: 0xcbd5e1,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: Math.max(60, metricW - 14),
                            },
                            rtl,
                        );
                        const valT = new Text({
                            text: m.val,
                            style: {
                                fontFamily: POPUP_MONO_FAMILY,
                                fontSize: Math.round(13.5 * scale),
                                fontWeight: '900',
                                fill: m.color,
                                align: rtl ? 'right' : 'left',
                            },
                        });
                        const cellH = Math.max(46, Math.ceil(lbl.height + valT.height) + 18);
                        rowH = Math.max(rowH, cellH);
                        return { lbl, valT };
                    });
                    builtCells.forEach((cell, cIdx) => {
                        const mx = cIdx * (metricW + cardGap);
                        const cellC = new Container();
                        cellC.position.set(mx, my);
                        const bg = new Graphics();
                        bg.roundRect(0, 0, metricW, rowH, 10).fill({ color: 0x071a29, alpha: 0.96 });
                        bg.roundRect(0, 0, metricW, rowH, 10).stroke({ color: 0x0297de, width: 1.1, alpha: 0.35 });
                        if (rtl) {
                            cell.lbl.anchor.set(1, 0);
                            cell.lbl.position.set(metricW - 8, 7);
                            cell.valT.anchor.set(1, 0);
                            cell.valT.position.set(metricW - 8, 7 + Math.ceil(cell.lbl.height) + 3);
                        } else {
                            cell.lbl.anchor.set(0, 0);
                            cell.lbl.position.set(8, 7);
                            cell.valT.anchor.set(0, 0);
                            cell.valT.position.set(8, 7 + Math.ceil(cell.lbl.height) + 3);
                        }
                        cellC.addChild(bg, cell.lbl, cell.valT);
                        summaryWrap.addChild(cellC);
                    });
                    my += rowH + cardGap;
                }
                const summaryH = Math.max(46, my - cardGap);
                let lastSummaryHi: boolean | null = null;
                const drawSummaryHi = (act: boolean) => {
                    if (summaryHi.destroyed || lastSummaryHi === act) return;
                    lastSummaryHi = act;
                    summaryHi.clear();
                    if (act) {
                        summaryHi.roundRect(-2, -2, contentW + 4, summaryH + 4, 12).stroke({
                            color: 0xffb703,
                            width: 2,
                            alpha: 0.95,
                        });
                    }
                };
                sp.content.addChild(summaryWrap);
                cullEntries.push({ node: summaryWrap, y: sy, height: summaryH });
                autoTargets.push({
                    container: summaryWrap,
                    charCount: 110,
                    drawHighlight: drawSummaryHi,
                });
                sy += summaryH + itemGap;

                // Scroll Items 1..N: Match rows OR Empty state
                if (records.length === 0 || filtered.length === 0) {
                    const emptyC = new Container();
                    emptyC.position.set(contentX, sy);
                    const emptyTitle = createPopupText(
                        records.length === 0 ? tr(lang, 'noMatchesTitle') : tr(lang, 'noFilterMatches'),
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(13 * scale),
                            fontWeight: '800',
                            fill: 0xf8fafc,
                            align: 'center',
                            wordWrap: true,
                            wordWrapWidth: Math.max(140, contentW - 24),
                        },
                        rtl,
                    );
                    const emptyBody =
                        records.length === 0
                            ? createPopupText(
                                  tr(lang, 'noMatchesBody'),
                                  {
                                      fontFamily: POPUP_FONT_FAMILY,
                                      fontSize: Math.round(11 * scale),
                                      fontWeight: '600',
                                      fill: 0xcbd5e1,
                                      align: 'center',
                                      wordWrap: true,
                                      wordWrapWidth: Math.max(140, contentW - 24),
                                  },
                                  rtl,
                              )
                            : null;
                    const emptyH = 28 + Math.ceil(emptyTitle.height) + (emptyBody ? 8 + Math.ceil(emptyBody.height) : 0);
                    const emptyBg = new Graphics();
                    emptyBg.roundRect(0, 0, contentW, emptyH, 12).fill({ color: 0x05121d, alpha: 0.96 });
                    emptyBg.roundRect(0, 0, contentW, emptyH, 12).stroke({ color: 0x0297de, width: 1.2, alpha: 0.35 });
                    emptyTitle.anchor.set(0.5, 0);
                    emptyTitle.position.set(contentW / 2, 14);
                    emptyC.addChild(emptyBg, emptyTitle);
                    if (emptyBody) {
                        emptyBody.anchor.set(0.5, 0);
                        emptyBody.position.set(contentW / 2, 14 + Math.ceil(emptyTitle.height) + 8);
                        emptyC.addChild(emptyBody);
                    }
                    sp.content.addChild(emptyC);
                    cullEntries.push({ node: emptyC, y: sy, height: emptyH });
                    autoTargets.push({ container: emptyC, charCount: 80 });
                    sy += emptyH + itemGap;
                } else {
                    filtered.forEach((rec, recIdx) => {
                        const itemScrollIdx = recIdx + 1;
                        const isExpanded = expandedId === rec.id;
                        const rowC = new Container();
                        rowC.position.set(contentX, sy);

                        const rowBg = new Graphics();
                        const rowPad = Math.round(10 * scale);
                        const innerRowW = Math.max(160, contentW - rowPad * 2);

                        const outcomeStr = rec.won ? tr(lang, 'matchWin') : tr(lang, 'matchLoss');
                        const modeStr = tr(lang, 'modeWayLabel', { n: String(rec.mode) });
                        const netStr = tr(lang, rec.isOnline ? 'modeOnline' : 'modeLocal');
                        const metaStr = `${outcomeStr}  ·  ${modeStr}  ·  ${netStr}  ·  ${formatHistoryDateEn(rec.playedAt)}`;
                        const metaText = createPopupText(
                            metaStr,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10.5 * scale),
                                fontWeight: '800',
                                fill: rec.won ? 0x00ff66 : 0xff8866,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: innerRowW,
                            },
                            rtl,
                        );

                        const winStr = `${rec.winnerAvatar || '👑'}  ${tr(lang, 'winnerPrefix', { name: rec.winnerName })}`;
                        const winText = createPopupText(
                            winStr,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(12 * scale),
                                fontWeight: '900',
                                fill: 0xf8fafc,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: innerRowW - 18,
                            },
                            rtl,
                        );

                        const detailsBtnW = Math.round(78 * scale);
                        const detailsBtn = createInteractiveChip({
                            label: tr(lang, isExpanded ? 'hideBtn' : 'detailsBtn'),
                            w: detailsBtnW,
                            h: 28,
                            fontSize: Math.round(10 * scale),
                            rtl,
                            active: isExpanded,
                            onClick: () => {
                                expandedId = isExpanded ? null : rec.id;
                                renderPopup(true);
                                if (!isExpanded && activeScrollPanel) {
                                    activeScrollPanel.scrollToItem(itemScrollIdx, 320, 'nearest', 'ease');
                                }
                            },
                            requestRender,
                        });

                        const statFont = Math.round(10.5 * scale);
                        const durVal = rec.durationSec !== null ? formatMatchDuration(rec.durationSec) : '—';
                        const statStr = `${tr(lang, 'colTime')}: ${durVal}   •   ${tr(lang, 'colCaptures')}: ${rec.personalCaptures}   •   ${tr(lang, 'colCaptured')}: ${rec.personalTimesCaptured}`;
                        const statText = createPopupText(
                            statStr,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: statFont,
                                fontWeight: '800',
                                fill: 0xfde68a,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: Math.max(100, innerRowW - detailsBtnW - 10),
                            },
                            rtl,
                        );

                        let ry = rowPad;
                        if (rtl) {
                            metaText.anchor.set(1, 0);
                            metaText.position.set(contentW - rowPad, ry);
                        } else {
                            metaText.anchor.set(0, 0);
                            metaText.position.set(rowPad, ry);
                        }
                        ry += Math.ceil(metaText.height) + 4;

                        // Swatch + winner line
                        const swatch = new Graphics();
                        const swatchSize = 9;
                        const winLineH = Math.max(swatchSize, Math.ceil(winText.height));
                        swatch.roundRect(0, 0, swatchSize, swatchSize, 2).fill({ color: hexNumToCss(COLORS[rec.winnerIdx]) });
                        swatch.roundRect(0, 0, swatchSize, swatchSize, 2).stroke({ color: 0xffffff, width: 1, alpha: 0.45 });
                        if (rtl) {
                            swatch.position.set(contentW - rowPad - swatchSize, ry + Math.round((winLineH - swatchSize) / 2));
                            winText.anchor.set(1, 0.5);
                            winText.position.set(contentW - rowPad - swatchSize - 6, ry + winLineH / 2);
                        } else {
                            swatch.position.set(rowPad, ry + Math.round((winLineH - swatchSize) / 2));
                            winText.anchor.set(0, 0.5);
                            winText.position.set(rowPad + swatchSize + 6, ry + winLineH / 2);
                        }
                        ry += winLineH + 6;

                        const actionLineH = Math.max((detailsBtn.hitArea as Rectangle).height, Math.ceil(statText.height));
                        if (rtl) {
                            detailsBtn.position.set(rowPad, ry + Math.round((actionLineH - (detailsBtn.hitArea as Rectangle).height) / 2));
                            statText.anchor.set(1, 0.5);
                            statText.position.set(contentW - rowPad, ry + actionLineH / 2);
                        } else {
                            statText.anchor.set(0, 0.5);
                            statText.position.set(rowPad, ry + actionLineH / 2);
                            detailsBtn.position.set(
                                contentW - rowPad - detailsBtnW,
                                ry + Math.round((actionLineH - (detailsBtn.hitArea as Rectangle).height) / 2),
                            );
                        }
                        ry += actionLineH;

                        const extraNodes: Container[] = [];
                        if (isExpanded) {
                            ry += 8;
                            const div = new Graphics();
                            div.rect(rowPad, ry, innerRowW, 1).fill({ color: 0x0297de, alpha: 0.25 });
                            extraNodes.push(div);
                            ry += 6;

                            // 5 columns: Rank | Player | Progress | Captures | Captured (RTL-mirrored)
                            const colRatios = [0.13, 0.41, 0.16, 0.15, 0.15];
                            const colTitles = [
                                tr(lang, 'colRank'),
                                tr(lang, 'colPlayer'),
                                tr(lang, 'colProgress'),
                                tr(lang, 'colCaptures'),
                                tr(lang, 'colCaptured'),
                            ];
                            const colWidths = colRatios.map((r) => Math.floor(innerRowW * r));
                            const calcX = (idx: number) => {
                                const visIdx = rtl ? colWidths.length - 1 - idx : idx;
                                let x = rowPad;
                                for (let k = 0; k < visIdx; k++) x += colWidths[k];
                                return x;
                            };

                            const thNodes = colTitles.map((label, cIdx) => {
                                const t = createPopupText(
                                    label,
                                    {
                                        fontFamily: POPUP_FONT_FAMILY,
                                        fontSize: Math.round(9 * scale),
                                        fontWeight: '800',
                                        fill: 0x94a3b8,
                                        align: cIdx >= 2 ? 'center' : rtl ? 'right' : 'left',
                                        wordWrap: true,
                                        wordWrapWidth: Math.max(26, colWidths[cIdx] - 4),
                                    },
                                    rtl,
                                );
                                t.eventMode = 'none';
                                return t;
                            });
                            const thH = Math.max(...thNodes.map((n) => Math.ceil(n.height)));
                            thNodes.forEach((t, cIdx) => {
                                const x0 = calcX(cIdx);
                                const cw = colWidths[cIdx];
                                if (cIdx >= 2) {
                                    t.anchor.set(0.5, 0.5);
                                    t.position.set(x0 + cw / 2, ry + thH / 2);
                                } else if (rtl) {
                                    t.anchor.set(1, 0.5);
                                    t.position.set(x0 + cw - 2, ry + thH / 2);
                                } else {
                                    t.anchor.set(0, 0.5);
                                    t.position.set(x0 + 2, ry + thH / 2);
                                }
                                extraNodes.push(t);
                            });
                            ry += thH + 4;

                            for (const pl of rec.players) {
                                const rowItemC = new Container();
                                rowItemC.alpha = pl.isActive ? 1 : 0.5;

                                const rankT = new Text({
                                    text: `#${pl.rank}`,
                                    style: {
                                        fontFamily: POPUP_MONO_FAMILY,
                                        fontSize: Math.round(10 * scale),
                                        fontWeight: '800',
                                        fill: 0xe2e8f0,
                                    },
                                });
                                const isSelf = pl.idx === rec.personalSeat;
                                const pLabel = `${pl.avatar} ${pl.name}${isSelf ? ` ${tr(lang, 'youTag')}` : ''}`;
                                const nameT = createPopupText(
                                    pLabel,
                                    {
                                        fontFamily: POPUP_FONT_FAMILY,
                                        fontSize: Math.round(10 * scale),
                                        fontWeight: isSelf ? '900' : '700',
                                        fill: isSelf ? 0x38bdf8 : 0xf8fafc,
                                        align: rtl ? 'right' : 'left',
                                        wordWrap: true,
                                        wordWrapWidth: Math.max(50, colWidths[1] - 14),
                                    },
                                    rtl,
                                );
                                const pctT = new Text({
                                    text: pl.isActive ? `${pl.pct}%` : '—',
                                    style: {
                                        fontFamily: POPUP_MONO_FAMILY,
                                        fontSize: Math.round(10 * scale),
                                        fontWeight: '700',
                                        fill: 0xe2e8f0,
                                    },
                                });
                                const capT = new Text({
                                    text: pl.isActive ? String(pl.captures) : '—',
                                    style: {
                                        fontFamily: POPUP_MONO_FAMILY,
                                        fontSize: Math.round(10 * scale),
                                        fontWeight: '800',
                                        fill: 0x00ff66,
                                    },
                                });
                                const gotCapT = new Text({
                                    text: pl.isActive ? String(pl.timesCaptured) : '—',
                                    style: {
                                        fontFamily: POPUP_MONO_FAMILY,
                                        fontSize: Math.round(10 * scale),
                                        fontWeight: '800',
                                        fill: 0xff8866,
                                    },
                                });

                                const lineH = Math.max(18, Math.ceil(nameT.height) + 4);
                                const seatSw = new Graphics();
                                seatSw.roundRect(0, 0, 7, 7, 2).fill({ color: hexNumToCss(COLORS[pl.idx]) });

                                const rX0 = calcX(0);
                                if (rtl) {
                                    rankT.anchor.set(1, 0.5);
                                    rankT.position.set(rX0 + colWidths[0] - 2, ry + lineH / 2);
                                } else {
                                    rankT.anchor.set(0, 0.5);
                                    rankT.position.set(rX0 + 2, ry + lineH / 2);
                                }

                                const nX0 = calcX(1);
                                if (rtl) {
                                    seatSw.position.set(nX0 + colWidths[1] - 9, ry + lineH / 2 - 3.5);
                                    nameT.anchor.set(1, 0.5);
                                    nameT.position.set(nX0 + colWidths[1] - 12, ry + lineH / 2);
                                } else {
                                    seatSw.position.set(nX0 + 2, ry + lineH / 2 - 3.5);
                                    nameT.anchor.set(0, 0.5);
                                    nameT.position.set(nX0 + 12, ry + lineH / 2);
                                }

                                pctT.anchor.set(0.5);
                                pctT.position.set(calcX(2) + colWidths[2] / 2, ry + lineH / 2);
                                capT.anchor.set(0.5);
                                capT.position.set(calcX(3) + colWidths[3] / 2, ry + lineH / 2);
                                gotCapT.anchor.set(0.5);
                                gotCapT.position.set(calcX(4) + colWidths[4] / 2, ry + lineH / 2);

                                rowItemC.addChild(rankT, seatSw, nameT, pctT, capT, gotCapT);
                                extraNodes.push(rowItemC);
                                ry += lineH + 2;
                            }
                        }

                        const rowH = ry + rowPad;
                        const staticRowC = new Container();
                        let lastRowHi: boolean | null = null;
                        const drawRowBorder = (hi: boolean) => {
                            if (rowBg.destroyed || lastRowHi === hi) return;
                            lastRowHi = hi;
                            rowBg.clear();
                            rowBg.roundRect(0, 0, contentW, rowH, 12).fill({ color: 0x05121d, alpha: 0.96 });
                            rowBg.roundRect(0, 0, contentW, rowH, 12).stroke({
                                color: hi ? 0xffb703 : rec.won ? 0x00ff66 : 0x0297de,
                                width: hi ? 2 : 1.1,
                                alpha: hi ? 0.95 : rec.won ? 0.36 : 0.3,
                            });
                        };
                        drawRowBorder(false);

                        staticRowC.addChild(rowBg, metaText, swatch, winText, statText, ...extraNodes);
                        rowC.addChild(staticRowC, detailsBtn);
                        sp.content.addChild(rowC);
                        cullEntries.push({ node: rowC, y: sy, height: rowH });
                        autoTargets.push({
                            container: rowC,
                            charCount: metaStr.length + winStr.length + statStr.length,
                            drawHighlight: drawRowBorder,
                        });
                        sy += rowH + itemGap;
                    });
                }

                const totalContentH = Math.ceil(sy + 4);
                const actualViewportH = Math.min(scrollAvailH, Math.max(110, totalContentH));
                if (actualViewportH !== scrollAvailH) {
                    sp.setViewportSize(innerW, actualViewportH, rtl);
                }
                sp.setContentHeight(totalContentH);
                sp.setItems(autoTargets.map((t) => t.container));
                sp.registerCullNodes(cullEntries);
                autoHelper.setItems(autoTargets);
                if (preserveScroll && savedScrollY > 0) {
                    sp.scrollTo(savedScrollY);
                }

                bodyC.addChild(sp.container);
                return { node: bodyC, height: cy + actualViewportH };
            },
        });
            },
            { language: lang },
        );
    };

    const show = (config: PixiInfoModalShowConfig) => {
        if (destroyed) return;
        autoHelper.stop(false);
        unsubHistory();
        currentConfig = config;
        filter = 'all';
        expandedId = null;
        confirmClear = false;
        savedScrollY = 0;

        if (config.sampleMode) {
            sampleRecords = buildSampleMatchHistory();
        } else {
            unsubHistory = subscribeMatchHistory(() => {
                if (!destroyed && popup.isVisible() && !currentConfig?.sampleMode) {
                    renderPopup(true);
                }
            });
        }

        if (config.autoPlaySpeed) autoHelper.speed = config.autoPlaySpeed;
        autoHelper.mode = config.autoPlay ? 'playing' : 'off';

        renderPopup(false);
        config.onAutoPlayChange?.(autoHelper.mode);
        if (autoHelper.mode === 'playing') {
            autoHelper.scheduleFrom(0);
        }
    };

    const hide = () => {
        autoHelper.stop(true);
        unsubHistory();
        cleanupScrollPanel();
        currentConfig = null;
        popup.hide();
    };

    return {
        container: popup.container,
        show,
        hide,
        resize() {
            if (!destroyed && popup.isVisible() && currentConfig) {
                renderPopup(true);
                if (autoHelper.mode === 'playing') {
                    autoHelper.scheduleFrom(autoHelper.resumeIdx);
                }
            }
        },
        setLang(nextLang: string) {
            if (destroyed || !currentConfig || currentConfig.lang === nextLang) return;
            currentConfig = { ...currentConfig, lang: nextLang };
            if (popup.isVisible()) {
                renderPopup(true);
                if (autoHelper.mode === 'playing') {
                    autoHelper.scheduleFrom(autoHelper.resumeIdx);
                }
            }
        },
        setAutoPlay(enabled: boolean, speed?: PixiAutoPlaySpeed) {
            if (destroyed) return;
            autoHelper.start(enabled, speed);
            if (popup.isVisible()) {
                renderPopup(true);
            }
        },
        setAutoPlaySpeed(speed: PixiAutoPlaySpeed) {
            if (destroyed) return;
            autoHelper.setSpeed(speed);
        },
        resumeAutoPlay() {
            autoHelper.resume();
        },
        getAutoPlayMode() {
            return autoHelper.mode;
        },
        isVisible() {
            return popup.isVisible();
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            autoHelper.stop(false);
            unsubHistory();
            cleanupScrollPanel();
            currentConfig = null;
            popup.destroy();
        },
    };
}

// ============================================================================
// 2. DAILY MISSIONS, STREAK & SPEND GEMS SHOP (Pixi)
// ============================================================================
export function createPixiDailyMissionsPopup(
    app: Application,
    parentLayer: Container,
): PixiInfoModalController {
    type MissionsTab = 'tasks' | 'shop';
    type TokenSubTab = 'all' | 'marvel' | 'human' | 'animal';

    const popup: PixiPopupController = createPixiPopup(app, parentLayer);
    let currentConfig: PixiInfoModalShowConfig | null = null;
    let activeScrollPanel: PixiScrollPanelController | null = null;
    let savedScrollY = 0;
    let activeTab: MissionsTab = 'tasks';
    let tokenSubTab: TokenSubTab = 'all';
    let claimBanner: DailyChestClaimResult | null = null;
    let shopToast: { kind: 'info' | 'warn'; text: string } | null = null;
    let previewSeatIdx = 0;

    // Sample-only ephemeral state (never persists to localStorage)
    let sampleProg: ProgressionState = buildSampleProgression();
    let sampleEquippedToken: TokenStyleId = 'default';
    let sampleEquippedGender: HumanGenderMode = 'auto';
    let sampleEquippedBg = 0;
    let sampleEquippedBoard: BoardThemeId = 'classic';
    let sampleEquippedDice: DiceStyleId = 'classic';

    let countdownNode: Text | null = null;
    let countdownBounds: { y: number; height: number } | null = null;
    let lastDateKey = '';
    let tickInterval: number | null = null;
    let unsubProg: () => void = () => {};
    let unsubStore: () => void = () => {};
    let destroyed = false;

    const cleanupScrollPanel = () => {
        countdownNode = null;
        countdownBounds = null;
        if (activeScrollPanel) {
            try {
                savedScrollY = activeScrollPanel.getScrollY();
            } catch {}
            activeScrollPanel.destroy();
            activeScrollPanel = null;
        }
    };

    const stopClock = () => {
        if (tickInterval !== null) {
            window.clearInterval(tickInterval);
            tickInterval = null;
        }
    };

    const requestRender = () => {
        if (destroyed) return;
        scheduleSafePixiRender(app);
    };

    const autoHelper = new AutoPlaySequenceHelper({
        getScrollPanel: () => activeScrollPanel,
        onPauseUiRefresh: () => renderPopup(true),
        onModeChange: (m) => currentConfig?.onAutoPlayChange?.(m),
        isActiveVisible: () => !destroyed && popup.isVisible(),
        requestRender,
    });

    const getProg = (): ProgressionState =>
        currentConfig?.sampleMode ? sampleProg : getProgression();

    const getEquipped = () => {
        if (currentConfig?.sampleMode) {
            return {
                tokenStyle: sampleEquippedToken,
                humanGenderMode: sampleEquippedGender,
                bg: sampleEquippedBg,
                boardTheme: sampleEquippedBoard,
                diceStyle: sampleEquippedDice,
            };
        }
        const s = store.get().settings;
        return {
            tokenStyle: normalizeTokenStyleId(s.tokenStyle),
            humanGenderMode: s.humanGenderMode || 'auto',
            bg: s.bg,
            boardTheme: resolveBoardTheme(s.boardTheme).id,
            diceStyle: s.diceStyle || 'classic',
        };
    };

    const equipCosmetic = (cat: UnlockCategory, id: string | number) => {
        sfx.tap();
        if (currentConfig?.sampleMode) {
            if (cat === 'token') sampleEquippedToken = id as TokenStyleId;
            else if (cat === 'bg') sampleEquippedBg = Number(id);
            else if (cat === 'board') sampleEquippedBoard = id as BoardThemeId;
            else sampleEquippedDice = id as DiceStyleId;
            renderPopup(true);
            return;
        }
        if (cat === 'token') {
            const tkId = id as TokenStyleId;
            store.patchSettings({ tokenStyle: tkId });
            ensureThemeMusicForTokenStyle(tkId);
        } else if (cat === 'bg') {
            store.patchSettings({ bg: Number(id) });
        } else if (cat === 'board') {
            store.patchSettings({ boardTheme: id as BoardThemeId });
        } else {
            store.patchSettings({ diceStyle: id as DiceStyleId });
        }
        renderPopup(true);
    };

    const applySampleUnlock = (cat: UnlockCategory, id: string | number, label: string) => {
        if (cat === 'token' && !sampleProg.unlockedTokens.includes(id as TokenStyleId)) {
            sampleProg = { ...sampleProg, unlockedTokens: [...sampleProg.unlockedTokens, id as TokenStyleId] };
        } else if (cat === 'bg' && !sampleProg.unlockedBgs.includes(Number(id))) {
            sampleProg = { ...sampleProg, unlockedBgs: [...sampleProg.unlockedBgs, Number(id)] };
        } else if (cat === 'board' && !sampleProg.unlockedBoardThemes.includes(id as BoardThemeId)) {
            sampleProg = { ...sampleProg, unlockedBoardThemes: [...sampleProg.unlockedBoardThemes, id as BoardThemeId] };
        } else if (cat === 'dice' && !sampleProg.unlockedDiceStyles.includes(id as DiceStyleId)) {
            sampleProg = { ...sampleProg, unlockedDiceStyles: [...sampleProg.unlockedDiceStyles, id as DiceStyleId] };
        }
        shopToast = {
            kind: 'info',
            text: tr(currentConfig?.lang || 'en', 'previewUnlockedMsg', { item: label }),
        };
        equipCosmetic(cat, id);
    };

    const handleUnlockWithGems = (cat: UnlockCategory, id: string | number, label: string) => {
        const lang = currentConfig?.lang || 'en';
        const cost = getUnlockGemCost(cat, id);
        if (currentConfig?.sampleMode) {
            if (sampleProg.dailyStreak.streakCurrency < cost) {
                const need = cost - sampleProg.dailyStreak.streakCurrency;
                shopToast = { kind: 'warn', text: tr(lang, 'notEnoughGemsMsg', { n: String(need) }) };
                renderPopup(true);
                return;
            }
            sfx.fanfare();
            sampleProg = {
                ...sampleProg,
                dailyStreak: {
                    ...sampleProg.dailyStreak,
                    streakCurrency: sampleProg.dailyStreak.streakCurrency - cost,
                },
            };
            applySampleUnlock(cat, id, label);
            return;
        }
        const res = unlockWithStreakCurrency(cat, id);
        if (res.ok) {
            sfx.fanfare();
            shopToast = { kind: 'info', text: `💎 ${label}` };
            equipCosmetic(cat, id);
        } else {
            const need = Math.max(1, cost - getProgression().dailyStreak.streakCurrency);
            shopToast = { kind: 'warn', text: tr(lang, 'notEnoughGemsMsg', { n: String(need) }) };
            renderPopup(true);
        }
    };

    const handleUnlockWithAd = (cat: UnlockCategory, id: string | number, label: string) => {
        if (currentConfig?.sampleMode) {
            sfx.fanfare();
            applySampleUnlock(cat, id, label);
            return;
        }
        showRewardedAd({
            placement: `settings_unlock_${cat}`,
            title: `Unlock ${label}`,
            rewardLabel: `Unlock ${label}`,
            onAdComplete: () => {
                unlockSpecificItem(cat, id);
                sfx.fanfare();
                shopToast = { kind: 'info', text: `✓ ${label}` };
                equipCosmetic(cat, id);
            },
            onAdError: (reason) => {
                shopToast = { kind: 'warn', text: reason || 'Ad not completed' };
                if (!destroyed && popup.isVisible()) renderPopup(true);
            },
        });
    };

    const handleClaimChest = () => {
        const now = Date.now();
        if (currentConfig?.sampleMode) {
            if (sampleProg.dailyMissions.claimedAll || !areAllDailyMissionsComplete(sampleProg.dailyMissions)) return;
            const todayKey = getLocalDateKey(now);
            const yesterdayKey = getPreviousLocalDateKey(todayKey);
            const prevLast = sampleProg.dailyStreak.lastCompletedDateKey;
            const nextStreak =
                prevLast === todayKey
                    ? Math.max(1, sampleProg.dailyStreak.count)
                    : prevLast === yesterdayKey
                    ? sampleProg.dailyStreak.count + 1
                    : 1;
            const taskSum = sampleProg.dailyMissions.tasks.reduce((s, t) => s + t.rewardGems, 0);
            const gemsAwarded = DAILY_CHEST_BASE_GEMS + taskSum + Math.min(50, nextStreak * 10);
            const nextBonus = sampleProg.bonusProgress + 1;
            const nextCurrency = sampleProg.dailyStreak.streakCurrency + gemsAwarded;
            const unlockedReward =
                nextBonus >= BONUS_PROGRESS_GOAL
                    ? { category: 'token' as const, itemId: 'royal', itemName: 'Royal', itemIcon: '👑' }
                    : null;
            sampleProg = {
                ...sampleProg,
                bonusProgress: nextBonus >= BONUS_PROGRESS_GOAL ? 0 : nextBonus,
                dailyMissions: { ...sampleProg.dailyMissions, claimedAll: true },
                dailyStreak: {
                    count: nextStreak,
                    lastCompletedDateKey: todayKey,
                    streakCurrency: nextCurrency,
                },
            };
            sfx.fanfare();
            claimBanner = {
                ok: true,
                gemsAwarded,
                streakCount: nextStreak,
                streakCurrency: nextCurrency,
                bonusUnlockedReward: unlockedReward,
            };
            renderPopup(true);
            return;
        }
        const res = claimDailyMissionChest(now);
        if (res.ok) {
            sfx.fanfare();
            claimBanner = res;
            renderPopup(true);
        }
    };

    const handleClose = () => {
        const onClose = currentConfig?.onClose;
        hide();
        onClose?.();
    };

    const renderPopup = (preserveScroll: boolean) => {
        if (destroyed || !currentConfig) return;
        const cfg = currentConfig;
        const lang = cfg.lang || 'en';
        const rtl = isRtlLang(lang);
        if (!preserveScroll) {
            savedScrollY = 0;
        }

        const prog = getProg();
        const equipped = getEquipped();
        const nowMs = Date.now();
        const streakCount = cfg.sampleMode
            ? prog.dailyStreak.count
            : getEffectiveStreakCount(nowMs);
        const resetStr = formatMidnightTimer(getMsUntilLocalMidnight(nowMs));
        const rewardedAdsOn = isRewardedAdsEnabled();

        runWithDevUiScaleFallback(
            'pixiDailyMissions.renderPopup',
            () => {
                popup.show({
                    icon: '🎯',
                    title: tr(lang, 'missionsTitle'),
                    rtl,
            wide: true,
            showCloseButton: true,
            onClose: handleClose,
            borderColor: 0xffb703,
            titleColor: 0xf8fafc,
            backdropAlpha: 0.86,
            autoPlayPaused: autoHelper.mode === 'paused',
            resumeLabel: tr(lang, 'resumeAutoPlay'),
            onResumeAutoPlay: () => autoHelper.resume(),
            onHide: () => {
                cleanupScrollPanel();
            },
            buttons: [
                {
                    id: 'close',
                    label: tr(lang, 'closeBtn'),
                    variant: 'secondary',
                    onClick: handleClose,
                },
            ],
            renderBody: ({ innerW, maxBodyH, scale, compactLandscape }) => {
                if (activeScrollPanel) {
                    savedScrollY = preserveScroll ? activeScrollPanel.getScrollY() : 0;
                    activeScrollPanel.destroy();
                    activeScrollPanel = null;
                }
                countdownNode = null;
                countdownBounds = null;

                const bodyC = new Container();
                let cy = 0;

                // Optional Sample Banner
                if (cfg.sampleMode) {
                    const sampTxt = createPopupText(
                        `★ ${tr(lang, 'sampleDataBanner')}`,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(9.5 * scale),
                            fontWeight: '800',
                            fill: 0xffb703,
                            align: 'center',
                            wordWrap: true,
                            wordWrapWidth: innerW - 16,
                        },
                        rtl,
                    );
                    const sh = Math.max(20, Math.ceil(sampTxt.height) + 8);
                    const sBg = new Graphics();
                    sBg.roundRect(0, cy, innerW, sh, 8).fill({ color: 0x05121d, alpha: 0.96 });
                    sBg.roundRect(0, cy, innerW, sh, 8).stroke({ color: 0xffb703, width: 1, alpha: 0.45 });
                    sampTxt.anchor.set(0.5);
                    sampTxt.position.set(innerW / 2, cy + sh / 2);
                    bodyC.addChild(sBg, sampTxt);
                    cy += sh + Math.round(6 * scale);
                }

                // Top Tabs: Daily Tasks | Spend Gems (💎 N)
                const tabGap = Math.round(8 * scale);
                const tabW = Math.floor((innerW - tabGap) / 2);
                const topTabDefs: Array<{ id: MissionsTab; label: string }> = [
                    { id: 'tasks', label: `🎯 ${tr(lang, 'tabDailyTasks')}` },
                    {
                        id: 'shop',
                        label: `🛍️ ${tr(lang, 'tabSpendGems')} (💎 ${prog.dailyStreak.streakCurrency})`,
                    },
                ];
                const orderedTopTabs = rtl ? [...topTabDefs].reverse() : topTabDefs;
                let topTabH = 32;
                const topTabNodes = orderedTopTabs.map((td, idx) => {
                    const c = createInteractiveChip({
                        label: td.label,
                        w: tabW,
                        h: compactLandscape ? 30 : 34,
                        fontSize: Math.round(11.5 * scale),
                        rtl,
                        active: activeTab === td.id,
                        activeFill: td.id === 'shop' ? 0xf97316 : 0x0297de,
                        activeBorder: td.id === 'shop' ? 0xffb703 : 0x38bdf8,
                        onClick: () => {
                            if (activeTab === td.id) return;
                            activeTab = td.id;
                            shopToast = null;
                            savedScrollY = 0;
                            renderPopup(false);
                            if (autoHelper.mode === 'playing') {
                                autoHelper.scheduleFrom(0);
                            }
                        },
                        requestRender,
                    });
                    c.position.set(idx * (tabW + tabGap), cy);
                    topTabH = Math.max(topTabH, (c.hitArea as Rectangle).height);
                    return c;
                });
                topTabNodes.forEach((n) => bodyC.addChild(n));
                cy += topTabH + Math.round(6 * scale);

                // Optional transient shop/info toast
                if (shopToast) {
                    const tColor = shopToast.kind === 'warn' ? 0xfc734d : 0x00ff66;
                    const tText = createPopupText(
                        shopToast.text,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(10.5 * scale),
                            fontWeight: '800',
                            fill: tColor,
                            align: 'center',
                            wordWrap: true,
                            wordWrapWidth: innerW - 18,
                        },
                        rtl,
                    );
                    const th = Math.max(24, Math.ceil(tText.height) + 10);
                    const tBg = new Graphics();
                    tBg.roundRect(0, cy, innerW, th, 8).fill({ color: 0x05121d, alpha: 0.96 });
                    tBg.roundRect(0, cy, innerW, th, 8).stroke({ color: tColor, width: 1.2, alpha: 0.65 });
                    tText.anchor.set(0.5);
                    tText.position.set(innerW / 2, cy + th / 2);
                    bodyC.addChild(tBg, tText);
                    cy += th + Math.round(6 * scale);
                }

                const scrollAvailH = Math.max(72, maxBodyH - cy);
                const sp = createPixiScrollPanel({
                    app,
                    width: innerW,
                    height: scrollAvailH,
                    rtl,
                    showScrollbar: true,
                    scrollbarWidth: 6,
                    enableKeyboardArrows: true,
                    onUserInteract: () => autoHelper.pauseFromUser(),
                    onRequestRender: requestRender,
                });
                sp.container.position.set(0, cy);
                activeScrollPanel = sp;

                const contentW = sp.getContentWidth();
                const contentX = rtl ? innerW - contentW : 0;
                const itemGap = Math.round(8 * scale);
                let sy = 2;
                const autoTargets: AutoPlayItemTarget[] = [];
                const cullEntries: PixiScrollCullEntry[] = [];

                if (activeTab === 'tasks') {
                    // --- 1. Summary Bar (Daily Streak | Streak Gems | Resets In) ---
                    const sumWrap = new Container();
                    sumWrap.position.set(contentX, sy);
                    const sumHi = new Graphics();
                    sumHi.eventMode = 'none';

                    const sumGap = Math.round(6 * scale);
                    const sumCardW = Math.floor((contentW - sumGap * 2) / 3);
                    const sumDefs = [
                        {
                            label: tr(lang, 'dailyStreakLabel'),
                            val: `🔥 ${tr(lang, 'dayStreakValue', { n: String(streakCount) })}`,
                            labelColor: 0xff8866,
                            valColor: 0xfc734d,
                            border: 0xfc734d,
                            isClock: false,
                        },
                        {
                            label: tr(lang, 'streakGemsLabel'),
                            val: `💎 ${prog.dailyStreak.streakCurrency}`,
                            labelColor: 0xcbd5e1,
                            valColor: 0xe2e8f0,
                            border: 0x0297de,
                            isClock: false,
                        },
                        {
                            label: tr(lang, 'resetsInLabel'),
                            val: `⏳ ${resetStr}`,
                            labelColor: 0x38bdf8,
                            valColor: 0x38bdf8,
                            border: 0x0297de,
                            isClock: true,
                        },
                    ];
                    const orderedSum = rtl ? [...sumDefs].reverse() : sumDefs;
                    let sumH = 52;
                    const sumBuilt = orderedSum.map((d) => {
                        const lNode = createPopupText(
                            d.label,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(9 * scale),
                                fontWeight: '800',
                                fill: d.labelColor,
                                align: 'center',
                                wordWrap: true,
                                wordWrapWidth: Math.max(50, sumCardW - 10),
                            },
                            rtl,
                        );
                        const vNode = createPopupText(
                            d.val,
                            {
                                fontFamily: d.isClock ? POPUP_MONO_FAMILY : POPUP_FONT_FAMILY,
                                fontSize: Math.round(12 * scale),
                                fontWeight: '900',
                                fill: d.valColor,
                                align: 'center',
                                wordWrap: true,
                                wordWrapWidth: Math.max(50, sumCardW - 10),
                            },
                            rtl && !d.isClock,
                        );
                        if (d.isClock) countdownNode = vNode;
                        sumH = Math.max(sumH, Math.ceil(lNode.height + vNode.height) + 18);
                        return { d, lNode, vNode };
                    });
                    sumBuilt.forEach((cell, idx) => {
                        const cx = idx * (sumCardW + sumGap);
                        const cardC = new Container();
                        cardC.position.set(cx, 0);
                        const bg = new Graphics();
                        bg.roundRect(0, 0, sumCardW, sumH, 10).fill({ color: 0x071a29, alpha: 0.96 });
                        bg.roundRect(0, 0, sumCardW, sumH, 10).stroke({ color: cell.d.border, width: 1.2, alpha: 0.45 });
                        cell.lNode.anchor.set(0.5, 0);
                        cell.lNode.position.set(sumCardW / 2, 7);
                        cell.vNode.anchor.set(0.5, 0);
                        cell.vNode.position.set(sumCardW / 2, 7 + Math.ceil(cell.lNode.height) + 3);
                        if (cell.d.isClock) {
                            const clockStaticC = new Container();
                            clockStaticC.addChild(bg, cell.lNode);
                            cardC.addChild(clockStaticC, cell.vNode);
                        } else {
                            cardC.addChild(bg, cell.lNode, cell.vNode);
                        }
                        sumWrap.addChild(cardC);
                    });
                    sumWrap.addChild(sumHi);
                    sp.content.addChild(sumWrap);
                    cullEntries.push({ node: sumWrap, y: sy, height: sumH });
                    countdownBounds = { y: sy, height: sumH };
                    let lastSumHi: boolean | null = null;
                    autoTargets.push({
                        container: sumWrap,
                        charCount: 45,
                        drawHighlight: (act) => {
                            if (sumHi.destroyed || lastSumHi === act) return;
                            lastSumHi = act;
                            sumHi.clear();
                            if (act) {
                                sumHi.roundRect(-2, -2, contentW + 4, sumH + 4, 12).stroke({
                                    color: 0xffb703,
                                    width: 2,
                                    alpha: 0.95,
                                });
                            }
                        },
                    });
                    sy += sumH + itemGap;

                    // --- 2. 3 Daily Task Cards ---
                    const tasks = prog.dailyMissions.tasks;
                    for (const task of tasks) {
                        const done = task.progress >= task.target;
                        const pct = Math.min(100, Math.max(0, task.progress / Math.max(1, task.target)));
                        const cardC = new Container();
                        cardC.position.set(contentX, sy);
                        const cardBg = new Graphics();
                        const cPad = Math.round(10 * scale);
                        const titleStr = `${task.icon}  ${getTranslatedMissionTitle(lang, task.id)}`;
                        const rewardStr = `+${task.rewardGems} 💎`;
                        const statusStr = done ? `✅ ${tr(lang, 'taskDoneBadge')}` : `${task.progress}/${task.target}`;

                        const rBadge = new Text({
                            text: rewardStr,
                            style: {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10 * scale),
                                fontWeight: '900',
                                fill: 0xf8fafc,
                            },
                        });
                        const sText = createPopupText(
                            statusStr,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(11 * scale),
                                fontWeight: '900',
                                fill: done ? 0x00ff66 : 0x38bdf8,
                                align: 'center',
                            },
                            rtl,
                        );
                        const rightClusterW = Math.ceil(rBadge.width) + 14 + Math.ceil(sText.width) + 10;
                        const titleWrapW = Math.max(100, contentW - cPad * 2 - rightClusterW - 8);
                        const tNode = createPopupText(
                            titleStr,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(12 * scale),
                                fontWeight: '800',
                                fill: 0xf8fafc,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: titleWrapW,
                            },
                            rtl,
                        );
                        const row1H = Math.max(22, Math.ceil(tNode.height), Math.ceil(sText.height));
                        const barH = 8;
                        const cardH = cPad * 2 + row1H + 8 + barH;

                        let lastTaskHi: boolean | null = null;
                        const drawTaskCard = (hi: boolean) => {
                            if (cardBg.destroyed || lastTaskHi === hi) return;
                            lastTaskHi = hi;
                            cardBg.clear();
                            cardBg.roundRect(0, 0, contentW, cardH, 12).fill({ color: 0x05121d, alpha: 0.96 });
                            cardBg.roundRect(0, 0, contentW, cardH, 12).stroke({
                                color: hi ? 0xffb703 : done ? 0x00ff66 : 0x0297de,
                                width: hi ? 2 : 1.2,
                                alpha: hi ? 0.95 : done ? 0.65 : 0.35,
                            });
                        };
                        drawTaskCard(false);

                        const gemPillW = Math.ceil(rBadge.width) + 12;
                        const gemPillH = Math.max(18, Math.ceil(rBadge.height) + 4);
                        const gemPillG = new Graphics();
                        rBadge.anchor.set(0.5);

                        if (rtl) {
                            tNode.anchor.set(1, 0.5);
                            tNode.position.set(contentW - cPad, cPad + row1H / 2);
                            sText.anchor.set(0, 0.5);
                            sText.position.set(cPad, cPad + row1H / 2);
                            const gx = cPad + Math.ceil(sText.width) + 8;
                            const gy = cPad + Math.round((row1H - gemPillH) / 2);
                            gemPillG.roundRect(gx, gy, gemPillW, gemPillH, 5).fill({ color: 0x082338, alpha: 0.96 });
                            gemPillG.roundRect(gx, gy, gemPillW, gemPillH, 5).stroke({ color: 0x38bdf8, width: 1, alpha: 0.5 });
                            rBadge.position.set(gx + gemPillW / 2, gy + gemPillH / 2);
                        } else {
                            tNode.anchor.set(0, 0.5);
                            tNode.position.set(cPad, cPad + row1H / 2);
                            sText.anchor.set(1, 0.5);
                            sText.position.set(contentW - cPad, cPad + row1H / 2);
                            const gx = contentW - cPad - Math.ceil(sText.width) - 8 - gemPillW;
                            const gy = cPad + Math.round((row1H - gemPillH) / 2);
                            gemPillG.roundRect(gx, gy, gemPillW, gemPillH, 5).fill({ color: 0x082338, alpha: 0.96 });
                            gemPillG.roundRect(gx, gy, gemPillW, gemPillH, 5).stroke({ color: 0x38bdf8, width: 1, alpha: 0.5 });
                            rBadge.position.set(gx + gemPillW / 2, gy + gemPillH / 2);
                        }

                        const barY = cPad + row1H + 8;
                        const barW = Math.max(60, contentW - cPad * 2);
                        const barG = new Graphics();
                        barG.roundRect(cPad, barY, barW, barH, barH / 2).fill({ color: 0x02070a, alpha: 0.96 });
                        barG.roundRect(cPad, barY, barW, barH, barH / 2).stroke({ color: 0x0297de, width: 1, alpha: 0.3 });
                        if (pct > 0) {
                            const fillW = Math.max(barH, Math.round(barW * pct));
                            const fillX = rtl ? cPad + (barW - fillW) : cPad;
                            barG.roundRect(fillX, barY, fillW, barH, barH / 2).fill({
                                color: done ? 0x00ff66 : 0xfc734d,
                                alpha: 0.95,
                            });
                        }

                        cardC.addChild(cardBg, tNode, gemPillG, rBadge, sText, barG);
                        sp.content.addChild(cardC);
                        cullEntries.push({ node: cardC, y: sy, height: cardH });
                        autoTargets.push({
                            container: cardC,
                            charCount: titleStr.length + 14,
                            drawHighlight: drawTaskCard,
                        });
                        sy += cardH + itemGap;
                    }

                    // --- 3. Claim Chest Section + Claim Banner + Footnote + Spend Gems CTA ---
                    const chestWrap = new Container();
                    chestWrap.position.set(contentX, sy);
                    const chestHi = new Graphics();
                    chestHi.eventMode = 'none';
                    let chy = 0;

                    if (claimBanner) {
                        const streakLabel = `🔥 ${tr(lang, 'dayStreakValue', { n: String(claimBanner.streakCount) })}`;
                        const line1 = `🎉 ${tr(lang, 'claimedBannerTitle', {
                            gems: String(claimBanner.gemsAwarded),
                            streak: streakLabel,
                        })}`;
                        const line1Node = createPopupText(
                            line1,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(11.5 * scale),
                                fontWeight: '900',
                                fill: 0xf8fafc,
                                align: 'center',
                                wordWrap: true,
                                wordWrapWidth: Math.max(120, contentW - 20),
                            },
                            rtl,
                        );
                        const line2Node = claimBanner.bonusUnlockedReward
                            ? createPopupText(
                                  `🎁 ${tr(lang, 'bonusUnlockedLine', {
                                      item: `${claimBanner.bonusUnlockedReward.itemIcon} ${claimBanner.bonusUnlockedReward.itemName}`,
                                  })}`,
                                  {
                                      fontFamily: POPUP_FONT_FAMILY,
                                      fontSize: Math.round(10.5 * scale),
                                      fontWeight: '800',
                                      fill: 0x00ff66,
                                      align: 'center',
                                      wordWrap: true,
                                      wordWrapWidth: Math.max(120, contentW - 20),
                                  },
                                  rtl,
                              )
                            : null;
                        const bh = 16 + Math.ceil(line1Node.height) + (line2Node ? 4 + Math.ceil(line2Node.height) : 0);
                        const bBg = new Graphics();
                        bBg.roundRect(0, chy, contentW, bh, 12).fill({ color: 0x071a29, alpha: 0.96 });
                        bBg.roundRect(0, chy, contentW, bh, 12).stroke({ color: 0xfc734d, width: 1.4, alpha: 0.78 });
                        line1Node.anchor.set(0.5, 0);
                        line1Node.position.set(contentW / 2, chy + 8);
                        chestWrap.addChild(bBg, line1Node);
                        if (line2Node) {
                            line2Node.anchor.set(0.5, 0);
                            line2Node.position.set(contentW / 2, chy + 8 + Math.ceil(line1Node.height) + 4);
                            chestWrap.addChild(line2Node);
                        }
                        chy += bh + Math.round(8 * scale);
                    }

                    const allComplete = areAllDailyMissionsComplete(prog.dailyMissions);
                    const claimedToday = prog.dailyMissions.claimedAll;
                    const chestLabel = claimedToday
                        ? `✅ ${tr(lang, 'claimChestBtnClaimed')}`
                        : allComplete
                        ? `🎁 ${tr(lang, 'claimChestBtnReady', { goal: String(BONUS_PROGRESS_GOAL) })}`
                        : tr(lang, 'claimChestBtnIncomplete');
                    const chestBtn = createActionButtonBox({
                        label: chestLabel,
                        w: contentW,
                        minH: 40,
                        fontSize: Math.round(12 * scale),
                        rtl,
                        variant: claimedToday ? 'success' : allComplete ? 'primary' : 'muted',
                        disabled: !allComplete || claimedToday,
                        onClick: handleClaimChest,
                        requestRender,
                    });
                    chestBtn.position.set(0, chy);
                    chestWrap.addChild(chestBtn);
                    chy += (chestBtn.hitArea as Rectangle).height + Math.round(7 * scale);

                    const goShopBtn = createActionButtonBox({
                        label: `🛍️ ${tr(lang, 'tabSpendGems')} (💎 ${prog.dailyStreak.streakCurrency})`,
                        w: contentW,
                        minH: 36,
                        fontSize: Math.round(11.5 * scale),
                        rtl,
                        variant: 'secondary',
                        onClick: () => {
                            activeTab = 'shop';
                            savedScrollY = 0;
                            renderPopup(false);
                        },
                        requestRender,
                    });
                    goShopBtn.position.set(0, chy);
                    chestWrap.addChild(goShopBtn);
                    chy += (goShopBtn.hitArea as Rectangle).height + Math.round(8 * scale);

                    const footStr = tr(lang, 'missionsFootnote', {
                        progress: String(prog.bonusProgress),
                        goal: String(BONUS_PROGRESS_GOAL),
                    });
                    const footNode = createPopupText(
                        footStr,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(9.5 * scale),
                            fontWeight: '600',
                            fill: 0xcbd5e1,
                            align: 'center',
                            wordWrap: true,
                            wordWrapWidth: Math.max(120, contentW - 12),
                        },
                        rtl,
                    );
                    footNode.anchor.set(0.5, 0);
                    footNode.position.set(contentW / 2, chy);
                    chestWrap.addChild(footNode, chestHi);
                    chy += Math.ceil(footNode.height) + 4;

                    sp.content.addChild(chestWrap);
                    cullEntries.push({ node: chestWrap, y: sy, height: chy });
                    let lastChestHi: boolean | null = null;
                    autoTargets.push({
                        container: chestWrap,
                        charCount: chestLabel.length + footStr.length,
                        drawHighlight: (act) => {
                            if (chestHi.destroyed || lastChestHi === act) return;
                            lastChestHi = act;
                            chestHi.clear();
                            if (act) {
                                chestHi.roundRect(-2, -2, contentW + 4, chy + 4, 12).stroke({
                                    color: 0xffb703,
                                    width: 2,
                                    alpha: 0.95,
                                });
                            }
                        },
                    });
                    sy += chy + itemGap;
                } else {
                    // --- TAB 2: SPEND GEMS COSMETIC SHOP ---
                    const infoBanner = new Container();
                    infoBanner.position.set(contentX, sy);
                    const infoStr = tr(lang, 'spendGemsBanner');
                    const infoTxt = createPopupText(
                        `💎 ${prog.dailyStreak.streakCurrency}  •  ${infoStr}`,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(10.5 * scale),
                            fontWeight: '800',
                            fill: 0x38bdf8,
                            align: 'center',
                            wordWrap: true,
                            wordWrapWidth: Math.max(120, contentW - 20),
                        },
                        rtl,
                    );
                    const ih = Math.max(28, Math.ceil(infoTxt.height) + 12);
                    const iBg = new Graphics();
                    iBg.roundRect(0, 0, contentW, ih, 10).fill({ color: 0x05121d, alpha: 0.96 });
                    iBg.roundRect(0, 0, contentW, ih, 10).stroke({ color: 0x0297de, width: 1.1, alpha: 0.4 });
                    infoTxt.anchor.set(0.5);
                    infoTxt.position.set(contentW / 2, ih / 2);
                    infoBanner.addChild(iBg, infoTxt);
                    sp.content.addChild(infoBanner);
                    cullEntries.push({ node: infoBanner, y: sy, height: ih });
                    autoTargets.push({ container: infoBanner, charCount: infoStr.length + 12 });
                    sy += ih + itemGap;

                    // Helper to render a cosmetic item card (Equipped / Equip / Unlock 💎 / Unlock Ad|Free)
                    const addCosmeticItemCard = (item: {
                        category: UnlockCategory;
                        id: string | number;
                        displayLabel: string;
                        itemName: string;
                        unlocked: boolean;
                        equippedNow: boolean;
                        amber?: boolean;
                    }) => {
                        const rowC = new Container();
                        rowC.position.set(contentX, sy);
                        const pad = Math.round(9 * scale);
                        const bg = new Graphics();
                        let actionRightW = 0;
                        const actionNodes: Container[] = [];

                        if (item.unlocked) {
                            const bw = Math.round(78 * scale);
                            const btn = createInteractiveChip({
                                label: item.equippedNow ? `✓ ${tr(lang, 'equippedLabel')}` : tr(lang, 'equipLabel'),
                                w: bw,
                                h: 28,
                                fontSize: Math.round(10 * scale),
                                rtl,
                                active: item.equippedNow,
                                activeFill: 0x00ff66,
                                activeBorder: 0x00ff66,
                                activeTextColor: 0x02070a,
                                onClick: () => equipCosmetic(item.category, item.id),
                                requestRender,
                            });
                            actionNodes.push(btn);
                            actionRightW = bw;
                        } else {
                            const cost = getUnlockGemCost(item.category, item.id);
                            const canAfford = prog.dailyStreak.streakCurrency >= cost;
                            const gemW = Math.round(62 * scale);
                            const adW = Math.round(96 * scale);
                            const gap = Math.round(5 * scale);
                            const gemBtn = createInteractiveChip({
                                label: `💎 ${cost}`,
                                w: gemW,
                                h: 28,
                                fontSize: Math.round(10 * scale),
                                rtl,
                                fill: canAfford ? 0x1e293b : 0x071826,
                                hoverFill: canAfford ? 0x334155 : 0x0c2438,
                                border: canAfford ? 0xe2e8f0 : 0x0297de,
                                textColor: canAfford ? 0xf8fafc : 0x38bdf8,
                                onClick: () => handleUnlockWithGems(item.category, item.id, item.itemName),
                                requestRender,
                            });
                            const adBtn = createInteractiveChip({
                                label: rewardedAdsOn ? `🎬 ${tr(lang, 'unlockAdLabel')}` : `🎁 ${tr(lang, 'freeUnlockLabel')}`,
                                w: adW,
                                h: 28,
                                fontSize: Math.round(9.5 * scale),
                                rtl,
                                fill: 0xfc734d,
                                hoverFill: 0xff8866,
                                border: 0xffb703,
                                textColor: 0x02070a,
                                onClick: () => handleUnlockWithAd(item.category, item.id, item.itemName),
                                requestRender,
                            });
                            actionNodes.push(gemBtn, adBtn);
                            actionRightW = gemW + gap + adW;
                        }

                        const titlePrefix = item.unlocked ? '' : '🔒 ';
                        const lblW = Math.max(90, contentW - pad * 2 - actionRightW - 8);
                        const lblText = createPopupText(
                            `${titlePrefix}${item.displayLabel}`,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(11 * scale),
                                fontWeight: item.equippedNow ? '900' : '700',
                                fill: item.equippedNow ? 0x00ff66 : item.unlocked ? 0xf8fafc : 0xe2e8f0,
                                align: rtl ? 'right' : 'left',
                                wordWrap: true,
                                wordWrapWidth: lblW,
                            },
                            rtl,
                        );
                        const btnsH = Math.max(...actionNodes.map((n) => (n.hitArea as Rectangle).height));
                        const rowH = Math.max(btnsH + pad * 2, Math.ceil(lblText.height) + pad * 2);

                        const staticCardC = new Container();
                        let lastRowHi: boolean | null = null;
                        const drawBorder = (hi: boolean) => {
                            if (bg.destroyed || lastRowHi === hi) return;
                            lastRowHi = hi;
                            bg.clear();
                            bg.roundRect(0, 0, contentW, rowH, 10).fill({ color: 0x05121d, alpha: 0.96 });
                            bg.roundRect(0, 0, contentW, rowH, 10).stroke({
                                color: hi
                                    ? 0xffb703
                                    : item.equippedNow
                                    ? 0x00ff66
                                    : item.amber
                                    ? 0xffb703
                                    : 0x0297de,
                                width: hi || item.equippedNow ? 1.6 : 1,
                                alpha: hi ? 0.95 : item.equippedNow ? 0.8 : item.amber ? 0.36 : 0.26,
                            });
                        };
                        drawBorder(false);

                        if (rtl) {
                            lblText.anchor.set(1, 0.5);
                            lblText.position.set(contentW - pad, rowH / 2);
                            let ax = pad;
                            for (const btn of actionNodes) {
                                const bh = (btn.hitArea as Rectangle).height;
                                const bw = (btn.hitArea as Rectangle).width;
                                btn.position.set(ax, Math.round((rowH - bh) / 2));
                                ax += bw + Math.round(5 * scale);
                            }
                        } else {
                            lblText.anchor.set(0, 0.5);
                            lblText.position.set(pad, rowH / 2);
                            let ax = contentW - pad - actionRightW;
                            for (const btn of actionNodes) {
                                const bh = (btn.hitArea as Rectangle).height;
                                const bw = (btn.hitArea as Rectangle).width;
                                btn.position.set(ax, Math.round((rowH - bh) / 2));
                                ax += bw + Math.round(5 * scale);
                            }
                        }

                        staticCardC.addChild(bg, lblText);
                        rowC.addChild(staticCardC, ...actionNodes);
                        sp.content.addChild(rowC);
                        cullEntries.push({ node: rowC, y: sy, height: rowH });
                        autoTargets.push({
                            container: rowC,
                            charCount: item.displayLabel.length + 12,
                            drawHighlight: drawBorder,
                        });
                        sy += rowH + Math.round(5 * scale);
                    };

                    // A. Token Styles section header + Preview SFX + Category subtabs + Champion Style
                    const tokenSecHeader = new Container();
                    tokenSecHeader.position.set(contentX, sy);
                    const tokCount = `${prog.unlockedTokens.length}/${TOKEN_STYLE_LIST.length}`;
                    const tokTitle = createPopupText(
                        `🎭 ${tr(lang, 'shopCatToken')} (${tokCount})`,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(12 * scale),
                            fontWeight: '900',
                            fill: 0x38bdf8,
                            align: rtl ? 'right' : 'left',
                            wordWrap: true,
                            wordWrapWidth: Math.max(100, contentW - 106),
                        },
                        rtl,
                    );
                    const previewBtn = createInteractiveChip({
                        label: `🔊 ${tr(lang, 'previewBtn')}`,
                        w: Math.round(88 * scale),
                        h: 26,
                        fontSize: Math.round(10 * scale),
                        rtl,
                        fill: 0x2c2105,
                        hoverFill: 0x453307,
                        border: 0xffb703,
                        textColor: 0xffb703,
                        onClick: () => {
                            const seat = previewSeatIdx % 4;
                            previewSeatIdx = (previewSeatIdx + 1) % 4;
                            sfx.playTokenPreviewSfx(equipped.tokenStyle, seat, equipped.humanGenderMode);
                        },
                        requestRender,
                    });
                    const th = Math.max(28, Math.ceil(tokTitle.height) + 4);
                    if (rtl) {
                        previewBtn.position.set(0, Math.round((th - 26) / 2));
                        tokTitle.anchor.set(1, 0.5);
                        tokTitle.position.set(contentW, th / 2);
                    } else {
                        tokTitle.anchor.set(0, 0.5);
                        tokTitle.position.set(0, th / 2);
                        previewBtn.position.set(contentW - Math.round(88 * scale), Math.round((th - 26) / 2));
                    }
                    tokenSecHeader.addChild(tokTitle, previewBtn);
                    sp.content.addChild(tokenSecHeader);
                    cullEntries.push({ node: tokenSecHeader, y: sy, height: th });
                    autoTargets.push({ container: tokenSecHeader, charCount: 28 });
                    sy += th + Math.round(5 * scale);

                    // Token category subtabs
                    const subTabDefs: Array<{ id: TokenSubTab; label: string }> = [
                        { id: 'all', label: tr(lang, 'shopSubAll') },
                        { id: 'marvel', label: `🛡️ ${tr(lang, 'shopSubGuardians')}` },
                        { id: 'human', label: `🧍 ${tr(lang, 'shopSubChampions')}` },
                        { id: 'animal', label: `🐾 ${tr(lang, 'shopSubAnimals')}` },
                    ];
                    const ordSubTabs = rtl ? [...subTabDefs].reverse() : subTabDefs;
                    const subGap = Math.round(4 * scale);
                    const subW = Math.floor((contentW - subGap * 3) / 4);
                    const subBar = new Container();
                    subBar.position.set(contentX, sy);
                    let subH = 26;
                    ordSubTabs.forEach((st, idx) => {
                        const c = createInteractiveChip({
                            label: st.label,
                            w: subW,
                            h: 26,
                            fontSize: Math.round(9.5 * scale),
                            rtl,
                            active: tokenSubTab === st.id,
                            onClick: () => {
                                if (tokenSubTab === st.id) return;
                                tokenSubTab = st.id;
                                renderPopup(true);
                            },
                            requestRender,
                        });
                        c.position.set(idx * (subW + subGap), 0);
                        subH = Math.max(subH, (c.hitArea as Rectangle).height);
                        subBar.addChild(c);
                    });
                    sp.content.addChild(subBar);
                    cullEntries.push({ node: subBar, y: sy, height: subH });
                    sy += subH + Math.round(6 * scale);

                    // Classic
                    for (const tk of TOKEN_STYLE_LIST.filter((t) => t.category === 'classic')) {
                        addCosmeticItemCard({
                            category: 'token',
                            id: tk.id,
                            displayLabel: `${tk.icon} ${tk.name}`,
                            itemName: tk.name,
                            unlocked: prog.unlockedTokens.includes(tk.id),
                            equippedNow: equipped.tokenStyle === tk.id,
                        });
                    }

                    // Guardians
                    if (tokenSubTab === 'all' || tokenSubTab === 'marvel') {
                        const gLbl = createPopupText(
                            tr(lang, 'shopGroupGuardians'),
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10.5 * scale),
                                fontWeight: '900',
                                fill: 0xfc734d,
                                align: rtl ? 'right' : 'left',
                            },
                            rtl,
                        );
                        gLbl.anchor.set(rtl ? 1 : 0, 0);
                        gLbl.position.set(rtl ? contentX + contentW : contentX, sy + 2);
                        sp.content.addChild(gLbl);
                        sy += Math.ceil(gLbl.height) + 6;
                        for (const tk of TOKEN_STYLE_LIST.filter((t) => t.category === 'marvel')) {
                            addCosmeticItemCard({
                                category: 'token',
                                id: tk.id,
                                displayLabel: `${tk.icon} ${tk.name}`,
                                itemName: tk.name,
                                unlocked: prog.unlockedTokens.includes(tk.id),
                                equippedNow: equipped.tokenStyle === tk.id,
                                amber: true,
                            });
                        }
                    }

                    // Champions (+ Gender picker)
                    if (tokenSubTab === 'all' || tokenSubTab === 'human') {
                        const cLbl = createPopupText(
                            tr(lang, 'shopGroupChampions'),
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10.5 * scale),
                                fontWeight: '900',
                                fill: 0xcbd5e1,
                                align: rtl ? 'right' : 'left',
                            },
                            rtl,
                        );
                        cLbl.anchor.set(rtl ? 1 : 0, 0);
                        cLbl.position.set(rtl ? contentX + contentW : contentX, sy + 2);
                        sp.content.addChild(cLbl);
                        sy += Math.ceil(cLbl.height) + 4;

                        // Champion Style: Auto / Girl / Boy
                        const genRow = new Container();
                        genRow.position.set(contentX, sy);
                        const genTitle = createPopupText(
                            tr(lang, 'championStyleLabel'),
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10 * scale),
                                fontWeight: '800',
                                fill: 0x38bdf8,
                                align: rtl ? 'right' : 'left',
                            },
                            rtl,
                        );
                        const gmList: Array<{ id: HumanGenderMode; label: string }> = [
                            { id: 'auto', label: tr(lang, 'styleAuto') },
                            { id: 'girl', label: tr(lang, 'styleGirl') },
                            { id: 'boy', label: tr(lang, 'styleBoy') },
                        ];
                        const ordGm = rtl ? [...gmList].reverse() : gmList;
                        const gmW = Math.round(52 * scale);
                        const gmGap = Math.round(4 * scale);
                        const gmClusterW = gmW * 3 + gmGap * 2;
                        const gh = Math.max(26, Math.ceil(genTitle.height) + 4);
                        if (rtl) {
                            genTitle.anchor.set(1, 0.5);
                            genTitle.position.set(contentW, gh / 2);
                            ordGm.forEach((gm, idx) => {
                                const c = createInteractiveChip({
                                    label: gm.label,
                                    w: gmW,
                                    h: 24,
                                    fontSize: Math.round(9.5 * scale),
                                    rtl,
                                    active: equipped.humanGenderMode === gm.id,
                                    onClick: () => {
                                        if (cfg.sampleMode) sampleEquippedGender = gm.id;
                                        else store.patchSettings({ humanGenderMode: gm.id });
                                        renderPopup(true);
                                    },
                                    requestRender,
                                });
                                c.position.set(idx * (gmW + gmGap), Math.round((gh - 24) / 2));
                                genRow.addChild(c);
                            });
                        } else {
                            genTitle.anchor.set(0, 0.5);
                            genTitle.position.set(0, gh / 2);
                            ordGm.forEach((gm, idx) => {
                                const c = createInteractiveChip({
                                    label: gm.label,
                                    w: gmW,
                                    h: 24,
                                    fontSize: Math.round(9.5 * scale),
                                    rtl,
                                    active: equipped.humanGenderMode === gm.id,
                                    onClick: () => {
                                        if (cfg.sampleMode) sampleEquippedGender = gm.id;
                                        else store.patchSettings({ humanGenderMode: gm.id });
                                        renderPopup(true);
                                    },
                                    requestRender,
                                });
                                c.position.set(contentW - gmClusterW + idx * (gmW + gmGap), Math.round((gh - 24) / 2));
                                genRow.addChild(c);
                            });
                        }
                        genRow.addChild(genTitle);
                        sp.content.addChild(genRow);
                        cullEntries.push({ node: genRow, y: sy, height: gh });
                        sy += gh + 5;

                        for (const tk of TOKEN_STYLE_LIST.filter((t) => t.category === 'human')) {
                            addCosmeticItemCard({
                                category: 'token',
                                id: tk.id,
                                displayLabel: `${tk.icon} ${tk.name}`,
                                itemName: tk.name,
                                unlocked: prog.unlockedTokens.includes(tk.id),
                                equippedNow: equipped.tokenStyle === tk.id,
                            });
                        }
                    }

                    // Animals
                    if (tokenSubTab === 'all' || tokenSubTab === 'animal') {
                        const aLbl = createPopupText(
                            tr(lang, 'shopGroupAnimals'),
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: Math.round(10.5 * scale),
                                fontWeight: '900',
                                fill: 0xcbd5e1,
                                align: rtl ? 'right' : 'left',
                            },
                            rtl,
                        );
                        aLbl.anchor.set(rtl ? 1 : 0, 0);
                        aLbl.position.set(rtl ? contentX + contentW : contentX, sy + 2);
                        sp.content.addChild(aLbl);
                        const aH = Math.ceil(aLbl.height) + 2;
                        cullEntries.push({ node: aLbl, y: sy, height: aH });
                        sy += aH + 4;
                        for (const tk of TOKEN_STYLE_LIST.filter((t) => t.category === 'animal')) {
                            addCosmeticItemCard({
                                category: 'token',
                                id: tk.id,
                                displayLabel: `${tk.icon} ${tk.name}`,
                                itemName: tk.name,
                                unlocked: prog.unlockedTokens.includes(tk.id),
                                equippedNow: equipped.tokenStyle === tk.id,
                            });
                        }
                    }

                    // B. Background Arenas
                    sy += 6;
                    const bgHdr = createPopupText(
                        `🖼️ ${tr(lang, 'shopCatBg')} (${prog.unlockedBgs.length}/${BG_NAMES.length})`,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(12 * scale),
                            fontWeight: '900',
                            fill: 0x38bdf8,
                            align: rtl ? 'right' : 'left',
                        },
                        rtl,
                    );
                    bgHdr.anchor.set(rtl ? 1 : 0, 0);
                    bgHdr.position.set(rtl ? contentX + contentW : contentX, sy);
                    sp.content.addChild(bgHdr);
                    const bgHdrH = Math.ceil(bgHdr.height);
                    cullEntries.push({ node: bgHdr, y: sy, height: bgHdrH });
                    sy += bgHdrH + 6;
                    BG_NAMES.forEach((bgName, i) => {
                        addCosmeticItemCard({
                            category: 'bg',
                            id: i,
                            displayLabel: bgName,
                            itemName: bgName,
                            unlocked: prog.unlockedBgs.includes(i),
                            equippedNow: equipped.bg === i,
                        });
                    });

                    // C. Board Layouts
                    sy += 6;
                    const brdHdr = createPopupText(
                        `🏁 ${tr(lang, 'shopCatBoard')} (${prog.unlockedBoardThemes.length}/${BOARD_THEME_LIST.length})`,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(12 * scale),
                            fontWeight: '900',
                            fill: 0x38bdf8,
                            align: rtl ? 'right' : 'left',
                        },
                        rtl,
                    );
                    brdHdr.anchor.set(rtl ? 1 : 0, 0);
                    brdHdr.position.set(rtl ? contentX + contentW : contentX, sy);
                    sp.content.addChild(brdHdr);
                    const brdHdrH = Math.ceil(brdHdr.height);
                    cullEntries.push({ node: brdHdr, y: sy, height: brdHdrH });
                    sy += brdHdrH + 6;
                    for (const theme of BOARD_THEME_LIST) {
                        addCosmeticItemCard({
                            category: 'board',
                            id: theme.id,
                            displayLabel: `${theme.icon} ${theme.name}`,
                            itemName: theme.name,
                            unlocked: prog.unlockedBoardThemes.includes(theme.id),
                            equippedNow: equipped.boardTheme === theme.id,
                        });
                    }

                    // D. Dice Skins
                    sy += 6;
                    const diceHdr = createPopupText(
                        `🎲 ${tr(lang, 'shopCatDice')} (${prog.unlockedDiceStyles.length}/${DICE_STYLE_LIST.length})`,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(12 * scale),
                            fontWeight: '900',
                            fill: 0x38bdf8,
                            align: rtl ? 'right' : 'left',
                        },
                        rtl,
                    );
                    diceHdr.anchor.set(rtl ? 1 : 0, 0);
                    diceHdr.position.set(rtl ? contentX + contentW : contentX, sy);
                    sp.content.addChild(diceHdr);
                    const diceHdrH = Math.ceil(diceHdr.height);
                    cullEntries.push({ node: diceHdr, y: sy, height: diceHdrH });
                    sy += diceHdrH + 6;
                    for (const ds of DICE_STYLE_LIST) {
                        addCosmeticItemCard({
                            category: 'dice',
                            id: ds.id,
                            displayLabel: `🎲 ${ds.name}`,
                            itemName: ds.name,
                            unlocked: prog.unlockedDiceStyles.includes(ds.id),
                            equippedNow: equipped.diceStyle === ds.id,
                            amber: true,
                        });
                    }
                }

                const totalContentH = Math.ceil(sy + 6);
                const actualViewportH = Math.min(scrollAvailH, Math.max(120, totalContentH));
                if (actualViewportH !== scrollAvailH) {
                    sp.setViewportSize(innerW, actualViewportH, rtl);
                }
                sp.setContentHeight(totalContentH);
                sp.setItems(autoTargets.map((t) => t.container));
                sp.registerCullNodes(cullEntries);
                autoHelper.setItems(autoTargets);
                if (preserveScroll && savedScrollY > 0) {
                    sp.scrollTo(savedScrollY);
                }

                bodyC.addChild(sp.container);
                return { node: bodyC, height: cy + actualViewportH };
            },
        });
            },
            { language: lang },
        );
    };

    const show = (config: PixiInfoModalShowConfig) => {
        if (destroyed) return;
        autoHelper.stop(false);
        stopClock();
        unsubProg();
        unsubStore();

        currentConfig = config;
        activeTab = 'tasks';
        tokenSubTab = 'all';
        claimBanner = null;
        shopToast = null;
        savedScrollY = 0;

        if (config.sampleMode) {
            sampleProg = buildSampleProgression();
            sampleEquippedToken = 'default';
            sampleEquippedGender = 'auto';
            sampleEquippedBg = 0;
            sampleEquippedBoard = 'classic';
            sampleEquippedDice = 'classic';
            lastDateKey = getLocalDateKey(Date.now());
        } else {
            ensureDailyMissionsCurrent(Date.now());
            void preloadRewardedAd('settings_unlock_dice');
            lastDateKey = getLocalDateKey(Date.now());
            unsubProg = subscribeProgression(() => {
                if (!destroyed && popup.isVisible() && !currentConfig?.sampleMode) {
                    renderPopup(true);
                }
            });
            let prevLang = store.get().settings.lang;
            let prevTokens = store.get().settings.tokenStyle;
            let prevGender = store.get().settings.humanGenderMode;
            let prevBg = store.get().settings.bg;
            let prevBoard = store.get().settings.boardTheme;
            let prevDice = store.get().settings.diceStyle;
            unsubStore = store.subscribe(() => {
                if (destroyed || !popup.isVisible() || currentConfig?.sampleMode) return;
                const s = store.get().settings;
                if (
                    s.lang !== prevLang ||
                    s.tokenStyle !== prevTokens ||
                    s.humanGenderMode !== prevGender ||
                    s.bg !== prevBg ||
                    s.boardTheme !== prevBoard ||
                    s.diceStyle !== prevDice
                ) {
                    prevLang = s.lang;
                    prevTokens = s.tokenStyle;
                    prevGender = s.humanGenderMode;
                    prevBg = s.bg;
                    prevBoard = s.boardTheme;
                    prevDice = s.diceStyle;
                    currentConfig = { ...currentConfig!, lang: s.lang };
                    renderPopup(true);
                }
            });
        }

        // Update countdown in-place every 1s without resetting scroll position or rebuilding layout
        tickInterval = window.setInterval(() => {
            if (destroyed || !popup.isVisible() || !currentConfig) return;
            const now = Date.now();
            const dk = getLocalDateKey(now);
            if (!currentConfig.sampleMode && dk !== lastDateKey) {
                lastDateKey = dk;
                ensureDailyMissionsCurrent(now);
                return;
            }
            if (
                activeTab === 'tasks' &&
                countdownNode &&
                !countdownNode.destroyed &&
                (!countdownBounds || !activeScrollPanel || activeScrollPanel.isBoundsVisible(countdownBounds.y, countdownBounds.height, 24))
            ) {
                countdownNode.text = `⏳ ${formatMidnightTimer(getMsUntilLocalMidnight(now))}`;
                requestRender();
            }
        }, 1000);

        if (config.autoPlaySpeed) autoHelper.speed = config.autoPlaySpeed;
        autoHelper.mode = config.autoPlay ? 'playing' : 'off';

        renderPopup(false);
        config.onAutoPlayChange?.(autoHelper.mode);
        if (autoHelper.mode === 'playing') {
            autoHelper.scheduleFrom(0);
        }
    };

    const hide = () => {
        autoHelper.stop(true);
        stopClock();
        unsubProg();
        unsubStore();
        cleanupScrollPanel();
        currentConfig = null;
        popup.hide();
    };

    return {
        container: popup.container,
        show,
        hide,
        resize() {
            if (!destroyed && popup.isVisible() && currentConfig) {
                renderPopup(true);
                if (autoHelper.mode === 'playing') {
                    autoHelper.scheduleFrom(autoHelper.resumeIdx);
                }
            }
        },
        setLang(nextLang: string) {
            if (destroyed || !currentConfig || currentConfig.lang === nextLang) return;
            currentConfig = { ...currentConfig, lang: nextLang };
            if (popup.isVisible()) {
                renderPopup(true);
                if (autoHelper.mode === 'playing') {
                    autoHelper.scheduleFrom(autoHelper.resumeIdx);
                }
            }
        },
        setAutoPlay(enabled: boolean, speed?: PixiAutoPlaySpeed) {
            if (destroyed) return;
            autoHelper.start(enabled, speed);
            if (popup.isVisible()) {
                renderPopup(true);
            }
        },
        setAutoPlaySpeed(speed: PixiAutoPlaySpeed) {
            if (destroyed) return;
            autoHelper.setSpeed(speed);
        },
        resumeAutoPlay() {
            autoHelper.resume();
        },
        getAutoPlayMode() {
            return autoHelper.mode;
        },
        isVisible() {
            return popup.isVisible();
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            autoHelper.stop(false);
            stopClock();
            unsubProg();
            unsubStore();
            cleanupScrollPanel();
            currentConfig = null;
            popup.destroy();
        },
    };
}

// ============================================================================
// 3. PRIVACY POLICY, VOICE RULES & DATA SAFETY (Pixi)
// ============================================================================
export function createPixiPrivacySafetyPopup(
    app: Application,
    parentLayer: Container,
): PixiInfoModalController {
    const popup: PixiPopupController = createPixiPopup(app, parentLayer);
    let currentConfig: PixiInfoModalShowConfig | null = null;
    let activeScrollPanel: PixiScrollPanelController | null = null;
    let savedScrollY = 0;
    let destroyed = false;

    const cleanupScrollPanel = () => {
        if (activeScrollPanel) {
            try {
                savedScrollY = activeScrollPanel.getScrollY();
            } catch {}
            activeScrollPanel.destroy();
            activeScrollPanel = null;
        }
    };

    const requestRender = () => {
        if (destroyed) return;
        scheduleSafePixiRender(app);
    };

    const autoHelper = new AutoPlaySequenceHelper({
        getScrollPanel: () => activeScrollPanel,
        onPauseUiRefresh: () => renderPopup(true),
        onModeChange: (m) => currentConfig?.onAutoPlayChange?.(m),
        isActiveVisible: () => !destroyed && popup.isVisible(),
        requestRender,
    });

    const handleClose = () => {
        const onClose = currentConfig?.onClose;
        hide();
        onClose?.();
    };

    const renderPopup = (preserveScroll: boolean) => {
        if (destroyed || !currentConfig) return;
        const cfg = currentConfig;
        runWithDevUiScaleFallback(
            'pixiPrivacy.renderPopup',
            () => {
        const lang = cfg.lang || 'en';
        const rtl = isRtlLang(lang);
        if (!preserveScroll) {
            savedScrollY = 0;
        }

        popup.show({
            icon: '🛡️',
            title: tr(lang, 'privacyTitle'),
            rtl,
            wide: true,
            showCloseButton: true,
            onClose: handleClose,
            borderColor: 0x0297de,
            titleColor: 0xf8fafc,
            backdropAlpha: 0.86,
            autoPlayPaused: autoHelper.mode === 'paused',
            resumeLabel: tr(lang, 'resumeAutoPlay'),
            onResumeAutoPlay: () => autoHelper.resume(),
            onHide: () => {
                cleanupScrollPanel();
            },
            buttons: [
                {
                    id: 'got_it',
                    label: tr(lang, 'privacyGotIt'),
                    variant: 'primary',
                    onClick: handleClose,
                },
            ],
            renderBody: ({ innerW, maxBodyH, scale }) => {
                if (activeScrollPanel) {
                    savedScrollY = preserveScroll ? activeScrollPanel.getScrollY() : 0;
                    activeScrollPanel.destroy();
                    activeScrollPanel = null;
                }

                const bodyC = new Container();
                const sp = createPixiScrollPanel({
                    app,
                    width: innerW,
                    height: maxBodyH,
                    rtl,
                    showScrollbar: true,
                    scrollbarWidth: 6,
                    enableKeyboardArrows: true,
                    onUserInteract: () => autoHelper.pauseFromUser(),
                    onRequestRender: requestRender,
                });
                sp.container.position.set(0, 0);
                activeScrollPanel = sp;

                const contentW = sp.getContentWidth();
                const contentX = rtl ? innerW - contentW : 0;
                const itemGap = Math.round(9 * scale);
                let sy = 2;
                const autoTargets: AutoPlayItemTarget[] = [];
                const cullEntries: PixiScrollCullEntry[] = [];
                const cacheEntries: PixiScrollCacheEntry[] = [];

                // Item 0: Translated top note ("Full text is in English")
                const noteStr = `🌐  ${tr(lang, 'fullTextEnglishNote')}`;
                const noteTxt = createPopupText(
                    noteStr,
                    {
                        fontFamily: POPUP_FONT_FAMILY,
                        fontSize: Math.round(11 * scale),
                        fontWeight: '800',
                        fill: 0x38bdf8,
                        align: 'center',
                        wordWrap: true,
                        wordWrapWidth: Math.max(120, contentW - 22),
                    },
                    rtl,
                );
                const noteH = Math.max(28, Math.ceil(noteTxt.height) + 12);
                const noteC = new Container();
                noteC.position.set(contentX, sy);
                const noteBg = new Graphics();
                let lastNoteHi: boolean | null = null;
                const drawNote = (hi: boolean) => {
                    if (noteBg.destroyed || lastNoteHi === hi) return;
                    lastNoteHi = hi;
                    noteBg.clear();
                    noteBg.roundRect(0, 0, contentW, noteH, 10).fill({ color: 0x05121d, alpha: 0.96 });
                    noteBg.roundRect(0, 0, contentW, noteH, 10).stroke({
                        color: hi ? 0xffb703 : 0x0297de,
                        width: hi ? 1.8 : 1.1,
                        alpha: hi ? 0.95 : 0.45,
                    });
                };
                drawNote(false);
                noteTxt.anchor.set(0.5);
                noteTxt.position.set(contentW / 2, noteH / 2);
                noteC.addChild(noteBg, noteTxt);
                sp.content.addChild(noteC);
                cullEntries.push({ node: noteC, y: sy, height: noteH });
                autoTargets.push({ container: noteC, charCount: noteStr.length, drawHighlight: drawNote });
                sy += noteH + itemGap;

                // Items 1..4: Exact English Privacy Policy Sections (kept strictly LTR for English prose readability)
                for (const sec of PRIVACY_POLICY_SECTIONS) {
                    const secC = new Container();
                    secC.position.set(contentX, sy);
                    const secBg = new Graphics();
                    const pad = Math.round(12 * scale);
                    const secInnerW = Math.max(140, contentW - pad * 2);

                    let iy = pad;
                    let totalChars = sec.heading.length;
                    const secNodes: Container[] = [];

                    const headingTxt = createPopupText(
                        sec.heading,
                        {
                            fontFamily: POPUP_FONT_FAMILY,
                            fontSize: Math.round(12 * scale),
                            fontWeight: '900',
                            fill: sec.headingColor,
                            align: 'left',
                            wordWrap: true,
                            wordWrapWidth: secInnerW,
                        },
                        false,
                    );
                    headingTxt.anchor.set(0, 0);
                    headingTxt.position.set(pad, iy);
                    secNodes.push(headingTxt);
                    iy += Math.ceil(headingTxt.height) + 7;

                    if (sec.bullets) {
                        const bulletFontSize = Math.round(11 * scale);
                        for (let bi = 0; bi < sec.bullets.length; bi++) {
                            const bStr = sec.bullets[bi];
                            totalChars += bStr.length;
                            const bulletDot = new Text({
                                text: '•',
                                style: {
                                    fontFamily: POPUP_FONT_FAMILY,
                                    fontSize: bulletFontSize,
                                    fontWeight: '900',
                                    fill: sec.headingColor,
                                },
                            });
                            bulletDot.anchor.set(0, 0);
                            bulletDot.position.set(pad + 2, iy);

                            const bText = createPopupText(
                                bStr,
                                {
                                    fontFamily: POPUP_FONT_FAMILY,
                                    fontSize: bulletFontSize,
                                    fontWeight: '600',
                                    fill: 0xe2e8f0,
                                    align: 'left',
                                    lineHeight: Math.round(bulletFontSize * 1.42),
                                    wordWrap: true,
                                    wordWrapWidth: Math.max(120, secInnerW - 14),
                                },
                                false,
                            );
                            bText.anchor.set(0, 0);
                            bText.position.set(pad + 14, iy);
                            secNodes.push(bulletDot, bText);
                            iy += Math.max(Math.ceil(bulletDot.height), Math.ceil(bText.height)) + (bi < sec.bullets.length - 1 ? 6 : 0);
                        }
                    } else if (sec.paragraph) {
                        totalChars += sec.paragraph.length;
                        const pFontSize = Math.round(11 * scale);
                        const pText = createPopupText(
                            sec.paragraph,
                            {
                                fontFamily: POPUP_FONT_FAMILY,
                                fontSize: pFontSize,
                                fontWeight: '600',
                                fill: 0xe2e8f0,
                                align: 'left',
                                lineHeight: Math.round(pFontSize * 1.44),
                                wordWrap: true,
                                wordWrapWidth: secInnerW,
                            },
                            false,
                        );
                        pText.anchor.set(0, 0);
                        pText.position.set(pad, iy);
                        secNodes.push(pText);
                        iy += Math.ceil(pText.height);
                    }

                    const secH = iy + pad;
                    secBg.roundRect(0, 0, contentW, secH, 12).fill({ color: 0x071a29, alpha: 0.96 });
                    secBg.roundRect(0, 0, contentW, secH, 12).stroke({
                        color: 0x0297de,
                        width: 1.1,
                        alpha: 0.34,
                    });
                    const secStaticC = new Container();
                    secStaticC.addChild(secBg, ...secNodes);

                    const secHiBorder = new Graphics();
                    secHiBorder.eventMode = 'none';
                    let lastSecHi: boolean | null = null;
                    const drawSecBg = (hi: boolean) => {
                        if (secHiBorder.destroyed || lastSecHi === hi) return;
                        lastSecHi = hi;
                        secHiBorder.clear();
                        if (hi) {
                            secHiBorder.roundRect(0, 0, contentW, secH, 12).stroke({
                                color: 0xffb703,
                                width: 2,
                                alpha: 0.95,
                            });
                        }
                    };
                    secC.addChild(secStaticC, secHiBorder);
                    sp.content.addChild(secC);
                    cullEntries.push({ node: secC, y: sy, height: secH });
                    cacheEntries.push({ node: secStaticC, y: sy, height: secH, width: contentW });
                    autoTargets.push({ container: secC, charCount: totalChars, drawHighlight: drawSecBg });
                    sy += secH + itemGap;
                }

                const totalContentH = Math.ceil(sy + 4);
                const actualViewportH = Math.min(maxBodyH, Math.max(Math.min(maxBodyH, 96), totalContentH));
                if (actualViewportH !== maxBodyH) {
                    sp.setViewportSize(innerW, actualViewportH, rtl);
                }
                sp.setContentHeight(totalContentH);
                sp.setItems(autoTargets.map((t) => t.container));
                sp.registerCullNodes(cullEntries);
                sp.registerCacheableNodes(cacheEntries);
                autoHelper.setItems(autoTargets);
                if (preserveScroll && savedScrollY > 0) {
                    sp.scrollTo(savedScrollY);
                }

                bodyC.addChild(sp.container);
                return { node: bodyC, height: actualViewportH };
            },
        });
            },
            { stepId: 'privacy', language: currentConfig?.lang },
        );
    };

    const show = (config: PixiInfoModalShowConfig) => {
        if (destroyed) return;
        autoHelper.stop(false);
        currentConfig = config;
        savedScrollY = 0;

        if (config.autoPlaySpeed) autoHelper.speed = config.autoPlaySpeed;
        autoHelper.mode = config.autoPlay ? 'playing' : 'off';

        renderPopup(false);
        config.onAutoPlayChange?.(autoHelper.mode);
        if (autoHelper.mode === 'playing') {
            autoHelper.scheduleFrom(0);
        }
    };

    const hide = () => {
        autoHelper.stop(true);
        cleanupScrollPanel();
        currentConfig = null;
        popup.hide();
    };

    return {
        container: popup.container,
        show,
        hide,
        resize() {
            if (!destroyed && popup.isVisible() && currentConfig) {
                renderPopup(true);
                if (autoHelper.mode === 'playing') {
                    autoHelper.scheduleFrom(autoHelper.resumeIdx);
                }
            }
        },
        setLang(nextLang: string) {
            if (destroyed || !currentConfig || currentConfig.lang === nextLang) return;
            currentConfig = { ...currentConfig, lang: nextLang };
            if (popup.isVisible()) {
                renderPopup(true);
                if (autoHelper.mode === 'playing') {
                    autoHelper.scheduleFrom(autoHelper.resumeIdx);
                }
            }
        },
        setAutoPlay(enabled: boolean, speed?: PixiAutoPlaySpeed) {
            if (destroyed) return;
            autoHelper.start(enabled, speed);
            if (popup.isVisible()) {
                renderPopup(true);
            }
        },
        setAutoPlaySpeed(speed: PixiAutoPlaySpeed) {
            if (destroyed) return;
            autoHelper.setSpeed(speed);
        },
        resumeAutoPlay() {
            autoHelper.resume();
        },
        getAutoPlayMode() {
            return autoHelper.mode;
        },
        isVisible() {
            return popup.isVisible();
        },
        destroy() {
            if (destroyed) return;
            destroyed = true;
            autoHelper.stop(false);
            cleanupScrollPanel();
            currentConfig = null;
            popup.destroy();
        },
    };
}
