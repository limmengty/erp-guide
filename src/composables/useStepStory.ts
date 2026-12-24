import { gsap } from 'gsap'
import { onScopeDispose, type Ref } from 'vue'
import { lengthOf, pointAt } from '@/map/geometry'
import type { Point } from '@/types/guide'

export interface Story {
  /** The road in the direction of travel, or null when the step stays in one place. */
  line: Point[] | null
  rest: Point
  /** Road between the resting point and the end. */
  left: number
  cameraSeconds: number
  /** Already told, or the user went back: show the end picture. */
  skip: boolean
}

const LAND = 0.22
/** Roads start under the wall, so the cargo starts a little further on. */
const LEAVE = 34

/** The story of one step: the cargo leaves, draws its line, lands, then the numbers change. */
export const useStepStory = (svg: Ref<SVGSVGElement | null>, still: Ref<boolean>, onArrive: () => void) => {
  let timeline: gsap.core.Timeline | undefined
  let at: Point | null = null

  const stop = () => timeline?.kill()
  const reset = () => {
    stop()
    at = null
  }

  /** Where the cargo waits before it leaves. */
  const startOf = ({ line, rest }: Story): Point =>
    line ? pointAt(line, Math.min(LEAVE, lengthOf(line) * 0.2)) : rest

  /** Seconds until the cargo leaves, and seconds on the road. */
  const plan = (story: Story) => {
    if (story.skip || still.value) return { wait: 0, travel: 0 }
    const start = startOf(story)
    const pickUp = at ? Math.min(0.46, 0.2 + Math.hypot(at[0] - start[0], at[1] - start[1]) * 0.0024) : 0.21
    const travel = story.line ? Math.max(0.65, Math.min(1.2, 0.48 + lengthOf(story.line) * 0.0015)) : 0
    return { wait: Math.max(pickUp, story.cameraSeconds * 0.72), travel }
  }

  const play = (story: Story) => {
    stop()
    const cargo = svg.value?.querySelector<SVGGElement>('.cargo:not(.leave-leave-active)')
    const road = svg.value?.querySelector<SVGPathElement>('.road-active:not(.leave-leave-active)')
    const arrow = svg.value?.querySelector<SVGPathElement>('.arrow:not(.leave-leave-active)')
    if (!cargo) return
    const { line, rest, left } = story
    const { wait, travel } = plan(story)
    const state = { x: rest[0], y: rest[1], scale: 1, opacity: 1, distance: 0, arrow: 1 }
    const size = line ? lengthOf(line) : 0

    const paint = () => {
      at = [state.x, state.y]
      cargo.style.opacity = String(state.opacity)
      cargo.setAttribute(
        'transform',
        `translate(${state.x.toFixed(2)} ${state.y.toFixed(2)}) scale(${state.scale.toFixed(3)})`,
      )
      if (arrow) arrow.style.opacity = String(state.arrow)
      if (road && travel) {
        road.style.strokeDasharray = `${size} ${size}`
        road.style.strokeDashoffset = String(size - state.distance)
      }
    }
    const finish = () => {
      if (road) road.style.strokeDasharray = ''
      onArrive()
    }

    if (!wait && !travel) {
      paint()
      finish()
      return
    }

    const start = startOf(story)
    const carried = at
    Object.assign(state, { x: start[0], y: start[1], arrow: 0 })
    if (carried) Object.assign(state, { x: carried[0], y: carried[1] })
    else Object.assign(state, { y: start[1] + 6, scale: 0.8, opacity: 0 })
    paint()

    timeline = gsap.timeline({ onUpdate: paint })
    if (carried) timeline.to(state, { x: start[0], y: start[1], duration: wait, ease: 'power2.inOut' })
    else
      timeline.to(state, { y: start[1], scale: 1, opacity: 1, duration: 0.2, ease: 'power1.out' }, wait - 0.2)
    if (line && travel) {
      const first = Math.min(LEAVE, size * 0.2)
      const way = { t: 0 }
      timeline.to(way, {
        t: 1,
        duration: travel,
        ease: 'sine.inOut',
        onUpdate: () => {
          const distance = first + (size - left - first) * way.t
          const [x, y] = pointAt(line, distance)
          Object.assign(state, { x, y, distance: distance + left * Math.max(0, (way.t - 0.75) / 0.25) ** 2 })
        },
      })
      timeline.set(state, { x: rest[0], y: rest[1], distance: size })
    }
    timeline.call(onArrive)
    timeline.to(state, { scale: 1.09, duration: LAND / 2, ease: 'sine.out', yoyo: true, repeat: 1 })
    timeline.to(state, { arrow: 1, duration: LAND }, '<')
    timeline.call(finish)
  }

  onScopeDispose(stop)
  return { play, plan, reset, carries: () => at !== null }
}
