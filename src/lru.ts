/**
 * A minimal least-recently-used order tracker. It only tracks *order*, not
 * values - the AliveProvider owns the actual cache entries and asks this
 * for which keys are safe to evict.
 */
export class LRU<T extends string> {
  private order: T[] = [];

  /** Marks `key` as the most recently used. */
  touch(key: T): void {
    const idx = this.order.indexOf(key);
    if (idx !== -1) this.order.splice(idx, 1);
    this.order.push(key);
  }

  /** Stops tracking `key` entirely (e.g. once it's been destroyed). */
  remove(key: T): void {
    const idx = this.order.indexOf(key);
    if (idx !== -1) this.order.splice(idx, 1);
  }

  /**
   * Returns the least-recently-used keys once tracked size exceeds
   * `maxSize`, never including anything in `protect` - e.g. entries that
   * are currently active/visible must never be silently evicted just for
   * being the oldest in the queue.
   */
  overflow(maxSize: number, protect: ReadonlySet<T>): T[] {
    if (!Number.isFinite(maxSize) || this.order.length <= maxSize) return [];
    const evictable = this.order.filter((key) => !protect.has(key));
    const excess = this.order.length - maxSize;
    return evictable.slice(0, Math.max(0, excess));
  }

  list(): T[] {
    return [...this.order];
  }
}
