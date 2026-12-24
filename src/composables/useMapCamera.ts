import { gsap } from 'gsap'
import { onScopeDispose, type Ref } from 'vue'
import { flight } from '@/map/geometry'
import type { Box } from '@/types/guide'

/** Moves the view of the map. It writes to the SVG directly: 60 updates a second are too many for Vue. */
export const useMapCamera = (svg: Ref<SVGSVGElement | null>, still: Ref<boolean>) => {
  let current: Box | null = null
  let target: Box | null = null
  let scale = 1
  let tween: gsap.core.Tween | undefined

  // A killed tween still says it is active, so forget it.
  const stop = () => {
    tween?.kill()
    tween = undefined
  }

  const paint = (view: Box, k: number) => {
    current = view
    scale = k
    svg.value?.setAttribute('viewBox', view.map((n) => n.toFixed(2)).join(' '))
    for (const layer of svg.value?.querySelectorAll<SVGGElement>('.scaled') ?? [])
      layer.style.setProperty('--k', k.toFixed(4))
  }

  /** Returns the seconds until the view arrives. */
  const flyTo = (view: Box, k: number, quick = false) => {
    if (tween && target?.join() === view.join()) return tween.duration() - tween.time()
    stop()
    target = view
    const from = current
    const same = from && Math.hypot(from[0] - view[0], from[1] - view[1], from[2] - view[2]) < 1
    if (!from || same || still.value) {
      paint(view, k)
      return 0
    }
    const { seconds, at } = flight(from, view)
    const [start, end] = [scale / from[2], k / view[2]]
    const duration = quick ? Math.min(0.38, seconds) : seconds
    const state = { t: 0 }
    tween = gsap.to(state, {
      t: 1,
      duration,
      ease: 'sine.inOut',
      onComplete: stop,
      onUpdate: () => {
        const box = at(state.t)
        paint(box, state.t < 1 ? (start + (end - start) * state.t) * box[2] : k)
      },
    })
    return duration
  }

  /** Follow the hand: no easing. */
  const jumpTo = (view: Box, k: number) => {
    stop()
    target = view
    paint(view, k)
  }

  /** Keep the picture in place when the map changes size. */
  const resize = (before: number, width: number, height: number) => {
    if (!current || !before) return
    stop()
    target = null
    const w = (current[2] * width) / before
    paint([current[0], current[1], w, (w * height) / width], scale)
  }

  const repaint = () => current && paint(current, scale)
  onScopeDispose(stop)

  return { flyTo, jumpTo, resize, repaint, view: () => current, target: () => target }
}
