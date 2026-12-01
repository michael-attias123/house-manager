/**
 * Writes that wait a few seconds so they can be undone: the screen shows the
 * result at once (through a PendingStore), the write runs when the delay ends,
 * and "בטל" before that cancels it without anything reaching the server.
 * Pending writes run right away when the page is hidden or closed, so a write
 * is never lost to a closed tab.
 */

/** How long an undo stays possible. Matches the toast's duration. */
export const UNDO_MS = 6000

export interface DeferredHandle {
  /** Stops the write. False when it already started (too late to undo). */
  cancel: () => boolean
  /** Runs the write now, if it has not started. */
  flush: () => Promise<void>
}

interface DeferOptions {
  delay?: number
  /** Called when the write starts (e.g. to close its toast). */
  onStart?: () => void
  /** Called after a cancel. */
  onCancel?: () => void
  /** Called when the write fails. */
  onError?: (error: unknown) => void
  /** Called after the write, whether it worked or not. */
  onSettled?: () => void
}

const waiting = new Set<() => Promise<void>>()
let listening = false

function listen() {
  if (listening || typeof window === 'undefined') return
  listening = true
  const flushAll = () => void flushDeferred()
  window.addEventListener('pagehide', flushAll)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAll()
  })
}

/** Schedules `write` after `delay` ms. */
export function defer(write: () => Promise<unknown>, options: DeferOptions = {}): DeferredHandle {
  const { delay = UNDO_MS, onStart, onCancel, onError, onSettled } = options
  let state: 'waiting' | 'running' | 'cancelled' = 'waiting'
  let running: Promise<void> | null = null

  const run = (): Promise<void> => {
    if (state === 'cancelled') return Promise.resolve()
    if (running) return running
    state = 'running'
    clearTimeout(timer)
    waiting.delete(run)
    onStart?.()
    running = (async () => {
      try {
        await write()
      } catch (error) {
        onError?.(error)
      } finally {
        onSettled?.()
      }
    })()
    return running
  }

  const timer = setTimeout(() => void run(), delay)
  waiting.add(run)
  listen()

  return {
    cancel() {
      if (state !== 'waiting') return false
      state = 'cancelled'
      clearTimeout(timer)
      waiting.delete(run)
      onCancel?.()
      return true
    },
    flush: run,
  }
}

/** Runs every waiting write now. */
export async function flushDeferred(): Promise<void> {
  await Promise.all([...waiting].map((run) => run()))
}

/**
 * A small external store of changes the screen shows before the server has
 * them, keyed by what they change. Read it with useSyncExternalStore.
 */
export class PendingStore<T> {
  private items = new Map<string, T>()
  private listeners = new Set<() => void>()

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /** The current map; a new object after every change. */
  getSnapshot = (): ReadonlyMap<string, T> => this.items

  set(key: string, value: T) {
    this.items = new Map(this.items).set(key, value)
    this.emit()
  }

  delete(key: string) {
    if (!this.items.has(key)) return
    const next = new Map(this.items)
    next.delete(key)
    this.items = next
    this.emit()
  }

  private emit() {
    for (const listener of this.listeners) listener()
  }
}

/**
 * Shows `value` in `store` under `key` until the write is cancelled or done
 * (`write` should also refetch, so the server's data replaces the pending one
 * without a flicker), and schedules the write.
 */
export function deferWithPending<T>(
  store: PendingStore<T>,
  key: string,
  value: T,
  write: () => Promise<unknown>,
  options: DeferOptions = {},
): DeferredHandle {
  store.set(key, value)
  return defer(write, {
    ...options,
    onCancel: () => {
      store.delete(key)
      options.onCancel?.()
    },
    onSettled: () => {
      store.delete(key)
      options.onSettled?.()
    },
  })
}
