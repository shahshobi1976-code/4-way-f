import {
    HOME,
    IN_BASE,
    RIVALRY_THRESHOLDS,
    calculateProgress as clientCalculateProgress,
    evaluateRivalryState,
    newTokens,
    percent,
    tokenShare,
    type Tokens,
} from '../src/game/rules';
import { buildHowToPlayCards } from '../src/game/howToPlayData';
import { LANGS } from '../src/i18n';
import { calculateProgress as serverCalculateProgress, roomManager } from '../server/roomManager';

function assert(cond: unknown, msg: string) {
    if (!cond) {
        console.error(`❌ FAIL: ${msg}`);
        process.exit(1);
    }
    console.log(`✅ PASS: ${msg}`);
}

function makeBoardWithSeat0(row0: number[], row1: number[] = [IN_BASE, IN_BASE, IN_BASE, IN_BASE]): Tokens {
    const t = newTokens();
    t[0] = row0.slice();
    t[1] = row1.slice();
    return t;
}

console.log('--- STARTING 4-WAY PROGRESS, GOLDEN TESTS, RIVALRY BOUNDARIES, TIE GUARD & RULES GUIDE TESTS ---');

// 1. Golden Tests (Client & Server Parity)
{
    const goldenCases: { label: string; row: number[]; expected: number }[] = [
        { label: 'all tokens in base -> 0', row: [IN_BASE, IN_BASE, IN_BASE, IN_BASE], expected: 0 },
        { label: '[0, base, base, base] -> 0 (0.48 rounds down)', row: [0, IN_BASE, IN_BASE, IN_BASE], expected: 0 },
        { label: '[25, base, base, base] -> 13 (12.5 rounds up)', row: [25, IN_BASE, IN_BASE, IN_BASE], expected: 13 },
        { label: '[51, 51, 51, 51] -> 100', row: [51, 51, 51, 51], expected: 100 },
        { label: '[51, 51, 51, base] -> 75', row: [51, 51, 51, IN_BASE], expected: 75 },
    ];

    for (const tc of goldenCases) {
        for (let seat = 0; seat < 4; seat++) {
            const b = newTokens();
            b[seat] = tc.row.slice();
            const cliPct = percent(b, seat);
            const cliAlias = clientCalculateProgress(b, seat);
            const srvPct = serverCalculateProgress(b, seat);
            assert(
                cliPct === tc.expected && cliAlias === tc.expected && srvPct === tc.expected,
                `Golden Test (seat ${seat}): ${tc.label} (client=${cliPct}, server=${srvPct})`,
            );
        }
    }

    // Extra parity sweep across varied positions including Centre Home (56)
    const sweepRows = [
        [0, 0, 0, 0],
        [50, IN_BASE, IN_BASE, IN_BASE],
        [51, 25, 0, IN_BASE],
        [HOME, HOME, 30, 12],
        [HOME, HOME, HOME, HOME],
    ];
    for (const row of sweepRows) {
        const b = makeBoardWithSeat0(row);
        const expected = Math.round(
            (row.reduce((s, r) => s + (r < 0 ? 0 : Math.min(1, (r + 1) / 52)), 0) / 4) * 100,
        );
        assert(
            tokenShare(IN_BASE, 0) === 0 &&
                percent(b, 0) === expected &&
                serverCalculateProgress(b, 0) === expected,
            `Parity sweep [${row.join(', ')}] -> client=${percent(b, 0)}%, server=${serverCalculateProgress(b, 0)}%`,
        );
    }
}

// 2. Server Match Rankings Parity
async function verifyServerRankingsParity() {
    const hTok = 'tok_parity_host_123456789012345';
    const res = roomManager.createRoom(hTok, 'ParityHost', '👑', 'sock_parity', 90, 4, '10.10.2.1');
    assert(res.ok && !!res.roomCode, 'Created room for server match rankings parity test');
    roomManager.startGame(res.roomCode!, hTok);
    const room = roomManager.getRoom(res.roomCode!)!;
    room.winner = 0;
    room.tokens = [
        [51, 51, 51, 51], // seat 0: 100%
        [25, IN_BASE, IN_BASE, IN_BASE], // seat 1: 13%
        [51, 51, 51, IN_BASE], // seat 2: 75%
        [0, IN_BASE, IN_BASE, IN_BASE], // seat 3: 0%
    ];
    const endRes = await roomManager.endMatchAndRecord(res.roomCode!, hTok, '10.10.2.1');
    assert(endRes.ok, 'endMatchAndRecord succeeded cleanly');
    assert(
        room.rankings.length === 4 &&
            room.rankings[0].playerIndex === 0 &&
            room.rankings[0].progress === 100 &&
            room.rankings[1].playerIndex === 2 &&
            room.rankings[1].progress === 75 &&
            room.rankings[2].playerIndex === 1 &&
            room.rankings[2].progress === 13 &&
            room.rankings[3].playerIndex === 3 &&
            room.rankings[3].progress === 0,
        `Server match rankings use exact shared 4-Way progress formula: ${JSON.stringify(
            room.rankings.map((r) => ({ seat: r.playerIndex, rank: r.rank, progress: r.progress })),
        )}`,
    );
}
await verifyServerRankingsParity();

// 3. Balanced Heat & Dethrone Boundaries
{
    assert(
        RIVALRY_THRESHOLDS.heat.minProgressPct === 58 &&
            RIVALRY_THRESHOLDS.heat.leadMinProgressPct === 35 &&
            RIVALRY_THRESHOLDS.heat.leadMinMarginPct === 15 &&
            RIVALRY_THRESHOLDS.dethrone.minProgressPct === 78 &&
            RIVALRY_THRESHOLDS.dethrone.leadMinProgressPct === 55 &&
            RIVALRY_THRESHOLDS.dethrone.leadMinMarginPct === 22,
        'RIVALRY_THRESHOLDS exposes Balanced 4-Way values (Heat: 58 / 35+15, Dethrone: 78 / 55+22)',
    );

    // Helper: construct board where seat 0 has targetPct and seat 1 has secondPct
    const findRowForPct = (targetPct: number): number[] => {
        for (let count = 0; count <= 4; count++) {
            const base = [IN_BASE, IN_BASE, IN_BASE, IN_BASE];
            for (let k = 0; k < count - 1; k++) base[k] = 51;
            if (count === 0) {
                const t = newTokens();
                t[0] = base;
                if (percent(t, 0) === targetPct) return base;
                continue;
            }
            for (let r = -1; r <= 51; r++) {
                base[count - 1] = r;
                const t = newTokens();
                t[0] = base;
                if (percent(t, 0) === targetPct) return base.slice();
            }
        }
        throw new Error(`No board found for pct=${targetPct}`);
    };

    const cases: { leaderPct: number; runnerPct: number; expectedTier: 'normal' | 'heat' | 'dethrone'; desc: string }[] = [
        { leaderPct: 34, runnerPct: 0, expectedTier: 'normal', desc: '34% with 34% lead (<35% floor) stays normal' },
        { leaderPct: 35, runnerPct: 21, expectedTier: 'normal', desc: '35% with 14% lead (<15% margin) stays normal' },
        { leaderPct: 35, runnerPct: 20, expectedTier: 'heat', desc: '35% with 15% lead hits Heat' },
        { leaderPct: 57, runnerPct: 43, expectedTier: 'normal', desc: '57% with 14% lead (<58% abs, <15% margin) stays normal' },
        { leaderPct: 54, runnerPct: 0, expectedTier: 'heat', desc: '54% with 54% lead (<55% Dethrone lead floor) stays Heat' },
        { leaderPct: 58, runnerPct: 50, expectedTier: 'heat', desc: '58% with 8% lead hits Heat abs floor' },
        { leaderPct: 58, runnerPct: 37, expectedTier: 'heat', desc: '58% with 21% lead (<22% Dethrone margin) stays Heat' },
        { leaderPct: 55, runnerPct: 33, expectedTier: 'dethrone', desc: '55% with 22% lead hits Dethrone' },
        { leaderPct: 77, runnerPct: 60, expectedTier: 'heat', desc: '77% with 17% lead (<78% abs, <22% margin) stays Heat' },
        { leaderPct: 78, runnerPct: 77, expectedTier: 'dethrone', desc: '78% with 1% lead hits Dethrone abs floor' },
    ];

    for (const c of cases) {
        const b = makeBoardWithSeat0(findRowForPct(c.leaderPct), findRowForPct(c.runnerPct));
        const st = evaluateRivalryState(b, -1, [true, true, true, true]);
        assert(
            st.leaderIdx === 0 &&
                st.leaderPct === c.leaderPct &&
                st.runnerUpPct === c.runnerPct &&
                st.leadMargin === c.leaderPct - c.runnerPct &&
                st.tier === c.expectedTier,
            `Boundary [${c.desc}]: got tier=${st.tier}, margin=${st.leadMargin}%`,
        );
    }
}

// 4. Sole-Leader Tie Guard
{
    // Tie at 0%
    const t0 = evaluateRivalryState(newTokens(), -1, [true, true, true, true]);
    assert(
        t0.leaderIdx === -1 && t0.leadMargin === 0 && t0.tier === 'normal',
        'Tie guard at 0%: leaderIdx=-1, leadMargin=0, tier=normal',
    );

    // Tie at 50% (same rounded pct, different fine positions)
    const b50 = newTokens();
    b50[0] = [56, 56, IN_BASE, IN_BASE]; // 50%, fine high
    b50[1] = [51, 51, IN_BASE, IN_BASE]; // 50%, fine lower
    const t50 = evaluateRivalryState(b50, -1, [true, true, true, true]);
    assert(
        t50.leaderIdx === -1 &&
            t50.leaderPct === 50 &&
            t50.runnerUpPct === 50 &&
            t50.leadMargin === 0 &&
            t50.tier === 'normal',
        'Tie guard at 50% (even with differing fineProgress): leaderIdx=-1, leadMargin=0, tier=normal',
    );

    // Tie at 75% (would otherwise exceed Heat abs 58%!)
    const b75 = newTokens();
    b75[0] = [56, 56, 56, IN_BASE]; // 75%
    b75[1] = [51, 51, 51, IN_BASE]; // 75%
    const t75 = evaluateRivalryState(b75, -1, [true, true, true, true]);
    assert(
        t75.leaderIdx === -1 &&
            t75.leaderPct === 75 &&
            t75.runnerUpPct === 75 &&
            t75.leadMargin === 0 &&
            t75.tier === 'normal',
        'Tie guard at 75%: prevents Heat/Dethrone when #1 and #2 share rounded progress %',
    );

    // Tie at 88% (would otherwise exceed Dethrone abs 78%!)
    const b88 = newTokens();
    b88[0] = [51, 51, 51, 25]; // 88%
    b88[2] = [56, 56, 56, 25]; // 88%
    const t88 = evaluateRivalryState(b88, -1, [true, true, true, true]);
    assert(
        t88.leaderIdx === -1 &&
            t88.leaderPct === 88 &&
            t88.runnerUpPct === 88 &&
            t88.leadMargin === 0 &&
            t88.tier === 'normal',
        'Tie guard at 88%: blocks Dethrone when #1 and #2 tie at 88%',
    );
}

// 5. Rules Guide (Step 5 & Guide 7) Across All 20 Supported Languages
{
    assert(LANGS.length === 20, `All 20 languages checked (count=${LANGS.length})`);
    for (const { code } of LANGS) {
        const cards = buildHowToPlayCards(code);
        const w5Text = cards.find((c) => c.stepNumber === 5)?.bullets?.[4] || '';
        const g7Text = cards.find((c) => c.guideNumber === 7)?.content || '';
        const usesBengali = code === 'bn';
        const usesPersian = code === 'fa';
        const checkCard = (label: string, text: string) => {
            const hasNew = usesBengali
                ? text.includes('৫৮') &&
                  text.includes('৩৫') &&
                  text.includes('১৫') &&
                  text.includes('৭৮') &&
                  text.includes('৫৫') &&
                  text.includes('২২')
                : usesPersian
                ? text.includes('۵۸') &&
                  text.includes('۳۵') &&
                  text.includes('۱۵') &&
                  text.includes('۷۸') &&
                  text.includes('۵۵') &&
                  text.includes('۲۲')
                : text.includes('58') &&
                  text.includes('35') &&
                  text.includes('15') &&
                  text.includes('78') &&
                  text.includes('55') &&
                  text.includes('22');
            const hasOld = /(65|45|85|25|৬৫|৪৫|৮৫|২৫|۶۵|۴۵|۸۵|۲۵)/.test(text);
            assert(hasNew && !hasOld, `Rules Guide [${code}] ${label} synced to Balanced thresholds (58/35+15 & 78/55+22)`);
        };
        checkCard('w5', w5Text);
        checkCard('g7', g7Text);
    }
}

console.log('🎉 ALL 4-WAY PROGRESS, GOLDEN, TIE-GUARD, RIVALRY & RULES GUIDE TESTS PASSED!');
process.exit(0);
