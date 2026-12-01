import { CommitQueue } from './deferredCommits'

describe('CommitQueue', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('runs a write after the delay and reports what is waiting', () => {
    const seen: string[][] = []
    const queue = new CommitQueue(5000, (keys) => seen.push([...keys]))
    const run = vi.fn()
    queue.schedule('bill:1', run)
    expect(queue.has('bill:1')).toBe(true)
    vi.advanceTimersByTime(4999)
    expect(run).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(run).toHaveBeenCalledOnce()
    expect(seen).toEqual([['bill:1'], []])
  })

  it('never runs a cancelled write (undo)', () => {
    const queue = new CommitQueue(5000, () => {})
    const run = vi.fn()
    queue.schedule('chore:1', run)
    expect(queue.cancel('chore:1')).toBe(true)
    expect(queue.cancel('chore:1')).toBe(false)
    vi.advanceTimersByTime(10_000)
    expect(run).not.toHaveBeenCalled()
  })

  it('replaces a write scheduled again for the same key', () => {
    const queue = new CommitQueue(5000, () => {})
    const first = vi.fn()
    const second = vi.fn()
    queue.schedule('a', first)
    queue.schedule('a', second)
    vi.advanceTimersByTime(5000)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })

  it('writes everything at once on flush, and only once', () => {
    const queue = new CommitQueue(5000, () => {})
    const a = vi.fn()
    const b = vi.fn()
    queue.schedule('a', a)
    queue.schedule('b', b)
    queue.flushAll()
    expect(a).toHaveBeenCalledOnce()
    expect(b).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(10_000)
    expect(a).toHaveBeenCalledOnce()
    expect(queue.has('a')).toBe(false)
  })
})
