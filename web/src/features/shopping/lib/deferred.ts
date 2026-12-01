/**
 * How long a deleted item or a finished trip waits before it is written, so
 * "בטל" in the toast can cancel it. The toast stays up as long.
 */
export const UNDO_MS = 6000

/** Writes held back for a few seconds; undo cancels them, leaving the page flushes them. */
export interface DeferredQueue {
  /** Runs `commit` after `delayMs`; returns an id for cancel(). */
  schedule: (commit: () => void, delayMs?: number) => number
  /** Drops a waiting write. False when it already ran (or never existed). */
  cancel: (id: number) => boolean
  /** Runs every waiting write now, oldest first. */
  flush: () => void
  /** How many writes are waiting. */
  size: () => number
}

export function createDeferredQueue(defaultDelayMs = UNDO_MS): DeferredQueue {
  const waiting = new Map<number, { timer: ReturnType<typeof setTimeout>; commit: () => void }>()
  let nextId = 0

  const run = (id: number) => {
    const entry = waiting.get(id)
    if (!entry) return
    waiting.delete(id)
    clearTimeout(entry.timer)
    entry.commit()
  }

  return {
    schedule(commit, delayMs = defaultDelayMs) {
      const id = ++nextId
      waiting.set(id, { commit, timer: setTimeout(() => run(id), delayMs) })
      return id
    },
    cancel(id) {
      const entry = waiting.get(id)
      if (!entry) return false
      clearTimeout(entry.timer)
      waiting.delete(id)
      return true
    },
    flush() {
      for (const id of [...waiting.keys()]) run(id)
    },
    size: () => waiting.size,
  }
}

/** `ids` added to or removed from a set, as a new set (React state). */
export function withIds(set: ReadonlySet<string>, ids: readonly string[], add: boolean): ReadonlySet<string> {
  const next = new Set(set)
  for (const id of ids) {
    if (add) next.add(id)
    else next.delete(id)
  }
  return next
}
