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
    evaluateCaptureObligation,
    offendingTokensForPenalty,
    luckySevenAllowed,
    getMatchLeader,
    evaluateRivalryState,
    createEmptyGrudges,
    recordCaptureGrudge,
    decrementSeatGrudge,
    isEntrySquareThreatened,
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
    drawToken3D,
    getTokenLocomotion,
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
import { buildHowToPlayCards, HOW_TO_PLAY_CARDS } from '../src/ui/TutorialModal';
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

    // 6B: When total/pair capture option exists (required = 1), taking 1 capture satisfies obligation (no penalty)
    room.tokens = newTokens();
    room.tokens[0][0] = 6;  // 6 + 4 = 10 (single-die option OR 6+4+2=12 total option)
    room.tokens[1][0] = (10 - 13 + 52) % 52;
    room.tokens[2][0] = (12 - 26 + 52) % 52;
    room.initialTurnTokens = room.tokens.map((r) => r.slice());
    room.dice = [4, 2];
    room.turnObligation = evaluateCaptureObligation(room.tokens, 0, room.dice, active);
    assert(room.turnObligation.hasTotal && room.turnObligation.required === 1, 'Total capture option sets required = 1');
    room.capturePromise = room.turnObligation.required;
    room.capturesTakenThisTurn = 1;
    room.tokensCapturedThisTurn = [0];
    const exemptedTotal = roomManager.checkAndApplyMissedCapturePenalty(room);
    assert(!exemptedTotal, 'Server does NOT penalize when total option exists (required = 1) and 1 capture was made');

    // 6C: Two independent single-die captures (no total, no pair) -> required = 2.
    // Taking only 1 of 2 sends ONLY the option token that did not capture back to base.
    room.tokens = newTokens();
    room.tokens[0][0] = 6;  // +4 -> 10 captures P1[0]; +2 -> 8 (nothing); total 12 (nothing)
    room.tokens[0][1] = 20; // +2 -> 22 captures P2[0]; +4 -> 24 (nothing); total 26 (nothing)
    room.tokens[1][0] = (10 - 13 + 52) % 52;
    room.tokens[2][0] = (22 - 26 + 52) % 52;
    room.initialTurnTokens = room.tokens.map((r) => r.slice());
    room.dice = [4, 2];
    room.turnObligation = evaluateCaptureObligation(room.tokens, 0, room.dice, active);
    assert(room.turnObligation.required === 2, 'Independent single-die captures without total/pair set required = 2');
    room.capturePromise = room.turnObligation.required;
    room.tokens[0][0] = 10; // token 0 made its capture
    room.capturesTakenThisTurn = 1;
    room.tokensCapturedThisTurn = [0];
    const partialPenalty = roomManager.checkAndApplyMissedCapturePenalty(room);
    assert(partialPenalty, 'Server penalizes when captures made (1) < required (2)');
    assert(room.tokens[0][0] === 10, 'Token 0 that captured stays on board');
    assert(room.tokens[0][1] === IN_BASE, 'Only non-capturing option token 1 goes back to base');

    // 6D: Same scenario, 0 captures taken -> BOTH option tokens go back to base
    room.tokens[0][0] = 6;
    room.tokens[0][1] = 20;
    room.initialTurnTokens = room.tokens.map((r) => r.slice());
    room.turnObligation = evaluateCaptureObligation(room.tokens, 0, room.dice, active);
    room.capturesTakenThisTurn = 0;
    room.tokensCapturedThisTurn = [];
    const bothPenalty = roomManager.checkAndApplyMissedCapturePenalty(room);
    assert(bothPenalty, 'Server penalizes when 0 < required (2)');
    assert(room.tokens[0][0] === IN_BASE && room.tokens[0][1] === IN_BASE, 'Every option token that did not capture goes back to base');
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

    // 13C: Both a combined-total capture AND two independent single-die captures exist -> required = 1
    const combAndDualToks = newTokens();
    combAndDualToks[0][0] = 6; // +4->10 (P1[0]), +2->8; combined +6->12 (P3[0])!
    combAndDualToks[0][1] = 20; // +2->22 (P2[0])
    combAndDualToks[1][0] = (10 - 13 + 52) % 52;
    combAndDualToks[2][0] = (22 - 26 + 52) % 52;
    combAndDualToks[3][0] = (12 - 39 + 52) % 52;
    const combAndDualOb = evaluateCaptureObligation(combAndDualToks, 0, [4, 2], active);
    assert(
        combAndDualOb.combinedCaptures.length > 0 && combAndDualOb.required === 1,
        'When combinedCaptures exists alongside dual single-die options, required = 1 so executing combined capture is unpenalized',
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

// Test 21: 20 Languages, 20 12x10 Native Dialogue Packs, Male/Female Phrasing & Localized 18 How-to-Play Cards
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
        assert(cards.length === 18, `buildHowToPlayCards('${l.code}') returns 18 cards`);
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
    assert(HUMAN_KINDS.length === 10, `10 Human 3D action characters registered (got ${HUMAN_KINDS.length})`);
    assert(ANIMAL_KINDS.length === 10, `10 Articulated 3D animal characters registered (got ${ANIMAL_KINDS.length})`);
    assert(TOKEN_STYLE_LIST.length === 34, `34 Token styles registered (default + hero_mix + 10 Marvel heroes + human_mix + 10 humans + animal_mix + 10 animals, got ${TOKEN_STYLE_LIST.length})`);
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
    assert(BGM_TRACKS.length === 11, `11 BGM tracks registered (10 MP3 + Superhero Orchestra, got ${BGM_TRACKS.length})`);
    assert(BGM_TRACKS.some((t) => t.id === DEFAULT_BGM_TRACK), 'DEFAULT_BGM_TRACK matches a valid bundled soundtrack');
    assert(BGM_TRACKS.some((t) => t.id === 'heroic-cinema' && t.url === 'synth:heroic-cinema'), 'Superhero Orchestra track uses WebAudio synthesizer');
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

        const heatB = newTokens();
        heatB[0] = [HOME, HOME, 12, IN_BASE]; // 56%
        heatB[1] = [HOME, HOME, IN_BASE, IN_BASE]; // 50% (margin 6, leader >= 55 -> heat)
        const rHeat1 = evaluateRivalryState(heatB, -1, [true, true, true, true]);
        assert(rHeat1.tier === 'heat', `evaluateRivalryState triggers 'heat' at leaderPct=${rHeat1.leaderPct}%`);

        const heatB2 = newTokens();
        heatB2[0] = [HOME, 12, IN_BASE, IN_BASE]; // ~31%
        heatB2[1] = [10, IN_BASE, IN_BASE, IN_BASE]; // ~5% (margin >= 12 -> heat)
        const rHeat2 = evaluateRivalryState(heatB2, -1, [true, true, true, true]);
        assert(rHeat2.tier === 'heat', `evaluateRivalryState triggers 'heat' at >=30% with margin=${rHeat2.leadMargin}%`);

        const dethroneB = newTokens();
        dethroneB[0] = [HOME, HOME, HOME, IN_BASE]; // 75%
        dethroneB[1] = [HOME, HOME, IN_BASE, IN_BASE]; // 50%
        const rDet1 = evaluateRivalryState(dethroneB, -1, [true, true, true, true]);
        assert(rDet1.tier === 'dethrone', `evaluateRivalryState triggers 'dethrone' at leaderPct=${rDet1.leaderPct}%`);

        const dethroneB2 = newTokens();
        dethroneB2[0] = [HOME, HOME, IN_BASE, IN_BASE]; // 50%
        dethroneB2[1] = [HOME, IN_BASE, IN_BASE, IN_BASE]; // 25% (margin 25 >= 20 -> dethrone)
        const rDet2 = evaluateRivalryState(dethroneB2, -1, [true, true, true, true]);
        assert(rDet2.tier === 'dethrone', `evaluateRivalryState triggers 'dethrone' at >=45% & margin=${rDet2.leadMargin}%`);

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
        // Even if selDie defaulted to die 1 (the 2 die), unconfirmed pawn tap prioritizes combined 7 -> 54
        const tapCombined = resolvePawnTapMove(splitRoom.tokens, 0, 0, opts52, 1, false, splitRoom.dice, splitRoom.diceUsed);
        assert(
            !!tapCombined && tapCombined.die === 2 && tapCombined.to === 54,
            'Tapping lone token at 47 with [5,2] resolves to combined 7 (pos 54) instead of splitting into 2',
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

        // 26C: Lone token inside coloured stretch (51) rolling [3, 2] moves combined 5 into Gul and triggers Gul or Pass prompt
        const stretchToks = newTokens();
        stretchToks[0] = [COLORED_PATH_START_POS, IN_BASE, IN_BASE, IN_BASE];
        const dice32: [number, number] = [3, 2];
        const opts32 = legalMovesForTurn(stretchToks, 0, dice32, [false, false], active4);
        const tapGul32 = resolvePawnTapMove(stretchToks, 0, 0, opts32, 0, false, dice32, [false, false]);
        assert(
            !!tapGul32 && tapGul32.die === 2 && tapGul32.to === CENTER_HOME_POS,
            'Tapping lone token at 51 with [3,2] resolves to combined 5 (CENTER_HOME_POS 56)',
        );
        assert(
            shouldPromptGulChoice(stretchToks, 0, tapGul32!.value, tapGul32!.die, dice32) === true,
            'Lone token at 51 reaching Gul via combined [3,2] triggers Gul or Pass prompt',
        );
        // If user explicitly split 3 first (51 -> 54), remaining single die 2 -> 56 enters directly without prompt
        stretchToks[0][0] = 54;
        assert(
            shouldPromptGulChoice(stretchToks, 0, 2, 1, dice32) === false,
            'Remaining single die 2 finishing after split does NOT trigger Gul or Pass prompt',
        );

        // 26D: Lone token 3 steps from Gul (53) rolling [3, 5] has 0 legal moves and auto-passes without modal
        const strandedToks = newTokens();
        strandedToks[0] = [53, IN_BASE, IN_BASE, IN_BASE];
        const opts35 = legalMovesForTurn(strandedToks, 0, [3, 5], [false, false], active4);
        assert(opts35.length === 0, 'Lone token at 53 rolling [3,5] has 0 legal moves (auto-passes without modal)');
        assert(
            shouldPromptGulChoice(strandedToks, 0, 3, 0, [3, 5]) === false,
            'Unplayable single-die 3 on lone token never triggers Gul or Pass prompt',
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
        const twoColRes = roomManager.createRoom('tok_two_col_gul_12345678901234', 'TwoColHost', '👑', 'sock_tcg');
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
        const toRes = roomManager.createRoom('tok_timeout_gul_host_123456789', 'TimeoutHost', '👑', 'sock_tog');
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
                w3Card.bullets?.some((b) => b.includes('1 active runner') && b.includes('auto-PASS')) === true,
            'HOW_TO_PLAY_CARDS Step 3 (Turn Sequence) accurately explains 1 active runner Gul or Pass & timeout auto-PASS',
        );
        assert(
            !!g9Card &&
                g9Card.content.includes('1 active runner') &&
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
                g2Card.content.includes('final 4th outside token') &&
                g2Card.content.includes('USE total'),
            'HOW_TO_PLAY_CARDS Guide 2 accurately documents Full-Roll Entry Rule & Final Outside Runner combined sprint',
        );
        assert(
            !!g13Card && g13Card.content.includes('no unspent dice left behind'),
            'HOW_TO_PLAY_CARDS Guide 13 accurately documents Full-Roll win validation',
        );
        const urCards = buildHowToPlayCards('ur');
        const urG2 = urCards.find((c) => c.guideNumber === 2);
        assert(
            !!urG2 && urG2.content.includes('56') && urG2.title.includes('مکمل رول'),
            'Urdu How To Play Guide 2 accurately documents Full-Roll Entry & Final Outside Runner rule',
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

    // Test 27: Marvel Heroes Token Roster, Ad-Unlock Gating, Locomotion, AI Seat Pool & Full-Screen Celebration
    {
        assert(MARVEL_HERO_KINDS.length === 10, 'All 10 individual Marvel Hero IDs are registered');
        assert(VALID_TOKEN_STYLE_IDS.has('hero_mix'), 'hero_mix is included in VALID_TOKEN_STYLE_IDS');
        for (const hero of MARVEL_HERO_KINDS) {
            assert(VALID_TOKEN_STYLE_IDS.has(hero) && isMarvelHeroKind(hero), `${hero} is valid and recognized as Marvel hero`);
            assert(normalizeTokenStyleId(hero) === hero, `${hero} normalizes cleanly`);
            const badge = getTokenDisplayBadge(hero);
            assert(badge.emoji.length > 0 && badge.title.length > 0 && badge.title !== 'Classic Pawn', `${hero} has display badge (${badge.emoji} ${badge.title})`);
        }
        assert(TOKEN_STYLE_LIST.filter((t) => t.category === 'marvel').length === 11, 'TOKEN_STYLE_LIST contains 11 Marvel entries (hero_mix + 10 heroes)');

        // Default progression keeps Marvel entries locked until unlocked via Ad/Daily/Bonus spin
        const initProg = getProgression();
        assert(initProg.unlockedTokens.includes('default'), 'default token starts unlocked in progression');
        assert(!isTokenUnlocked('hero_iron'), 'hero_iron starts locked behind ad-unlock gating');
        const unlockedRes = unlockSpecificItem('token', 'hero_iron');
        assert(unlockedRes.itemId === 'hero_iron' && isTokenUnlocked('hero_iron'), 'unlockSpecificItem unlocks hero_iron in progression catalog');

        // 4-seat hero_mix mapping & non-duplicate AI seat assignments
        const mixSeats = [0, 1, 2, 3].map((s) => resolveSeatTokenKind('hero_mix', s));
        assert(
            mixSeats.join(',') === MARVEL_MIX_BY_SEAT.join(','),
            'hero_mix resolves all 4 seats to Iron Man, Spider-Man, Captain America, Thor',
        );
        const matchMix = [0, 1, 2, 3].map((s) => resolveMatchSeatTokenKind('hero_mix', s, [false, true, true, true], 12));
        assert(new Set(matchMix).size === 4 && matchMix.every((k) => isMarvelHeroKind(k)), 'resolveMatchSeatTokenKind(hero_mix) assigns 4 distinct Marvel heroes across 1 human + 3 AI seats');
        const matchIron = [0, 1, 2, 3].map((s) => resolveMatchSeatTokenKind('hero_iron', s, [false, true, true, true], 12));
        assert(matchIron[0] === 'hero_iron' && new Set(matchIron).size === 4 && matchIron.every((k) => isMarvelHeroKind(k)), 'resolveMatchSeatTokenKind(hero_iron) keeps seat 0 Iron Man and gives AI seats 3 distinct Marvel heroes');

        // Locomotion profiles across all 10 Marvel Heroes (ZERO vertical idle jumping!)
        for (const flyHero of ['hero_iron', 'hero_thor', 'hero_strange', 'hero_scarlet'] as const) {
            const loco = getTokenLocomotion(flyHero);
            assert(loco.mode === 'fly' && loco.movableBounce === 0, `${flyHero} uses continuous fly locomotion with zero idle jump`);
        }
        assert(getTokenLocomotion('hero_spidey').mode === 'swing' && getTokenLocomotion('hero_spidey').movableBounce === 0, 'hero_spidey uses acrobatic web-swing locomotion with zero idle jump');
        assert(getTokenLocomotion('hero_hulk').mode === 'leap' && getTokenLocomotion('hero_hulk').movableBounce === 0, 'hero_hulk uses heavy Gamma Leap locomotion with zero idle jump');
        for (const walkHero of ['hero_cap', 'hero_panther', 'hero_widow', 'hero_wolverine'] as const) {
            const loco = getTokenLocomotion(walkHero);
            assert(loco.mode === 'walk' && loco.hop === 0 && loco.movableBounce === 0, `${walkHero} uses grounded sprint locomotion with zero hop/bounce`);
        }
        assert(BGM_TRACKS.some((tr) => tr.id === 'heroic-cinema'), 'BGM_TRACKS includes synthesized Superhero Orchestra track');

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

    // Test 30: Marvel Hero 3D-Cinematic WebGL Shader Celebration, Camera Shake & Headless Fallback
    {
        const indices = MARVEL_HERO_KINDS.map((k) => getMarvelHeroShaderIndex(k));
        assert(
            new Set(indices).size === 10 && indices[0] === 0 && indices[9] === 9,
            'getMarvelHeroShaderIndex maps all 10 Marvel Heroes to unique indices 0..9',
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
            'GLSL shaders include procedural Voronoi crater fissures, Mjolnir arc bolts, and repulsor flare branches',
        );

        const hulkSlam = computeMarvelVictoryCameraShake('hero_hulk', 0.05, false);
        const thorStrike = computeMarvelVictoryCameraShake('hero_thor', 0.05, false);
        const hulkReduced = computeMarvelVictoryCameraShake('hero_hulk', 0.05, true);
        assert(
            Math.hypot(hulkSlam.x, hulkSlam.y) > 4 && hulkSlam.impactPulse > 0.7,
            'Hulk seismic slam generates intense screen shake and impactPulse',
        );
        assert(
            Math.hypot(thorStrike.x, thorStrike.y) > 2 && thorStrike.impactPulse > 0.6,
            'Thor Mjolnir strike generates lightning thunderclap screen shake',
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
        assert(fallbackFillOps >= 10, 'Fallback renderer paints radial superhero aura backdrop for all 10 heroes');
        vfxCtrl.destroy();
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

            // Tap prioritization + AI pick + Gul prompt exclusion
            const tapMove = resolvePawnTapMove(b, 0, 0, moves, 1, false, scenario.roll, [false, false]);
            assert(
                !!tapMove && tapMove.die === 2 && tapMove.to === scenario.expectedCombinedTo,
                `resolvePawnTapMove cleanly resolves final outside runner tap to combined sprint (${scenario.startPos} -> ${scenario.expectedCombinedTo})`,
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

    console.log('🎉 ALL LUDO RULES & PENALTY & GUL TESTS PASSED SUCCESSFULLY!');
    process.exit(0);
}

void runAsyncRoomCodeTests();
