import {
    hasWon,
    tokenShare,
    HOME,
    PATH_START,
    LAST_TRACK,
    COLORED_PATH_START_POS,
    CENTER_HOME_POS,
    HOME_COL,
    getPawnPath,
    getTokenPathWorldDir,
    isLoneTokenOnTrack,
    getFinalOutsideRunnerIdx,
    isTwoColoredTokensExactGulTurn,
    resolvePawnTapMove,
    resolveAutoPlayGulAction,
    shouldPromptGulChoice,
    IN_BASE,
    newTokens,
    legalMoves,
    legalMovesForTurn,
    getLegalMoves,
    canMovePawn,
    canAnyPawnMove,
    findCombinedSprintMove,
    legalCombinedSprintMoves,
    maxCaptures,
    findOffendingToken,
    checkTwoSequentialSingleDieCaptures,
    applyMidTurnCaptureObligation,
    evaluateCaptureObligation,
    evaluateRemainingSecondCaptureCandidates,
    offendingTokensForPenalty,
    boardPos,
    isLuckySum,
    luckySevenAllowed,
    getMatchLeader,
    evaluateRivalryState,
    createEmptyGrudges,
    recordCaptureGrudge,
    decrementSeatGrudge,
    isEntrySquareThreatened,
    findAbandonedContestedTokens,
    pickBestAIMove,
    scoreMove,
    globalIdx,
    type Tokens,
} from '../src/game/rules';
import fs from 'fs';
import path from 'path';
import { shouldShowCaptureWarning, DEFAULT_PLAYERS, store } from '../src/state/store';
import {
    MATCH_HISTORY_STORAGE_KEY,
    clearMatchHistory,
    computeMatchHistorySummary,
    loadMatchHistory,
    recordCompletedMatch,
    resetMatchHistoryCacheForTest,
} from '../src/state/matchHistory';
import { safeStorage } from '../src/state/storage';
import {
    AI_PROFILE_MARKER_KEY,
    AI_PROFILE_STORAGE_KEY,
    clearDeviceStorageSafely,
    createDefaultAiProfile,
    getAdaptiveAiTuning,
    getAiAdaptationSummary,
    loadAdaptiveAiProfile,
    parseAdaptiveAiProfile,
    recordAdaptiveHumanMove,
    recordAdaptiveMatchOutcome,
    recordAdaptiveWishChoice,
    resetAdaptiveAiForTest,
} from '../src/state/aiAdaptiveProfile';
import { roomManager, AI_DIALOGUE_LINE_COUNT, type Room } from '../server/roomManager';
import { maskProfanity, sanitizeDisplayName } from '../server/supabaseRecords';
import { LANGS, tr } from '../src/i18n';
import { BOARD_THEME_LIST, DICE_STYLE_LIST, resolveBoardTheme } from '../src/game/themes';
import {
    ANIMAL_KINDS,
    HUMAN_KINDS,
    MARVEL_HERO_KINDS,
    MARVEL_MIX_BY_SEAT,
    TOKEN_STYLE_LIST,
    VALID_TOKEN_STYLE_IDS,
    computeCrowdedSquareSlots,
    drawMovableArrow3D,
    drawToken3D,
    getTokenHeadClearance,
    getTokenLocomotion,
    getTokenVisualCenterNorm,
    isAnimalTokenKind,
    isHumanTokenKind,
    isMarvelHeroKind,
    normalizeTokenStyleId,
    resolveMatchSeatTokenKind,
    resolveSeatTokenKind,
} from '../src/game/tokens';
import {
    MARVEL_HERO_TOKENS,
    buildHeroVictoryPalette,
    drawMarvelHeroGroundAura,
    drawMarvelHeroToken,
    getMarvelHeroAccent,
} from '../src/game/marvelTokens';
import {
    createCanvas2DGraphicsAdapter,
    drawFullScreenTokenCelebration,
    getTokenDisplayBadge,
} from '../src/game/tokenCanvasPreview';
import { buildCelebrationCanvasPalette } from '../src/ui/CelebrationCanvas';
import {
    MARVEL_VFX_FRAGMENT_SHADER,
    MARVEL_VFX_VERTEX_SHADER,
    computeMarvelVictoryCameraShake,
    createMarvelVfxRenderer,
    getMarvelHeroShaderIndex,
} from '../src/game/marvelVfxShader';
import { playCharacterAction } from '../src/game/sfx';
import {
    areAllDailyMissionsComplete,
    claimDailyMissionChest,
    ensureDailyMissionsCurrent,
    getEffectiveStreakCount,
    getLocalDateKey,
    getMsUntilLocalMidnight,
    getProgression,
    getUnlockGemCost,
    isTokenUnlocked,
    recordMissionEvent,
    recordMissionMatchCompleted,
    resetProgressionForTest,
    unlockSpecificItem,
    unlockWithStreakCurrency,
} from '../src/sdk/progression';
import { BGM_TRACKS, DEFAULT_BGM_TRACK } from '../src/game/music';
import { buildHowToPlayCards, HOW_TO_PLAY_CARDS } from '../src/game/howToPlayData';
import {
    AI_EVENT_LINE_COUNT,
    AI_PERSONALITIES,
    ALL_BANTER_EVENTS,
    getAILine,
    getAILineWithIndex,
    getRivalryCalloutLine,
    getStaticAiClipUrl,
    pickBanterIndex,
    resolveDialogueText,
    type DialogueEntry,
    type RivalryCalloutKind,
} from '../src/game/banter';
import { computeDieFaceBasis3D, projectDieFacePipPoly } from '../src/game/draw';

function assert(condition: boolean, msg: string) {
    if (!condition) {
        console.error(`❌ ASSERTION FAILED: ${msg}`);
        process.exit(1);
    } else {
        console.log(`✅ PASS: ${msg}`);
    }
}

console.log('--- RUNNING LUDO RULES & PENALTY & GUL TEST SUITE ---');

// Test 1: Coloured Path Win condition — all 4 pawns reaching coloured home stretch (>= path.length - 6) or centre HOME wins immediately
{
    const tokens: Tokens = newTokens();
    tokens[0] = [50, PATH_START, PATH_START, PATH_START]; // one pawn still on open track (50)
    assert(!hasWon(tokens, 0), 'hasWon returns false when any pawn is still on open track (50)');

    tokens[0] = [IN_BASE, PATH_START, 53, HOME]; // one pawn still in base
    assert(!hasWon(tokens, 0), 'hasWon returns false when any pawn is still in base (-1)');

    tokens[0] = [PATH_START, PATH_START, PATH_START, PATH_START]; // 51, 51, 51, 51
    assert(hasWon(tokens, 0), 'hasWon returns true when all 4 pawns reach coloured path start (51)');

    tokens[0] = [PATH_START, 53, 55, HOME]; // mixed coloured path + finished
    assert(hasWon(tokens, 0), 'hasWon returns true when all 4 pawns are on coloured home path (51..55) or centre HOME (56)');

    tokens[0] = [HOME, HOME, HOME, HOME]; // 56
    assert(hasWon(tokens, 0), 'hasWon returns true when all 4 pawns reach centre HOME (56)');
}

// Test 2: tokenShare progress computation
{
    assert(tokenShare(-1) === 0, 'tokenShare is 0 for base token');
    assert(tokenShare(50) < 1, 'tokenShare is < 1 for token on last open-track square (50)');
    assert(tokenShare(PATH_START) === 1, 'tokenShare is 1 (100%) once token reaches coloured path start (51)');
    assert(tokenShare(HOME) === 1, 'tokenShare is 1 (100%) for token at centre HOME (56)');
}

// Test 3: maxCaptures and findOffendingToken detection
{
    const tokens: Tokens = newTokens();
    const active = [true, true, true, true];

    tokens[0][0] = 6; // Player 0 token 0 is at pos 6
    tokens[1][0] = (10 - 13 + 52) % 52; // Player 1 token 0 is at global 10

    const dice = [4, 2];
    const mc = maxCaptures(tokens, 0, dice, active);
    assert(mc.taken === 1, 'maxCaptures identifies 1 capture opportunity available from roll');

    const initialTokens = tokens.map((r) => r.slice());
    const offending = findOffendingToken(initialTokens, tokens, 0, dice, active);
    assert(offending === 0, 'findOffendingToken identifies player 0 pawn 0 as offending pawn');

    const currentTokens = tokens.map((r) => r.slice());
    currentTokens[0][1] = 2; // moved token 1 with die 2
    const offendingAfterMove = findOffendingToken(initialTokens, currentTokens, 0, dice, active);
    assert(offendingAfterMove === 0, 'findOffendingToken correctly identifies un-moved offending token 0');
}

// Test 4: Several of my tokens being able to make the same capture
{
    const tokens: Tokens = newTokens();
    const active = [true, true, true, true];
    tokens[1][0] = (10 - 13 + 52) % 52;

    tokens[0][0] = 6;
    tokens[0][1] = 8;

    const dice = [4, 2];
    const mc = maxCaptures(tokens, 0, dice, active);
    assert(mc.taken >= 1, 'At least 1 capture can be fulfilled');
}

// Test 5: Sequential capture detection
{
    const tokens: Tokens = newTokens();
    const active = [true, true, true, true];
    tokens[1][0] = (10 - 13 + 52) % 52;
    tokens[2][0] = (12 - 26 + 52) % 52;

    tokens[0][0] = 7;

    const dice = [3, 2];
    const mc = maxCaptures(tokens, 0, dice, active);
    assert(mc.taken === 2, 'maxCaptures identifies sequential 2-capture route');
}

// Test 6: Server Missed Capture Penalty Enforcement (total/pair required=1, independent single-die required=2, multi-token penalty)
{
    const res = roomManager.createRoom('tok_test_session_token_123456789', 'Host', '👑', 'sock_1');
    assert(res.ok && !!res.roomCode, 'Server created room');
    const room = roomManager.getRoom(res.roomCode!)!;
    const active = [true, true, true, true];

    // 6A: Missing single-die capture when required = 1 penalizes offending token
    room.phase = 'playing';
    room.currentTurn = 0;
    room.tokens = newTokens();
    room.tokens[0][0] = 6;
    room.tokens[1][0] = (10 - 13 + 52) % 52;
    room.initialTurnTokens = room.tokens.map((r) => r.slice());
    room.dice = [4, 2];
    room.turnObligation = evaluateCaptureObligation(room.tokens, 0, room.dice, active);
    room.capturePromise = room.turnObligation.required;
    room.capturesTakenThisTurn = 0;
    room.tokensCapturedThisTurn = [];

    const penalized = roomManager.checkAndApplyMissedCapturePenalty(room);
    assert(penalized, 'Server enforces missed capture penalty when 0 captures taken');
    assert(room.tokens[0][0] === IN_BASE, 'Offending pawn sent back to base (-1)');
    assert(room.penalties[0] === 1, 'Player penalty counter incremented to 1');

    // 6B: When ONLY a total capture option exists (no 2 sequential single-die captures), required = 1 and taking 1 capture satisfies obligation
    room.tokens = newTokens();
    room.tokens[0][0] = 6;  // 6 + 4 = 10 (no capture), 6+4+2 = 12 (combined-total capture on P2[0])
    room.tokens[2][0] = (12 - 26 + 52) % 52;
    room.initialTurnTokens = room.tokens.map((r) => r.slice());
    room.dice = [4, 2];
    room.turnObligation = evaluateCaptureObligation(room.tokens, 0, room.dice, active);
    assert(room.turnObligation.hasTotal && room.turnObligation.required === 1, 'Pure total capture option without 2-capture chain sets required = 1');
    room.capturePromise = room.turnObligation.required;
    room.capturesTakenThisTurn = 1;
    room.tokensCapturedThisTurn = [0];
    const exemptedTotal = roomManager.checkAndApplyMissedCapturePenalty(room);
    assert(!exemptedTotal, 'Server does NOT penalize when total-only option exists (required = 1) and 1 capture was made');

    // 6C: Two independent 1-token single-die captures across both dice (capturableTokens = 2) -> required = 2.
    // Taking both (2) satisfies obligation (0 penalties); taking only 1 sends ONLY the non-capturing candidate back to base.
    room.tokens = newTokens();
    room.tokens[0][0] = 6;  // +4 -> 10 captures P1[0]; +2 -> 8 (nothing); total 12 (nothing)
    room.tokens[0][1] = 20; // +2 -> 22 captures P2[0]; +4 -> 24 (nothing); total 26 (nothing)
    room.tokens[1][0] = (10 - 13 + 52) % 52;
    room.tokens[2][0] = (22 - 26 + 52) % 52;
    room.initialTurnTokens = room.tokens.map((r) => r.slice());
    room.dice = [4, 2];
    room.penalties = [0, 0, 0, 0];
    room.turnObligation = evaluateCaptureObligation(room.tokens, 0, room.dice, active);
    assert(room.turnObligation.capturableTokens === 2 && room.turnObligation.required === 2, '2 sequential capturable enemy tokens across two dice set required = 2');
    room.capturePromise = room.turnObligation.required;
    room.tokens[0][0] = 10; // token 0 made its capture
    room.capturesTakenThisTurn = 2;
    room.tokens[0][1] = 22; // token 1 made the 2nd capture
    room.tokensCapturedThisTurn = [0, 1];
    const satisfiedTwoOpt = roomManager.checkAndApplyMissedCapturePenalty(room);
    assert(!satisfiedTwoOpt, 'Capturing both when capturableTokens = 2 (required = 2) incurs NO penalty');

    room.turnObligation = evaluateCaptureObligation(room.initialTurnTokens, 0, room.dice, active);
    room.tokens[0][0] = 10; // token 0 captured, token 1 skipped
    room.tokens[0][1] = 20;
    room.capturesTakenThisTurn = 1;
    room.tokensCapturedThisTurn = [0];
    const missedSecondOfTwo = roomManager.checkAndApplyMissedCapturePenalty(room);
    assert(missedSecondOfTwo && room.tokens[0][0] === 10 && room.tokens[0][1] === IN_BASE, 'Taking 1 of 2 playable captures penalizes ONLY uncaptured candidate token 1');

    room.tokens[0][0] = 6;
    room.tokens[0][1] = 20;
    room.initialTurnTokens = room.tokens.map((r) => r.slice());
    room.turnObligation = evaluateCaptureObligation(room.tokens, 0, room.dice, active);
    room.capturesTakenThisTurn = 0;
    room.tokensCapturedThisTurn = [];
    const missedBothTwoOpt = roomManager.checkAndApplyMissedCapturePenalty(room);
    assert(missedBothTwoOpt, 'Server penalizes when 0 < required (1)');
    assert(room.tokens[0][0] === IN_BASE && room.tokens[0][1] === IN_BASE, 'Every option token that did not capture goes back to base');

    // 6D: Stack of 2 enemy tokens (capturable on die 0 with friendly support) + 1 enemy token on die 1
    // -> capturableTokens = 3 and 2 sequential captures playable -> required = 2.
    // Taking only 1 of 2 sends ONLY the non-capturing option token back to base.
    room.tokens = newTokens();
    room.tokens[0] = [6, 20, 10, IN_BASE]; // tok 2 sits at 10 so tok 0 (+4->10) has myCount=2 vs P1 2-stack; tok 1 (+2->22) hits P2[0]
    const stackG10 = (10 - 13 + 52) % 52;
    room.tokens[1] = [stackG10, stackG10, IN_BASE, IN_BASE];
    room.tokens[2][0] = (22 - 26 + 52) % 52;
    room.initialTurnTokens = room.tokens.map((r) => r.slice());
    room.dice = [4, 2];
    room.penalties = [0, 0, 0, 0];
    room.turnObligation = evaluateCaptureObligation(room.tokens, 0, room.dice, active);
    assert(room.turnObligation.capturableTokens === 3 && room.turnObligation.required === 2, '3+ capturable enemy tokens across 2 playable captures set required = 2');
    room.capturePromise = room.turnObligation.required;
    room.tokens[0][0] = 10; // token 0 captured the 2-stack
    room.capturesTakenThisTurn = 1;
    room.tokensCapturedThisTurn = [0];
    const partialPenalty = roomManager.checkAndApplyMissedCapturePenalty(room);
    assert(partialPenalty, 'Server penalizes when captures made (1) < required (2)');
    assert(room.tokens[0][0] === 10, 'Token 0 that captured stays on board');
    assert(room.tokens[0][1] === IN_BASE, 'Only non-capturing option token 1 goes back to base');
}

// Test 7: Strict Centre "Gul or Pass?" choice logic (lone token + combined only; multi-token enters directly)
{
    const res = roomManager.createRoom('tok_test_gul_token_1234567890123', 'Host', '👑', 'sock_2');
    const room = roomManager.getRoom(res.roomCode!)!;
    room.phase = 'playing';
    room.currentTurn = 0;

    // 7A: Multi-token on path ([53, 10, -1, -1]) reaching HOME on single die 3 enters directly & rejects 'pass'
    room.tokens = newTokens();
    room.tokens[0][0] = 53;
    room.tokens[0][1] = 10;
    room.dice = [3, 1];
    room.diceUsed = [false, false];
    assert(
        shouldPromptGulChoice(room.tokens, 0, 3, 0, room.dice) === false,
        'shouldPromptGulChoice is false when 2+ tokens are on path on single-die Home',
    );
    const badPassRes = roomManager.movePawn(room.code, 'tok_test_gul_token_1234567890123', 0, 0, 'pass');
    assert(!badPassRes.ok, 'Server rejects pass choice when 2+ tokens are active (direct Gul only)');
    const directGulRes = roomManager.movePawn(room.code, 'tok_test_gul_token_1234567890123', 0, 0, 'gul');
    assert(directGulRes.ok && room.tokens[0][0] === CENTER_HOME_POS, 'Multi-token single-die Home enters Centre directly');

    // 7B: Lone token inside coloured stretch (51) reaching HOME via combined dice [3, 2] allows BOTH 'pass' and 'gul'
    room.tokens = newTokens();
    room.tokens[0][0] = COLORED_PATH_START_POS; // 51
    room.dice = [3, 2];
    room.diceUsed = [false, false];
    assert(
        shouldPromptGulChoice(room.tokens, 0, 5, 2, room.dice) === true,
        'shouldPromptGulChoice is true for lone token reaching HOME with combined dice',
    );
    const passRes = roomManager.movePawn(room.code, 'tok_test_gul_token_1234567890123', 2, 0, 'pass');
    assert(passRes.ok, 'Server allows pass choice for lone token combined move reaching centre (56)');
    assert(room.tokens[0][0] === COLORED_PATH_START_POS, 'Token remains at 51 on coloured path when passed');
    assert(room.diceUsed[0] && room.diceUsed[1], 'Both dice are consumed when combined Gul is passed');

    room.diceUsed = [false, false];
    const gulRes = roomManager.movePawn(room.code, 'tok_test_gul_token_1234567890123', 2, 0, 'gul');
    assert(gulRes.ok, 'Server moves lone token into centre on gul');
    assert(room.tokens[0][0] === CENTER_HOME_POS, 'Token reaches centre HOME (56)');
}

// Test 8: Stack / Pair Protection (myCount >= otherCount)
{
    const tokens: Tokens = newTokens();
    const active = [true, true, true, true];
    // Opponent has a pair of 2 tokens on global 10 (non-safe square)
    const targetG10 = (10 - 13 + 52) % 52;
    tokens[1][0] = targetG10;
    tokens[1][1] = targetG10;
    // Player 0 has token 0 at 6 (distance 4 to 10)
    tokens[0][0] = 6;

    const mSingle = legalMoves(tokens, 0, 4, 0, active).find((m) => m.tok === 0)!;
    assert(mSingle.captures.length === 0, 'Single token (myCount=1) cannot capture opponent stack of 2 (otherCount=2)');

    // Now Player 0 already has token 1 standing at 10 (myCount = 1 + 1 = 2 >= 2)
    tokens[0][1] = 10;
    const mPair = legalMoves(tokens, 0, 4, 0, active).find((m) => m.tok === 0)!;
    assert(mPair.captures.length === 2, 'Two friendly tokens (myCount=2) capture opponent stack of 2 (otherCount=2)');

    // Two-token pair capture lookahead in maxCaptures
    tokens[0][1] = 8; // token 0 at 6 (needs 4), token 1 at 8 (needs 2)
    const mc = maxCaptures(tokens, 0, [4, 2], active);
    assert(mc.taken === 2, 'maxCaptures detects 2-token stack capture when both tokens can land on opponent pair');
}

// Test 9: Lone Token Full-Total Rule & Combined Dice Move
{
    const tokens: Tokens = newTokens();
    const active = [true, true, true, true];
    tokens[0] = [49, IN_BASE, IN_BASE, IN_BASE]; // 1 active token at 49

    // Roll [4, 3]: single-die 4->53 & 3->52 blocked; combined 7->56 allowed!
    const movesHome = legalMovesForTurn(tokens, 0, [4, 3], [false, false], active);
    assert(movesHome.length === 1 && movesHome[0].die === 2 && movesHome[0].to === HOME, 'Lone token at 49 with [4,3] can only enter HOME via combined sum (die=2)');

    // Roll [5, 4]: 49+5=54 (blocked), 49+4=53 (blocked), 49+9=57 (overshoots) -> no moves!
    const movesOvershoot = legalMovesForTurn(tokens, 0, [5, 4], [false, false], active);
    assert(movesOvershoot.length === 0, 'Lone token at 49 with [5,4] has no legal moves (partial single-die entry blocked, combined overshoots)');

    // Roll [4, 3] on open track at 20 -> single moves (24, 23) AND combined move (27) are available
    tokens[0][0] = 20;
    const movesOpen = legalMovesForTurn(tokens, 0, [4, 3], [false, false], active);
    assert(movesOpen.some((m) => m.die === 2 && m.to === 27), 'Lone token on open track can also move by combined sum (20+7=27)');

    // When a 2nd token is active out on board, single-die path entry is allowed again
    tokens[0] = [49, 10, IN_BASE, IN_BASE];
    const movesTwoOut = legalMovesForTurn(tokens, 0, [4, 3], [false, false], active);
    assert(movesTwoOut.some((m) => m.die === 0 && m.tok === 0 && m.to === 53), 'Single-die entry allowed when player has 2 active tokens out');
    assert(!movesTwoOut.some((m) => m.die === 2), 'Combined move not offered when 2 active tokens are out');

    // Server combined move dieIndex=2 reaches HOME and consumes both dice
    const res = roomManager.createRoom('tok_test_lone_combined_1234567890', 'Host', '👑', 'sock_3');
    const room = roomManager.getRoom(res.roomCode!)!;
    room.phase = 'playing';
    room.currentTurn = 0;
    room.tokens = newTokens();
    room.tokens[0][0] = 49;
    room.dice = [4, 3];
    room.diceUsed = [false, false];
    const combRes = roomManager.movePawn(room.code, 'tok_test_lone_combined_1234567890', 2, 0, 'gul');
    assert(combRes.ok, 'Server accepts combined dieIndex=2 move for lone token');
    assert(room.tokens[0][0] === HOME && room.diceUsed[0] && room.diceUsed[1], 'Combined move reaches HOME and consumes both dice');
}

// Test 10: Lucky 7 Condition (0 on open track AND >=1 in base)
{
    const tokens: Tokens = newTokens();
    assert(luckySevenAllowed(tokens, 0), 'Lucky 7 allowed when all 4 tokens are in base');

    tokens[0] = [IN_BASE, PATH_START, HOME, HOME];
    assert(luckySevenAllowed(tokens, 0), 'Lucky 7 allowed when 1 token is in base and others are on path/home');

    tokens[0] = [PATH_START, 52, HOME, HOME];
    assert(!luckySevenAllowed(tokens, 0), 'Lucky 7 NOT allowed when 0 tokens remain in base');

    tokens[0] = [IN_BASE, 10, HOME, HOME];
    assert(!luckySevenAllowed(tokens, 0), 'Lucky 7 NOT allowed when a token is on open track');
}

// Test 11: evaluateCaptureObligation cases (none, pair, mutually exclusive single-die, offendingTokensForPenalty)
{
    const active = [true, true, true, true];

    // 11A: No options -> required = 0
    const noneToks = newTokens();
    noneToks[0][0] = 2;
    const noneOb = evaluateCaptureObligation(noneToks, 0, [3, 4], active);
    assert(noneOb.required === 0 && noneOb.optionTokens.length === 0, 'No capture options -> required = 0');

    // 11B: Pair capture (two tokens, one die each, landing on opponent pair of 2) -> required = 1, both tokens in optionTokens
    const pairToks = newTokens();
    const targetG10 = (10 - 13 + 52) % 52;
    pairToks[1][0] = targetG10;
    pairToks[1][1] = targetG10;
    pairToks[0][0] = 6; // +4 -> 10
    pairToks[0][1] = 8; // +2 -> 10
    const pairOb = evaluateCaptureObligation(pairToks, 0, [4, 2], active);
    assert(pairOb.hasPair && pairOb.required === 1, 'Pair capture sets hasPair=true and required=1');
    assert(pairOb.optionTokens.includes(0) && pairOb.optionTokens.includes(1), 'Pair capture marks both participating tokens as option tokens');

    // 11C: Both tokens share ONLY die 0 to capture (two single-die options using the same die, 0 on the other die) -> required = 1
    const sharedDieToks = newTokens();
    sharedDieToks[0][0] = 6; // +4 -> 10 captures P1[0]
    sharedDieToks[0][1] = 16; // +4 -> 20 captures P2[0]
    sharedDieToks[1][0] = (10 - 13 + 52) % 52;
    sharedDieToks[2][0] = (20 - 26 + 52) % 52;
    const sharedOb = evaluateCaptureObligation(sharedDieToks, 0, [4, 1], active);
    assert(sharedOb.required === 1, 'Two single-die captures competing for the same die require at most 1');
    assert(sharedOb.optionTokens.length === 2, 'Both tokens with capture options are tracked in optionTokens');

    // 11D: Total capture counts ONLY on final square (6+4=10 captures P1[0], then 10+2=12 has no capture -> NOT hasTotal; single capture still sets required=1)
    const midOnlyToks = newTokens();
    midOnlyToks[0][0] = 6;
    midOnlyToks[1][0] = (10 - 13 + 52) % 52; // mid square, not final square
    const midOnlyOb = evaluateCaptureObligation(midOnlyToks, 0, [4, 2], active);
    assert(!midOnlyOb.hasTotal && midOnlyOb.hasSingle && midOnlyOb.required === 1, 'Intermediate square capture does NOT count as total capture (final square only)');

    // 11E: offendingTokensForPenalty excludes tokens that captured, base tokens, and finished HOME tokens
    const offAll = offendingTokensForPenalty(sharedOb, 0, new Set(), sharedDieToks[0]);
    assert(offAll.length === 2 && offAll[0] === 0 && offAll[1] === 1, 'offendingTokensForPenalty returns all uncaptured candidate tokens when required not met');
    const offOne = offendingTokensForPenalty(sharedOb, 0, new Set([0]), sharedDieToks[0]);
    assert(offOne.length === 1 && offOne[0] === 1, 'offendingTokensForPenalty excludes tokens that actually captured');
    const offMet = offendingTokensForPenalty(sharedOb, 1, new Set([0]), sharedDieToks[0]);
    assert(offMet.length === 0, 'offendingTokensForPenalty returns [] once capturesMade >= required');
}

// Test 12: Server host disconnect reassignment & room creation rate limiting
{
    const hostTok = 'tok_test_host_resilience_12345678';
    const guestTok = 'tok_test_guest_resilience_1234567';
    const cRes = roomManager.createRoom(hostTok, 'HostA', '👑', 'sock_host_a', 90, 4, '10.0.0.1');
    assert(cRes.ok && !!cRes.roomCode, 'Created room for resilience test');
    const jRes = roomManager.joinRoom(cRes.roomCode!, guestTok, 'GuestB', '🦁', 'sock_guest_b', '10.0.0.2');
    assert(jRes.ok && jRes.playerIndex === 1, 'Guest joined seat 1');

    const startRes = roomManager.startGame(cRes.roomCode!, hostTok);
    assert(startRes.ok, 'Match started for resilience test');

    const r = roomManager.getRoom(cRes.roomCode!)!;
    const guestPubId = r.players[1]!.publicPlayerId;
    roomManager.leaveRoom(cRes.roomCode!, hostTok);
    assert(r.hostId === guestPubId && r.players[1]!.isHost === true, 'Host ownership transfers to connected human when host leaves mid-match');
    assert(r.players[0]!.isAI === true && r.players[0]!.isHost === false, 'Departed host becomes Bot and loses host flag');

    // Rate-limit test on isolated IP
    let blocked = false;
    for (let k = 0; k < 15; k++) {
        const rr = roomManager.createRoom(`tok_ratelimit_${k}_123456789012345`, `RL${k}`, '👑', `sock_rl_${k}`, 90, 4, '192.168.77.77');
        if (!rr.ok && rr.error?.includes('Too many rooms')) {
            blocked = true;
            break;
        }
    }
    assert(blocked, 'Room creation enforces per-IP sliding window rate limit');
}

// Test 13: Immunity & Edge Capture Obligation Rules (safe squares, home stretch, 2-stack block, shared target, combined precedence, dodging into home stretch)
{
    const active = [true, true, true, true];

    // 13A: Safe/Star squares, start squares, home stretch, and protected 2-stack give required = 0
    const immuneToks = newTokens();
    immuneToks[0][0] = 5;
    immuneToks[1][0] = (8 - 13 + 52) % 52; // Star square global 8
    immuneToks[2][0] = 52; // Enemy in their own coloured home stretch
    // Enemy 2-stack at global 10 (only 1 friendly token can reach -> Stack Protected)
    immuneToks[3][0] = (10 - 39 + 52) % 52;
    immuneToks[3][1] = (10 - 39 + 52) % 52;
    const immuneOb = evaluateCaptureObligation(immuneToks, 0, [3, 5], active);
    assert(
        immuneOb.required === 0 && immuneOb.candidateTokenIndices.length === 0,
        'Safe/star squares, home stretch, and protected 2-stacks impose required = 0',
    );

    // 13B: Shared single target reached by two tokens -> required = 1 (NOT 2)
    const sharedEnemyToks = newTokens();
    sharedEnemyToks[0][0] = 6; // +4 -> 10
    sharedEnemyToks[0][1] = 8; // +2 -> 10
    sharedEnemyToks[1][0] = (10 - 13 + 52) % 52;
    const sharedEnemyOb = evaluateCaptureObligation(sharedEnemyToks, 0, [4, 2], active);
    assert(
        sharedEnemyOb.required === 1 && sharedEnemyOb.singleDieCaptures.length === 2,
        'Two tokens targeting the SAME lone enemy require only 1 capture (not 2)',
    );
    assert(
        offendingTokensForPenalty(sharedEnemyOb, 1, new Set([0]), [10, 8, -1, -1]).length === 0,
        'When Token 0 captures shared enemy, Token 1 is NOT penalized',
    );

    // 13C (5-Way Rule): When 2 sequential single-die captures exist alongside a combined-total OR 2-token pair capture,
    // 5-Way rule prioritizes 2 sequential single-die captures -> required = 2!
    const combAndDualToks = newTokens();
    combAndDualToks[0][0] = 6; // +4->10 (P1[0]), +2->8; combined +6->12 (P3[0])!
    combAndDualToks[0][1] = 20; // +2->22 (P2[0])
    combAndDualToks[1][0] = (10 - 13 + 52) % 52;
    combAndDualToks[2][0] = (22 - 26 + 52) % 52;
    combAndDualToks[3][0] = (12 - 39 + 52) % 52;
    const combAndDualOb = evaluateCaptureObligation(combAndDualToks, 0, [4, 2], active);
    assert(
        combAndDualOb.combinedCaptures.length > 0 && combAndDualOb.required === 2,
        '5-Way Rule: When 2 sequential single-die captures exist alongside combinedCaptures, required = 2',
    );

    // Same-token 2 sequential captures (6->10 on 4, then 10->12 on 2) alongside combined (6->12 on 4+2):
    // With 2 distinct enemy tokens AND both sequential captures playable -> required = 2!
    const sameTokChain = newTokens();
    sameTokChain[0] = [6, IN_BASE, IN_BASE, IN_BASE];
    sameTokChain[1] = [(10 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE];
    sameTokChain[2] = [(12 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE];
    const sameChainOb = evaluateCaptureObligation(sameTokChain, 0, [4, 2], active);
    assert(
        sameChainOb.hasTotal && sameChainOb.capturableTokens === 2 && sameChainOb.required === 2,
        'Quota Rule: Same-token 2-capture chain hitting 2 distinct enemy tokens sets required = 2',
    );
    const sameChainMoves = legalMovesForTurn(sameTokChain, 0, [4, 2], [false, false], active);
    const tapChainFirst = resolvePawnTapMove(sameTokChain, 0, 0, sameChainMoves, 2, false, [4, 2], [false, false]);
    assert(
        !!tapChainFirst && tapChainFirst.die === 0 && tapChainFirst.to === 10,
        'Lone-runner tap selects intermediate single-die capture (6->10) instead of skipping it via combined',
    );

    const sameTokChain3 = newTokens();
    const g10P1 = (10 - 13 + 52) % 52;
    sameTokChain3[0] = [6, 10, IN_BASE, IN_BASE];
    sameTokChain3[1] = [g10P1, g10P1, IN_BASE, IN_BASE];
    sameTokChain3[2] = [(12 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE];
    const sameChain3Ob = evaluateCaptureObligation(sameTokChain3, 0, [4, 2], active);
    assert(
        sameChain3Ob.capturableTokens === 3 && sameChain3Ob.required === 2,
        'Quota Rule: Same-token chain hitting 3 distinct enemy tokens sets required = 2',
    );
    const sameChain3Moves = legalMovesForTurn(sameTokChain3, 0, [4, 2], [false, false], active);
    const aiChainFirst = pickBestAIMove(sameTokChain3, 0, sameChain3Moves, active, [4, 2], [false, false], sameChain3Ob, 0);
    assert(
        aiChainFirst.move.tok === 0 && aiChainFirst.move.die === 0 && aiChainFirst.move.to === 10,
        'Quota Rule: AI selects single-die capture (6->10) first when required = 2 so both captures complete',
    );

    // Pair capture option alongside 2 independent single-die captures -> still required = 2!
    const pairAndDualToks = newTokens();
    pairAndDualToks[0] = [6, 20, 32, 34]; // tok 0 (+4->10 P1[0]), tok 1 (+2->22 P2[0]); pair tok 2 (+4->36) & tok 3 (+2->36) break P3 2-stack
    pairAndDualToks[1][0] = (10 - 13 + 52) % 52;
    pairAndDualToks[2][0] = (22 - 26 + 52) % 52;
    const g36ForP3 = (36 - 39 + 52) % 52;
    pairAndDualToks[3][0] = g36ForP3;
    pairAndDualToks[3][1] = g36ForP3;
    const pairAndDualOb = evaluateCaptureObligation(pairAndDualToks, 0, [4, 2], active);
    assert(
        pairAndDualOb.hasPair && pairAndDualOb.required === 2,
        '5-Way Rule: When 2 sequential single-die captures exist alongside pairCaptures, required = 2',
    );

    // 13D: Dodging into coloured home stretch (pos 52) still returns offending token to base
    const dodgeToks = newTokens();
    dodgeToks[0][0] = 46; // +2 -> 48 captures P1[0] at global 48, OR +6 -> 52 dodges into coloured home stretch!
    dodgeToks[1][0] = (48 - 13 + 52) % 52;
    const dodgeOb = evaluateCaptureObligation(dodgeToks, 0, [2, 6], active);
    assert(dodgeOb.required === 1 && dodgeOb.candidateTokenIndices.includes(0), 'Capture at 48 detected before dodge');
    const dodgeOffenders = offendingTokensForPenalty(dodgeOb, 0, new Set(), [52, IN_BASE, IN_BASE, IN_BASE]);
    assert(
        dodgeOffenders.length === 1 && dodgeOffenders[0] === 0,
        'Dodging capture into coloured home stretch (pos 52) still flags token for return to base',
    );
}

// Test 14: End-to-End Server 2-Token Pair Capture & Mid-Turn Newly Unlocked Capture
{
    const hostTok = 'tok_test_pair_and_mid_1234567890';
    const res = roomManager.createRoom(hostTok, 'HostPair', '👑', 'sock_pair', 90, 4, '10.0.0.9');
    assert(res.ok && !!res.roomCode, 'Created room for server pair & mid-turn tests');
    const started = roomManager.startGame(res.roomCode!, hostTok);
    assert(started.ok, 'Started room match so seats 1..3 are active');
    const room = roomManager.getRoom(res.roomCode!)!;
    room.currentTurn = 0;

    // 14A: Server Pair Capture (Die 0 moves tok 0 to 10, Die 1 moves tok 1 to 10 breaking enemy pair -> 0 penalties)
    room.tokens = newTokens();
    room.tokens[0] = [6, 8, IN_BASE, IN_BASE];
    const targetG10 = (10 - 13 + 52) % 52;
    room.tokens[1] = [targetG10, targetG10, IN_BASE, IN_BASE];
    room.dice = [4, 2];
    room.diceUsed = [false, false];
    room.capturesTakenThisTurn = 0;
    room.tokensCapturedThisTurn = [];
    room.turnMovedToSquare = {};
    room.turnObligation = evaluateCaptureObligation(room.tokens, 0, room.dice, [true, true, true, true]);
    room.capturePromise = room.turnObligation.required;
    assert(
        room.turnObligation.pairCaptures.length === 1 &&
            room.turnObligation.required === 1 &&
            room.turnObligation.candidateTokenIndices.join(',') === '0,1',
        'Server detects PairCaptureOption [0,1] on enemy 2-stack with required = 1',
    );

    const m1 = roomManager.movePawn(room.code, hostTok, 0, 0, 'gul', false);
    assert(m1.ok && room.tokens[0][0] === 10 && room.capturesTakenThisTurn === 0, 'Step 1 of pair capture lands token 0 on square 10');
    const m2 = roomManager.movePawn(room.code, hostTok, 1, 1, 'gul', false);
    assert(
        m2.ok &&
            room.tokens[0][1] === 10 &&
            room.capturesTakenThisTurn === 1 &&
            room.tokens[1][0] === IN_BASE &&
            room.tokens[1][1] === IN_BASE,
        'Step 2 of pair capture breaks opponent 2-stack on square 10',
    );
    assert(
        room.tokensCapturedThisTurn!.includes(0) && room.tokensCapturedThisTurn!.includes(1),
        'Both cooperating pair tokens [0, 1] credited in tokensCapturedThisTurn',
    );
    assert(room.penalties[0] === 0, 'Zero penalties applied after executing 2-token pair capture');

    // 14B: Base-deploy + capture ([6, 4] deploys token 0 from base on 6 and reaches enemy at 4 on 4; skipping Die 2 penalizes token 0)
    room.currentTurn = 0;
    room.tokens = newTokens();
    room.tokens[0] = [IN_BASE, 15, HOME, HOME];
    room.tokens[1] = [(4 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE]; // Enemy sitting at global 4
    room.dice = [6, 4];
    room.diceUsed = [false, false];
    room.capturesTakenThisTurn = 0;
    room.tokensCapturedThisTurn = [];
    room.turnMovedToSquare = {};
    room.penalties = [0, 0, 0, 0];
    room.turnObligation = evaluateCaptureObligation(room.tokens, 0, room.dice, [true, true, true, true]);
    room.capturePromise = room.turnObligation.required;
    assert(
        room.turnObligation.combinedCaptures.length === 1 &&
            room.turnObligation.required === 1 &&
            room.turnObligation.candidateTokenIndices.includes(0),
        'Deploy-on-6 + move-4 capture is detected in combinedCaptures (required = 1, candidate = [0])',
    );

    const deployRes = roomManager.movePawn(room.code, hostTok, 0, 0, 'gul', false);
    assert(deployRes.ok && room.tokens[0][0] === 0, 'Deploying token 0 on 6 succeeds cleanly');
    // Now player skips capture on token 0 and moves token 1 (+4 -> 19) instead
    const skipRes = roomManager.movePawn(room.code, hostTok, 1, 1, 'gul', false);
    assert(skipRes.ok && room.tokens[0][0] === IN_BASE && room.penalties[0] === 1, 'Skipping capture after deploying on 6 sends token 0 back to base');
}

// Test 15: Splitting a 2-token stack keeps partner stationary on path (no automatic split-sacrifice)
{
    const res = roomManager.createRoom('host_tok_split_long_session_id_123', 'HostSplit', '👑', 'sock_split', 90, 4, '10.0.0.10');
    assert(res.ok && !!res.roomCode, 'Created room for stack-split test');
    const hostTok = res.secretSessionToken || 'host_tok_split_long_session_id_123';
    roomManager.startGame(res.roomCode!, hostTok);
    const room = roomManager.getRoom(res.roomCode!)!;
    room.currentTurn = 0;
    room.tokens = newTokens();
    room.tokens[0] = [10, 10, IN_BASE, IN_BASE]; // 2-token stack on open square 10
    room.dice = [3, 2];
    room.diceUsed = [false, false];
    room.capturesTakenThisTurn = 0;
    room.tokensCapturedThisTurn = [];
    room.turnMovedToSquare = {};
    room.turnObligation = evaluateCaptureObligation(room.tokens, 0, room.dice, [true, true, true, true]);
    room.capturePromise = room.turnObligation.required;

    const splitRes = roomManager.movePawn(room.code, hostTok, 0, 0, 'gul', false);
    assert(
        splitRes.ok && room.tokens[0][0] === 13 && room.tokens[0][1] === 10,
        'Moving 1 token off a 2-token stack leaves partner token stationary at pos 10 (no auto split-sacrifice)',
    );
}

// Test 16: Lone opponent sitting on a friendly 2-token pair cannot capture the pair and is still capturable by 1 attacker
{
    const tokens = newTokens();
    const pairSquare = 10; // non-safe shared square (global 10 for seat 0)
    const oppRel10 = (10 - 13 + 52) % 52; // seat 1 relative index matching global 10
    tokens[0] = [pairSquare, pairSquare, IN_BASE, IN_BASE];
    tokens[1] = [oppRel10, IN_BASE, IN_BASE, IN_BASE];

    // If seat 1 has another token arriving at global 10 (still only 1 mover vs pair), check lone landing vs stack
    const loneTokens = newTokens();
    loneTokens[0] = [pairSquare, pairSquare, IN_BASE, IN_BASE];
    loneTokens[1] = [oppRel10 - 3, IN_BASE, IN_BASE, IN_BASE];
    const oppMoves = legalMoves(loneTokens, 1, 3, 0, [true, true, false, false]);
    const oppLandingOnPair = oppMoves.find((m) => m.to === oppRel10);
    assert(
        !!oppLandingOnPair && oppLandingOnPair.captures.length === 0,
        'Lone opponent token landing on 2-token pair cannot capture the pair (1 < 2)',
    );

    // Meanwhile seat 2 with 1 token 4 steps behind global 10 captures seat 1's lone token on global 10 while pair stays safe
    const opp2Rel10 = (10 - 26 + 52) % 52;
    tokens[2] = [opp2Rel10 - 4, IN_BASE, IN_BASE, IN_BASE];
    const seat2Moves = legalMoves(tokens, 2, 4, 0, [true, true, true, false]);
    const seat2Attack = seat2Moves.find((m) => m.to === opp2Rel10);
    assert(
        !!seat2Attack &&
            seat2Attack.captures.length === 1 &&
            seat2Attack.captures[0].p === 1 &&
            !seat2Attack.captures.some((c) => c.p === 0),
        'Single attacker captures lone opponent sitting on a 2-token pair while the pair remains protected',
    );
}

// Test 17: getMatchLeader, isEntrySquareThreatened, and pickBestAIMove leader targeting
{
    const tokens = newTokens();
    tokens[0] = [20, 12, IN_BASE, IN_BASE]; // score for seat 0 = 21 + 13 = 34
    tokens[1] = [HOME, 40, 10, IN_BASE]; // score for seat 1 = 1000 + 41 + 11 = 1052 (leader)
    tokens[2] = [15, IN_BASE, IN_BASE, IN_BASE]; // AI evaluator seat 2 (entry square global 26)
    tokens[3] = [5, IN_BASE, IN_BASE, IN_BASE];

    const leaderRes = getMatchLeader(tokens, 2, [true, true, true, true]);
    assert(
        leaderRes.leaderIdx === 1 && leaderRes.score === 1052,
        `getMatchLeader scores finished=1000 + active(pos+1) and picks seat 1 (got ${leaderRes.leaderIdx}, score=${leaderRes.score})`,
    );

    // Threat detection: seat 0 at pos 23 (global 23) is 3 steps behind seat 2 entry square (global 26)
    const threatTokens = newTokens();
    threatTokens[0] = [23, IN_BASE, IN_BASE, IN_BASE];
    assert(
        isEntrySquareThreatened(threatTokens, 2, [true, true, true, true]) === true,
        'isEntrySquareThreatened returns true when opponent sits within 1..6 steps behind entry square',
    );
    threatTokens[0] = [10, IN_BASE, IN_BASE, IN_BASE];
    assert(
        isEntrySquareThreatened(threatTokens, 2, [true, true, true, true]) === false,
        'isEntrySquareThreatened returns false when no opponent threatens entry square',
    );

    // AI capture prioritization: seat 2 can capture either seat 1 (leader) with die 0 or seat 3 (non-leader) with die 1
    const aiBoard = newTokens();
    const leaderTargetG30 = (30 - 13 + 52) % 52; // global 30 belongs to seat 1 (leader via finished pawn at HOME)
    const nonLeaderG29 = (29 - 39 + 52) % 52; // global 29 belongs to seat 3
    aiBoard[1] = [HOME, leaderTargetG30, IN_BASE, IN_BASE]; // leader
    aiBoard[3] = [nonLeaderG29, IN_BASE, IN_BASE, IN_BASE];
    aiBoard[2] = [0, 1, IN_BASE, IN_BASE]; // tok 0 at rel 0 (global 26) -> +4=global 30; tok 1 at rel 1 (global 27) -> +2=global 29
    const dice: [number, number] = [4, 2];
    const active = [false, true, true, true];
    const legal = legalMovesForTurn(aiBoard, 2, dice, [false, false], active);
    const ob = evaluateCaptureObligation(aiBoard, 2, dice, active);
    const aiPick = pickBestAIMove(aiBoard, 2, legal, active, dice, [false, false], ob, 0);
    assert(
        aiPick.hitsLeader && aiPick.move.captures.some((c) => c.p === 1),
        'pickBestAIMove prioritizes capturing match leader pawn first and flags hitsLeader = true',
    );
}

// Test 18: Configurable CaptureWarningMode helper ('first3' | 'always' | 'off')
{
    assert(shouldShowCaptureWarning('first3', 1) === true, "first3 warns on match 1");
    assert(shouldShowCaptureWarning('first3', 3) === true, "first3 warns on match 3");
    assert(shouldShowCaptureWarning('first3', 4) === false, "first3 stops warning on match 4");
    assert(shouldShowCaptureWarning('always', 10) === true, "always warns on match 10");
    assert(shouldShowCaptureWarning('off', 1) === false, "off disables warning even on match 1");
}

// Test 19: Profanity Filter Masking (chat & player names) via profanity-words.json
{
    const rawProfanityPath = path.resolve(process.cwd(), 'profanity-words.json');
    assert(fs.existsSync(rawProfanityPath), 'profanity-words.json exists at workspace root');
    const maskedEn = maskProfanity('Nice roll fuck you friend');
    assert(maskedEn.includes('***') && !maskedEn.toLowerCase().includes('fuck'), 'maskProfanity masks English profanity with ***');
    const maskedRomanUr = maskProfanity('Oye harami chal');
    assert(maskedRomanUr.includes('***') && !maskedRomanUr.toLowerCase().includes('harami'), 'maskProfanity masks Roman Urdu profanity with ***');
    const maskedUrdu = maskProfanity('تم حرامی ہو');
    assert(maskedUrdu.includes('***') && !maskedUrdu.includes('حرامی'), 'maskProfanity masks Urdu script profanity with ***');
    const maskedClean = maskProfanity('Pass the star square classic board');
    assert(maskedClean === 'Pass the star square classic board', 'maskProfanity leaves clean words untouched (no false positives)');
    const cleanName = sanitizeDisplayName('Hero fuck 99', 'pub_1');
    assert(!cleanName.toLowerCase().includes('fuck') && cleanName.includes('***'), 'sanitizeDisplayName masks profanity in player names');
}

// Test 20: Multiplayer Host Per-Seat AI Personality + SendChat Masking
{
    const emitted: { event: string; payload: any }[] = [];
    roomManager.setBroadcastCallback((_room, event, payload) => {
        emitted.push({ event, payload });
    });
    const rawHostTok = 'tok_persona_host_12345678901234';
    const cRes = roomManager.createRoom(rawHostTok, 'HostP', '👑', 'sock_ph', 90, 4, '10.0.0.55');
    assert(cRes.ok && !!cRes.roomCode, 'Created room for seat personality & chat filter test');
    const hostTok = cRes.secretSessionToken || rawHostTok;
    const setRes = roomManager.setSeatPersonality(cRes.roomCode!, hostTok, 2, 'Rideordie');
    assert(setRes === true, 'Host sets seat 2 AI personality cleanly');
    const roomObj = roomManager.getRoom(cRes.roomCode!)!;
    const cState = roomManager.getClientRoomState(roomObj);
    assert(cState?.botPersonalities[2] === 'Rideordie', 'ClientRoomState exposes updated botPersonalities[2]');
    const chatRes = roomManager.sendChat(cRes.roomCode!, hostTok, 'hello bitch!');
    const chatEv = emitted.find((e) => e.event === 'chat_received');
    assert(
        chatRes === true &&
            !!chatEv &&
            String(chatEv.payload?.text || '').includes('***') &&
            !String(chatEv.payload?.text || '').toLowerCase().includes('bitch'),
        'roomManager.sendChat masks profanity cleanly',
    );
    roomManager.setBroadcastCallback(() => {});
}

// Test 21: 20 Languages, 20 12x10 Native Dialogue Packs, Male/Female Phrasing & Localized 20 How-to-Play Cards
{
    assert(LANGS.length === 20, `LANGS exposes 20 supported languages (got ${LANGS.length})`);
    assert(AI_EVENT_LINE_COUNT === 10 && AI_DIALOGUE_LINE_COUNT === 10, `AI event & server line counts equal 10 (got ${AI_EVENT_LINE_COUNT}/${AI_DIALOGUE_LINE_COUNT})`);
    const BANNED_LAUGH_RE = /(\bhahaha+\b|\bjajaja+\b|هاهاها|هههه+|哈哈哈|あはは)/i;
    const enPublicRaw = fs.readFileSync(path.resolve(process.cwd(), 'public', 'dialogues', 'en.json'), 'utf-8').replace(/\r\n/g, '\n').trim();
    const enSrcRaw = fs.readFileSync(path.resolve(process.cwd(), 'src', 'game', 'dialogues', 'en.json'), 'utf-8').replace(/\r\n/g, '\n').trim();
    assert(enPublicRaw === enSrcRaw, 'src/game/dialogues/en.json is identically synced with public/dialogues/en.json');

    let genderedVariantCount = 0;
    let totalLinesCount = 0;
    for (const l of LANGS) {
        const title = tr(l.code, 'guideTitle');
        const cards = buildHowToPlayCards(l.code);
        assert(typeof title === 'string' && title.length > 0, `UI guideTitle localized for ${l.code}`);
        assert(cards.length === 20, `buildHowToPlayCards('${l.code}') returns 20 cards`);
        const dlgPath = path.resolve(process.cwd(), 'public', 'dialogues', `${l.code}.json`);
        assert(fs.existsSync(dlgPath), `Dialogue pack exists for ${l.code}`);
        const parsed = JSON.parse(fs.readFileSync(dlgPath, 'utf-8')) as Record<string, DialogueEntry[]>;
        assert(parsed && typeof parsed === 'object', `Dialogue pack ${l.code}.json parses cleanly`);
        for (const ev of ALL_BANTER_EVENTS) {
            const list = parsed[ev];
            assert(Array.isArray(list) && list.length === AI_EVENT_LINE_COUNT, `${l.code}.json '${ev}' has ${AI_EVENT_LINE_COUNT} lines`);
            for (const entry of list) {
                const mText = resolveDialogueText(entry, 'male');
                const fText = resolveDialogueText(entry, 'female');
                assert(mText.length > 0 && fText.length > 0, `${l.code}.json '${ev}' resolves non-empty male & female text`);
                assert(!BANNED_LAUGH_RE.test(mText) && !BANNED_LAUGH_RE.test(fText), `${l.code}.json '${ev}' contains zero canned laugh filler`);
                if (entry.male && entry.female && entry.male !== entry.female) {
                    genderedVariantCount++;
                }
                totalLinesCount++;
            }
        }
    }
    assert(totalLinesCount === 2400, `All 20 dialogue packs contain 2,400 total lines (got ${totalLinesCount})`);
    assert(genderedVariantCount >= 100, `Dialogue packs expose distinct male/female phrasing variants (got ${genderedVariantCount})`);

    // Validate pickBanterIndex bounds & gendered getAILine/getStaticAiClipUrl
    for (let k = 0; k < 40; k++) {
        const { lineIdx } = pickBanterIndex('capture', k % 4);
        assert(lineIdx >= 0 && lineIdx < 10, `pickBanterIndex stays within 0..9 (got ${lineIdx})`);
    }
    const maleWin = getAILineWithIndex('win', 'en', 0, undefined, 0, 'male');
    const femaleWin = getAILineWithIndex('win', 'en', 2, undefined, 0, 'female');
    assert(
        maleWin.text !== femaleWin.text && femaleWin.text.includes('queen') && maleWin.text.includes('king'),
        'getAILineWithIndex resolves distinct male vs female text when gendered variants exist',
    );
    const clipUrlF = getStaticAiClipUrl('en', 'win', 0, 'female');
    assert(clipUrlF.includes('/api/tts?') && clipUrlF.includes('gender=female') && clipUrlF.includes('lang=en'), 'getStaticAiClipUrl builds gender+lang /api/tts URL');
    assert(getAILine('banter', 'en', 1, undefined, 'male').length > 0, 'getAILine returns non-empty text');
}

// Test 22: 11 Board Themes (+ legacy resolution), 23 Token Styles, Dice Styles, Bundled MP3 BGM Tracks & Audio Files
{
    assert(BOARD_THEME_LIST.length === 11, `11 Board themes registered (classic + 10 themed boards, got ${BOARD_THEME_LIST.length})`);
    for (const legacyId of ['mirror', 'neon', 'wood', 'led', 'gold', 'unknown_xyz'] as const) {
        const resolved = resolveBoardTheme(legacyId);
        assert(!!resolved && BOARD_THEME_LIST.some((t) => t.id === resolved.id), `resolveBoardTheme('${legacyId}') resolves cleanly to '${resolved.id}'`);
    }
    assert(HUMAN_KINDS.length === 10, `10 Champion 3D action characters registered (got ${HUMAN_KINDS.length})`);
    assert(ANIMAL_KINDS.length === 10, `10 Articulated 3D animal characters registered (got ${ANIMAL_KINDS.length})`);
    assert(TOKEN_STYLE_LIST.length === 34, `34 Token styles registered (default + hero_mix + 10 Cosmic Guardians + human_mix + 10 champions + animal_mix + 10 animals, got ${TOKEN_STYLE_LIST.length})`);
    assert(normalizeTokenStyleId(undefined) === 'default' && normalizeTokenStyleId('invalid') === 'default', 'normalizeTokenStyleId falls back safely to default');

    const mixHumans = [0, 1, 2, 3].map((s) => resolveSeatTokenKind('human_mix', s));
    assert(new Set(mixHumans).size === 4 && mixHumans.every((k) => isHumanTokenKind(k)), '4-Player Mix Roster assigns 4 distinct human characters');
    const mixAnimals = [0, 1, 2, 3].map((s) => resolveSeatTokenKind('animal_mix', s));
    assert(new Set(mixAnimals).size === 4 && mixAnimals.every((k) => isAnimalTokenKind(k)), 'Wild Animal Mix assigns 4 distinct animal characters');

    // Pass & Play with AI: AI seats get distinct tokens & rotate across matches
    const ppAiFlags = [false, true, true, true];
    const game1Animals = [0, 1, 2, 3].map((s) => resolveMatchSeatTokenKind('lion', s, ppAiFlags, 1));
    const game2Animals = [0, 1, 2, 3].map((s) => resolveMatchSeatTokenKind('lion', s, ppAiFlags, 2));
    assert(
        game1Animals[0] === 'lion' && new Set(game1Animals).size === 4 && game1Animals.every((k) => isAnimalTokenKind(k)),
        'Pass & Play with AI gives human their chosen animal and 3 distinct animals to AI seats',
    );
    assert(
        game1Animals.slice(1).join(',') !== game2Animals.slice(1).join(',') && new Set(game2Animals).size === 4,
        'AI seats rotate to different animal tokens on consecutive Pass & Play matches',
    );
    const game1Humans = [0, 1, 2, 3].map((s) => resolveMatchSeatTokenKind('human_mix', s, ppAiFlags, 1));
    const game2Humans = [0, 1, 2, 3].map((s) => resolveMatchSeatTokenKind('human_mix', s, ppAiFlags, 2));
    assert(
        new Set(game1Humans).size === 4 && new Set(game2Humans).size === 4 && game1Humans.join(',') !== game2Humans.join(','),
        '4-Player Mix Roster rotates distinct human characters across matches with AI',
    );
    assert(
        [0, 1, 2, 3].every((s) => resolveMatchSeatTokenKind('default', s, ppAiFlags, 3) === 'default'),
        'Default style stays classic pawns even in Pass & Play with AI',
    );

    // Species-natural locomotion verification (slither / fly / walk / hop)
    const cobraLoco = getTokenLocomotion('cobra', false);
    assert(cobraLoco.mode === 'slither' && cobraLoco.hop === 0 && cobraLoco.movableBounce === 0, 'King Cobra slithers grounded with zero vertical jump');
    const cobraBaseLoco = getTokenLocomotion('cobra', true);
    assert(cobraBaseLoco.mode === 'slither' && cobraBaseLoco.hop === 0, 'King Cobra exits base slithering without jumping');
    const eagleLoco = getTokenLocomotion('eagle', false);
    assert(eagleLoco.mode === 'fly' && eagleLoco.hop > 0.8, 'Golden Eagle uses continuous flying locomotion across tiles');
    for (const walker of ['lion', 'elephant', 'horse', 'wolf', 'gorilla', 'rooster'] as const) {
        const wLoco = getTokenLocomotion(walker, false);
        assert(wLoco.mode === 'walk' && wLoco.hop === 0, `${walker} walks/struts on track with zero tile jump`);
    }
    for (const leaper of ['frog', 'kangaroo'] as const) {
        const hLoco = getTokenLocomotion(leaper, false);
        assert(hLoco.mode === 'hop' && hLoco.hop > 0.5, `${leaper} keeps parabolic hopping/bounding locomotion`);
    }

    assert(DICE_STYLE_LIST.length === 10, `10 Dice styles registered (got ${DICE_STYLE_LIST.length})`);
    // 3D Die side-face pip perspective projection test (no screen-axis oval distortion)
    {
        const hs = 0.55;
        const sideBasis = computeDieFaceBasis3D(
            hs,
            [1, 0, 0],
            [hs, -hs, hs],
            [hs, -hs, -hs],
            [hs, hs, hs],
            0.25,
            0.35,
            0.4,
        );
        const dotUV = sideBasis.u[0] * sideBasis.v[0] + sideBasis.u[1] * sideBasis.v[1] + sideBasis.u[2] * sideBasis.v[2];
        const lenU = Math.hypot(...sideBasis.u);
        const lenV = Math.hypot(...sideBasis.v);
        assert(Math.abs(dotUV) < 1e-6 && Math.abs(lenU - 1) < 1e-6 && Math.abs(lenV - 1) < 1e-6, '3D die side face basis (u, v) stays orthonormal after rotation');

        const orthoProj = (x: number, y: number, z = 0) => ({
            x: 200 + x * 40 - y * 12,
            y: 200 + y * 24 - z * 34 + x * 8,
            k: 1,
            d: 100 + y - z * 0.5,
        });
        const pipPts = projectDieFacePipPoly(orthoProj, 0, 0, hs, sideBasis, hs, 0, 0, hs * 0.19);
        assert(pipPts.length === 28, 'projectDieFacePipPoly outputs 14-vertex perspective polygon');
        // Opposite vertices on the projected circle must be symmetric around the projected center
        const cxPip = (pipPts[0] + pipPts[14]) / 2;
        const cyPip = (pipPts[1] + pipPts[15]) / 2;
        const dxOpp = (pipPts[4] + pipPts[18]) / 2 - cxPip;
        const dyOpp = (pipPts[5] + pipPts[19]) / 2 - cyPip;
        assert(Math.hypot(dxOpp, dyOpp) < 1e-6, 'Projected side-face pip stays centered and balanced in its 3D face plane');
    }
    assert(BGM_TRACKS.length === 11, `11 BGM tracks registered (10 MP3 + Epic Arena Orchestra, got ${BGM_TRACKS.length})`);
    assert(BGM_TRACKS.some((t) => t.id === DEFAULT_BGM_TRACK), 'DEFAULT_BGM_TRACK matches a valid bundled soundtrack');
    assert(BGM_TRACKS.some((t) => t.id === 'heroic-cinema' && t.label.includes('Epic Arena Orchestra') && t.url === 'synth:heroic-cinema'), 'Epic Arena Orchestra track uses WebAudio synthesizer');
    for (const track of BGM_TRACKS) {
        if (track.url.startsWith('synth:')) continue;
        const audioPath = path.resolve(process.cwd(), 'public', track.url.replace(/^\//, ''));
        assert(fs.existsSync(audioPath), `Bundled BGM audio file exists: ${track.url}`);
    }
}

// Test 23: 6-Char Cryptographic Room Codes, Normalization, Join Rate-Limit & Safe Bot-Match End
async function runAsyncRoomCodeTests() {
    const codeRegex = /^[A-HJ-NP-Z2-9]{6}$/;
    for (let i = 0; i < 60; i++) {
        const generated = roomManager.generateRoomCode();
        assert(
            codeRegex.test(generated) && !/[0O1I]/.test(generated),
            `generateRoomCode() #${i + 1} matches ^[A-HJ-NP-Z2-9]{6}$ (${generated})`,
        );
    }

    const hostTok = 'tok_norm_host_12345678901234567';
    const guestTok = 'tok_norm_guest_1234567890123456';
    const cRes = roomManager.createRoom(hostTok, 'Host6', '👑', 'sock_norm_h', 90, 4, '10.10.0.1');
    assert(cRes.ok && !!cRes.roomCode && codeRegex.test(cRes.roomCode), `createRoom returns 6-char unambiguous code (${cRes.roomCode})`);

    const messyLower = `  ${cRes.roomCode!.toLowerCase()}  `;
    assert(!!roomManager.getRoom(messyLower), 'getRoom trims and uppercases lowercase room code');

    const jRes = roomManager.joinRoom(messyLower, guestTok, 'Guest6', '🦁', 'sock_norm_g', '10.10.0.2');
    assert(jRes.ok && jRes.playerIndex === 1 && jRes.roomCode === cRes.roomCode, 'joinRoom accepts lowercase/whitespace code and normalizes cleanly');

    const recRes = roomManager.reconnectPlayer(messyLower, guestTok, 'sock_norm_g2');
    assert(recRes.ok && recRes.playerIndex === 1 && recRes.roomCode === cRes.roomCode, 'reconnectPlayer accepts lowercase/whitespace code');

    // Join rate limit (12 attempts/min on isolated IP)
    let joinBlocked = false;
    for (let k = 0; k < 16; k++) {
        const jr = roomManager.joinRoom('ZZZZZZ', `tok_rl_join_${k}_1234567890`, 'RL', '👑', `sock_rl_j_${k}`, '192.168.88.88');
        if (!jr.ok && jr.error?.includes('Too many join')) {
            joinBlocked = true;
            break;
        }
    }
    assert(joinBlocked, 'Room joining enforces per-IP 12/min rate limit');

    // Ending a solo human + bots match completes cleanly without emitting human-count validation errors
    const botRoomRes = roomManager.createRoom('tok_solo_end_host_1234567890123', 'SoloHost', '👑', 'sock_solo', 90, 4, '10.10.0.99');
    assert(botRoomRes.ok && !!botRoomRes.roomCode, 'Created solo+bots room');
    roomManager.startGame(botRoomRes.roomCode!, 'tok_solo_end_host_1234567890123');
    const origWarn = console.warn;
    const warnings: string[] = [];
    console.warn = (...args: any[]) => warnings.push(args.join(' '));
    const endRes = await roomManager.endMatchAndRecord(botRoomRes.roomCode!, 'tok_solo_end_host_1234567890123', '10.10.0.99');
    console.warn = origWarn;
    assert(endRes.ok && !warnings.some((w) => w.includes('Requires at least')), 'Ending 1-human + bots match succeeds without validation warnings');

    // Test 24: Escalating Rivalry Tiers, 6-Turn Grudge Memory, AI Target Priority & Personality Callouts
    {
        const normalB = newTokens();
        normalB[0] = [10, IN_BASE, IN_BASE, IN_BASE]; // ~5%
        normalB[1] = [8, IN_BASE, IN_BASE, IN_BASE]; // ~4%
        const rNorm = evaluateRivalryState(normalB, -1, [true, true, true, true]);
        assert(rNorm.tier === 'normal', `evaluateRivalryState returns 'normal' early game (${rNorm.leaderPct}%)`);

        // Tie guard: #1 and #2 tied in rounded % stays normal with leaderIdx = -1
        const tieB = newTokens();
        tieB[0] = [HOME, HOME, HOME, IN_BASE]; // 75%
        tieB[1] = [51, 51, 51, IN_BASE]; // 75% (different fineProgress, same 75%!)
        const rTie = evaluateRivalryState(tieB, -1, [true, true, true, true]);
        assert(
            rTie.tier === 'normal' && rTie.leadMargin === 0 && rTie.leaderIdx === -1,
            `evaluateRivalryState tie guard keeps tied 75% normal with leaderIdx=-1 (got tier=${rTie.tier}, leaderIdx=${rTie.leaderIdx})`,
        );

        const heatB = newTokens();
        heatB[0] = [HOME, HOME, 30, IN_BASE]; // 65%
        heatB[1] = [HOME, HOME, 19, IN_BASE]; // 60% (margin 5, leader >= 65 -> heat)
        const rHeat1 = evaluateRivalryState(heatB, -1, [true, true, true, true]);
        assert(rHeat1.tier === 'heat', `evaluateRivalryState triggers 'heat' at leaderPct=${rHeat1.leaderPct}%`);

        const heatB2 = newTokens();
        heatB2[0] = [HOME, HOME, IN_BASE, IN_BASE]; // 50%
        heatB2[1] = [HOME, 19, IN_BASE, IN_BASE]; // 35% (margin 15 >= 15 at >= 45% -> heat)
        const rHeat2 = evaluateRivalryState(heatB2, -1, [true, true, true, true]);
        assert(rHeat2.tier === 'heat', `evaluateRivalryState triggers 'heat' at >=45% with margin=${rHeat2.leadMargin}%`);

        const dethroneB = newTokens();
        dethroneB[0] = [HOME, HOME, HOME, 19]; // 85%
        dethroneB[1] = [HOME, HOME, HOME, IN_BASE]; // 75% (margin 10, leader >= 85 -> dethrone)
        const rDet1 = evaluateRivalryState(dethroneB, -1, [true, true, true, true]);
        assert(rDet1.tier === 'dethrone', `evaluateRivalryState triggers 'dethrone' at leaderPct=${rDet1.leaderPct}%`);

        const dethroneB2 = newTokens();
        dethroneB2[0] = [HOME, HOME, HOME, IN_BASE]; // 75%
        dethroneB2[1] = [HOME, HOME, IN_BASE, IN_BASE]; // 50% (margin 25 >= 25 at >= 65% -> dethrone)
        const rDet2 = evaluateRivalryState(dethroneB2, -1, [true, true, true, true]);
        assert(rDet2.tier === 'dethrone', `evaluateRivalryState triggers 'dethrone' at >=65% & margin=${rDet2.leadMargin}%`);

        // Grudge 6-turn tracker
        const grudges = createEmptyGrudges();
        const cap1 = recordCaptureGrudge(grudges, 1, 2); // seat 1 hits seat 2 -> seat 2 holds grudge vs 1 for 6 turns
        assert(!cap1.revengeHit && grudges[2]?.targetIdx === 1 && grudges[2]?.turnsLeft === 6, 'recordCaptureGrudge records 6-turn grudge on victim');
        decrementSeatGrudge(grudges, 2);
        assert(grudges[2]?.turnsLeft === 5, 'decrementSeatGrudge decrements turnsLeft to 5');
        const capRevenge = recordCaptureGrudge(grudges, 2, 1); // seat 2 hits seat 1 -> revenge!
        assert(capRevenge.revengeHit && grudges[2] === null && grudges[1]?.targetIdx === 2, 'Revenge hit clears attacker grudge and sets victim grudge');
        for (let t = 0; t < 6; t++) decrementSeatGrudge(grudges, 1);
        assert(grudges[1] === null, 'Grudge expires cleanly to null after 6 completed turns');

        // Grudge capture vs standard capture ordering & hitsGrudge flag
        const gBoard = newTokens();
        const grudgeG29 = (29 - 39 + 52) % 52; // seat 3 at global 29
        const otherG30 = (30 - 13 + 52) % 52; // seat 1 at global 30
        gBoard[0] = [HOME, HOME, HOME, IN_BASE]; // seat 0 leader (off board)
        gBoard[1] = [otherG30, IN_BASE, IN_BASE, IN_BASE]; // standard target
        gBoard[3] = [grudgeG29, IN_BASE, IN_BASE, IN_BASE]; // grudge target
        gBoard[2] = [1, 2, IN_BASE, IN_BASE]; // rel 1=g27 (+2 -> g29 grudge), rel 2=g28 (+2 -> g30 standard)
        const gDice: [number, number] = [2, 5];
        const gLegal = legalMovesForTurn(gBoard, 2, gDice, [false, false], [true, true, true, true]);
        const gOb = evaluateCaptureObligation(gBoard, 2, gDice, [true, true, true, true]);
        const gPick = pickBestAIMove(gBoard, 2, gLegal, [true, true, true, true], gDice, [false, false], gOb, 0, {
            personality: 'Rival',
            grudgeTargetIdx: 3,
        });
        assert(
            gPick.hitsGrudge && !gPick.hitsLeader && gPick.move.captures.some((c) => c.p === 3),
            'pickBestAIMove prioritizes Grudge capture over standard capture and flags hitsGrudge=true',
        );

        // Ambush & Don't-feed-the-leader danger scoring
        const fBoard = newTokens();
        fBoard[0] = [HOME, HOME, HOME, 10]; // Leader at global 10 (dethrone 75%+)
        fBoard[1] = [1, IN_BASE, IN_BASE, IN_BASE]; // AI seat 1 at rel 1 (global 14) -> 4 steps ahead of Leader (danger if moving to global 15, safe if global 21 star)
        const dangerMove = { tok: 0, to: 2, die: 0, value: 2, captures: [], fromBase: false, reachesHome: false }; // rel 2 -> global 15 (5 ahead of g10)
        const safeStarMove = { tok: 0, to: 8, die: 0, value: 8, captures: [], fromBase: false, reachesHome: false }; // rel 8 -> global 21 (SAFE star)
        let dangerSum = 0;
        let safeSum = 0;
        for (let k = 0; k < 5; k++) {
            dangerSum += scoreMove(fBoard, 1, dangerMove, [true, true, false, false], { personality: 'Confidante' });
            safeSum += scoreMove(fBoard, 1, safeStarMove, [true, true, false, false], { personality: 'Confidante' });
        }
        assert(safeSum > dangerSum, "Confidante strongly avoids feeding an exposed pawn 1-6 steps ahead of Dethrone Leader");

        // All 4 personalities x 3 callout kinds interpolate {target} and {pct}
        const kinds: RivalryCalloutKind[] = ['dethrone_alert', 'leader_hit', 'grudge_hit'];
        for (const p of AI_PERSONALITIES) {
            for (const kind of kinds) {
                const line = getRivalryCalloutLine(p, kind, 'Zoi', 78);
                assert(
                    line.includes('Zoi') && (kind === 'grudge_hit' || line.includes('78')),
                    `getRivalryCalloutLine('${p}', '${kind}') interpolates target & pct cleanly`,
                );
            }
        }
    }

    // Test 25: Server authoritative ludo:rivalry_event & private grudges
    {
        const emitted: { event: string; payload: any }[] = [];
        roomManager.setBroadcastCallback((_room, event, payload) => {
            emitted.push({ event, payload });
        });
        const hTok = 'tok_rivalry_host_12345678901234';
        const cRes = roomManager.createRoom(hTok, 'RivalHost', '👑', 'sock_rh', 90, 4, '10.10.1.50');
        assert(cRes.ok && !!cRes.roomCode, 'Created room for server rivalry event test');
        roomManager.startGame(cRes.roomCode!, hTok);
        const rObj = roomManager.getRoom(cRes.roomCode!)!;
        const clientState = roomManager.getClientRoomState(rObj) as any;
        assert(!('grudges' in clientState), 'ClientRoomState keeps grudges private and omits it from match payload');

        // Setup seat 0 approaching 75% (3 pawns HOME, 4th pawn at 49 -> +1 enters PATH_START 51 => triggers dethrone!)
        rObj.tokens = [
            [HOME, HOME, HOME, 49],
            [0, IN_BASE, IN_BASE, IN_BASE],
            [0, IN_BASE, IN_BASE, IN_BASE],
            [0, IN_BASE, IN_BASE, IN_BASE],
        ];
        rObj.tokens = [
            [HOME, HOME, 49, IN_BASE], // 74% -> moving tok 2 from 49 -> 51 makes 3 tokens >=51 = 75% (dethrone, NOT hasWon!)
            [0, IN_BASE, IN_BASE, IN_BASE],
            [0, IN_BASE, IN_BASE, IN_BASE],
            [0, IN_BASE, IN_BASE, IN_BASE],
        ];
        rObj.currentTurn = 0;
        rObj.dice = [1, 1];
        rObj.diceUsed = [false, false];
        emitted.length = 0;
        const mvRes = roomManager.movePawn(cRes.roomCode!, hTok, 2, 2, 'gul', false);
        assert(mvRes.ok, `Host moved pawn into home stretch reaching 75% (${mvRes.error || 'ok'})`);
        const dethroneEv = emitted.find((e) => e.event === 'ludo:rivalry_event' && e.payload?.kind === 'dethrone_alert');
        assert(
            !!dethroneEv && dethroneEv.payload.targetSeat === 0 && dethroneEv.payload.leaderPct >= 75,
            'Server broadcasts authoritative ludo:rivalry_event (dethrone_alert) when leader enters dethrone tier',
        );

        // Moving again should NOT re-emit dethrone_alert for the same leader
        emitted.length = 0;
        rObj.currentTurn = 0;
        rObj.dice = [1, 1];
        rObj.diceUsed = [false, false];
        roomManager.movePawn(cRes.roomCode!, hTok, 2, 2, 'gul', false);
        const dupAlert = emitted.find((e) => e.event === 'ludo:rivalry_event' && e.payload?.kind === 'dethrone_alert');
        assert(!dupAlert, 'dethrone_alert fires at most once per leader per match');

        // Seat 1 captures seat 0 (the dethrone leader) -> emits leader_hit + records grudge on seat 0
        const leaderPosRel = 14; // seat 0 rel 14 = global 14
        rObj.tokens = [
            [HOME, HOME, HOME, leaderPosRel], // 75%
            [0, IN_BASE, IN_BASE, IN_BASE], // seat 1 rel 0 = global 13
            [0, IN_BASE, IN_BASE, IN_BASE],
            [0, IN_BASE, IN_BASE, IN_BASE],
        ];
        rObj.currentTurn = 1;
        rObj.dice = [1, 3]; // seat 1 moves tok 0 +1 -> rel 1 (global 14) capturing seat 0
        rObj.diceUsed = [false, false];
        emitted.length = 0;
        const capMove = roomManager.movePawn(cRes.roomCode!, '', 0, 0, 'gul', true);
        assert(capMove.ok, 'Seat 1 captured Dethrone leader token');
        const hitEv = emitted.find((e) => e.event === 'ludo:rivalry_event' && e.payload?.kind === 'leader_hit');
        assert(
            !!hitEv && hitEv.payload.actorSeat === 1 && hitEv.payload.targetSeat === 0 && rObj.grudges[0]?.targetIdx === 1,
            'Server emits leader_hit and records private 6-turn grudge on victim',
        );
        roomManager.setBroadcastCallback(() => {});
    }

    // Test 26: Own-Arm Outer Corner Square, Lone Token Tap/Split ([5,2] & [3,2]), Auto-Pass ([3,5]), & Direct Multi-Token Gul
    {
        // 26A: All 4 seats traverse their own-arm middle outer turn square at LAST_TRACK (50) before COLORED_PATH_START_POS (51)
        const expectedTurnSquares: [number, number][] = [
            [0, 7],
            [7, 0],
            [14, 7],
            [7, 14],
        ];
        for (let p = 0; p < 4; p++) {
            const pawnPath = getPawnPath(p);
            assert(
                pawnPath.length - 1 === CENTER_HOME_POS,
                `Seat ${p} path length - 1 (${pawnPath.length - 1}) equals CENTER_HOME_POS (${CENTER_HOME_POS})`,
            );
            const turnSq = pawnPath[LAST_TRACK];
            const expSq = expectedTurnSquares[p];
            assert(
                turnSq[0] === expSq[0] && turnSq[1] === expSq[1],
                `Seat ${p} visits own-arm outer corner turn square [${expSq[0]},${expSq[1]}] at index ${LAST_TRACK}`,
            );
            const firstHomeSq = pawnPath[COLORED_PATH_START_POS];
            assert(
                firstHomeSq[0] === HOME_COL[p][0][0] && firstHomeSq[1] === HOME_COL[p][0][1],
                `Seat ${p} enters coloured home stretch [${HOME_COL[p][0][0]},${HOME_COL[p][0][1]}] right at COLORED_PATH_START_POS (${COLORED_PATH_START_POS})`,
            );
        }
        const luckyTurnSqTokens = newTokens();
        luckyTurnSqTokens[0] = [LAST_TRACK, IN_BASE, IN_BASE, IN_BASE];
        assert(
            !luckySevenAllowed(luckyTurnSqTokens, 0),
            'Outer corner turn square (LAST_TRACK) counts as open track and disallows Lucky 7',
        );

        // 26B: Lone token before coloured stretch (47) rolling [5, 2] moves combined 7 on tap, AND splitting 2 first still allows 5 into coloured stretch
        const splitRoomRes = roomManager.createRoom('tok_split_52_host_123456789012', 'SplitHost', '👑', 'sock_s52');
        const splitRoom = roomManager.getRoom(splitRoomRes.roomCode!)!;
        splitRoom.phase = 'playing';
        splitRoom.currentTurn = 0;
        splitRoom.tokens = newTokens();
        splitRoom.tokens[0] = [47, IN_BASE, IN_BASE, IN_BASE];
        splitRoom.dice = [5, 2];
        splitRoom.diceUsed = [false, false];
        const active4 = [true, true, true, true];
        const opts52 = legalMovesForTurn(splitRoom.tokens, 0, splitRoom.dice, splitRoom.diceUsed, active4);
        assert(isLoneTokenOnTrack(splitRoom.tokens, 0), 'isLoneTokenOnTrack is true for [47, -1, -1, -1]');
        // Even if selDie defaulted to die 1 (the 2 die), single tap strictly plays single die 1 (47 -> 49), NEVER combined!
        const tapSingleFirst = resolvePawnTapMove(splitRoom.tokens, 0, 0, opts52, 1, false, splitRoom.dice, splitRoom.diceUsed);
        assert(
            !!tapSingleFirst && tapSingleFirst.die === 1 && tapSingleFirst.to === 49 && !tapSingleFirst.combined,
            'Single-tapping lone token at 47 with [5,2] strictly plays single die 2 (pos 49), never combined total',
        );
        // Double-tap (findCombinedSprintMove) resolves combined 7 -> 54
        const doubleTap52 = findCombinedSprintMove(splitRoom.tokens, 0, 0, splitRoom.dice, splitRoom.diceUsed, active4);
        assert(
            !!doubleTap52 && doubleTap52.die === 2 && doubleTap52.to === 54 && doubleTap52.combined === true,
            'Double-tapping lone token at 47 with [5,2] resolves to combined 7 (pos 54)',
        );
        // Explicitly splitting die 1 (2) first -> 49; remaining die 0 (5) MUST NOT be stranded!
        const splitFirst = roomManager.movePawn(splitRoom.code, 'tok_split_52_host_123456789012', 1, 0, 'gul', false);
        assert(splitFirst.ok && splitRoom.tokens[0][0] === 49, 'Playing explicit 2 from [5,2] moves lone token 47 -> 49');
        const remAfterSplit = legalMovesForTurn(splitRoom.tokens, 0, splitRoom.dice, splitRoom.diceUsed, active4);
        assert(
            remAfterSplit.length === 1 && remAfterSplit[0].die === 0 && remAfterSplit[0].to === 54,
            'Remaining die 5 after playing 2 from [5,2] can legally enter coloured stretch (49 -> 54)',
        );
        const splitSecond = roomManager.movePawn(splitRoom.code, 'tok_split_52_host_123456789012', 0, 0, 'gul', false);
        assert(splitSecond.ok && splitRoom.tokens[0][0] === 54, 'Server completes second die 5 cleanly into coloured stretch (54)');

        // 26C: Lone token inside coloured stretch (51) rolling [3, 2]: single tap plays single die 0 (3->54), double-tap moves combined 5 into Gul and triggers Gul or Pass prompt
        const stretchToks = newTokens();
        stretchToks[0] = [COLORED_PATH_START_POS, IN_BASE, IN_BASE, IN_BASE];
        const dice32: [number, number] = [3, 2];
        const opts32 = legalMovesForTurn(stretchToks, 0, dice32, [false, false], active4);
        const tapSingle32 = resolvePawnTapMove(stretchToks, 0, 0, opts32, 0, false, dice32, [false, false]);
        assert(
            !!tapSingle32 && tapSingle32.die === 0 && tapSingle32.to === 54 && !tapSingle32.combined,
            'Single-tapping lone token at 51 with [3,2] strictly plays single die 3 (pos 54), never combined',
        );
        const doubleTapGul32 = findCombinedSprintMove(stretchToks, 0, 0, dice32, [false, false], active4);
        assert(
            !!doubleTapGul32 && doubleTapGul32.die === 2 && doubleTapGul32.to === CENTER_HOME_POS,
            'Double-tapping lone token at 51 with [3,2] resolves to combined 5 (CENTER_HOME_POS 56)',
        );
        assert(
            shouldPromptGulChoice(stretchToks, 0, doubleTapGul32!.value, doubleTapGul32!.die, dice32) === true,
            'Lone token at 51 reaching Gul via combined [3,2] triggers Gul or Pass prompt',
        );
        // If user explicitly split 3 first (51 -> 54), remaining single die 2 -> 56 ALSO triggers Gul or Pass prompt for non-winning lone token
        stretchToks[0][0] = 54;
        assert(
            shouldPromptGulChoice(stretchToks, 0, 2, 1, dice32) === true,
            'Remaining single die 2 finishing after split ALSO triggers Gul or Pass prompt for non-winning lone token',
        );

        // 26D: Lone token 3 steps from Gul (53) rolling [3, 5] has 0 legal moves and auto-passes without modal
        const strandedToks = newTokens();
        strandedToks[0] = [53, IN_BASE, IN_BASE, IN_BASE];
        const opts35 = legalMovesForTurn(strandedToks, 0, [3, 5], [false, false], active4);
        assert(opts35.length === 0, 'Lone token at 53 rolling [3,5] has 0 legal moves (auto-passes without modal)');
        const strandedRes = roomManager.createRoom('tok_stranded_35_1234567890123', 'StrandedHost', '👑', 'sock_st35', 90, 4, '10.26.0.1');
        const strandedRoom = roomManager.getRoom(strandedRes.roomCode!)!;
        strandedRoom.phase = 'playing';
        strandedRoom.currentTurn = 0;
        strandedRoom.tokens = strandedToks.map((r) => r.slice());
        strandedRoom.initialTurnTokens = strandedToks.map((r) => r.slice());
        strandedRoom.dice = [3, 5];
        strandedRoom.diceUsed = [false, false];
        assert(
            !roomManager.movePawn(strandedRoom.code, 'tok_stranded_35_1234567890123', 0, 0, 'pass').ok &&
                !roomManager.movePawn(strandedRoom.code, 'tok_stranded_35_1234567890123', 0, 0, 'gul').ok,
            'Unplayable single-die 3 on [53,-1,-1,-1] + [3,5] is rejected by server for both gul and pass',
        );

        // 26E: 2+ tokens on path reaching Gul on a single die (with 1 outside or only 1 reaching Gul) enter directly without prompt
        const multiToks = newTokens();
        multiToks[0] = [53, 10, IN_BASE, IN_BASE];
        assert(
            !isLoneTokenOnTrack(multiToks, 0) &&
                shouldPromptGulChoice(multiToks, 0, 3, 0, [3, 1]) === false,
            '2+ tokens on path reaching Gul on single die skip Gul or Pass prompt when not both exact-Gul in coloured path',
        );

        // 26F: Multi-token direct entry (2+ active tokens on path enter Gul directly without prompt)
        const twoColRes = roomManager.createRoom('tok_two_col_gul_12345678901234', 'TwoColHost', '👑', 'sock_tcg', 90, 4, '10.26.0.2');
        const twoColRoom = roomManager.getRoom(twoColRes.roomCode!)!;
        twoColRoom.phase = 'playing';
        twoColRoom.currentTurn = 0;
        twoColRoom.tokens = newTokens();
        twoColRoom.tokens[0] = [53, 54, IN_BASE, IN_BASE];
        twoColRoom.initialTurnTokens = twoColRoom.tokens.map((r) => r.slice());
        twoColRoom.dice = [3, 2];
        twoColRoom.diceUsed = [false, false];

        assert(
            shouldPromptGulChoice(twoColRoom.tokens, 0, 3, 0, twoColRoom.dice, twoColRoom.initialTurnTokens, 0) === false,
            '2+ active tokens on path (53 + 3 = 56) skip Gul or Pass prompt and enter Gul directly',
        );
        const rejectMultiPass = roomManager.movePawn(twoColRoom.code, 'tok_two_col_gul_12345678901234', 0, 0, 'pass');
        assert(!rejectMultiPass.ok, 'Passing is rejected when 2+ active tokens are on track');
        const directMultiGul = roomManager.movePawn(twoColRoom.code, 'tok_two_col_gul_12345678901234', 0, 0, 'gul');
        assert(
            directMultiGul.ok && twoColRoom.tokens[0][0] === CENTER_HOME_POS,
            '2+ active tokens on path complete Centre Home (Gul) directly on single die',
        );

        // 26G: Local + Online Timeout & Temporary Takeover Auto-PASS (never Auto-Gul)
        const loneGulToks = newTokens();
        loneGulToks[0] = [51, IN_BASE, IN_BASE, IN_BASE];
        const loneGulMove = { tok: 0, die: 2, value: 5, to: CENTER_HOME_POS, captures: [], reachesHome: true, combined: true };
        assert(
            resolveAutoPlayGulAction(loneGulToks, 0, loneGulMove, [3, 2], true) === 'pass',
            'resolveAutoPlayGulAction forces PASS on timed-out / auto-played lone-token Gul',
        );
        assert(
            resolveAutoPlayGulAction(loneGulToks, 0, loneGulMove, [3, 2], false) === 'gul',
            'resolveAutoPlayGulAction keeps GUL for normal AI bot seats',
        );

        // Online room timeout on human lone-token Gul -> Auto-PASS (stays at 51, emits passed: true, rejects late manual gul)
        const toEvents: { event: string; payload: any }[] = [];
        roomManager.setBroadcastCallback((_c, ev, pl) => toEvents.push({ event: ev, payload: pl }));
        const toRes = roomManager.createRoom('tok_timeout_gul_host_123456789', 'TimeoutHost', '👑', 'sock_tog', 90, 4, '10.26.0.3');
        const toRoom = roomManager.getRoom(toRes.roomCode!)!;
        toRoom.phase = 'playing';
        toRoom.currentTurn = 0;
        toRoom.tokens = newTokens();
        toRoom.tokens[0] = [51, IN_BASE, IN_BASE, IN_BASE];
        toRoom.initialTurnTokens = toRoom.tokens.map((r) => r.slice());
        toRoom.dice = [3, 2];
        toRoom.diceUsed = [false, false];

        roomManager.handleTurnTimeout(toRoom.code);
        const passEvt = toEvents.find((e) => e.event === 'pawn_moved' && e.payload?.passed === true);
        assert(
            toRoom.turnAutoPlay === true &&
                toRoom.tokens[0][0] === 51 &&
                !!passEvt &&
                passEvt.payload?.reachedHome === false,
            'Server turn timeout on human lone-token Gul auto-PASSes safely on coloured path (never Auto-Gul)',
        );
        const lateManualGul = roomManager.movePawn(toRoom.code, 'tok_timeout_gul_host_123456789', 2, 0, 'gul');
        assert(!lateManualGul.ok, 'Late manual Gul input is rejected once turnAutoPlay is active');

        // Disconnected human seat under temporary bot takeover ALSO auto-PASSes lone-token Gul
        const dcRes = roomManager.createRoom('tok_dc_takeover_12345678901234', 'DcHost', '👑', 'sock_dc', 90, 4, '10.20.0.1');
        const dcRoom = roomManager.getRoom(dcRes.roomCode!)!;
        dcRoom.phase = 'playing';
        dcRoom.currentTurn = 0;
        dcRoom.players[0]!.isAI = true;
        dcRoom.players[0]!.tempBotTakeover = true;
        dcRoom.players[0]!.connected = false;
        dcRoom.tokens = newTokens();
        dcRoom.tokens[0] = [51, IN_BASE, IN_BASE, IN_BASE];
        dcRoom.initialTurnTokens = dcRoom.tokens.map((r) => r.slice());
        dcRoom.dice = [3, 2];
        dcRoom.diceUsed = [false, false];
        (roomManager as any).executeBotMoves(dcRoom);
        assert(
            dcRoom.tokens[0][0] === 51 && dcRoom.diceUsed[0] && dcRoom.diceUsed[1],
            'Disconnected human seat under temporary bot takeover auto-PASSes lone-token Gul',
        );

        // Normal AI bot seat (tempBotTakeover false) still finishes Gul normally
        const aiRes = roomManager.createRoom('tok_ai_normal_gul_123456789012', 'HumanP', '👑', 'sock_ai_h', 90, 4, '10.20.0.2');
        const aiRoom = roomManager.getRoom(aiRes.roomCode!)!;
        aiRoom.phase = 'playing';
        aiRoom.players[1] = {
            id: 'bot_1',
            publicPlayerId: 'bot_1',
            tokenHash: 'bot_1',
            name: 'Atlas Bot',
            avatar: '🤖',
            socketId: '',
            ready: true,
            connected: true,
            isAI: true,
            capturesMade: 0,
            timesCaptured: 0,
            penalties: 0,
        };
        aiRoom.currentTurn = 1;
        aiRoom.tokens = newTokens();
        aiRoom.tokens[1] = [51, IN_BASE, IN_BASE, IN_BASE];
        aiRoom.initialTurnTokens = aiRoom.tokens.map((r) => r.slice());
        aiRoom.dice = [3, 2];
        aiRoom.diceUsed = [false, false];
        (roomManager as any).executeBotMoves(aiRoom);
        assert(
            aiRoom.tokens[1][0] === CENTER_HOME_POS,
            'Normal AI bot seat still completes Centre Home (Gul) normally',
        );
        roomManager.setBroadcastCallback(() => {});

        // 26H: How To Play Guide reflects finalized Gul or Pass & Auto-Pass rules
        const w3Card = HOW_TO_PLAY_CARDS.find((c) => c.stepNumber === 3);
        const g9Card = HOW_TO_PLAY_CARDS.find((c) => c.guideNumber === 9);
        assert(
            !!w3Card &&
                w3Card.bullets?.some((b) => b.includes('1 active token') && b.includes('auto-PASS')) === true,
            'HOW_TO_PLAY_CARDS Step 3 (Turn Sequence) accurately explains 1 active token Gul or Pass & timeout auto-PASS',
        );
        assert(
            !!g9Card &&
                g9Card.content.includes('1 active token') &&
                g9Card.content.includes('Bonus Turn') &&
                g9Card.content.includes('2+ active tokens') &&
                g9Card.content.includes('PASS'),
            'HOW_TO_PLAY_CARDS Guide 9 accurately documents Gul vs Pass, 2+ multi-token direct entry, and timeout Auto-Pass',
        );
        const w4Card = HOW_TO_PLAY_CARDS.find((c) => c.stepNumber === 4);
        const g2Card = HOW_TO_PLAY_CARDS.find((c) => c.guideNumber === 2);
        const g13Card = HOW_TO_PLAY_CARDS.find((c) => c.guideNumber === 13);
        assert(
            !!w4Card && w4Card.bullets?.some((b) => b.includes('6+4') && b.includes('6+2')) === true,
            'HOW_TO_PLAY_CARDS Step 4 accurately documents 6+4 and 6+2 Full-Roll Entry & Win Guard examples',
        );
        assert(
            !!g2Card &&
                g2Card.content.includes('Poora-Total') &&
                g2Card.content.includes('final outside runner') &&
                g2Card.content.includes('Double-Click / Double-Tap') &&
                !g2Card.content.includes('USE total'),
            'HOW_TO_PLAY_CARDS Guide 2 accurately documents Universal Complete-Roll (Poora-Total) Rule & strict Double-Click combined sprint',
        );
        assert(
            !!g13Card && g13Card.content.includes('no unspent dice left behind'),
            'HOW_TO_PLAY_CARDS Guide 13 accurately documents Full-Roll win validation',
        );
        const urCards = buildHowToPlayCards('ur');
        const urG2 = urCards.find((c) => c.guideNumber === 2);
        assert(
            !!urG2 && urG2.content.includes('56') && urG2.content.includes('مکمل رول') && urG2.content.includes('ڈبل کلک'),
            'Urdu How To Play Guide 2 accurately documents Full-Roll Entry & Strict Double-Click rule',
        );
        // 27: Token path facing direction (base yard, track, turns, coloured stretch & Centre Home)
        const expectedInwardDirs: [number, number][] = [
            [1, 0],  // Seat 0 Red -> faces Right
            [0, 1],  // Seat 1 Green -> faces Down
            [-1, 0], // Seat 2 Yellow -> faces Left
            [0, -1], // Seat 3 Blue -> faces Up
        ];
        for (let p = 0; p < 4; p++) {
            const [expX, expY] = expectedInwardDirs[p];
            const baseDir = getTokenPathWorldDir(p, IN_BASE, 0);
            const startDir = getTokenPathWorldDir(p, 0, 0);
            const turnToHomeDir = getTokenPathWorldDir(p, LAST_TRACK, 0);
            const homeDir = getTokenPathWorldDir(p, CENTER_HOME_POS, 0);
            assert(
                Math.abs(baseDir[0] - expX) < 1e-4 && Math.abs(baseDir[1] - expY) < 1e-4,
                `Seat ${p} standing in base faces exact start path direction (${expX},${expY})`,
            );
            assert(
                Math.abs(startDir[0] - expX) < 1e-4 && Math.abs(startDir[1] - expY) < 1e-4,
                `Seat ${p} at track pos 0 faces exact path direction (${expX},${expY})`,
            );
            assert(
                Math.abs(turnToHomeDir[0] - expX) < 1e-4 && Math.abs(turnToHomeDir[1] - expY) < 1e-4,
                `Seat ${p} at LAST_TRACK turns to face inward into coloured home lane (${expX},${expY})`,
            );
            assert(
                Math.abs(homeDir[0] - expX) < 1e-4 && Math.abs(homeDir[1] - expY) < 1e-4,
                `Seat ${p} finished in Centre Home faces inward (${expX},${expY})`,
            );
        }
        // 28: Classic 'skid' locomotion, Multi-Token Combined Sprints (9-12 steps), & Server 'combined' handler
        {
            const classicLoco = getTokenLocomotion('default', false);
            const classicBaseLoco = getTokenLocomotion('default', true);
            assert(
                classicLoco.mode === 'skid' && classicLoco.hop === 0 && classicLoco.movableBounce === 0,
                "Classic 'default' token uses grounded 'skid' locomotion with zero hop and zero idle bounce",
            );
            assert(
                classicBaseLoco.mode === 'skid' && classicBaseLoco.hop === 0,
                "Classic 'default' token exits base using grounded 'skid' locomotion",
            );

            // Multi-token combined sprint legality across 9-12 steps
            const sprintToks = newTokens();
            sprintToks[0] = [5, 18, IN_BASE, HOME]; // 2 on track (0,1), 1 in base (2), 1 finished (3)
            sprintToks[1] = [(15 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE]; // seat 1 at global 15 (seat 0 rel 15 = 5 + 10)
            const active4 = [true, true, true, true];

            for (const pair of [
                [5, 4],
                [6, 3],
                [5, 5],
                [6, 4],
                [6, 5],
                [6, 6],
            ] as [number, number][]) {
                const mv0 = findCombinedSprintMove(sprintToks, 0, 0, pair, [false, false], active4);
                const sum = pair[0] + pair[1];
                assert(
                    !!mv0 && mv0.die === 2 && mv0.combined === true && mv0.value === sum && mv0.to === 5 + sum,
                    `findCombinedSprintMove supports ${sum}-step sprint ([${pair[0]},${pair[1]}]) even with multiple active tokens`,
                );
            }

            // Base pawn & finished pawn rejected; partial remaining die rejected; overshoot > 56 rejected
            assert(
                findCombinedSprintMove(sprintToks, 0, 2, [6, 4], [false, false], active4) === undefined,
                'IN_BASE pawn cannot use combined double-tap sprint even with a 6',
            );
            assert(
                findCombinedSprintMove(sprintToks, 0, 3, [6, 4], [false, false], active4) === undefined,
                'Finished HOME pawn cannot use combined double-tap sprint',
            );
            assert(
                findCombinedSprintMove(sprintToks, 0, 0, [6, 4], [true, false], active4) === undefined,
                'Combined double-tap sprint requires both dice unused',
            );
            const nearHomeToks = newTokens();
            nearHomeToks[0] = [48, 10, IN_BASE, IN_BASE];
            assert(
                findCombinedSprintMove(nearHomeToks, 0, 0, [5, 4], [false, false], active4) === undefined,
                'Combined sprint exceeding CENTER_HOME_POS (48 + 9 = 57) is rejected',
            );
            const allMultiSprints = legalCombinedSprintMoves(sprintToks, 0, [6, 4], [false, false], active4);
            assert(
                allMultiSprints.length === 2 && allMultiSprints.every((m) => m.die === 2 && m.value === 10),
                'legalCombinedSprintMoves finds combined sprint options for all eligible on-path tokens',
            );

            // Authoritative server movePawn accepts dieIndex === 'combined' on multi-token boards (capture & 10-step sprint)
            const spEvents: { event: string; payload: any }[] = [];
            roomManager.setBroadcastCallback((_c, ev, pl) => spEvents.push({ event: ev, payload: pl }));
            const spRes = roomManager.createRoom('tok_comb_sprint_host_123456789', 'SprintHost', '👑', 'sock_sp_h', 90, 4, '10.20.0.55');
            assert(spRes.ok && !!spRes.roomCode, `Created room for multi-token combined sprint test (${spRes.error || 'ok'})`);
            roomManager.startGame(spRes.roomCode!, 'tok_comb_sprint_host_123456789');
            const spRoom = roomManager.getRoom(spRes.roomCode!)!;
            spRoom.phase = 'playing';
            spRoom.currentTurn = 0;
            spRoom.tokens = sprintToks.map((r) => r.slice());
            spRoom.initialTurnTokens = spRoom.tokens.map((r) => r.slice());
            spRoom.dice = [6, 4]; // 10 steps: tok 0 from 5 -> 15 capturing seat 1!
            spRoom.diceUsed = [false, false];

            // IN_BASE pawn rejected on 'combined'
            const baseReject = roomManager.movePawn(spRoom.code, 'tok_comb_sprint_host_123456789', 'combined', 2, 'gul');
            assert(!baseReject.ok, "Server rejects 'combined' move on IN_BASE token");

            // Active pawn 0 executes 10-step combined sprint via 'combined' and captures opponent
            const combExec = roomManager.movePawn(spRoom.code, 'tok_comb_sprint_host_123456789', 'combined', 0, 'gul');
            const combEvt = spEvents.find((e) => e.event === 'pawn_moved' && e.payload?.tokenIndex === 0);
            assert(
                combExec.ok &&
                    spRoom.tokens[0][0] === 15 &&
                    spRoom.tokens[1][0] === IN_BASE &&
                    spRoom.diceUsed[0] &&
                    spRoom.diceUsed[1] &&
                    combEvt?.payload?.dieIndex === 2 &&
                    combEvt?.payload?.to === 15,
                "Server executes multi-token 10-step 'combined' sprint, captures opponent, and consumes both dice",
            );

            // Multi-token combined sprint directly into CENTER_HOME_POS (47 + [5,4] = 56) skips manual Gul modal
            spEvents.length = 0;
            spRoom.currentTurn = 0;
            spRoom.tokens = newTokens();
            spRoom.tokens[0] = [47, 12, IN_BASE, IN_BASE]; // 2 active tokens on board
            spRoom.initialTurnTokens = spRoom.tokens.map((r) => r.slice());
            spRoom.dice = [5, 4];
            spRoom.diceUsed = [false, false];
            assert(
                shouldPromptGulChoice(spRoom.tokens, 0, 9, 'combined', spRoom.dice, spRoom.initialTurnTokens, 0) === false,
                "2+ active tokens reaching Gul on 9-step 'combined' sprint skip Gul or Pass modal",
            );
            const passRej = roomManager.movePawn(spRoom.code, 'tok_comb_sprint_host_123456789', 'combined', 0, 'pass');
            assert(!passRej.ok, "Server rejects 'pass' on multi-token combined Gul sprint");
            const multiHomeExec = roomManager.movePawn(spRoom.code, 'tok_comb_sprint_host_123456789', 'combined', 0, 'gul');
            assert(
                multiHomeExec.ok && spRoom.tokens[0][0] === CENTER_HOME_POS,
                "Multi-token 9-step 'combined' sprint completes Centre Home directly on server",
            );
            roomManager.setBroadcastCallback(() => {});
        }
    }

    // Test Match History localStorage persistence, deduplication, and career statistics
    {
        clearMatchHistory();
        resetMatchHistoryCacheForTest();
        assert(loadMatchHistory().length === 0, 'Match history starts empty after clearMatchHistory()');

        // Corrupt JSON tolerance
        safeStorage.setItem(MATCH_HISTORY_STORAGE_KEY, '{not_valid_json');
        resetMatchHistoryCacheForTest();
        assert(loadMatchHistory().length === 0, 'Corrupted localStorage JSON falls back to empty match history safely');
        clearMatchHistory();

        const rec1 = recordCompletedMatch({
            matchKey: 'local:1:1000',
            result: [
                { idx: 0, pct: 100, captures: 4, timesCaptured: 2, penalties: 0, rank: 1 },
                { idx: 1, pct: 74, captures: 2, timesCaptured: 3, penalties: 1, rank: 2 },
                { idx: 2, pct: 61, captures: 1, timesCaptured: 1, penalties: 0, rank: 3 },
                { idx: 3, pct: 40, captures: 0, timesCaptured: 1, penalties: 0, rank: 4 },
            ],
            winner: 0,
            durationSec: 185,
            isOnline: false,
            players: DEFAULT_PLAYERS,
            active: [true, true, true, true],
            mode: 4,
            lang: 'en',
            playedAt: 10000,
        });
        assert(rec1 !== null && rec1.won === true && rec1.personalCaptures === 4 && rec1.personalTimesCaptured === 2, 'Records first local WIN entry cleanly');

        // Duplicate matchKey must be ignored (e.g., online game_over + resync)
        const dup1 = recordCompletedMatch({
            matchKey: 'local:1:1000',
            result: [{ idx: 0, pct: 100, captures: 99, timesCaptured: 99, penalties: 0, rank: 1 }],
            winner: 0,
            durationSec: 185,
            isOnline: false,
            players: DEFAULT_PLAYERS,
            active: [true, true, true, true],
            mode: 4,
            playedAt: 10050,
        });
        assert(dup1 === null && loadMatchHistory().length === 1, 'Duplicate matchKey is idempotently ignored');

        const rec2 = recordCompletedMatch({
            matchKey: 'online:ROOM1:2000',
            result: [
                { idx: 1, pct: 100, captures: 5, timesCaptured: 1, penalties: 0, rank: 1 },
                { idx: 2, pct: 82, captures: 3, timesCaptured: 2, penalties: 0, rank: 2 },
                { idx: 0, pct: 55, captures: 1, timesCaptured: 3, penalties: 1, rank: 3 },
                { idx: 3, pct: 20, captures: 0, timesCaptured: 3, penalties: 0, rank: 4 },
            ],
            winner: 1,
            durationSec: 95,
            isOnline: true,
            personalSeat: 2,
            players: DEFAULT_PLAYERS,
            active: [true, true, true, true],
            mode: 4,
            lang: 'en',
            playedAt: 20000,
        });
        assert(rec2 !== null && rec2.won === false && rec2.personalSeat === 2 && rec2.personalCaptures === 3 && rec2.personalTimesCaptured === 2, 'Records online LOSS entry using mySeatIdx');

        const rec3 = recordCompletedMatch({
            matchKey: 'local:2:3000',
            result: [
                { idx: 0, pct: 100, captures: 6, timesCaptured: 0, penalties: 0, rank: 1 },
                { idx: 2, pct: 50, captures: 0, timesCaptured: 6, penalties: 0, rank: 2 },
            ],
            winner: 0,
            durationSec: 420,
            isOnline: false,
            players: DEFAULT_PLAYERS,
            active: [true, false, true, false],
            mode: 2,
            lang: 'en',
            playedAt: 30000,
        });
        assert(rec3 !== null && rec3.mode === 2 && rec3.won === true, 'Records 2-Way local match cleanly');

        // Re-hydrate from safeStorage (simulating page reload)
        resetMatchHistoryCacheForTest();
        const reloaded = loadMatchHistory();
        assert(reloaded.length === 3 && reloaded[0].matchKey === 'local:2:3000', 'Reloads persisted match history newest-first from storage');

        const summary = computeMatchHistorySummary(reloaded);
        assert(
            summary.totalGames === 3 &&
                summary.wins === 2 &&
                summary.losses === 1 &&
                summary.winRatePct === 67 &&
                summary.totalCapturesMade === 13 &&
                summary.totalTimesCaptured === 4 &&
                summary.minDurationSec === 95 &&
                summary.maxDurationSec === 420,
            'computeMatchHistorySummary computes games count, wins/losses, winRate, captures made, times captured, min time, and max time',
        );

        clearMatchHistory();
        assert(loadMatchHistory().length === 0, 'clearMatchHistory clears stored match history completely');
    }

    // Test 27: Cosmic Guardians Token Roster, Progression Gating, Locomotion, AI Seat Pool & Full-Screen Celebration
    {
        assert(MARVEL_HERO_KINDS.length === 10, 'All 10 individual Cosmic Guardian IDs are registered');
        assert(VALID_TOKEN_STYLE_IDS.has('hero_mix'), 'hero_mix is included in VALID_TOKEN_STYLE_IDS');
        for (const hero of MARVEL_HERO_KINDS) {
            assert(VALID_TOKEN_STYLE_IDS.has(hero) && isMarvelHeroKind(hero), `${hero} is valid and recognized as Cosmic Guardian`);
            assert(normalizeTokenStyleId(hero) === hero, `${hero} normalizes cleanly`);
            const badge = getTokenDisplayBadge(hero);
            assert(badge.emoji.length > 0 && badge.title.length > 0 && badge.title !== 'Classic Pawn', `${hero} has display badge (${badge.emoji} ${badge.title})`);
        }
        assert(TOKEN_STYLE_LIST.filter((t) => t.category === 'marvel').length === 11, 'TOKEN_STYLE_LIST contains 11 Cosmic Guardian entries (hero_mix + 10 guardians)');

        // Default progression keeps Guardian entries locked until unlocked via Daily Spin/Gems/Free Unlock
        const initProg = getProgression();
        assert(initProg.unlockedTokens.includes('default'), 'default token starts unlocked in progression');
        assert(!isTokenUnlocked('hero_iron'), 'hero_iron starts locked in progression catalog');
        const unlockedRes = unlockSpecificItem('token', 'hero_iron');
        assert(unlockedRes.itemId === 'hero_iron' && isTokenUnlocked('hero_iron'), 'unlockSpecificItem unlocks hero_iron in progression catalog');

        // 4-seat hero_mix mapping & non-duplicate AI seat assignments
        const mixSeats = [0, 1, 2, 3].map((s) => resolveSeatTokenKind('hero_mix', s));
        assert(
            mixSeats.join(',') === MARVEL_MIX_BY_SEAT.join(','),
            'hero_mix resolves all 4 seats to Sky Blazer, Neon Acrobat, Aegis Knight, Storm Titan',
        );
        const matchMix = [0, 1, 2, 3].map((s) => resolveMatchSeatTokenKind('hero_mix', s, [false, true, true, true], 12));
        assert(new Set(matchMix).size === 4 && matchMix.every((k) => isMarvelHeroKind(k)), 'resolveMatchSeatTokenKind(hero_mix) assigns 4 distinct Cosmic Guardians across 1 human + 3 AI seats');
        const matchIron = [0, 1, 2, 3].map((s) => resolveMatchSeatTokenKind('hero_iron', s, [false, true, true, true], 12));
        assert(matchIron[0] === 'hero_iron' && new Set(matchIron).size === 4 && matchIron.every((k) => isMarvelHeroKind(k)), 'resolveMatchSeatTokenKind(hero_iron) keeps seat 0 Sky Blazer and gives AI seats 3 distinct Cosmic Guardians');

        // Locomotion profiles across all 10 Cosmic Guardians (ZERO vertical idle jumping!)
        for (const flyHero of ['hero_iron', 'hero_thor', 'hero_strange', 'hero_scarlet'] as const) {
            const loco = getTokenLocomotion(flyHero);
            assert(loco.mode === 'fly' && loco.movableBounce === 0, `${flyHero} uses continuous fly locomotion with zero idle jump`);
        }
        assert(getTokenLocomotion('hero_spidey').mode === 'swing' && getTokenLocomotion('hero_spidey').movableBounce === 0, 'hero_spidey uses acrobatic grapple-swing locomotion with zero idle jump');
        assert(getTokenLocomotion('hero_hulk').mode === 'leap' && getTokenLocomotion('hero_hulk').movableBounce === 0, 'hero_hulk uses heavy Colossal Leap locomotion with zero idle jump');
        for (const walkHero of ['hero_cap', 'hero_panther', 'hero_widow', 'hero_wolverine'] as const) {
            const loco = getTokenLocomotion(walkHero);
            assert(loco.mode === 'walk' && loco.hop === 0 && loco.movableBounce === 0, `${walkHero} uses grounded sprint locomotion with zero hop/bounce`);
        }
        assert(BGM_TRACKS.some((tr) => tr.id === 'heroic-cinema' && tr.label.includes('Epic Arena Orchestra')), 'BGM_TRACKS includes synthesized Epic Arena Orchestra track');

        // Mock Canvas2D context verifying Canvas2D adapter + all 10 Marvel hero drawers + ground aura + Full-Screen cartoon portraits
        let drawOps = 0;
        const fakeGrad = { addColorStop() {} };
        const fakeCtx = {
            globalAlpha: 1,
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 1,
            lineCap: 'round',
            lineJoin: 'round',
            font: '900 16px sans-serif',
            textAlign: 'center',
            textBaseline: 'middle',
            save() {},
            restore() {},
            translate() {},
            rotate() {},
            scale() {},
            setTransform() {},
            clearRect() {},
            beginPath() { drawOps++; },
            closePath() {},
            moveTo() {},
            lineTo() {},
            quadraticCurveTo() {},
            bezierCurveTo() {},
            arc() { drawOps++; },
            ellipse() { drawOps++; },
            rect() { drawOps++; },
            roundRect() { drawOps++; },
            fill() { drawOps++; },
            stroke() { drawOps++; },
            fillRect() { drawOps++; },
            strokeRect() { drawOps++; },
            fillText() { drawOps++; },
            createRadialGradient() { return fakeGrad; },
            createLinearGradient() { return fakeGrad; },
        } as unknown as CanvasRenderingContext2D;

        const gfx = createCanvas2DGraphicsAdapter(fakeCtx);
        for (const hero of MARVEL_HERO_KINDS) {
            const before = drawOps;
            drawMarvelHeroToken(gfx, hero, 0xe53935, {
                timeSec: 1.5,
                travelPhase: 3.2,
                speedNorm: 0.7,
                hopZ: 0.1,
                facingRad: 0.5,
                gender: 'boy',
                animState: 'celebrate',
                celebratePhase: 0.4,
            });
            drawToken3D(gfx, hero, 0x43a047, {
                timeSec: 2.0,
                travelPhase: 0,
                speedNorm: 0,
                hopZ: 0,
                facingRad: 1.1,
                gender: 'girl',
                animState: 'idle',
                celebratePhase: 0,
            });
            assert(drawOps > before + 20, `drawMarvelHeroToken & drawToken3D execute non-trivial vector primitives for ${hero}`);
        }

        const beforeAura = drawOps;
        drawMarvelHeroGroundAura(gfx, 0x00bcd4, 1.2, true, false);
        assert(drawOps > beforeAura + 10, 'drawMarvelHeroGroundAura draws seat-colored pedestal glow');

        for (const hero of MARVEL_HERO_KINDS) {
            const beforeCel = drawOps;
            drawFullScreenTokenCelebration(fakeCtx, 1280, 720, {
                charId: hero,
                seatColor: 0x00bcd4,
                gender: 'boy',
                timeSec: 1.1,
                progress: 0.5,
                kind: hero === 'hero_hulk' ? 'center_home' : 'victory',
            });
            assert(drawOps > beforeCel + 35, `drawFullScreenTokenCelebration renders movie-accurate cartoon portrait & hero VFX for ${hero}`);
        }

        // Store triggerTokenCelebration & clearTokenCelebration
        store.patchSettings({ tokenStyle: 'hero_mix' });
        store.triggerTokenCelebration(2, 'center_home');
        const cel = store.get().tokenCelebration;
        assert(
            cel !== null &&
                cel.seatIdx === 2 &&
                cel.kind === 'center_home' &&
                isMarvelHeroKind(cel.charId) &&
                cel.until > Date.now(),
            'store.triggerTokenCelebration populates equipped hero spotlight metadata',
        );
        store.clearTokenCelebration();
        assert(store.get().tokenCelebration === null, 'store.clearTokenCelebration resets tokenCelebration cleanly');
    }

    // Test 28: Hero-Themed Victory Fireworks Palette, CelebrationCanvas Hero Blending, SFX & Overlay Non-Overlap
    {
        for (const hero of MARVEL_HERO_KINDS) {
            const accent = getMarvelHeroAccent(hero);
            assert(
                typeof accent === 'number' && MARVEL_HERO_TOKENS[hero].accentHex === accent,
                `${hero} has MARVEL_HERO_TOKENS accentHex lookup`,
            );
            const palette = buildHeroVictoryPalette(0xe53935, accent);
            assert(
                palette.includes(0xe53935) && palette.includes(accent!) && palette.length >= 6,
                `buildHeroVictoryPalette blends seat color and ${hero} heroAccent cleanly`,
            );
            const canvasPalette = buildCelebrationCanvasPalette(0xe53935, accent);
            const expectedHeroCss = `#${accent!.toString(16).padStart(6, '0')}`;
            assert(
                canvasPalette.includes('#e53935') && canvasPalette.includes(expectedHeroCss),
                `buildCelebrationCanvasPalette includes seat & ${hero} hex colors`,
            );
        }

        assert(getMarvelHeroAccent('default') === undefined, 'getMarvelHeroAccent returns undefined for classic token');
        assert(buildHeroVictoryPalette(0x43a047).includes(0x43a047), 'buildHeroVictoryPalette handles non-Marvel tokens cleanly');
        assert(buildCelebrationCanvasPalette().length === 8, 'buildCelebrationCanvasPalette falls back to default celebration palette');

        // Audio action helper stays safe in headless/Node environments
        playCharacterAction('hero_thor', 'boy', 'center_home');
        playCharacterAction('default', 'girl', 'home');

        // Verify TokenSpotlightOverlay hides cleanly when matchOver is active so VictoryCelebrationModal owns victory screen
        store.patch({ matchOver: true, winner: 0 });
        store.triggerTokenCelebration(0, 'center_home');
        const snap = store.get();
        const spotlightShouldRender = Boolean(snap.tokenCelebration && !snap.matchOver && snap.modal === null);
        assert(spotlightShouldRender === false, 'TokenSpotlightOverlay stays hidden when matchOver is true so VictoryCelebrationModal never overlaps');
        store.clearTokenCelebration();
        store.patch({ matchOver: false, winner: null });
    }

    // Test 29: Daily Missions, Midnight Reset, Streak Continuity vs Missed Day, Chest Claim & Streak Gem Unlocks
    {
        const day1Noon = new Date(2026, 10, 10, 12, 0, 0, 0).getTime();
        const day2Noon = new Date(2026, 10, 11, 12, 0, 0, 0).getTime();
        const day4Noon = new Date(2026, 10, 13, 12, 0, 0, 0).getTime();

        resetProgressionForTest(day1Noon);
        const init = getProgression();
        assert(
            init.dailyMissions.dateKey === getLocalDateKey(day1Noon) &&
                init.dailyMissions.tasks.length === 3 &&
                init.dailyMissions.claimedAll === false &&
                init.dailyStreak.count === 0 &&
                init.dailyStreak.streakCurrency === 0,
            'Daily missions initialize with 3 tasks for local dateKey and 0 streak/gems',
        );
        assert(
            getMsUntilLocalMidnight(new Date(2026, 10, 10, 23, 59, 0, 0).getTime()) === 60000,
            'getMsUntilLocalMidnight accurately computes remaining ms to local midnight',
        );

        // Cannot claim before completing all 3 tasks
        const earlyClaim = claimDailyMissionChest(day1Noon);
        assert(!earlyClaim.ok && earlyClaim.incomplete === true, 'Cannot claim Daily Chest before all 3 tasks finish');

        // Duplicate matchKey resync protection
        const m1 = recordMissionMatchCompleted({ matchKey: 'online:RM99:1001', won: true, now: day1Noon });
        const m1Dup = recordMissionMatchCompleted({ matchKey: 'online:RM99:1001', won: true, now: day1Noon });
        assert(m1 === true && m1Dup === false, 'recordMissionMatchCompleted ignores duplicate online resync matchKey');

        // Complete any remaining Day 1 tasks
        recordMissionMatchCompleted({ matchKey: 'online:RM99:1002', won: false, now: day1Noon });
        recordMissionEvent('capture', 2, day1Noon);
        recordMissionEvent('lucky7', 1, day1Noon);
        recordMissionEvent('center_home', 1, day1Noon);

        const afterEvents = getProgression();
        assert(
            areAllDailyMissionsComplete(afterEvents.dailyMissions) &&
                afterEvents.dailyMissions.tasks.every((t) => t.progress === t.target),
            'Gameplay events advance and cap all 3 daily mission tasks at target cleanly',
        );

        // Claim Day 1 chest -> streak becomes 1, Streak Gems awarded, bonusProgress advances
        const claim1 = claimDailyMissionChest(day1Noon);
        assert(
            claim1.ok &&
                claim1.streakCount === 1 &&
                claim1.gemsAwarded > 50 &&
                getProgression().dailyStreak.streakCurrency === claim1.gemsAwarded &&
                getProgression().bonusProgress === 1,
            'Claiming Day 1 chest sets streak = 1, awards Streak Gems, and advances bonusProgress',
        );

        const doubleClaim = claimDailyMissionChest(day1Noon);
        assert(!doubleClaim.ok && doubleClaim.alreadyClaimed === true, 'Cannot claim Daily Chest twice on the same day');

        // Midnight rollover to Day 2 resets tasks cleanly while keeping streak & currency
        const rolledDay2 = ensureDailyMissionsCurrent(day2Noon);
        assert(
            rolledDay2.dailyMissions.dateKey === getLocalDateKey(day2Noon) &&
                rolledDay2.dailyMissions.claimedAll === false &&
                rolledDay2.dailyMissions.tasks.every((t) => t.progress === 0) &&
                getEffectiveStreakCount(day2Noon) === 1,
            'Midnight rollover resets 3 daily tasks for Day 2 while preserving yesterday active streak',
        );

        // Complete & claim Day 2 -> consecutive streak increments to 2
        recordMissionMatchCompleted({ matchKey: 'local:d2:1', won: true, now: day2Noon });
        recordMissionMatchCompleted({ matchKey: 'local:d2:2', won: false, now: day2Noon });
        recordMissionEvent('capture', 2, day2Noon);
        recordMissionEvent('lucky7', 1, day2Noon);
        recordMissionEvent('center_home', 1, day2Noon);
        const claim2 = claimDailyMissionChest(day2Noon);
        assert(
            claim2.ok && claim2.streakCount === 2 && getProgression().dailyStreak.streakCurrency > claim1.gemsAwarded,
            'Completing consecutive Day 2 increments dailyStreak.count to 2 and accumulates Streak Gems',
        );

        // Skipping Day 3 and moving to Day 4 breaks effective streak -> claiming resets streak to 1 while preserving Gems
        ensureDailyMissionsCurrent(day4Noon);
        assert(getEffectiveStreakCount(day4Noon) === 0, 'Skipping a calendar day resets getEffectiveStreakCount to 0');
        recordMissionMatchCompleted({ matchKey: 'local:d4:1', won: true, now: day4Noon });
        recordMissionMatchCompleted({ matchKey: 'local:d4:2', won: false, now: day4Noon });
        recordMissionEvent('capture', 2, day4Noon);
        recordMissionEvent('lucky7', 1, day4Noon);
        recordMissionEvent('center_home', 1, day4Noon);
        const prevGems = getProgression().dailyStreak.streakCurrency;
        const claim4 = claimDailyMissionChest(day4Noon);
        assert(
            claim4.ok &&
                claim4.streakCount === 1 &&
                getProgression().dailyStreak.streakCurrency > prevGems &&
                claim4.bonusUnlockedReward !== null,
            'Completing missions after a skipped day resets streak to 1, keeps Gems, and triggers 3/3 Bonus Unlock',
        );

        // Spend Streak Gems to directly unlock a locked Marvel Hero
        const spideyCost = getUnlockGemCost('token', 'hero_spidey');
        assert(!isTokenUnlocked('hero_spidey'), 'hero_spidey starts locked before Gem unlock');
        const gemUnlock = unlockWithStreakCurrency('token', 'hero_spidey');
        assert(
            gemUnlock.ok &&
                gemUnlock.cost === spideyCost &&
                isTokenUnlocked('hero_spidey') &&
                getProgression().dailyStreak.streakCurrency === claim4.streakCurrency - spideyCost,
            'unlockWithStreakCurrency deducts Streak Gems and unlocks locked catalog item immediately',
        );

        // Persisted JSON check in safeStorage
        const storedRaw = safeStorage.getItem('ludo-dethroned-progression-v1');
        assert(
            typeof storedRaw === 'string' &&
                storedRaw.includes('dailyMissions') &&
                storedRaw.includes('dailyStreak') &&
                storedRaw.includes('hero_spidey'),
            'Progression state persists dailyMissions, dailyStreak, and Gem unlocks in safeStorage',
        );

        // Reset to 0 Gems and verify insufficient Gems rejection
        resetProgressionForTest(day4Noon);
        const failHeroMix = unlockWithStreakCurrency('token', 'hero_mix');
        assert(
            !failHeroMix.ok && (failHeroMix.reason || '').includes('Need'),
            'Insufficient Streak Gems returns helpful shortage message',
        );
        resetProgressionForTest();
    }

    // Test 30: Cosmic Guardian 3D-Cinematic WebGL Shader Celebration, Camera Shake & Headless Fallback
    {
        const indices = MARVEL_HERO_KINDS.map((k) => getMarvelHeroShaderIndex(k));
        assert(
            new Set(indices).size === 10 && indices[0] === 0 && indices[9] === 9,
            'getMarvelHeroShaderIndex maps all 10 Cosmic Guardians to unique indices 0..9',
        );

        for (const uniform of ['u_time', 'u_resolution', 'u_heroIdx', 'u_seatColor', 'u_heroColor', 'u_impact', 'u_shake']) {
            assert(
                MARVEL_VFX_FRAGMENT_SHADER.includes(uniform),
                `MARVEL_VFX_FRAGMENT_SHADER declares uniform ${uniform}`,
            );
        }
        assert(
            MARVEL_VFX_VERTEX_SHADER.includes('a_pos') &&
                MARVEL_VFX_FRAGMENT_SHADER.includes('voronoiEdge') &&
                MARVEL_VFX_FRAGMENT_SHADER.includes('hid == 0') &&
                MARVEL_VFX_FRAGMENT_SHADER.includes('hid == 2') &&
                MARVEL_VFX_FRAGMENT_SHADER.includes('hid == 3'),
            'GLSL shaders include procedural Voronoi crater fissures, lightning arc bolts, and plasma flare branches',
        );

        const hulkSlam = computeMarvelVictoryCameraShake('hero_hulk', 0.05, false);
        const thorStrike = computeMarvelVictoryCameraShake('hero_thor', 0.05, false);
        const hulkReduced = computeMarvelVictoryCameraShake('hero_hulk', 0.05, true);
        assert(
            Math.hypot(hulkSlam.x, hulkSlam.y) > 4 && hulkSlam.impactPulse > 0.7,
            'Jade Colossus seismic slam generates intense screen shake and impactPulse',
        );
        assert(
            Math.hypot(thorStrike.x, thorStrike.y) > 2 && thorStrike.impactPulse > 0.6,
            'Storm Titan strike generates lightning thunderclap screen shake',
        );
        assert(
            hulkReduced.x === 0 && hulkReduced.y === 0 && hulkReduced.rotDeg === 0,
            'reducedMotion disables camera shake displacement',
        );

        let fallbackFillOps = 0;
        const fake2dCtx = {
            setTransform() {},
            clearRect() {},
            save() {},
            restore() {},
            fillRect() { fallbackFillOps++; },
            createRadialGradient() { return { addColorStop() {} }; },
            globalAlpha: 1,
            fillStyle: '',
        };
        const fakeCanvas = {
            width: 800,
            height: 600,
            clientWidth: 800,
            clientHeight: 600,
            getContext(kind: string) {
                return kind === '2d' ? fake2dCtx : null;
            },
        } as unknown as HTMLCanvasElement;

        const vfxCtrl = createMarvelVfxRenderer(fakeCanvas);
        assert(vfxCtrl.backend === 'canvas2d', 'createMarvelVfxRenderer falls back cleanly to canvas2d when WebGL is unavailable');
        vfxCtrl.resize(1280, 720, 2);
        for (const hero of MARVEL_HERO_KINDS) {
            const shake = vfxCtrl.render(0.42, hero, 0xe53935, getMarvelHeroAccent(hero), false);
            assert(typeof shake.impactPulse === 'number' && shake.impactPulse >= 0, `createMarvelVfxRenderer renders ${hero} cleanly`);
        }
        assert(fallbackFillOps >= 10, 'Fallback renderer paints radial Cosmic Guardian aura backdrop for all 10 guardians');
        vfxCtrl.destroy();
    }

    // Test 30B: Family-Safe Moderation (Default Transparent Whispers, Server Block & Report)
    {
        const hostTok = 'tok_mod_host_1234567890123456';
        const guestTok = 'tok_mod_guest_123456789012345';
        const cr = roomManager.createRoom(hostTok, 'ModHost', '👑', 'sock_mh', 90, 4, '10.40.0.1');
        assert(cr.ok && !!cr.roomCode, 'Created room for moderation test');
        const mRoom = roomManager.getRoom(cr.roomCode!)!;
        assert(mRoom.secretWhispers === false, 'New multiplayer rooms default to Transparent whisper mode (secretWhispers === false)');

        const jr = roomManager.joinRoom(cr.roomCode!, guestTok, 'ModGuest', '🦁', 'sock_mg', '10.40.0.2');
        assert(jr.ok && jr.playerIndex === 1, 'Guest joined seat 1 for block/report test');

        const blk = roomManager.setSeatBlocked(cr.roomCode!, hostTok, 'sock_mh', 1, true);
        assert(
            blk.ok &&
                blk.blocked === true &&
                roomManager.isSeatBlockedBy(mRoom, 0, 1) === true &&
                roomManager.isSeatBlockedBetween(mRoom, 0, 1) === true,
            'roomManager.setSeatBlocked isolates blocked seats bilaterally',
        );

        const rep = roomManager.submitPlayerReport(cr.roomCode!, hostTok, 'sock_mh', 1, 'Abusive Voice / Audio', 'Loud yelling');
        assert(
            rep.ok && !!rep.reportId && mRoom.moderationReports.length === 1 && mRoom.moderationReports[0].targetSeat === 1,
            'roomManager.submitPlayerReport records family-safe moderation report',
        );
    }

    // Test 31: Full-Roll Total Entry Rule (Lone Runner, Final Winning Entry, Dead Remaining Die) & Final Outside Runner Combined Sprint
    {
        const active4 = [true, true, true, true];

        // 31A: 3 tokens in colored path/home ([50, 55, 56, 56]), 4th outside token 6 steps from Gul (50) with [6, 4] or [6, 2]
        // Single 6 MUST be blocked (other die 4/2 unspendable & overshoots total 10/8) -> 0 legal moves, turn passes
        for (const roll of [
            [6, 4],
            [6, 2],
        ] as [number, number][]) {
            const b = newTokens();
            b[0] = [50, 55, HOME, HOME];
            assert(getFinalOutsideRunnerIdx(b, 0) === 0, `getFinalOutsideRunnerIdx returns 0 for [${b[0].join(',')}]`);
            const moves = getLegalMoves(b, 0, roll, [false, false], active4);
            assert(
                moves.length === 0 && !canAnyPawnMove(b, 0, roll, [false, false], active4),
                `[${roll[0]},${roll[1]}] with [50,55,56,56] blocks single-die win leaving remaining die unspent`,
            );
            assert(
                !canMovePawn(b, 0, 0, roll, [false, false], active4, 0),
                `canMovePawn blocks single die ${roll[0]} on final outside runner 0`,
            );
        }

        // 31B: Inner token spends the smaller die first -> THEN remaining 6 wins cleanly!
        // [50, 52, 56, 56] + [6, 4]: tok 0 single 6 & 4 blocked; tok 1 (52 + 4 -> 56) legal first; then tok 0 (50 + 6 -> 56) wins!
        {
            const b = newTokens();
            b[0] = [50, 52, HOME, HOME];
            const roll: [number, number] = [6, 4];
            const mBefore = legalMovesForTurn(b, 0, roll, [false, false], active4);
            assert(
                !mBefore.some((m) => m.tok === 0),
                '[50,52,56,56] + [6,4] blocks outside tok 0 from entering colored stretch/Gul with single die',
            );
            assert(
                mBefore.length === 1 && mBefore[0].tok === 1 && mBefore[0].die === 1 && mBefore[0].to === HOME,
                '[50,52,56,56] + [6,4] allows inner tok 1 (52 + 4 -> 56) first so die 6 remains usable by tok 0',
            );

            // Simulate playing inner tok 1 -> 56
            b[0][1] = HOME;
            const mAfter = legalMovesForTurn(b, 0, roll, [false, true], active4);
            assert(
                mAfter.length === 1 && mAfter[0].tok === 0 && mAfter[0].die === 0 && mAfter[0].to === HOME,
                'After inner tok 1 spends 4, outside tok 0 legally spends remaining 6 to reach Centre Home and win',
            );
        }

        // Same inner-first sequence for [50, 54, 56, 56] + [6, 2]
        {
            const b = newTokens();
            b[0] = [50, 54, HOME, HOME];
            const roll: [number, number] = [6, 2];
            const mBefore = legalMovesForTurn(b, 0, roll, [false, false], active4);
            assert(
                !mBefore.some((m) => m.tok === 0) &&
                    mBefore.some((m) => m.tok === 1 && m.die === 1 && m.to === HOME),
                '[50,54,56,56] + [6,2] blocks tok 0 single 6/2 and requires inner tok 1 (54 + 2 -> 56) first',
            );
        }

        // 31C: Final outside runner CAN enter colored path / Gul via full 'combined' sprint ([6, 4] = 10 or [6, 2] = 8)
        for (const scenario of [
            { startPos: 46, roll: [6, 4] as [number, number], expectedCombinedTo: HOME, blockedSingleDie: 0 }, // 46+6=52 blocked
            { startPos: 48, roll: [6, 2] as [number, number], expectedCombinedTo: HOME, blockedSingleDie: 0 }, // 48+6=54 blocked
            { startPos: 45, roll: [6, 4] as [number, number], expectedCombinedTo: 55, blockedSingleDie: 0 },   // 45+6=51 blocked
        ]) {
            const b = newTokens();
            b[0] = [scenario.startPos, 53, 55, HOME];
            assert(getFinalOutsideRunnerIdx(b, 0) === 0, `getFinalOutsideRunnerIdx identifies tok 0 at ${scenario.startPos}`);
            const moves = legalMovesForTurn(b, 0, scenario.roll, [false, false], active4);
            assert(
                !moves.some((m) => m.tok === 0 && m.die === scenario.blockedSingleDie),
                `At ${scenario.startPos} with [${scenario.roll.join(',')}], single die ${scenario.roll[0]} premature win is blocked`,
            );
            const comb = moves.find((m) => m.tok === 0 && m.die === 2 && m.combined);
            assert(
                !!comb && comb.to === scenario.expectedCombinedTo && comb.value === scenario.roll[0] + scenario.roll[1],
                `Final outside runner at ${scenario.startPos} with [${scenario.roll.join(',')}] supports combined sprint to ${scenario.expectedCombinedTo}`,
            );

            // Single-tap NEVER resolves combined; Double-tap (findCombinedSprintMove) + AI pick + Gul prompt exclusion
            const tapMove = resolvePawnTapMove(b, 0, 0, moves, 1, false, scenario.roll, [false, false]);
            assert(
                !tapMove || (tapMove.die !== 2 && !tapMove.combined),
                `resolvePawnTapMove NEVER executes combined sprint on single tap (${scenario.startPos})`,
            );
            const doubleTapMove = findCombinedSprintMove(b, 0, 0, scenario.roll, [false, false], active4);
            assert(
                !!doubleTapMove && doubleTapMove.die === 2 && doubleTapMove.to === scenario.expectedCombinedTo,
                `findCombinedSprintMove cleanly resolves final outside runner double-tap to combined sprint (${scenario.startPos} -> ${scenario.expectedCombinedTo})`,
            );
            const aiChoice = pickBestAIMove(b, 0, moves, active4, scenario.roll, [false, false]);
            assert(
                aiChoice.move.tok === 0 && aiChoice.move.die === 2 && aiChoice.move.to === scenario.expectedCombinedTo,
                `pickBestAIMove selects combined winning sprint (${scenario.startPos} -> ${scenario.expectedCombinedTo})`,
            );
            assert(
                shouldPromptGulChoice(b, 0, comb!.value, comb!.die, scenario.roll, b, 0) === false,
                'shouldPromptGulChoice remains false for final outside runner when other inner tokens are active in colored stretch',
            );
        }

        // 31D: Dead remaining die on multi-token boards
        {
            // [53, 54, -1, -1] + [3, 5]: single 3->56 leaves 5 completely unspendable -> blocked!
            const deadGul = newTokens();
            deadGul[0] = [53, 54, IN_BASE, IN_BASE];
            const deadGulMoves = legalMovesForTurn(deadGul, 0, [3, 5], [false, false], active4);
            assert(
                !deadGulMoves.some((m) => m.tok === 0 && m.die === 0 && m.to === HOME),
                '[53,54,-1,-1] + [3,5] blocks 53 -> 56 on single 3 when remaining 5 is dead',
            );

            // [50, 55, -1, -1] + [4, 3]: single 4->54 and 3->53 both leave remaining die dead -> 0 moves!
            const deadEnter = newTokens();
            deadEnter[0] = [50, 55, IN_BASE, IN_BASE];
            assert(
                legalMovesForTurn(deadEnter, 0, [4, 3], [false, false], active4).length === 0,
                '[50,55,-1,-1] + [4,3] blocks colored-path entry when remaining die cannot be spent by any token',
            );

            // [48, 55, -1, -1] + [4, 3]: tok 0 (48 -> 52) leaves 3 spendable by tok 0 (52 -> 55), so NOT dead!
            const liveEnter = newTokens();
            liveEnter[0] = [48, 55, IN_BASE, IN_BASE];
            assert(
                legalMovesForTurn(liveEnter, 0, [4, 3], [false, false], active4).some((m) => m.tok === 0 && m.die === 0 && m.to === 52),
                '[48,55,-1,-1] + [4,3] allows 48 -> 52 because remaining die 3 stays usable (52 -> 55)',
            );
        }

        // 31E: Authoritative Server Validation matches client rules for [6,4] & [6,2] winning entry
        {
            const srvRes = roomManager.createRoom('tok_final_win_guard_1234567890', 'WinGuard', '👑', 'sock_wg', 90, 4, '10.30.0.11');
            assert(srvRes.ok && !!srvRes.roomCode, `Created room for final winning entry server test (${srvRes.error || 'ok'})`);
            roomManager.startGame(srvRes.roomCode!, 'tok_final_win_guard_1234567890');
            const wgRoom = roomManager.getRoom(srvRes.roomCode!)!;
            wgRoom.phase = 'playing';
            wgRoom.currentTurn = 0;

            // Reject single-die 6 win when [50, 55, 56, 56] rolls [6, 4]
            wgRoom.tokens = newTokens();
            wgRoom.tokens[0] = [50, 55, HOME, HOME];
            wgRoom.dice = [6, 4];
            wgRoom.diceUsed = [false, false];
            const badWin = roomManager.movePawn(wgRoom.code, 'tok_final_win_guard_1234567890', 0, 0, 'gul');
            assert(!badWin.ok && badWin.error === 'Illegal move', 'Server rejects single-die 6 win leaving die 4 unspent');
            assert(wgRoom.tokens[0][0] === 50 && !hasWon(wgRoom.tokens, 0), 'Match does NOT end on blocked single-die win');

            // Accept inner token (52 + 2 -> 54) then final outside runner (50 + 6 -> 56) win for [6, 2]
            wgRoom.tokens[0] = [50, 52, HOME, HOME];
            wgRoom.dice = [6, 2];
            wgRoom.diceUsed = [false, false];
            const badWin62 = roomManager.movePawn(wgRoom.code, 'tok_final_win_guard_1234567890', 0, 0, 'gul');
            assert(!badWin62.ok, 'Server rejects single-die 6 win with [6,2] while both dice are unused');
            const innerFirst = roomManager.movePawn(wgRoom.code, 'tok_final_win_guard_1234567890', 1, 1, 'gul');
            assert(innerFirst.ok && wgRoom.tokens[0][1] === 54, 'Server allows inner token to spend 2 first');
            const finalSix = roomManager.movePawn(wgRoom.code, 'tok_final_win_guard_1234567890', 0, 0, 'gul');
            assert(finalSix.ok && wgRoom.tokens[0][0] === HOME && hasWon(wgRoom.tokens, 0), 'Server allows outside token to finish on remaining 6 and win');

            // Accept combined sprint for final outside runner [46, 53, 55, 56] with [6, 4]
            const srvRes2 = roomManager.createRoom('tok_final_comb_guard_123456789', 'CombWin', '👑', 'sock_cw', 90, 4, '10.30.0.1');
            roomManager.startGame(srvRes2.roomCode!, 'tok_final_comb_guard_123456789');
            const cwRoom = roomManager.getRoom(srvRes2.roomCode!)!;
            cwRoom.phase = 'playing';
            cwRoom.currentTurn = 0;
            cwRoom.tokens = newTokens();
            cwRoom.tokens[0] = [46, 53, 55, HOME];
            cwRoom.dice = [6, 4];
            cwRoom.diceUsed = [false, false];
            const badPremature = roomManager.movePawn(cwRoom.code, 'tok_final_comb_guard_123456789', 0, 0, 'gul');
            assert(!badPremature.ok, 'Server rejects premature single-die 6 (46 -> 52) leaving die 4 unspent');
            const okCombinedWin = roomManager.movePawn(cwRoom.code, 'tok_final_comb_guard_123456789', 'combined', 0, 'gul');
            assert(okCombinedWin.ok && cwRoom.tokens[0][0] === HOME && hasWon(cwRoom.tokens, 0), "Server accepts 'combined' 10-step sprint to win cleanly");
        }
    }

    // ============================================================================
    // Test 32: Strict Full-Total Rule for Lone Active Token Inside Coloured Path
    // ============================================================================
    {
        console.log('Running Test 32: Strict Full-Total Lone-Token Inside Coloured Path...');
        const active4: [boolean, boolean, boolean, boolean] = [true, true, true, true];

        // 32A: Blue [52, HOME, IN_BASE, IN_BASE] with [2, 3] -> 1 active token needs 4 to reach HOME; 2 or 3 alone leaves the other die dead -> 0 moves!
        {
            const blueOnly52 = newTokens();
            blueOnly52[3] = [52, HOME, IN_BASE, IN_BASE];
            const moves52 = legalMovesForTurn(blueOnly52, 3, [2, 3], [false, false], active4);
            assert(
                moves52.length === 0,
                `Lone token at 52 with [2,3] must return 0 legal moves (cannot spend both dice), got ${moves52.length}`,
            );

            // Same board at 53 with [2, 3] -> needs 3; die 2 alone leaves die 3 unspendable, die 3->56 leaves die 2 unspendable -> 0 moves!
            const blueOnly53 = newTokens();
            blueOnly53[3] = [53, HOME, IN_BASE, IN_BASE];
            const moves53 = legalMovesForTurn(blueOnly53, 3, [2, 3], [false, false], active4);
            assert(
                moves53.length === 0,
                `Lone token at 53 with [2,3] must return 0 legal moves, got ${moves53.length}`,
            );

            // Contrast: If [6, 3] is rolled at 52, Base token CAN deploy on 6 AND 52+3=55 OR 52->55 + 6 deploys -> legal!
            const moves63 = legalMovesForTurn(blueOnly52, 3, [6, 3], [false, false], active4);
            assert(
                moves63.some((m) => m.tok === 2 && m.die === 0 && m.value === 6) &&
                    moves63.some((m) => m.tok === 0 && m.die === 1 && m.to === 55),
                'Lone token at 52 with [6,3] allows base deploy (6) and inner advance (3) since both dice stay playable',
            );

            // Contrast: Lone token at 51 (needs 5) with [2, 3] CAN move 2 (51->53) then 3 (53->56) OR combined 5 (51->56)
            const blueOnly51 = newTokens();
            blueOnly51[3] = [51, HOME, IN_BASE, IN_BASE];
            const moves51 = legalMovesForTurn(blueOnly51, 3, [2, 3], [false, false], active4);
            assert(
                moves51.some((m) => m.tok === 0 && m.die === 0 && m.to === 53) &&
                    moves51.some((m) => m.tok === 0 && m.die === 1 && m.to === 54) &&
                    moves51.some((m) => m.tok === 0 && m.die === 2 && m.combined && m.to === HOME),
                'Lone token at 51 with [2,3] allows moves because total 5 reaches HOME exactly',
            );

            // Contrast: Multi-token [53, 10, IN_BASE, IN_BASE] with [2, 3] still allows single-die moves because second active token can spend the other die
            const twoTokens = newTokens();
            twoTokens[3] = [53, 10, IN_BASE, IN_BASE];
            const multiMoves = legalMovesForTurn(twoTokens, 3, [2, 3], [false, false], active4);
            assert(
                multiMoves.some((m) => m.tok === 0 && m.die === 1 && m.to === HOME) &&
                    multiMoves.some((m) => m.tok === 1 && m.die === 0 && m.to === 12),
                'Multi-token [53,10,-1,-1] with [2,3] remains legal since both dice can be spent across tokens',
            );
        }

        // 32B: Server RoomManager parity check for Blue lone token inside coloured path
        {
            const srvStrict = roomManager.createRoom('tok_strict_lone_colored_12345', 'StrictLone', '👑', 'sock_sl', 90, 4, '10.30.0.15');
            assert(srvStrict.ok && !!srvStrict.roomCode, `Created room for strict lone token test (${srvStrict.error || 'ok'})`);
            roomManager.startGame(srvStrict.roomCode!, 'tok_strict_lone_colored_12345');
            const slRoom = roomManager.getRoom(srvStrict.roomCode!)!;
            slRoom.phase = 'playing';
            slRoom.currentTurn = 0;
            slRoom.tokens = newTokens();
            slRoom.tokens[0] = [52, HOME, IN_BASE, IN_BASE];
            slRoom.dice = [2, 3];
            slRoom.diceUsed = [false, false];
            const illegalSingle2 = roomManager.movePawn(slRoom.code, 'tok_strict_lone_colored_12345', 0, 0, 'gul');
            assert(
                !illegalSingle2.ok && illegalSingle2.error === 'Illegal move',
                'Server rejects single-die 2 move on lone token at 52 with [2,3]',
            );
        }
    }

    // ============================================================================
    // Test 33: Device-Only Per-User Adaptive AI Learning & Safe Delete Guard
    // ============================================================================
    {
        console.log('Running Test 33: Device-Only Adaptive AI Learning & Safe Delete Confirmation...');
        resetAdaptiveAiForTest();

        // 33A: Safe JSON parsing handles corrupt strings, out-of-range values, and invalid wishes cleanly
        {
            const corrupt = parseAdaptiveAiProfile('{not valid json!!!');
            assert(
                corrupt.version === 1 && corrupt.skillLevel === 20 && corrupt.gamesPlayed === 0,
                'Corrupt AI profile JSON falls back cleanly to safe defaults',
            );
            const clamped = parseAdaptiveAiProfile(
                JSON.stringify({
                    version: 1,
                    skillLevel: 999,
                    aggression: -5,
                    riskTolerance: 4.2,
                    captureRate: 'NaN',
                    safePlayRate: 0.72,
                    wishHabits: { usesCount: 3, avgSum: 9, highRollBias: 0.8, lastPair: [6, 6] },
                    gamesPlayed: 5,
                    winsAgainstAi: 2,
                }),
            );
            assert(
                clamped.skillLevel === 100 &&
                    clamped.aggression === 0 &&
                    clamped.riskTolerance === 1 &&
                    clamped.wishHabits.lastPair === null,
                'Out-of-range profile fields and [6,6] wish are sanitized cleanly',
            );
        }

        // 33B: Profile adapts gradually from human moves, Lucky Wish choices, and match outcomes
        {
            const initial = loadAdaptiveAiProfile();
            assert(initial.skillLevel === 20 && initial.gamesPlayed === 0, 'Fresh default profile starts at skillLevel 20');

            for (let i = 0; i < 6; i++) {
                recordAdaptiveHumanMove({
                    capturesCount: i % 2 === 0 ? 1 : 0,
                    landedOnSafeOrStack: i % 2 === 1,
                    wasExposed: false,
                });
            }
            recordAdaptiveWishChoice([6, 4]);
            recordAdaptiveWishChoice([6, 6]); // ignored invalid double-6
            const afterMatch = recordAdaptiveMatchOutcome({
                humanWon: true,
                humanCaptures: 4,
                aiCaptures: 1,
                againstAi: true,
            });
            assert(
                afterMatch.totalHumanMoves === 6 &&
                    afterMatch.totalHumanCaptures === 3 &&
                    afterMatch.wishHabits.usesCount === 1 &&
                    afterMatch.wishHabits.lastPair?.[0] === 6 &&
                    afterMatch.wishHabits.lastPair?.[1] === 4 &&
                    afterMatch.gamesPlayed === 1 &&
                    afterMatch.winsAgainstAi === 1 &&
                    afterMatch.skillLevel > 20,
                'Adaptive AI profile records moves, wishes, captures, and wins accurately',
            );

            const tuning = getAdaptiveAiTuning(afterMatch);
            assert(
                tuning.skillFactor >= -0.05 &&
                    tuning.skillFactor <= 0.25 &&
                    tuning.noiseScale >= 2.5 &&
                    tuning.noiseScale <= 6.0,
                'Adaptive AI tuning stays strictly bounded and fair',
            );

            const summary = getAiAdaptationSummary(afterMatch);
            assert(summary.level >= 1 && summary.level <= 10 && summary.gamesPlayed === 1, 'Adaptation summary formats valid level/tier');

            // Local scoring accepts adaptiveTuning without crashing or altering legality
            const b = newTokens();
            b[0] = [10, 20, IN_BASE, IN_BASE];
            const mvs = legalMovesForTurn(b, 0, [5, 2], [false, false], [true, true, true, true]);
            const picked = pickBestAIMove(b, 0, mvs, [true, true, true, true], [5, 2], [false, false], null, 0, {
                adaptiveTuning: tuning,
            });
            assert(!!picked.move, 'pickBestAIMove works seamlessly with adaptiveTuning');
        }

        // 33C: Safe Clear Confirmation — NO keeps ludo_ai_trained_profile_v1 intact while clearing non-AI storage; YES resets it
        {
            safeStorage.setItem(MATCH_HISTORY_STORAGE_KEY, JSON.stringify([]));
            safeStorage.setItem('ludo_player_name', 'Tester');
            const skillBeforeNo = loadAdaptiveAiProfile().skillLevel;

            const keepRes = clearDeviceStorageSafely({ deleteAiProfile: false });
            assert(
                keepRes.aiProfilePreserved &&
                    !keepRes.aiProfileReset &&
                    safeStorage.getItem('ludo_player_name') === null &&
                    safeStorage.getItem(AI_PROFILE_STORAGE_KEY) !== null &&
                    safeStorage.getItem(AI_PROFILE_MARKER_KEY) !== null &&
                    loadAdaptiveAiProfile().skillLevel === skillBeforeNo,
                'Choosing NO clears other storage keys while preserving ludo_ai_trained_profile_v1 and trained skill',
            );

            const wipeRes = clearDeviceStorageSafely({ deleteAiProfile: true });
            const freshDefault = createDefaultAiProfile();
            assert(
                wipeRes.aiProfileReset &&
                    !wipeRes.aiProfilePreserved &&
                    wipeRes.profile.gamesPlayed === 0 &&
                    wipeRes.profile.skillLevel === freshDefault.skillLevel &&
                    safeStorage.getItem(AI_PROFILE_STORAGE_KEY) !== null,
                'Choosing YES resets AI trained profile and re-initializes fresh default profile safely',
            );
        }

        // 33D: Verify zero Supabase or backend imports/calls exist in executable aiAdaptiveProfile.ts code
        {
            const rawAiSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'state', 'aiAdaptiveProfile.ts'), 'utf8');
            const codeOnly = rawAiSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
            assert(
                !/supabase|fetch\s*\(|socket\.io|XMLHttpRequest/i.test(codeOnly),
                'aiAdaptiveProfile.ts is 100% device-only with zero Supabase or network calls',
            );
        }
    }

    // Test 34: New Compulsory-Capture Quota Rules (Automated Tests a through h)
    {
        const active = [true, true, true, true];

        // a) die 6 hits token A, die 5 hits token B: required = 2; capturing both is required (capturing only A and skipping B penalizes tok 1; capturing none penalises both).
        {
            const bA = newTokens();
            bA[0] = [4, 15, IN_BASE, IN_BASE]; // tok 0 +6 -> 10 (hits P1[0]), tok 1 +5 -> 20 (hits P2[0])
            bA[1][0] = (10 - 13 + 52) % 52;
            bA[2][0] = (20 - 26 + 52) % 52;
            const obA = evaluateCaptureObligation(bA, 0, [6, 5], active);
            assert(
                obA.capturableTokens === 2 &&
                    obA.required === 2 &&
                    checkTwoSequentialSingleDieCaptures(bA, 0, [6, 5], active) === true,
                'Quota Test (a): die 6 hits A, die 5 hits B -> capturableTokens=2, required=2',
            );

            // End-to-end server room: capturing BOTH A and B incurs 0 penalty
            const hostA = 'tok_quota_test_a_1234567890123456';
            const resA = roomManager.createRoom(hostA, 'QuotaA', '👑', 'sock_qa', 90, 4, '10.0.1.1');
            assert(resA.ok && !!resA.roomCode, 'Quota Test (a): room created');
            roomManager.startGame(resA.roomCode!, hostA);
            const roomA = roomManager.getRoom(resA.roomCode!)!;
            roomA.currentTurn = 0;
            roomA.tokens = bA.map((r) => r.slice());
            roomA.initialTurnTokens = bA.map((r) => r.slice());
            roomA.dice = [6, 5];
            roomA.diceUsed = [false, false];
            roomA.capturesTakenThisTurn = 0;
            roomA.tokensCapturedThisTurn = [];
            roomA.pendingSecondCaptureTokens = [];
            roomA.turnMovedToSquare = {};
            roomA.penalties = [0, 0, 0, 0];
            roomA.turnObligation = evaluateCaptureObligation(roomA.tokens, 0, roomA.dice, active);
            roomA.capturePromise = roomA.turnObligation.required;

            const capBoth1 = roomManager.movePawn(roomA.code, hostA, 0, 0, 'gul', false);
            const capBoth2 = roomManager.movePawn(roomA.code, hostA, 1, 1, 'gul', false);
            assert(
                capBoth1.ok &&
                    capBoth2.ok &&
                    roomA.capturesTakenThisTurn === 2 &&
                    roomA.penalties[0] === 0 &&
                    roomA.tokens[0][0] === 10 &&
                    roomA.tokens[0][1] === 20,
                'Quota Test (a): capturing BOTH A and B incurs 0 penalties',
            );

            // End-to-end server room: capturing one (A) and skipping B penalizes ONLY tok 1 (tok 0 stays at 10)
            roomA.currentTurn = 0;
            roomA.tokens = bA.map((r) => r.slice());
            roomA.initialTurnTokens = bA.map((r) => r.slice());
            roomA.dice = [6, 5];
            roomA.diceUsed = [false, false];
            roomA.capturesTakenThisTurn = 0;
            roomA.tokensCapturedThisTurn = [];
            roomA.pendingSecondCaptureTokens = [];
            roomA.turnMovedToSquare = {};
            roomA.penalties = [0, 0, 0, 0];
            roomA.turnObligation = evaluateCaptureObligation(roomA.tokens, 0, roomA.dice, active);
            roomA.capturePromise = roomA.turnObligation.required;

            const capARes = roomManager.movePawn(roomA.code, hostA, 0, 0, 'gul', false);
            assert(
                capARes.ok &&
                    roomA.capturesTakenThisTurn === 1 &&
                    roomA.turnObligation?.required === 2 &&
                    roomA.pendingSecondCaptureTokens?.length === 1 &&
                    roomA.pendingSecondCaptureTokens?.[0] === 1,
                'Quota Test (a): capturing A with die 6 keeps required=2 and tracks pending 2nd capture tok 1',
            );
            // Move tok 0 (+5 -> 15) instead of tok 1 capturing B -> tok 1 penalized to base!
            const skipBRes = roomManager.movePawn(roomA.code, hostA, 1, 0, 'gul', false);
            assert(
                skipBRes.ok &&
                    roomA.penalties[0] === 1 &&
                    roomA.tokens[0][0] === 15 &&
                    roomA.tokens[0][1] === IN_BASE,
                'Quota Test (a): capturing A and skipping B penalizes tok 1 back to base while tok 0 stays on board',
            );

            // Capturing none penalises each candidate (both go back to base)
            roomA.currentTurn = 0;
            roomA.tokens = [
                [4, 15, 25, IN_BASE],
                [(10 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [(20 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            roomA.initialTurnTokens = roomA.tokens.map((r) => r.slice());
            roomA.dice = [6, 5];
            roomA.diceUsed = [false, false];
            roomA.capturesTakenThisTurn = 0;
            roomA.tokensCapturedThisTurn = [];
            roomA.turnMovedToSquare = {};
            roomA.penalties = [0, 0, 0, 0];
            roomA.turnObligation = evaluateCaptureObligation(roomA.tokens, 0, roomA.dice, active);
            roomA.capturePromise = roomA.turnObligation.required;
            const miss1 = roomManager.movePawn(roomA.code, hostA, 0, 2, 'gul', false);
            const miss2 = roomManager.movePawn(roomA.code, hostA, 1, 2, 'gul', false);
            assert(
                miss1.ok &&
                    miss2.ok &&
                    roomA.tokens[0][0] === IN_BASE &&
                    roomA.tokens[0][1] === IN_BASE &&
                    roomA.tokens[0][2] === 36 &&
                    roomA.penalties[0] === 2,
                'Quota Test (a): capturing none penalises each candidate (tok 0 & tok 1 return to base; PASS)',
            );
        }

        // b) stack of 2 enemy tokens capturable with one die plus another enemy token with the other die: required = 2.
        {
            const bB = newTokens();
            const stackG10 = (10 - 13 + 52) % 52;
            bB[0] = [4, 25, 10, IN_BASE]; // tok 2 sits at 10 -> tok 0 (+6->10) has myCount=2 vs P1 2-stack; tok 1 (+5->30) hits P2[0]
            bB[1] = [stackG10, stackG10, IN_BASE, IN_BASE];
            bB[2] = [(30 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE];
            const obB = evaluateCaptureObligation(bB, 0, [6, 5], active);
            assert(
                obB.capturableTokens === 3 &&
                    checkTwoSequentialSingleDieCaptures(bB, 0, [6, 5], active) &&
                    obB.required === 2,
                'Quota Test (b): 2-stack + 1 enemy across both dice -> capturableTokens=3, required=2 (PASS)',
            );
        }

        // c) 3 capturable tokens but only one capture playable: required = 1.
        {
            const bC = newTokens();
            const stackG10 = (10 - 13 + 52) % 52;
            // Same die (4) can either have tok 0 capture P1 2-stack at 10 (with friendly tok 2 at 10), OR tok 1 capture P2[0] at 20.
            // Die 1 (1) hits nothing after either capture -> only 1 capture playable this roll.
            bC[0] = [6, 16, 10, IN_BASE];
            bC[1] = [stackG10, stackG10, IN_BASE, IN_BASE];
            bC[2] = [(20 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE];
            const obC = evaluateCaptureObligation(bC, 0, [4, 1], active);
            assert(
                obC.capturableTokens === 3 &&
                    !checkTwoSequentialSingleDieCaptures(bC, 0, [4, 1], active) &&
                    obC.required === 1,
                'Quota Test (c): 3 capturable tokens but only 1 capture playable -> required=1 (PASS)',
            );
        }

        // d) 1 capturable token: required = 1.
        {
            const bD = newTokens();
            bD[0] = [4, IN_BASE, IN_BASE, IN_BASE];
            bD[1] = [(10 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE];
            const obD = evaluateCaptureObligation(bD, 0, [6, 3], active);
            assert(
                obD.capturableTokens === 1 && obD.required === 1,
                'Quota Test (d): 1 capturable token -> capturableTokens=1, required=1 (PASS)',
            );
        }

        // e) total capture lands only on the final square.
        {
            const bE = newTokens();
            bE[0] = [6, IN_BASE, IN_BASE, IN_BASE];
            // Put enemy ONLY on intermediate square 10 (6+4), none on final square 15 (6+4+5): NOT hasTotal
            bE[1] = [(10 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE];
            const obMid = evaluateCaptureObligation(bE, 0, [4, 5], active);
            assert(!obMid.hasTotal && obMid.hasSingle && obMid.required === 1, 'Quota Test (e1): intermediate-only capture is NOT total capture');

            // Put enemy ONLY on final square 15 (6+4+5), none on intermediate squares 10 or 11: hasTotal=true, required=1
            const bE2 = newTokens();
            bE2[0] = [6, IN_BASE, IN_BASE, IN_BASE];
            bE2[1] = [(15 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE];
            const obFinal = evaluateCaptureObligation(bE2, 0, [4, 5], active);
            assert(
                obFinal.hasTotal &&
                    obFinal.combinedCaptures.every((c) => c.finalPos === 15) &&
                    obFinal.required === 1,
                'Quota Test (e): total capture lands only on final square -> hasTotal=true, required=1 (PASS)',
            );
        }

        // f) mid-turn unlock raises required to 1.
        {
            // Direct helper test + full server movePawn mid-turn test when initial obligation starts at 0
            // and after 1 die is played a remaining single-die capture exists -> required raises to 1 and skipping penalizes.
            const hostF = 'tok_quota_test_f_1234567890123456';
            const resF = roomManager.createRoom(hostF, 'QuotaF', '👑', 'sock_qf', 90, 4, '10.0.1.2');
            assert(resF.ok && !!resF.roomCode, 'Quota Test (f): room created');
            roomManager.startGame(resF.roomCode!, hostF);
            const roomF = roomManager.getRoom(resF.roomCode!)!;
            roomF.currentTurn = 0;
            roomF.tokens = [
                [4, 20, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            roomF.dice = [2, 4];
            roomF.diceUsed = [false, false];
            roomF.capturesTakenThisTurn = 0;
            roomF.tokensCapturedThisTurn = [];
            roomF.turnMovedToSquare = {};
            roomF.penalties = [0, 0, 0, 0];
            roomF.turnObligation = evaluateCaptureObligation(roomF.tokens, 0, roomF.dice, active);
            assert(roomF.turnObligation.required === 0, 'Quota Test (f): initial obligation starts at 0');
            roomF.capturePromise = roomF.turnObligation.required;

            // Simulate a mid-turn newly opened capture target for die 1 (4): enemy enters square 10 after die 0 moves tok 0 (4 -> 6)
            roomF.tokens[1][0] = (10 - 13 + 52) % 52;
            const mvF1 = roomManager.movePawn(roomF.code, hostF, 0, 0, 'gul', false);
            assert(
                mvF1.ok &&
                    roomF.turnObligation?.required === 1 &&
                    roomF.capturePromise === 1 &&
                    roomF.turnObligation.candidateTokenIndices.includes(0),
                'Quota Test (f): mid-turn unlock raises required from 0 to 1 and tracks candidate tok 0',
            );
            // Verify direct applyMidTurnCaptureObligation also works symmetrically
            const directMid = applyMidTurnCaptureObligation(
                {
                    required: 0,
                    capturableTokens: 0,
                    singleDieCaptures: [],
                    combinedCaptures: [],
                    pairCaptures: [],
                    candidateTokenIndices: [],
                    optionTokens: [],
                    hasSingle: false,
                    hasTotal: false,
                    hasPair: false,
                },
                roomF.tokens,
                0,
                [2, 4],
                active,
                [true, false],
                0,
            );
            assert(directMid?.required === 1, 'Quota Test (f): applyMidTurnCaptureObligation raises required to 1 (PASS)');
            // Now skip capturing on die 1 by moving tok 1 instead -> tok 0 penalized
            const mvF2 = roomManager.movePawn(roomF.code, hostF, 1, 1, 'gul', false);
            assert(
                mvF2.ok && roomF.tokens[0][0] === IN_BASE && roomF.penalties[0] === 1,
                'Quota Test (f): skipping newly unlocked capture penalizes candidate token',
            );
        }

        // g) safe-square targets: required = 0.
        {
            const bG = newTokens();
            bG[0] = [4, 18, IN_BASE, IN_BASE]; // +4->8 (STAR), +3->21 (STAR)
            bG[1] = [(8 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE]; // global 8 is STAR safe
            bG[2] = [(21 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE]; // global 21 is STAR safe
            bG[3] = [0, IN_BASE, IN_BASE, IN_BASE]; // global 39 is start safe
            const obG = evaluateCaptureObligation(bG, 0, [4, 3], active);
            assert(
                obG.capturableTokens === 0 && obG.required === 0 && obG.candidateTokenIndices.length === 0,
                'Quota Test (g): safe-square targets impose required = 0 (PASS)',
            );
        }

        // h) winning move: no penalty.
        {
            const hostH = 'tok_quota_test_h_1234567890123456';
            const resH = roomManager.createRoom(hostH, 'QuotaH', '👑', 'sock_qh', 90, 4, '10.0.1.3');
            assert(resH.ok && !!resH.roomCode, 'Quota Test (h): room created');
            roomManager.startGame(resH.roomCode!, hostH);
            const roomH = roomManager.getRoom(resH.roomCode!)!;
            roomH.currentTurn = 0;
            // tok 0 at 44 can capture P1[0] at 46 on die 0 (2), OR win immediately on combined (2+5 -> 51) since other 3 tokens are >= 51
            roomH.tokens = [
                [44, 53, 56, 56],
                [(46 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            roomH.initialTurnTokens = roomH.tokens.map((r) => r.slice());
            roomH.dice = [2, 5];
            roomH.diceUsed = [false, false];
            roomH.capturesTakenThisTurn = 0;
            roomH.tokensCapturedThisTurn = [];
            roomH.turnMovedToSquare = {};
            roomH.penalties = [0, 0, 0, 0];
            roomH.turnObligation = evaluateCaptureObligation(roomH.tokens, 0, roomH.dice, active);
            assert(roomH.turnObligation.required === 1, 'Quota Test (h): pre-win capture obligation was 1');
            roomH.capturePromise = roomH.turnObligation.required;

            // Play the winning combined move (tok 0 moves 44+7 -> 51, all 4 tokens >= 51 -> hasWon = true) skipping the capture at 46
            const winMoveRes = roomManager.movePawn(roomH.code, hostH, 2, 0, 'gul', false);
            assert(
                winMoveRes.ok &&
                    roomH.winner === 0 &&
                    roomH.penalties[0] === 0 &&
                    roomH.tokens[0][0] === 51,
                'Quota Test (h): winning move skips missed-capture penalty (0 penalties, tok 0 stays at 51)',
            );
            // Also verify direct checkAndApplyMissedCapturePenalty skips penalty when already won
            assert(
                roomManager.checkAndApplyMissedCapturePenalty(roomH) === false && roomH.penalties[0] === 0,
                'Quota Test (h): checkAndApplyMissedCapturePenalty returns false on won board (PASS)',
            );
        }
    }

    // -------------------------------------------------------------------------
    // SECTION 33: Rule 1 — Pair + Exposed 3rd Token & Double-Pair (4-Token) Rule
    // -------------------------------------------------------------------------
    {
        const active4 = [true, true, true, true];
        // Global square 22 is non-safe (`SAFE` = {0,8,13,21,26,34,39,47}).
        // Seat 0 rel 22 = global 22; Seat 1 rel 9 = (13+9)%52 = global 22.

        // 33A: 3-token stack (1 Pair + exposed 3rd token) vs 1 attacker captures ONLY the 3rd token
        const b3 = newTokens();
        b3[0] = [20, IN_BASE, IN_BASE, IN_BASE];
        b3[1] = [9, 9, 9, IN_BASE];
        const mv1 = legalMoves(b3, 0, 2, 0, active4).find((m) => m.tok === 0 && m.to === 22);
        assert(
            !!mv1 && mv1.captures.length === 1 && mv1.captures[0].p === 1 && mv1.captures[0].t === 2,
            'Rule 1 (3-token stack): 1 attacker captures ONLY exposed 3rd token (t=2), leaving 2-token Pair alive',
        );
        const ob3 = evaluateCaptureObligation(b3, 0, [2, 1], active4);
        assert(
            ob3.capturableTokens === 1 && ob3.required === 1,
            'Rule 1 (3-token stack): capture obligation counts only 1 capturable exposed token (not 3)',
        );

        // Server verification of 3-token partial capture + 2nd enemy pairing up to capture surviving Pair
        const r1Host = 'tok_rule1_pair_host_123456789012';
        const r1P2 = 'tok_rule1_pair_p2_12345678901234';
        const r1Res = roomManager.createRoom(r1Host, 'R1Host', '👑', 'sock_r1h', 90, 4, '10.40.0.1');
        assert(r1Res.ok && !!r1Res.roomCode, 'Rule 1 server room created');
        roomManager.joinRoom(r1Res.roomCode!, r1P2, 'R1P2', '🦁', 'sock_r1p2', '10.40.0.2');
        roomManager.startGame(r1Res.roomCode!, r1Host);
        const r1Room = roomManager.getRoom(r1Res.roomCode!)!;
        r1Room.currentTurn = 0;
        r1Room.tokens = [
            [20, 19, IN_BASE, IN_BASE],
            [9, 9, 9, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
        ];
        r1Room.initialTurnTokens = r1Room.tokens.map((r) => r.slice());
        r1Room.dice = [2, 3];
        r1Room.diceUsed = [false, false];
        r1Room.capturesMade = [0, 0, 0, 0];
        r1Room.timesCaptured = [0, 0, 0, 0];
        r1Room.turnObligation = evaluateCaptureObligation(r1Room.tokens, 0, r1Room.dice, active4);
        r1Room.capturePromise = r1Room.turnObligation.required;

        // Attacker #1 moves tok 0 (20 -> 22): captures ONLY tok 2, leaving Pair [9, 9] intact!
        const hit1 = roomManager.movePawn(r1Room.code, r1Host, 0, 0, 'gul', false);
        assert(
            hit1.ok &&
                r1Room.tokens[0][0] === 22 &&
                r1Room.tokens[1][0] === 9 &&
                r1Room.tokens[1][1] === 9 &&
                r1Room.tokens[1][2] === IN_BASE &&
                r1Room.capturesMade[0] === 1 &&
                r1Room.timesCaptured[1] === 1,
            'Rule 1 Server: 1st attacker (20->22) captures ONLY exposed 3rd token and leaves surviving 2-token Pair',
        );
        // Attacker #2 moves tok 1 (19 -> 22) pairing up (2 >= 2) to capture the surviving Pair!
        const hit2 = roomManager.movePawn(r1Room.code, r1Host, 1, 1, 'gul', false);
        assert(
            hit2.ok &&
                r1Room.tokens[0][1] === 22 &&
                r1Room.tokens[1][0] === IN_BASE &&
                r1Room.tokens[1][1] === IN_BASE &&
                r1Room.capturesMade[0] === 3 &&
                r1Room.timesCaptured[1] === 3,
            'Rule 1 Server: 2nd attacker pairing up (19->22) captures surviving 2-token Pair completely',
        );

        // 33B: 4-token Double-Pair immune to 1..3 attackers; 4 attackers capture all 4
        for (const attackerCount of [1, 2, 3, 4]) {
            const b4 = newTokens();
            for (let k = 1; k < attackerCount; k++) b4[0][k] = 22;
            b4[0][0] = 20; // lands on 22 -> myCount = attackerCount
            b4[1] = [9, 9, 9, 9];
            const m4 = legalMoves(b4, 0, 2, 0, active4).find((m) => m.tok === 0 && m.to === 22);
            assert(!!m4, `Rule 1 (4-token Double-Pair): move exists for ${attackerCount} attacker(s)`);
            if (attackerCount < 4) {
                assert(
                    m4!.captures.length === 0,
                    `Rule 1 (4-token Double-Pair): ${attackerCount} attacker(s) cannot break 2 Pairs`,
                );
            } else {
                assert(
                    m4!.captures.length === 4,
                    'Rule 1 (4-token Double-Pair): 4 attackers capture all 4 tokens',
                );
            }
        }

        // 33C: 2-token Pair safe from 1 attacker, captured by 2 attackers
        const b2 = newTokens();
        b2[0] = [20, IN_BASE, IN_BASE, IN_BASE];
        b2[1] = [9, 9, IN_BASE, IN_BASE];
        assert(
            legalMoves(b2, 0, 2, 0, active4).find((m) => m.tok === 0)!.captures.length === 0,
            'Rule 1 (2-token Pair): 1 attacker captures 0 tokens',
        );
        b2[0][1] = 22;
        assert(
            legalMoves(b2, 0, 2, 0, active4).find((m) => m.tok === 0)!.captures.length === 2,
            'Rule 1 (2-token Pair): 2 attackers capture both tokens',
        );
    }

    // -------------------------------------------------------------------------
    // SECTION 34: Rule 2 — Abandoning a Contested Pair Under an Enemy (Zero Credit)
    // -------------------------------------------------------------------------
    {
        const active4 = [true, true, true, true];
        // Global square 15 (non-safe): Seat 0 rel 15, Seat 1 rel 2 ((13+2)=15)

        // 34A: Unit checks for findAbandonedContestedTokens
        const initPair: Tokens = [
            [15, 15, 25, IN_BASE],
            [2, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
        ];
        // Escaping both tokens on separate dice -> 0 abandoned
        const escapedBoth = initPair.map((r) => r.slice());
        escapedBoth[0] = [18, 17, 25, IN_BASE];
        assert(
            findAbandonedContestedTokens(initPair, escapedBoth, 0, active4).length === 0,
            'Rule 2 Unit: escaping BOTH tokens from contested Pair yields 0 abandoned captures',
        );
        // Abandoning via combined move or moving 1 away and 2nd die elsewhere -> tok 1 auto-captured
        const abandonedPartner = initPair.map((r) => r.slice());
        abandonedPartner[0] = [20, 15, 25, IN_BASE];
        const foundAb = findAbandonedContestedTokens(initPair, abandonedPartner, 0, active4);
        assert(
            foundAb.length === 1 && foundAb[0].p === 0 && foundAb[0].tok === 1 && foundAb[0].globalSq === 15,
            'Rule 2 Unit: abandoning partner token under enemy identifies exact left-behind token (tok 1)',
        );
        // Lone token already alone at roll start (e.g. Save Your Token) NEVER triggers auto-capture
        const initLone: Tokens = [
            [15, 25, IN_BASE, IN_BASE],
            [2, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
        ];
        const afterLoneTurn = initLone.map((r) => r.slice());
        afterLoneTurn[0] = [15, 28, IN_BASE, IN_BASE];
        assert(
            findAbandonedContestedTokens(initLone, afterLoneTurn, 0, active4).length === 0,
            'Rule 2 Unit: already-lone token at turn start NEVER triggers contested-pair auto-capture',
        );
        // 3-token contested stack moving 1 away leaves a 2-token Pair intact -> 0 abandoned
        const initThree: Tokens = [
            [15, 15, 15, IN_BASE],
            [2, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
        ];
        const afterThree = initThree.map((r) => r.slice());
        afterThree[0] = [18, 15, 15, IN_BASE];
        assert(
            findAbandonedContestedTokens(initThree, afterThree, 0, active4).length === 0,
            'Rule 2 Unit: leaving 2 tokens behind on contested 3-stack keeps Pair protected (0 abandoned)',
        );

        // 34B: AI scoring avoids abandoning a contested Pair (never takes combined abandonment; rescues stranded partner mid-turn)
        const aiBoard: Tokens = [
            [15, 15, 25, IN_BASE],
            [2, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
        ];
        const aiOptsStart = legalMovesForTurn(aiBoard, 0, [3, 2], [false, false], active4);
        const combAbandonMove = findCombinedSprintMove(aiBoard, 0, 0, [3, 2], [false, false], active4)!;
        const aiPickStart = pickBestAIMove(
            aiBoard,
            0,
            [...aiOptsStart, combAbandonMove],
            active4,
            [3, 2],
            [false, false],
            undefined,
            0,
            { initialTurnTokens: aiBoard },
        );
        assert(
            !aiPickStart.move.combined && aiPickStart.move.die !== 2,
            'Rule 2 AI: refuses combined move that abandons contested Pair partner tok 1 under enemy',
        );
        const splitTok0Move = aiOptsStart.find((m) => m.tok === 0 && m.die === 0)!;
        const abandonScore = scoreMove(aiBoard, 0, combAbandonMove, active4, {
            dice: [3, 2],
            diceUsed: [false, false],
            initialTurnTokens: aiBoard,
        });
        const splitScore = scoreMove(aiBoard, 0, splitTok0Move, active4, {
            dice: [3, 2],
            diceUsed: [false, false],
            initialTurnTokens: aiBoard,
        });
        assert(
            splitScore > abandonScore + 400,
            'Rule 2 AI: scoreMove heavily penalizes abandoning contested Pair compared to escaping',
        );
        const aiMidBoard: Tokens = [
            [18, 15, 25, IN_BASE],
            [2, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
        ];
        const aiOptsMid = legalMovesForTurn(aiMidBoard, 0, [3, 2], [true, false], active4);
        const aiPickMid = pickBestAIMove(aiMidBoard, 0, aiOptsMid, active4, [3, 2], [true, false], undefined, 0, {
            initialTurnTokens: aiBoard,
        });
        assert(
            aiPickMid.move.tok === 1 && aiPickMid.move.to === 17,
            'Rule 2 AI: mid-turn rescues stranded partner tok 1 (15 -> 17) instead of abandoning it',
        );

        // 34C: Authoritative RoomManager test for Contested Pair abandonment & zero enemy credit
        const capturedEvents: { event: string; payload: any }[] = [];
        roomManager.setBroadcastCallback((_roomCode, event, payload) => {
            capturedEvents.push({ event, payload });
        });
        try {
            const r2Host = 'tok_rule2_pair_host_123456789012';
            const r2P2 = 'tok_rule2_pair_p2_12345678901234';
            const r2Res = roomManager.createRoom(r2Host, 'R2Host', '👑', 'sock_r2h', 90, 4, '10.41.0.1');
            roomManager.joinRoom(r2Res.roomCode!, r2P2, 'R2P2', '🦁', 'sock_r2p2', '10.41.0.2');
            roomManager.startGame(r2Res.roomCode!, r2Host);
            const r2Room = roomManager.getRoom(r2Res.roomCode!)!;

            // Case 1: Combined move on tok 0 abandons tok 1 under enemy Seat 1
            r2Room.currentTurn = 0;
            r2Room.hadCaptureOrHomeThisTurn = false;
            r2Room.tokens = [
                [15, 15, 25, IN_BASE],
                [2, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            r2Room.initialTurnTokens = r2Room.tokens.map((r) => r.slice());
            r2Room.dice = [3, 2];
            r2Room.diceUsed = [false, false];
            r2Room.capturesMade = [0, 0, 0, 0];
            r2Room.timesCaptured = [0, 0, 0, 0];
            r2Room.penalties = [0, 0, 0, 0];
            r2Room.turnObligation = evaluateCaptureObligation(r2Room.tokens, 0, r2Room.dice, active4);
            r2Room.capturePromise = 0;
            capturedEvents.length = 0;

            const abandonComb = roomManager.movePawn(r2Room.code, r2Host, 'combined', 0, 'gul', false);
            const abEv = capturedEvents.find((e) => e.event === 'abandoned_pair_captured');
            assert(
                abandonComb.ok &&
                    !!abEv &&
                    abEv.payload.p === 0 &&
                    abEv.payload.captures?.length === 1 &&
                    abEv.payload.captures[0].tok === 1 &&
                    r2Room.tokens[0][0] === 20 &&
                    r2Room.tokens[0][1] === IN_BASE &&
                    r2Room.capturesMade[1] === 0 &&
                    r2Room.timesCaptured[0] === 0 &&
                    r2Room.penalties[0] === 0,
                'Rule 2 Server: abandoning contested Pair on combined move auto-captures tok 1 with ZERO enemy credit',
            );
            await new Promise((r) => setTimeout(r, 1250));
            assert(
                r2Room.currentTurn === 1,
                'Rule 2 Server: turn advances clockwise cleanly with ZERO enemy bonus turn',
            );

            // Case 2: Split escape with both dice keeps both safe
            r2Room.currentTurn = 0;
            r2Room.hadCaptureOrHomeThisTurn = false;
            r2Room.tokens = [
                [15, 15, 25, IN_BASE],
                [2, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            r2Room.initialTurnTokens = r2Room.tokens.map((r) => r.slice());
            r2Room.dice = [3, 2];
            r2Room.diceUsed = [false, false];
            capturedEvents.length = 0;
            const esc1 = roomManager.movePawn(r2Room.code, r2Host, 0, 0, 'gul', false);
            const esc2 = roomManager.movePawn(r2Room.code, r2Host, 1, 1, 'gul', false);
            assert(
                esc1.ok &&
                    esc2.ok &&
                    r2Room.tokens[0][0] === 18 &&
                    r2Room.tokens[0][1] === 17 &&
                    !capturedEvents.some((e) => e.event === 'abandoned_pair_captured'),
                'Rule 2 Server: escaping BOTH tokens of contested Pair with separate dice succeeds safely',
            );

            // Case 3: Escaping 1 token then spending 2nd die elsewhere triggers auto-capture with zero credit
            r2Room.currentTurn = 0;
            r2Room.hadCaptureOrHomeThisTurn = false;
            r2Room.tokens = [
                [15, 15, 25, IN_BASE],
                [2, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            r2Room.initialTurnTokens = r2Room.tokens.map((r) => r.slice());
            r2Room.dice = [3, 2];
            r2Room.diceUsed = [false, false];
            capturedEvents.length = 0;
            roomManager.movePawn(r2Room.code, r2Host, 0, 0, 'gul', false); // 15 -> 18
            const spendOther = roomManager.movePawn(r2Room.code, r2Host, 1, 2, 'gul', false); // tok 2: 25 -> 27
            assert(
                spendOther.ok &&
                    r2Room.tokens[0][1] === IN_BASE &&
                    r2Room.capturesMade[1] === 0 &&
                    r2Room.timesCaptured[0] === 0 &&
                    capturedEvents.some((e) => e.event === 'abandoned_pair_captured'),
                'Rule 2 Server: moving 1 token off Pair and spending 2nd die elsewhere auto-captures abandoned partner with ZERO credit',
            );
        } finally {
            roomManager.setBroadcastCallback(() => {});
        }
    }

    // -------------------------------------------------------------------------
    // SECTION 35: Rule 3 — Strict Double-Click Required for Combined Total
    // -------------------------------------------------------------------------
    {
        const active4 = [true, true, true, true];
        // 35A: Dice [3, 1] with outside token at 44 (3 steps from Safe Star 47) & inner token at 52
        const starBoard = newTokens();
        starBoard[0] = [44, 52, IN_BASE, IN_BASE];
        const dice31: [number, number] = [3, 1];
        const opts31 = legalMovesForTurn(starBoard, 0, dice31, [false, false], active4);
        const singleTapEvenIfSel2 = resolvePawnTapMove(starBoard, 0, 0, opts31, 2, false, dice31, [false, false]);
        assert(
            !!singleTapEvenIfSel2 && singleTapEvenIfSel2.die === 0 && singleTapEvenIfSel2.to === 47 && !singleTapEvenIfSel2.combined,
            'Rule 3 ([3,1] Safe Star): single-tap strictly plays die 0 (3 -> Safe Star 47), NEVER combined 44+4=48',
        );
        const doubleTap31 = findCombinedSprintMove(starBoard, 0, 0, dice31, [false, false], active4);
        assert(
            !!doubleTap31 && doubleTap31.die === 2 && doubleTap31.to === 48 && doubleTap31.combined === true,
            'Rule 3 ([3,1] Safe Star): Double-Click / findCombinedSprintMove executes combined total 4 -> 48',
        );

        // 35B: When ONLY combined move options exist for a token, single-tap returns undefined (shows toast hint)
        const onlyCombinedOpts = [
            { tok: 0, to: 48, die: 2, value: 4, captures: [], fromBase: false, reachesHome: false, combined: true },
        ];
        const blockedSingle = resolvePawnTapMove(starBoard, 0, 0, onlyCombinedOpts, 2, false, dice31, [false, false]);
        assert(
            blockedSingle === undefined,
            'Rule 3: resolvePawnTapMove returns undefined when only combined move is available (never auto-executes combined on single-click)',
        );
    }

    // -------------------------------------------------------------------------
    // SECTION 36: 2-Capture Mandatory Quota, Same-Token 2nd Capture Penalty & Start-Square Hit Guard
    // -------------------------------------------------------------------------
    {
        const active4 = [true, true, true, true];

        // 36A: Same token captures A on die 0 AND has capture B on die 1 -> skipping B penalizes that SAME token!
        const host36 = 'tok_sec36_same_tok_1234567890123';
        const res36 = roomManager.createRoom(host36, 'Sec36', '👑', 'sock_s36', 90, 4, '10.0.2.36');
        assert(res36.ok && !!res36.roomCode, 'Section 36A: room created');
        roomManager.startGame(res36.roomCode!, host36);
        const room36 = roomManager.getRoom(res36.roomCode!)!;
        room36.currentTurn = 0;
        room36.tokens = [
            [6, 25, IN_BASE, IN_BASE], // tok 0: +4->10 captures P1[0], then +2->12 captures P2[0]
            [(10 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
            [(12 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
        ];
        room36.initialTurnTokens = room36.tokens.map((r) => r.slice());
        room36.dice = [4, 2];
        room36.diceUsed = [false, false];
        room36.capturesTakenThisTurn = 0;
        room36.tokensCapturedThisTurn = [];
        room36.pendingSecondCaptureTokens = [];
        room36.turnMovedToSquare = {};
        room36.penalties = [0, 0, 0, 0];
        room36.turnObligation = evaluateCaptureObligation(room36.tokens, 0, room36.dice, active4);
        room36.capturePromise = room36.turnObligation.required;
        assert(room36.turnObligation.required === 2, 'Section 36A: same-token 2-capture chain sets required = 2');

        const s36m1 = roomManager.movePawn(room36.code, host36, 0, 0, 'gul', false); // tok 0 captures P1 at 10
        assert(
            s36m1.ok &&
                room36.capturesTakenThisTurn === 1 &&
                room36.pendingSecondCaptureTokens?.length === 1 &&
                room36.pendingSecondCaptureTokens?.[0] === 0,
            'Section 36A: after 1st capture by tok 0, pendingSecondCaptureTokens tracks [0]',
        );
        // Move tok 1 instead of tok 0 taking 2nd capture -> tok 0 goes back to base!
        const s36m2 = roomManager.movePawn(room36.code, host36, 1, 1, 'gul', false);
        assert(
            s36m2.ok &&
                room36.tokens[0][0] === IN_BASE &&
                room36.tokens[0][1] === 27 &&
                room36.penalties[0] === 1,
            'Section 36A: skipping tok 0 2nd capture penalizes tok 0 back to base even though it made 1st capture',
        );

        // 36B: Completing BOTH same-token captures yields 0 penalty
        room36.currentTurn = 0;
        room36.tokens = [
            [6, 25, IN_BASE, IN_BASE],
            [(10 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
            [(12 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
        ];
        room36.initialTurnTokens = room36.tokens.map((r) => r.slice());
        room36.dice = [4, 2];
        room36.diceUsed = [false, false];
        room36.capturesTakenThisTurn = 0;
        room36.tokensCapturedThisTurn = [];
        room36.pendingSecondCaptureTokens = [];
        room36.turnMovedToSquare = {};
        room36.penalties = [0, 0, 0, 0];
        room36.turnObligation = evaluateCaptureObligation(room36.tokens, 0, room36.dice, active4);
        room36.capturePromise = room36.turnObligation.required;
        const s36ok1 = roomManager.movePawn(room36.code, host36, 0, 0, 'gul', false);
        const s36ok2 = roomManager.movePawn(room36.code, host36, 1, 0, 'gul', false);
        assert(
            s36ok1.ok &&
                s36ok2.ok &&
                room36.capturesTakenThisTurn === 2 &&
                room36.tokens[0][0] === 12 &&
                room36.penalties[0] === 0,
            'Section 36B: completing both same-token captures yields 0 penalties',
        );

        // 36C: When 3+ enemy tokens are capturable across 2 sequential captures, required caps cleanly at 2
        const cap3Board = newTokens();
        const g10P1 = (10 - 13 + 52) % 52;
        cap3Board[0] = [6, 20, 10, IN_BASE]; // tok 0 (+4->10 with support tok 2 at 10) breaks P1 2-stack; tok 1 (+2->22) hits P2[0]; P3 also sits at 14 (+4 from 10? no 3 enemies total already)
        cap3Board[1] = [g10P1, g10P1, IN_BASE, IN_BASE];
        cap3Board[2] = [(22 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE];
        const ob3Cap2 = evaluateCaptureObligation(cap3Board, 0, [4, 2], active4);
        assert(
            ob3Cap2.capturableTokens === 3 && ob3Cap2.required === 2,
            'Section 36C: 3+ capturable enemy tokens caps required at 2 (2 dice)',
        );
        const remUnit = evaluateRemainingSecondCaptureCandidates(
            ob3Cap2,
            [
                [10, 20, 10, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [(22 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ],
            0,
            [4, 2],
            active4,
            [true, false],
            1,
        );
        assert(
            remUnit.length === 1 && remUnit[0] === 1,
            'Section 36C: evaluateRemainingSecondCaptureCandidates isolates remaining candidate [1] after tok 0 captures',
        );

        // 36D: Start square vs Colored Path spatial guard & scene hitArea disambiguation check
        for (let p = 0; p < 4; p++) {
            const pStart = boardPos(p, 0, 0);
            const pColor = boardPos(p, COLORED_PATH_START_POS, 1);
            const cellDist = Math.hypot(pStart[0] - pColor[0], pStart[1] - pColor[1]);
            assert(
                Math.abs(cellDist - 1.0) < 0.01,
                `Section 36D: Seat ${p} Start (r=0) and Colored Path (r=51) are 1.0 board cell apart`,
            );
        }
        const sceneSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'game', 'ludoScene.ts'), 'utf8');
        assert(
            sceneSrc.includes('new Circle(0, getTokenVisualCenterNorm(initKind), 0.62)') &&
                sceneSrc.includes('crowd < 1 ? 0.44 : 0.60') &&
                sceneSrc.includes('resolveTappedPlayerToken(v, ev)'),
            'Section 36D: ludoScene uses tight pawn hitArea (0.62 base / 0.44 crowded) and pointer-distance resolveTappedPlayerToken disambiguation',
        );

        // 36E: All 20 languages in Rules Guide (w1 & g8) updated away from old "1 or 2" / "only when 3+" rule
        const tutSrc = fs.readFileSync(path.join(process.cwd(), 'src', 'game', 'howToPlayData.ts'), 'utf8');
        assert(
            !tutSrc.includes('1 required if 1 or 2 enemy tokens') &&
                !tutSrc.includes('1 if 1 or 2 enemy tokens are capturable'),
            'Section 36E: English w1 & g8 Rules Guide reflects 2-capture quota rule',
        );
    }

    // -------------------------------------------------------------------------
    // SECTION 37: Universal Complete-Roll ("Poora-Total", 1–4 Active Tokens) & 2x Save Your Token
    // -------------------------------------------------------------------------
    {
        const active4 = [true, true, true, true];

        // 37A: 1 active token (track & 51..55): blocks single-die leaving dead die; allows combined <= 56
        const b1Track = newTokens();
        b1Track[0] = [50, IN_BASE, IN_BASE, IN_BASE];
        const m1Track = legalMovesForTurn(b1Track, 0, [4, 2], [false, false], active4);
        assert(
            m1Track.length === 1 && m1Track[0].combined === true && m1Track[0].to === 56,
            'Section 37A (1 active on track): [4,2] at 50 blocks both single dice and allows combined -> 56',
        );

        const b1Home = newTokens();
        b1Home[0] = [52, IN_BASE, IN_BASE, IN_BASE];
        const m1HomeDead = legalMovesForTurn(b1Home, 0, [5, 2], [false, false], active4);
        assert(
            m1HomeDead.length === 0,
            'Section 37A (1 active in 51..55): [5,2] at 52 blocks single die 2 because remaining 5 is dead -> 0 moves',
        );

        // 37B: 2 active tokens in 51..55
        const b2 = newTokens();
        b2[0] = [52, 54, IN_BASE, IN_BASE];
        const m2 = legalMovesForTurn(b2, 0, [4, 2], [false, false], active4);
        assert(
            m2.length === 2 &&
                m2.some((m) => m.tok === 0 && m.value === 4 && m.to === 56) &&
                m2.some((m) => m.tok === 1 && m.value === 2 && m.to === 56) &&
                !m2.some((m) => m.tok === 0 && m.value === 2),
            'Section 37B (2 active in 51..55): [4,2] blocks incomplete tok 0 +2 (leaves 4 dead) and allows both full-roll paths',
        );

        // 37C: 3 active tokens in 51..55
        const b3Dead = newTokens();
        b3Dead[0] = [53, 54, 55, IN_BASE];
        assert(
            legalMovesForTurn(b3Dead, 0, [4, 1], [false, false], active4).length === 0,
            'Section 37C (3 active in 51..55): [4,1] blocks every single-die 1 move because 4 stays dead -> 0 moves',
        );
        const b3Playable = newTokens();
        b3Playable[0] = [51, 54, 55, IN_BASE];
        const m3Ok = legalMovesForTurn(b3Playable, 0, [4, 1], [false, false], active4);
        assert(
            m3Ok.some((m) => m.tok === 0 && m.value === 4) && m3Ok.some((m) => m.tok === 1 && m.value === 1),
            'Section 37C (3 active in 51..55): allows single-die move whenever a teammate can consume the remaining die',
        );

        // 37D: 4 active tokens (both on 51..55 and final outside + 3 inside)
        const b4HomeDead = newTokens();
        b4HomeDead[0] = [53, 54, 55, 55];
        assert(
            legalMovesForTurn(b4HomeDead, 0, [4, 1], [false, false], active4).length === 0,
            'Section 37D (4 active in 51..55): [4,1] blocks every single-die 1 move leaving 4 permanently dead',
        );
        const b4FinalOutDead = newTokens();
        b4FinalOutDead[0] = [53, 53, 53, 50];
        assert(
            legalMovesForTurn(b4FinalOutDead, 0, [6, 4], [false, false], active4).length === 0,
            'Section 37D (4 active, 3 inside at 53 + final outside at 50): [6,4] leaves other die dead -> 0 moves',
        );
        const b4FinalOut = newTokens();
        b4FinalOut[0] = [51, 51, 51, 50];
        const m4Playable = legalMovesForTurn(b4FinalOut, 0, [2, 4], [false, false], active4);
        assert(
            m4Playable.some((m) => m.tok === 3 && m.combined && m.to === 56) &&
                m4Playable.some((m) => m.tok === 0 && m.value === 4) &&
                !m4Playable.some((m) => m.tok === 3 && !m.combined),
            'Section 37D (4 active, 3 inside + final outside): [2,4] allows combined 50+6 or teammate inside die, blocks single-die on final outside tok 3',
        );

        // 37E: Server roomManager.movePawn rejects incomplete-roll single-die move leaving remaining die dead
        const host37 = 'tok_sec37_poora_123456789012345';
        const res37 = roomManager.createRoom(host37, 'Sec37', '🎲', 'sock_s37', 90, 4, '10.0.2.37');
        assert(res37.ok && !!res37.roomCode, 'Section 37E: room created');
        roomManager.startGame(res37.roomCode!, host37);
        const room37 = roomManager.getRoom(res37.roomCode!)!;
        room37.currentTurn = 0;
        room37.tokens[0] = [53, 54, 55, IN_BASE];
        room37.initialTurnTokens = room37.tokens.map((r) => r.slice());
        room37.dice = [4, 1];
        room37.diceUsed = [false, false];
        room37.turnObligation = evaluateCaptureObligation(room37.tokens, 0, room37.dice, active4);
        room37.capturePromise = room37.turnObligation.required;
        const badSrvMove = roomManager.movePawn(room37.code, host37, 1, 0, 'gul', false);
        assert(!badSrvMove.ok, 'Section 37E: server roomManager.movePawn rejects incomplete single-die move when other die stays dead');

        // 37F: Save Your Token offline 2x per match wording & store state parity
        assert(
            store.get().saveTokenPrompt === null,
            'Section 37F: saveTokenPrompt defaults null cleanly',
        );
        for (const { code } of LANGS) {
            const badgeTxt = tr(code, 'saveTokenUsesLeft', { n: '2' });
            const adTxt = tr(code, 'saveTokenBodyAd', { s: 'Red' });
            const freeTxt = tr(code, 'saveTokenBodyFree', { s: 'Red' });
            assert(
                badgeTxt.includes('2') &&
                    !badgeTxt.includes('{n}') &&
                    !/1x|once per match|1 time/i.test(adTxt) &&
                    !/1x|once per match|1 time/i.test(freeTxt),
                `Section 37F [${code}]: Save Your Token i18n synced to 2x per match`,
            );
        }
    }

    // -------------------------------------------------------------------------
    // SECTION 38: 3D Crowded-Square Staggered Stacking, Head Clearances & Floating Pointer Arrow
    // -------------------------------------------------------------------------
    {
        // 38A: Single token gets zero offset and full scale 1
        const single = computeCrowdedSquareSlots([{ seat: 0, tok: 0, movable: true }], 0, 0);
        assert(
            single.length === 1 &&
                single[0].dxScreen === 0 &&
                single[0].dyScreen === 0 &&
                single[0].scale === 1 &&
                !single[0].collapsed,
            'Section 38A: single token stays centered with scale=1',
        );

        // 38B: Active movable token is promoted to frontmost Slot 0 across yaws, with distinct X/Y offsets
        for (const yaw of [0, 90, 180, 270, 45]) {
            const slots = computeCrowdedSquareSlots(
                [
                    { seat: 1, tok: 0, movable: false },
                    { seat: 0, tok: 2, movable: true },
                    { seat: 2, tok: 1, movable: false },
                ],
                0,
                yaw,
            );
            assert(
                slots[1].slotIdx === 0 &&
                    slots[1].dyScreen > slots[0].dyScreen &&
                    slots[1].dyScreen > slots[2].dyScreen &&
                    Math.abs(slots[0].dxScreen - slots[2].dxScreen) > 0.4,
                `Section 38B (yaw=${yaw}): movable seat token gets frontmost Slot 0 while back tokens spread horizontally`,
            );
        }

        // 38C: Overcrowded multi-seat tile (>=4 tokens across >=2 seats) collapses same-seat pawns to 1 rep + badgeCount
        const crowd = computeCrowdedSquareSlots(
            [
                { seat: 0, tok: 0, movable: false },
                { seat: 0, tok: 1, movable: true },
                { seat: 1, tok: 0, movable: false },
                { seat: 1, tok: 2, movable: false },
            ],
            0,
            0,
        );
        assert(
            crowd[1].badgeCount === 2 &&
                !crowd[1].collapsed &&
                crowd[1].slotIdx === 0 &&
                crowd[0].collapsed &&
                crowd[2].badgeCount === 2 &&
                !crowd[2].collapsed &&
                crowd[3].collapsed,
            'Section 38C: overcrowded multi-seat square collapses each seat preferring movable token and emits exact badgeCount=2',
        );

        // 38D: All token styles provide positive finite head clearance, valid visual center norm, and NaN-free 3D arrow draw
        const sampleKinds = ['default', ...MARVEL_HERO_KINDS, ...HUMAN_KINDS, ...ANIMAL_KINDS] as const;
        for (const kind of sampleKinds) {
            const clr = getTokenHeadClearance(kind);
            const vc = getTokenVisualCenterNorm(kind);
            assert(
                Number.isFinite(clr) && clr >= 0.9 && clr <= 1.5 && Number.isFinite(vc) && vc < 0 && vc > -0.8,
                `Section 38D [${kind}]: finite headClearance=${clr.toFixed(2)} and visualCenter=${vc.toFixed(2)}`,
            );
        }

        let polyCalls = 0;
        let fillCalls = 0;
        let strokeCalls = 0;
        let badCoords = 0;
        const chk = (...nums: number[]) => {
            for (const n of nums) if (!Number.isFinite(n)) badCoords++;
        };
        const mockG = {
            clear() { return this; },
            circle(x: number, y: number, r: number) { chk(x, y, r); return this; },
            ellipse(x: number, y: number, rx: number, ry: number) { chk(x, y, rx, ry); return this; },
            poly(pts: number[]) { polyCalls++; chk(...pts); return this; },
            moveTo(x: number, y: number) { chk(x, y); return this; },
            lineTo(x: number, y: number) { chk(x, y); return this; },
            fill() { fillCalls++; return this; },
            stroke() { strokeCalls++; return this; },
        };
        drawMovableArrow3D(mockG, 0xef4444, 1.25, 0.5);
        assert(
            polyCalls >= 10 && fillCalls >= 10 && strokeCalls >= 5 && badCoords === 0,
            `Section 38D: drawMovableArrow3D renders watertight 3D beveled arrow facets cleanly (polys=${polyCalls}, badCoords=${badCoords})`,
        );
    }

    // -------------------------------------------------------------------------
    // SECTION 39: Edge-Case Matrix (Complete-Roll vs Capture, 6+6 No-Move Limit,
    // Base-6 Remaining Die, Penalty Attribution, Client/Server Parity & AI Legal List)
    // -------------------------------------------------------------------------
    {
        const active4 = [true, true, true, true];

        // 39A: Complete-roll rule against compulsory capture:
        // When a capture (or any single-die move) would leave the other die unplayable,
        // it is blocked and must NOT create a capture obligation or a penalty.
        {
            const host39a = 'tok_sec39a_capblock_12345678901';
            const res39a = roomManager.createRoom(host39a, 'Sec39A', '👑', 'sock_39a', 90, 4, '10.0.3.39');
            assert(res39a.ok && !!res39a.roomCode, 'Section 39A: room created');
            roomManager.startGame(res39a.roomCode!, host39a);
            const room39a = roomManager.getRoom(res39a.roomCode!)!;

            // Hypothetical oversized unplayable remaining die [2, 7] on pos 48 -> 50 (captures P1 at 50)
            // leaves die 7 unplayable (50 + 7 = 57 > HOME, other tokens at 55):
            const blockedCapBoard: Tokens = [
                [48, 55, 55, 55],
                [(50 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            const blockedCapLegal = legalMovesForTurn(blockedCapBoard, 0, [2, 7], [false, false], active4);
            const blockedCapOb = evaluateCaptureObligation(blockedCapBoard, 0, [2, 7], active4);
            assert(
                blockedCapLegal.length === 0 &&
                    blockedCapOb.required === 0 &&
                    blockedCapOb.singleDieCaptures.length === 0 &&
                    blockedCapOb.candidateTokenIndices.length === 0,
                'Section 39A: single-die capture leaving other die unplayable is blocked and creates ZERO capture obligation',
            );

            room39a.currentTurn = 0;
            room39a.tokens = blockedCapBoard.map((r) => r.slice());
            room39a.initialTurnTokens = blockedCapBoard.map((r) => r.slice());
            room39a.dice = [2, 7];
            room39a.diceUsed = [false, false];
            room39a.capturesTakenThisTurn = 0;
            room39a.tokensCapturedThisTurn = [];
            room39a.pendingSecondCaptureTokens = [];
            room39a.penalties = [0, 0, 0, 0];
            room39a.turnObligation = blockedCapOb;
            room39a.capturePromise = blockedCapOb.required;
            const penBlocked = roomManager.checkAndApplyMissedCapturePenalty(room39a);
            assert(
                !penBlocked && room39a.penalties[0] === 0 && room39a.tokens[0][0] === 48,
                'Section 39A: blocked capture incurs ZERO missed-capture penalty and token stays on board',
            );

            // Real 4-Way dice [6, 2] on [49, 55, 55, 55]: final outside runner at 49 cannot enter 51/55 on 1 die
            // and 49+8=57 overshoots -> 0 legal moves, 0 obligation, 0 penalty.
            const realDeadBoard: Tokens = [
                [49, 55, 55, 55],
                [(50 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            assert(
                legalMovesForTurn(realDeadBoard, 0, [6, 2], [false, false], active4).length === 0 &&
                    evaluateCaptureObligation(realDeadBoard, 0, [6, 2], active4).required === 0,
                'Section 39A: [49,55,55,55] with [6,2] blocks incomplete entry and creates 0 obligation',
            );

            // Contrast: when the remaining die IS playable (48+2=50 capture, 50+6=56 HOME), capture IS legal & compulsory
            const legalCapBoard: Tokens = [
                [48, 55, 55, 55],
                [(50 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            const validCapMoves = legalMovesForTurn(legalCapBoard, 0, [2, 6], [false, false], active4);
            const validCapOb = evaluateCaptureObligation(legalCapBoard, 0, [2, 6], active4);
            assert(
                validCapMoves.some((m) => m.tok === 0 && m.die === 0 && m.to === 50 && m.captures.length === 1) &&
                    validCapOb.required === 1,
                'Section 39A: [48,55,55,55] with [2,6] allows 48->50 capture because 50+6=56 consumes remaining die',
            );
        }

        // 39B: 6 and 6 with no legal move still gives another roll, and does not loop without limit
        {
            const noMove66Board: Tokens = [
                [51, 52, 53, 45], // 3 inside colored stretch + final outside runner at 45 (not won, 0 in base)
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            assert(!hasWon(noMove66Board, 0), 'Section 39B: [51,52,53,45] has not won yet');
            assert(!luckySevenAllowed(noMove66Board, 0), 'Section 39B: Lucky 7 disabled (0 tokens in base, 45 on track)');
            assert(
                legalMovesForTurn(noMove66Board, 0, [6, 6], [false, false], active4).length === 0,
                'Section 39B: [51,52,53,45] with [6,6] has 0 legal moves under Complete-Roll',
            );

            // End-to-end server test: forced [6,6] -> extraTurn=true (keeps turn 0); next roll [6,1] -> 0 moves -> passes turn to seat 1
            const turnEvents: { currentTurn: number; extraTurn: boolean }[] = [];
            roomManager.setBroadcastCallback((_room, event, payload) => {
                if (event === 'turn_changed') {
                    turnEvents.push({ currentTurn: payload.currentTurn, extraTurn: !!payload.extraTurn });
                }
            });
            const origRandom = Math.random;
            try {
                const host39b = 'tok_sec39b_66nomove_1234567890';
                const res39b = roomManager.createRoom(host39b, 'Sec39B', '🎲', 'sock_39b', 90, 4, '10.0.3.40');
                roomManager.startGame(res39b.roomCode!, host39b);
                const room39b = roomManager.getRoom(res39b.roomCode!)!;
                room39b.currentTurn = 0;
                room39b.tokens = noMove66Board.map((r) => r.slice());
                room39b.dice = null;
                room39b.diceUsed = [false, false];

                // Force [6, 6] roll (Math.random returning 0.99 -> die 6)
                Math.random = () => 0.99;
                const r66 = roomManager.rollDice(room39b.code, host39b);
                assert(
                    r66.ok && r66.dice?.[0] === 6 && r66.dice?.[1] === 6 && !r66.streakForfeited,
                    'Section 39B Server: rolled [6,6] cleanly with 0 legal moves',
                );
                await new Promise((r) => setTimeout(r, 1900));
                assert(
                    room39b.currentTurn === 0 &&
                        room39b.dice === null &&
                        turnEvents.length >= 1 &&
                        turnEvents[turnEvents.length - 1].extraTurn === true,
                    'Section 39B Server: [6,6] with no legal moves awards another roll (extraTurn=true, currentTurn=0, dice reset)',
                );

                // Next roll [6, 4] on [53, 53, 53, 50] has 0 legal moves -> turn MUST advance to seat 1 (no infinite loop)
                const seqVals = [0.99, 0.55]; // die 6, die 4 -> [6, 4]
                room39b.tokens[0] = [53, 53, 53, 50];
                assert(
                    legalMovesForTurn(room39b.tokens, 0, [6, 6], [false, false], active4).length === 0 &&
                        legalMovesForTurn(room39b.tokens, 0, [6, 4], [false, false], active4).length === 0,
                    'Section 39B: [53,53,53,50] has 0 legal moves on both [6,6] and [6,4]',
                );
                let idx39 = 0;
                Math.random = () => seqVals[idx39++ % seqVals.length];
                const r64 = roomManager.rollDice(room39b.code, host39b);
                assert(r64.ok && r64.dice?.[0] === 6 && r64.dice?.[1] === 4, 'Section 39B Server: rolled [6,4] on follow-up roll');
                await new Promise((r) => setTimeout(r, 1900));
                assert(
                    room39b.currentTurn === 1 &&
                        turnEvents[turnEvents.length - 1].extraTurn === false,
                    'Section 39B Server: follow-up non-[6,6] roll advances turn to seat 1 cleanly',
                );
            } finally {
                Math.random = origRandom;
                roomManager.setBroadcastCallback(() => {});
            }

            // Monte Carlo check: starting from [51,52,53,45], consecutive [6,6] rolls ALWAYS terminate in finite rolls (no unbounded loop)
            let maxStreak = 0;
            let allExitedCleanly = true;
            for (let trial = 0; trial < 200; trial++) {
                let rolls = 0;
                while (rolls < 100) {
                    rolls++;
                    const d0 = 1 + Math.floor(Math.random() * 6);
                    const d1 = 1 + Math.floor(Math.random() * 6);
                    const legal = legalMovesForTurn(noMove66Board, 0, [d0, d1], [false, false], active4);
                    const extraTurn = d0 === 6 && d1 === 6;
                    if (legal.length > 0 || !extraTurn) break;
                }
                if (rolls >= 100) allExitedCleanly = false;
                if (rolls > maxStreak) maxStreak = rolls;
            }
            assert(
                allExitedCleanly && maxStreak < 20,
                `Section 39B: all 200 random-dice 6+6 no-move trials exit in finite rolls (maxRolls=${maxStreak})`,
            );

            // Client scene source guard: ludoScene sets extra=double6 and breaks loop immediately on !optionsNow.length
            const sceneSrc39 = fs.readFileSync(path.join(process.cwd(), 'src', 'game', 'ludoScene.ts'), 'utf8');
            assert(
                sceneSrc39.includes('let extra = double6;') &&
                    sceneSrc39.includes('for (let guard = 0; guard < 4 && (!diceUsed[0] || !diceUsed[1]); guard++)') &&
                    sceneSrc39.includes('if (!optionsNow.length)'),
                'Section 39B: ludoScene cleanly preserves extra=double6 while bounding single-turn loop cleanly',
            );
        }

        // 39C: Base tokens on a 6 — a 6 that deploys a token counts as a legal play for the "remaining die" check
        {
            const withBase: Tokens = [
                [54, 55, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            const movesWithBase = legalMovesForTurn(withBase, 0, [6, 2], [false, false], active4);
            assert(
                movesWithBase.some((m) => m.tok === 0 && m.die === 1 && m.to === HOME) &&
                    movesWithBase.some((m) => m.tok === 2 && m.die === 0 && m.fromBase && m.to === 0),
                'Section 39C: [54,55,IN_BASE,IN_BASE] with [6,2] allows 54->56 on die 2 because remaining 6 deploys a base token',
            );

            const noBaseControl: Tokens = [
                [54, 55, HOME, HOME],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            assert(
                legalMovesForTurn(noBaseControl, 0, [6, 2], [false, false], active4).length === 0,
                'Section 39C Control: [54,55,HOME,HOME] with [6,2] blocks 54->56 because no base token exists for remaining 6',
            );

            const threeAt55WithBase: Tokens = [
                [55, 55, 55, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            const moves355 = legalMovesForTurn(threeAt55WithBase, 0, [6, 1], [false, false], active4);
            assert(
                moves355.some((m) => m.tok === 0 && m.die === 1 && m.to === HOME) &&
                    moves355.some((m) => m.tok === 3 && m.die === 0 && m.to === 0),
                'Section 39C: [55,55,55,IN_BASE] with [6,1] counts base-6 deploy as legal remaining die',
            );

            // Server execution verification
            const host39c = 'tok_sec39c_base6_12345678901234';
            const res39c = roomManager.createRoom(host39c, 'Sec39C', '👑', 'sock_39c', 90, 4, '10.0.3.41');
            roomManager.startGame(res39c.roomCode!, host39c);
            const room39c = roomManager.getRoom(res39c.roomCode!)!;
            room39c.currentTurn = 0;
            room39c.tokens = withBase.map((r) => r.slice());
            room39c.initialTurnTokens = withBase.map((r) => r.slice());
            room39c.dice = [6, 2];
            room39c.diceUsed = [false, false];
            room39c.turnObligation = evaluateCaptureObligation(room39c.tokens, 0, room39c.dice, active4);
            room39c.capturePromise = 0;

            const srvHome = roomManager.movePawn(room39c.code, host39c, 1, 0, 'gul', false);
            const srvDeploy = roomManager.movePawn(room39c.code, host39c, 0, 2, 'gul', false);
            assert(
                srvHome.ok && srvDeploy.ok && room39c.tokens[0][0] === HOME && room39c.tokens[0][2] === 0,
                'Section 39C Server: accepts 54->56 on die 2 followed by base deploy on die 6',
            );

            room39c.currentTurn = 0;
            room39c.tokens = noBaseControl.map((r) => r.slice());
            room39c.dice = [6, 2];
            room39c.diceUsed = [false, false];
            const srvBlocked = roomManager.movePawn(room39c.code, host39c, 1, 0, 'gul', false);
            assert(!srvBlocked.ok, 'Section 39C Server: rejects 54->56 when no base token exists for remaining 6');
        }

        // 39D: Penalty attribution — token that took capture #1 & skipped its own #2 goes back;
        // token that ONLY took capture #1 (while another token had #2 and skipped) STAYS.
        {
            const host39d = 'tok_sec39d_penattr_123456789012';
            const res39d = roomManager.createRoom(host39d, 'Sec39D', '👑', 'sock_39d', 90, 4, '10.0.3.42');
            roomManager.startGame(res39d.roomCode!, host39d);
            const room39d = roomManager.getRoom(res39d.roomCode!)!;

            // Part 1: Token 0 took #1 (6->10) AND had its own #2 (10->12), skipped by moving tok 1 -> tok 0 goes back!
            room39d.currentTurn = 0;
            room39d.tokens = [
                [6, 25, IN_BASE, IN_BASE],
                [(10 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [(12 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            room39d.initialTurnTokens = room39d.tokens.map((r) => r.slice());
            room39d.dice = [4, 2];
            room39d.diceUsed = [false, false];
            room39d.capturesTakenThisTurn = 0;
            room39d.tokensCapturedThisTurn = [];
            room39d.pendingSecondCaptureTokens = [];
            room39d.turnMovedToSquare = {};
            room39d.penalties = [0, 0, 0, 0];
            room39d.turnObligation = evaluateCaptureObligation(room39d.tokens, 0, room39d.dice, active4);
            room39d.capturePromise = room39d.turnObligation.required;

            const p1m1 = roomManager.movePawn(room39d.code, host39d, 0, 0, 'gul', false);
            assert(
                p1m1.ok && room39d.pendingSecondCaptureTokens?.join(',') === '0',
                'Section 39D (Same-token #2): pendingSecondCaptureTokens identifies tok 0 after capture #1',
            );
            const p1m2 = roomManager.movePawn(room39d.code, host39d, 1, 1, 'gul', false);
            assert(
                p1m2.ok &&
                    room39d.tokens[0][0] === IN_BASE &&
                    room39d.tokens[0][1] === 27 &&
                    room39d.penalties[0] === 1,
                'Section 39D (Same-token #2): tok 0 (took #1 and skipped its own #2) goes back to base',
            );

            // Part 2A: Token 0 ONLY took #1 (6->10), tok 1 had #2 (20->22), player uses die 2 on tok 0 (10->12) -> tok 0 STAYS, tok 1 goes back!
            room39d.currentTurn = 0;
            room39d.tokens = [
                [6, 20, 30, IN_BASE],
                [(10 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [(22 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            room39d.initialTurnTokens = room39d.tokens.map((r) => r.slice());
            room39d.dice = [4, 2];
            room39d.diceUsed = [false, false];
            room39d.capturesTakenThisTurn = 0;
            room39d.tokensCapturedThisTurn = [];
            room39d.pendingSecondCaptureTokens = [];
            room39d.turnMovedToSquare = {};
            room39d.penalties = [0, 0, 0, 0];
            room39d.turnObligation = evaluateCaptureObligation(room39d.tokens, 0, room39d.dice, active4);
            room39d.capturePromise = room39d.turnObligation.required;

            const p2am1 = roomManager.movePawn(room39d.code, host39d, 0, 0, 'gul', false); // tok 0 takes #1
            assert(
                p2am1.ok && room39d.pendingSecondCaptureTokens?.join(',') === '1',
                'Section 39D (Only took #1): pendingSecondCaptureTokens identifies ONLY tok 1, excluding tok 0',
            );
            const p2am2 = roomManager.movePawn(room39d.code, host39d, 1, 0, 'gul', false); // skip #2 by moving tok 0 further (10->12)
            assert(
                p2am2.ok &&
                    room39d.tokens[0][0] === 12 &&
                    room39d.tokens[0][1] === IN_BASE &&
                    room39d.penalties[0] === 1,
                'Section 39D (Only took #1, moved tok 0): tok 0 STAYS on board (12) while uncaptured candidate tok 1 goes back',
            );

            // Part 2B: Same setup, player uses die 2 on tok 2 (30->32) -> tok 0 STAYS at 10, tok 2 stays at 32, tok 1 goes back!
            room39d.currentTurn = 0;
            room39d.tokens = [
                [6, 20, 30, IN_BASE],
                [(10 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [(22 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            room39d.initialTurnTokens = room39d.tokens.map((r) => r.slice());
            room39d.dice = [4, 2];
            room39d.diceUsed = [false, false];
            room39d.capturesTakenThisTurn = 0;
            room39d.tokensCapturedThisTurn = [];
            room39d.pendingSecondCaptureTokens = [];
            room39d.turnMovedToSquare = {};
            room39d.penalties = [0, 0, 0, 0];
            room39d.turnObligation = evaluateCaptureObligation(room39d.tokens, 0, room39d.dice, active4);
            room39d.capturePromise = room39d.turnObligation.required;

            roomManager.movePawn(room39d.code, host39d, 0, 0, 'gul', false);
            const p2bm2 = roomManager.movePawn(room39d.code, host39d, 1, 2, 'gul', false);
            assert(
                p2bm2.ok &&
                    room39d.tokens[0][0] === 10 &&
                    room39d.tokens[0][2] === 32 &&
                    room39d.tokens[0][1] === IN_BASE &&
                    room39d.penalties[0] === 1,
                'Section 39D (Only took #1, moved tok 2): tok 0 STAYS at 10, tok 2 stays at 32, only tok 1 goes back',
            );
        }

        // 39E: Client and server give identical results for the same roll
        {
            const emittedRoll: { p: number; dice: [number, number]; movableTokens: { tok: number; die: number }[] }[] = [];
            roomManager.setBroadcastCallback((_room, event, payload) => {
                if (event === 'dice_rolled') {
                    emittedRoll.push({
                        p: payload.p,
                        dice: payload.dice,
                        movableTokens: payload.movableTokens,
                    });
                }
            });
            const origRandParity = Math.random;
            try {
                const host39e = 'tok_sec39e_parity_1234567890123';
                const res39e = roomManager.createRoom(host39e, 'Sec39E', '👑', 'sock_39e', 90, 4, '10.0.3.43');
                roomManager.startGame(res39e.roomCode!, host39e);
                const room39e = roomManager.getRoom(res39e.roomCode!)!;

                const parityScenarios: { name: string; tokens: Tokens; dice: [number, number] }[] = [
                    {
                        name: 'Base-6 deploy keeping second die legal',
                        tokens: [
                            [54, 55, IN_BASE, IN_BASE],
                            [10, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        ],
                        dice: [6, 2],
                    },
                    {
                        name: 'Lone active runner combined HOME',
                        tokens: [
                            [49, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        ],
                        dice: [4, 3],
                    },
                    {
                        name: 'Lucky 7 conversion from colored path + base',
                        tokens: [
                            [52, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        ],
                        dice: [4, 3], // converts to [6, 6]!
                    },
                    {
                        name: 'Compulsory 2-capture quota on open track',
                        tokens: [
                            [6, 20, IN_BASE, IN_BASE],
                            [(10 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                            [(22 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        ],
                        dice: [4, 2],
                    },
                    {
                        name: 'Final outside runner [51,52,53,45] on [6,6] 0-moves',
                        tokens: [
                            [51, 52, 53, 45],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        ],
                        dice: [6, 6],
                    },
                    {
                        name: '3 active tokens in colored stretch dead-die block',
                        tokens: [
                            [53, 54, 55, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                            [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        ],
                        dice: [4, 1],
                    },
                ];

                for (const sc of parityScenarios) {
                    room39e.currentTurn = 0;
                    room39e.tokens = sc.tokens.map((r) => r.slice());
                    room39e.dice = null;
                    room39e.diceUsed = [false, false];
                    emittedRoll.length = 0;

                    const randQueue = [(sc.dice[0] - 0.5) / 6, (sc.dice[1] - 0.5) / 6];
                    let qIdx = 0;
                    Math.random = () => randQueue[qIdx++ % randQueue.length];

                    const srvRoll = roomManager.rollDice(room39e.code, host39e);
                    assert(srvRoll.ok && !!srvRoll.dice, `Section 39E [${sc.name}]: server rollDice succeeded`);

                    const effectiveDice = srvRoll.dice!;
                    const clientLucky = isLuckySum(sc.dice[0], sc.dice[1]) && luckySevenAllowed(sc.tokens, 0);
                    const expectedClientDice: [number, number] = clientLucky ? [6, 6] : sc.dice;
                    assert(
                        effectiveDice[0] === expectedClientDice[0] && effectiveDice[1] === expectedClientDice[1],
                        `Section 39E [${sc.name}]: client/server rolled dice match (${effectiveDice.join(',')})`,
                    );

                    const clientMoves = legalMovesForTurn(sc.tokens, 0, effectiveDice, [false, false], active4).map(
                        (m) => `${m.tok}:${m.die}`,
                    );
                    const serverMoves = (emittedRoll[0]?.movableTokens || []).map((m) => `${m.tok}:${m.die}`);
                    assert(
                        clientMoves.join(',') === serverMoves.join(','),
                        `Section 39E [${sc.name}]: client & server movableTokens match (${clientMoves.join(',')})`,
                    );

                    const clientOb = evaluateCaptureObligation(sc.tokens, 0, effectiveDice, active4);
                    const serverOb = room39e.turnObligation!;
                    assert(
                        clientOb.required === serverOb.required &&
                            clientOb.capturableTokens === serverOb.capturableTokens &&
                            clientOb.candidateTokenIndices.join(',') === serverOb.candidateTokenIndices.join(','),
                        `Section 39E [${sc.name}]: client & server capture obligation match`,
                    );
                }
            } finally {
                Math.random = origRandParity;
                roomManager.setBroadcastCallback(() => {});
            }
        }

        // 39F: The AI uses the exact same legalMovesForTurn legal-move list
        {
            const aiBoards: { label: string; tokens: Tokens; dice: [number, number]; diceUsed: [boolean, boolean] }[] = [
                {
                    label: 'Complete-roll base-6 deploy',
                    tokens: [
                        [54, 55, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    dice: [6, 2],
                    diceUsed: [false, false],
                },
                {
                    label: 'Lone runner combined HOME',
                    tokens: [
                        [49, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    dice: [4, 3],
                    diceUsed: [false, false],
                },
                {
                    label: '2-capture mandatory chain',
                    tokens: [
                        [6, 20, IN_BASE, IN_BASE],
                        [(10 - 13 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                        [(22 - 26 + 52) % 52, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    dice: [4, 2],
                    diceUsed: [false, false],
                },
                {
                    label: '2-token pair capture',
                    tokens: [
                        [6, 8, IN_BASE, IN_BASE],
                        [(10 - 13 + 52) % 52, (10 - 13 + 52) % 52, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    dice: [4, 2],
                    diceUsed: [false, false],
                },
                {
                    label: 'Mid-turn second die only',
                    tokens: [
                        [52, 54, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                        [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                    ],
                    dice: [4, 2],
                    diceUsed: [true, false],
                },
            ];

            const host39f = 'tok_sec39f_ailegal_123456789012';
            const res39f = roomManager.createRoom(host39f, 'Sec39F', '🤖', 'sock_39f', 90, 4, '10.0.3.44');
            roomManager.startGame(res39f.roomCode!, host39f);
            const room39f = roomManager.getRoom(res39f.roomCode!)!;

            for (const b of aiBoards) {
                const legal = legalMovesForTurn(b.tokens, 0, b.dice, b.diceUsed, active4);
                assert(legal.length > 0, `Section 39F [${b.label}]: has legal moves`);
                const ob = evaluateCaptureObligation(b.tokens, 0, b.dice, active4, b.diceUsed);
                const picked = pickBestAIMove(b.tokens, 0, legal, active4, b.dice, b.diceUsed, ob, 0);
                const inLegalList = legal.some(
                    (m) =>
                        m.tok === picked.move.tok &&
                        m.die === picked.move.die &&
                        m.to === picked.move.to &&
                        m.value === picked.move.value &&
                        Boolean(m.combined) === Boolean(picked.move.combined),
                );
                assert(inLegalList, `Section 39F [${b.label}]: pickBestAIMove strictly picks from legalMovesForTurn`);

                // Server movePawn accepts the AI's picked move identically
                room39f.currentTurn = 0;
                room39f.tokens = b.tokens.map((r) => r.slice());
                room39f.initialTurnTokens = b.tokens.map((r) => r.slice());
                room39f.dice = b.dice;
                room39f.diceUsed = [b.diceUsed[0], b.diceUsed[1]];
                room39f.turnObligation = ob;
                room39f.capturePromise = ob.required;
                const srvMoveRes = roomManager.movePawn(
                    room39f.code,
                    host39f,
                    picked.move.die,
                    picked.move.tok,
                    'gul',
                    false,
                );
                assert(srvMoveRes.ok, `Section 39F [${b.label}]: server movePawn accepts AI move cleanly`);
            }

            // Confirm both client (ludoScene.ts) and server (roomManager.ts) pass legalMovesForTurn to pickBestAIMove
            const sceneSrc39f = fs.readFileSync(path.join(process.cwd(), 'src', 'game', 'ludoScene.ts'), 'utf8');
            const roomSrc39f = fs.readFileSync(path.join(process.cwd(), 'server', 'roomManager.ts'), 'utf8');
            assert(
                sceneSrc39f.includes('return legalMovesForTurn(tokens, p, dice, diceUsed, active);') &&
                    sceneSrc39f.includes('optionsNow = movesFor(p);') &&
                    roomSrc39f.includes('legalMovesForTurn(room.tokens, botIdx, room.dice, room.diceUsed, activeBools)'),
                'Section 39F: both client AI (ludoScene.ts) and server AI (roomManager.ts) feed legalMovesForTurn directly into pickBestAIMove',
            );
        }
    }

    // ============================================================================
    // Test 40: Lone Token "GUL OR PASS?" on ALL Finishes (1+1 split, [1,6], Double-Click) + 4th-Token Win Skip
    // ============================================================================
    {
        console.log('Running Test 40: Lone Token Gul or Pass All-Cases & 4th-Token Win Skip...');
        const active4: [boolean, boolean, boolean, boolean] = [true, true, true, true];
        const sec40Events: { event: string; payload: any }[] = [];
        roomManager.setBroadcastCallback((_c, ev, pl) => sec40Events.push({ event: ev, payload: pl }));

        // 40A: Single-click 1 + 1 split on lone active token ([54, -1, -1, -1] & [56, 56, 54, -1]) prompts Gul or Pass before 56
        {
            const b1: Tokens = [
                [54, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            assert(
                shouldPromptGulChoice(b1, 0, 1, 0, [1, 1], b1, 0) === false,
                'Section 40A: First 1 of 1+1 (54 -> 55) does NOT open Gul or Pass yet',
            );
            const afterStep1: Tokens = b1.map((r) => r.slice());
            afterStep1[0][0] = 55;
            assert(
                shouldPromptGulChoice(afterStep1, 0, 1, 1, [1, 1], b1, 0) === true,
                'Section 40A: Second 1 of 1+1 split (55 -> 56) opens Gul or Pass for lone active token',
            );
            assert(
                resolveAutoPlayGulAction(afterStep1, 0, { tok: 0, die: 1, value: 1 }, [1, 1], true) === 'pass',
                'Section 40A: Timeout auto-play still resolves single-die 1+1 Gul finish as PASS',
            );

            // Also with 2 already finished + 1 active + 1 still in base ([56, 56, 55, -1])
            const twoDoneOneActive: Tokens = [
                [HOME, HOME, 55, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            assert(
                shouldPromptGulChoice(twoDoneOneActive, 0, 1, 1, [1, 1], twoDoneOneActive, 2) === true,
                'Section 40A: 3rd token (with 1 still in base) finishing 55 -> 56 on single die 1 still opens Gul or Pass',
            );
        }

        // 40B: [1, 6] with lone active token (both 49->50->56 split AND 55->56 with base deployable 6 AND 49+7 double-click)
        {
            // Case 1: [55, -1, -1, -1] + [1, 6]
            const b55: Tokens = [
                [55, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            const m55 = legalMovesForTurn(b55, 0, [1, 6], [false, false], active4);
            assert(
                m55.some((m) => m.tok === 0 && m.die === 0 && m.to === HOME) &&
                    m55.some((m) => m.tok === 1 && m.die === 1 && m.fromBase && m.to === 0),
                'Section 40B: [55,-1,-1,-1] + [1,6] allows single-click 55->56 on die 1 because 6 deploys base token',
            );
            assert(
                shouldPromptGulChoice(b55, 0, 1, 0, [1, 6], b55, 0) === true,
                'Section 40B: [55,-1,-1,-1] + [1,6] single-click 55->56 triggers Gul or Pass',
            );

            // Case 2: [49, -1, -1, -1] + [1, 6] split (49->50 on 1, then 50->56 on 6) + double-click (49+7=56)
            const b49: Tokens = [
                [49, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            const comb49 = findCombinedSprintMove(b49, 0, 0, [1, 6], [false, false], active4);
            assert(
                !!comb49 &&
                    comb49.to === HOME &&
                    shouldPromptGulChoice(b49, 0, comb49.value, comb49.die, [1, 6], b49, 0) === true,
                'Section 40B: [49,-1,-1,-1] + [1,6] double-click combined 7 triggers Gul or Pass',
            );
            const b50: Tokens = [
                [50, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            assert(
                shouldPromptGulChoice(b50, 0, 6, 1, [1, 6], b49, 0) === true,
                'Section 40B: [49,-1,-1,-1] + [1,6] split (50 -> 56 on die 6) also triggers Gul or Pass',
            );
        }

        // 40C: 4th / final winning token ALWAYS skips Gul or Pass and wins immediately
        {
            const winFrom55: Tokens = [
                [HOME, HOME, HOME, 55],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            assert(
                shouldPromptGulChoice(winFrom55, 0, 1, 1, [1, 1], winFrom55, 3) === false,
                'Section 40C: 4th/final winning token reaching 56 via 1+1 split skips Gul or Pass',
            );
            assert(
                resolveAutoPlayGulAction(winFrom55, 0, { tok: 3, die: 1, value: 1 }, [1, 1], true) === 'gul',
                'Section 40C: 4th/final winning token never auto-PASSes on timeout (finishes & wins)',
            );

            const winFrom50: Tokens = [
                [HOME, HOME, HOME, 50],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            assert(
                shouldPromptGulChoice(winFrom50, 0, 6, 2, [4, 2], winFrom50, 3) === false,
                'Section 40C: 4th/final winning token reaching 56 via double-click combined skips Gul or Pass',
            );

            const winFrom49Split: Tokens = [
                [HOME, HOME, HOME, 50],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
                [IN_BASE, IN_BASE, IN_BASE, IN_BASE],
            ];
            assert(
                shouldPromptGulChoice(winFrom49Split, 0, 6, 1, [1, 6], winFrom49Split, 3) === false,
                'Section 40C: 4th/final winning token reaching 56 via [1,6] split skips Gul or Pass',
            );
        }

        // 40D: Online Host & Guest server execution parity for 1+1 pass, [1,6] gul/pass, and 4th-token direct win
        {
            const host40 = 'tok_sec40_host_1234567890123456';
            const guest40 = 'tok_sec40_guest_123456789012345';
            const res40 = roomManager.createRoom(host40, 'Sec40Host', '👑', 'sock_40h', 90, 4, '10.0.4.1');
            const join40 = roomManager.joinRoom(res40.roomCode!, guest40, 'Sec40Guest', '🦁', 'sock_40g', '10.0.4.2');
            assert(join40.ok, 'Section 40D: Guest joined room');
            roomManager.startGame(res40.roomCode!, host40);
            const r40 = roomManager.getRoom(res40.roomCode!)!;
            r40.phase = 'playing';

            // Guest (seat 1) splits [1,1] at [54, -1, -1, -1], then chooses PASS on die 1 -> stays at 55!
            r40.currentTurn = 1;
            r40.tokens[1] = [54, IN_BASE, IN_BASE, IN_BASE];
            r40.initialTurnTokens = r40.tokens.map((r) => r.slice());
            r40.dice = [1, 1];
            r40.diceUsed = [false, false];

            const gStep1 = roomManager.movePawn(r40.code, guest40, 0, 0, 'gul', false);
            assert(gStep1.ok && r40.tokens[1][0] === 55, 'Section 40D: Online Guest plays first 1 of [1,1] (54 -> 55)');
            sec40Events.length = 0;
            const gStep2Pass = roomManager.movePawn(r40.code, guest40, 1, 0, 'pass', false);
            const gPassEvt = sec40Events.find((e) => e.event === 'pawn_moved' && e.payload?.passed === true);
            assert(
                gStep2Pass.ok &&
                    r40.tokens[1][0] === 55 &&
                    r40.diceUsed[0] &&
                    r40.diceUsed[1] &&
                    !!gPassEvt &&
                    gPassEvt.payload.p === 1 &&
                    gPassEvt.payload.dieIndex === 1,
                'Section 40D: Online Guest choosing PASS on 2nd die of [1,1] keeps token at 55 & broadcasts passed: true',
            );

            // Host (seat 0) has [55, -1, -1, -1] + [1, 6], plays 55->56 on die 0 with 'gul', then deploys token 1 on die 1 (6)
            r40.currentTurn = 0;
            r40.tokens[0] = [55, IN_BASE, IN_BASE, IN_BASE];
            r40.initialTurnTokens = r40.tokens.map((r) => r.slice());
            r40.dice = [1, 6];
            r40.diceUsed = [false, false];
            const hGul1 = roomManager.movePawn(r40.code, host40, 0, 0, 'gul', false);
            assert(
                hGul1.ok && r40.tokens[0][0] === HOME && r40.diceUsed[0] && !r40.diceUsed[1] && r40.hadCaptureOrHomeThisTurn,
                'Section 40D: Online Host finishes lone token on die 1 of [1,6] and retains die 6 + Gul bonus',
            );
            const hDeploy6 = roomManager.movePawn(r40.code, host40, 1, 1, 'gul', false);
            assert(
                hDeploy6.ok && r40.tokens[0][1] === 0 && r40.diceUsed[0] && r40.diceUsed[1],
                'Section 40D: Online Host deploys base token on remaining 6 after choosing Gul',
            );

            // Host 4th/final winning token at [56, 56, 56, 49] + [1, 6]: 49 -> 50 keeps match playing, then 50 -> 56 rejects PASS and wins directly!
            r40.currentTurn = 0;
            r40.tokens[0] = [HOME, HOME, HOME, 49];
            r40.initialTurnTokens = r40.tokens.map((r) => r.slice());
            r40.dice = [1, 6];
            r40.diceUsed = [false, false];
            r40.hadCaptureOrHomeThisTurn = false;
            assert(
                roomManager.movePawn(r40.code, host40, 0, 3, 'gul', false).ok &&
                    r40.tokens[0][3] === 50 &&
                    r40.phase === 'playing' &&
                    r40.winner === null,
                'Host moves 4th token 49 -> 50 while game stays in playing phase',
            );
            const rejectWinPass = roomManager.movePawn(r40.code, host40, 1, 3, 'pass', false);
            assert(
                !rejectWinPass.ok && (rejectWinPass.error || '').includes('Gul or Pass'),
                'Section 40D: Server rejects PASS on 4th/final winning token entering 56',
            );
            const acceptWinGul = roomManager.movePawn(r40.code, host40, 1, 3, 'gul', false);
            assert(
                acceptWinGul.ok && r40.tokens[0][3] === HOME && hasWon(r40.tokens, 0) && r40.winner === 0,
                'Section 40D: Server completes 4th/final token directly and awards immediate win',
            );
        }

        // 40E: How to Play Guide updated in English & all 20 supported languages
        {
            const enCards = buildHowToPlayCards('en');
            const enW3 = enCards.find((c) => c.stepNumber === 3)!;
            const enG9 = enCards.find((c) => c.guideNumber === 9)!;
            assert(
                enW3.bullets!.some((b) => b.includes('[1, 6]') && b.includes('4th/final')) &&
                    enG9.content.includes('1+1 or [1, 6]') &&
                    enG9.content.includes('4th/final token entering Gul to win'),
                'Section 40E: English Step 3 & Guide 9 document lone-token 1+1/[1,6]/double-click Gul prompt & 4th-token win skip',
            );
            for (const lc of ['zh', 'hi', 'es', 'fr', 'ar', 'bn', 'pt', 'ru', 'ur', 'id', 'de', 'ja', 'tr', 'vi', 'ko', 'it', 'fa', 'ta', 'te']) {
                const cards = buildHowToPlayCards(lc);
                const w3 = cards.find((c) => c.stepNumber === 3)!;
                const g9 = cards.find((c) => c.guideNumber === 9)!;
                const pat16 = lc === 'bn' ? '[১, ৬]' : lc === 'fa' ? '[۱, ۶]' : '[1, 6]';
                const pat56 = lc === 'bn' ? '৫৬' : lc === 'fa' ? '۵۶' : '56';
                assert(
                    w3.bullets![3].includes(pat16) && g9.content.includes(pat16) && g9.content.includes(pat56),
                    `Section 40E: Translated How-to-Play Guide (${lc}) reflects updated lone-token & [1, 6] Gul or Pass rules`,
                );
            }
        }
        roomManager.setBroadcastCallback(() => {});
    }

    console.log('🎉 ALL LUDO RULES & PENALTY & GUL TESTS PASSED SUCCESSFULLY!');
    process.exit(0);
}

void runAsyncRoomCodeTests();
