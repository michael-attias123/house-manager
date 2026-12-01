import { useEffect, useState } from 'react'

/** How long a "done" waits before it is written, so the undo toast can cancel it. */
export const UNDO_WINDOW_MS = 5000

/**
 * Writes that wait a few seconds before they run, keyed by row. `cancel`
 * drops one (the undo), `flushAll` runs everything still waiting at once
 * (leaving the page, closing the tab), so a "done" is never lost.
 */
export class CommitQueue {
  private readonly timers = new Map<string, { timer: ReturnType<typeof setTimeout>; run: () => void }>()

  constructor(
    private readonly delayMs: number,
    private readonly onChange: (keys: ReadonlySet<string>) => void,
  ) {}

  /** Runs `run` after the delay, unless cancelled. A key already waiting is replaced. */
  schedule = (key: string, run: () => void) => {
    this.drop(key)
    const timer = setTimeout(() => {
      this.timers.delete(key)
      this.emit()
      run()
    }, this.delayMs)
    this.timers.set(key, { timer, run })
    this.emit()
  }

  /** Drops a waiting write. True when there was one to drop. */
  cancel = (key: string): boolean => {
    const dropped = this.drop(key)
    if (dropped) this.emit()
    return dropped
  }

  flushAll = () => {
    const waiting = [...this.timers.values()]
    for (const { timer } of waiting) clearTimeout(timer)
    this.timers.clear()
    if (waiting.length) this.emit()
    for (const { run } of waiting) run()
  }

  has = (key: string) => this.timers.has(key)

  private drop(key: string): boolean {
    const entry = this.timers.get(key)
    if (!entry) return false
    clearTimeout(entry.timer)
    this.timers.delete(key)
    return true
  }

  private emit() {
    this.onChange(new Set(this.timers.keys()))
  }
}

/**
 * A CommitQueue for a component: `pending` re-renders the rows that are
 * waiting, and everything still waiting is written when the component
 * unmounts or the page is hidden for good.
 */
export function useDeferredCommits(delayMs = UNDO_WINDOW_MS) {
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set())
  const [queue] = useState(() => new CommitQueue(delayMs, setPending))
  useEffect(() => {
    window.addEventListener('pagehide', queue.flushAll)
    return () => {
      window.removeEventListener('pagehide', queue.flushAll)
      queue.flushAll()
    }
  }, [queue])
  return { pending, schedule: queue.schedule, cancel: queue.cancel }
}
