import { AI_PROFILE_STORAGE_KEY } from '../state/aiAdaptiveProfile';

export interface PrivacyPolicySection {
    id: string;
    heading: string;
    headingColor: number;
    bullets?: string[];
    paragraph?: string;
}

export const PRIVACY_POLICY_SECTIONS: readonly PrivacyPolicySection[] = [
    {
        id: 'chat_voice',
        heading: '1. Text Chat, Reactions & Recorded Voice Notes (Max 6.5s)',
        headingColor: 0x38bdf8,
        bullets: [
            'Text Chat & Emoji Reactions: Online rooms support in-room text chat, quick phrases, and emoji reactions relayed transiently in active room RAM only (never written to permanent server storage).',
            'Recorded Voice Notes & Transparent Whispers: The game does not provide live open-mic voice chat. Players can optionally record short push-to-talk Voice Notes (up to 6.5s) or Transparent whispers; recipient visibility is shown in Transparent mode by default.',
            'Instant Mute, Block & Report: You can Mute (🔇), Block (🚫), or Report (🚩) any player anytime from chat rows, lobby seats, or board nameplates. Blocking immediately hides text chat, reactions, whispers, and voice notes from that player.',
            'RAM-Only Relay: Recorded voice notes and text messages are relayed transiently in active server RAM only, are never saved to disk or databases, and clear automatically when the room closes.',
        ],
    },
    {
        id: 'storage_ai',
        heading: '2. Cookies, Device Storage & On-Device Adaptive AI',
        headingColor: 0x38bdf8,
        bullets: [
            'Device Storage & Cookies (localStorage / sessionStorage): Language, audio toggles, board/token cosmetics, Daily Reward cooldowns, virtual Streak Gems, Casual match history, and reconnection tokens stay locally in your browser. Standard browser cookies or storage keys may also be used by connected third-party ad SDKs when enabled.',
            `On-Device Adaptive AI (${AI_PROFILE_STORAGE_KEY}): Learns solely from your local matches against AI bots directly inside your device's localStorage. It is never sent to Supabase or any server, never affects other players or online rooms, and never reads your unrevealed Lucky Wish numbers. Using Clear Data / Reset Storage lets you keep your trained AI or delete everything.`,
            'Multiplayer Room RAM & Custom Music: Display name, avatar, seat state, and any abuse report metadata stay temporarily in server RAM during a room session. Custom audio files you pick from your device play locally in-browser only.',
        ],
    },
    {
        id: 'ads_virtual',
        heading: '3. Advertising & Virtual-Only Progression',
        headingColor: 0xfc734d,
        paragraph:
            'When an external ad SDK is active, in-game banners (labeled Advertisements — hidden unless a real ad loads), optional Rewarded Ads (e.g., Lucky Wish or bonus cosmetic progress), and match-end interstitials may appear and use partner ad cookies/identifiers subject to browser consent. Streak Gems, Daily Reward unlocks, and match scores are strictly virtual with no real-money purchases, cash-out, gambling, or prizes. Unverified standings are labeled Casual.',
    },
    {
        id: 'original_art',
        heading: '4. Original Artwork, Characters & Audio Rights',
        headingColor: 0x00ff66,
        paragraph:
            'Character rosters (Cosmic Guardians, 3D Champions, Articulated Animals, Classic Tokens) and synthesized/bundled music tracks (including Epic Arena Orchestra) are original in-app creations with no third-party trademarked hero likenesses.',
    },
];

export const PRIVACY_POLICY_BODY_TEXT: string = PRIVACY_POLICY_SECTIONS.map((sec) => {
    const items = sec.bullets ? sec.bullets.join('\n') : sec.paragraph ?? '';
    return `${sec.heading}\n${items}`;
}).join('\n\n');
