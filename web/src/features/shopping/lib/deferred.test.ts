import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UNDO_MS, createDeferredQueue, withIds } from './deferred'

describe('createDeferredQueue', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('runs a write after the undo window', () => {
    const queue = createDeferredQueue()
    const commit = vi.fn()
    queue.schedule(commit)
    vi.advanceTimersByTime(UNDO_MS - 1)
    expect(commit).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(commit).toHaveBeenCalledOnce()
    expect(queue.size()).toBe(0)
  })

  it('undo cancels a waiting write', () => {
    const queue = createDeferredQueue()
    const commit = vi.fn()
    const id = queue.schedule(commit)
    expect(queue.cancel(id)).toBe(true)
    vi.advanceTimersByTime(UNDO_MS * 2)
    expect(commit).not.toHaveBeenCalled()
  })

  it('says when undo came too late', () => {
    const queue = createDeferredQueue(100)
    const id = queue.schedule(() => {})
    vi.advanceTimersByTime(100)
    expect(queue.cancel(id)).toBe(false)
  })

  it('flush runs everything waiting, once, in order', () => {
    const queue = createDeferredQueue()
    const order: number[] = []
    queue.schedule(() => order.push(1))
    const second = queue.schedule(() => order.push(2))
    queue.schedule(() => order.push(3))
    queue.cancel(second)
    queue.flush()
    vi.advanceTimersByTime(UNDO_MS)
    expect(order).toEqual([1, 3])
  })
})

describe('withIds', () => {
  it('adds and removes without touching the original', () => {
    const start = new Set(['a'])
    const added = withIds(start, ['b', 'c'], true)
    expect([...added]).toEqual(['a', 'b', 'c'])
    expect([...withIds(added, ['a', 'c'], false)]).toEqual(['b'])
    expect([...start]).toEqual(['a'])
  })
})
