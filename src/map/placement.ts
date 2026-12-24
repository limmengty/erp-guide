import type { Box, CompanyMap, Point, Step } from '@/types/guide'
import { around, iso, lengthOf, overlap, pointAt } from './geometry'
import { textWidth } from './text'

/** Building heights in the drawing, by kind of building. */
const heights: Record<string, number> = {
  off: 69,
  rep: 41,
  team: 49,
  app: 87,
  acc: 51,
  wh: 52,
  sup: 79,
  cus: 45,
  drv: 49,
  till: 46,
  prod: 44,
}

export interface PlaceLabel {
  name: string
  module: string
}

export interface MapSetting {
  map: CompanyMap
  buildings: Record<string, string>
  labels: Record<string, PlaceLabel>
  /** Label scale: map units per label unit. */
  k: number
}

export const centerOf = (s: Pick<MapSetting, 'map'>, id: string) => iso(...s.map.places[id]!)
export const placesOf = (s: Pick<MapSetting, 'buildings'>) => Object.keys(s.buildings)

export const tagOf = (s: MapSetting, id: string) => {
  const { name, module } = s.labels[id]!
  const [x, y] = centerOf(s, id)
  const width = Math.max(textWidth(name, 19, 500), textWidth(module, 15.5, 400)) + 28
  const base = y - 31 - heights[s.buildings[id]!]! * 0.95
  const box: Box = [x - (width * s.k) / 2, base - 53 * s.k, width * s.k, 54 * s.k]
  return { x, base, width, box }
}

const tagBoxes = (s: MapSetting) => placesOf(s).map((id) => tagOf(s, id).box)
const buildingBoxes = (s: MapSetting, half: number) =>
  placesOf(s).map((id): Box => {
    const [x, y] = centerOf(s, id)
    const top = heights[s.buildings[id]!]! * 0.95
    return [x - half, y - 26 - top, half * 2, top + (half === 50 ? 50 : 58)]
  })
const total = (box: Box, others: Box[]) => others.reduce((sum, other) => sum + overlap(box, other), 0)

const best = <T extends object>(options: T[], cost: (option: T) => number): T => {
  let [winner, lowest] = [options[0]!, Infinity]
  for (const option of options) {
    const value = cost(option)
    if (value < lowest) [winner, lowest] = [option, value]
  }
  return winner
}

export const isForward = (map: CompanyMap, step: Step) => map.roads[step.road!]!.ends[0] === step.from

/** Where the cargo stops: near the building, but never on a name. `left` is the road that remains. */
export const restPoint = (s: MapSetting, step: Step): { at: Point; left: number } => {
  if (!step.road) {
    const [x, y] = centerOf(s, step.from)
    return { at: s.buildings[step.from] === 'wh' ? [x + 48, y + 44] : [x - 4, y + 36], left: 0 }
  }
  const { line } = s.map.roads[step.road]!
  const size = lengthOf(line)
  const names = tagBoxes(s)
  let result = { at: pointAt(line, size), left: 0 }
  for (let left = 34; left < size * 0.6; left += 8) {
    const at = pointAt(line, isForward(s.map, step) ? size - left : left)
    result = { at, left }
    if (!names.some((name) => overlap(name, [at[0] - 24, at[1] - 44, 56, 60]))) break
  }
  return result
}

const cargoBox = ([x, y]: Point): Box => [x - 24, y - 42, 48, 56]

export const arrowPoint = (s: MapSetting, step: Step, rest: Point) => {
  const { line } = s.map.roads[step.road!]!
  const [size, forward] = [lengthOf(line), isForward(s.map, step)]
  const [names, blocks] = [[...tagBoxes(s), cargoBox(rest)], buildingBoxes(s, 50)]
  const spots = [0.3, 0.36, 0.42, 0.48, 0.54, 0.6, 0.24, 0.66, 0.18, 0.72].map((part) => {
    const at = size * (forward ? part : 1 - part)
    const [a, b] = [pointAt(line, at - 6), pointAt(line, at + 6)]
    const angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + (forward ? 0 : 180)
    return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Point, angle, part }
  })
  return best(spots, ({ at, part }) => {
    const box = around(at, 26)
    return total(box, names) * 20 + total(box, blocks) + Math.abs(part - 0.4) * 40
  })
}

/** The document name sits beside the road, away from names, buildings and the cargo. */
export const chipPoint = (
  s: MapSetting,
  step: Step,
  width: number,
  view: Box,
  rest: Point,
  arrow?: Point,
): Point => {
  const { k, map } = s
  const busy: Box[] = [cargoBox(rest)]
  if (arrow) busy.push(around(arrow, 26))
  if (s.buildings.wh) {
    const [x, y] = centerOf(s, 'wh')
    busy.push([x - 58, y + 4, 66, 58])
  }
  const names = [...tagBoxes(s), ...busy]
  const blocks = buildingBoxes(s, 58)
  const words = map.labels
    .filter((label) => label.road !== step.road)
    .map(({ at: [x, y], text }): Box => [x - 3, y - 17 * k, text.length * 9.5 * k + 6, 22 * k])
  const road: Box[] = []
  const spots: { at: Point; far: number }[] = []
  if (step.road) {
    const { line } = map.roads[step.road]!
    const size = lengthOf(line)
    for (let i = 0; i <= 40; i++) road.push(around(pointAt(line, (size * i) / 40), 12))
    for (const part of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.12, 0.88]) {
      const [x, y] = pointAt(line, size * part)
      const off = Math.abs(part - 0.5) * 400
      for (const side of [-1, 1])
        for (const d of [24, -24, 0, 40, -40, 70, -70, 100, -100])
          spots.push({ at: [x + side * (width / 2 + 16), y + d * k], far: off + Math.abs(d) })
      spots.push({ at: [x, y + 34 * k], far: off + 20 }, { at: [x, y - 34 * k], far: off + 20 })
    }
  } else {
    const [x, y] = centerOf(s, step.from)
    for (const side of [-1, 1])
      for (const d of [50, 26, 0, 66, 90])
        spots.push(
          { at: [x + side * (width / 2 + 34), y + d], far: 60 - d + (side > 0 ? 10 : 0) },
          { at: [x + side * (width / 2 + 74), y + d], far: 120 - d },
        )
    spots.push({ at: [x, y + 50 + 17 * k], far: 40 }, { at: [x, y + 74 + 17 * k], far: 70 })
  }
  const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v))
  const inside = spots.map(({ at, far }) => ({
    far: far + 5,
    at: [
      clamp(at[0], view[0] + width / 2 + 5, view[0] + view[2] - width / 2 - 5),
      clamp(at[1], view[1] + 18 * k, view[1] + view[3] - 19 * k),
    ] as Point,
  }))
  return best([...spots, ...inside], ({ at, far }) => {
    const box = around(at, width + 6, 34 * k)
    const outside = box[2] * box[3] - overlap(box, view)
    return (
      far +
      outside * 50 +
      total(box, names) * 20 +
      total(box, words) * 20 +
      total(box, blocks) * 0.5 +
      total(box, road) * 1.5
    )
  }).at
}

/** Step numbers on the start view, one beside each road or building. */
export const numberPoints = (
  s: MapSetting,
  steps: Step[],
  view: Box,
  scale: number,
  taken: Box[],
): Point[] => {
  const size = 26 * scale
  const used = [...taken]
  return steps.map((step) => {
    let spots: Point[]
    if (step.road) {
      const { line } = s.map.roads[step.road]!
      const [length, forward] = [lengthOf(line), isForward(s.map, step)]
      spots = [
        0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82, 0.46, 0.54, 0.38, 0.62, 0.3, 0.7, 0.22, 0.78,
        0.1, 0.9,
      ].map((part) => pointAt(line, length * (forward ? part : 1 - part)))
    } else {
      const [x, y] = centerOf(s, step.from)
      const around8 = [
        [-66, 4],
        [-72, 30],
        [-40, 52],
        [66, 10],
        [60, 36],
        [0, 60],
        [-92, 8],
        [92, 14],
        [86, 44],
        [-88, 52],
        [40, 70],
      ]
      spots = around8.map(([dx, dy]) => [x + dx!, y + dy!])
    }
    const at = best(spots, (spot) => {
      const box = around(spot, size)
      return total(box, used) + (size * size - overlap(box, view)) * 3
    })
    used.push(around(at, size))
    return at
  })
}
