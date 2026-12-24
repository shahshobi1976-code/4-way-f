// Authoritative "Play All" playlist definition and balanced 4-part chunk breakdown.
// Plays howto_basics, all 13 rule lessons, all 9 strategy lessons, and the 108-step Settings Tour in exact Demo menu order.

import { tr } from '../i18n';
import {
    ACTIVE_DEMO_LESSONS,
    ALL_DEMO_RULE_SEEDS,
    type ActiveDemoLessonId,
} from './demoLessonData';
import { SETTINGS_REGISTRY } from './settingsRegistry';
import { getDemoUiText } from './demoLessonText';

export interface DemoPlaylistItem {
    index: number;
    kind: 'demo_board' | 'settings_tour';
    lessonId: ActiveDemoLessonId | 'settings_tour';
    titleKey: string;
    totalSteps: number;
}

export interface DemoPlaylistRange {
    startItemIndex: number;
    /** 0-based inclusive start step inside startItemIndex */
    startStep: number;
    endItemIndex: number;
    /** 0-based inclusive end step inside endItemIndex */
    endStep: number;
}

export interface DemoPlaylistChunkSpec {
    part: 1 | 2 | 3 | 4;
    id: string;
    slug: string;
    name: string;
    range: DemoPlaylistRange;
    stepCount: number;
}

const RULE_IDS_IN_ORDER: ActiveDemoLessonId[] = ALL_DEMO_RULE_SEEDS
    .filter((s) => s.category === 'rules' && s.activeLessonId)
    .map((s) => s.activeLessonId as ActiveDemoLessonId);

const STRATEGY_IDS_IN_ORDER: ActiveDemoLessonId[] = ALL_DEMO_RULE_SEEDS
    .filter((s) => s.category === 'strategy' && s.activeLessonId)
    .map((s) => s.activeLessonId as ActiveDemoLessonId);

const RAW_ITEMS: Array<{
    kind: 'demo_board' | 'settings_tour';
    lessonId: ActiveDemoLessonId | 'settings_tour';
    titleKey: string;
    totalSteps: number;
}> = [
    {
        kind: 'demo_board',
        lessonId: 'howto_basics',
        titleKey: 'demoHowToTitle',
        totalSteps: ACTIVE_DEMO_LESSONS.howto_basics.steps.length,
    },
    ...RULE_IDS_IN_ORDER.map((ruleId) => ({
        kind: 'demo_board' as const,
        lessonId: ruleId,
        titleKey: `demoRuleTitle_${ruleId}`,
        totalSteps: ACTIVE_DEMO_LESSONS[ruleId].steps.length,
    })),
    ...STRATEGY_IDS_IN_ORDER.map((stratId) => ({
        kind: 'demo_board' as const,
        lessonId: stratId,
        titleKey: `demoStratTitle_${stratId}`,
        totalSteps: ACTIVE_DEMO_LESSONS[stratId].steps.length,
    })),
    {
        kind: 'settings_tour',
        lessonId: 'settings_tour',
        titleKey: 'demoSettingsTourTitle',
        totalSteps: SETTINGS_REGISTRY.length,
    },
];

export const DEMO_PLAYLIST_ITEMS: readonly DemoPlaylistItem[] = RAW_ITEMS.map((item, index) => ({
    ...item,
    index,
}));

export const DEMO_PLAYLIST_TOTAL_STEPS: number = DEMO_PLAYLIST_ITEMS.reduce(
    (sum, item) => sum + item.totalSteps,
    0,
);

export const FULL_PLAYLIST_RANGE: DemoPlaylistRange = {
    startItemIndex: 0,
    startStep: 0,
    endItemIndex: Math.max(0, DEMO_PLAYLIST_ITEMS.length - 1),
    endStep: Math.max(0, (DEMO_PLAYLIST_ITEMS[DEMO_PLAYLIST_ITEMS.length - 1]?.totalSteps ?? 1) - 1),
};

export function countStepsInPlaylistRange(range: DemoPlaylistRange): number {
    let total = 0;
    for (let i = range.startItemIndex; i <= range.endItemIndex; i++) {
        const item = DEMO_PLAYLIST_ITEMS[i];
        if (!item) continue;
        const lo = i === range.startItemIndex ? Math.max(0, range.startStep) : 0;
        const hi =
            i === range.endItemIndex
                ? Math.min(item.totalSteps - 1, range.endStep)
                : item.totalSteps - 1;
        if (hi >= lo) total += hi - lo + 1;
    }
    return total;
}

/**
 * Splits a linear global step range [globalStart..globalEnd] (0-based inclusive)
 * into a DemoPlaylistRange pointing to exact item/step indices.
 */
function globalStepToItemPos(globalIdx: number): { itemIndex: number; stepIndex: number } {
    let cursor = Math.max(0, Math.min(DEMO_PLAYLIST_TOTAL_STEPS - 1, Math.round(globalIdx)));
    for (let i = 0; i < DEMO_PLAYLIST_ITEMS.length; i++) {
        const count = DEMO_PLAYLIST_ITEMS[i].totalSteps;
        if (cursor < count) {
            return { itemIndex: i, stepIndex: cursor };
        }
        cursor -= count;
    }
    const lastIdx = Math.max(0, DEMO_PLAYLIST_ITEMS.length - 1);
    return {
        itemIndex: lastIdx,
        stepIndex: Math.max(0, (DEMO_PLAYLIST_ITEMS[lastIdx]?.totalSteps ?? 1) - 1),
    };
}

function buildBalancedPlayAllChunks(): DemoPlaylistChunkSpec[] {
    const total = DEMO_PLAYLIST_TOTAL_STEPS;
    const base = Math.floor(total / 4);
    const rem = total % 4;
    const out: DemoPlaylistChunkSpec[] = [];
    let cursor = 0;
    for (let p = 0; p < 4; p++) {
        const count = base + (p < rem ? 1 : 0);
        const startPos = globalStepToItemPos(cursor);
        const endPos = globalStepToItemPos(cursor + count - 1);
        const range: DemoPlaylistRange = {
            startItemIndex: startPos.itemIndex,
            startStep: startPos.stepIndex,
            endItemIndex: endPos.itemIndex,
            endStep: endPos.stepIndex,
        };
        const partNum = (p + 1) as 1 | 2 | 3 | 4;
        out.push({
            part: partNum,
            id: `play_all_part_${partNum}`,
            slug: `playlist-part-${partNum}`,
            name: `Play All part ${partNum}`,
            range,
            stepCount: countStepsInPlaylistRange(range),
        });
        cursor += count;
    }
    return out;
}

export const PLAY_ALL_CHUNKS: readonly DemoPlaylistChunkSpec[] = buildBalancedPlayAllChunks();

export function getPlaylistItemTitle(item: DemoPlaylistItem, lang: string): string {
    return tr(lang || 'en', item.titleKey);
}

export function formatPlaylistTitleCard(
    itemIndex: number,
    totalItems: number,
    title: string,
    lang = 'en',
): string {
    return getDemoUiText('playlistTitleCard', lang, {
        n: String(itemIndex + 1),
        total: String(totalItems),
        title,
    });
}

export function getPlaylistItemStepBounds(
    itemIndex: number,
    range: DemoPlaylistRange = FULL_PLAYLIST_RANGE,
): { startStep: number; endStep: number } {
    const item = DEMO_PLAYLIST_ITEMS[itemIndex];
    const last = Math.max(0, (item?.totalSteps ?? 1) - 1);
    const startStep = itemIndex === range.startItemIndex ? Math.max(0, Math.min(last, range.startStep)) : 0;
    const endStep = itemIndex === range.endItemIndex ? Math.max(startStep, Math.min(last, range.endStep)) : last;
    return { startStep, endStep };
}
