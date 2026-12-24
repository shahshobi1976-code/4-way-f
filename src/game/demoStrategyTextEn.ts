// English Strategy lesson captions (33 steps across 9 lessons) and menu metadata (4-Way only).

import type { DemoStrategySeedId } from './demoLessonData';
import type { DemoLessonStepDict } from './demoLessonText';

export interface DemoStrategyMetaText {
    title: string;
    desc: string;
}

export const DEMO_STRATEGY_TEXT_EN: Record<DemoStrategySeedId, DemoLessonStepDict> = {
    strat_safe_opening: {
        strat_safe_starts_stars: {
            title: 'Park on Safe Squares',
            text: 'Start and Star squares shield every token from capture. End exposed moves there whenever possible.',
        },
        strat_safe_home_path: {
            title: 'The Coloured Path Refuge',
            text: 'Once a token enters your coloured path (51–56), no rival can capture it. Use it as your safest vault.',
        },
        strat_open_deploy_fast: {
            title: 'Deploy Early on a 6',
            text: 'Use every early 6 to exit base immediately. More active tokens create options, blocks, and bonus-turn threats.',
        },
        strat_open_spread_vs_stack: {
            title: 'Spread or Build a Pair',
            text: 'Spread tokens to hunt captures, or hold two on one square as a Pair shield until the lane clears.',
        },
    },

    strat_two_dice_poora: {
        strat_dice_split_move: {
            title: 'Split Both Dice Wisely',
            text: 'You roll two dice each turn. Split them across two tokens to advance a runner and protect a threat.',
        },
        strat_dice_double_tap_sprint: {
            title: 'Double-Tap Sprint',
            text: 'Double-tap a token to combine both dice into one jump. Sprint past danger or land straight on a Star.',
        },
        strat_dice_poora_plan: {
            title: 'Plan for Poora-Total',
            text: 'Poora-Total requires using both dice whenever possible. Check both move orders before committing your first die.',
        },
        strat_dice_poora_execute: {
            title: 'Spend Both into Safety',
            text: 'Combined 4+2 carries this runner cleanly into your coloured path without stranding either die unused.',
        },
    },

    strat_captures_targets: {
        strat_cap_scan_first: {
            title: 'Scan Captures First',
            text: 'Before planning safe moves, scan every legal capture on the board. Missing one triggers a costly penalty.',
        },
        strat_cap_pick_furthest: {
            title: 'Capture the Furthest Rival',
            text: 'With one capture required, pick the rival furthest along the track to erase maximum progress.',
        },
        strat_cap_two_in_one: {
            title: 'Double Captures in One Turn',
            text: 'If two separate single-die captures exist, you must take both. Split dice cleanly to clear two rivals.',
        },
        strat_cap_local_shield: {
            title: 'Expect Local 2x Shield',
            text: 'In Local / VS AI, a rival can use Save Your Token up to 2x per match to block a key capture.',
        },
    },

    strat_defence_stacks: {
        strat_def_pair_shield: {
            title: 'Pairs Block Single Attackers',
            text: 'Two friendly tokens on one square form a Pair. A lone enemy cannot capture a Pair—only matching stacks can.',
        },
        strat_def_avoid_three_stack: {
            title: 'Avoid Exposed 3-Stacks',
            text: 'A 3-stack leaves one odd token unshielded! One attacker peels that extra token back to base.',
        },
        strat_def_four_stack_wall: {
            title: '4-Stack Wall Holds Firm',
            text: 'Four tokens form two shielded Pairs. Even three attackers together cannot break a 4-stack.',
        },
        strat_def_contested_escape: {
            title: 'Never Abandon a Contested Pair',
            text: 'If an enemy shares your Pair square, move both tokens away together or stay put—splitting forfeits the lone one.',
        },
    },

    strat_leader_dethrone: {
        strat_lead_play_safe: {
            title: 'Leading? Reduce Exposure',
            text: 'When you lead clearly, stop chasing risky captures. Tuck tokens onto Starts, Stars, Pairs, and your coloured path.',
        },
        strat_lead_heat_tier: {
            title: 'Watch for Heat (58%+)',
            text: 'Heat activates at 58%+ progress (or 35%+ with 15%+ lead). Rivals start prioritizing captures against you.',
        },
        strat_lead_dethrone_tier: {
            title: 'Prepare for Dethrone (78%+)',
            text: 'Dethrone triggers at 78%+ (or 55%+ with 22%+ lead). Each rival independently hunts your exposed runners.',
        },
        strat_lead_strike_leader: {
            title: 'Strike the Leader',
            text: "When trailing, target the leader's exposed tokens before distant rivals. Everyone plays solo; there are no teams.",
        },
    },

    strat_penalty_purpose: {
        strat_pen_cost_check: {
            title: 'Weigh the Penalty Cost',
            text: 'Skipping a required capture sends your offending token back to base. Usually taking the capture is stronger.',
        },
        strat_pen_warning_shield: {
            title: 'Read the Warning Popup',
            text: 'The missed-capture warning shows before forfeiture. Double-check which die satisfies the quota before continuing.',
        },
        strat_pen_when_forfeit: {
            title: 'Rare Strategic Forfeit',
            text: 'Only accept a penalty intentionally when losing a fresh token protects a nearly-home runner or avoids a worse trap.',
        },
    },

    strat_lucky7_wish: {
        strat_lucky7_setup: {
            title: 'Keep Lucky 7 Alive',
            text: 'With no tokens on the open track and 1+ in base, a roll summing to 7 converts into 6+6 for an instant launch.',
        },
        strat_wish_plan_cooldown: {
            title: 'Start the 4-Roll Cooldown Early',
            text: 'Setting or changing Lucky Wish starts a 4-roll cooldown. Lock your target numbers before you urgently need them.',
        },
        strat_wish_timing_ready: {
            title: 'Save Lucky Wish for Big Moments',
            text: 'You get one Lucky Wish per match. Hold it for an exact coloured-path entry, a crucial capture, or Centre Home (56).',
        },
    },

    strat_endgame_gul: {
        strat_end_fourth_guard: {
            title: 'Guard Your Final Runner',
            text: 'Protect your 4th token near home with Star squares and exact double-tap planning to finish cleanly.',
        },
        strat_end_gul_vs_pass: {
            title: 'Gul or Pass Strategy',
            text: 'GUL finishes your lone active token in Centre Home (56) with a bonus turn. PASS keeps it safe on the path.',
        },
        strat_end_win_skips_gul: {
            title: 'Winning Token Skips the Prompt',
            text: 'When your 4th token reaches 56 exactly, the prompt is skipped and you win the match immediately.',
        },
    },

    strat_timer_guide_t20: {
        strat_timer_pause_tip: {
            title: 'Respect the Turn Clock',
            text: 'With 60s, 90s, or 120s clocks, pick your capture and safety move first so timeout never forces auto-PASS.',
        },
        strat_common_mistakes: {
            title: 'Avoid Common Mistakes',
            text: 'Do not leave odd 3-stacks, break contested Pairs, forget Poora-Total, or chase fresh tokens over the leader.',
        },
        strat_quick_decision: {
            title: 'Fast Turn Checklist',
            text: 'Follow one order: 1) Check required captures. 2) Protect leaders and Pairs. 3) Plan Poora-Total. 4) Sprint or enter home.',
        },
        strat_think_t20: {
            title: 'Think T20, Not Test',
            text: 'In 4-Way (Red→Green→Yellow→Cyan, finish 56), fast tempo wins. Exit quickly, take high-value captures, and close early.',
        },
    },
};

export const DEMO_STRATEGY_META_EN: Record<DemoStrategySeedId, DemoStrategyMetaText> = {
    strat_safe_opening: {
        title: 'Safe Places & Opening',
        desc: 'Starts, Stars, coloured-path safety, fast 6 exits, and spread vs Pair starts.',
    },
    strat_two_dice_poora: {
        title: 'Two Dice & Poora-Total',
        desc: 'Split dice, double-tap sprint, and plan both dice cleanly with Poora-Total.',
    },
    strat_captures_targets: {
        title: 'Captures & Choosing Targets',
        desc: 'Scan required captures, target the furthest rival, and expect Local 2x Shield.',
    },
    strat_defence_stacks: {
        title: 'Defence: Pairs & Stacks',
        desc: 'Shield with Pairs and 4-stacks; avoid 3-stacks and contested-Pair splits.',
    },
    strat_leader_dethrone: {
        title: 'Leader, Heat & Dethrone',
        desc: 'Protect a big lead and counter Heat (58%+) or Dethrone (78%+) front-runners.',
    },
    strat_penalty_purpose: {
        title: 'Missed Capture Penalty',
        desc: 'Check quota costs, read the warning shield, and spot rare strategic forfeits.',
    },
    strat_lucky7_wish: {
        title: 'Lucky 7 & Lucky Wish',
        desc: 'Plan Lucky 7 turnarounds and time your 4-roll cooldown Lucky Wish.',
    },
    strat_endgame_gul: {
        title: 'Endgame & Gul or Pass',
        desc: 'Guard your 4th token, weigh Gul vs Pass, and win straight on 56.',
    },
    strat_timer_guide_t20: {
        title: 'Timer, Checklist & T20 Pace',
        desc: 'Beat the turn clock, dodge common mistakes, and play fast T20 tempo.',
    },
};
