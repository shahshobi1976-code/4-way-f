import { tr } from '../i18n';
import { TUTORIAL_TRANSLATIONS, type TutorialCardKey } from '../ui/tutorialTranslations';

export interface GuideCard {
    part: 'walkthrough' | 'rules';
    stepNumber?: number;
    guideNumber?: number;
    icon: string;
    badge: string;
    title: string;
    content: string;
    bullets?: string[];
    accentColor: string;
    /** Optional full-card narration duration (ms); used later when voice is attached. */
    voiceDurationMs?: number;
    /** Optional per-bullet narration durations (ms); used later when voice is attached. */
    bulletVoiceDurationsMs?: number[];
}

export function buildHowToPlayCards(lang = 'en'): GuideCard[] {
    const loc = TUTORIAL_TRANSLATIONS[lang] || {};
    const applyLoc = (key: TutorialCardKey, card: GuideCard): GuideCard => {
        const t = loc[key];
        if (!t) return card;
        return {
            ...card,
            badge: t.badge || card.badge,
            title: t.title || card.title,
            content: t.content || card.content,
            bullets: t.bullets && t.bullets.length > 0 ? t.bullets : card.bullets,
        };
    };

    return [
        // ----------------------------------------------------
        // PART 1: 5 Step-by-Step Walkthrough Cards (Step 1 to Step 5)
        // ----------------------------------------------------
        applyLoc('w1', {
            part: 'walkthrough',
            stepNumber: 1,
            icon: '⚡',
            badge: 'STEP 1 OF 5 • QUICK SUMMARY',
            title: 'STEP 1 — The Game in 30 Seconds',
            content:
                'Play in 4-Way or 2-Way mode with 4 tokens and 2 dice per player. A single 6 brings a token out of base. Rolling double 6 (6+6) awards one bonus turn with no consecutive limit. Capturing on open squares is compulsory and grants one bonus turn: 0 captures required if 0 enemy tokens can be captured; 2 required whenever two separate captures can both be played in the roll (whether 2 or 3+ enemy tokens are capturable, capped at 2 since there are 2 dice); and 1 otherwise. Failing sends the candidate token(s) that missed an available capture back to base and cancels any bonus turn. Star squares, start squares, coloured paths, and protected Pairs (every 2 tokens = 1 Pair; 3 tokens leave the 3rd exposed; 4 = 2 Pairs) are shielded. First player to get all 4 tokens onto their coloured home path (or centre home) wins immediately!',
            accentColor: '#00f0ff',
        }),
        applyLoc('w2', {
            part: 'walkthrough',
            stepNumber: 2,
            icon: '⚙️',
            badge: 'STEP 2 OF 5 • MATCH PREPARATION',
            title: 'STEP 2 — Before the Match',
            content:
                'Choose your Lucky Wish numbers (any pair except 6 and 6) before the match—or set, change, or clear them anytime during play via ✨ Wish (4-roll cooldown after setting or changing, once per match; uses a Rewarded Ad when ads are enabled, or free otherwise). Set the optional turn timer (60s, 90s, 120s, or Off) and check audio and board settings before starting.',
            accentColor: '#0297DE',
        }),
        applyLoc('w3', {
            part: 'walkthrough',
            stepNumber: 3,
            icon: '🔄',
            badge: 'STEP 3 OF 5 • TURN SEQUENCE',
            title: 'STEP 3 — Your Turn, Step by Step',
            content:
                'Follow these 6 steps on every turn:',
            bullets: [
                '1. Roll both dice on your turn.',
                '2. Check for captures first—capturing on non-safe open squares is compulsory under the roll quota (0, 1, or 2) and any mid-turn unlock.',
                '3. Single-tap a token to play 1 die across one or two tokens (splitting dice is also how both tokens escape a contested Pair under an enemy). To sprint 1 token with the combined total—including a lone active runner or final outside runner—you MUST Double-Click / Double-Tap that token.',
                '4. Reaching Centre Home (56) opens "Gul or Pass?" whenever only 1 active token is on the board—whether via single-click splits (e.g. 1+1, [1, 6]) or double-click combined—EXCEPT when that 4th/final token wins the match (which skips the prompt and wins immediately); 2+ active tokens also enter Gul directly. Choose GUL to finish the token for a Bonus Turn, or PASS to stay safely on the coloured path and pass the turn (timing out on the prompt also auto-PASSes).',
                '5. Universal Complete-Roll ("Poora-Total") Rule: Regardless of whether 1, 2, 3, or 4 tokens are active on the board or inside your coloured home path, you can never play 1 die (enter the coloured path, reach 56, advance, or win) if another remaining die would stay unspent and permanently unusable by any token.',
                '6. Earn at most one bonus turn per turn from unlimited 6+6, capture, entering Gul, or Lucky 7 (cancelled if penalized); otherwise play passes clockwise.',
            ],
            accentColor: '#c026ff',
        }),
        applyLoc('w4', {
            part: 'walkthrough',
            stepNumber: 4,
            icon: '🎯',
            badge: 'STEP 4 OF 5 • EXAMPLE TURNS',
            title: 'STEP 4 — Four Example Turns',
            content:
                'See how real game situations play out:',
            bullets: [
                '• Capture & Bonus Turn: Roll 5 and 2, capture an opponent stack where your tokens equal or outnumber theirs on an open square, send them back to base, and earn 1 bonus turn.',
                '• Complete-Roll Guard ("Poora-Total"): Whether 1, 2, 3, or all 4 tokens are active, any single-die move that leaves the second die permanently unusable is blocked—so rolling 6+4 or 6+2 cannot win or move with just one die unless a teammate can spend the remaining die (or a lone/final outside runner uses the combined sum within 56).',
                '• Lucky 7 Bonus: With 0 tokens on the open track and at least 1 token in base, rolling 4 + 3 = 7 converts into 6 + 6 with one bonus turn.',
                '• Exit Base: Roll 6 and 2, bring a token out onto your start square with 6, move 2 spaces, then play passes clockwise.',
            ],
            accentColor: '#ffb703',
        }),
        applyLoc('w5', {
            part: 'walkthrough',
            stepNumber: 5,
            icon: '✅',
            badge: 'STEP 5 OF 5 • FIRST-MATCH CHECKLIST',
            title: 'STEP 5 — First-Match Checklist',
            content:
                'Keep these 5 key tactical rules in mind during play:',
            bullets: [
                '✓ Locate your base, coloured home path, start squares, and star safe squares.',
                '✓ Always inspect the board for compulsory captures (your first 3 matches show a free confirmation warning if you skip one).',
                '✓ Build protected Pairs of 2 tokens (4 tokens = 2 Pairs); 3 tokens leave the 3rd exposed to 1 attacker. If an enemy sits on your Pair, escape both tokens on separate dice or the abandoned partner auto-returns to base (no enemy bonus turn).',
                '✓ Use start squares and star squares for sanctuary when opponents close in.',
                '✓ Watch rival progress bars: Heat triggers at 58%+ progress (or 35%+ with a 15%+ lead), and Dethrone triggers at 78%+ progress (or 55%+ with a 22%+ lead)—stop the sole leader from getting all 4 tokens onto their coloured home path!',
            ],
            accentColor: '#00ff66',
        }),

        // ----------------------------------------------------
        // PART 2: 15 Play Guide Cards (Guide 1 to Guide 15)
        // ----------------------------------------------------
        applyLoc('g1', {
            part: 'rules',
            guideNumber: 1,
            icon: '🏆',
            badge: 'GUIDE 1 OF 15 • THE GOAL',
            title: 'GUIDE 1 — The Goal (Coloured Path Win)',
            content:
                'Move all four of your tokens clockwise around the 52-square outer track and onto your coloured home path (51–55) or into Centre Home (56). The first player to get all 4 tokens onto their coloured home path or centre home wins immediately!',
            accentColor: '#00ff66',
        }),
        applyLoc('g2', {
            part: 'rules',
            guideNumber: 2,
            icon: '🎲🎲',
            badge: 'GUIDE 2 OF 15 • COMPLETE-ROLL ("POORA-TOTAL")',
            title: 'GUIDE 2 — Two Dice, Sprint & Complete-Roll Guard',
            content:
                'Roll two dice each turn to split across tokens or sprint 1 active token. Single-clicking/tapping a token STRICTLY plays only 1 die—never the combined total (both dice stay lit when combined is ready, and a toast prompts you if only combined fits). Combined total moves execute ONLY on Double-Click / Double-Tap on the token. Under the Universal Complete-Roll ("Poora-Total") Rule—whether 1, 2, 3, or all 4 tokens are active on the board or inside 51–55—a single-die move is blocked whenever the remaining die would stay unspent with no legal follow-up move by any token (including entering the coloured path, reaching 56, advancing, or winning on 1 die when the other die is dead). Double-click/double-tap a lone runner or final outside runner to move, enter, or win using the combined sum whenever it is 56 or less.',
            accentColor: '#00f0ff',
        }),
        applyLoc('g3', {
            part: 'rules',
            guideNumber: 3,
            icon: '🎲',
            badge: 'GUIDE 3 OF 15 • UNLIMITED SIXES',
            title: 'GUIDE 3 — Leaving Base, Sixes & Unlimited 6+6',
            content:
                'Only a single 6 brings a token out of base onto your start square (combined totals never deploy from base). A single 6 does not grant a bonus turn. Rolling double 6 (6 and 6) unconditionally awards a bonus turn—with no 3-six consecutive limit!',
            accentColor: '#ffb703',
        }),
        applyLoc('g4', {
            part: 'rules',
            guideNumber: 4,
            icon: '⚔️',
            badge: 'GUIDE 4 OF 15 • CAPTURING & BONUS TURN',
            title: 'GUIDE 4 — Capturing, Bonus Turn & Save Your Token',
            content:
                'Landing on a non-safe open square captures all opponent tokens on that square where your friendly count meets or beats theirs, sending them back to base. You earn at most one bonus turn per move/turn (not stacked across multiple captures, Gul, or 6+6). In Local / VS AI matches, a defending human can use Save Your Token (up to 2x per match) to shield a threatened token.',
            accentColor: '#ff1e42',
        }),
        applyLoc('g5', {
            part: 'rules',
            guideNumber: 5,
            icon: '⭐',
            badge: 'GUIDE 5 OF 15 • SAFE PLACES',
            title: 'GUIDE 5 — Safe Places',
            content:
                'A token cannot be captured on any start square, star square, its own coloured home path (51–55), or in base. Start and star squares are safe for every player on the board.',
            accentColor: '#ffb703',
        }),
        {
            part: 'rules',
            guideNumber: 6,
            icon: '🛡️',
            badge: tr(lang, 'guideDoubleBadge'),
            title: tr(lang, 'guideDoubleTitle'),
            content: tr(lang, 'guideDoubleContent'),
            accentColor: '#00f5d4',
        },
        {
            part: 'rules',
            guideNumber: 7,
            icon: '🎯',
            badge: tr(lang, 'guideSacrificeBadge'),
            title: tr(lang, 'guideSacrificeTitle'),
            content: tr(lang, 'guideSacrificeContent'),
            accentColor: '#ff2a85',
        },
        applyLoc('g8', {
            part: 'rules',
            guideNumber: 8,
            icon: '⚠️',
            badge: 'GUIDE 8 OF 15 • CAPTURE QUOTA & PENALTY',
            title: 'GUIDE 8 — Compulsory Capture Quota & Penalty',
            content:
                'Capturing on non-safe open squares is compulsory across single-die, final-square 2-die total, and 2-token pair options, counting distinct capturable enemy tokens (each token in a capturable stack counts). Required captures = 0 if none exist; 2 whenever two separate captures can both be played in the roll (whether 2 or 3+ enemy tokens are capturable, capped at 2 since there are 2 dice); and 1 otherwise. A mid-turn unlock raises the requirement by +1 (max 2). If you finish the turn with fewer captures than required (unless you win), every candidate token that failed its capture option (including a token that took capture #1 and skipped capture #2) goes back to base and any bonus turn is cancelled.',
            accentColor: '#ff1e42',
        }),
        applyLoc('g9', {
            part: 'rules',
            guideNumber: 9,
            icon: '👑',
            badge: 'GUIDE 9 OF 15 • GUL OR PASS?',
            title: 'GUIDE 9 — Centre Home (Gul or Pass?)',
            content:
                'Reaching Centre Home (56) requires an exact roll, and single-die entry is blocked whenever another die would remain unspent and unusable. Whenever only 1 active token is on the board, the "Gul or Pass?" popup ALWAYS opens before entering 56—whether by single-click splits (such as 1+1 or [1, 6]) or double-click combined—EXCEPT when it is the 4th/final token entering Gul to win the match (which skips the prompt and wins immediately). GUL finishes that token in Centre Home and awards a Bonus Turn; PASS keeps it safely on the coloured path, spends your dice, and ends the turn. 2+ active tokens on the board enter Centre Home directly without a prompt.',
            accentColor: '#ff2a85',
        }),
        applyLoc('g10', {
            part: 'rules',
            guideNumber: 10,
            icon: '✨7',
            badge: 'GUIDE 10 OF 15 • LUCKY 7',
            title: 'GUIDE 10 — Lucky 7',
            content:
                'When zero tokens are on the open track (squares 0–50) AND at least 1 token is still in base (1–4 in base, remaining tokens on the coloured home path or in centre home), rolling 1+6, 2+5, or 3+4 converts to 6+6 with one bonus turn.',
            accentColor: '#ffb703',
        }),
        applyLoc('g11', {
            part: 'rules',
            guideNumber: 11,
            icon: '✨',
            badge: 'GUIDE 11 OF 15 • LUCKY WISH',
            title: 'GUIDE 11 — Lucky Wish',
            content:
                'Pick any pair except 6 and 6 before the match—or set, change, or clear it anytime mid-match via ✨ Wish below the board. Setting or changing your Wish triggers a 4-roll cooldown (you can Clear or edit anytime before use). Once per match on your roll turn after the cooldown ends, tap ✨ Wish to roll those exact numbers (via Rewarded Ad when enabled, or free otherwise); it then locks as ✓ No More Wish for the rest of the match.',
            accentColor: '#ff5e00',
        }),
        applyLoc('g12', {
            part: 'rules',
            guideNumber: 12,
            icon: '⏳',
            badge: 'GUIDE 12 OF 15 • TURN TIMER',
            title: 'GUIDE 12 — Turn Timer & Timeout Auto-Pass',
            content:
                'Choose an optional turn timer before play (or in Settings): 60s, 90s, 120s, or Off. When active and the timer hits 0, the game automatically plays a legal roll/move—and if a "Gul or Pass?" question is open (or a lone active runner would enter Gul on timeout), timeout ALWAYS auto-PASSes safely onto the coloured path instead of entering Gul.',
            accentColor: '#c026ff',
        }),
        applyLoc('g13', {
            part: 'rules',
            guideNumber: 13,
            icon: '🏁',
            badge: 'GUIDE 13 OF 15 • HOW MATCH ENDS',
            title: 'GUIDE 13 — Winning & How the Match Ends',
            content:
                'The match ends immediately as soon as one player gets all 4 tokens onto their coloured home path (51–55) or Centre Home (56) with no unspent dice left behind—under the Universal Complete-Roll rule across 1 to 4 active tokens, no token can move or win on a single die while another die stays permanently unused unless a teammate can spend that die or a combined sprint lands at 56 or less. A winning move skips capture penalties. Remaining players are ranked by progress %.',
            accentColor: '#00ff66',
        }),
        applyLoc('g14', {
            part: 'rules',
            guideNumber: 14,
            icon: '🛡️',
            badge: 'GUIDE 14 OF 15 • SAVE YOURSELF',
            title: 'GUIDE 14 — Save Yourself (Penalty Warning & Shield)',
            content:
                'In your first 3 matches (or when Capture Warning is Always ON in Settings), skipping a required capture opens a free confirmation warning so you can go back and pick another token. After match 3 (in Solo VS AI or on your Online turn, unless Warning is Off), Save Yourself lets you cancel a penalty-causing move up to 2 times per match (via Rewarded Ad when enabled, or free otherwise) and pick another token.',
            accentColor: '#00ff66',
        }),
        applyLoc('g15', {
            part: 'rules',
            guideNumber: 15,
            icon: '🔰',
            badge: 'GUIDE 15 OF 15 • SAVE YOUR TOKEN',
            title: 'GUIDE 15 — Save Your Token (Local Capture Shield)',
            content:
                'In Local / VS AI matches only (not in Online multiplayer), up to 2 times per match per human seat, when an opponent is about to capture your token on the track, a 12-second "Save Your Token" prompt appears. Watch a Rewarded Ad (when enabled) or tap Free Save Token to keep your token safely on its square and block that capture—or accept the capture / let the timer expire.',
            accentColor: '#38bdf8',
        }),
    ];
}

export const HOW_TO_PLAY_CARDS: GuideCard[] = buildHowToPlayCards('en');
