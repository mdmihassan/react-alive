import type {ReactNode} from 'react';
import {createContext} from 'react';
import type {AliveControllerApi, CacheKey} from './types';

export interface AliveStore {
  /** Called by a mounted `<KeepAlive>` once it has a DOM host to portal into. */
  registerHost: (key: CacheKey, host: HTMLElement, node: ReactNode, autoDestroy: boolean) => void;
  /** Called by `<KeepAlive>` on every render while mounted, to keep cached content in sync. */
  updateNode: (key: CacheKey, node: ReactNode) => void;
  /** Called when a `<KeepAlive>` unmounts (e.g. its route is no longer rendered). */
  releaseHost: (key: CacheKey, autoDestroy: boolean) => void;
  controller: AliveControllerApi;
}

export const AliveStoreContext = createContext<AliveStore | null>(null);

/** Gives descendants of a cached subtree access to their own cacheKey. */
export const AliveKeyContext = createContext<CacheKey | null>(null);
