# react-alive

Activity-based keep-alive for React: preserve component state (local state,
refs, scroll position, in-flight timers) across route/tab navigation, built
on React 19.2's `<Activity>` primitive.

```bash
npm install react-alive
```

> **Requires React 19.2+** (and `react-dom` 19.2+), since it depends on the
> stable `<Activity>` component. Importing on an older React throws a clear
> error the first time something is rendered, rather than failing silently.

## Quick start

```tsx
import { AliveProvider, KeepAlive } from 'react-alive';

function App() {
  return (
    <AliveProvider maxSize={5}>
      <Router />
    </AliveProvider>
  );
}
```

```tsx
<KeepAlive cacheKey="profile:alice">
  <Profile />
</KeepAlive>
```

```text
/@alice  → KeepAlive("profile:alice")
/@bob    → KeepAlive("profile:bob")
Back to /@alice → "profile:alice" restored, exactly as you left it
```

## API

### `<AliveProvider maxSize? onDestroy?>`

The root context that owns the keep-alive cache and its lifecycle:
storage, cache keys, LRU eviction, and the controller API. It **is** the
cache's scope - unmount it and every cache entry beneath it is destroyed,
with nothing extra to clean up. Mount one per scope that should own its
own cache, typically wrapping a layout route.

| Prop        | Type                    | Default    | Description                                                           |
|-------------|-------------------------|------------|-----------------------------------------------------------------------|
| `maxSize`   | `number`                | `Infinity` | Max number of *inactive* entries kept. Active entry is never evicted. |
| `onDestroy` | `(key: string) => void` | -          | Called whenever an entry is evicted or dropped.                       |

### `<KeepAlive cacheKey autoDestroy? className? style?>`

Wraps a component that should remain alive when it becomes inactive.
Multiple instances with different `cacheKey`s can coexist, each with its
own independent cache entry.

```tsx
<KeepAlive cacheKey="profile:alice">
  <Profile />
</KeepAlive>
```

The host element it renders uses `display: contents`, so it never affects
your layout - its cached content lays out exactly as if it were a direct
child of `<KeepAlive>`'s own parent.

Pass `autoDestroy` for routes that should never be cached: the entry is
destroyed as soon as this `<KeepAlive>` unmounts instead of preserved
offscreen.

### `useAliveController()`

Imperative API for managing cached components.

```tsx
const { drop, clear, has, keys, refresh } = useAliveController();

drop('profile:alice');   // destroy one cache entry (or force-remount it, if active)
clear();                 // destroy every cache entry in this scope
has('profile:alice');    // check whether cached
keys();                  // get all cached keys
refresh('profile:alice');// force a clean remount without removing the entry
```

Useful for manual cache invalidation, logout, or parent-route cleanup.

### `useActivate(effect)` / `useDeactivate(cleanup)`

Lifecycle hooks for code running *inside* a cached subtree.

```tsx
useActivate(() => {
  console.log('became active');
});

useDeactivate(() => {
  console.log('became inactive');
});
```

These are thin wrappers around `useEffect` - React's `<Activity>` already
pauses effects (running their cleanup) when hidden and re-runs them when
visible again, which is exactly activate/deactivate semantics. Typical
uses: refreshing data on return to a cached view, pausing/resuming
polling, tracking navigation.

### `useAliveKey()`

Returns the `cacheKey` of the nearest enclosing `<KeepAlive>`, or `null`
outside one.

## LRU eviction

Limits how many *inactive* cached entries are kept at once.

```tsx
<AliveProvider maxSize={3}>
```

```text
Alice → Bob → Charlie
Cache: [Alice, Bob, Charlie]

Visit David:
Cache: [Bob, Charlie, David]
        ↑ Alice destroyed
```

Reactivating a cached entry marks it most-recently-used. The entry
currently on screen is never evicted, however small `maxSize` is.

## React Router integration

`react-alive` doesn't depend on any particular router - it only needs a
stable `cacheKey` per thing you want cached. React Router controls the
URL and route identity; `cacheKey` controls which cached instance to
restore.

```tsx
<Route path="/:handle" element={<ProfileRoute />} />
```

```tsx
function ProfileRoute() {
  const { handle } = useParams();
  return (
    <KeepAlive cacheKey={`profile:${handle}`}>
      <Profile handle={handle!} />
    </KeepAlive>
  );
}
```

```text
/@alice → profile:alice
/@bob   → profile:bob
Back    → profile:alice restored
```

## How it works

`<AliveProvider>` is the only thing that actually mounts cached content -
`<KeepAlive>` never renders its children directly. Instead:

1. `<KeepAlive>` renders an invisible host element (`display: contents`)
   at its natural position in your route tree, and registers its
   `cacheKey` + children with the nearest `<AliveProvider>`.
2. `<AliveProvider>` renders one `<Activity>` per cache entry, portaling
   each entry's content either into its `<KeepAlive>`'s live host
   (`mode="visible"`) or into an internal detached container
   (`mode="hidden"`) when no `<KeepAlive>` for that key is currently
   mounted.
3. Because the `<Activity>` elements themselves stay mounted inside the
   stable `<AliveProvider>`, React never actually unmounts the cached
   component tree when you navigate away - it just relocates and hides it,
   pausing its effects until it's needed again.

This means the actual DOM output always appears exactly where your route
places the `<KeepAlive>`, while state, refs, and even non-visual effects
survive navigation - without the manual `display: none` / portal-into-a-
fixed-container tricks older keep-alive implementations needed.

## Caveats

- Client-side only; there's no server-rendering story for the offscreen
  cache (a `<KeepAlive>` on first render before hydration behaves like a
  normal mount).
- `cacheKey` must be stable and unique per thing you want preserved -
  reusing a key across unrelated content will hand it the wrong cache.
- Very large `maxSize` values (or `Infinity`) can accumulate memory if the
  cached content is heavy; set a sensible limit for caches with many
  possible keys (e.g. a profile page per user).
