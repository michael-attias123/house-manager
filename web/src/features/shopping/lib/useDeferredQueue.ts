import { useEffect, useState } from 'react'
import { createDeferredQueue, type DeferredQueue } from './deferred'

/**
 * A DeferredQueue for a page. Waiting writes are flushed when the page
 * unmounts or the app goes to the background, so leaving never loses them.
 */
export function useDeferredQueue(): DeferredQueue {
  const [queue] = useState(() => createDeferredQueue())
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') queue.flush()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', queue.flush)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', queue.flush)
      queue.flush()
    }
  }, [queue])
  return queue
}
