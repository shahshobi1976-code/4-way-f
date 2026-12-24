// Step-by-step captions & rule metadata for Demo Board Lessons (20-language registry with English fallback).

import type { ActiveDemoLessonId, DemoRuleSeedId, DemoStepSpec } from './demoLessonData';
import { LANGS, colorName } from '../i18n';
import {
    DEMO_LESSON_TEXT_BATCH1,
    DEMO_NOTICE_TEXT_BATCH1,
    DEMO_UI_TEXT_BATCH1,
    DEMO_UI_TEXT_EN,
    type DemoNoticeEntry,
    type DemoUiTextDict,
} from './demoLessonTextBatch1';
import {
    DEMO_LESSON_TEXT_BATCH2A,
    DEMO_NOTICE_TEXT_BATCH2A,
    DEMO_UI_TEXT_BATCH2A,
} from './demoLessonTextBatch2a';
import {
    DEMO_LESSON_TEXT_BATCH2B,
    DEMO_NOTICE_TEXT_BATCH2B,
    DEMO_UI_TEXT_BATCH2B,
} from './demoLessonTextBatch2b';
import {
    DEMO_LESSON_TEXT_BATCH3A,
    DEMO_NOTICE_TEXT_BATCH3A,
    DEMO_UI_TEXT_BATCH3A,
} from './demoLessonTextBatch3a';
import {
    DEMO_LESSON_TEXT_BATCH3B,
    DEMO_NOTICE_TEXT_BATCH3B,
    DEMO_UI_TEXT_BATCH3B,
} from './demoLessonTextBatch3b';
import { DEMO_STRATEGY_META_EN, DEMO_STRATEGY_TEXT_EN } from './demoStrategyTextEn';
import { DEMO_STRATEGY_TEXT_BATCH1 } from './demoStrategyTextBatch1';
import { DEMO_STRATEGY_TEXT_BATCH2 } from './demoStrategyTextBatch2';
import { DEMO_STRATEGY_TEXT_BATCH3 } from './demoStrategyTextBatch3';

export type { DemoNoticeEntry, DemoUiTextDict };
export { DEMO_UI_TEXT_EN, DEMO_STRATEGY_META_EN };

const DEMO_SUPPORTED_LANGS = LANGS.map((l) => l.code);

export interface DemoLessonStepTextEntry {
    title: string;
    text: string;
}

export type DemoLessonStepDict = Record<string, DemoLessonStepTextEntry>;

export const DEMO_LESSON_TEXT_EN: Record<ActiveDemoLessonId, DemoLessonStepDict> = {
    howto_basics: {
        basics_base_yard: {
            title: 'Your Base Yard',
            text: 'Each player starts with 4 tokens in their corner yard. Roll a 6 to deploy a token.',
        },
        basics_roll_six: {
            title: 'Roll Two Dice',
            text: 'Roll both dice on your turn. Red rolled 6 and 3, unlocking a token from base.',
        },
        basics_exit_base: {
            title: 'Deploy Onto Start',
            text: 'Use the 6 to move your token onto your colored Start square—a Safe square.',
        },
        basics_capture_enemy: {
            title: 'Capture & Bonus Turn',
            text: 'Use the 3 to land on Green. Capturing sends Green back to base and awards +1 Bonus Turn!',
        },
        basics_safe_star: {
            title: 'Star Safe Squares',
            text: 'Star squares protect every token on them. Opponents cannot capture you while waiting here.',
        },
        basics_home_stretch: {
            title: 'Colored Home Path',
            text: 'After circling the outer track, enter your colored Home Stretch—safe from all opponents.',
        },
        basics_center_home: {
            title: 'Centre Home & Win',
            text: 'Land inside your colored path or reach Centre Home (56) with all 4 tokens to win!',
        },
    },

    rule_exit_double6: {
        exit_need_six: {
            title: 'Need a 6 to Exit',
            text: 'No 6 was rolled (4 and 2). Base tokens cannot leave the yard without at least one 6.',
        },
        exit_single_six: {
            title: 'Single 6 Exits One Token',
            text: 'A single 6 brings 1 token out onto Start, then spends the 3. Single 6 gives no bonus roll.',
        },
        exit_roll_double6: {
            title: 'Double 6 Roll!',
            text: 'Rolling Double 6 lets you deploy two tokens out at once and guarantees a bonus turn.',
        },
        exit_deploy_two: {
            title: 'Deploy Two Tokens',
            text: 'Both 6s bring two more Red tokens onto your Start square together.',
        },
        exit_unlimited_bonus: {
            title: 'Unlimited Double 6s',
            text: 'Double 6 awards another bonus roll every single time—with no 3-in-a-row forfeit limit!',
        },
    },

    rule_capture_bonus: {
        cap_safe_vs_open: {
            title: 'Safe Stars vs Open Squares',
            text: 'Yellow is safe on the Star square (8), while Green sits exposed one step ahead on square 9.',
        },
        cap_roll_five: {
            title: 'Compulsory Capture Roll',
            text: 'Red rolls 5 and 2. Green is 5 steps away on an open square, so capture is mandatory!',
        },
        cap_land_and_return: {
            title: 'Capture & Return to Base',
            text: 'Red lands on Green with the 5, sends Green back to base, and earns a Bonus Turn.',
        },
        cap_bonus_roll: {
            title: 'Use Remaining Die & Bonus',
            text: 'After spending the remaining 2, Red takes the unlocked Capture Bonus Roll immediately!',
        },
    },

    rule_poora_total: {
        poora_roll_4_2: {
            title: 'Poora-Total ("Use All Dice")',
            text: 'Red sits 7 steps from Centre Home and rolls 4 and 2. Both dice must be played if a full path exists.',
        },
        poora_single_blocked: {
            title: 'Stranding a Die Is Blocked',
            text: 'Moving only 4 lands on 53 (3 left), stranding the 2 unusable. Playing only 2 lands on 51, stranding the 4!',
        },
        poora_combined_sprint: {
            title: 'Use Combined Total (4 + 2 = 6)',
            text: 'Double-tap or select the Combined Sprint to move all 6 steps at once onto square 55, spending both dice cleanly.',
        },
        poora_pair_order: {
            title: 'Two Tokens & Exact Totals',
            text: 'Now Red has tokens on 52 and 54 and rolls 3 and 2. Only one move order spends both dice legally.',
        },
        poora_spend_both: {
            title: 'Play Both Dice Together',
            text: 'Token 1 uses 3 to reach 55, and Token 2 uses 2 into Centre Home (56). Zero wasted dice!',
        },
    },

    rule_safe_squares: {
        safe_start_squares: {
            title: 'Coloured Start Squares',
            text: 'Each player’s coloured Start square—including your own—is a Safe square. No token can ever be captured there.',
        },
        safe_star_squares: {
            title: 'Star Safe Squares (★)',
            text: 'The 4 Star squares around the track protect every token resting on them—both your own and rivals.',
        },
        safe_shared_landing: {
            title: 'Landing Together Without Capture',
            text: 'Red moves 4 steps onto the Star square alongside Green. Both tokens share the square safely with zero capture.',
        },
        safe_hostile_start: {
            title: 'Opponent Start Squares Are Safe',
            text: 'Red lands right on Green’s Start square! Every coloured Start protects any colour waiting on it.',
        },
        safe_home_stretch: {
            title: 'Coloured Home Stretch',
            text: 'Inside your own coloured Home Path (51–56), opponents cannot enter—your tokens are 100% safe until Centre Home.',
        },
    },

    rule_pairs_stacks: {
        stack_one_token: {
            title: '1 Token: Exposed Target',
            text: 'A lone token (1) on an open square has no shield. 1 enemy token captures it and sends it back to base.',
        },
        stack_two_pair_shield: {
            title: '2 Tokens: Protected Pair',
            text: '2 matching tokens on one square form a Pair. A single attacker (1 vs 2) lands peacefully and cannot break it.',
        },
        stack_two_pair_attack: {
            title: '2 vs 2: Breaking a Pair',
            text: 'Red’s first token sits on the Pair, and the second Red token arrives right behind—2 vs 2 captures both Green tokens!',
        },
        stack_three_odd_one_out: {
            title: '3 Tokens: Only 3rd Is Exposed',
            text: 'In a 3-stack, 2 tokens stay paired as a shield while the extra 3rd token is unprotected—1 attacker captures only the 3rd!',
        },
        stack_four_safe_vs_three: {
            title: '4 Tokens: Double Pair Shield',
            text: 'A 4-stack forms 2 full Pairs. Even 3 attackers together (3 vs 4) cannot capture any token from a 4-stack.',
        },
        stack_four_need_four: {
            title: '4 vs 4: Full Stack Capture',
            text: 'Matching the 4-stack with a 4th attacking token breaks both Pairs at once, sending all 4 enemies back to base!',
        },
    },

    rule_abandoned_pair: {
        aband_contested_pair: {
            title: 'Contested Pair Under Enemy',
            text: 'Red holds a Pair on square 15 alongside an enemy Green token. As long as both Red partners stay, Red is shielded.',
        },
        aband_split_move: {
            title: 'Leaving One Partner Behind',
            text: 'Red uses 4 and 2 to sprint one token away. The lone partner left behind loses its Pair shield under Green.',
        },
        aband_turn_end_forfeit: {
            title: 'Abandoned Pair Auto-Forfeit',
            text: 'At turn end, leaving a lone token under an enemy automatically returns that abandoned token to base (no enemy bonus).',
        },
        aband_how_to_stay_safe: {
            title: 'How to Avoid Abandonment',
            text: 'Move both partners off the contested square together (like 4 and 4) or capture first so neither is stranded alone.',
        },
    },

    rule_capture_quota_penalty: {
        quota_roll_obligations: {
            title: 'Compulsory Capture Quota',
            text: 'Every rolled capture you can legally make adds to your turn’s Capture Quota. Red has 2 captures available on 5 and 2!',
        },
        quota_two_captures_needed: {
            title: 'Quota Tracks All Candidates',
            text: 'Both tokens (using 5 on Token 1 and 2 on Token 2) threaten Green tokens. Missing either capture risks a Penalty.',
        },
        quota_skip_warning: {
            title: 'Missed Capture Warning',
            text: 'Moving past an available capture triggers a warning popup: Go Back to take the capture, or Continue Anyway at your own risk.',
        },
        quota_continue_miss: {
            title: 'Ignoring the Quota',
            text: 'If you tap Continue Anyway and finish your turn without fulfilling the required captures, your skipped move completes first.',
        },
        quota_penalty_popup: {
            title: 'Penalty Return to Base',
            text: 'At turn end, every offending token that skipped a required capture flashes and is sent straight back to Base!',
        },
        quota_double_capture_win: {
            title: 'Take Captures to Earn Bonus',
            text: 'Completing all required captures avoids any penalty, sends both enemies to base, and awards a Bonus Turn!',
        },
    },

    rule_save_your_token: {
        save_incoming_attack: {
            title: 'Incoming Capture on Red',
            text: 'Green rolled 3 and 1 and sits 3 steps behind Red on an open square. In Local/VS AI games, you can shield your token!',
        },
        save_popup_frozen: {
            title: 'Save Your Token (12s Shield)',
            text: 'The Save Your Token popup opens with a 2 / 2 shield badge and a 12s countdown (frozen here). Tap Free Save Token—no real ad runs.',
        },
        save_free_used: {
            title: 'Saved with Free Shield!',
            text: 'Red stays safe on the square with 1 / 2 shields remaining. The capture is blocked and Green earns no bonus turn!',
        },
        save_no_bonus_turn: {
            title: 'Attacker Gets No Bonus Turn',
            text: 'Green finishes its remaining 1 and hands the turn over with no bonus roll. Red survives intact on square 42.',
        },
    },

    rule_gul_or_pass: {
        gul_lone_runner: {
            title: 'Lone Active Runner',
            text: 'Red has 1 active token at 52 and 3 in base. Rolling 3 and 1 lets Red sprint all 4 steps to Centre Home (56).',
        },
        gul_prompt_open: {
            title: 'Gul or Pass? Prompt',
            text: 'Before a lone runner enters Centre Home, the game asks: take GUL (+1 Extra Turn) or PASS to keep the token on track.',
        },
        gul_pass_result: {
            title: 'PASS Result & Auto-Pass',
            text: 'Choosing PASS leaves Red at 52 and spends both dice. If the turn timer runs out on this prompt, the game also auto-PASSes!',
        },
        gul_final_token_seed: {
            title: '4th & Final Winning Token',
            text: 'Now 3 Red tokens are already in Centre Home and only 1 sits at 52 with 3 and 1 rolled—the final token to finish!',
        },
        gul_final_no_prompt_win: {
            title: 'Final Token Skips the Prompt',
            text: 'The winning 4th token finishes immediately without asking Gul or Pass! This demo preview skips real victory screens and saving.',
        },
    },

    rule_lucky7_and_wish: {
        lucky7_eligible: {
            title: 'When Lucky 7 Unlocks',
            text: 'With zero tokens on the open track and at least 1 in base, Lucky 7 activates—turning any roll totalling 7 into Double 6!',
        },
        lucky7_convert_popup: {
            title: '4 + 3 Becomes 6 + 6!',
            text: 'Red rolls 4 and 3 (sum 7). The Lucky Seven popup celebrates as the dice automatically upgrade to Double 6!',
        },
        wish_pill_cooldown: {
            title: 'Wish Pill: 4-Roll Cooldown',
            text: 'Pick any dice pair except 6+6 with Wish. Setting or changing a Wish starts a 4-roll wait shown on this demo Wish pill.',
        },
        wish_pill_ready: {
            title: 'Wish Ready (1x Per Match)',
            text: 'After 4 rolls, the Wish unlocks on your roll turn—preview only here, with no real ad or store changes.',
        },
        wish_pill_locked: {
            title: 'Locked: No More Wish',
            text: 'Once used for the match, the Wish pill locks as "No More Wish" until the next game begins.',
        },
    },

    rule_colored_path_win: {
        colwin_almost_there: {
            title: 'Coloured Path Win Goal',
            text: 'You do not need every token on 56 to win—getting all 4 tokens onto your coloured path (51–56) wins immediately!',
        },
        colwin_enter_colored_path: {
            title: '4th Token Enters the Path',
            text: 'Red combines 2 and 3 to sprint from 49 onto 54. Now all 4 Red tokens sit on the coloured home path (54, 52, 56, 56)!',
        },
        colwin_instant_demo_win: {
            title: 'Instant Demo Celebration',
            text: 'All 4 tokens reached 51+, so Red wins on the spot! This preview keeps you in the lesson with zero ranking or save changes.',
        },
    },

    rule_rivalry: {
        rivalry_heat_tier: {
            title: 'Leader Heat Tier (58%+)',
            text: 'At 58%+ progress (or 35%+ with a 15%+ lead), Heat turns on! Opponents watch the progress bar and close the gap.',
        },
        rivalry_dethrone_tier: {
            title: 'Dethrone Tier (78%+)',
            text: 'At 78%+ (or 55%+ with a 22%+ lead), Dethrone fires! The TARGET LOCKED banner urges every rival to stop the leader.',
        },
        rivalry_leader_hit: {
            title: 'Leader Hit Banner',
            text: 'Green captures Red’s exposed token while Red leads. The LEADER DETHRONED banner fires and gives rivals fresh momentum!',
        },
        rivalry_grudge_payback: {
            title: 'Revenge Grudge Payback',
            text: 'A captured player holds a temporary grudge against the attacker. Capturing them back triggers the PAYBACK! banner.',
        },
    },

    rule_turn_timer: {
        timer_colors_calm: {
            title: 'Timer Ring: Green (Calm)',
            text: 'When turn timers are enabled (60s, 90s, or 120s), plenty of time shows a calm green ring—synthetic here so nothing locks.',
        },
        timer_warning_critical: {
            title: 'Amber & Flashing Red',
            text: 'Under 25s the clock turns amber; under 10s it flashes red to warn you. This demo countdown never ends the step or locks controls.',
        },
        timer_gul_autopass: {
            title: 'Gul Timeout Auto-PASS',
            text: 'If time runs out while the Gul or Pass popup is open, the game automatically picks PASS so your token stays safe on the path.',
        },
    },

    ...DEMO_STRATEGY_TEXT_EN,
};

export interface DemoRuleMetaText {
    title: string;
    desc: string;
}

export const DEMO_RULE_META_EN: Record<DemoRuleSeedId, DemoRuleMetaText> = {
    rule_exit_double6: {
        title: 'Leaving Base & Unlimited Double 6',
        desc: 'Exit base on 6, deploy two tokens on 6+6, and earn unlimited bonus rolls.',
    },
    rule_capture_bonus: {
        title: 'Capturing & Bonus Turn',
        desc: 'Capture exposed enemies on open squares to send them back & earn +1 roll.',
    },
    rule_poora_total: {
        title: 'Complete-Roll ("Poora-Total") Rule',
        desc: 'Single-die moves cannot strand the second die unusable; use double-tap sprint.',
    },
    rule_safe_squares: {
        title: 'Safe Places (Starts & Stars)',
        desc: 'Start squares, Star squares, and colored paths shield all tokens from capture.',
    },
    rule_pairs_stacks: {
        title: 'Protected Pairs & Stack Captures',
        desc: '2 matching tokens form a shield; capturing a Pair takes 2 attacking tokens.',
    },
    rule_abandoned_pair: {
        title: 'Contested Pair Abandonment',
        desc: 'Splitting a contested Pair under an enemy forfeits the lone abandoned token.',
    },
    rule_capture_quota_penalty: {
        title: 'Capture Quota & Penalty',
        desc: 'Skipping a required capture returns your offending token(s) to base.',
    },
    rule_save_your_token: {
        title: 'Save Your Token Shield',
        desc: 'Shield a threatened token in Local/VS AI up to 2 times per match.',
    },
    rule_gul_or_pass: {
        title: 'Centre Home (Gul or Pass?)',
        desc: 'Lone active tokens prompt Gul (+Bonus Turn) or Pass except on the winning token.',
    },
    rule_lucky7_and_wish: {
        title: 'Lucky 7 & Lucky Wish',
        desc: 'With no tokens on the open track and 1+ in base, sum 7 converts into 6+6.',
    },
    rule_colored_path_win: {
        title: 'Coloured Path Win',
        desc: 'First player to get all 4 tokens onto their colored path (51–56) wins.',
    },
    rule_rivalry: {
        title: 'Leader Rivalry (Heat & Dethrone)',
        desc: 'High-lead leaders trigger Heat (58%+) and Dethrone (78%+) counter-play.',
    },
    rule_turn_timer: {
        title: 'Turn Timer & Auto-Pass',
        desc: 'Optional 60s/90s/120s turn clock auto-plays and auto-Passes Gul prompts.',
    },
};

const ALL_LESSON_BATCHES_MAP: Record<
    string,
    Partial<Record<ActiveDemoLessonId, DemoLessonStepDict>>
> = {
    ...DEMO_LESSON_TEXT_BATCH1,
    ...DEMO_LESSON_TEXT_BATCH2A,
    ...DEMO_LESSON_TEXT_BATCH2B,
    ...DEMO_LESSON_TEXT_BATCH3A,
    ...DEMO_LESSON_TEXT_BATCH3B,
};

const ALL_STRATEGY_BATCHES_MAP: Record<
    string,
    Partial<Record<ActiveDemoLessonId, DemoLessonStepDict>>
> = {
    ...DEMO_STRATEGY_TEXT_BATCH1,
    ...DEMO_STRATEGY_TEXT_BATCH2,
    ...DEMO_STRATEGY_TEXT_BATCH3,
};

export const DEMO_LESSON_TEXT_BY_LANG: Record<
    string,
    Partial<Record<ActiveDemoLessonId, DemoLessonStepDict>>
> = Object.fromEntries(
    DEMO_SUPPORTED_LANGS.map((lang) => [
        lang,
        lang === 'en'
            ? DEMO_LESSON_TEXT_EN
            : {
                  ...(ALL_LESSON_BATCHES_MAP[lang] ?? {}),
                  ...(ALL_STRATEGY_BATCHES_MAP[lang] ?? {}),
              },
    ]),
);

const UI_BATCH1_MAP: Record<string, DemoUiTextDict> = {
    ...DEMO_UI_TEXT_BATCH1,
    ...DEMO_UI_TEXT_BATCH2A,
    ...DEMO_UI_TEXT_BATCH2B,
    ...DEMO_UI_TEXT_BATCH3A,
    ...DEMO_UI_TEXT_BATCH3B,
};
const NOTICE_BATCH1_MAP: Record<string, Record<string, DemoNoticeEntry>> = {
    ...DEMO_NOTICE_TEXT_BATCH1,
    ...DEMO_NOTICE_TEXT_BATCH2A,
    ...DEMO_NOTICE_TEXT_BATCH2B,
    ...DEMO_NOTICE_TEXT_BATCH3A,
    ...DEMO_NOTICE_TEXT_BATCH3B,
};

export function getDemoUiText(
    key: keyof DemoUiTextDict,
    lang: string,
    vars?: Record<string, string | number>,
): string {
    const loc = lang && lang !== 'en' ? UI_BATCH1_MAP[lang]?.[key] : undefined;
    let out = (loc && loc.trim().length > 0 ? loc : DEMO_UI_TEXT_EN[key]) ?? '';
    if (vars) {
        for (const [k, v] of Object.entries(vars)) {
            out = out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        }
    }
    return out;
}

export function getDemoStepNoticeText(
    stepId: string,
    lang: string,
    fallback: DemoStepSpec['noticeBanner'],
): DemoStepSpec['noticeBanner'] {
    if (!fallback) return undefined;
    if (!lang || lang === 'en') return fallback;
    const loc = NOTICE_BATCH1_MAP[lang]?.[stepId];
    if (!loc) return fallback;
    return {
        ...fallback,
        captureNotice:
            fallback.captureNotice && loc.captureNotice?.trim()
                ? loc.captureNotice
                : fallback.captureNotice,
        toastMessage:
            fallback.toastMessage && loc.toastMessage?.trim()
                ? loc.toastMessage
                : fallback.toastMessage,
        rivalryBanner:
            fallback.rivalryBanner && loc.rivalryBanner?.title?.trim() && loc.rivalryBanner?.message?.trim()
                ? {
                      ...fallback.rivalryBanner,
                      title: loc.rivalryBanner.title,
                      message: loc.rivalryBanner.message,
                  }
                : fallback.rivalryBanner,
    };
}

export function getDemoLessonStepText(
    lessonId: ActiveDemoLessonId,
    stepId: string,
    lang: string,
): DemoLessonStepTextEntry {
    const localized = DEMO_LESSON_TEXT_BY_LANG[lang]?.[lessonId]?.[stepId];
    if (localized?.title?.trim() && localized?.text?.trim()) {
        return localized;
    }
    const enEntry = DEMO_LESSON_TEXT_EN[lessonId]?.[stepId];
    return enEntry ?? { title: stepId, text: '' };
}

export const DEMO_BLUE_NAME_BY_LANG: Record<string, string> = {
    en: 'Blue',
    zh: '蓝',
    hi: 'नीला',
    es: 'Azul',
    fr: 'Bleu',
    ar: 'أزرق',
    bn: 'নীল',
    pt: 'Azul',
    ru: 'Синий',
    ur: 'نیلا',
    id: 'Biru',
    de: 'Blau',
    ja: '青',
    tr: 'Mavi',
    vi: 'Xanh dương',
    ko: '파랑',
    it: 'Blu',
    fa: 'آبی',
    ta: 'நீலம்',
    te: 'నీలం',
};

export function getDemoSeatColorName(lang: string, seat: number): string {
    if (seat === 3) {
        return DEMO_BLUE_NAME_BY_LANG[lang] ?? 'Blue';
    }
    return colorName(lang, seat);
}

export function getDemoRuleMetaText(ruleId: DemoRuleSeedId): DemoRuleMetaText {
    return DEMO_RULE_META_EN[ruleId];
}

export function getExpectedDemoStepCount(): number {
    return Object.values(DEMO_LESSON_TEXT_EN).reduce(
        (sum, dict) => sum + Object.keys(dict).length,
        0,
    );
}

export function getMissingDemoLessonTextReport(): Record<string, number> {
    const total = getExpectedDemoStepCount();
    const report: Record<string, number> = {};
    for (const lang of DEMO_SUPPORTED_LANGS) {
        if (lang === 'en') {
            report[lang] = 0;
            continue;
        }
        let present = 0;
        const langMap = DEMO_LESSON_TEXT_BY_LANG[lang];
        if (langMap) {
            for (const [lessonId, dict] of Object.entries(DEMO_LESSON_TEXT_EN)) {
                const locDict = langMap[lessonId as ActiveDemoLessonId];
                if (!locDict) continue;
                for (const stepId of Object.keys(dict)) {
                    const entry = locDict[stepId];
                    if (entry?.title?.trim() && entry?.text?.trim()) {
                        present++;
                    }
                }
            }
        }
        report[lang] = Math.max(0, total - present);
    }
    return report;
}
