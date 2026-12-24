// Authoritative registry of every Setting control ID rendered in Pixi Settings (and Music Picker).
// Used by Settings Tour, Dev tools, and automated build/test enforcement so no setting is unregistered.
import { BG_NAMES } from './draw';
import { BGM_TRACKS } from './music';
import { BOARD_THEME_LIST, DICE_STYLE_LIST, type BoardThemeId, type DiceStyleId } from './themes';
import { TOKEN_STYLE_LIST, type TokenStyleId } from './tokens';

export type SettingsSectionId =
    | 'navigation'
    | 'gems'
    | 'boardCamera'
    | 'gameplay'
    | 'audio'
    | 'mic'
    | 'arena'
    | 'board'
    | 'tokens'
    | 'dice'
    | 'music'
    | 'links'
    | 'data';

export interface SettingsRegistryEntry {
    id: string;
    labelKey: string;
    section: SettingsSectionId;
    conditional?: boolean;
}

export const BG_SLUGS = [
    'cyber_tech',
    'felt',
    'deep_space',
    'ocean',
    'sunset',
    'marble',
    'grass',
    'neon',
    'desert',
    'ice',
    'classic_dark',
    'led_display_arena',
    'luxury_wood_table',
    'royal_velvet',
    'marble_hall',
    'neon_cyber_grid',
    'golden_palace',
] as const;

export function getBgIdSlug(bgIndex: number): string {
    return BG_SLUGS[bgIndex] ?? `bg_${bgIndex}`;
}

export function getBgLabelKey(bgIndex: number): string {
    return `settingsBg_${getBgIdSlug(bgIndex)}`;
}

export function getBoardLabelKey(boardId: BoardThemeId | string): string {
    return `settingsBoard_${boardId}`;
}

export function getTokenLabelKey(tokenId: TokenStyleId | string): string {
    return `settingsToken_${tokenId}`;
}

export function getDiceLabelKey(diceId: DiceStyleId | string): string {
    return `settingsDice_${diceId}`;
}

export function getMusicTrackLabelKey(trackId: string): string {
    return `settingsTrack_${trackId.replace(/[^a-zA-Z0-9]+/g, '_')}`;
}

const ARENA_ENTRIES: SettingsRegistryEntry[] = BG_NAMES.map((_, i) => ({
    id: `setting.arena.${getBgIdSlug(i)}`,
    labelKey: getBgLabelKey(i),
    section: 'arena',
}));

const BOARD_ENTRIES: SettingsRegistryEntry[] = BOARD_THEME_LIST.map((theme) => ({
    id: `setting.board.${theme.id}`,
    labelKey: getBoardLabelKey(theme.id),
    section: 'board',
}));

const TOKEN_ENTRIES: SettingsRegistryEntry[] = [
    { id: 'setting.tokenPreviewBtn', labelKey: 'previewBtn', section: 'tokens' },
    { id: 'setting.tokenTab', labelKey: 'shopCatToken', section: 'tokens' },
    { id: 'setting.championStyle', labelKey: 'championStyleLabel', section: 'tokens', conditional: true },
    ...TOKEN_STYLE_LIST.map(
        (tk): SettingsRegistryEntry => ({
            id: `setting.token.${tk.id}`,
            labelKey: getTokenLabelKey(tk.id),
            section: 'tokens',
        }),
    ),
];

const DICE_ENTRIES: SettingsRegistryEntry[] = DICE_STYLE_LIST.map((ds) => ({
    id: `setting.dice.${ds.id}`,
    labelKey: getDiceLabelKey(ds.id),
    section: 'dice',
}));

const MUSIC_ENTRIES: SettingsRegistryEntry[] = [
    { id: 'setting.music.enabled', labelKey: 'settingsMusicToggle', section: 'music' },
    ...BGM_TRACKS.map(
        (trItem): SettingsRegistryEntry => ({
            id: `setting.music.track.${trItem.id}`,
            labelKey: getMusicTrackLabelKey(trItem.id),
            section: 'music',
        }),
    ),
    { id: 'setting.music.chooseFile', labelKey: 'settingsMusicChooseFile', section: 'music' },
    { id: 'setting.music.removeFile', labelKey: 'settingsMusicRemoveFile', section: 'music', conditional: true },
];

export const SETTINGS_REGISTRY: readonly SettingsRegistryEntry[] = [
    // Navigation & Exit
    { id: 'setting.mainMenu', labelKey: 'settingsMainMenu', section: 'navigation' },
    { id: 'setting.exitMenu', labelKey: 'settingsExitToMenu', section: 'navigation', conditional: true },

    // Gems & Streak
    { id: 'setting.earnGems', labelKey: 'settingsEarnGems', section: 'gems' },

    // Board & Camera
    { id: 'setting.rotate', labelKey: 'settingsRotateBoard', section: 'boardCamera' },
    { id: 'setting.tilt', labelKey: 'settingsCameraTilt', section: 'boardCamera' },

    // Gameplay & Preferences
    { id: 'setting.timer', labelKey: 'settingsTurnTimer', section: 'gameplay' },
    { id: 'setting.language', labelKey: 'language', section: 'gameplay' },
    { id: 'setting.captureWarning', labelKey: 'settingsCaptureWarning', section: 'gameplay' },

    // Audio & AI Voice
    { id: 'setting.sound', labelKey: 'settingsSoundEffects', section: 'audio' },
    { id: 'setting.aiMute', labelKey: 'settingsAiTalking', section: 'audio' },

    // Microphone
    { id: 'setting.mic', labelKey: 'settingsMicConnect', section: 'mic' },
    { id: 'setting.micNewTab', labelKey: 'settingsMicOpenNewTab', section: 'mic', conditional: true },

    // Customization & Music (Part 2)
    ...ARENA_ENTRIES,
    ...BOARD_ENTRIES,
    ...TOKEN_ENTRIES,
    ...DICE_ENTRIES,
    ...MUSIC_ENTRIES,

    // Links
    { id: 'setting.howto', labelKey: 'how', section: 'links' },
    { id: 'setting.history', labelKey: 'settingsHistoryLink', section: 'links' },
    { id: 'setting.privacy', labelKey: 'settingsPrivacyLink', section: 'links' },

    // Storage & Reset
    { id: 'setting.clearData', labelKey: 'settingsClearDataBtn', section: 'data' },
    { id: 'setting.clearKeepAi', labelKey: 'settingsClearKeepAiBtn', section: 'data', conditional: true },
    { id: 'setting.clearDeleteAll', labelKey: 'settingsClearDeleteAllBtn', section: 'data', conditional: true },
    { id: 'setting.clearCancel', labelKey: 'settingsClearCancelBtn', section: 'data', conditional: true },
];

export const STATIC_SETTING_IDS = [
    'setting.mainMenu',
    'setting.exitMenu',
    'setting.earnGems',
    'setting.rotate',
    'setting.tilt',
    'setting.timer',
    'setting.language',
    'setting.captureWarning',
    'setting.sound',
    'setting.aiMute',
    'setting.mic',
    'setting.micNewTab',
    'setting.tokenPreviewBtn',
    'setting.tokenTab',
    'setting.championStyle',
    'setting.music.enabled',
    'setting.music.chooseFile',
    'setting.music.removeFile',
    'setting.howto',
    'setting.history',
    'setting.privacy',
    'setting.clearData',
    'setting.clearKeepAi',
    'setting.clearDeleteAll',
    'setting.clearCancel',
] as const;

export type StaticSettingId = (typeof STATIC_SETTING_IDS)[number];

export function staticSettingId(id: StaticSettingId): StaticSettingId {
    return id;
}

export function getArenaSettingId(bgIndex: number): string {
    return assertRegisteredSettingId(`setting.arena.${getBgIdSlug(bgIndex)}`);
}

export function getBoardSettingId(boardId: BoardThemeId): string {
    return assertRegisteredSettingId(`setting.board.${boardId}`);
}

export function getTokenSettingId(tokenId: TokenStyleId): string {
    return assertRegisteredSettingId(`setting.token.${tokenId}`);
}

export function getDiceSettingId(diceId: DiceStyleId): string {
    return assertRegisteredSettingId(`setting.dice.${diceId}`);
}

export function getMusicTrackSettingId(trackId: string): string {
    return assertRegisteredSettingId(`setting.music.track.${trackId}`);
}

export const SETTINGS_REGISTRY_BY_ID: ReadonlyMap<string, SettingsRegistryEntry> = new Map(
    SETTINGS_REGISTRY.map((entry) => [entry.id, entry]),
);

export const SETTINGS_CONTROL_IDS: readonly string[] = SETTINGS_REGISTRY.map((e) => e.id);

export function isRegisteredSettingId(id: string): boolean {
    return SETTINGS_REGISTRY_BY_ID.has(id);
}

export function assertRegisteredSettingId(id: string): string {
    if (!SETTINGS_REGISTRY_BY_ID.has(id)) {
        throw new Error(`Unregistered Pixi Setting ID: '${id}'. Add it to src/game/settingsRegistry.ts.`);
    }
    return id;
}
