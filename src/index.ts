// react-alive - public API
//
// This is the library's single entry point: everything consumers need is
// re-exported from here, so internal file layout (context, LRU, the
// Activity shim, etc.) stays a private implementation detail.

export {AliveProvider} from './AliveProvider';
export {KeepAlive} from './KeepAlive';
export {useAliveController, useActivate, useDeactivate, useAliveKey} from './hooks';

export type {
  AliveProviderProps,
  KeepAliveProps,
  AliveControllerApi,
  CacheKey,
} from './types';
