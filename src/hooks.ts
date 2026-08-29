import {useContext, useEffect} from 'react';
import {AliveKeyContext, AliveStoreContext} from './context';
import type {AliveControllerApi} from './types';

/**
 * Imperative API for managing the nearest `<AliveProvider>`'s cache.
 *
 * ```tsx
 * const { drop, clear, has, keys, refresh } = useAliveController();
 * ```
 *
 * Useful for manual cache invalidation, logout, or parent-route cleanup.
 */
export function useAliveController(): AliveControllerApi {
  const store = useContext(AliveStoreContext);
  if (!store) {
    throw new Error('[react-alive] useAliveController() must be used inside an <AliveProvider>.');
  }
  return store.controller;
}

/** The cacheKey of the nearest enclosing `<KeepAlive>`, or `null` outside one. */
export function useAliveKey(): string | null {
  return useContext(AliveKeyContext);
}

/**
 * Runs `effect` whenever the enclosing `<KeepAlive>` becomes active,
 * including on first mount.
 *
 * This relies on React's `<Activity>` semantics: effects inside a hidden
 * Activity subtree are paused (their cleanup runs, as if unmounting) and
 * re-run when it becomes visible again (as if mounting), all while state
 * is preserved - so this is a thin, intention-revealing wrapper around
 * `useEffect` with an empty dependency array.
 *
 * Typical uses: refreshing data on return to a cached view, resuming
 * polling, tracking navigation/analytics.
 */
export function useActivate(effect: () => void): void {
  useEffect(() => {
    effect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/**
 * Runs `cleanup` whenever the enclosing `<KeepAlive>` becomes inactive
 * (including on its final, real unmount).
 *
 * Typical uses: pausing expensive work, clearing intervals/subscriptions
 * that shouldn't run while offscreen.
 */
export function useDeactivate(cleanup: () => void): void {
  useEffect(() => {
    return () => cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
