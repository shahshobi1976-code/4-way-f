import { useEffect, useRef } from 'react';
import type { Application } from 'pixi.js';
import { createPixiApp } from './pixiApp';
import { createStage } from './stage';
import { createLudoScene, type Scene } from './ludoScene';
import { store, useStore } from '../state/store';
import { getActiveAdSession, subscribeAdService } from '../sdk/adService';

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
                    app.destroy(true, { children: false });
                } catch {
                    // Safe cleanup
                }
                return;
            }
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

            const syncDimensions = () => {
                if (cancelled || !host || !app.renderer) return;
                const rect = host.getBoundingClientRect();
                const w = Math.round(rect.width || host.clientWidth || window.innerWidth);
                const h = Math.round(rect.height || host.clientHeight || window.innerHeight);
                if (w > 0 && h > 0 && (app.screen.width !== w || app.screen.height !== h)) {
                    app.renderer.resize(w, h);
                }
            };

            const ro = new ResizeObserver(() => {
                syncDimensions();
            });
            ro.observe(host);

            const onOrient = () => {
                syncDimensions();
                window.setTimeout(syncDimensions, 60);
                window.setTimeout(syncDimensions, 180);
                window.setTimeout(syncDimensions, 360);
            };

            window.addEventListener('resize', onOrient);
            window.addEventListener('orientationchange', onOrient);
            window.visualViewport?.addEventListener('resize', onOrient);
            try {
                (screen.orientation as any)?.addEventListener?.('change', onOrient);
            } catch {}

            const syncTicker = () => {
                if (cancelled || !app?.ticker) return;
                if (store.get().paused || !!getActiveAdSession()) app.ticker.stop();
                else if (!app.ticker.started) app.ticker.start();
            };
            const unsub = store.subscribe(syncTicker);
            const unsubAd = subscribeAdService(syncTicker);

            cleanup = () => {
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
                if (sceneRef.current === scene) sceneRef.current = null;
                try { scene.destroy(); } catch {}
                try { stage.destroy(); } catch {}
                try { app.destroy(true, { children: false }); } catch {}
            };
        })();
        return () => {
            cancelled = true;
            cleanup?.();
        };
    }, [gameId]);

    return <div ref={hostRef} className="absolute inset-0" />;
}
