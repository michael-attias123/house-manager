import { defer, deferWithPending, flushDeferred, PendingStore } from './deferred'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('defer', () => {
  it('writes after the delay', async () => {
    const write = vi.fn().mockResolvedValue(undefined)
    const onStart = vi.fn()
    defer(write, { delay: 1000, onStart })
    await vi.advanceTimersByTimeAsync(999)
    expect(write).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(write).toHaveBeenCalledOnce()
    expect(onStart).toHaveBeenCalledOnce()
  })

  it('never writes after a cancel', async () => {
    const write = vi.fn().mockResolvedValue(undefined)
    const onCancel = vi.fn()
    const handle = defer(write, { delay: 1000, onCancel })
    expect(handle.cancel()).toBe(true)
    await vi.advanceTimersByTimeAsync(5000)
    await flushDeferred()
    expect(write).not.toHaveBeenCalled()
    expect(onCancel).toHaveBeenCalledOnce()
    expect(handle.cancel()).toBe(false)
  })

  it('cannot be cancelled once the write started, and writes once', async () => {
    const write = vi.fn().mockResolvedValue(undefined)
    const handle = defer(write, { delay: 1000 })
    await handle.flush()
    expect(handle.cancel()).toBe(false)
    await vi.advanceTimersByTimeAsync(2000)
    expect(write).toHaveBeenCalledOnce()
  })

  it('runs every waiting write when flushed (page hidden)', async () => {
    const a = vi.fn().mockResolvedValue(undefined)
    const b = vi.fn().mockResolvedValue(undefined)
    defer(a)
    defer(b)
    await flushDeferred()
    expect(a).toHaveBeenCalledOnce()
    expect(b).toHaveBeenCalledOnce()
  })

  it('reports a failed write', async () => {
    const error = new Error('offline')
    const onError = vi.fn()
    const onSettled = vi.fn()
    await defer(() => Promise.reject(error), { onError, onSettled }).flush()
    expect(onError).toHaveBeenCalledWith(error)
    expect(onSettled).toHaveBeenCalledOnce()
  })
})

describe('deferWithPending', () => {
  it('shows the pending value until the write is done', async () => {
    const store = new PendingStore<number>()
    const listener = vi.fn()
    store.subscribe(listener)
    let finish!: () => void
    const handle = deferWithPending(store, 'k', 1, () => new Promise<void>((r) => (finish = r)))
    expect(store.getSnapshot().get('k')).toBe(1)
    const flushed = handle.flush()
    expect(store.getSnapshot().has('k')).toBe(true)
    finish()
    await flushed
    expect(store.getSnapshot().has('k')).toBe(false)
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('drops the pending value on undo', () => {
    const store = new PendingStore<string>()
    const before = store.getSnapshot()
    deferWithPending(store, 'k', 'x', () => Promise.resolve()).cancel()
    expect(store.getSnapshot().size).toBe(0)
    expect(store.getSnapshot()).not.toBe(before)
  })
})
