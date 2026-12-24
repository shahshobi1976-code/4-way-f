import { useEffect, useRef, useState } from 'react';
import { type Application } from 'pixi.js';
import { bindDevRecordingSurface, createPixiApp } from './pixiApp';
import { createStage } from './stage';
import { createLudoScene, type Scene } from './ludoScene';
import { store, useStore } from '../state/store';
import { multiplayerClient } from '../network/multiplayerClient';
import { getActiveAdSession, subscribeAdService } from '../sdk/adService';
import {
    getDevPixiPopupTest,
    getDevRecordingMode,
    isModalDevPixiPopupTest,
    subscribeDevPixiPopupTest,
} from './bus';

export interface GameCanvasProps {
    matchOver?: boolean;
    winner?: number | null;
    paused?: boolean;
    gameStarted?: boolean;
    aiVoiceMuted?: boolean;
    mutedSeats?: number[];
    speakingSeat?: number | null;
    onWinAnimationComplete?: () => void;
    onTokenHomeCelebration?: (seatIdx: number, kind: 'center_home') => void;
}

/** React <-> Pixi boundary. StrictMode-safe: a cancelled mount destroys what it created. */
export function GameCanvas({
    matchOver = false,
    winner = null,
    paused = false,
    gameStarted = true,
    aiVoiceMuted = false,
    mutedSeats = [],
    speakingSeat = null,
    onWinAnimationComplete,
    onTokenHomeCelebration,
}: GameCanvasProps) {
    const hostRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<Scene | null>(null);
    const onWinCompleteRef = useRef(onWinAnimationComplete);
    onWinCompleteRef.current = onWinAnimationComplete;
    const onTokenHomeRef = useRef(onTokenHomeCelebration);
    onTokenHomeRef.current = onTokenHomeCelebration;
    const gameId = useStore((s) => s.gameId);
    const pauseReason = useStore((s) => s.pauseReason);
    const modal = useStore((s) => s.modal);
    const gulPrompt = useStore((s) => s.gulPrompt);
    const skipCapturePrompt = useStore((s) => s.skipCapturePrompt);
    const saveTokenPrompt = useStore((s) => s.saveTokenPrompt);
    const [adActive, setAdActive] = useState(() => !!getActiveAdSession());
    const [devPopupActive, setDevPopupActive] = useState(() => isModalDevPixiPopupTest(getDevPixiPopupTest()));

    useEffect(() => {
        return subscribeAdService(() => {
            setAdActive(!!getActiveAdSession());
        });
    }, []);

    useEffect(() => {
        if (!import.meta.env.DEV) return;
        return subscribeDevPixiPopupTest(() => {
            setDevPopupActive(isModalDevPixiPopupTest(getDevPixiPopupTest()));
        });
    }, []);

    const pixiPopupActive =
        gameStarted &&
        !adActive &&
        (modal === 'howto' ||
            modal === 'history' ||
            modal === 'missions' ||
            modal === 'privacy' ||
            (!modal &&
                (Boolean(import.meta.env.DEV && devPopupActive) ||
                    Boolean(gulPrompt) ||
                    Boolean(skipCapturePrompt) ||
                    (!multiplayerClient.roomCode && Boolean(saveTokenPrompt)) ||
                    (!multiplayerClient.roomCode && paused && pauseReason === 'manual' && !matchOver))));

    useEffect(() => {
        sceneRef.current?.syncState({
            matchOver,
            winner,
            paused,
            gameStarted,
            aiVoiceMuted,
            mutedSeats,
            speakingSeat,
        });
    }, [matchOver, winner, paused, gameStarted, aiVoiceMuted, mutedSeats, speakingSeat]);

    useEffect(() => {
        let cancelled = false;
        let cleanup: (() => void) | null = null;
        void (async () => {
            const host = hostRef.current;
            if (!host) return;
            let app: Application;
            try {
                app = await createPixiApp(host);
            } catch (e) {
                console.error('Pixi failed to start', e);
                return;
            }
            if (cancelled) {
                try {
                    app.destroy({ removeView: true, releaseGlobalResources: false }, { children: false });
                } catch {
                    // Safe cleanup
                }
                return;
            }
            const normalResizeTo = (app as any).resizeTo ?? host;
            const normalResolution = app.renderer.resolution || 1;
            const stage = createStage(app);
            const s = store.get();
            const scene = createLudoScene(app, stage, {
                players: s.players,
                active: s.active.slice(),
                lang: s.settings.lang,
                onWinAnimationComplete: () => onWinCompleteRef.current?.(),
                onTokenHomeCelebration: (seatIdx, kind) => onTokenHomeRef.current?.(seatIdx, kind),
            });
            sceneRef.current = scene;

            // Initial mount sync with current matchOver / winner / paused state
            const snapNow = store.get();
            scene.syncState({
                matchOver: snapNow.matchOver,
                winner: snapNow.winner,
                paused: snapNow.paused,
                gameStarted: snapNow.phase === 'playing',
                aiVoiceMuted: snapNow.settings.aiMute,
                mutedSeats: snapNow.mutedSeats,
                speakingSeat: snapNow.speakingSeat,
            });

            const onRetriggerFireworks = () => {
                sceneRef.current?.retriggerVictoryFireworks?.();
            };
            window.addEventListener('launch-jashan', onRetriggerFireworks);

            const recSurface = bindDevRecordingSurface(app, host, {
                shouldPauseTicker: () => Boolean(store.get().paused || getActiveAdSession()),
            });

            const syncDimensions = () => {
                if (cancelled || !host || !app.renderer || !(app.renderer as any).renderPipes || app.stage?.destroyed) return;
                recSurface.syncLayout();
            };

            const ro = new ResizeObserver(() => {
                syncDimensions();
            });
            ro.observe(host);

            const orientTimers: number[] = [];
            const onOrient = () => {
                syncDimensions();
                orientTimers.push(
                    window.setTimeout(syncDimensions, 60),
                    window.setTimeout(syncDimensions, 180),
                    window.setTimeout(syncDimensions, 360),
                );
            };

            window.addEventListener('resize', onOrient);
            window.addEventListener('orientationchange', onOrient);
            window.visualViewport?.addEventListener('resize', onOrient);
            try {
                (screen.orientation as any)?.addEventListener?.('change', onOrient);
            } catch {}

            recSurface.syncTicker();
            const unsub = store.subscribe(recSurface.syncTicker);
            const unsubAd = subscribeAdService(recSurface.syncTicker);

            cleanup = () => {
                cancelled = true;
                orientTimers.forEach((id) => clearTimeout(id));
                orientTimers.length = 0;
                window.removeEventListener('launch-jashan', onRetriggerFireworks);
                try { ro.disconnect(); } catch {}
                window.removeEventListener('resize', onOrient);
                window.removeEventListener('orientationchange', onOrient);
                window.visualViewport?.removeEventListener('resize', onOrient);
                try {
                    (screen.orientation as any)?.removeEventListener?.('change', onOrient);
                } catch {}
                try { unsub(); } catch {}
                try { unsubAd(); } catch {}
                try { recSurface.destroy(); } catch {}
                try { app.ticker?.stop?.(); } catch {}
                if (sceneRef.current === scene) sceneRef.current = null;
                try { scene.destroy(); } catch {}
                try { stage.destroy(); } catch {}
                try { app.destroy({ removeView: true, releaseGlobalResources: false }, { children: false }); } catch {}
            };
        })();
        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, [gameId]);

    return (
        <div
            ref={hostRef}
            className={pixiPopupActive ? 'absolute inset-0 z-[45]' : 'absolute inset-0'}
            style={pixiPopupActive ? { touchAction: 'none', overscrollBehavior: 'none' } : undefined}
        />
    );
}
