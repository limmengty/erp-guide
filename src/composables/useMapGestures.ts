import { useEventListener } from '@vueuse/core'
import { ref, type Ref } from 'vue'
import type { Box } from '@/types/guide'

interface Options {
  /** The view on screen now. */
  view: () => Box | null
  /** The view that shows the whole map. */
  full: () => Box
  bounds: () => Box
  onMove: (view: Box) => void
  onRest: () => void
  onStart: () => void
}

const REST_MS = 140
const DRAG_PX = 5

/** Wheel, drag and pinch. Wheel zooms on wide screens only: on small ones it scrolls the page. */
export const useMapGestures = (svg: Ref<SVGSVGElement | null>, options: Options) => {
  const dragging = ref(false)
  const pointers = new Map<number, [x: number, y: number]>()
  let grip = { view: [0, 0, 1, 1] as Box, x: 0, y: 0, spread: 0 }
  let moved = false
  let timer = 0

  const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
  const widthFor = (width: number) =>
    clamp(width, (svg.value?.clientWidth ?? 900) / 3.2, options.full()[2] * 1.1)

  /** Keep the centre of the view on the map, so nobody can lose it. */
  const inside = (view: Box): Box => {
    const [x, y, w, h] = options.bounds()
    const cx = clamp(view[0] + view[2] / 2, x, x + w)
    const cy = clamp(view[1] + view[3] / 2, y, y + h)
    return [cx - view[2] / 2, cy - view[3] / 2, view[2], view[3]]
  }
  const move = (view: Box) => {
    options.onMove(inside(view))
    window.clearTimeout(timer)
    timer = window.setTimeout(options.onRest, REST_MS)
  }

  /** Zoom around a point of the map; u and v go from 0 to 1. */
  const zoomed = (view: Box, factor: number, u = 0.5, v = 0.5): Box => {
    const width = widthFor(view[2] * factor)
    const height = (view[3] * width) / view[2]
    return inside([view[0] + (view[2] - width) * u, view[1] + (view[3] - height) * v, width, height])
  }

  const middle = () => {
    const list = [...pointers.values()]
    const [a, b] = list
    return {
      x: list.reduce((sum, p) => sum + p[0], 0) / list.length,
      y: list.reduce((sum, p) => sum + p[1], 0) / list.length,
      spread: a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0,
    }
  }
  const hold = () => {
    const view = options.view()
    if (view) grip = { view, ...middle() }
  }

  useEventListener(
    svg,
    'wheel',
    (event: WheelEvent) => {
      const view = options.view()
      if (!view || (!event.ctrlKey && window.matchMedia('(max-width: 1180px)').matches)) return
      event.preventDefault()
      options.onStart()
      const box = svg.value!.getBoundingClientRect()
      const delta = clamp(event.deltaY * (event.deltaMode ? 30 : 1), -60, 60)
      const factor = Math.exp(delta * (event.ctrlKey ? 0.008 : 0.0025))
      move(
        zoomed(view, factor, (event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height),
      )
    },
    { passive: false },
  )
  useEventListener(svg, 'pointerdown', (event: PointerEvent) => {
    if (event.button) return
    if (!pointers.size) moved = false
    pointers.set(event.pointerId, [event.clientX, event.clientY])
    hold()
  })
  useEventListener(svg, 'pointermove', (event: PointerEvent) => {
    if (!pointers.has(event.pointerId)) return
    pointers.set(event.pointerId, [event.clientX, event.clientY])
    const { x, y, spread } = middle()
    if (!moved) {
      if (Math.hypot(x - grip.x, y - grip.y) < DRAG_PX && Math.abs(spread - grip.spread) < DRAG_PX) return
      moved = true
      dragging.value = true
      options.onStart()
      for (const id of pointers.keys()) svg.value?.setPointerCapture(id)
    }
    const box = svg.value!.getBoundingClientRect()
    const { view } = grip
    const width = widthFor(view[2] * (spread && grip.spread ? grip.spread / Math.max(20, spread) : 1))
    const height = (view[3] * width) / view[2]
    move([
      view[0] + (view[2] * (grip.x - box.left)) / box.width - (width * (x - box.left)) / box.width,
      view[1] + (view[3] * (grip.y - box.top)) / box.height - (height * (y - box.top)) / box.height,
      width,
      height,
    ])
  })
  useEventListener(['pointerup', 'pointercancel'], (event) => {
    if (!pointers.delete((event as PointerEvent).pointerId)) return
    if (pointers.size) hold()
    else dragging.value = false
  })
  // The click that ends a drag must not open a place.
  useEventListener(
    svg,
    'click',
    (event: MouseEvent) => {
      if (moved) event.stopPropagation()
      moved = false
    },
    { capture: true },
  )

  return { dragging, zoomed }
}
