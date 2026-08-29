import * as React from 'react';
import {Fragment, useCallback, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Activity} from './activity';
import {AliveKeyContext, AliveStoreContext} from './context';
import {LRU} from './lru';
import type {AliveControllerApi, AliveProviderProps, CacheKey} from './types';

interface Entry {
  node: React.ReactNode;
  /** Bumped to force a full remount (fresh state) while an entry stays cached. */
  version: number;
}

/**
 * Owns the keep-alive cache for everything below it in the tree: cached
 * component instances, cache keys, the LRU eviction policy, and the
 * imperative controller API. It also *is* the cache's lifetime/scope -
 * when an `AliveProvider` unmounts, every cache entry underneath it goes
 * with it (see "Scope Destruction"). There's nothing extra to clean up.
 *
 * Mount one per scope that should own its own cache, typically wrapping a
 * layout route:
 *
 * ```tsx
 * function ConsoleLayout() {
 *   return (
 *     <AliveProvider maxSize={5}>
 *       <Outlet />
 *     </AliveProvider>
 *   );
 * }
 * ```
 */
export function AliveProvider({children, maxSize = Infinity, onDestroy}: AliveProviderProps) {
  const [entries, setEntries] = useState<Map<CacheKey, Entry>>(() => new Map());

  // Mutable bookkeeping that must NOT itself trigger renders - the
  // `setEntries` calls below do that when something visible actually needs
  // to change.
  const hostsRef = useRef<Map<CacheKey, HTMLElement>>(new Map());
  const limboRef = useRef<Map<CacheKey, HTMLElement>>(new Map());
  const lruRef = useRef(new LRU<CacheKey>());

  /** A stable, detached DOM node an inactive entry's content portals into. */
  const getLimboHost = useCallback((key: CacheKey): HTMLElement => {
    let el = limboRef.current.get(key);
    if (!el) {
      // Detached (never appended to `document`) - so there's nothing to
      // visually hide. Activity's `mode="hidden"` still pauses/resumes
      // effects for whatever lives inside it.
      el = document.createElement('div');
      limboRef.current.set(key, el);
    }
    return el;
  }, []);

  const destroyEntry = useCallback(
    (key: CacheKey) => {
      hostsRef.current.delete(key);
      limboRef.current.delete(key);
      lruRef.current.remove(key);
      setEntries((prev) => {
        if (!prev.has(key)) return prev;
        const next = new Map(prev);
        next.delete(key);
        return next;
      });
      onDestroy?.(key);
    },
    [onDestroy]
  );

  const evictIfNeeded = useCallback(() => {
    const active = new Set(hostsRef.current.keys());
    lruRef.current.overflow(maxSize, active).forEach(destroyEntry);
  }, [maxSize, destroyEntry]);

  const registerHost = useCallback(
    (key: CacheKey, host: HTMLElement, node: React.ReactNode, _autoDestroy: boolean) => {
      hostsRef.current.set(key, host);
      lruRef.current.touch(key);
      setEntries((prev) => {
        const existing = prev.get(key);
        if (existing && existing.node === node) return prev;
        const next = new Map(prev);
        next.set(key, {node, version: existing?.version ?? 0});
        return next;
      });
      evictIfNeeded();
    },
    [evictIfNeeded]
  );

  const updateNode = useCallback((key: CacheKey, node: React.ReactNode) => {
    setEntries((prev) => {
      const existing = prev.get(key);
      if (!existing || existing.node === node) return prev;
      const next = new Map(prev);
      next.set(key, {...existing, node});
      return next;
    });
  }, []);

  const releaseHost = useCallback(
    (key: CacheKey, autoDestroy: boolean) => {
      hostsRef.current.delete(key);
      if (autoDestroy) {
        destroyEntry(key);
      }
      // Otherwise leave the entry as-is. On the next render it resolves to
      // its limbo host and flips to mode="hidden" - exactly what "keep it
      // alive offscreen" means. No state update needed here.
    },
    [destroyEntry]
  );

  const forceRemount = useCallback((key: CacheKey) => {
    setEntries((prev) => {
      const existing = prev.get(key);
      if (!existing) return prev;
      const next = new Map(prev);
      next.set(key, {...existing, version: existing.version + 1});
      return next;
    });
  }, []);

  const drop = useCallback(
    (key: CacheKey): boolean => {
      if (!entries.has(key)) return false;
      if (hostsRef.current.has(key)) {
        // Still actively displayed by a mounted <KeepAlive> - we can't
        // remove it outright without leaving that KeepAlive's host empty,
        // so force a clean remount (fresh state) in place instead.
        forceRemount(key);
      } else {
        destroyEntry(key);
      }
      return true;
    },
    [entries, forceRemount, destroyEntry]
  );

  const controller = useMemo<AliveControllerApi>(
    () => ({
      has: (key) => entries.has(key),
      keys: () => Array.from(entries.keys()),
      drop,
      clear: () => {
        Array.from(entries.keys()).forEach(drop);
      },
      refresh: forceRemount,
    }),
    [entries, drop, forceRemount]
  );

  const store = useMemo(
    () => ({registerHost, updateNode, releaseHost, controller}),
    [registerHost, updateNode, releaseHost, controller]
  );

  const pool = Array.from(entries.entries()).map(([key, entry]) => {
    const host = hostsRef.current.get(key);
    const target = host ?? getLimboHost(key);
    return (
      <Activity key={key} mode={host ? 'visible' : 'hidden'}>
        {createPortal(
          <AliveKeyContext.Provider value={key}>
            <Fragment key={entry.version}>{entry.node}</Fragment>
          </AliveKeyContext.Provider>,
          target
        )}
      </Activity>
    );
  });

  return (
    <AliveStoreContext.Provider value={store}>
      {children}
      {pool}
    </AliveStoreContext.Provider>
  );
}
