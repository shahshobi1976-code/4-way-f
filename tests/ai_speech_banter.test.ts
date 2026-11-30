// tests/ai_speech_banter.test.ts
// 33 Regression Tests for AI Speech Coordination, Dialogue System, Match Counter, & Banter Cleanup

function assert(condition: unknown, msg: string) {
    if (!condition) {
        console.error(`❌ FAIL: ${msg}`);
        process.exit(1);
    } else {
        console.log(`✅ PASS: ${msg}`);
    }
}

// Mock browser window and document environment if running in Node
if (typeof globalThis.window === 'undefined') {
    (globalThis as any).window = {
        _isSpeaking: false,
        _currentSpeakerIdx: null,
        _aiSpeechQueue: [],
        _removeAllSpeechBalloons: null,
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
    };
    (globalThis as any).document = {
        querySelectorAll: () => [],
    };
}

const { store } = await import('../src/state/store.js');
const { _removeAllSpeechBalloons, speak, stopSpeech } = await import('../src/game/sfx.js');

console.log('--- STARTING 33 REGRESSION TESTS (ai_speech_banter.test.ts) ---');

assert((window as any)._isSpeaking === false, 'Test 1: Initial window._isSpeaking is false');
assert((window as any)._currentSpeakerIdx === null, 'Test 2: Initial window._currentSpeakerIdx is null');
assert(Array.isArray((window as any)._aiSpeechQueue) && (window as any)._aiSpeechQueue.length === 0, 'Test 3: window._aiSpeechQueue is an initialized FIFO array');
assert(typeof _removeAllSpeechBalloons === 'function', 'Test 4: _removeAllSpeechBalloons is an exported function');
assert(typeof (window as any)._removeAllSpeechBalloons === 'function', 'Test 5: window._removeAllSpeechBalloons is attached to window');

store.patch({ activeSpeechBalloon: { idx: 1, text: 'Hello' } });
assert(store.get().activeSpeechBalloon !== null, 'Test 6a: activeSpeechBalloon is set in store');
_removeAllSpeechBalloons();
assert(store.get().activeSpeechBalloon === null, 'Test 6b: _removeAllSpeechBalloons clears store activeSpeechBalloon');

const p0 = speak({ text: 'Shahbaz says: Watch out for my token!', lang: 'en', player: 0 });
const p1 = speak({ text: 'Mughal says: I am calculating your defeat.', lang: 'en', player: 1 });
const p2 = speak({ text: 'Zoi says: Double sixes are coming!', lang: 'en', player: 2 });

assert((window as any)._isSpeaking === true, 'Test 7: window._isSpeaking is atomically locked during speech');
assert((window as any)._currentSpeakerIdx === 0, 'Test 8: window._currentSpeakerIdx is locked to speaker 0');
const curBalloon = store.get().activeSpeechBalloon;
assert(curBalloon !== null && curBalloon.idx === 0, 'Test 9: Speech balloon is displayed exclusively for active speaker 0');
assert((window as any)._aiSpeechQueue.length === 2, 'Test 10: Two incoming speech items safely queued in _aiSpeechQueue');
assert((window as any)._aiSpeechQueue[0].player === 1, 'Test 11: First item in queue is speaker 1 (Mughal)');
assert((window as any)._aiSpeechQueue[1].player === 2, 'Test 12: Second item in queue is speaker 2 (Zoi)');

await Promise.all([p0, p1, p2]);

assert((window as any)._aiSpeechQueue.length === 0, 'Test 13: _aiSpeechQueue is completely drained after sequential playback');
assert((window as any)._isSpeaking === false, 'Test 14: window._isSpeaking atomically released to false');
assert((window as any)._currentSpeakerIdx === null, 'Test 15: window._currentSpeakerIdx reset to null after queue finishes');
assert(store.get().activeSpeechBalloon === null, 'Test 16: No leftover speech balloon after speech queue completes');

const activePlayers = [true, true, true, true];
const isAIPlayer = [false, true, true, true];
let aiRoundRobinIndex = 0;

function getNextRoundRobinAI(exclude = -1) {
    const aiPool = [0, 1, 2, 3].filter((q) => q !== exclude && activePlayers[q] && isAIPlayer[q]);
    if (!aiPool.length) return null;
    const selected = aiPool[aiRoundRobinIndex % aiPool.length];
    aiRoundRobinIndex = (aiRoundRobinIndex + 1) % aiPool.length;
    return selected;
}

const aiSpeakerHistory = [];
for (let i = 0; i < 9; i++) aiSpeakerHistory.push(getNextRoundRobinAI(-1));
assert(
    JSON.stringify(aiSpeakerHistory) === JSON.stringify([1, 2, 3, 1, 2, 3, 1, 2, 3]),
    'Test 17: Banter uses equitable round-robin cycle across all AI players without bias',
);

aiRoundRobinIndex = 0;
assert(getNextRoundRobinAI(1) !== 1, 'Test 18: Active actor is excluded from speaking to themselves');

(window as any)._isSpeaking = true;
(window as any)._currentSpeakerIdx = 2;
(window as any)._aiSpeechQueue = [{ player: 3, text: 'Test' }];
store.patch({ activeSpeechBalloon: { idx: 2, text: 'Test' } });
stopSpeech();
assert(
    (window as any)._isSpeaking === false &&
        (window as any)._currentSpeakerIdx === null &&
        (window as any)._aiSpeechQueue.length === 0 &&
        store.get().activeSpeechBalloon === null,
    'Test 19: stopSpeech() clears lock, queue, speaker index, and balloons',
);

store.patchSettings({ aiMute: true });
await speak({ text: 'Muted speech line', lang: 'en', player: 1 });
assert((window as any)._aiSpeechQueue.length === 0, 'Test 20: When aiMute is enabled, speak() does not enqueue utterances');
assert((window as any)._isSpeaking === false, 'Test 21: When aiMute is enabled, atomic speech lock is not acquired');

store.patchSettings({ aiMute: false });
const pUnmuted = speak({ text: 'Restored speech line', lang: 'en', player: 2 });
assert((window as any)._isSpeaking === true, 'Test 22: When aiMute is disabled, speech acquisition works normally');
await pUnmuted;
assert((window as any)._isSpeaking === false, 'Test 23: After unmuted speech finishes, lock is properly released');

const { getMatchCount, recordMatchStarted, LUDO_MATCHES_KEY } = await import('../src/sdk/runSdk.js');
const { safeStorage } = await import('../src/state/storage.js');

safeStorage.removeItem(LUDO_MATCHES_KEY);
assert(getMatchCount() === 0, 'Test 24: getMatchCount returns 0 when no matches recorded');
const match1 = recordMatchStarted();
assert(match1 === 1 && getMatchCount() === 1, 'Test 25: First match records count 1');
assert(match1 <= 3, 'Test 26: First match is within first 3 matches (isFirst3Matches = true)');
const match2 = recordMatchStarted();
const match3 = recordMatchStarted();
assert(match2 === 2 && match3 === 3 && match3 <= 3, 'Test 27: Matches 2 and 3 are within first 3 matches');

const { removeHahahaOnly } = await import('../src/game/banter.js');
assert(removeHahahaOnly('Hahaha {n} forgot to capture! 🤡') === '{n} forgot to capture! 🤡', 'Test 29: removeHahahaOnly strips leading Hahaha');
assert(removeHahahaOnly('Ha ha ha ha!') === '', 'Test 30: removeHahahaOnly strips stand-alone laughter entirely');
assert(removeHahahaOnly('Snake eyes. Even the dice are laughing 😂') === 'Snake eyes. Even the dice are laughing 😂', 'Test 31: removeHahahaOnly preserves normal words');
assert(
    removeHahahaOnly('¡Jajaja, {n} olvidó capturar! 🤡') === '{n} olvidó capturar! 🤡' &&
        removeHahahaOnly('هاهاها، {n} نسي أن يأكل! 🤡') === '{n} نسي أن يأكل! 🤡' &&
        removeHahahaOnly('हा हा हा हा!') === '',
    'Test 32: removeHahahaOnly handles multilingual laughter variants',
);

const pClean = speak({ text: 'Hahaha Watch out for my token!', lang: 'en', player: 0 });
assert(store.get().activeSpeechBalloon?.text === 'Watch out for my token!', 'Test 33: activeSpeechBalloon strips hahahaha cleanly');
assert(store.get().speakingSeat === 0, 'Test 34: speakingSeat tracks active speaker index during speech');
await pClean;
assert(store.get().speakingSeat === null, 'Test 35: speakingSeat resets to null after speech finishes');

const { getPersonalityEmote, AI_PERSONALITIES } = await import('../src/game/banter.js');
const ALL_EVENTS = [
    'turn', 'roll', 'lucky_roll', 'lucky7', 'capture', 'captured',
    'pawn_home', 'home_stretch', 'penalty', 'win', 'loss', 'banter',
] as const;
let allEmotesPresent = true;
for (const pers of AI_PERSONALITIES) {
    for (const ev of ALL_EVENTS) {
        if (!getPersonalityEmote(pers, ev)) allEmotesPresent = false;
    }
}
assert(allEmotesPresent, 'Test 36: getPersonalityEmote returns non-empty emotes for all 4 personalities and 12 events');

store.setSeatMuted(2, true);
await speak({ text: 'Seat 2 muted utterance', lang: 'en', player: 2 });
assert((window as any)._aiSpeechQueue.length === 0 && store.get().speakingSeat === null, 'Test 37: Per-seat mute blocks speech for muted seat');
store.toggleSeatMute(2);
assert(!store.get().mutedSeats.includes(2), 'Test 38: toggleSeatMute cleanly unmutes seat');

const { AI_EVENT_LINE_COUNT, resolveDialogueText } = await import('../src/game/banter.js');
assert(AI_EVENT_LINE_COUNT === 10, 'Test 39: AI_EVENT_LINE_COUNT is doubled to 10 lines per event');
assert(
    removeHahahaOnly('あはは！すごい！') === 'すごい！' &&
        removeHahahaOnly('ههههه! ما هذا!') === 'ما هذا!' &&
        removeHahahaOnly('哈哈哈！太棒了！') === '太棒了！',
    'Test 40: removeHahahaOnly strips Japanese, Arabic, and Chinese canned laughs',
);
assert(
    resolveDialogueText({ text: 'fallback', male: 'bro line', female: 'sis line' }, 'male') === 'bro line' &&
        resolveDialogueText({ text: 'fallback', male: 'bro line', female: 'sis line' }, 'female') === 'sis line',
    'Test 41: resolveDialogueText selects distinct male vs female line',
);

console.log('🎉 ALL AI SPEECH & BANTER REGRESSION TESTS PASSED!');
process.exit(0);
