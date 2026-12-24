import fs from 'node:fs';
import path from 'node:path';
import {
    AI_PERSONA_VOICE_MAP,
    COACH_VOICE_SLOTS,
    PLACEHOLDER_VOICE_TEST_IDS,
    clearCoachAudioCacheForTest,
    computeCoachAutoPlayDurationMs,
    computeTextHash,
    getCoachVoiceSetting,
    getStaleCoachAudioWarnings,
    normalizeSpokenText,
    parseCoachManifestPayload,
    playCoachUnitAudio,
    registerCoachAudioGraphProvider,
    resolveCoachAudioEntry,
    setCoachVoiceSetting,
} from '../src/game/coachVoice';
import { ACTIVE_DEMO_LESSONS, type ActiveDemoLessonId } from '../src/game/demoLessonData';
import { getDemoLessonStepText } from '../src/game/demoLessonText';
import { buildHowToPlayCards } from '../src/game/howToPlayData';
import { SETTINGS_REGISTRY } from '../src/game/settingsRegistry';
import { getSettingsTourText } from '../src/game/settingsTourText';
import { LANGS } from '../src/i18n';

function assert(cond: unknown, msg: string): void {
    if (!cond) {
        console.error('❌ COACH VOICE COVERAGE TEST FAILED:', msg);
        process.exit(1);
    }
}

async function run(): Promise<void> {
    // 1. Text normalization & hashing
    const normalized = normalizeSpokenText(
        '<b>\u2066Step 1 / 5\u2069</b>: Roll 4 + 2 = 6 🎲✨',
    );
    assert(normalized.includes('Step 1 of 5'), `Expected normalized step counter, got: ${normalized}`);
    assert(normalized.includes('4 plus 2 equals 6'), `Expected expanded dice equation, got: ${normalized}`);
    assert(!/[<>\u2066\u2069🎲✨]/.test(normalized), `Expected no markup/bidi/emoji, got: ${normalized}`);
    assert(
        computeTextHash('4 + 2 = 6') === computeTextHash('  <b>4 + 2 = 6</b> 🎲 '),
        'computeTextHash must be deterministic on normalized spoken text',
    );

    // 2. Persona voice mapping default
    assert(AI_PERSONA_VOICE_MAP[0] === 'man', 'Red (seat 0) defaults to man');
    assert(AI_PERSONA_VOICE_MAP[1] === 'woman', 'Green (seat 1) defaults to woman');
    assert(AI_PERSONA_VOICE_MAP[2] === 'boy', 'Yellow (seat 2) defaults to boy');
    assert(AI_PERSONA_VOICE_MAP[3] === 'girl', 'Cyan (seat 3) defaults to girl');

    // 3. Auto-play duration formula: max(textBasedMs, audioDurationMs + 1000)
    assert(computeCoachAutoPlayDurationMs(4000, null) === 4000, 'Missing audio keeps text-based timing');
    assert(computeCoachAutoPlayDurationMs(4000, 2000) === 4000, 'Shorter audio keeps text-based timing');
    assert(computeCoachAutoPlayDurationMs(4000, 5200) === 6200, 'Longer audio extends to audioDuration + 1000ms');

    // 4. Placeholder beep MP3s exist, have valid audio headers, and match manifest hashes
    const manifestPath = path.resolve('public/coach-audio/en/man/manifest.json');
    assert(fs.existsSync(manifestPath), 'Placeholder manifest public/coach-audio/en/man/manifest.json must exist');
    const manifestRaw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const manifestMap = parseCoachManifestPayload(manifestRaw);
    for (const id of PLACEHOLDER_VOICE_TEST_IDS) {
        const entry = manifestMap.get(id);
        assert(Boolean(entry), `Placeholder manifest must include ${id}`);
        const mp3Path = path.resolve(`public/coach-audio/en/man/${id}.mp3`);
        assert(fs.existsSync(mp3Path), `Placeholder MP3 must exist: ${mp3Path}`);
        const buf = fs.readFileSync(mp3Path);
        assert(buf.byteLength > 256, `Placeholder MP3 must be non-empty: ${mp3Path}`);
        // Valid MP3 starts with ID3 tag or MPEG frame sync (0xFF 0xE0+)
        const isId3 = buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33;
        const isSync = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
        assert(isId3 || isSync, `Placeholder MP3 must have valid ID3/MPEG header: ${mp3Path}`);

        const [lessonId, stepId] = id.split('.') as [ActiveDemoLessonId, string];
        const copy = getDemoLessonStepText(lessonId, stepId, 'en');
        const expectedHash = computeTextHash(`${copy.title}. ${copy.text}`);
        assert(
            entry!.textHash === expectedHash,
            `Placeholder manifest hash mismatch for ${id}: ${entry!.textHash} !== ${expectedHash}`,
        );
    }

    // 5. Stale hash detection & recording graph routing test (no speechSynthesis ever touched)
    let connectedToMaster = false;
    let sourceStarted = false;
    const fakeMaster = { id: 'master' } as unknown as GainNode;
    const fakeGain = {
        gain: { value: 1 },
        connect(target: unknown) {
            if (target === fakeMaster) connectedToMaster = true;
            return target;
        },
        disconnect() {},
    };
    const fakeSrc = {
        buffer: null as unknown,
        playbackRate: { value: 1 },
        onended: null as null | (() => void),
        connect() {
            return fakeGain;
        },
        start() {
            sourceStarted = true;
        },
        stop() {},
        disconnect() {},
    };
    const fakeCtx = {
        state: 'running',
        currentTime: 0,
        resume: async () => {},
        createBufferSource: () => fakeSrc,
        createGain: () => fakeGain,
        decodeAudioData: async () => ({ duration: 0.45 } as AudioBuffer),
    } as unknown as AudioContext;

    const origFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/coach-audio/en/man/manifest.json') {
            return new Response(JSON.stringify(manifestRaw), {
                status: 200,
                headers: { 'content-type': 'application/json' },
            });
        }
        if (url.endsWith('.mp3')) {
            const name = path.basename(url);
            const fp = path.resolve('public/coach-audio/en/man', name);
            if (fs.existsSync(fp)) {
                const bytes = fs.readFileSync(fp);
                return new Response(bytes, { status: 200, headers: { 'content-type': 'audio/mpeg' } });
            }
        }
        return new Response('missing', { status: 404 });
    }) as typeof fetch;

    try {
        clearCoachAudioCacheForTest();
        registerCoachAudioGraphProvider(() => ({ c: fakeCtx, out: fakeMaster }));
        setCoachVoiceSetting('man');
        assert(getCoachVoiceSetting() === 'man', 'In-memory voice slot set to man');

        // Stale hash warning check
        const staleEntry = await resolveCoachAudioEntry(
            'en',
            'man',
            PLACEHOLDER_VOICE_TEST_IDS[0],
            'DIFFERENT TEXT TO FORCE HASH MISMATCH',
        );
        assert(staleEntry === null, 'Stale textHash must return null');
        assert(getStaleCoachAudioWarnings().length === 1, 'Stale textHash must record a dev warning');

        // Valid playback routes through sfx master (captured by MediaRecorder recordDest)
        const [lid, sid] = PLACEHOLDER_VOICE_TEST_IDS[0].split('.') as [ActiveDemoLessonId, string];
        const copy = getDemoLessonStepText(lid, sid, 'en');
        const res = await playCoachUnitAudio({
            lang: 'en',
            unitId: PLACEHOLDER_VOICE_TEST_IDS[0],
            expectedText: `${copy.title}. ${copy.text}`,
        });
        assert(res.played === true, 'Valid placeholder MP3 must play');
        assert(connectedToMaster && sourceStarted, 'AudioBufferSourceNode must connect through master (recordDest) and start');
    } finally {
        globalThis.fetch = origFetch;
        registerCoachAudioGraphProvider(null);
        setCoachVoiceSetting('off');
        clearCoachAudioCacheForTest();
    }

    // 6. Manifest coverage report per lang/voice (REPORT ONLY — MUST NOT fail build for missing files!)
    const lessonIds = Object.keys(ACTIVE_DEMO_LESSONS) as ActiveDemoLessonId[];
    const expectedUnitIds: string[] = [];
    for (const lid of lessonIds) {
        for (const step of ACTIVE_DEMO_LESSONS[lid].steps) expectedUnitIds.push(`${lid}.${step.id}`);
    }
    for (const entry of SETTINGS_REGISTRY) expectedUnitIds.push(entry.id);
    for (const card of buildHowToPlayCards('en')) {
        expectedUnitIds.push(card.part === 'walkthrough' ? `howto.w${card.stepNumber}` : `howto.g${card.guideNumber}`);
    }

    console.log(`\n=== Coach Audio Manifest Coverage Report (${expectedUnitIds.length} coach units/lang) ===`);
    let totalPresent = 0;
    let totalExpected = 0;
    for (const lang of LANGS.map((l) => l.code)) {
        const parts: string[] = [];
        for (const voice of COACH_VOICE_SLOTS) {
            const mp = path.resolve(`public/coach-audio/${lang}/${voice}/manifest.json`);
            totalExpected += expectedUnitIds.length;
            if (!fs.existsSync(mp)) {
                parts.push(`${voice}=0/${expectedUnitIds.length} (missing ${expectedUnitIds.length})`);
                continue;
            }
            const parsed = parseCoachManifestPayload(JSON.parse(fs.readFileSync(mp, 'utf8')));
            let present = 0;
            let stale = 0;
            for (const uid of expectedUnitIds) {
                const e = parsed.get(uid);
                if (!e) continue;
                present++;
                // Check hash for demo lesson steps & tour steps
                if (uid.startsWith('setting.')) {
                    const tc = getSettingsTourText(uid, lang);
                    if (e.textHash !== computeTextHash(`${tc.title}. ${tc.text}`)) stale++;
                } else if (!uid.startsWith('howto.')) {
                    const [l, s] = uid.split('.') as [ActiveDemoLessonId, string];
                    const dc = getDemoLessonStepText(l, s, lang);
                    if (e.textHash !== computeTextHash(`${dc.title}. ${dc.text}`)) stale++;
                }
            }
            totalPresent += present;
            parts.push(`${voice}=${present}/${expectedUnitIds.length}${stale ? ` stale=${stale}` : ''} (missing ${expectedUnitIds.length - present})`);
        }
        console.log(`  ${lang}: ${parts.join(' | ')}`);
    }
    console.log(`Summary: ${totalPresent}/${totalExpected} coach audio clips present (missing clips do NOT fail the build).`);
    console.log('✅ PASS: coach_voice_coverage');
}

void run();
