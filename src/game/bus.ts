import type { RivalryCalloutKind } from './banter';

export interface NameplateBound {
    seatIdx: number;
    x: number;
    y: number;
    w: number;
    h: number;
    angleDeg: number;
}

export interface AdBannerBound {
    x: number;
    y: number;
    w: number;
    h: number;
    visible: boolean;
}

// Channel between React UI, Multiplayer Client, and running Pixi scene
export const bus: {
    /** Post a chat line as a player (typed message, reaction, quick phrase). */
    chat?: (idx: number, text: string, opts?: { voice?: boolean }) => void;
    /** Use the current human player's pre-set lucky wish for this roll. */
    wish?: () => void;
    /** Set or update a player's Wish in-game (resets 4-roll delay; allowed until 1x match use). */
    setWishInGame?: (seat: number, wish: [number, number] | null) => void;
    /** Trigger dice roll for current player. */
    roll?: () => void;
    /** Remote player rolled dice event */
    onRemoteDiceRolled?: (p: number, dice: [number, number], lucky: boolean, streakForfeited: boolean) => void;
    /** Remote player moved pawn event */
    onRemotePawnMoved?: (p: number, dieIndex: number, tokenIndex: number, to: number, captures: { p: number; t: number }[], reachedHome: boolean, passed?: boolean) => void;
    /** Remote turn change event */
    onRemoteTurnChanged?: (currentTurn: number, extraTurn: boolean) => void;
    /** Remote penalty applied event */
    onRemotePenaltyApplied?: (p: number, tokenIndices: number[], penalties: number) => void;
    /** Player decision for Gul or Pass prompt */
    onGulDecision?: (decision: 'gul' | 'pass') => void;
    /** Player decision for Skip Capture confirmation prompt */
    onSkipCaptureDecision?: (decision: 'continue' | 'back' | 'save_ad') => void;
    /** Player decision for 1x/match Save Token (Watch Ad) on capture */
    onSaveTokenDecision?: (decision: 'save' | 'capture') => void;
    /** Remote game over event */
    onRemoteGameOver?: (winner: number, rankings: any[]) => void;
    /** Authoritative room state sync event (reconnect or recovery) */
    onRoomStateSynced?: (state: any) => void;
    /** Open Private Whisper composer targeted at specific seat(s) */
    openWhisperModal?: (preselectSeats?: number[]) => void;
    /** Remote server-synced AI banter line event */
    onRemoteAiBanter?: (data: {
        seatIndex: number;
        event: string;
        personality: string;
        lineIdx: number;
        vars?: Record<string, string>;
    }) => void;
    /** Trigger floating emoji reaction burst on a player's nameplate. */
    react?: (idx: number, emoji: string) => void;
    /** Remote emoji reaction received from multiplayer server. */
    onRemoteReaction?: (idx: number, emoji: string) => void;
    /** Speech playback started for a seat (used to sync nameplate speech bubble). */
    onSpeechStart?: (idx: number, text: string, durationMs?: number) => void;
    /** Speech playback ended or cancelled. */
    onSpeechEnd?: (idx: number) => void;
    /** Authoritative server-synced rivalry event (dethrone alert, leader hit, or grudge hit) */
    onRemoteRivalryEvent?: (data: {
        kind: RivalryCalloutKind;
        actorSeat: number;
        targetSeat: number;
        leaderPct: number;
        lineIdx?: number;
    }) => void;
} = {};
