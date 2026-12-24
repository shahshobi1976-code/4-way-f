import { useEffect, useRef } from 'react';
import { Container, type Application } from 'pixi.js';
import { store, useStore } from '../state/store';
import { bindDevRecordingSurface, createPixiApp } from '../game/pixiApp';
import { createPixiHowToPopup, type PixiHowToController } from '../game/pixiPopup';
import {
    consumeDemoAutoPlayHowTo,
    getDevHowToAutoPlay,
    getDevHowToCardIndex,
    getDevRecordingMode,
    setDevHowToAutoPlay,
    setDevHowToAutoPlayMode,
    setDevHowToCardIndex,
    setDevLessonReady,
    subscribeDevHowToAutoPlay,
    subscribeDevHowToAutoPlayResume,
    subscribeDevHowToCardIndex,
} from '../game/bus';
import { finishDevWatchdog, runWithDevUiScaleFallback } from '../game/devDiagnostics';

/**
 * Pixi canvas host for the How to Play / Rules Guide modal when opened outside
 * an active match (e.g. from Main Menu). During gameplay, ludoScene hosts the
 * exact same createPixiHowToPopup directly inside the active stage.
 */
export function PixiHowToModal({ onClose }: { onClose: () => void }) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const lang = useStore((s) => s.settings.lang);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    const howToRef = useRef<PixiHowToController | null>(null);

    useEffect(() => {
        let cancelled = false;
        let app: Application | null = null;
        let layer: Container | null = null;
        let howTo: PixiHowToController | null = null;
        let ro: ResizeObserver | null = null;
        let cleanupWinResize: (() => void) | null = null;
        let recSurface: { syncLayout: () => void; syncTicker: () => void; destroy: () => void } | null = null;
        let unsubDevCard = () => {};
        let unsubDevAutoPlay = () => {};
        let unsubDevAutoPlayResume = () => {};

        void (async () => {
            const host = hostRef.current;
            if (!host) return;
            try {
                app = await createPixiApp(host);
            } catch {
                return;
            }
            if (cancelled || !app) {
                try {
                    app?.destroy({ removeView: true, releaseGlobalResources: false }, { children: false });
                } catch {}
                return;
            }

            layer = new Container();
            app.stage.addChild(layer);
            howTo = createPixiHowToPopup(app, layer);
            howToRef.current = howTo;
            recSurface = bindDevRecordingSurface(app, host, {
                onLayoutChanged: () => howTo?.resize(),
            });
            const startAutoFromDemo = consumeDemoAutoPlayHowTo();

            howTo.show({
                lang: store.get().settings.lang || 'en',
                initialCard: 0,
                autoPlay: startAutoFromDemo,
                autoPlaySpeed: 'normal',
                onReady: () => {
                    if (import.meta.env.DEV) {
                        setDevLessonReady('howto_modal');
                        finishDevWatchdog('popup_open');
                    }
                },
                onClose: () => {
                    if (import.meta.env.DEV) {
                        setDevHowToAutoPlay({ enabled: false });
                        setDevLessonReady(null);
                    }
                    onCloseRef.current();
                },
                onCardChange: (idx) => {
                    if (import.meta.env.DEV) setDevHowToCardIndex(idx);
                },
                onAutoPlayChange: (mode) => {
                    if (import.meta.env.DEV) {
                        setDevHowToAutoPlayMode(mode);
                        if (mode === 'off') {
                            setDevHowToAutoPlay({ enabled: false });
                        }
                    }
                },
            });

            if (import.meta.env.DEV) {
                (window as any).__devHowTo = howTo;
                let lastRunId = getDevHowToAutoPlay().runId;
                unsubDevCard = subscribeDevHowToCardIndex(() => {
                    if (!cancelled && howTo?.isVisible()) {
                        howTo.goToCard(getDevHowToCardIndex());
                    }
                });
                unsubDevAutoPlay = subscribeDevHowToAutoPlay(() => {
                    if (cancelled || !howTo?.isVisible()) return;
                    const nextAp = getDevHowToAutoPlay();
                    howTo.setAutoPlaySpeed(nextAp.speed);
                    if (nextAp.runId !== lastRunId) {
                        lastRunId = nextAp.runId;
                        howTo.setAutoPlay(nextAp.enabled, nextAp.speed);
                    } else if (!nextAp.enabled && howTo.getAutoPlayMode() !== 'off') {
                        howTo.setAutoPlay(false);
                    }
                });
                unsubDevAutoPlayResume = subscribeDevHowToAutoPlayResume(() => {
                    if (!cancelled && howTo?.isVisible()) {
                        howTo.resumeAutoPlay();
                    }
                });
            }

            let fontsReadyCancelled = false;
            const handleResize = () => {
                if (cancelled || !host || !app?.renderer) return;
                runWithDevUiScaleFallback(
                    'PixiHowToModal.handleResize',
                    () => {
                        if (getDevRecordingMode().active) {
                            recSurface?.syncLayout();
                            return;
                        }
                        const r = host.getBoundingClientRect();
                        if (r.width > 0 && r.height > 0) {
                            const rw = Math.round(r.width);
                            const rh = Math.round(r.height);
                            if (app!.screen.width !== rw || app!.screen.height !== rh) {
                                app!.renderer.resize(rw, rh);
                            }
                            howTo?.resize();
                        }
                    },
                    { stepId: 'howto_modal', language: store.get().settings.lang || 'en' },
                );
            };

            handleResize();
            const raf1 = window.requestAnimationFrame(handleResize);
            const t1 = window.setTimeout(handleResize, 60);
            try {
                void document.fonts?.ready?.then(() => {
                    if (!cancelled && !fontsReadyCancelled) handleResize();
                });
            } catch {}

            if (typeof ResizeObserver !== 'undefined') {
                ro = new ResizeObserver(handleResize);
                ro.observe(host);
            }
            window.addEventListener('resize', handleResize);
            cleanupWinResize = () => {
                fontsReadyCancelled = true;
                window.cancelAnimationFrame(raf1);
                window.clearTimeout(t1);
                window.removeEventListener('resize', handleResize);
            };
        })();

        return () => {
            cancelled = true;
            howToRef.current = null;
            unsubDevCard();
            unsubDevAutoPlay();
            unsubDevAutoPlayResume();
            try { recSurface?.destroy(); } catch {}
            if (import.meta.env.DEV && (window as any).__devHowTo === howTo) {
                delete (window as any).__devHowTo;
            }
            try {
                ro?.disconnect();
            } catch {}
            cleanupWinResize?.();
            try { app?.stop(); } catch {}
            try {
                howTo?.destroy();
            } catch {}
            try {
                layer?.destroy({ children: true });
            } catch {}
            try {
                app?.destroy({ removeView: true, releaseGlobalResources: false }, { children: false });
            } catch {}
        };
    }, []);

    useEffect(() => {
        howToRef.current?.setLang(lang || 'en');
    }, [lang]);

    return (
        <div
            className="fixed inset-0 z-50 bg-[#02070A]/85"
            style={{ touchAction: 'none', overscrollBehavior: 'none' }}
        >
            <div
                ref={hostRef}
                className="w-full h-full"
                style={{ touchAction: 'none', overscrollBehavior: 'none' }}
            />
        </div>
    );
}
