import {useContext, useLayoutEffect, useRef} from 'react';
import {AliveStoreContext} from './context';
import type {KeepAliveProps} from './types';

/**
 * Marks a subtree as cacheable under `cacheKey`.
 *
 * While mounted, its content renders here, in place (the host element
 * itself uses `display: contents`, so it doesn't affect layout at all -
 * its portaled content lays out exactly as if it were a direct child of
 * `<KeepAlive>`'s own parent).
 *
 * When it unmounts - typically because its route is no longer rendered -
 * the underlying component tree keeps living offscreen, owned by the
 * nearest `<AliveProvider>`, instead of being destroyed. Local state,
 * refs, scroll position, in-flight timers, etc. all survive until a
 * `<KeepAlive>` with the same `cacheKey` mounts again:
 *
 * ```tsx
 * <KeepAlive cacheKey={`profile:${handle}`}>
 *   <Profile handle={handle} />
 * </KeepAlive>
 * ```
 *
 * Multiple `<KeepAlive>` instances with different `cacheKey`s can coexist;
 * each gets its own independent cache entry.
 */
export function KeepAlive({cacheKey, children, autoDestroy = false, className, style}: KeepAliveProps) {
  const store = useContext(AliveStoreContext);
  if (!store) {
    throw new Error('[react-alive] <KeepAlive> must be rendered inside an <AliveProvider>.');
  }

  const hostRef = useRef<HTMLDivElement | null>(null);

  // Register the DOM host as soon as it exists, and re-register whenever
  // cacheKey changes (a different cacheKey is effectively a different
  // cache entry with its own lifecycle).
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    store.registerHost(cacheKey, host, children, autoDestroy);
    return () => {
      store.releaseHost(cacheKey, autoDestroy);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, cacheKey]);

  // Keep the cached content in sync with the latest children on every
  // render while this KeepAlive stays mounted with the same cacheKey.
  useLayoutEffect(() => {
    store.updateNode(cacheKey, children);
  });

  return (
    <div
      ref={hostRef}
      className={className}
      style={{display: 'contents', ...style}}
      data-alive-key={cacheKey}
    />
  );
}
