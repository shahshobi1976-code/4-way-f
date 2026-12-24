// Authoritative Demo Menu lesson slots, rule items, and strategy items configuration.
// How to Play (Basics), all 13 Rules, all 9 Strategy lessons, Settings Tour, and Play All are live.

import {
    ALL_DEMO_RULE_SEEDS,
    type ActiveDemoLessonId,
    type DemoRuleSeedId,
    type DemoStrategySeedId,
} from './demoLessonData';

export type DemoLessonSlotId = 'howto' | 'rules' | 'strategy' | 'settings_tour' | 'play_all';

export interface DemoLessonSlot {
    id: DemoLessonSlotId;
    titleKey: string;
    descKey: string;
    icon: string;
    available: boolean;
    comingSoon: boolean;
    order: number;
}

export interface DemoRuleMenuItem {
    id: DemoRuleSeedId;
    activeLessonId?: ActiveDemoLessonId;
    icon: string;
    available: boolean;
    comingSoon: boolean;
    titleKey: string;
    descKey: string;
}

export interface DemoStrategyMenuItem {
    id: DemoStrategySeedId;
    activeLessonId?: ActiveDemoLessonId;
    icon: string;
    available: boolean;
    comingSoon: boolean;
    titleKey: string;
    descKey: string;
}

export const DEMO_LESSON_SLOTS: readonly DemoLessonSlot[] = [
    {
        id: 'howto',
        titleKey: 'demoHowToTitle',
        descKey: 'demoHowToDesc',
        icon: '📖',
        available: true,
        comingSoon: false,
        order: 1,
    },
    {
        id: 'rules',
        titleKey: 'demoRulesTitle',
        descKey: 'demoRulesDesc',
        icon: '📜',
        available: true,
        comingSoon: false,
        order: 2,
    },
    {
        id: 'strategy',
        titleKey: 'demoStrategyTitle',
        descKey: 'demoStrategyDesc',
        icon: '🧠',
        available: true,
        comingSoon: false,
        order: 3,
    },
    {
        id: 'settings_tour',
        titleKey: 'demoSettingsTourTitle',
        descKey: 'demoSettingsTourDesc',
        icon: '⚙️',
        available: true,
        comingSoon: false,
        order: 4,
    },
    {
        id: 'play_all',
        titleKey: 'demoPlayAllTitle',
        descKey: 'demoPlayAllDesc',
        icon: '🎬',
        available: true,
        comingSoon: false,
        order: 5,
    },
];

const RULE_ICONS: Record<DemoRuleSeedId, string> = {
    rule_exit_double6: '🎲',
    rule_capture_bonus: '⚔️',
    rule_poora_total: '🧮',
    rule_safe_squares: '⭐',
    rule_pairs_stacks: '🛡️',
    rule_abandoned_pair: '💔',
    rule_capture_quota_penalty: '⚠️',
    rule_save_your_token: '🔰',
    rule_gul_or_pass: '👑',
    rule_lucky7_and_wish: '✨',
    rule_colored_path_win: '🏁',
    rule_rivalry: '🔥',
    rule_turn_timer: '⏳',
};

export const DEMO_RULE_ITEMS: readonly DemoRuleMenuItem[] = ALL_DEMO_RULE_SEEDS.filter(
    (s): s is typeof s & { id: DemoRuleSeedId } => s.category === 'rules',
).map((seed) => ({
    id: seed.id,
    activeLessonId: seed.activeLessonId,
    icon: RULE_ICONS[seed.id] ?? '📜',
    available: seed.availableInDemoMenu,
    comingSoon: !seed.availableInDemoMenu,
    titleKey: `demoRuleTitle_${seed.id}`,
    descKey: `demoRuleDesc_${seed.id}`,
}));

const STRATEGY_ICONS: Record<DemoStrategySeedId, string> = {
    strat_safe_opening: '⭐',
    strat_two_dice_poora: '🎲',
    strat_captures_targets: '⚔️',
    strat_defence_stacks: '🛡️',
    strat_leader_dethrone: '🔥',
    strat_penalty_purpose: '⚠️',
    strat_lucky7_wish: '✨',
    strat_endgame_gul: '👑',
    strat_timer_guide_t20: '⏱️',
};

export const DEMO_STRATEGY_ITEMS: readonly DemoStrategyMenuItem[] = ALL_DEMO_RULE_SEEDS.filter(
    (s): s is typeof s & { id: DemoStrategySeedId } => s.category === 'strategy',
).map((seed) => ({
    id: seed.id,
    activeLessonId: seed.activeLessonId,
    icon: STRATEGY_ICONS[seed.id] ?? '🧠',
    available: seed.availableInDemoMenu,
    comingSoon: !seed.availableInDemoMenu,
    titleKey: `demoStratTitle_${seed.id}`,
    descKey: `demoStratDesc_${seed.id}`,
}));
