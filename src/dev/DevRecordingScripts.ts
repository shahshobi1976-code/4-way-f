import type { DevHowToAutoPlaySpeed, DevPixiPopupTestKind } from '../game/bus';

export interface DevRecordingStep {
    id: string;
    popup: DevPixiPopupTestKind;
    startCard?: number;
    startStep?: number;
    endStep?: number;
    autoPlay: boolean;
    speed: DevHowToAutoPlaySpeed;
    waitSec: number;
    closeAfter: boolean;
}

export interface DevRecordingScriptPreset {
    id: string;
    slug: string;
    name: string;
    steps: DevRecordingStep[];
}

export const PIXI_SCRIPT_POPUP_OPTIONS: { kind: DevPixiPopupTestKind; label: string }[] = [
    { kind: 'howto_modal', label: 'How to Play' },
    { kind: 'settings_tour', label: 'Settings Tour (Coach)' },
    { kind: 'demo_play_all', label: 'Play All (Full Playlist)' },
    { kind: 'demo_howto_basics', label: 'Demo: How to Play (Basics)' },
    { kind: 'demo_rule_exit_double6', label: 'Demo: Leaving Base & Double 6' },
    { kind: 'demo_rule_capture_bonus', label: 'Demo: Capturing & Bonus Turn' },
    { kind: 'demo_rule_poora_total', label: 'Demo: Complete-Roll ("Poora-Total")' },
    { kind: 'demo_rule_safe_squares', label: 'Demo: Safe Places (Starts & Stars)' },
    { kind: 'demo_rule_pairs_stacks', label: 'Demo: Protected Pairs & Stacks' },
    { kind: 'demo_rule_abandoned_pair', label: 'Demo: Contested Pair Abandonment' },
    { kind: 'demo_rule_capture_quota_penalty', label: 'Demo: Capture Quota & Penalty' },
    { kind: 'demo_rule_save_your_token', label: 'Demo: Save Your Token Shield' },
    { kind: 'demo_rule_gul_or_pass', label: 'Demo: Centre Home (Gul or Pass?)' },
    { kind: 'demo_rule_lucky7_and_wish', label: 'Demo: Lucky 7 & Lucky Wish' },
    { kind: 'demo_rule_colored_path_win', label: 'Demo: Coloured Path Win' },
    { kind: 'demo_rule_rivalry', label: 'Demo: Leader Rivalry (Heat & Dethrone)' },
    { kind: 'demo_rule_turn_timer', label: 'Demo: Turn Timer & Auto-Pass' },
    { kind: 'history_modal', label: 'Match History' },
    { kind: 'missions_modal', label: 'Daily Missions' },
    { kind: 'privacy_modal', label: 'Privacy Policy' },
    { kind: 'settings_modal', label: 'Settings (Pixi)' },
    { kind: 'music_modal', label: 'Music Picker (Pixi)' },
    { kind: 'pause', label: 'Game Paused' },
    { kind: 'save_token_ad', label: 'Save Your Token (Ad)' },
    { kind: 'save_token_free', label: 'Save Your Token (Free)' },
    { kind: 'gul', label: 'Gul or Pass' },
    { kind: 'skip_warn', label: 'Missed Capture' },
    { kind: 'skip_save_ad', label: 'Save From Penalty (Ad)' },
    { kind: 'skip_save_free', label: 'Save From Penalty (Free)' },
    { kind: 'rivalry_banner', label: 'Rivalry Dethrone Banner' },
    { kind: 'capture_notice', label: 'Compulsory Capture Notice' },
    { kind: 'toast_notice', label: 'Toast Notice' },
    { kind: 'offline_notice', label: 'Offline Notice' },
];

export function isAutoPlayablePixiPopup(kind: DevPixiPopupTestKind): boolean {
    return (
        kind === 'howto_modal' ||
        kind === 'settings_tour' ||
        kind === 'demo_play_all' ||
        kind === 'demo_howto_basics' ||
        kind === 'demo_rule_exit_double6' ||
        kind === 'demo_rule_capture_bonus' ||
        kind === 'demo_rule_poora_total' ||
        kind === 'demo_rule_safe_squares' ||
        kind === 'demo_rule_pairs_stacks' ||
        kind === 'demo_rule_abandoned_pair' ||
        kind === 'demo_rule_capture_quota_penalty' ||
        kind === 'demo_rule_save_your_token' ||
        kind === 'demo_rule_gul_or_pass' ||
        kind === 'demo_rule_lucky7_and_wish' ||
        kind === 'demo_rule_colored_path_win' ||
        kind === 'demo_rule_rivalry' ||
        kind === 'demo_rule_turn_timer' ||
        kind === 'history_modal' ||
        kind === 'missions_modal' ||
        kind === 'privacy_modal' ||
        kind === 'settings_modal'
    );
}

export function slugifyScriptName(name: string): string {
    const cleaned = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return cleaned || 'recording-script';
}

let stepSeq = 1;
export function createRecordingStep(
    partial: Omit<DevRecordingStep, 'id'> & { id?: string },
): DevRecordingStep {
    return {
        id: partial.id || `rec-step-${stepSeq++}`,
        popup: partial.popup,
        startCard: partial.startCard,
        startStep: partial.startStep,
        endStep: partial.endStep,
        autoPlay: partial.autoPlay,
        speed: partial.speed,
        waitSec: partial.waitSec,
        closeAfter: partial.closeAfter,
    };
}

export function cloneScriptSteps(steps: DevRecordingStep[]): DevRecordingStep[] {
    return steps.map((s) =>
        createRecordingStep({
            popup: s.popup,
            startCard: s.startCard,
            startStep: s.startStep,
            endStep: s.endStep,
            autoPlay: s.autoPlay,
            speed: s.speed,
            waitSec: s.waitSec,
            closeAfter: s.closeAfter,
        }),
    );
}

export const PRESET_RECORDING_SCRIPTS: DevRecordingScriptPreset[] = [
    {
        id: 'play_all',
        slug: 'playlist',
        name: 'Play All (all 15 lessons)',
        steps: [
            {
                id: 'preset-play-all-1',
                popup: 'demo_play_all',
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'play_all_part_1',
        slug: 'playlist-part-1',
        name: 'Play All part 1',
        steps: [
            {
                id: 'preset-play-all-p1',
                popup: 'demo_play_all',
                startCard: 1,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'play_all_part_2',
        slug: 'playlist-part-2',
        name: 'Play All part 2',
        steps: [
            {
                id: 'preset-play-all-p2',
                popup: 'demo_play_all',
                startCard: 2,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'play_all_part_3',
        slug: 'playlist-part-3',
        name: 'Play All part 3',
        steps: [
            {
                id: 'preset-play-all-p3',
                popup: 'demo_play_all',
                startCard: 3,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'play_all_part_4',
        slug: 'playlist-part-4',
        name: 'Play All part 4',
        steps: [
            {
                id: 'preset-play-all-p4',
                popup: 'demo_play_all',
                startCard: 4,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'settings_tour',
        slug: 'settings-tour',
        name: 'Settings Tour (all 108 steps)',
        steps: [
            {
                id: 'preset-settings-tour-1',
                popup: 'settings_tour',
                startStep: 1,
                endStep: 108,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'settings_tour_part_1',
        slug: 'settings-tour-part-1',
        name: 'Settings Tour part 1',
        steps: [
            {
                id: 'preset-settings-tour-p1',
                popup: 'settings_tour',
                startStep: 1,
                endStep: 27,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'settings_tour_part_2',
        slug: 'settings-tour-part-2',
        name: 'Settings Tour part 2',
        steps: [
            {
                id: 'preset-settings-tour-p2',
                popup: 'settings_tour',
                startStep: 28,
                endStep: 54,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'settings_tour_part_3',
        slug: 'settings-tour-part-3',
        name: 'Settings Tour part 3',
        steps: [
            {
                id: 'preset-settings-tour-p3',
                popup: 'settings_tour',
                startStep: 55,
                endStep: 81,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'settings_tour_part_4',
        slug: 'settings-tour-part-4',
        name: 'Settings Tour part 4',
        steps: [
            {
                id: 'preset-settings-tour-p4',
                popup: 'settings_tour',
                startStep: 82,
                endStep: 108,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'how_to_play',
        slug: 'how-to-play',
        name: 'How to Play (all cards)',
        steps: [
            {
                id: 'preset-howto-1',
                popup: 'howto_modal',
                startCard: 1,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'match_history',
        slug: 'match-history',
        name: 'Match History',
        steps: [
            {
                id: 'preset-history-1',
                popup: 'history_modal',
                autoPlay: true,
                speed: 'normal',
                waitSec: 1,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'daily_missions',
        slug: 'daily-missions',
        name: 'Daily Missions',
        steps: [
            {
                id: 'preset-missions-1',
                popup: 'missions_modal',
                autoPlay: true,
                speed: 'normal',
                waitSec: 1,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'privacy',
        slug: 'privacy',
        name: 'Privacy',
        steps: [
            {
                id: 'preset-privacy-1',
                popup: 'privacy_modal',
                autoPlay: true,
                speed: 'normal',
                waitSec: 1,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'game_paused',
        slug: 'game-paused',
        name: 'Game Paused',
        steps: [
            {
                id: 'preset-paused-1',
                popup: 'pause',
                autoPlay: false,
                speed: 'normal',
                waitSec: 4,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'save_your_token',
        slug: 'save-your-token',
        name: 'Save Your Token',
        steps: [
            {
                id: 'preset-save-1',
                popup: 'save_token_ad',
                autoPlay: false,
                speed: 'normal',
                waitSec: 4,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'gul_or_pass',
        slug: 'gul-or-pass',
        name: 'Gul or Pass',
        steps: [
            {
                id: 'preset-gul-1',
                popup: 'gul',
                autoPlay: false,
                speed: 'normal',
                waitSec: 4,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'missed_capture',
        slug: 'missed-capture',
        name: 'Missed Capture',
        steps: [
            {
                id: 'preset-missed-1',
                popup: 'skip_warn',
                autoPlay: false,
                speed: 'normal',
                waitSec: 4,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_howto_basics',
        slug: 'demo-howto-basics',
        name: 'Demo: How to Play (Basics)',
        steps: [
            {
                id: 'preset-demo-basics-1',
                popup: 'demo_howto_basics',
                startStep: 1,
                endStep: 7,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_exit_double6',
        slug: 'demo-rule-exit-double6',
        name: 'Demo: Leaving Base & Double 6',
        steps: [
            {
                id: 'preset-demo-exit-1',
                popup: 'demo_rule_exit_double6',
                startStep: 1,
                endStep: 5,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_capture_bonus',
        slug: 'demo-rule-capture-bonus',
        name: 'Demo: Capturing & Bonus Turn',
        steps: [
            {
                id: 'preset-demo-capture-1',
                popup: 'demo_rule_capture_bonus',
                startStep: 1,
                endStep: 4,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_poora_total',
        slug: 'demo-rule-poora-total',
        name: 'Demo: Complete-Roll ("Poora-Total")',
        steps: [
            {
                id: 'preset-demo-poora-1',
                popup: 'demo_rule_poora_total',
                startStep: 1,
                endStep: 5,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_safe_squares',
        slug: 'demo-rule-safe-squares',
        name: 'Demo: Safe Places (Starts & Stars)',
        steps: [
            {
                id: 'preset-demo-safe-1',
                popup: 'demo_rule_safe_squares',
                startStep: 1,
                endStep: 5,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_pairs_stacks',
        slug: 'demo-rule-pairs-stacks',
        name: 'Demo: Protected Pairs & Stacks',
        steps: [
            {
                id: 'preset-demo-stacks-1',
                popup: 'demo_rule_pairs_stacks',
                startStep: 1,
                endStep: 6,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_abandoned_pair',
        slug: 'demo-rule-abandoned-pair',
        name: 'Demo: Contested Pair Abandonment',
        steps: [
            {
                id: 'preset-demo-abandoned-1',
                popup: 'demo_rule_abandoned_pair',
                startStep: 1,
                endStep: 4,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_capture_quota_penalty',
        slug: 'demo-rule-capture-quota-penalty',
        name: 'Demo: Capture Quota & Penalty',
        steps: [
            {
                id: 'preset-demo-quota-1',
                popup: 'demo_rule_capture_quota_penalty',
                startStep: 1,
                endStep: 6,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_save_your_token',
        slug: 'demo-rule-save-your-token',
        name: 'Demo: Save Your Token Shield',
        steps: [
            {
                id: 'preset-demo-save-token-1',
                popup: 'demo_rule_save_your_token',
                startStep: 1,
                endStep: 4,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_gul_or_pass',
        slug: 'demo-rule-gul-or-pass',
        name: 'Demo: Centre Home (Gul or Pass?)',
        steps: [
            {
                id: 'preset-demo-gul-pass-1',
                popup: 'demo_rule_gul_or_pass',
                startStep: 1,
                endStep: 5,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_lucky7_and_wish',
        slug: 'demo-rule-lucky7-and-wish',
        name: 'Demo: Lucky 7 & Lucky Wish',
        steps: [
            {
                id: 'preset-demo-lucky7-wish-1',
                popup: 'demo_rule_lucky7_and_wish',
                startStep: 1,
                endStep: 5,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_colored_path_win',
        slug: 'demo-rule-colored-path-win',
        name: 'Demo: Coloured Path Win',
        steps: [
            {
                id: 'preset-demo-colored-win-1',
                popup: 'demo_rule_colored_path_win',
                startStep: 1,
                endStep: 3,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_rivalry',
        slug: 'demo-rule-rivalry',
        name: 'Demo: Leader Rivalry (Heat & Dethrone)',
        steps: [
            {
                id: 'preset-demo-rivalry-1',
                popup: 'demo_rule_rivalry',
                startStep: 1,
                endStep: 4,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
    {
        id: 'demo_rule_turn_timer',
        slug: 'demo-rule-turn-timer',
        name: 'Demo: Turn Timer & Auto-Pass',
        steps: [
            {
                id: 'preset-demo-turn-timer-1',
                popup: 'demo_rule_turn_timer',
                startStep: 1,
                endStep: 3,
                autoPlay: true,
                speed: 'normal',
                waitSec: 0,
                closeAfter: true,
            },
        ],
    },
];
