// Reusable Ad Service with Rewarded & Interstitial support, background preloading,
// readiness + timeout guards (so interstitials never pop up late during gameplay),
// 35s ad-free grace period, external SDK hook (window.__LUDO_AD_SDK__), and fallback simulation.

import { isDemo } from '../game/demoMode';

export const AD_GRACE_PERIOD_MS = 35_000; // 30-45s ad-free grace window after any completed ad
export const INTERSTITIAL_SHOW_TIMEOUT_MS = 2_500; // Never stall gameplay or allow late pop-ups

export type AdKind = 'rewarded' | 'interstitial';

export interface AdCallbacks {
    placement: string;
    title?: string;
    rewardLabel?: string;
    respectGracePeriod?: boolean;
    onAdComplete: () => void;
    onAdError?: (reason?: string) => void;
}

export interface ActiveAdSession {
    id: number;
    kind: AdKind;
    placement: string;
    title: string;
    rewardLabel: string;
    totalSec: number;
    secondsLeft: number;
    canCloseEarly: boolean;
}

export interface ExternalAdSdk {
    preloadInterstitial?: (opts: { placement: string }) => Promise<boolean | void> | void;
    isInterstitialReady?: (opts: { placement: string }) => boolean;
    showInterstitial?: (opts: { placement: string }) => Promise<boolean> | boolean;
    preloadRewarded?: (opts: { placement: string }) => Promise<boolean | void> | void;
    isRewardedReady?: (opts: { placement: string }) => boolean;
    showRewarded?: (opts: { placement: string }) => Promise<boolean> | boolean;
    preloadBanner?: (opts: { placement: string }) => Promise<boolean | void> | void;
    isBannerLoaded?: (opts?: { placement?: string }) => boolean;
    mountBanner?: (
        container: HTMLElement,
        opts: { placement: string; width: number; height: number },
    ) => Promise<boolean | void> | boolean | void;
    unmountBanner?: () => void;
}

declare global {
    interface Window {
        __LUDO_AD_SDK__?: ExternalAdSdk;
    }
}

let lastAdCompletedAt = 0;
let activeSession: ActiveAdSession | null = null;
let sessionSeq = 0;
let countdownTimer: number | null = null;
let currentCompleteCb: (() => void) | null = null;
let currentErrorCb: ((reason?: string) => void) | null = null;

const preloadingInterstitials = new Map<string, Promise<boolean>>();
const preloadedInterstitials = new Set<string>();
const preloadingRewarded = new Map<string, Promise<boolean>>();
const preloadedRewarded = new Set<string>();

const listeners = new Set<() => void>();

function notify() {
    listeners.forEach((fn) => fn());
}

export function subscribeAdService(cb: () => void): () => void {
    listeners.add(cb);
    return () => {
        listeners.delete(cb);
    };
}

export function getActiveAdSession(): ActiveAdSession | null {
    return activeSession;
}

export function getAdGraceRemainingMs(): number {
    if (!lastAdCompletedAt) return 0;
    return Math.max(0, AD_GRACE_PERIOD_MS - (Date.now() - lastAdCompletedAt));
}

export function getAdGraceRemainingSec(): number {
    return Math.ceil(getAdGraceRemainingMs() / 1000);
}

export function isWithinAdGracePeriod(): boolean {
    return getAdGraceRemainingMs() > 0;
}

function getSdk(): ExternalAdSdk | undefined {
    return typeof window !== 'undefined' ? window.__LUDO_AD_SDK__ : undefined;
}

/**
 * Rewarded ads are only active once an approved ad network SDK
 * (Google H5 Games Ads beta or Android AdMob bridge) provides showRewarded.
 */
export function isRewardedAdsEnabled(): boolean {
    return Boolean(getSdk()?.showRewarded);
}

/**
 * Interstitial ads are only active once an approved ad network SDK
 * (Google H5 Games Ads beta or Android AdMob bridge) provides showInterstitial.
 */
export function isInterstitialAdsEnabled(): boolean {
    return Boolean(getSdk()?.showInterstitial);
}

/**
 * Banner ads render ONLY when an external ad SDK reports a real banner ad is loaded.
 */
export function isBannerAdLoaded(placement = 'hud_banner'): boolean {
    const sdk = getSdk();
    if (!sdk?.isBannerLoaded) return false;
    try {
        return Boolean(sdk.isBannerLoaded({ placement }));
    } catch {
        return false;
    }
}

export function mountBannerAd(
    container: HTMLElement | null,
    opts: { placement: string; width: number; height: number },
): void {
    if (isDemo()) return;
    if (!container) return;
    const sdk = getSdk();
    if (!sdk?.mountBanner) return;
    try {
        void Promise.resolve(sdk.mountBanner(container, opts)).then(() => {
            notify();
        });
    } catch {
        /* ignore SDK mount failure */
    }
}

export function unmountBannerAd(): void {
    if (isDemo()) return;
    const sdk = getSdk();
    try {
        sdk?.unmountBanner?.();
    } catch {
        /* ignore SDK unmount failure */
    }
}

/**
 * Quietly preload an interstitial ahead of a natural transition (e.g., match end or pause).
 * Safe to call repeatedly; concurrent calls for the same placement coalesce cleanly.
 */
export function preloadInterstitialAd(placement: string): Promise<boolean> {
    if (isDemo()) return Promise.resolve(false);
    const sdk = getSdk();
    if (!sdk?.showInterstitial) {
        return Promise.resolve(false);
    }
    if (sdk.isInterstitialReady?.({ placement })) {
        preloadedInterstitials.add(placement);
        return Promise.resolve(true);
    }
    if (!sdk.preloadInterstitial) {
        return Promise.resolve(true);
    }
    const existing = preloadingInterstitials.get(placement);
    if (existing) return existing;

    const p = Promise.resolve(sdk.preloadInterstitial({ placement }))
        .then((res) => {
            const ok = res !== false;
            if (ok) preloadedInterstitials.add(placement);
            return ok;
        })
        .catch(() => false)
        .finally(() => {
            preloadingInterstitials.delete(placement);
        });
    preloadingInterstitials.set(placement, p);
    return p;
}

/** Check whether an interstitial is ready right now without blocking */
export function isInterstitialAdReady(placement: string): boolean {
    const sdk = getSdk();
    if (!sdk?.showInterstitial) return false;
    if (sdk.isInterstitialReady) return !!sdk.isInterstitialReady({ placement });
    if (sdk.preloadInterstitial) return preloadedInterstitials.has(placement);
    return true;
}

/** Quietly preload a rewarded ad ahead of user opt-in taps (Wish, Settings unlock, Save Token) */
export function preloadRewardedAd(placement: string): Promise<boolean> {
    if (isDemo()) return Promise.resolve(false);
    const sdk = getSdk();
    if (!sdk?.showRewarded) {
        return Promise.resolve(false);
    }
    if (sdk.isRewardedReady?.({ placement })) {
        preloadedRewarded.add(placement);
        return Promise.resolve(true);
    }
    if (!sdk.preloadRewarded) {
        return Promise.resolve(true);
    }
    const existing = preloadingRewarded.get(placement);
    if (existing) return existing;

    const p = Promise.resolve(sdk.preloadRewarded({ placement }))
        .then((res) => {
            const ok = res !== false;
            if (ok) preloadedRewarded.add(placement);
            return ok;
        })
        .catch(() => false)
        .finally(() => {
            preloadingRewarded.delete(placement);
        });
    preloadingRewarded.set(placement, p);
    return p;
}

export function isRewardedAdReady(placement: string): boolean {
    const sdk = getSdk();
    if (!sdk?.showRewarded) return false;
    if (sdk.isRewardedReady) return !!sdk.isRewardedReady({ placement });
    if (sdk.preloadRewarded) return preloadedRewarded.has(placement);
    return true;
}

function clearCountdown() {
    if (countdownTimer !== null) {
        window.clearInterval(countdownTimer);
        countdownTimer = null;
    }
}

function finishSessionSuccess() {
    clearCountdown();
    const cb = currentCompleteCb;
    const finishedKind = activeSession?.kind;
    const finishedPlacement = activeSession?.placement;
    activeSession = null;
    currentCompleteCb = null;
    currentErrorCb = null;
    lastAdCompletedAt = Date.now();
    notify();
    if (finishedPlacement) {
        if (finishedKind === 'interstitial') void preloadInterstitialAd(finishedPlacement);
        else if (finishedKind === 'rewarded') void preloadRewardedAd(finishedPlacement);
    }
    cb?.();
}

function finishSessionError(reason: string) {
    clearCountdown();
    const cb = currentErrorCb;
    activeSession = null;
    currentCompleteCb = null;
    currentErrorCb = null;
    notify();
    cb?.(reason);
}

/** User clicked Skip / Close on the simulated ad overlay */
export function dismissActiveAd() {
    if (!activeSession) return;
    if (activeSession.kind === 'interstitial') {
        if (activeSession.secondsLeft <= 0 || activeSession.canCloseEarly) {
            finishSessionSuccess();
        }
        return;
    }
    // Rewarded ad: closing before countdown completes forfeits the reward (onAdError)
    if (activeSession.secondsLeft <= 0) {
        finishSessionSuccess();
    } else {
        finishSessionError('Ad closed before reward completed');
    }
}

/** Explicit completion button once rewarded countdown reaches 0 */
export function claimActiveAdReward() {
    if (!activeSession) return;
    if (activeSession.secondsLeft <= 0 || activeSession.kind === 'interstitial') {
        finishSessionSuccess();
    }
}

function startSimulatedAd(kind: AdKind, opts: AdCallbacks) {
    if (isDemo()) {
        opts.onAdError?.('Ads disabled in demo');
        return;
    }
    // Reject overlapping ad attempts cleanly
    if (activeSession) {
        opts.onAdError?.('Another ad is already displaying');
        return;
    }

    const totalSec = kind === 'rewarded' ? 5 : 3;
    sessionSeq += 1;
    currentCompleteCb = opts.onAdComplete;
    currentErrorCb = opts.onAdError ?? null;
    activeSession = {
        id: sessionSeq,
        kind,
        placement: opts.placement,
        title: opts.title || (kind === 'rewarded' ? 'Sponsored Reward Video' : 'Sponsored Break'),
        rewardLabel: opts.rewardLabel || (kind === 'rewarded' ? 'Reward unlocks when timer finishes' : 'Game resumes shortly'),
        totalSec,
        secondsLeft: totalSec,
        canCloseEarly: kind === 'interstitial',
    };
    notify();

    clearCountdown();
    countdownTimer = window.setInterval(() => {
        if (!activeSession) {
            clearCountdown();
            return;
        }
        const next = Math.max(0, activeSession.secondsLeft - 1);
        activeSession = {
            ...activeSession,
            secondsLeft: next,
        };
        notify();
        if (next <= 0) {
            finishSessionSuccess();
        }
    }, 1000);
}

/**
 * Show a Rewarded Ad (always user-initiated).
 * Updates the shared 35s ad-free grace timestamp on completion and warms up the next ad.
 */
export function showRewardedAd(opts: AdCallbacks): void {
    if (isDemo()) {
        opts.onAdError?.('Ads disabled in demo');
        return;
    }
    const sdk = getSdk();
    if (sdk?.showRewarded) {
        preloadedRewarded.delete(opts.placement);
        let settled = false;
        Promise.resolve(sdk.showRewarded({ placement: opts.placement }))
            .then((ok) => {
                if (settled) return;
                settled = true;
                if (ok) {
                    lastAdCompletedAt = Date.now();
                    void preloadRewardedAd(opts.placement);
                    opts.onAdComplete();
                } else {
                    void preloadRewardedAd(opts.placement);
                    opts.onAdError?.('Rewarded ad was not completed');
                }
            })
            .catch((err) => {
                if (settled) return;
                settled = true;
                void preloadRewardedAd(opts.placement);
                opts.onAdError?.(err instanceof Error ? err.message : 'Rewarded ad failed');
            });
        return;
    }

    // Until Google H5 Games Ads beta or Android AdMob is approved and wired,
    // fall back to free unlocks/actions immediately without showing simulated ads.
    opts.onAdComplete();
}

/**
 * Show an Interstitial Ad.
 * - Respects the 35s ad-free grace period by default.
 * - When an external Ad SDK reports the ad is NOT preloaded/ready yet (or times out),
 *   skips cleanly and warms up preloadInterstitialAd() so an ad NEVER pops up late mid-gameplay.
 */
export function showInterstitialAd(opts: AdCallbacks): void {
    if (isDemo()) {
        opts.onAdError?.('Ads disabled in demo');
        return;
    }
    const respectGrace = opts.respectGracePeriod !== false;
    if (respectGrace && isWithinAdGracePeriod()) {
        opts.onAdComplete();
        return;
    }

    const sdk = getSdk();
    if (sdk?.showInterstitial) {
        // Strict readiness check: if external SDK isn't ready yet, skip instead of loading late
        if (!isInterstitialAdReady(opts.placement)) {
            void preloadInterstitialAd(opts.placement);
            opts.onAdComplete();
            return;
        }

        preloadedInterstitials.delete(opts.placement);
        let settled = false;
        const timerId =
            typeof window !== 'undefined'
                ? window.setTimeout(() => {
                      if (settled) return;
                      settled = true;
                      void preloadInterstitialAd(opts.placement);
                      opts.onAdComplete();
                  }, INTERSTITIAL_SHOW_TIMEOUT_MS)
                : null;

        const clearTimer = () => {
            if (timerId !== null && typeof window !== 'undefined') {
                window.clearTimeout(timerId);
            }
        };

        Promise.resolve(sdk.showInterstitial({ placement: opts.placement }))
            .then((ok) => {
                clearTimer();
                if (settled) return;
                settled = true;
                void preloadInterstitialAd(opts.placement);
                if (ok !== false) {
                    lastAdCompletedAt = Date.now();
                    opts.onAdComplete();
                } else {
                    opts.onAdError?.('Interstitial ad interrupted');
                }
            })
            .catch((err) => {
                clearTimer();
                if (settled) return;
                settled = true;
                void preloadInterstitialAd(opts.placement);
                opts.onAdError?.(err instanceof Error ? err.message : 'Interstitial ad failed');
            });
        return;
    }

    // Until Google H5 Games Ads beta or Android AdMob is approved and wired,
    // continue immediately with zero simulated interstitial overlay.
    opts.onAdComplete();
}
