import type { Box, CompanyMap, Point, Step } from '@/types/guide'
import { around, fitBox, lengthOf, overlap, pathOf, pointAt } from './geometry'
import {
  arrowPoint,
  centerOf,
  chipPoint,
  numberPoints,
  placesOf,
  restPoint,
  tagOf,
  type MapSetting,
  type PlaceLabel,
} from './placement'
import { textWidth } from './text'

export interface SceneInput {
  map: CompanyMap
  buildings: Record<string, string>
  labels: Record<string, PlaceLabel>
  words: Record<string, string>
  steps: Step[]
  /** 0 = start, 1 to n = a step, n + 1 = finished. */
  index: number
  place: string
  docName: string
  size: { width: number; height: number }
  small: boolean
  whole: boolean
  /** The view the user chose by zoom or drag. */
  free: Box | null
  /** The view on screen, when the same case is still open. */
  current: Box | null
}

export type PlaceState = { on: boolean; by: boolean; was: boolean; out: boolean }

/** Label scale for a view, so names stay between 13.5 and 18 px on screen. */
export const scaleFor = (view: Box, width: number) => {
  const px = (19 * width) / view[2]
  return Math.min(1.9, Math.max(13.5, Math.min(18, px)) / px)
}

const corners = ([x, y, w, h]: Box): Point[] => [
  [x, y],
  [x + w, y + h],
]

export const buildScene = (input: SceneInput) => {
  const { map, buildings, labels, steps, index, place, size, small, whole } = input
  const step = index > 0 ? (steps[index - 1] ?? null) : null
  const finished = index > steps.length
  const setting: MapSetting = { map, buildings, labels, k: 1 }
  const ids = placesOf(setting)
  const aspect = size.width / size.height
  const chipWidth = () => (textWidth(input.docName, 17, 500) + 26) * setting.k

  const pointsOf = (list: Step[]) =>
    list.flatMap((item): Point[] => {
      const points = [item.from, item.to].flatMap((id): Point[] => {
        const [[x, y], [bx, by, bw]] = [centerOf(setting, id), tagOf(setting, id).box]
        return [
          [bx - 8, by - 8],
          [bx + bw + 8, y + 64],
          [x - 74, y],
          [x + 74, y],
        ]
      })
      if (item.road) {
        const { line } = map.roads[item.road]!
        const length = lengthOf(line)
        for (let i = 0; i <= 8; i++) points.push(...corners(around(pointAt(line, (length * i) / 8), 48)))
      } else {
        const [x, y] = centerOf(setting, item.from)
        const half = chipWidth() / 2 + 8
        points.push([x - half, y], [x + half, y + 84 + 36 * setting.k])
      }
      return points
    })

  // The whole map with its names. A phone shows no names here.
  let full = fitBox(corners(map.full), aspect)
  for (let i = 0; i < 3 && !small; i++) {
    setting.k = scaleFor(full, size.width)
    const names = ids.flatMap((id) => corners(tagOf(setting, id).box))
    full = fitBox([...corners(map.full), ...names], aspect)
  }
  setting.k = 1
  const near = step ? !whole : small && !place
  const pick = () => {
    if (!near) return full
    if (!small) {
      const list = place ? steps.filter((s) => s === step || s.from === place || s.to === place) : steps
      return fitBox(pointsOf(list), aspect, Math.max(560, size.width / 1.9))
    }
    return step
      ? fitBox(pointsOf([step]), aspect, Math.max(300, Math.min(560, chipWidth() + 110)))
      : fitBox(pointsOf(steps), aspect, 420)
  }

  // Names grow when the view is wide, and that can widen the view again: two rounds are enough.
  let view = full
  for (let i = 0; i < 3; i++) {
    view = pick()
    if (i < 2) setting.k = scaleFor(view, size.width)
  }
  if (!small && view[2] > full[2]) {
    view = full
    setting.k = scaleFor(view, size.width)
  }

  // Do not move the camera when the next step is already easy to see.
  if (!input.free && step && near && !small && input.current && input.current[2] <= view[2] * 1.45) {
    const [k, kept] = [setting.k, input.current]
    setting.k = scaleFor(kept, size.width)
    const seen = pointsOf([step]).every(
      (p) => p[0] >= kept[0] && p[0] <= kept[0] + kept[2] && p[1] >= kept[1] && p[1] <= kept[1] + kept[3],
    )
    if (seen) view = kept
    else setting.k = k
  }
  if (input.free) {
    view = input.free
    setting.k = scaleFor(view, size.width)
  }
  const { k } = setting

  const before = steps.slice(0, Math.max(0, index - 1))
  const used = new Set(steps.map((s) => s.road))
  const past = new Set(before.map((s) => s.road))
  const visited = new Set(before.flatMap((s) => [s.from, s.to]))
  const busy = new Set(steps.flatMap((s) => [s, ...(s.choices?.flat() ?? [])]).flatMap((s) => [s.from, s.to]))

  const roads = Object.entries(map.roads).filter(([id, { ends }]) => {
    if (!ends.every((end) => buildings[end])) return false
    return used.has(id) || !map.quiet.includes(id) || (!step && !!place && ends.includes(place))
  })
  const neighbours = new Set(
    place && !step ? roads.filter(([, r]) => r.ends.includes(place)).flatMap(([, r]) => r.ends) : [],
  )
  const isActive = (id: string) => (step ? step.road === id : !!place && map.roads[id]!.ends.includes(place))
  const draw = ([id, { line, ends }]: (typeof roads)[number]) => ({ id, d: pathOf(line), ends })

  const rest = step ? restPoint(setting, step) : null
  const arrow = step?.road ? arrowPoint(setting, step, rest!.at) : null
  const chip = step
    ? { width: chipWidth() / k, at: chipPoint(setting, step, chipWidth(), view, rest!.at, arrow?.at) }
    : null

  const tags = ids.map((id) => ({ id, ...labels[id]!, ...tagOf(setting, id) }))
  const nameBoxes = tags.map((tag) => tag.box)
  const wordBox = (text: string, [x, y]: Point): Box => [
    x,
    y - 15 * k,
    textWidth(text, 17, 400) * k + 6,
    20 * k,
  ]
  const words = map.labels
    .filter((label) => roads.some(([id]) => id === label.road) && !isActive(label.road))
    .map(({ road, text, at }) => ({ id: road, text: input.words[text] ?? text, at }))

  const numberScale = small ? k * 1.2 : k
  let numbers: Point[] = []
  if (!step && !place && !finished) {
    const taken = small ? [] : [...nameBoxes, ...words.map((w) => wordBox(w.text, w.at))]
    if (buildings.wh) {
      const [x, y] = centerOf(setting, 'wh')
      taken.push([x - 64, y - 6, 76, 72])
    }
    numbers = numberPoints(setting, steps, view, numberScale, taken)
  }

  const inView = (box: Box) => overlap(box, view) >= box[2] * box[3] * 0.995
  const obstacles = [
    ...nameBoxes,
    ...numbers.map((at) => around(at, 26 * numberScale)),
    ...(rest ? [[rest.at[0] - 22, rest.at[1] - 40, 44, 52] as Box] : []),
    ...(arrow ? [around(arrow.at, 26)] : []),
  ]

  const covered = (own: string, [x, y, w, h]: Box) =>
    roads.some(([id, { line }]) => {
      if (id === own) return false
      const count = Math.ceil(lengthOf(line) / 10)
      return Array.from({ length: count }, (_, i) => pointAt(line, i * 10)).some(
        ([u, v]) => u > x - 6 && u < x + w + 6 && v > y - 6 && v < y + h + 6,
      )
    })

  const stateOf = (id: string): PlaceState => {
    const on = step ? id === step.from || id === step.to : id === place
    return {
      on,
      by: step?.by === id,
      was: visited.has(id) || neighbours.has(id),
      out: !step && !place && !finished && !busy.has(id),
    }
  }

  return {
    view,
    full,
    k,
    near,
    step,
    chip,
    arrow,
    rest,
    roads: roads.map(draw),
    past: roads.filter(([id]) => past.has(id)).map(draw),
    active: roads.filter(([id]) => isActive(id)).map(draw),
    words: words.map((word) => {
      const box = wordBox(word.text, word.at)
      return {
        ...word,
        hidden: !inView(box) || covered(word.id, box) || obstacles.some((other) => overlap(box, other) > 0),
      }
    }),
    places: ids
      .map((id) => ({ id, kind: buildings[id]!, at: map.places[id]!, state: stateOf(id) }))
      .sort((a, b) => a.at[0] + a.at[1] - b.at[0] - b.at[1]),
    tags: tags.map((tag) => ({
      ...tag,
      state: stateOf(tag.id),
      hidden: !stateOf(tag.id).on && !inView(tag.box),
    })),
    numbers,
  }
}

export type Scene = ReturnType<typeof buildScene>
