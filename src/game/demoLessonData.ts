// Deterministic demo lesson scripts & all 23 validated rule/howto/strategy board seeds for the 4-Way game.

import { IN_BASE, type Tokens } from './rules';

export type DemoStrategySeedId =
    | 'strat_safe_opening'
    | 'strat_two_dice_poora'
    | 'strat_captures_targets'
    | 'strat_defence_stacks'
    | 'strat_leader_dethrone'
    | 'strat_penalty_purpose'
    | 'strat_lucky7_wish'
    | 'strat_endgame_gul'
    | 'strat_timer_guide_t20';

export type ActiveDemoLessonId =
    | 'howto_basics'
    | 'rule_exit_double6'
    | 'rule_poora_total'
    | 'rule_safe_squares'
    | 'rule_capture_bonus'
    | 'rule_pairs_stacks'
    | 'rule_abandoned_pair'
    | 'rule_capture_quota_penalty'
    | 'rule_save_your_token'
    | 'rule_gul_or_pass'
    | 'rule_lucky7_and_wish'
    | 'rule_colored_path_win'
    | 'rule_rivalry'
    | 'rule_turn_timer'
    | DemoStrategySeedId;

export type DemoRuleSeedId =
    | 'rule_exit_double6'
    | 'rule_poora_total'
    | 'rule_safe_squares'
    | 'rule_capture_bonus'
    | 'rule_pairs_stacks'
    | 'rule_abandoned_pair'
    | 'rule_capture_quota_penalty'
    | 'rule_save_your_token'
    | 'rule_gul_or_pass'
    | 'rule_lucky7_and_wish'
    | 'rule_colored_path_win'
    | 'rule_rivalry'
    | 'rule_turn_timer';

export type DemoLessonId = 'howto_basics' | DemoRuleSeedId | DemoStrategySeedId;

export interface DemoScriptMove {
    tok: number;
    die: 0 | 1 | 2;
    combined?: boolean;
    gulDecision?: 'gul' | 'pass';
    skipDecision?: 'save_ad' | 'continue' | 'back';
    saveTokenDecision?: 'ad' | 'capture';
}

export interface DemoSeedState {
    tokens: Tokens;
    current: number;
    active: boolean[];
    dice: [number, number];
    diceUsed: [boolean, boolean];
    pendingBonus?: boolean;
    captureNotice?: string | null;
    toastMessage?: string | null;
    toastKind?: 'info' | 'warn' | 'error';
    timerSecondsLeft?: number | null;
    wishNums?: [number, number] | null;
    wishCooldown?: number;
}

export type DemoStepAction =
    | { type: 'none' }
    | { type: 'roll'; seat: number; dice: [number, number] }
    | { type: 'move'; seat: number; move: DemoScriptMove }
    | { type: 'sequence'; seat: number; moves: DemoScriptMove[] }
    | { type: 'roll_and_move'; seat: number; dice: [number, number]; moves: DemoScriptMove[] }
    | {
          type: 'finish_and_bonus_roll';
          seat: number;
          finishMoves: DemoScriptMove[];
          bonusDice: [number, number];
      };

export type DemoStepEffect =
    | 'abandoned_pair_forfeit'
    | 'show_skip_warn'
    | 'accept_skip_warn_move'
    | 'penalty_forfeit'
    | 'show_save_token_frozen'
    | 'show_save_token_saved'
    | 'show_gul_prompt'
    | 'show_gul_pass_result'
    | 'show_demo_win_banner'
    | 'show_lucky7_popup'
    | 'show_colored_path_win_popup'
    | 'show_gul_autopass_popup';

export interface DemoStepSpec {
    id: string;
    targetId: string;
    avoidIds?: string[];
    action: DemoStepAction;
    /** Optional deterministic snapshot reset at the start of this step before running its action. */
    seedOverride?: Partial<DemoSeedState>;
    /** Focus camera yaw in degrees toward this seat (defaults to active step seat). */
    cameraSeat?: number;
    /** Optional sandbox HUD flags to display specific demo badges during the step. */
    showHudProgress?: boolean;
    showHudTimerSec?: number | null;
    showHudTimerTotalSec?: number | null;
    showHudTimerPhase?: 'green' | 'amber' | 'red' | 'auto' | null;
    showHudWish?: [number, number] | null;
    showHudWishState?: 'cooldown' | 'ready' | 'used' | null;
    showHudWishCooldown?: number;
    showHudRivalry?: {
        leaderSeat: number;
        leaderPct: number;
        tier: 'normal' | 'heat' | 'dethrone';
    } | null;
    noticeBanner?: {
        captureNotice?: string | null;
        toastMessage?: string | null;
        toastKind?: 'info' | 'warn' | 'error';
        rivalryBanner?: {
            kind: 'dethrone_alert' | 'leader_hit' | 'grudge_hit';
            icon: string;
            title: string;
            message: string;
        } | null;
    } | null;
    /** Optional interactive popup/forfeit effect triggered when running this step in the demo sandbox. */
    demoEffect?: DemoStepEffect | null;
    /** Optional popup card preview triggered at end of step (e.g., future Gul/Save Token lessons). */
    popupPreview?: 'save_token' | 'gul_or_pass' | 'missed_capture' | null;
    allowBanter?: boolean;
    allowTts?: boolean;
}

export interface DemoLessonDefinition {
    id: ActiveDemoLessonId;
    category: 'howto' | 'rules' | 'strategy';
    autoPlayDefault: boolean;
    /** Local demo sandbox override only; never written to real store settings. */
    demoCaptureWarningMode?: 'newcomers' | 'always' | 'off';
    initialState: DemoSeedState;
    steps: DemoStepSpec[];
}

export interface DemoRuleSeedSpec {
    id: DemoLessonId;
    title: string;
    description: string;
    category: 'howto' | 'rules' | 'strategy';
    availableInDemoMenu: boolean;
    activeLessonId?: ActiveDemoLessonId;
    seed: DemoSeedState;
    verifyMoves?: DemoScriptMove[];
    /** Secondary edge-case seed (used by rule_gul_or_pass to verify final-token skip vs prompt). */
    secondarySeed?: DemoSeedState;
    secondaryVerifyMoves?: DemoScriptMove[];
}

export function cloneTokens(tokens: Tokens): Tokens {
    return tokens.map((row) => row.slice());
}

export const ACTIVE_DEMO_LESSONS: Record<ActiveDemoLessonId, DemoLessonDefinition> = {
    howto_basics: {
        id: 'howto_basics',
        category: 'howto',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [42, IN_BASE, IN_BASE, IN_BASE], // globalIdx(1, 42) = 3 (exposed ahead of Red's start 0)
                [15, IN_BASE, IN_BASE, IN_BASE],
                [28, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [6, 3],
            diceUsed: [true, true],
        },
        steps: [
            {
                id: 'basics_base_yard',
                targetId: 'base_spot_0_0',
                avoidIds: ['base_spot_0_1', 'base_spot_0_2', 'base_spot_0_3'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'basics_roll_six',
                targetId: 'dice_tray',
                avoidIds: ['hud_progress'],
                cameraSeat: 0,
                action: { type: 'roll', seat: 0, dice: [6, 3] },
            },
            {
                id: 'basics_exit_base',
                targetId: 'token_0_0',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'move', seat: 0, move: { tok: 0, die: 0 } },
            },
            {
                id: 'basics_capture_enemy',
                targetId: 'token_0_0',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                showHudProgress: true,
                noticeBanner: {
                    captureNotice: '⚔️ Red captured Green! +1 Bonus Turn',
                },
                action: { type: 'move', seat: 0, move: { tok: 0, die: 1 } },
            },
            {
                id: 'basics_safe_star',
                targetId: 'board_global_8',
                avoidIds: ['base_spot_0_1', 'dice_tray'],
                cameraSeat: 0,
                action: {
                    type: 'roll_and_move',
                    seat: 0,
                    dice: [5, 2],
                    moves: [{ tok: 0, die: 0 }],
                },
            },
            {
                id: 'basics_home_stretch',
                targetId: 'home_col_0_1',
                avoidIds: ['token_0_1', 'center_home'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [50, 52, IN_BASE, 56],
                        [42, IN_BASE, IN_BASE, IN_BASE],
                        [15, IN_BASE, IN_BASE, IN_BASE],
                        [28, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [3, 1],
                    diceUsed: [true, true],
                },
                action: { type: 'roll', seat: 0, dice: [3, 1] },
            },
            {
                id: 'basics_center_home',
                targetId: 'center_home',
                avoidIds: ['token_0_0'],
                cameraSeat: 0,
                showHudProgress: true,
                action: {
                    type: 'sequence',
                    seat: 0,
                    moves: [
                        { tok: 1, die: 0 },
                        { tok: 1, die: 1 },
                    ],
                },
            },
        ],
    },

    rule_exit_double6: {
        id: 'rule_exit_double6',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [20, IN_BASE, IN_BASE, IN_BASE],
                [25, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [true, true],
        },
        steps: [
            {
                id: 'exit_need_six',
                targetId: 'base_spot_0_0',
                avoidIds: ['base_spot_0_1', 'dice_tray'],
                cameraSeat: 0,
                noticeBanner: {
                    toastMessage: 'Roll a 6 to bring a token out of Base',
                    toastKind: 'info',
                },
                action: { type: 'roll', seat: 0, dice: [4, 2] },
            },
            {
                id: 'exit_single_six',
                targetId: 'token_0_0',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: {
                    type: 'roll_and_move',
                    seat: 0,
                    dice: [6, 3],
                    moves: [
                        { tok: 0, die: 0 },
                        { tok: 0, die: 1 },
                    ],
                },
            },
            {
                id: 'exit_roll_double6',
                targetId: 'dice_tray',
                avoidIds: ['hud_progress'],
                cameraSeat: 0,
                showHudProgress: true,
                action: { type: 'roll', seat: 0, dice: [6, 6] },
            },
            {
                id: 'exit_deploy_two',
                targetId: 'board_seat_0_0',
                avoidIds: ['base_spot_0_3'],
                cameraSeat: 0,
                showHudProgress: true,
                action: {
                    type: 'sequence',
                    seat: 0,
                    moves: [
                        { tok: 1, die: 0 },
                        { tok: 2, die: 1 },
                    ],
                },
            },
            {
                id: 'exit_unlimited_bonus',
                targetId: 'token_0_1',
                avoidIds: ['dice_tray', 'hud_progress'],
                cameraSeat: 0,
                showHudProgress: true,
                noticeBanner: {
                    toastMessage: 'Double 6! Bonus roll awarded (no limit)',
                    toastKind: 'info',
                },
                action: {
                    type: 'roll_and_move',
                    seat: 0,
                    dice: [6, 6],
                    moves: [
                        { tok: 1, die: 0 },
                        { tok: 2, die: 1 },
                    ],
                },
            },
        ],
    },

    rule_capture_bonus: {
        id: 'rule_capture_bonus',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [4, IN_BASE, IN_BASE, IN_BASE],  // Red at global 4
                [48, IN_BASE, IN_BASE, IN_BASE], // Green at global (13 + 48) % 52 = 9 (exposed)
                [34, IN_BASE, IN_BASE, IN_BASE], // Yellow at global (26 + 34) % 52 = 8 (Star safe square)
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [5, 2],
            diceUsed: [true, true],
        },
        steps: [
            {
                id: 'cap_safe_vs_open',
                targetId: 'board_global_8',
                avoidIds: ['token_0_0', 'token_1_0'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'cap_roll_five',
                targetId: 'dice_tray',
                avoidIds: ['hud_progress'],
                cameraSeat: 0,
                noticeBanner: {
                    captureNotice: '⚠️ Capture available! Required: 1',
                },
                action: { type: 'roll', seat: 0, dice: [5, 2] },
            },
            {
                id: 'cap_land_and_return',
                targetId: 'token_0_0',
                avoidIds: ['board_global_8', 'dice_tray'],
                cameraSeat: 0,
                showHudProgress: true,
                noticeBanner: {
                    captureNotice: '⚔️ Red captured Green! +1 Bonus Roll earned',
                },
                action: { type: 'move', seat: 0, move: { tok: 0, die: 0 } },
            },
            {
                id: 'cap_bonus_roll',
                targetId: 'dice_tray',
                avoidIds: ['hud_progress'],
                cameraSeat: 0,
                showHudProgress: true,
                noticeBanner: {
                    toastMessage: 'Bonus Roll unlocked from Capture!',
                    toastKind: 'info',
                },
                action: {
                    type: 'finish_and_bonus_roll',
                    seat: 0,
                    finishMoves: [{ tok: 0, die: 1 }],
                    bonusDice: [3, 4],
                },
            },
        ],
    },

    rule_poora_total: {
        id: 'rule_poora_total',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [49, IN_BASE, IN_BASE, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [true, true],
        },
        steps: [
            {
                id: 'poora_roll_4_2',
                targetId: 'dice_tray',
                avoidIds: ['token_0_0'],
                cameraSeat: 0,
                action: { type: 'roll', seat: 0, dice: [4, 2] },
            },
            {
                id: 'poora_single_blocked',
                targetId: 'token_0_0',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                noticeBanner: {
                    toastMessage: 'Single-die moves near Home are blocked if the 2nd die would strand',
                    toastKind: 'warn',
                },
                action: { type: 'none' },
            },
            {
                id: 'poora_combined_sprint',
                targetId: 'token_0_0',
                avoidIds: ['dice_tray', 'center_home'],
                cameraSeat: 0,
                noticeBanner: {
                    toastMessage: 'Combined Sprint: 4 + 2 = 6 lands cleanly inside Home Stretch!',
                    toastKind: 'info',
                },
                action: {
                    type: 'move',
                    seat: 0,
                    move: { tok: 0, die: 2, combined: true },
                },
            },
            {
                id: 'poora_pair_order',
                targetId: 'token_0_1',
                avoidIds: ['dice_tray', 'center_home'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [52, 54, IN_BASE, IN_BASE],
                        [15, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [3, 2],
                    diceUsed: [true, true],
                },
                action: { type: 'roll', seat: 0, dice: [3, 2] },
            },
            {
                id: 'poora_spend_both',
                targetId: 'center_home',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                noticeBanner: {
                    toastMessage: 'Both dice spent: 3 to 55 + 2 into Centre Home!',
                    toastKind: 'info',
                },
                action: {
                    type: 'sequence',
                    seat: 0,
                    moves: [
                        { tok: 0, die: 0 },
                        { tok: 1, die: 1 },
                    ],
                },
            },
        ],
    },

    rule_safe_squares: {
        id: 'rule_safe_squares',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [4, IN_BASE, IN_BASE, IN_BASE],
                [47, IN_BASE, IN_BASE, IN_BASE], // globalIdx(1, 47) = 8 (Star safe square)
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [true, true],
        },
        steps: [
            {
                id: 'safe_start_squares',
                targetId: 'board_global_0',
                avoidIds: ['token_0_0', 'dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'safe_star_squares',
                targetId: 'board_global_8',
                avoidIds: ['token_0_0', 'dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'safe_shared_landing',
                targetId: 'board_global_8',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                noticeBanner: {
                    toastMessage: 'Shared Safe Star — Both tokens stay protected!',
                    toastKind: 'info',
                },
                action: {
                    type: 'roll_and_move',
                    seat: 0,
                    dice: [4, 2],
                    moves: [{ tok: 0, die: 0 }],
                },
            },
            {
                id: 'safe_hostile_start',
                targetId: 'board_global_13',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [11, 52, IN_BASE, IN_BASE],
                        [0, IN_BASE, IN_BASE, IN_BASE], // Green sits on Green Start square (global 13)
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [2, 3],
                    diceUsed: [true, true],
                },
                noticeBanner: {
                    toastMessage: 'All 4 colored Start squares are safe for every player',
                    toastKind: 'info',
                },
                action: {
                    type: 'roll_and_move',
                    seat: 0,
                    dice: [2, 3],
                    moves: [{ tok: 0, die: 0 }],
                },
            },
            {
                id: 'safe_home_stretch',
                targetId: 'home_col_0_2',
                avoidIds: ['token_0_1', 'center_home'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
        ],
    },

    rule_pairs_stacks: {
        id: 'rule_pairs_stacks',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [12, IN_BASE, IN_BASE, IN_BASE],
                [4, IN_BASE, IN_BASE, IN_BASE], // Green lone token at globalIdx(1, 4) = 17
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [5, 2],
            diceUsed: [true, true],
        },
        steps: [
            {
                id: 'stack_one_token',
                targetId: 'board_global_17',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                noticeBanner: {
                    captureNotice: '⚔️ 1 vs 1: A single exposed token is captured immediately!',
                },
                action: {
                    type: 'roll_and_move',
                    seat: 0,
                    dice: [5, 2],
                    moves: [{ tok: 0, die: 0 }],
                },
            },
            {
                id: 'stack_two_pair_shield',
                targetId: 'board_global_17',
                avoidIds: ['dice_tray', 'token_0_0'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [12, 15, IN_BASE, IN_BASE],
                        [4, 4, IN_BASE, IN_BASE], // Green 2-token Pair on global 17
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [5, 2],
                    diceUsed: [true, true],
                },
                action: { type: 'roll', seat: 0, dice: [5, 2] },
            },
            {
                id: 'stack_two_pair_attack',
                targetId: 'board_global_17',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                showHudProgress: true,
                noticeBanner: {
                    captureNotice: '⚔️ 2 vs 2! Two attackers break a Pair (+1 Bonus Turn)',
                },
                action: {
                    type: 'sequence',
                    seat: 0,
                    moves: [
                        { tok: 0, die: 0 },
                        { tok: 1, die: 1 },
                    ],
                },
            },
            {
                id: 'stack_three_odd_one_out',
                targetId: 'board_global_17',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [12, IN_BASE, IN_BASE, IN_BASE],
                        [4, 4, 4, IN_BASE], // Green 3-stack: 1 Pair (2) + 1 exposed 3rd token
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [5, 2],
                    diceUsed: [true, true],
                },
                noticeBanner: {
                    captureNotice: '⚔️ 3-Stack: 1 attacker captures only the exposed 3rd token!',
                },
                action: {
                    type: 'roll_and_move',
                    seat: 0,
                    dice: [5, 2],
                    moves: [{ tok: 0, die: 0 }],
                },
            },
            {
                id: 'stack_four_safe_vs_three',
                targetId: 'board_global_17',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [17, 17, 12, IN_BASE],
                        [4, 4, 4, 4], // Green 4-stack (2 Pairs) vs 3 attackers -> Safe!
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [5, 2],
                    diceUsed: [true, true],
                },
                noticeBanner: {
                    toastMessage: '4-Stack (2 Pairs): Even 3 attackers cannot capture — needs 4!',
                    toastKind: 'info',
                },
                action: {
                    type: 'roll_and_move',
                    seat: 0,
                    dice: [5, 2],
                    moves: [{ tok: 2, die: 0 }],
                },
            },
            {
                id: 'stack_four_need_four',
                targetId: 'board_global_17',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                showHudProgress: true,
                seedOverride: {
                    tokens: [
                        [17, 17, 17, 12],
                        [4, 4, 4, 4], // Green 4-stack vs 4 attackers -> Full capture!
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [5, 2],
                    diceUsed: [true, true],
                },
                noticeBanner: {
                    captureNotice: '⚔️ 4 vs 4! Full 4-stack captured back to Base (+1 Bonus)',
                },
                action: {
                    type: 'roll_and_move',
                    seat: 0,
                    dice: [5, 2],
                    moves: [{ tok: 3, die: 0 }],
                },
            },
        ],
    },

    rule_abandoned_pair: {
        id: 'rule_abandoned_pair',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [15, 15, IN_BASE, IN_BASE], // Red contested Pair at global 15
                [2, IN_BASE, IN_BASE, IN_BASE], // Green at globalIdx(1, 2) = 15
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [true, true],
        },
        steps: [
            {
                id: 'aband_contested_pair',
                targetId: 'board_global_15',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'roll', seat: 0, dice: [4, 2] },
            },
            {
                id: 'aband_split_move',
                targetId: 'board_global_15',
                avoidIds: ['dice_tray', 'token_0_0'],
                cameraSeat: 0,
                noticeBanner: {
                    toastMessage: 'Moving 1 partner away leaves the other token exposed!',
                    toastKind: 'warn',
                },
                action: {
                    type: 'sequence',
                    seat: 0,
                    moves: [
                        { tok: 0, die: 0 },
                        { tok: 0, die: 1 },
                    ],
                },
            },
            {
                id: 'aband_turn_end_forfeit',
                targetId: 'popup_card',
                avoidIds: ['board_global_15'],
                cameraSeat: 0,
                demoEffect: 'abandoned_pair_forfeit',
                action: { type: 'none' },
            },
            {
                id: 'aband_how_to_stay_safe',
                targetId: 'board_global_19',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [15, 15, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [4, 4],
                    diceUsed: [true, true],
                },
                noticeBanner: {
                    toastMessage: 'Moved both partners off square 15 together — Both stay safe!',
                    toastKind: 'info',
                },
                action: {
                    type: 'roll_and_move',
                    seat: 0,
                    dice: [4, 4],
                    moves: [
                        { tok: 0, die: 0 },
                        { tok: 1, die: 1 },
                    ],
                },
            },
        ],
    },

    rule_capture_quota_penalty: {
        id: 'rule_capture_quota_penalty',
        category: 'rules',
        autoPlayDefault: true,
        demoCaptureWarningMode: 'always',
        initialState: {
            tokens: [
                [10, 20, IN_BASE, IN_BASE],
                [2, 9, IN_BASE, IN_BASE], // Green at global 15 (10+5) and global 22 (20+2)
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [5, 2],
            diceUsed: [true, true],
        },
        steps: [
            {
                id: 'quota_roll_obligations',
                targetId: 'dice_tray',
                avoidIds: ['hud_progress'],
                cameraSeat: 0,
                noticeBanner: {
                    captureNotice: '⚠️ Compulsory Captures Available: 2 Required',
                },
                action: { type: 'roll', seat: 0, dice: [5, 2] },
            },
            {
                id: 'quota_two_captures_needed',
                targetId: 'board_global_15',
                avoidIds: ['board_global_22', 'dice_tray'],
                cameraSeat: 0,
                noticeBanner: {
                    captureNotice: '⚠️ Compulsory Captures Available: 2 Required',
                },
                action: { type: 'none' },
            },
            {
                id: 'quota_skip_warning',
                targetId: 'popup_card',
                avoidIds: ['board_global_15'],
                cameraSeat: 0,
                demoEffect: 'show_skip_warn',
                noticeBanner: {
                    captureNotice: '⚠️ Compulsory Captures Available: 2 Required',
                },
                action: { type: 'none' },
            },
            {
                id: 'quota_continue_miss',
                targetId: 'token_0_0',
                avoidIds: ['board_global_15', 'dice_tray'],
                cameraSeat: 0,
                demoEffect: 'accept_skip_warn_move',
                action: {
                    type: 'sequence',
                    seat: 0,
                    moves: [
                        { tok: 0, die: 1 },
                        { tok: 1, die: 0 },
                    ],
                },
            },
            {
                id: 'quota_penalty_popup',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                demoEffect: 'penalty_forfeit',
                action: { type: 'none' },
            },
            {
                id: 'quota_double_capture_win',
                targetId: 'board_global_22',
                avoidIds: ['board_global_15', 'dice_tray'],
                cameraSeat: 0,
                showHudProgress: true,
                seedOverride: {
                    tokens: [
                        [10, 20, IN_BASE, IN_BASE],
                        [2, 9, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [5, 2],
                    diceUsed: [true, true],
                },
                noticeBanner: {
                    captureNotice: '⚔️ 2/2 Captures Completed! +1 Bonus Turn Earned',
                },
                action: {
                    type: 'roll_and_move',
                    seat: 0,
                    dice: [5, 2],
                    moves: [
                        { tok: 0, die: 0 },
                        { tok: 1, die: 1 },
                    ],
                },
            },
        ],
    },

    rule_save_your_token: {
        id: 'rule_save_your_token',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [42, IN_BASE, IN_BASE, IN_BASE], // Red defender at global 42
                [26, IN_BASE, IN_BASE, IN_BASE], // Green attacker at global 39 (26+13) -> 39+3 = 42
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 1,
            active: [true, true, true, true],
            dice: [3, 1],
            diceUsed: [false, false],
        },
        steps: [
            {
                id: 'save_incoming_attack',
                targetId: 'token_0_0',
                avoidIds: ['token_1_0', 'dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'save_popup_frozen',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
                demoEffect: 'show_save_token_frozen',
            },
            {
                id: 'save_free_used',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [42, IN_BASE, IN_BASE, IN_BASE], // Red survives on 42
                        [29, IN_BASE, IN_BASE, IN_BASE], // Green landed at 42 (global 29+13=42) with capture blocked
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 1,
                    dice: [3, 1],
                    diceUsed: [true, false],
                },
                noticeBanner: {
                    toastMessage: '🛡️ Saved! 1 / 2 Free Shields left — no bonus turn for Green.',
                    toastKind: 'info',
                },
                action: { type: 'none' },
                demoEffect: 'show_save_token_saved',
            },
            {
                id: 'save_no_bonus_turn',
                targetId: 'token_0_0',
                avoidIds: ['token_1_0', 'dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [42, IN_BASE, IN_BASE, IN_BASE], // Red still safe on 42
                        [30, IN_BASE, IN_BASE, IN_BASE], // Green spent remaining 1 -> global 43, no bonus roll
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [3, 1],
                    diceUsed: [true, true],
                },
                noticeBanner: {
                    toastMessage: 'Green finished its remaining 1 — no bonus turn earned!',
                    toastKind: 'info',
                },
                action: { type: 'none' },
            },
        ],
    },

    rule_gul_or_pass: {
        id: 'rule_gul_or_pass',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [52, IN_BASE, IN_BASE, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [3, 1],
            diceUsed: [false, false],
        },
        steps: [
            {
                id: 'gul_lone_runner',
                targetId: 'token_0_0',
                avoidIds: ['center_home', 'dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'gul_prompt_open',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
                demoEffect: 'show_gul_prompt',
            },
            {
                id: 'gul_pass_result',
                targetId: 'token_0_0',
                avoidIds: ['center_home', 'dice_tray'],
                cameraSeat: 0,
                noticeBanner: {
                    toastMessage: '🛑 Passed! Red stays at 52 (timeout also auto-PASSes).',
                    toastKind: 'info',
                },
                action: { type: 'move', seat: 0, move: { tok: 0, die: 2, combined: true, gulDecision: 'pass' } },
                demoEffect: 'show_gul_pass_result',
            },
            {
                id: 'gul_final_token_seed',
                targetId: 'token_0_0',
                avoidIds: ['center_home', 'dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [52, 56, 56, 56],
                        [15, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [3, 1],
                    diceUsed: [false, false],
                },
                action: { type: 'none' },
            },
            {
                id: 'gul_final_no_prompt_win',
                targetId: 'center_home',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                noticeBanner: {
                    toastMessage: '🏁 4th token finished — no Gul prompt! (Demo preview only)',
                    toastKind: 'info',
                },
                action: { type: 'move', seat: 0, move: { tok: 0, die: 2, combined: true } },
                demoEffect: 'show_demo_win_banner',
            },
        ],
    },

    rule_lucky7_and_wish: {
        id: 'rule_lucky7_and_wish',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [IN_BASE, 52, 56, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 3],
            diceUsed: [false, false],
            wishNums: [6, 2],
            wishCooldown: 4,
        },
        steps: [
            {
                id: 'lucky7_eligible',
                targetId: 'base_spot_0_0',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'lucky7_convert_popup',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'roll', seat: 0, dice: [6, 6] },
                demoEffect: 'show_lucky7_popup',
            },
            {
                id: 'wish_pill_cooldown',
                targetId: 'hud_wish',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    dice: [6, 6],
                    diceUsed: [false, false],
                },
                showHudWish: [6, 2],
                showHudWishState: 'cooldown',
                showHudWishCooldown: 4,
                action: { type: 'none' },
            },
            {
                id: 'wish_pill_ready',
                targetId: 'hud_wish',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                showHudWish: [6, 2],
                showHudWishState: 'ready',
                showHudWishCooldown: 0,
                action: { type: 'none' },
            },
            {
                id: 'wish_pill_locked',
                targetId: 'hud_wish',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                showHudWish: [6, 2],
                showHudWishState: 'used',
                showHudWishCooldown: 0,
                noticeBanner: {
                    toastMessage: '✓ No More Wish — 1x per match used (Demo preview only).',
                    toastKind: 'info',
                },
                action: { type: 'none' },
            },
        ],
    },

    rule_colored_path_win: {
        id: 'rule_colored_path_win',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [49, 52, 56, 56],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [2, 3],
            diceUsed: [false, false],
        },
        steps: [
            {
                id: 'colwin_almost_there',
                targetId: 'home_col_0_0',
                avoidIds: ['token_0_0', 'token_0_1', 'center_home'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'colwin_enter_colored_path',
                targetId: 'token_0_0',
                avoidIds: ['center_home', 'dice_tray'],
                cameraSeat: 0,
                action: { type: 'move', seat: 0, move: { tok: 0, die: 2, combined: true } },
            },
            {
                id: 'colwin_instant_demo_win',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
                demoEffect: 'show_colored_path_win_popup',
            },
        ],
    },

    rule_rivalry: {
        id: 'rule_rivalry',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [48, 45, 25, 10], // Red ~63% vs Green ~48% (margin 15% -> pure Heat tier)
                [45, 30, 15, 5],
                [8, IN_BASE, IN_BASE, IN_BASE],
                [2, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [false, false],
        },
        steps: [
            {
                id: 'rivalry_heat_tier',
                targetId: 'hud_rivalry',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                showHudRivalry: { leaderSeat: 0, leaderPct: 63, tier: 'heat' },
                action: { type: 'none' },
            },
            {
                id: 'rivalry_dethrone_tier',
                targetId: 'notice_rivalry',
                avoidIds: ['hud_rivalry', 'dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [54, 52, 48, 30], // Catalog Dethrone seed: Red 88%
                        [5, IN_BASE, IN_BASE, IN_BASE],
                        [8, IN_BASE, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [4, 2],
                    diceUsed: [false, false],
                },
                showHudRivalry: { leaderSeat: 0, leaderPct: 88, tier: 'dethrone' },
                noticeBanner: {
                    rivalryBanner: {
                        kind: 'dethrone_alert',
                        icon: '🚨',
                        title: 'TARGET LOCKED • RED (88%)',
                        message: 'Red is at 88%! Stop the leader before they win!',
                    },
                },
                action: { type: 'none' },
            },
            {
                id: 'rivalry_leader_hit',
                targetId: 'notice_rivalry',
                avoidIds: ['hud_rivalry', 'dice_tray'],
                cameraSeat: 1,
                seedOverride: {
                    tokens: [
                        [54, 52, 48, 30], // Red 88% leader, tok 2 exposed at global 48
                        [33, IN_BASE, IN_BASE, IN_BASE], // Green at global 46 (33+13), rolls 2 -> 48 captures Red!
                        [8, IN_BASE, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 1,
                    dice: [2, 4],
                    diceUsed: [false, false],
                },
                showHudRivalry: { leaderSeat: 0, leaderPct: 88, tier: 'dethrone' },
                noticeBanner: {
                    rivalryBanner: {
                        kind: 'leader_hit',
                        icon: '⚔️',
                        title: 'LEADER DETHRONED • GREEN HIT RED',
                        message: 'Green struck the leader back to base!',
                    },
                },
                action: { type: 'move', seat: 1, move: { tok: 0, die: 0 } },
            },
            {
                id: 'rivalry_grudge_payback',
                targetId: 'notice_rivalry',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [54, 52, 44, 30], // Red tok 2 at global 44 rolls 4 -> captures Green at 48
                        [35, IN_BASE, IN_BASE, IN_BASE], // Green at global 48 (35+13)
                        [8, IN_BASE, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [4, 2],
                    diceUsed: [false, false],
                },
                noticeBanner: {
                    rivalryBanner: {
                        kind: 'grudge_hit',
                        icon: '🔥',
                        title: 'PAYBACK! • RED VS GREEN',
                        message: 'Red settled the grudge with a revenge capture!',
                    },
                },
                action: { type: 'move', seat: 0, move: { tok: 2, die: 0 } },
            },
        ],
    },

    rule_turn_timer: {
        id: 'rule_turn_timer',
        category: 'rules',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [12, IN_BASE, IN_BASE, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [20, IN_BASE, IN_BASE, IN_BASE],
                [25, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [false, false],
            timerSecondsLeft: 45,
        },
        steps: [
            {
                id: 'timer_colors_calm',
                targetId: 'hud_timer',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                showHudTimerSec: 45,
                showHudTimerTotalSec: 60,
                showHudTimerPhase: 'green',
                action: { type: 'none' },
            },
            {
                id: 'timer_warning_critical',
                targetId: 'hud_timer',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                showHudTimerSec: 18,
                showHudTimerTotalSec: 60,
                showHudTimerPhase: 'red',
                action: { type: 'none' },
            },
            {
                id: 'timer_gul_autopass',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [52, IN_BASE, IN_BASE, IN_BASE],
                        [15, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [3, 1],
                    diceUsed: [true, true],
                },
                showHudTimerSec: 0,
                showHudTimerTotalSec: 60,
                showHudTimerPhase: 'red',
                action: { type: 'none' },
                demoEffect: 'show_gul_autopass_popup',
            },
        ],
    },

    // ---------------------------------------------------------------- Strategy Lessons (Section 6: 6.1 – 6.16)

    strat_safe_opening: {
        id: 'strat_safe_opening',
        category: 'strategy',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [0, 8, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [false, false],
        },
        steps: [
            {
                id: 'strat_safe_starts_stars',
                targetId: 'board_seat_0_8',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'strat_safe_home_path',
                targetId: 'home_col_0_1',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [52, 8, IN_BASE, IN_BASE],
                        [47, IN_BASE, IN_BASE, IN_BASE], // globalIdx(1,47) = 8 (Star safe square)
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [3, 2],
                    diceUsed: [false, false],
                },
                action: { type: 'none' },
            },
            {
                id: 'strat_open_deploy_fast',
                targetId: 'base_spot_0_0',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [6, 3],
                    diceUsed: [false, false],
                },
                action: {
                    type: 'sequence',
                    seat: 0,
                    moves: [
                        { tok: 0, die: 0 },
                        { tok: 0, die: 1 },
                    ],
                },
            },
            {
                id: 'strat_open_spread_vs_stack',
                targetId: 'board_seat_0_0',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [0, IN_BASE, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [6, 2],
                    diceUsed: [false, false],
                },
                action: { type: 'move', seat: 0, move: { tok: 1, die: 0 } },
            },
        ],
    },

    strat_two_dice_poora: {
        id: 'strat_two_dice_poora',
        category: 'strategy',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [4, 14, IN_BASE, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [3, 2],
            diceUsed: [false, false],
        },
        steps: [
            {
                id: 'strat_dice_split_move',
                targetId: 'dice_tray',
                cameraSeat: 0,
                action: {
                    type: 'sequence',
                    seat: 0,
                    moves: [
                        { tok: 0, die: 0 },
                        { tok: 1, die: 1 },
                    ],
                },
            },
            {
                id: 'strat_dice_double_tap_sprint',
                targetId: 'token_0_0',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [12, IN_BASE, IN_BASE, IN_BASE],
                        [10, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [5, 2],
                    diceUsed: [false, false],
                },
                action: { type: 'move', seat: 0, move: { tok: 0, die: 2, combined: true } },
            },
            {
                id: 'strat_dice_poora_plan',
                targetId: 'token_0_0',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [49, IN_BASE, IN_BASE, IN_BASE],
                        [15, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [4, 2],
                    diceUsed: [false, false],
                },
                action: { type: 'none' },
            },
            {
                id: 'strat_dice_poora_execute',
                targetId: 'home_col_0_4',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [49, IN_BASE, IN_BASE, IN_BASE],
                        [15, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [4, 2],
                    diceUsed: [false, false],
                },
                action: { type: 'move', seat: 0, move: { tok: 0, die: 2, combined: true } },
            },
        ],
    },

    strat_captures_targets: {
        id: 'strat_captures_targets',
        category: 'strategy',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [10, 20, IN_BASE, IN_BASE],
                [2, IN_BASE, IN_BASE, IN_BASE], // global 15 (Red 10+5)
                [0, IN_BASE, IN_BASE, IN_BASE], // global 26 (Start/Safe)
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [5, 2],
            diceUsed: [false, false],
        },
        steps: [
            {
                id: 'strat_cap_scan_first',
                targetId: 'board_seat_0_15',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'strat_cap_pick_furthest',
                targetId: 'board_seat_0_12',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [10, IN_BASE, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE], // global 15 (fresh Green)
                        [38, IN_BASE, IN_BASE, IN_BASE], // global 12 (high-progress Yellow!)
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [5, 2],
                    diceUsed: [false, false],
                },
                action: { type: 'move', seat: 0, move: { tok: 0, die: 1 } },
            },
            {
                id: 'strat_cap_two_in_one',
                targetId: 'board_seat_0_22',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [10, 20, IN_BASE, IN_BASE],
                        [2, 9, IN_BASE, IN_BASE], // global 15 & global 22
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [5, 2],
                    diceUsed: [false, false],
                },
                action: {
                    type: 'sequence',
                    seat: 0,
                    moves: [
                        { tok: 0, die: 0 },
                        { tok: 1, die: 1 },
                    ],
                },
            },
            {
                id: 'strat_cap_local_shield',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [42, IN_BASE, IN_BASE, IN_BASE],
                        [26, IN_BASE, IN_BASE, IN_BASE], // Green global 39 + 3 = 42
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 1,
                    dice: [3, 1],
                    diceUsed: [false, false],
                },
                action: { type: 'none' },
                demoEffect: 'show_save_token_frozen',
            },
        ],
    },

    strat_defence_stacks: {
        id: 'strat_defence_stacks',
        category: 'strategy',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [15, 15, IN_BASE, IN_BASE],
                [1, IN_BASE, IN_BASE, IN_BASE], // Green global 14 (+1 = 15)
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 1,
            active: [true, true, true, true],
            dice: [1, 3],
            diceUsed: [false, false],
        },
        steps: [
            {
                id: 'strat_def_pair_shield',
                targetId: 'board_seat_0_15',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'strat_def_avoid_three_stack',
                targetId: 'board_seat_0_15',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [15, 15, 15, IN_BASE],
                        [1, IN_BASE, IN_BASE, IN_BASE], // Green global 14 + 1 = peels 3rd token!
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 1,
                    dice: [1, 3],
                    diceUsed: [false, false],
                },
                action: { type: 'move', seat: 1, move: { tok: 0, die: 0 } },
            },
            {
                id: 'strat_def_four_stack_wall',
                targetId: 'board_seat_0_15',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [15, 15, 15, 15],
                        [1, 1, 1, IN_BASE], // 3 Green vs 4 Red (2 Pairs) -> still blocked!
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 1,
                    dice: [1, 2],
                    diceUsed: [false, false],
                },
                action: { type: 'none' },
            },
            {
                id: 'strat_def_contested_escape',
                targetId: 'board_seat_0_15',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [15, 15, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE], // Green already sitting on Red Pair (global 15)
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [4, 2],
                    diceUsed: [false, false],
                },
                action: {
                    type: 'sequence',
                    seat: 0,
                    moves: [
                        { tok: 0, die: 0 },
                        { tok: 1, die: 1 },
                    ],
                },
            },
        ],
    },

    strat_leader_dethrone: {
        id: 'strat_leader_dethrone',
        category: 'strategy',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [54, 48, 30, 8],
                [28, IN_BASE, IN_BASE, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [false, false],
        },
        steps: [
            {
                id: 'strat_lead_play_safe',
                targetId: 'board_seat_0_8',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                showHudRivalry: { leaderSeat: 0, leaderPct: 68, tier: 'dethrone' },
                action: { type: 'none' },
            },
            {
                id: 'strat_lead_heat_tier',
                targetId: 'hud_rivalry',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [48, 45, 25, 10], // Red 63% vs Green 48% (Heat)
                        [45, 30, 15, 5],
                        [8, IN_BASE, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [4, 2],
                    diceUsed: [false, false],
                },
                showHudRivalry: { leaderSeat: 0, leaderPct: 63, tier: 'heat' },
                action: { type: 'none' },
            },
            {
                id: 'strat_lead_dethrone_tier',
                targetId: 'hud_rivalry',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [54, 52, 48, 30], // Red 88% (Dethrone)
                        [5, IN_BASE, IN_BASE, IN_BASE],
                        [8, IN_BASE, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [4, 2],
                    diceUsed: [false, false],
                },
                showHudRivalry: { leaderSeat: 0, leaderPct: 88, tier: 'dethrone' },
                action: { type: 'none' },
            },
            {
                id: 'strat_lead_strike_leader',
                targetId: 'board_seat_0_48',
                avoidIds: ['hud_rivalry', 'dice_tray'],
                cameraSeat: 1,
                seedOverride: {
                    tokens: [
                        [54, 52, 48, 30], // Red 88% leader exposed at global 48
                        [33, IN_BASE, IN_BASE, IN_BASE], // Green global 46 + 2 = 48 captures Red!
                        [8, IN_BASE, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 1,
                    dice: [2, 4],
                    diceUsed: [false, false],
                },
                showHudRivalry: { leaderSeat: 0, leaderPct: 88, tier: 'dethrone' },
                action: { type: 'move', seat: 1, move: { tok: 0, die: 0 } },
            },
        ],
    },

    strat_penalty_purpose: {
        id: 'strat_penalty_purpose',
        category: 'strategy',
        autoPlayDefault: true,
        demoCaptureWarningMode: 'always',
        initialState: {
            tokens: [
                [10, 48, IN_BASE, IN_BASE],
                [2, IN_BASE, IN_BASE, IN_BASE], // global 15 (Red 10+5)
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [5, 2],
            diceUsed: [false, false],
        },
        steps: [
            {
                id: 'strat_pen_cost_check',
                targetId: 'board_seat_0_10',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'strat_pen_warning_shield',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [10, 20, IN_BASE, IN_BASE],
                        [2, 9, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [5, 2],
                    diceUsed: [false, false],
                },
                action: { type: 'none' },
                demoEffect: 'show_skip_warn',
            },
            {
                id: 'strat_pen_when_forfeit',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [10, 20, IN_BASE, IN_BASE],
                        [2, 9, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [5, 2],
                    diceUsed: [false, false],
                },
                action: {
                    type: 'sequence',
                    seat: 0,
                    moves: [
                        { tok: 0, die: 1 },
                        { tok: 1, die: 0 },
                    ],
                },
                demoEffect: 'penalty_forfeit',
            },
        ],
    },

    strat_lucky7_wish: {
        id: 'strat_lucky7_wish',
        category: 'strategy',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [IN_BASE, 52, 56, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [3, 4],
            diceUsed: [false, false],
            wishNums: [6, 2],
            wishCooldown: 0,
        },
        steps: [
            {
                id: 'strat_lucky7_setup',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'roll', seat: 0, dice: [6, 6] },
                demoEffect: 'show_lucky7_popup',
            },
            {
                id: 'strat_wish_plan_cooldown',
                targetId: 'hud_wish',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [12, IN_BASE, IN_BASE, IN_BASE],
                        [15, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [4, 2],
                    diceUsed: [false, false],
                    wishNums: [6, 2],
                    wishCooldown: 4,
                },
                showHudWish: [6, 2],
                showHudWishState: 'cooldown',
                showHudWishCooldown: 4,
                action: { type: 'none' },
            },
            {
                id: 'strat_wish_timing_ready',
                targetId: 'hud_wish',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [52, IN_BASE, IN_BASE, IN_BASE],
                        [15, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [3, 4],
                    diceUsed: [false, false],
                    wishNums: [4, 3],
                    wishCooldown: 0,
                },
                showHudWish: [4, 3],
                showHudWishState: 'ready',
                showHudWishCooldown: 0,
                action: { type: 'none' },
            },
        ],
    },

    strat_endgame_gul: {
        id: 'strat_endgame_gul',
        category: 'strategy',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [49, 52, 56, 56],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [2, 3],
            diceUsed: [false, false],
        },
        steps: [
            {
                id: 'strat_end_fourth_guard',
                targetId: 'token_0_0',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                action: { type: 'none' },
            },
            {
                id: 'strat_end_gul_vs_pass',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [52, IN_BASE, IN_BASE, IN_BASE],
                        [15, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [3, 1],
                    diceUsed: [false, false],
                },
                action: { type: 'none' },
                demoEffect: 'show_gul_prompt',
            },
            {
                id: 'strat_end_win_skips_gul',
                targetId: 'popup_card',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [52, 56, 56, 56],
                        [15, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [3, 1],
                    diceUsed: [false, false],
                },
                action: { type: 'move', seat: 0, move: { tok: 0, die: 2, combined: true } },
                demoEffect: 'show_demo_win_banner',
            },
        ],
    },

    strat_timer_guide_t20: {
        id: 'strat_timer_guide_t20',
        category: 'strategy',
        autoPlayDefault: true,
        initialState: {
            tokens: [
                [12, IN_BASE, IN_BASE, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [20, IN_BASE, IN_BASE, IN_BASE],
                [25, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [false, false],
            timerSecondsLeft: 45,
        },
        steps: [
            {
                id: 'strat_timer_pause_tip',
                targetId: 'hud_timer',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                showHudTimerSec: 45,
                showHudTimerTotalSec: 60,
                showHudTimerPhase: 'green',
                action: { type: 'none' },
            },
            {
                id: 'strat_common_mistakes',
                targetId: 'hud_progress',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [15, 15, IN_BASE, IN_BASE],
                        [2, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [4, 2],
                    diceUsed: [false, false],
                },
                showHudProgress: true,
                action: { type: 'none' },
            },
            {
                id: 'strat_quick_decision',
                targetId: 'dice_tray',
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [10, 20, IN_BASE, IN_BASE],
                        [2, 9, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [5, 2],
                    diceUsed: [false, false],
                },
                action: { type: 'none' },
            },
            {
                id: 'strat_think_t20',
                targetId: 'center_home',
                avoidIds: ['dice_tray'],
                cameraSeat: 0,
                seedOverride: {
                    tokens: [
                        [54, 48, 30, 8],
                        [40, 28, IN_BASE, IN_BASE],
                        [12, 5, IN_BASE, IN_BASE],
                        [6, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    current: 0,
                    dice: [6, 5],
                    diceUsed: [false, false],
                },
                action: { type: 'none' },
            },
        ],
    },
};

/**
 * Complete catalog of all 23 validated seeded scenarios (How to Play Basics + 13 Rules + 9 Strategy).
 */
export const ALL_DEMO_RULE_SEEDS: readonly DemoRuleSeedSpec[] = [
    {
        id: 'howto_basics',
        title: 'How to Play (Basics)',
        description: 'Base yards, rolling 6, captures, star squares, home stretch & Centre Home.',
        category: 'howto',
        availableInDemoMenu: true,
        activeLessonId: 'howto_basics',
        seed: ACTIVE_DEMO_LESSONS.howto_basics.initialState,
    },
    {
        id: 'rule_exit_double6',
        title: 'Leaving Base & Unlimited Double 6',
        description: 'Roll 6 to exit base; Double 6 deploys 2 tokens & grants unlimited bonus rolls.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_exit_double6',
        seed: ACTIVE_DEMO_LESSONS.rule_exit_double6.initialState,
    },
    {
        id: 'rule_capture_bonus',
        title: 'Capturing & Bonus Turn',
        description: 'Capture exposed enemies on open squares to return them to base and earn +1 roll.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_capture_bonus',
        seed: ACTIVE_DEMO_LESSONS.rule_capture_bonus.initialState,
    },
    {
        id: 'rule_poora_total',
        title: 'Complete-Roll ("Poora-Total") Rule',
        description: 'Single-die moves that strand the other die unused are blocked; use combined sprint.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_poora_total',
        seed: {
            tokens: [
                [49, IN_BASE, IN_BASE, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [false, false],
        },
        verifyMoves: [{ tok: 0, die: 2, combined: true }],
    },
    {
        id: 'rule_safe_squares',
        title: 'Safe Places (Starts, Stars & Home Path)',
        description: 'Start squares, Star squares (★), and coloured home paths shield tokens from capture.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_safe_squares',
        seed: {
            tokens: [
                [4, IN_BASE, IN_BASE, IN_BASE],
                [47, IN_BASE, IN_BASE, IN_BASE], // globalIdx(1, 47) = 8 (Star safe square)
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [false, false],
        },
        verifyMoves: [{ tok: 0, die: 0 }],
    },
    {
        id: 'rule_pairs_stacks',
        title: 'Protected Pairs & Stack Captures',
        description: '2 matching tokens form a protected Pair; capturing a Pair takes 2 attacking tokens.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_pairs_stacks',
        seed: {
            tokens: [
                [12, 15, IN_BASE, IN_BASE],
                [4, 4, IN_BASE, IN_BASE], // Green pair at globalIdx(1, 4) = 17
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [5, 2],
            diceUsed: [false, false],
        },
        verifyMoves: [
            { tok: 0, die: 0 }, // lands 12+5=17 (1 vs 2 -> safe)
            { tok: 1, die: 1 }, // lands 15+2=17 (2 vs 2 -> captures Green Pair!)
        ],
    },
    {
        id: 'rule_abandoned_pair',
        title: 'Contested Pair Abandonment',
        description: 'Leaving 1 partner behind under an enemy on an open square forfeits that exposed token.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_abandoned_pair',
        seed: {
            tokens: [
                [15, 15, IN_BASE, IN_BASE],
                [2, IN_BASE, IN_BASE, IN_BASE], // globalIdx(1, 2) = 15 (contested square)
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [false, false],
        },
        verifyMoves: [{ tok: 0, die: 0 }],
    },
    {
        id: 'rule_capture_quota_penalty',
        title: 'Compulsory Capture Quota & Penalty',
        description: 'Skipping a mandatory capture sends every offending candidate token back to base.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_capture_quota_penalty',
        seed: {
            tokens: [
                [10, 20, IN_BASE, IN_BASE],
                [2, 9, IN_BASE, IN_BASE], // Green at global 15 (10+5) and global 22 (20+2)
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [5, 2],
            diceUsed: [false, false],
        },
        verifyMoves: [
            { tok: 0, die: 1 }, // deliberately skips capture on 10+5
            { tok: 1, die: 0 }, // deliberately skips capture on 20+2
        ],
    },
    {
        id: 'rule_save_your_token',
        title: 'Save Your Token (Local Capture Shield)',
        description: 'In Local/VS AI games, block an incoming capture up to 2x per match.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_save_your_token',
        seed: {
            tokens: [
                [42, IN_BASE, IN_BASE, IN_BASE], // Red at global 42
                [26, IN_BASE, IN_BASE, IN_BASE], // Green at global 39 (26+13) -> 39 + 3 = 42
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 1,
            active: [true, true, true, true],
            dice: [3, 1],
            diceUsed: [false, false],
        },
        verifyMoves: [{ tok: 0, die: 0 }],
    },
    {
        id: 'rule_gul_or_pass',
        title: 'Centre Home (Gul or Pass?)',
        description: 'A lone runner entering Centre Home prompts Gul (+Bonus Turn) or Pass, except the winning 4th token.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_gul_or_pass',
        seed: {
            // Case A: Prompt opens ([52, -1, -1, -1] lone runner reaching 56 via combined [3, 1])
            tokens: [
                [52, IN_BASE, IN_BASE, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [3, 1],
            diceUsed: [false, false],
        },
        verifyMoves: [{ tok: 0, die: 2, combined: true, gulDecision: 'gul' }],
        secondarySeed: {
            // Case B: Final 4th token skips prompt ([52, 56, 56, 56] with [3, 1]; note hasWon >= 51 is already true on colored path)
            tokens: [
                [52, 56, 56, 56],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [3, 1],
            diceUsed: [false, false],
        },
        secondaryVerifyMoves: [{ tok: 0, die: 2, combined: true }],
    },
    {
        id: 'rule_lucky7_and_wish',
        title: 'Lucky 7 & Lucky Wish',
        description: 'With 0 tokens on the open track and 1+ in base, rolling sum 7 converts to Double 6.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_lucky7_and_wish',
        seed: {
            tokens: [
                [IN_BASE, 52, 56, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [3, 4],
            diceUsed: [false, false],
            wishNums: [6, 2],
            wishCooldown: 0,
        },
    },
    {
        id: 'rule_colored_path_win',
        title: 'Coloured Path Win',
        description: 'Get all 4 tokens onto your coloured home path (51–56) with all dice spent to win.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_colored_path_win',
        seed: {
            tokens: [
                [49, 52, 56, 56],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [2, 3],
            diceUsed: [false, false],
        },
        verifyMoves: [{ tok: 0, die: 2, combined: true }],
    },
    {
        id: 'rule_rivalry',
        title: 'Leader Rivalry (Heat & Dethrone)',
        description: 'When one player pulls far ahead (58%+ Heat, 78%+ Dethrone), opponents unite against the leader.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_rivalry',
        seed: {
            tokens: [
                [54, 52, 48, 30],
                [5, IN_BASE, IN_BASE, IN_BASE],
                [8, IN_BASE, IN_BASE, IN_BASE],
                [2, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [false, false],
        },
    },
    {
        id: 'rule_turn_timer',
        title: 'Turn Timer & Auto-Pass',
        description: 'Optional 60s/90s/120s turn timer auto-plays legal moves and auto-Passes Gul prompts on expiry.',
        category: 'rules',
        availableInDemoMenu: true,
        activeLessonId: 'rule_turn_timer',
        seed: {
            tokens: [
                [12, IN_BASE, IN_BASE, IN_BASE],
                [15, IN_BASE, IN_BASE, IN_BASE],
                [20, IN_BASE, IN_BASE, IN_BASE],
                [25, IN_BASE, IN_BASE, IN_BASE],
            ],
            current: 0,
            active: [true, true, true, true],
            dice: [4, 2],
            diceUsed: [false, false],
            timerSecondsLeft: 5,
        },
    },
    {
        id: 'strat_safe_opening',
        title: 'Safe Places & Opening',
        description: 'Use Start/Star squares safely, deploy early on 6, and balance speed with Pairs.',
        category: 'strategy',
        availableInDemoMenu: true,
        activeLessonId: 'strat_safe_opening',
        seed: ACTIVE_DEMO_LESSONS.strat_safe_opening.initialState,
    },
    {
        id: 'strat_two_dice_poora',
        title: 'Two Dice, Sprint & Poora-Total',
        description: 'Split dice to defend, double-tap to sprint, and avoid dead dice under Poora-Total.',
        category: 'strategy',
        availableInDemoMenu: true,
        activeLessonId: 'strat_two_dice_poora',
        seed: ACTIVE_DEMO_LESSONS.strat_two_dice_poora.initialState,
    },
    {
        id: 'strat_captures_targets',
        title: 'Captures, Targets & Shield',
        description: 'Scan captures first, knock back the furthest threat, and save the Local 2x Shield.',
        category: 'strategy',
        availableInDemoMenu: true,
        activeLessonId: 'strat_captures_targets',
        seed: ACTIVE_DEMO_LESSONS.strat_captures_targets.initialState,
    },
    {
        id: 'strat_defence_stacks',
        title: 'Defence: Pairs & Stacks',
        description: 'Hold Pairs, avoid exposed 3-stacks, wall with 4 tokens, and escape contested squares.',
        category: 'strategy',
        availableInDemoMenu: true,
        activeLessonId: 'strat_defence_stacks',
        seed: ACTIVE_DEMO_LESSONS.strat_defence_stacks.initialState,
    },
    {
        id: 'strat_leader_dethrone',
        title: 'Leader, Heat & Dethrone',
        description: 'Protect a lead safely and unite with rivals when Heat (58%+) or Dethrone (78%+) fires.',
        category: 'strategy',
        availableInDemoMenu: true,
        activeLessonId: 'strat_leader_dethrone',
        seed: ACTIVE_DEMO_LESSONS.strat_leader_dethrone.initialState,
    },
    {
        id: 'strat_penalty_purpose',
        title: 'Missed Capture Penalty',
        description: 'Understand the forfeiture cost, free newcomer warning, and Save Yourself shield.',
        category: 'strategy',
        availableInDemoMenu: true,
        activeLessonId: 'strat_penalty_purpose',
        seed: ACTIVE_DEMO_LESSONS.strat_penalty_purpose.initialState,
    },
    {
        id: 'strat_lucky7_wish',
        title: 'Lucky 7 & Lucky Wish Timing',
        description: 'Set up Lucky 7 breakouts and time your 4-roll Lucky Wish cooldown for pivotal turns.',
        category: 'strategy',
        availableInDemoMenu: true,
        activeLessonId: 'strat_lucky7_wish',
        seed: ACTIVE_DEMO_LESSONS.strat_lucky7_wish.initialState,
    },
    {
        id: 'strat_endgame_gul',
        title: 'Endgame & Gul or Pass',
        description: 'Handle the 4th-token Poora-Total guard, lone Gul or Pass choices, and winning finishes.',
        category: 'strategy',
        availableInDemoMenu: true,
        activeLessonId: 'strat_endgame_gul',
        seed: ACTIVE_DEMO_LESSONS.strat_endgame_gul.initialState,
    },
    {
        id: 'strat_timer_guide_t20',
        title: 'Timer, Mistakes & T20 Tempo',
        description: 'Manage the turn clock, avoid common slips, follow a quick checklist, and play fast.',
        category: 'strategy',
        availableInDemoMenu: true,
        activeLessonId: 'strat_timer_guide_t20',
        seed: ACTIVE_DEMO_LESSONS.strat_timer_guide_t20.initialState,
    },
];

export function getActiveDemoLesson(id: ActiveDemoLessonId): DemoLessonDefinition {
    return ACTIVE_DEMO_LESSONS[id];
}

export function isActiveDemoLessonId(id: string): id is ActiveDemoLessonId {
    return (
        id === 'howto_basics' ||
        id === 'rule_exit_double6' ||
        id === 'rule_poora_total' ||
        id === 'rule_safe_squares' ||
        id === 'rule_capture_bonus' ||
        id === 'rule_pairs_stacks' ||
        id === 'rule_abandoned_pair' ||
        id === 'rule_capture_quota_penalty' ||
        id === 'rule_save_your_token' ||
        id === 'rule_gul_or_pass' ||
        id === 'rule_lucky7_and_wish' ||
        id === 'rule_colored_path_win' ||
        id === 'rule_rivalry' ||
        id === 'rule_turn_timer' ||
        id === 'strat_safe_opening' ||
        id === 'strat_two_dice_poora' ||
        id === 'strat_captures_targets' ||
        id === 'strat_defence_stacks' ||
        id === 'strat_leader_dethrone' ||
        id === 'strat_penalty_purpose' ||
        id === 'strat_lucky7_wish' ||
        id === 'strat_endgame_gul' ||
        id === 'strat_timer_guide_t20'
    );
}
