import { ACTIVE_DEMO_LESSONS } from '../src/game/demoLessonData';
import {
    getActiveDemoLessonId,
    getDemoPreviewLang,
    isDemo,
    isDemoBanterAllowed,
    isDemoTtsAllowed,
    setDemoActive,
    setDemoPreviewLang,
} from '../src/game/demoMode';
import { getActiveAdSession, preloadInterstitialAd, showInterstitialAd } from '../src/sdk/adService';
import { getProgression, recordMissionEvent } from '../src/sdk/progression';
import { recordAdaptiveHumanMove, recordAdaptiveMatchOutcome, loadAdaptiveAiProfile } from '../src/state/aiAdaptiveProfile';
import { loadMatchHistory, recordCompletedMatch } from '../src/state/matchHistory';
import { safeSessionStorage, safeStorage } from '../src/state/storage';
import { store, updatePrefs } from '../src/state/store';
import * as sfx from '../src/game/sfx';
import {
    clearCoachAudioCacheForTest,
    getCoachVoiceSetting,
    loadCoachManifest,
    setCoachVoiceSetting,
} from '../src/game/coachVoice';

function assert(cond: unknown, msg: string): void {
    if (!cond) {
        console.error('❌ DEMO ISOLATION TEST FAILED:', msg);
        process.exit(1);
    }
}

async function run(): Promise<void> {
    assert(isDemo() === false, 'isDemo() starts false');

    // Seed a paused real match & baseline persistence state before entering Demo
    store.patch({
        phase: 'playing',
        paused: true,
        pauseReason: 'manual',
        current: 2,
        progress: [45, 22, 18, 5],
        modal: null,
    });
    store.patchSettings({ lang: 'en', sound: true, music: true, captureWarningMode: 'off' });

    const preProgression = JSON.stringify(getProgression());
    const preHistory = JSON.stringify(loadMatchHistory());
    const preAiProfile = JSON.stringify(loadAdaptiveAiProfile());
    const preStoreSnap = store.get();

    // Activate Demo sandbox
    assert(
        ACTIVE_DEMO_LESSONS.rule_capture_quota_penalty.demoCaptureWarningMode === 'always',
        'rule_capture_quota_penalty scopes demoCaptureWarningMode to always inside demo lesson definition',
    );
    setDemoActive(true, { lessonId: 'rule_capture_quota_penalty', allowBanter: false, allowTts: false });
    assert(isDemo() === true, 'isDemo() is true after setDemoActive(true)');
    assert(getActiveDemoLessonId() === 'rule_capture_quota_penalty', 'getActiveDemoLessonId returns active lesson');
    assert(
        store.get().settings.captureWarningMode === 'off',
        'Demo captureWarningMode override must never mutate persisted store.settings.captureWarningMode',
    );
    assert(isDemoBanterAllowed() === false, 'Banter muted by default in demo');
    assert(isDemoTtsAllowed() === false, 'TTS muted by default in demo');

    // 1. Storage writes blocked during Demo
    safeStorage.setItem('demo_isolation_probe_local', 'should_not_persist');
    safeSessionStorage.setItem('demo_isolation_probe_sess', 'should_not_persist');
    assert(
        safeStorage.getItem('demo_isolation_probe_local') === null,
        'safeStorage.setItem must be a no-op while isDemo() is true',
    );
    assert(
        safeSessionStorage.getItem('demo_isolation_probe_sess') === null,
        'safeSessionStorage.setItem must be a no-op while isDemo() is true',
    );

    // 2. Language preview switch stays ephemeral inside Demo without mutating persisted settings
    updatePrefs({ language: 'fa' });
    assert(getDemoPreviewLang() === 'fa', 'updatePrefs routes language to demoPreviewLang in Demo');
    assert(store.get().settings.lang === 'en', 'Real store settings.lang must stay unchanged during Demo');
    setDemoPreviewLang('ur');
    assert(getDemoPreviewLang() === 'ur', 'setDemoPreviewLang switches demo preview language cleanly');

    // 3. Persistent store / paused real match mutations blocked during Demo
    store.patch({ phase: 'menu', paused: false, current: 0, progress: [0, 0, 0, 0] });
    store.patchSettings({ lang: 'zh', sound: false });
    store.patchPlayer(0, { name: 'MutatedByDemo' });
    store.openChildModal('settings');
    store.pauseLocalMatch();
    store.resumeLocalMatch();
    store.triggerTokenCelebration(0, 'victory');
    const duringStore = store.get();
    assert(duringStore.phase === preStoreSnap.phase && duringStore.paused === true, 'Paused real match phase/paused preserved during Demo');
    assert(duringStore.current === 2 && duringStore.progress[0] === 45, 'Real match turn & progress untouched during Demo');
    assert(duringStore.settings.lang === 'en' && duringStore.settings.sound === true, 'Real settings untouched during Demo');
    assert(duringStore.modal === null && duringStore.tokenCelebration === null, 'Real modals/celebrations untouched during Demo');

    // 4. Progression, match history, adaptive AI, ads & TTS blocked during Demo
    recordMissionEvent('capture', 3);
    recordCompletedMatch({
        matchKey: 'demo_fake_match',
        result: [{ idx: 0, pct: 100 }],
        winner: 0,
        durationSec: 60,
        isOnline: false,
    });
    recordAdaptiveHumanMove(true, true);
    recordAdaptiveMatchOutcome(true, 60);

    assert(JSON.stringify(getProgression()) === preProgression, 'Progression & missions untouched during Demo');
    assert(JSON.stringify(loadMatchHistory()) === preHistory, 'Match history untouched during Demo');
    assert(JSON.stringify(loadAdaptiveAiProfile()) === preAiProfile, 'Adaptive AI profile untouched during Demo');

    await preloadInterstitialAd('demo_probe');
    let adErrorCalled = false;
    showInterstitialAd({
        placement: 'demo_probe',
        onAdComplete: () => {
            assert(false, 'Ad should never complete inside Demo');
        },
        onAdError: () => {
            adErrorCalled = true;
        },
    });
    assert(adErrorCalled && getActiveAdSession() === null, 'Ads are disabled and create zero active sessions during Demo');

    await sfx.speak({ text: 'Demo muted line', lang: 'en', player: 0 });

    // 4b. Static /coach-audio asset loads are allowed during Demo, voice slot is in-memory only (zero storage writes)
    setCoachVoiceSetting('man');
    assert(getCoachVoiceSetting() === 'man', 'Coach voice slot switches in memory during Demo');
    assert(
        safeStorage.getItem('coachVoice') === null && safeSessionStorage.getItem('coachVoice') === null,
        'Coach voice slot must never write to storage',
    );
    const origFetch = globalThis.fetch;
    const fetchedUrls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
        const url = String(input);
        fetchedUrls.push(url);
        if (url === '/coach-audio/en/man/manifest.json') {
            return new Response(
                JSON.stringify({
                    lang: 'en',
                    voice: 'man',
                    entries: [{ id: 'howto_basics.basics_base_yard', textHash: '8634533e', durationMs: 450 }],
                }),
                { status: 200, headers: { 'content-type': 'application/json' } },
            );
        }
        return new Response('blocked', { status: 403 });
    }) as typeof fetch;
    try {
        clearCoachAudioCacheForTest();
        const manifest = await loadCoachManifest('en', 'man');
        assert(
            manifest !== null && manifest.has('howto_basics.basics_base_yard'),
            'Static /coach-audio manifest load is allowed during Demo',
        );
        assert(
            fetchedUrls.every((u) => u.startsWith('/coach-audio/')),
            'Only static /coach-audio asset URLs may be requested during Demo coach voice load',
        );
    } finally {
        globalThis.fetch = origFetch;
        clearCoachAudioCacheForTest();
        setCoachVoiceSetting('off');
    }

    // 5. Cycle through new Phase C2c lessons (Save Token, Gul, Lucky 7/Wish, Coloured Path Win, Rivalry, Timer)
    for (const id of [
        'rule_save_your_token',
        'rule_gul_or_pass',
        'rule_lucky7_and_wish',
        'rule_colored_path_win',
        'rule_rivalry',
        'rule_turn_timer',
    ] as const) {
        setDemoActive(true, { lessonId: id, allowBanter: false, allowTts: false });
        assert(isDemo() === true && getActiveDemoLessonId() === id, `Demo isolation active for ${id}`);
        safeStorage.setItem(`demo_probe_${id}`, 'blocked');
        assert(safeStorage.getItem(`demo_probe_${id}`) === null, `Storage write blocked inside ${id}`);
        recordMissionEvent('win', 1);
        assert(JSON.stringify(getProgression()) === preProgression, `Progression untouched inside ${id}`);
        assert(JSON.stringify(loadMatchHistory()) === preHistory, `Match history untouched inside ${id}`);
        assert(getActiveAdSession() === null, `Zero ad sessions created inside ${id}`);
    }

    // 6. Exit Demo restores previous state cleanly
    setDemoActive(false);
    assert(isDemo() === false, 'isDemo() returns false after exit');
    assert(getDemoPreviewLang() === null, 'demoPreviewLang clears on Demo exit');
    assert(
        store.get().phase === 'playing' && store.get().paused === true && store.get().current === 2,
        'Paused real match remains intact immediately after exiting Demo',
    );

    // Clean up test store mutations
    store.patch({
        phase: 'menu',
        paused: false,
        pauseReason: null,
        current: 0,
        progress: [0, 0, 0, 0],
    });
    console.log('✅ PASS: demo_isolation (storage, store, paused match, progression, history, AI profile, ads, audio, all 6 Phase C2c lessons)');
}

void run();
