import type {CSSProperties, ReactNode} from 'react';

export type CacheKey = string;

export interface KeepAliveProps {
  /**
   * Unique key identifying this cached instance. A different `cacheKey`
   * is treated as a different cache entry entirely - e.g. `profile:alice`
   * vs `profile:bob`.
   */
  cacheKey: CacheKey;
  children: ReactNode;
  /**
   * When true, destroys this cache entry as soon as the `<KeepAlive>`
   * unmounts instead of preserving it offscreen. Use this for routes that
   * should never be cached. Defaults to `false`.
   */
  autoDestroy?: boolean;
  /** Applied to the in-place host element (which itself has no layout box). */
  className?: string;
  style?: CSSProperties;
}

export interface AliveProviderProps {
  children: ReactNode;
  /**
   * Maximum number of *inactive* cache entries kept alive at once. The
   * currently active entry is never evicted regardless of this limit.
   * Defaults to `Infinity` (no eviction).
   */
  maxSize?: number;
  /** Called whenever an entry is evicted or dropped - handy for logging. */
  onDestroy?: (key: CacheKey) => void;
}

export interface AliveControllerApi {
  /**
   * Destroys a cache entry. If it's currently active (its `<KeepAlive>`
   * is mounted), it's force-remounted with fresh state instead of being
   * removed outright, since something is still displaying it. Returns
   * `false` if the key wasn't cached.
   */
  drop: (key: CacheKey) => boolean;
  /** Destroys every cache entry in this scope (see `drop`). */
  clear: () => void;
  /** Whether a given key currently has a cache entry. */
  has: (key: CacheKey) => boolean;
  /** All currently cached keys. */
  keys: () => CacheKey[];
  /** Forces a cache entry to remount with fresh state without removing it. */
  refresh: (key: CacheKey) => void;
}
