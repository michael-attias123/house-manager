// The write behind an undo toast: it waits a few seconds, and "בטל" stops it. Pure (timers only).

/** How long a removal waits for "בטל". The toast is on screen a little less, so its button never comes too late. */
export const UNDO_MS = 6000
export const UNDO_TOAST_MS = UNDO_MS - 1000

export interface Deferred {
  /** Stops the write. False when it already ran (or was cancelled). */
  cancel: () => boolean
  /** Runs it now, if it hasn't run. */
  flush: () => void
  readonly pending: boolean
}

/** The ones still waiting; run at once when the page goes away, so a removal is never lost. */
const waiting = new Set<Deferred>()
let listening = false

function flushAll() {
  for (const job of [...waiting]) job.flush()
}

/** Runs `action` after `delayMs` unless it is cancelled first. */
export function deferred(action: () => void, delayMs = UNDO_MS): Deferred {
  if (!listening && typeof window !== 'undefined') {
    window.addEventListener('pagehide', flushAll)
    listening = true
  }
  let timer: ReturnType<typeof setTimeout> | null = null
  const job: Deferred = {
    cancel() {
      if (timer == null) return false
      clearTimeout(timer)
      timer = null
      waiting.delete(job)
      return true
    },
    flush() {
      if (!job.cancel()) return
      action()
    },
    get pending() {
      return timer != null
    },
  }
  timer = setTimeout(job.flush, delayMs)
  waiting.add(job)
  return job
}
