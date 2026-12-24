import {
    ALL_DEMO_RULE_SEEDS,
    ACTIVE_DEMO_LESSONS,
    cloneTokens,
    type ActiveDemoLessonId,
    type DemoScriptMove,
    type DemoSeedState,
} from '../src/game/demoLessonData';
import {
    HOME,
    IN_BASE,
    SAFE,
    evaluateRivalryState,
    findAbandonedContestedTokens,
    findCombinedSprintMove,
    globalIdx,
    hasWon,
    legalMovesForTurn,
    luckySevenAllowed,
    offendingTokensForPenalty,
    shouldPromptGulChoice,
    evaluateCaptureObligation,
    type Tokens,
} from '../src/game/rules';

function assert(cond: unknown, msg: string): void {
    if (!cond) {
        console.error('❌ DEMO SEEDS TEST FAILED:', msg);
        process.exit(1);
    }
}

function validateSeedShape(id: string, seed: DemoSeedState): void {
    assert(Array.isArray(seed.tokens) && seed.tokens.length === 4, `${id}: tokens must have 4 rows`);
    for (let s = 0; s < 4; s++) {
        assert(Array.isArray(seed.tokens[s]) && seed.tokens[s].length === 4, `${id}: seat ${s} must have 4 tokens`);
        for (let t = 0; t < 4; t++) {
            const pos = seed.tokens[s][t];
            assert(
                Number.isInteger(pos) && (pos === IN_BASE || (pos >= 0 && pos <= HOME)),
                `${id}: seat ${s} token ${t} pos=${pos} out of range`,
            );
        }
    }
    assert(Array.isArray(seed.active) && seed.active.length === 4, `${id}: active must have length 4`);
    assert(
        seed.current >= 0 && seed.current <= 3 && seed.active[seed.current],
        `${id}: current seat ${seed.current} must be active`,
    );
    assert(
        seed.dice.length === 2 &&
            seed.dice[0] >= 1 &&
            seed.dice[0] <= 6 &&
            seed.dice[1] >= 1 &&
            seed.dice[1] <= 6,
        `${id}: invalid dice [${seed.dice.join(', ')}]`,
    );
    assert(Array.isArray(seed.diceUsed) && seed.diceUsed.length === 2, `${id}: diceUsed must have length 2`);
}

function applyScriptedMove(
    label: string,
    tokens: Tokens,
    seat: number,
    dice: [number, number],
    diceUsed: [boolean, boolean],
    active: boolean[],
    mv: DemoScriptMove,
): { capturesCount: number; reachedHome: boolean; promptGul: boolean } {
    const legal = legalMovesForTurn(tokens, seat, dice, diceUsed, active);
    let chosen = legal.find((m) => m.tok === mv.tok && m.die === mv.die);
    if (!chosen && (mv.combined || mv.die === 2)) {
        chosen = findCombinedSprintMove(tokens, seat, mv.tok, dice, diceUsed, active) ?? undefined;
    }
    assert(Boolean(chosen), `${label}: scripted move tok=${mv.tok}, die=${mv.die} must be legal`);
    if (!chosen) return { capturesCount: 0, reachedHome: false, promptGul: false };

    const promptGul = shouldPromptGulChoice(tokens, seat, chosen.value, chosen.die, dice, undefined, chosen.tok);
    const gulChoice = mv.gulDecision ?? 'gul';
    if (promptGul && gulChoice === 'pass') {
        if (chosen.die === 2) {
            diceUsed[0] = true;
            diceUsed[1] = true;
        } else {
            diceUsed[chosen.die] = true;
        }
        return { capturesCount: 0, reachedHome: false, promptGul };
    }

    tokens[seat][chosen.tok] = chosen.to;
    if (chosen.die === 2) {
        diceUsed[0] = true;
        diceUsed[1] = true;
    } else {
        diceUsed[chosen.die] = true;
    }
    for (const cap of chosen.captures) {
        tokens[cap.p][cap.t] = IN_BASE;
    }
    return {
        capturesCount: chosen.captures.length,
        reachedHome: chosen.to === HOME,
        promptGul,
    };
}

// 1. Validate catalog count & seed shapes for all 23 howto/rule/strategy scenarios
assert(ALL_DEMO_RULE_SEEDS.length === 23, `Expected 23 seeded scenarios, got ${ALL_DEMO_RULE_SEEDS.length}`);
const seenSpecIds = new Set<string>();
const seedResults: string[] = [];
for (const spec of ALL_DEMO_RULE_SEEDS) {
    assert(!seenSpecIds.has(spec.id), `Duplicate rule seed id: ${spec.id}`);
    seenSpecIds.add(spec.id);
    validateSeedShape(spec.id, spec.seed);
    let detail = spec.availableInDemoMenu ? 'active' : 'coming_soon';
    if (spec.verifyMoves) {
        const toks = cloneTokens(spec.seed.tokens);
        const du: [boolean, boolean] = [...spec.seed.diceUsed] as [boolean, boolean];
        for (let i = 0; i < spec.verifyMoves.length; i++) {
            const res = applyScriptedMove(
                `${spec.id}.verify[${i}]`,
                toks,
                spec.seed.current,
                spec.seed.dice,
                du,
                spec.seed.active,
                spec.verifyMoves[i],
            );
            if (spec.id === 'rule_gul_or_pass') {
                assert(res.promptGul === true, 'rule_gul_or_pass primary seed must open Gul or Pass prompt');
                detail += ', gulPrompt=true';
            }
            if (spec.id === 'rule_poora_total') {
                assert(toks[0][0] === 55 && du[0] && du[1], 'rule_poora_total combined sprint lands on 55 spending both dice');
                detail += ', sprint=55';
            }
            if (spec.id === 'rule_safe_squares') {
                assert(res.capturesCount === 0 && toks[1][0] === 47, 'rule_safe_squares shared Star yields 0 captures');
                detail += ', safeCap=0';
            }
            if (spec.id === 'rule_pairs_stacks') {
                if (i === 0) assert(res.capturesCount === 0, 'rule_pairs_stacks 1v2 yields 0 captures');
                if (i === 1) assert(res.capturesCount === 2, 'rule_pairs_stacks 2v2 captures 2 tokens');
                detail += i === 1 ? ', 2v2Cap=2' : '';
            }
            if (spec.id === 'rule_abandoned_pair') {
                const aband = findAbandonedContestedTokens(spec.seed.tokens, toks, 0, spec.seed.active);
                assert(aband.length === 1 && aband[0].tok === 1, 'rule_abandoned_pair flags tok 1 abandoned');
                detail += ', aband=1';
            }
            if (spec.id === 'rule_save_your_token') {
                assert(res.capturesCount === 1, 'rule_save_your_token seed triggers incoming capture before shield');
                detail += ', incomingCap=1';
            }
            if (spec.id === 'rule_colored_path_win') {
                assert(hasWon(spec.seed.tokens, 0) === false && hasWon(toks, 0) === true, 'rule_colored_path_win flips hasWon false -> true');
                detail += ', hasWon=true';
            }
        }
        if (spec.id === 'rule_capture_quota_penalty') {
            const ob = evaluateCaptureObligation(spec.seed.tokens, spec.seed.current, spec.seed.dice, spec.seed.active);
            const off = offendingTokensForPenalty(ob, 0, new Set(), spec.seed.tokens[spec.seed.current]);
            assert(ob.required === 2 && off.length === 2, 'rule_capture_quota_penalty requires 2 and flags 2 offenders');
            detail += ', req=2, off=2';
        }
    }
    if (spec.id === 'rule_lucky7_and_wish') {
        assert(luckySevenAllowed(spec.seed.tokens, 0) === true, 'rule_lucky7_and_wish seed must enable Lucky 7');
        assert(
            !(spec.seed.wishNums && spec.seed.wishNums[0] === 6 && spec.seed.wishNums[1] === 6),
            'rule_lucky7_and_wish wish pair must never be 6+6',
        );
        detail += ', lucky7=true';
    }
    if (spec.id === 'rule_rivalry') {
        const riv = evaluateRivalryState(spec.seed.tokens, -1, spec.seed.active);
        assert(riv.tier === 'dethrone' && riv.leaderPct >= 78, `rule_rivalry catalog seed must be dethrone >= 78%, got ${riv.tier} ${riv.leaderPct}%`);
        detail += `, dethrone=${riv.leaderPct}%`;
    }
    if (spec.secondarySeed) {
        validateSeedShape(`${spec.id}.secondary`, spec.secondarySeed);
        if (spec.secondaryVerifyMoves) {
            const toks2 = cloneTokens(spec.secondarySeed.tokens);
            const du2: [boolean, boolean] = [...spec.secondarySeed.diceUsed] as [boolean, boolean];
            for (let i = 0; i < spec.secondaryVerifyMoves.length; i++) {
                const res = applyScriptedMove(
                    `${spec.id}.secondaryVerify[${i}]`,
                    toks2,
                    spec.secondarySeed.current,
                    spec.secondarySeed.dice,
                    du2,
                    spec.secondarySeed.active,
                    spec.secondaryVerifyMoves[i],
                );
                if (spec.id === 'rule_gul_or_pass') {
                    assert(
                        res.promptGul === false && hasWon(toks2, spec.secondarySeed.current),
                        'rule_gul_or_pass secondary seed (4th winning token) must skip Gul prompt and win immediately',
                    );
                    detail += ', winSkipsGul=true';
                }
            }
        }
    }
    assert(spec.availableInDemoMenu === true, `${spec.id} must be active in Demo menu in Phase C2c`);
    seedResults.push(`  PASS ${spec.id} (${detail})`);
}
console.log('Seed catalog validation (23/23):');
for (const line of seedResults) console.log(line);

// 2. Deterministic replay across all 23 active interactive board lessons
const expectedStepCounts: Record<ActiveDemoLessonId, number> = {
    howto_basics: 7,
    rule_exit_double6: 5,
    rule_poora_total: 5,
    rule_safe_squares: 5,
    rule_capture_bonus: 4,
    rule_pairs_stacks: 6,
    rule_abandoned_pair: 4,
    rule_capture_quota_penalty: 6,
    rule_save_your_token: 4,
    rule_gul_or_pass: 5,
    rule_lucky7_and_wish: 5,
    rule_colored_path_win: 3,
    rule_rivalry: 4,
    rule_turn_timer: 3,
    strat_safe_opening: 4,
    strat_two_dice_poora: 4,
    strat_captures_targets: 4,
    strat_defence_stacks: 4,
    strat_leader_dethrone: 4,
    strat_penalty_purpose: 3,
    strat_lucky7_wish: 3,
    strat_endgame_gul: 3,
    strat_timer_guide_t20: 4,
};

for (const lessonId of Object.keys(ACTIVE_DEMO_LESSONS) as ActiveDemoLessonId[]) {
    const lesson = ACTIVE_DEMO_LESSONS[lessonId];
    assert(
        lesson.steps.length === expectedStepCounts[lessonId],
        `${lessonId}: expected ${expectedStepCounts[lessonId]} steps, got ${lesson.steps.length}`,
    );

    let tokens = cloneTokens(lesson.initialState.tokens);
    let current = lesson.initialState.current;
    let active = lesson.initialState.active.slice();
    let dice: [number, number] = [...lesson.initialState.dice] as [number, number];
    let diceUsed: [boolean, boolean] = [...lesson.initialState.diceUsed] as [boolean, boolean];
    let preStepTokens = cloneTokens(tokens);

    for (let si = 0; si < lesson.steps.length; si++) {
        const step = lesson.steps[si];
        if (step.seedOverride) {
            if (step.seedOverride.tokens) tokens = cloneTokens(step.seedOverride.tokens);
            if (typeof step.seedOverride.current === 'number') current = step.seedOverride.current;
            if (step.seedOverride.active) active = step.seedOverride.active.slice();
            if (step.seedOverride.dice) dice = [...step.seedOverride.dice] as [number, number];
            if (step.seedOverride.diceUsed) diceUsed = [...step.seedOverride.diceUsed] as [boolean, boolean];
        }
        preStepTokens = cloneTokens(tokens);
        let stepCaptures = 0;

        const act = step.action;
        if (act.type === 'roll') {
            current = act.seat;
            dice = [...act.dice] as [number, number];
            diceUsed = [false, false];
        } else if (act.type === 'move') {
            current = act.seat;
            const mvRes = applyScriptedMove(
                `${lessonId}[${si}:${step.id}]`,
                tokens,
                current,
                dice,
                diceUsed,
                active,
                act.move,
            );
            stepCaptures += mvRes.capturesCount;
            if (lessonId === 'howto_basics' && step.id === 'basics_capture_enemy') {
                assert(mvRes.capturesCount === 1 && tokens[1][0] === IN_BASE, 'basics_capture_enemy must capture Green token');
            }
            if (lessonId === 'rule_capture_bonus' && step.id === 'cap_land_and_return') {
                assert(mvRes.capturesCount === 1 && tokens[1][0] === IN_BASE, 'cap_land_and_return must send Green to base');
            }
        } else if (act.type === 'sequence') {
            current = act.seat;
            for (const mv of act.moves) {
                const mvRes = applyScriptedMove(`${lessonId}[${si}:${step.id}]`, tokens, current, dice, diceUsed, active, mv);
                stepCaptures += mvRes.capturesCount;
            }
        } else if (act.type === 'roll_and_move') {
            current = act.seat;
            dice = [...act.dice] as [number, number];
            diceUsed = [false, false];
            for (const mv of act.moves) {
                const mvRes = applyScriptedMove(`${lessonId}[${si}:${step.id}]`, tokens, current, dice, diceUsed, active, mv);
                stepCaptures += mvRes.capturesCount;
            }
        } else if (act.type === 'finish_and_bonus_roll') {
            current = act.seat;
            for (const mv of act.finishMoves) {
                const mvRes = applyScriptedMove(`${lessonId}[${si}:${step.id}]`, tokens, current, dice, diceUsed, active, mv);
                stepCaptures += mvRes.capturesCount;
            }
            dice = [...act.bonusDice] as [number, number];
            diceUsed = [false, false];
        }

        if (step.demoEffect === 'abandoned_pair_forfeit') {
            tokens[0][1] = IN_BASE;
        } else if (step.demoEffect === 'penalty_forfeit') {
            tokens[0][0] = IN_BASE;
            tokens[0][1] = IN_BASE;
        }

        // Targeted state checks
        if (lessonId === 'howto_basics') {
            if (step.id === 'basics_exit_base') assert(tokens[0][0] === 0, 'Red tok 0 must be on Start square 0');
            if (step.id === 'basics_safe_star') assert(tokens[0][0] === 8 && SAFE.has(globalIdx(0, 8)!), 'Red tok 0 must be on Star square 8');
            if (step.id === 'basics_center_home') assert(tokens[0][1] === HOME, 'Red tok 1 must finish in Centre Home (56)');
        } else if (lessonId === 'rule_exit_double6') {
            if (step.id === 'exit_need_six') {
                const lm = legalMovesForTurn(tokens, 0, dice, diceUsed, active);
                assert(lm.length === 0, 'exit_need_six [4,2] from base has 0 legal moves');
            }
            if (step.id === 'exit_deploy_two') {
                assert(tokens[0][1] === 0 && tokens[0][2] === 0, 'exit_deploy_two must place tok 1 & tok 2 on Start square 0');
            }
            if (step.id === 'exit_unlimited_bonus') {
                assert(tokens[0][1] === 6 && tokens[0][2] === 6, 'exit_unlimited_bonus advances both tokens without 3-six forfeit');
            }
        } else if (lessonId === 'rule_capture_bonus') {
            if (step.id === 'cap_roll_five') {
                const ob = evaluateCaptureObligation(tokens, 0, dice, active);
                assert(ob.required === 1 && tokens[2][0] === 34, 'cap_roll_five detects mandatory capture while Yellow sits on Star square');
            }
            if (step.id === 'cap_bonus_roll') {
                assert(tokens[0][0] === 11 && dice[0] === 3 && dice[1] === 4, 'cap_bonus_roll lands at 11 and grants bonus roll [3,4]');
            }
        } else if (lessonId === 'rule_poora_total') {
            if (step.id === 'poora_single_blocked') {
                const singleLegal = legalMovesForTurn(tokens, 0, dice, diceUsed, active).filter((m) => m.die === 0 || m.die === 1);
                const sprint = findCombinedSprintMove(tokens, 0, 0, dice, diceUsed, active);
                assert(singleLegal.length === 0 && sprint?.to === 55, 'poora_single_blocked must block single-die moves and allow combined sprint to 55');
            }
            if (step.id === 'poora_combined_sprint') {
                assert(tokens[0][0] === 55 && diceUsed[0] && diceUsed[1], 'poora_combined_sprint lands on 55 using both dice');
            }
            if (step.id === 'poora_spend_both') {
                assert(tokens[0][0] === 55 && tokens[0][1] === HOME, 'poora_spend_both reaches 55 & Centre Home (56)');
            }
        } else if (lessonId === 'rule_safe_squares') {
            if (step.id === 'safe_shared_landing') {
                assert(stepCaptures === 0 && tokens[0][0] === 8 && tokens[1][0] === 47, 'safe_shared_landing protects both tokens on Star 8');
            }
            if (step.id === 'safe_hostile_start') {
                assert(stepCaptures === 0 && tokens[0][0] === 13 && tokens[1][0] === 0, 'safe_hostile_start protects Green on Start 13');
            }
        } else if (lessonId === 'rule_pairs_stacks') {
            if (step.id === 'stack_one_token') assert(stepCaptures === 1, 'stack_one_token (1v1) must capture 1');
            if (step.id === 'stack_two_pair_attack') assert(stepCaptures === 2, 'stack_two_pair_attack (2v2) must capture 2');
            if (step.id === 'stack_three_odd_one_out') assert(stepCaptures === 1, 'stack_three_odd_one_out (1v3) must capture exactly 1 exposed 3rd token');
            if (step.id === 'stack_four_safe_vs_three') assert(stepCaptures === 0, 'stack_four_safe_vs_three (3v4) must capture 0');
            if (step.id === 'stack_four_need_four') assert(stepCaptures === 4, 'stack_four_need_four (4v4) must capture all 4');
        } else if (lessonId === 'rule_abandoned_pair') {
            if (step.id === 'aband_split_move') {
                const aband = findAbandonedContestedTokens(preStepTokens, tokens, 0, active);
                assert(aband.length === 1 && aband[0].tok === 1, 'aband_split_move leaves tok 1 abandoned under Green');
            }
            if (step.id === 'aband_turn_end_forfeit') {
                assert(tokens[0][1] === IN_BASE, 'aband_turn_end_forfeit returns abandoned tok 1 to base');
            }
            if (step.id === 'aband_how_to_stay_safe') {
                const aband = findAbandonedContestedTokens(preStepTokens, tokens, 0, active);
                assert(aband.length === 0 && tokens[0][0] === 19 && tokens[0][1] === 19, 'aband_how_to_stay_safe keeps both partners safe');
            }
        } else if (lessonId === 'rule_capture_quota_penalty') {
            if (step.id === 'quota_roll_obligations') {
                const ob = evaluateCaptureObligation(tokens, 0, dice, active);
                assert(ob.required === 2, 'quota_roll_obligations must require 2 captures');
            }
            if (step.id === 'quota_penalty_popup') {
                assert(tokens[0][0] === IN_BASE && tokens[0][1] === IN_BASE, 'quota_penalty_popup returns both offending tokens to base');
            }
            if (step.id === 'quota_double_capture_win') {
                assert(stepCaptures === 2 && tokens[1][0] === IN_BASE && tokens[1][1] === IN_BASE, 'quota_double_capture_win captures both Green tokens');
            }
        } else if (lessonId === 'rule_save_your_token') {
            if (step.id === 'save_free_used') {
                assert(tokens[0][0] === 42 && tokens[1][0] === 29, 'save_free_used keeps Red safe at 42 while Green lands blocked');
            }
            if (step.id === 'save_no_bonus_turn') {
                assert(tokens[0][0] === 42 && tokens[1][0] === 30 && current === 0, 'save_no_bonus_turn ends Green turn without bonus roll');
            }
        } else if (lessonId === 'rule_gul_or_pass') {
            if (step.id === 'gul_pass_result') {
                assert(tokens[0][0] === 52, 'gul_pass_result keeps Red at 52 after PASS');
            }
            if (step.id === 'gul_final_no_prompt_win') {
                assert(tokens[0][0] === HOME && hasWon(tokens, 0), 'gul_final_no_prompt_win completes 4th token without prompt');
            }
        } else if (lessonId === 'rule_lucky7_and_wish') {
            if (step.id === 'lucky7_eligible') {
                assert(luckySevenAllowed(tokens, 0) === true, 'lucky7_eligible satisfies Lucky 7 condition');
            }
            if (step.id === 'lucky7_convert_popup') {
                assert(dice[0] === 6 && dice[1] === 6, 'lucky7_convert_popup converts roll to [6,6]');
            }
            if (step.id === 'wish_pill_cooldown') {
                assert(step.showHudWishState === 'cooldown' && step.showHudWishCooldown === 4, 'wish_pill_cooldown shows 4-roll wait');
            }
            if (step.id === 'wish_pill_locked') {
                assert(step.showHudWishState === 'used', 'wish_pill_locked shows No More Wish state');
            }
        } else if (lessonId === 'rule_colored_path_win') {
            if (step.id === 'colwin_almost_there') {
                assert(hasWon(tokens, 0) === false, 'colwin_almost_there has 1 token still outside coloured path');
            }
            if (step.id === 'colwin_enter_colored_path') {
                assert(tokens[0][0] === 54 && hasWon(tokens, 0) === true, 'colwin_enter_colored_path enters 54 and triggers Coloured Path Win');
            }
        } else if (lessonId === 'rule_rivalry') {
            if (step.id === 'rivalry_heat_tier') {
                const riv = evaluateRivalryState(tokens, -1, active);
                assert(riv.tier === 'heat', `rivalry_heat_tier must evaluate to pure heat, got ${riv.tier} (${riv.leaderPct}% vs ${riv.runnerUpPct}%)`);
            }
            if (step.id === 'rivalry_dethrone_tier') {
                const riv = evaluateRivalryState(tokens, -1, active);
                assert(riv.tier === 'dethrone' && riv.leaderPct >= 78, `rivalry_dethrone_tier must evaluate to dethrone >= 78%, got ${riv.tier} ${riv.leaderPct}%`);
            }
            if (step.id === 'rivalry_leader_hit') {
                assert(stepCaptures === 1 && tokens[0][2] === IN_BASE, 'rivalry_leader_hit captures Red leader token');
            }
            if (step.id === 'rivalry_grudge_payback') {
                assert(stepCaptures === 1 && tokens[1][0] === IN_BASE, 'rivalry_grudge_payback captures Green token back');
            }
        } else if (lessonId === 'rule_turn_timer') {
            if (step.id === 'timer_colors_calm') assert(step.showHudTimerPhase === 'green', 'timer_colors_calm shows green ring');
            if (step.id === 'timer_warning_critical') assert(step.showHudTimerPhase === 'red', 'timer_warning_critical runs amber->red synthetic ring');
            if (step.id === 'timer_gul_autopass') assert(step.demoEffect === 'show_gul_autopass_popup', 'timer_gul_autopass opens auto-PASS popup');
        } else if (lessonId === 'strat_two_dice_poora') {
            if (step.id === 'strat_dice_poora_execute') {
                assert(tokens[0][0] === 55 && diceUsed[0] && diceUsed[1], 'strat_dice_poora_execute lands on 55 spending both dice');
            }
        } else if (lessonId === 'strat_captures_targets') {
            if (step.id === 'strat_cap_pick_furthest') {
                assert(stepCaptures === 1 && tokens[2][0] === IN_BASE, 'strat_cap_pick_furthest captures furthest Yellow token');
            }
            if (step.id === 'strat_cap_two_in_one') {
                assert(stepCaptures === 2 && tokens[1][0] === IN_BASE && tokens[1][1] === IN_BASE, 'strat_cap_two_in_one captures both Green tokens');
            }
        } else if (lessonId === 'strat_defence_stacks') {
            if (step.id === 'strat_def_avoid_three_stack') {
                assert(stepCaptures === 1, 'strat_def_avoid_three_stack peels 1 exposed token from 3-stack');
            }
            if (step.id === 'strat_def_four_stack_wall') {
                const capMoves = legalMovesForTurn(tokens, 1, dice, diceUsed, active).filter((m) => m.captures.length > 0);
                assert(capMoves.length === 0, 'strat_def_four_stack_wall 3 attackers cannot capture 4-stack');
            }
            if (step.id === 'strat_def_contested_escape') {
                const aband = findAbandonedContestedTokens(preStepTokens, tokens, 0, active);
                assert(aband.length === 0 && tokens[0][0] === 19 && tokens[0][1] === 17, 'strat_def_contested_escape moves both partners out safely');
            }
        } else if (lessonId === 'strat_leader_dethrone') {
            if (step.id === 'strat_lead_heat_tier') {
                const riv = evaluateRivalryState(tokens, -1, active);
                assert(riv.tier === 'heat', `strat_lead_heat_tier must evaluate to heat, got ${riv.tier}`);
            }
            if (step.id === 'strat_lead_dethrone_tier') {
                const riv = evaluateRivalryState(tokens, -1, active);
                assert(riv.tier === 'dethrone' && riv.leaderPct >= 78, `strat_lead_dethrone_tier must evaluate to dethrone >= 78%, got ${riv.tier} ${riv.leaderPct}%`);
            }
            if (step.id === 'strat_lead_strike_leader') {
                assert(stepCaptures === 1 && tokens[0][2] === IN_BASE, 'strat_lead_strike_leader captures exposed Red leader');
            }
        } else if (lessonId === 'strat_lucky7_wish') {
            if (step.id === 'strat_lucky7_setup') {
                assert(luckySevenAllowed(tokens, 0) === true, 'strat_lucky7_setup allows Lucky 7');
            }
        } else if (lessonId === 'strat_endgame_gul') {
            if (step.id === 'strat_end_win_skips_gul') {
                assert(tokens[0][0] === HOME && hasWon(tokens, 0), 'strat_end_win_skips_gul completes 4th token to win');
            }
        }
    }
}

console.log('✅ PASS: demo_seeds_validation (23 rule/strategy seeds + 23 interactive lesson deterministic replays)');
