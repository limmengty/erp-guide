import { useEventListener } from '@vueuse/core'
import { ref } from 'vue'

const status = () => fetch('/gate/session', { cache: 'no-store' }).then((reply) => reply.status)
/** False when there is no gate, for example in dev without a code. */
const canLock = ref(false)

/** The server decides who may read. This only shows the lock and leaves the page when the time is over. */
export const useAccess = () => {
  const check = async () => {
    const now = await status().catch(() => 0)
    if (now === 401) location.reload()
    canLock.value = now === 204
  }
  const lock = async () => {
    await fetch('/gate/lock', { method: 'POST' })
    location.reload()
  }
  const watchAccess = () => {
    void check()
    useEventListener(document, 'visibilitychange', () => {
      if (!document.hidden && canLock.value) void check()
    })
    // A part of the guide that is loaded later is refused after the time is over.
    useEventListener(window, 'vite:preloadError', check)
  }
  return { canLock, lock, watchAccess }
}
