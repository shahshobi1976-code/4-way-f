import fs from 'node:fs';
import path from 'node:path';
import {
    ALL_BANTER_EVENTS,
    AI_PERSONALITIES,
    BANTER_EXPORT_TABLES,
    type AIPersonality,
    type BanterEvent,
} from '../src/game/banter';
import {
    AI_PERSONA_COLOR_NAMES,
    AI_PERSONA_VOICE_MAP,
    COACH_VOICE_SLOTS,
    computeTextHash,
    normalizeSpokenText,
    type CoachVoiceSlot,
} from '../src/game/coachVoice';
import { ACTIVE_DEMO_LESSONS, type ActiveDemoLessonId } from '../src/game/demoLessonData';
import { getDemoLessonStepText } from '../src/game/demoLessonText';
import { buildHowToPlayCards } from '../src/game/howToPlayData';
import { SETTINGS_REGISTRY } from '../src/game/settingsRegistry';
import { getSettingsTourText } from '../src/game/settingsTourText';
import { LANGS } from '../src/i18n';

const OUT_PATH = path.resolve('exports/coach-texts.json');
const DIALOGUES_DIR = path.resolve('public/dialogues');

const AI_INLINE_LANGS = ['en', 'ur', 'hi', 'es', 'fr', 'pt', 'ru', 'zh', 'ar', 'bn'] as const;
const AI_MISSING_INLINE_LANGS = ['de', 'fa', 'id', 'it', 'ja', 'ko', 'ta', 'te', 'tr', 'vi'] as const;

type PersonaLabel = 'Red' | 'Green' | 'Yellow' | 'Cyan' | 'quickchat';

interface CoachUnit {
    id: string;
    lang: string;
    group: string;
    spokenText: string;
    charCount: number;
    textHash: string;
}

interface AiDialogueUnit {
    id: string;
    lang: string;
    persona: PersonaLabel;
    voice: CoachVoiceSlot | 'all';
    category: string;
    spokenText: string;
    charCount: number;
    textHash: string;
    source: 'dialogues_json' | 'banter_inline' | 'banter_persona' | 'quickchat' | 'rivalry';
}

function makeCoachUnit(id: string, lang: string, group: string, parts: Array<string | undefined>): CoachUnit {
    const raw = parts.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).join('. ');
    const spokenText = normalizeSpokenText(raw);
    return {
        id,
        lang,
        group,
        spokenText,
        charCount: spokenText.length,
        textHash: computeTextHash(raw),
    };
}

function loadDialogueJson(lang: string): Partial<Record<BanterEvent, Array<string | { text: string; male?: string; female?: string }>>> {
    const filePath = path.join(DIALOGUES_DIR, `${lang}.json`);
    if (!fs.existsSync(filePath)) return {};
    try {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
        return {};
    }
}

function resolveDialogueEntryText(item: string | { text: string; male?: string; female?: string }, voice: CoachVoiceSlot): string {
    if (typeof item === 'string') return item;
    if ((voice === 'woman' || voice === 'girl') && item.female?.trim()) return item.female;
    if ((voice === 'man' || voice === 'boy') && item.male?.trim()) return item.male;
    return item.text || '';
}

function run(): void {
    const allLangs = LANGS.map((l) => l.code);
    const coachUnits: CoachUnit[] = [];
    const lessonIds = Object.keys(ACTIVE_DEMO_LESSONS) as ActiveDemoLessonId[];

    // 1. Export Coach / Demo Lessons (66 steps), Settings Tour (108 steps), How to Play (20 cards) for ALL 20 languages
    for (const lang of allLangs) {
        // Demo lessons
        for (const lessonId of lessonIds) {
            const lesson = ACTIVE_DEMO_LESSONS[lessonId];
            for (const step of lesson.steps) {
                const copy = getDemoLessonStepText(lessonId, step.id, lang);
                coachUnits.push(
                    makeCoachUnit(`${lessonId}.${step.id}`, lang, lessonId, [copy.title, copy.text]),
                );
            }
        }
        // Settings Tour
        for (const entry of SETTINGS_REGISTRY) {
            const copy = getSettingsTourText(entry.id, lang);
            coachUnits.push(
                makeCoachUnit(entry.id, lang, 'settings_tour', [copy.title, copy.text]),
            );
        }
        // How to Play cards
        const cards = buildHowToPlayCards(lang);
        for (const card of cards) {
            const cardId =
                card.part === 'walkthrough'
                    ? `howto.w${card.stepNumber}`
                    : `howto.g${card.guideNumber}`;
            const parts: string[] = [card.title, card.content];
            if (card.bullets && card.bullets.length > 0) {
                parts.push(...card.bullets);
            }
            coachUnits.push(makeCoachUnit(cardId, lang, 'how_to_play', parts));
        }
    }

    // 2. Export AI dialogue lines + 12 quick-chat phrases for the 10 languages in banter.ts
    const aiDialogueUnits: AiDialogueUnit[] = [];
    const {
        EN,
        PERSONA_EVENT_EN,
        PERSONA_EN,
        HI,
        UR,
        OTHER,
        QUICK_EN,
        QUICK_HI,
        QUICK_UR,
        RIVALRY_CALLOUTS,
    } = BANTER_EXPORT_TABLES;

    const pushAiUnit = (
        id: string,
        lang: string,
        persona: PersonaLabel,
        voice: CoachVoiceSlot | 'all',
        category: string,
        rawText: string,
        source: AiDialogueUnit['source'],
    ) => {
        const spokenText = normalizeSpokenText(rawText);
        if (!spokenText) return;
        aiDialogueUnits.push({
            id,
            lang,
            persona,
            voice,
            category,
            spokenText,
            charCount: spokenText.length,
            textHash: computeTextHash(rawText),
            source,
        });
    };

    // Baseline English inline category/event IDs to report gaps in the 10 untranslated languages
    const baselineInlineIds = new Set<string>();
    for (const [cat, lines] of Object.entries(EN)) {
        (lines || []).forEach((_, idx) => baselineInlineIds.add(`ai.cat.${cat}.${idx}`));
    }
    const baselineQuickIds = QUICK_EN.map((_, idx) => `quickchat.${idx}`);

    // Track which persona maps to each AIPersonality by seat index
    const seatToPersonality: readonly AIPersonality[] = AI_PERSONALITIES;

    for (const lang of AI_INLINE_LANGS) {
        // 2a. public/dialogues/<lang>.json (runtime primary pool for all 4 seats)
        const jsonPack = loadDialogueJson(lang);
        for (const ev of ALL_BANTER_EVENTS) {
            const arr = jsonPack[ev];
            if (!Array.isArray(arr)) continue;
            arr.forEach((item, idx) => {
                for (const seat of [0, 1, 2, 3] as const) {
                    const persona = AI_PERSONA_COLOR_NAMES[seat];
                    const voice = AI_PERSONA_VOICE_MAP[seat];
                    const raw = resolveDialogueEntryText(item, voice);
                    pushAiUnit(
                        `ai.dialog.${ev}.${idx}`,
                        lang,
                        persona,
                        voice,
                        ev,
                        raw,
                        'dialogues_json',
                    );
                }
            });
        }

        // 2b. Inline banter category packs (EN, HI, UR, OTHER)
        const catPack = lang === 'en' ? EN : lang === 'hi' ? HI : lang === 'ur' ? UR : OTHER[lang];
        if (catPack) {
            for (const [cat, lines] of Object.entries(catPack)) {
                if (!Array.isArray(lines)) continue;
                lines.forEach((raw, idx) => {
                    for (const seat of [0, 1, 2, 3] as const) {
                        const persona = AI_PERSONA_COLOR_NAMES[seat];
                        const voice = AI_PERSONA_VOICE_MAP[seat];
                        pushAiUnit(
                            `ai.cat.${cat}.${idx}`,
                            lang,
                            persona,
                            voice,
                            cat,
                            raw,
                            'banter_inline',
                        );
                    }
                });
            }
        }

        // 2c. English persona-specific tables (PERSONA_EVENT_EN, PERSONA_EN, RIVALRY_CALLOUTS)
        if (lang === 'en') {
            for (const seat of [0, 1, 2, 3] as const) {
                const persona = AI_PERSONA_COLOR_NAMES[seat];
                const voice = AI_PERSONA_VOICE_MAP[seat];
                const personality = seatToPersonality[seat];
                const evPack = PERSONA_EVENT_EN[personality];
                for (const [ev, lines] of Object.entries(evPack || {})) {
                    (lines || []).forEach((raw, idx) => {
                        pushAiUnit(
                            `ai.persona_ev.${personality.toLowerCase()}.${ev}.${idx}`,
                            lang,
                            persona,
                            voice,
                            ev,
                            raw,
                            'banter_persona',
                        );
                    });
                }
                const pPack = PERSONA_EN[seat];
                for (const [cat, lines] of Object.entries(pPack || {})) {
                    (lines || []).forEach((raw, idx) => {
                        pushAiUnit(
                            `ai.persona_cat.${seat}.${cat}.${idx}`,
                            lang,
                            persona,
                            voice,
                            cat,
                            raw,
                            'banter_persona',
                        );
                    });
                }
                const rivalPack = RIVALRY_CALLOUTS[personality];
                for (const [kind, lines] of Object.entries(rivalPack || {})) {
                    (lines || []).forEach((raw, idx) => {
                        pushAiUnit(
                            `ai.rivalry.${kind}.${seat}.${idx}`,
                            lang,
                            persona,
                            voice,
                            `rivalry.${kind}`,
                            raw,
                            'rivalry',
                        );
                    });
                }
            }
        }

        // 2d. 12 Quick-chat phrases (en, hi, ur have localized inline arrays)
        const quickPack = lang === 'en' ? QUICK_EN : lang === 'hi' ? QUICK_HI : lang === 'ur' ? QUICK_UR : null;
        if (quickPack) {
            quickPack.forEach((q, idx) => {
                pushAiUnit(
                    `quickchat.${idx}`,
                    lang,
                    'quickchat',
                    'all',
                    'quickchat',
                    q.text,
                    'quickchat',
                );
            });
        }
    }

    // 3. Report missing inline dialogue & quick-chat IDs for the 10 untranslated languages (no translation performed!)
    const missingForUntranslatedLangs: Record<string, {
        hasDialogueJsonOnDisk: boolean;
        dialogueJsonLineCount: number;
        missingInlineCategoryIds: string[];
        missingQuickChatIds: string[];
    }> = {};

    for (const lang of AI_MISSING_INLINE_LANGS) {
        const jsonPack = loadDialogueJson(lang);
        let jsonLineCount = 0;
        for (const ev of ALL_BANTER_EVENTS) {
            const arr = jsonPack[ev];
            if (Array.isArray(arr)) jsonLineCount += arr.length;
        }
        const inlinePack = OTHER[lang];
        const missingInlineCategoryIds: string[] = [];
        for (const id of baselineInlineIds) {
            const [, , cat, idxStr] = id.split('.');
            const idx = Number(idxStr);
            if (!inlinePack?.[cat as keyof typeof inlinePack]?.[idx]) {
                missingInlineCategoryIds.push(id);
            }
        }
        missingForUntranslatedLangs[lang] = {
            hasDialogueJsonOnDisk: jsonLineCount > 0,
            dialogueJsonLineCount: jsonLineCount,
            missingInlineCategoryIds,
            missingQuickChatIds: [...baselineQuickIds],
        };
    }

    // 4. Compute totals & summaries
    const coachCharsByLang: Record<string, number> = {};
    const coachCharsByLesson: Record<string, number> = {};
    let coachTotalChars = 0;
    for (const u of coachUnits) {
        coachCharsByLang[u.lang] = (coachCharsByLang[u.lang] || 0) + u.charCount;
        coachCharsByLesson[u.group] = (coachCharsByLesson[u.group] || 0) + u.charCount;
        coachTotalChars += u.charCount;
    }

    const aiCharsByLang: Record<string, number> = {};
    const aiCharsByPersona: Record<string, number> = {};
    const aiCharsByCategory: Record<string, number> = {};
    const aiLinesByPersonaAndLang: Record<string, Record<string, number>> = {};
    let aiTotalChars = 0;
    const aiUniqueLineKeys = new Set<string>();
    let aiUniqueChars = 0;
    for (const u of aiDialogueUnits) {
        aiCharsByLang[u.lang] = (aiCharsByLang[u.lang] || 0) + u.charCount;
        aiCharsByPersona[u.persona] = (aiCharsByPersona[u.persona] || 0) + u.charCount;
        aiCharsByCategory[u.category] = (aiCharsByCategory[u.category] || 0) + u.charCount;
        if (!aiLinesByPersonaAndLang[u.lang]) aiLinesByPersonaAndLang[u.lang] = {};
        aiLinesByPersonaAndLang[u.lang][u.persona] = (aiLinesByPersonaAndLang[u.lang][u.persona] || 0) + 1;
        aiTotalChars += u.charCount;
        const uniqKey = `${u.lang}::${u.id}`;
        if (!aiUniqueLineKeys.has(uniqKey)) {
            aiUniqueLineKeys.add(uniqKey);
            aiUniqueChars += u.charCount;
        }
    }

    const payload = {
        generatedAt: new Date().toISOString(),
        voices: COACH_VOICE_SLOTS,
        personaVoiceMap: AI_PERSONA_VOICE_MAP,
        summary: {
            coach: {
                languages: allLangs.length,
                unitCount: coachUnits.length,
                totalCharsSingleVoice: coachTotalChars,
                totalCharsFourVoices: coachTotalChars * COACH_VOICE_SLOTS.length,
                charsByLang: coachCharsByLang,
                charsByLesson: coachCharsByLesson,
            },
            aiDialogues: {
                languagesExported: AI_INLINE_LANGS,
                unitCount: aiDialogueUnits.length,
                uniqueLineCount: aiUniqueLineKeys.size,
                totalCharsAllPersonas: aiTotalChars,
                uniqueTextCharsOnce: aiUniqueChars,
                charsByLang: aiCharsByLang,
                charsByPersona: aiCharsByPersona,
                charsByCategory: aiCharsByCategory,
                linesByPersonaAndLang: aiLinesByPersonaAndLang,
            },
            untranslatedInlineLanguages: missingForUntranslatedLangs,
        },
        coachUnits,
        aiDialogueUnits,
    };

    fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
    fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2), 'utf8');

    console.log(`=== Coach/Lesson/Tour/HowTo Voice Export ===`);
    console.log(`Output: ${path.relative(process.cwd(), OUT_PATH)}`);
    console.log(`Languages: ${allLangs.length} | Units: ${coachUnits.length}`);
    console.log(`Total chars (1 voice): ${coachTotalChars.toLocaleString()}`);
    console.log(`Estimated chars (4 voices): ${(coachTotalChars * COACH_VOICE_SLOTS.length).toLocaleString()}`);
    console.log('\n--- Coach chars per language ---');
    for (const lang of allLangs) {
        console.log(`  ${lang}: ${(coachCharsByLang[lang] || 0).toLocaleString()}`);
    }
    console.log('\n--- Coach chars per lesson/group (across 20 languages) ---');
    for (const [grp, chars] of Object.entries(coachCharsByLesson)) {
        console.log(`  ${grp}: ${chars.toLocaleString()}`);
    }

    console.log('\n=== AI Dialogues & Quick Chat Export ===');
    console.log(`Exported languages: ${AI_INLINE_LANGS.join(', ')}`);
    console.log(`Persona voice map: Red=${AI_PERSONA_VOICE_MAP[0]}, Green=${AI_PERSONA_VOICE_MAP[1]}, Yellow=${AI_PERSONA_VOICE_MAP[2]}, Cyan=${AI_PERSONA_VOICE_MAP[3]}`);
    console.log(`Total voiced units (all persona slots + quickchat): ${aiDialogueUnits.length.toLocaleString()}`);
    console.log(`Unique line IDs across 10 languages: ${aiUniqueLineKeys.size.toLocaleString()}`);
    console.log(`Total chars (all persona slots): ${aiTotalChars.toLocaleString()}`);
    console.log(`Unique chars (if shared text counted once): ${aiUniqueChars.toLocaleString()}`);

    console.log('\n--- AI chars per language ---');
    for (const lang of AI_INLINE_LANGS) {
        console.log(`  ${lang}: ${(aiCharsByLang[lang] || 0).toLocaleString()}`);
    }
    console.log('\n--- AI chars per persona ---');
    for (const [p, chars] of Object.entries(aiCharsByPersona)) {
        console.log(`  ${p}: ${chars.toLocaleString()}`);
    }
    console.log('\n--- AI chars per category ---');
    for (const [cat, chars] of Object.entries(aiCharsByCategory).sort((a, b) => a[0].localeCompare(b[0]))) {
        console.log(`  ${cat}: ${chars.toLocaleString()}`);
    }
    console.log('\n--- AI lines per persona per language ---');
    for (const lang of AI_INLINE_LANGS) {
        const row = aiLinesByPersonaAndLang[lang] || {};
        console.log(
            `  ${lang}: Red=${row.Red || 0}, Green=${row.Green || 0}, Yellow=${row.Yellow || 0}, Cyan=${row.Cyan || 0}, quickchat=${row.quickchat || 0}`,
        );
    }

    console.log('\n--- Missing inline banter & quick-chat IDs (10 untranslated languages, NOT translated) ---');
    for (const lang of AI_MISSING_INLINE_LANGS) {
        const info = missingForUntranslatedLangs[lang];
        console.log(
            `  ${lang}: dialogueJson=${info.hasDialogueJsonOnDisk ? `yes (${info.dialogueJsonLineCount} lines)` : 'no'} | missingInlineCatIds=${info.missingInlineCategoryIds.length} | missingQuickChatIds=${info.missingQuickChatIds.length}`,
        );
    }
    console.log(`\nQuick-chat missing IDs (same 12 IDs for es, fr, pt, ru, zh, ar, bn and all 10 above): ${baselineQuickIds.join(', ')}`);
    console.log(`Inline banter baseline category IDs (${baselineInlineIds.size}): ${Array.from(baselineInlineIds).join(', ')}`);
}

run();
