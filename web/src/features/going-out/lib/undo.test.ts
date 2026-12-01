import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deferred, UNDO_MS, UNDO_TOAST_MS } from './undo'

describe('deferred', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('runs the action after the delay', () => {
    const action = vi.fn()
    const job = deferred(action)
    vi.advanceTimersByTime(UNDO_MS - 1)
    expect(action).not.toHaveBeenCalled()
    expect(job.pending).toBe(true)
    vi.advanceTimersByTime(1)
    expect(action).toHaveBeenCalledTimes(1)
    expect(job.pending).toBe(false)
  })

  it('never runs once cancelled', () => {
    const action = vi.fn()
    const job = deferred(action)
    expect(job.cancel()).toBe(true)
    vi.advanceTimersByTime(UNDO_MS * 2)
    expect(action).not.toHaveBeenCalled()
  })

  it('cannot be cancelled after it ran', () => {
    const action = vi.fn()
    const job = deferred(action, 10)
    vi.advanceTimersByTime(10)
    expect(job.cancel()).toBe(false)
    expect(action).toHaveBeenCalledTimes(1)
  })

  it('flush runs it now, once', () => {
    const action = vi.fn()
    const job = deferred(action)
    job.flush()
    job.flush()
    vi.advanceTimersByTime(UNDO_MS)
    expect(action).toHaveBeenCalledTimes(1)
  })

  it('runs what is waiting when the page goes away', () => {
    const a = vi.fn()
    const b = vi.fn()
    deferred(a)
    deferred(b).cancel()
    window.dispatchEvent(new Event('pagehide'))
    expect(a).toHaveBeenCalledTimes(1)
    expect(b).not.toHaveBeenCalled()
  })

  it('the toast leaves before the write goes', () => {
    expect(UNDO_TOAST_MS).toBeLessThan(UNDO_MS)
  })
})
