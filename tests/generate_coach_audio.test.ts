import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Voice as EdgeVoice } from 'msedge-tts';
import {
    computeTextHash,
    parseCoachManifestPayload,
    type CoachAudioManifestEntry,
} from '../src/game/coachVoice';
import {
    analyzeEdgeVoiceCoverage,
    checkBudget,
    classifyCoachGroup,
    computeBackoffMs,
    DEFAULT_GEMINI_TTS_MODEL,
    formatDryRunSummary,
    getClipFilePath,
    getManifestFilePath,
    isDailyQuotaError,
    isRateLimitError,
    loadManifestFile,
    parseCliArgs,
    saveManifestAtomic,
    scrubSecret,
    selectTasks,
    shouldSkipUnit,
    transcodeToMp3WithFfmpeg,
    upsertManifestEntry,
    type CoachTextsExport,
} from '../scripts/generate-coach-audio';

function runTest(name: string, fn: () => void): void {
    fn();
    console.log(`PASS ${name}`);
}

const sampleExport: CoachTextsExport = {
    coachUnits: [
        {
            id: 'howto_basics.step1',
            lang: 'ur',
            group: 'howto_basics',
            spokenText: 'چھکا آتے ہی گوٹی باہر نکالیں',
            charCount: 28,
            textHash: computeTextHash('چھکا آتے ہی گوٹی باہر نکالیں'),
        },
        {
            id: 'how_to_play.intro',
            lang: 'ur',
            group: 'how_to_play',
            spokenText: 'لوڈو کھیلنے کا طریقہ سیکھیں',
            charCount: 27,
            textHash: computeTextHash('لوڈو کھیلنے کا طریقہ سیکھیں'),
        },
        {
            id: 'settings_tour.audio',
            lang: 'en',
            group: 'settings_tour',
            spokenText: 'Adjust sound effects here',
            charCount: 25,
            textHash: computeTextHash('Adjust sound effects here'),
        },
    ],
    aiDialogueUnits: [
        {
            id: 'ai.red.roll6.01',
            lang: 'ur',
            persona: 'Red',
            voice: 'man',
            category: 'roll6',
            spokenText: 'واہ، چھکا آگیا!',
            charCount: 15,
            textHash: computeTextHash('واہ، چھکا آگیا!'),
            source: 'banter',
        },
        {
            id: 'ai.qc.gg',
            lang: 'ur',
            persona: 'quickchat',
            voice: 'all',
            category: 'quickchat',
            spokenText: 'بہت عمدہ کھیل!',
            charCount: 14,
            textHash: computeTextHash('بہت عمدہ کھیل!'),
            source: 'quickchat',
        },
    ],
};

// 1. CLI parsing & defaults
runTest('parseCliArgs handles defaults, flags, and invalid inputs', () => {
    const def = parseCliArgs([]);
    assert.equal(def.provider, 'gemini');
    assert.equal(def.model, DEFAULT_GEMINI_TTS_MODEL);
    assert.equal(def.langs, 'all');
    assert.equal(def.voices, 'all');
    assert.equal(def.group, 'all');
    assert.equal(def.dryRun, false);
    assert.equal(def.rpm, 3);
    assert.equal(def.rpd, 10);

    const edge = parseCliArgs([
        '--provider', 'edge',
        '--lang=ur,en',
        '--voice', 'man,girl',
        '--group', 'ai_dialogues',
        '--limit', '5',
        '--max-chars', '500',
        '--dry-run',
    ]);
    assert.equal(edge.provider, 'edge');
    assert.deepEqual(edge.langs, ['ur', 'en']);
    assert.deepEqual(edge.voices, ['man', 'girl']);
    assert.equal(edge.group, 'ai_dialogues');
    assert.equal(edge.limit, 5);
    assert.equal(edge.maxChars, 500);
    assert.equal(edge.dryRun, true);
    assert.equal(edge.rpm, 30);
    assert.equal(edge.rpd, 50000);

    assert.throws(() => parseCliArgs(['--provider', 'invalid']), /Invalid --provider/);
    assert.throws(() => parseCliArgs(['--voice', 'robot']), /Invalid --voice/);
    assert.throws(() => parseCliArgs(['--group', 'unknown']), /Invalid --group/);
    assert.throws(() => parseCliArgs(['--limit', '0']), /positive integer/);
    assert.throws(() => parseCliArgs(['--bogus']), /Unknown option/);
});

// 2. Unit selection & filtering
runTest('selectTasks filters groups, languages, voices, expands quickchat, and applies limit', () => {
    assert.equal(classifyCoachGroup('settings_tour'), 'tour');
    assert.equal(classifyCoachGroup('how_to_play'), 'howto');
    assert.equal(classifyCoachGroup('rule_capture'), 'rules');

    const urRules = selectTasks(sampleExport, { langs: ['ur'], voices: ['man'], group: 'rules', limit: null });
    assert.equal(urRules.length, 1);
    assert.equal(urRules[0].id, 'howto_basics.step1');

    const urHowto = selectTasks(sampleExport, { langs: ['ur'], voices: ['woman'], group: 'howto', limit: null });
    assert.equal(urHowto.length, 1);
    assert.equal(urHowto[0].id, 'how_to_play.intro');

    const enTour = selectTasks(sampleExport, { langs: ['en'], voices: ['boy'], group: 'tour', limit: null });
    assert.equal(enTour.length, 1);
    assert.equal(enTour[0].id, 'settings_tour.audio');

    // Quickchat has voice='all', so selecting man+woman expands quickchat to both while keeping Red=man only once
    const urAi = selectTasks(sampleExport, { langs: ['ur'], voices: ['man', 'woman'], group: 'ai_dialogues', limit: null });
    assert.deepEqual(
        urAi.map((t) => `${t.voice}:${t.id}`),
        ['man:ai.red.roll6.01', 'man:ai.qc.gg', 'woman:ai.qc.gg'],
    );

    const limited = selectTasks(sampleExport, { langs: 'all', voices: ['man'], group: 'all', limit: 2 });
    assert.equal(limited.length, 2);
});

// 3. Hash/skip logic & resume after interruption + manifest compatibility
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'coach-gen-test-'));
try {
    runTest('shouldSkipUnit checks both MP3 existence/size and matching textHash', () => {
        const task = {
            id: 'unit.a',
            lang: 'ur',
            voice: 'man' as const,
            textHash: 'abcd1234',
        };
        const mp3Path = getClipFilePath(tmpRoot, task.lang, task.voice, task.id);
        fs.mkdirSync(path.dirname(mp3Path), { recursive: true });

        const map = new Map<string, CoachAudioManifestEntry>();
        // Missing manifest entry
        assert.equal(shouldSkipUnit(tmpRoot, task, map), false);

        // Matching entry, missing file
        map.set(task.id, { id: task.id, textHash: 'abcd1234', durationMs: 900 });
        assert.equal(shouldSkipUnit(tmpRoot, task, map), false);

        // Tiny corrupt file (<= 64 bytes)
        fs.writeFileSync(mp3Path, Buffer.alloc(16, 1));
        assert.equal(shouldSkipUnit(tmpRoot, task, map), false);

        // Valid-size file + matching hash -> skip!
        fs.writeFileSync(mp3Path, Buffer.alloc(256, 0x55));
        assert.equal(shouldSkipUnit(tmpRoot, task, map), true);

        // Stale hash -> must regenerate!
        map.set(task.id, { id: task.id, textHash: 'deadbeef', durationMs: 900 });
        assert.equal(shouldSkipUnit(tmpRoot, task, map), false);
    });

    runTest('resume after interruption skips finished lines and preserves coachVoice.ts manifest format', () => {
        const outDir = path.join(tmpRoot, 'resume-out');
        const manifestPath = getManifestFilePath(outDir, 'ur', 'man');

        const tasks = [
            { id: 't.01', lang: 'ur', voice: 'man' as const, textHash: computeTextHash('line 1') },
            { id: 't.02', lang: 'ur', voice: 'man' as const, textHash: computeTextHash('line 2') },
            { id: 't.03', lang: 'ur', voice: 'man' as const, textHash: computeTextHash('line 3') },
            { id: 't.04', lang: 'ur', voice: 'man' as const, textHash: computeTextHash('line 4') },
            { id: 't.05', lang: 'ur', voice: 'man' as const, textHash: computeTextHash('line 5') },
        ];

        // Simulate generating first 2 clips and interrupting before clip 3
        let manifest = loadManifestFile(manifestPath, 'ur', 'man');
        for (const t of tasks.slice(0, 2)) {
            const p = getClipFilePath(outDir, t.lang, t.voice, t.id);
            fs.mkdirSync(path.dirname(p), { recursive: true });
            fs.writeFileSync(p, Buffer.alloc(300, 0x42));
            manifest = upsertManifestEntry(manifest, { id: t.id, textHash: t.textHash, durationMs: 1200 });
            saveManifestAtomic(manifestPath, manifest);
        }

        // Simulate updating an existing entry stays deduplicated & sorted
        manifest = upsertManifestEntry(manifest, { id: 't.01', textHash: tasks[0].textHash, durationMs: 1350 });
        saveManifestAtomic(manifestPath, manifest);

        // Reload manifest from disk (next run / resume tomorrow)
        const reloaded = loadManifestFile(manifestPath, 'ur', 'man');
        assert.equal(reloaded.lang, 'ur');
        assert.equal(reloaded.voice, 'man');
        assert.equal(reloaded.entries.length, 2);
        assert.deepEqual(
            reloaded.entries.map((e) => e.id),
            ['t.01', 't.02'],
        );
        assert.equal(reloaded.entries[0].durationMs, 1350);

        // Verify coachVoice.ts runtime parser accepts the exact generated manifest format
        const rawJson = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        const runtimeMap = parseCoachManifestPayload(rawJson);
        assert.equal(runtimeMap.size, 2);
        assert.deepEqual(runtimeMap.get('t.01'), {
            id: 't.01',
            textHash: tasks[0].textHash,
            durationMs: 1350,
        });

        // Assert exact 2 skipped and 3 remaining
        const skipped = tasks.filter((t) => shouldSkipUnit(outDir, t, runtimeMap));
        const remaining = tasks.filter((t) => !shouldSkipUnit(outDir, t, runtimeMap));
        assert.deepEqual(skipped.map((t) => t.id), ['t.01', 't.02']);
        assert.deepEqual(remaining.map((t) => t.id), ['t.03', 't.04', 't.05']);
    });

    runTest('checkBudget enforces both --max-chars and --rpd caps', () => {
        assert.deepEqual(
            checkBudget({ nextCharCount: 40, charsSpent: 60, maxChars: 100, requestsMade: 2, rpd: 10 }),
            { allowed: true },
        );
        assert.deepEqual(
            checkBudget({ nextCharCount: 41, charsSpent: 60, maxChars: 100, requestsMade: 2, rpd: 10 }),
            { allowed: false, reason: 'max_chars' },
        );
        assert.deepEqual(
            checkBudget({ nextCharCount: 10, charsSpent: 0, maxChars: null, requestsMade: 10, rpd: 10 }),
            { allowed: false, reason: 'rpd' },
        );
    });

    runTest('quota, rate-limit, backoff, secret scrubbing, and dry-run summary helpers work', () => {
        assert.equal(isDailyQuotaError(429, 'Quota exceeded for metric: GenerateRequestsPerDayPerProject'), true);
        assert.equal(isDailyQuotaError(429, 'Rate limit exceeded per minute'), false);
        assert.equal(isDailyQuotaError(500, 'daily limit'), false);

        assert.equal(isRateLimitError(429, 'Too many requests'), true);
        assert.equal(isRateLimitError(403, 'RESOURCE_EXHAUSTED'), true);
        assert.equal(isRateLimitError(400, 'bad request'), false);

        assert.equal(computeBackoffMs(0, 3), 20_000);
        assert.equal(computeBackoffMs(5, 60), 64_000);
        assert.equal(computeBackoffMs(10, 60), 120_000);

        const secret = 'AIzaSyTESTSECRETKEY123456';
        assert.equal(scrubSecret(`Error with key=${secret} failed`, secret), 'Error with key=[REDACTED_KEY] failed');
        assert.equal(scrubSecret('no key here', 'short'), 'no key here');

        const summary = formatDryRunSummary({
            provider: 'gemini',
            model: DEFAULT_GEMINI_TTS_MODEL,
            totalSelected: 10,
            alreadyDone: 3,
            pending: 7,
            pendingChars: 210,
            rpm: 3,
            rpd: 10,
            maxChars: 500,
        });
        assert.match(summary, /no API calls made/i);
        assert.match(summary, /Already done.*3/);
        assert.match(summary, /Pending to generate: 7 units \/ 210 chars/);
        assert.match(summary, /max-chars=500/);
    });

    runTest('analyzeEdgeVoiceCoverage flags languages with fewer than 4 distinct voices', () => {
        const mockVoices = [
            { ShortName: 'ur-PK-AsadNeural', Locale: 'ur-PK', Gender: 'Male' },
            { ShortName: 'ur-PK-UzmaNeural', Locale: 'ur-PK', Gender: 'Female' },
            { ShortName: 'en-US-AndrewNeural', Locale: 'en-US', Gender: 'Male' },
            { ShortName: 'en-US-GuyNeural', Locale: 'en-US', Gender: 'Male' },
            { ShortName: 'en-US-EmmaNeural', Locale: 'en-US', Gender: 'Female' },
            { ShortName: 'en-US-AriaNeural', Locale: 'en-US', Gender: 'Female' },
        ] as unknown as EdgeVoice[];

        const report = analyzeEdgeVoiceCoverage(mockVoices, ['ur', 'en', 'fa']);
        const ur = report.find((r) => r.lang === 'ur')!;
        const en = report.find((r) => r.lang === 'en')!;
        const fa = report.find((r) => r.lang === 'fa')!;

        assert.equal(ur.totalVoices, 2);
        assert.equal(ur.fewerThanFour, true);
        assert.equal(en.totalVoices, 4);
        assert.equal(en.fewerThanFour, false);
        assert.equal(fa.totalVoices, 0);
        assert.equal(fa.fewerThanFour, true);
    });

    runTest('local ffmpeg transcode produces mono 24kbps MP3 with positive durationMs (no API calls)', () => {
        const check = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
        if (check.error || check.status !== 0) {
            console.log('SKIP ffmpeg smoke test (ffmpeg not installed)');
            return;
        }
        const wavPath = path.join(tmpRoot, 'tone.wav');
        const outMp3 = path.join(tmpRoot, 'tone.mp3');
        const gen = spawnSync(
            'ffmpeg',
            [
                '-y',
                '-loglevel', 'error',
                '-f', 'lavfi',
                '-i', 'sine=frequency=440:duration=0.6',
                '-af', 'adelay=250|250,apad=pad_dur=0.25',
                '-ac', '1',
                '-ar', '24000',
                wavPath,
            ],
            { encoding: 'utf8' },
        );
        assert.equal(gen.status, 0, gen.stderr || 'failed to synthesize local test wav');

        const durationMs = transcodeToMp3WithFfmpeg(wavPath, outMp3, 'audio/wav');
        assert.ok(fs.existsSync(outMp3));
        assert.ok(fs.statSync(outMp3).size > 500, 'output MP3 should be non-empty');
        assert.ok(durationMs > 200 && durationMs < 2000, `unexpected trimmed durationMs: ${durationMs}`);
    });
} finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
}

console.log('\nAll generate_coach_audio tests passed.');
