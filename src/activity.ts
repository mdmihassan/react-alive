import type {ComponentType, ReactNode} from 'react';
import * as ReactNS from 'react';

export type ActivityMode = 'visible' | 'hidden';

type ActivityComponent = ComponentType<{ mode: ActivityMode; children?: ReactNode }>;

const ReactAny = ReactNS as unknown as Record<string, unknown>;

/**
 * React's `<Activity>` component (stabilized in React 19.2) is the
 * primitive this whole library is built on: while `mode="hidden"`, its
 * subtree's DOM is detached and its effects are paused, but component
 * state is preserved; flipping back to `mode="visible"` re-attaches the
 * DOM and re-runs effects from that preserved state.
 *
 * We resolve it dynamically (instead of a static named import) so that
 * merely importing this package doesn't hard-crash on older React
 * versions where the export doesn't exist yet - we throw a clear,
 * actionable error only once it's actually rendered.
 */
export const Activity: ActivityComponent = (ReactAny.Activity ??
  ReactAny.unstable_Activity ??
  (() => {
    throw new Error(
      '[react-alive] React.Activity was not found. react-alive requires ' +
      'React 19.2+ (or a canary build exposing unstable_Activity). ' +
      'Please upgrade "react" and "react-dom".'
    );
  })) as ActivityComponent;
