import { describe, expect, it } from 'vitest'
import { buildingsOf, casesOf, companies, mapOf } from '@/content'
import maps from '@/content/maps.json'
import { stepsOf } from '@/lib/flow'
import { flight, overlap, pointAt } from '@/map/geometry'
import { buildScene, type SceneInput } from '@/map/scene'
import type { Box, CompanyMap, GuideCase, Point } from '@/types/guide'

const input = (item: GuideCase, index: number, extra: Partial<SceneInput> = {}): SceneInput => {
  const buildings = buildingsOf(item.company)
  const steps = stepsOf(item, 0)
  return {
    map: mapOf(item.company),
    buildings,
    labels: Object.fromEntries(
      Object.keys(buildings).map((id) => [id, { name: 'Stock keeper', module: 'Stock' }]),
    ),
    words: { orders: 'Orders', goods: 'Goods', money: 'Money' },
    steps,
    index,
    place: '',
    docName: steps[index - 1]?.doc ?? '',
    size: { width: 736, height: 700 },
    small: false,
    whole: false,
    free: null,
    current: null,
    ...extra,
  }
}
const inside = (box: Box, view: Box) => overlap(box, view) > box[2] * box[3] * 0.99

describe('roads', () => {
  const floor = { trade: maps.trade, standard: maps.standard } as unknown as Record<string, CompanyMap>
  /** Each straight part of a road as [left, right, top, bottom]. */
  const partsOf = (line: Point[]) =>
    line.slice(1).map(([x, y], i) => {
      const [u, v] = line[i]!
      return [Math.min(x, u), Math.max(x, u), Math.min(y, v), Math.max(y, v)] as const
    })
  type Part = ReturnType<typeof partsOf>[number]
  const near = (a: Part, b: Part, gap: number) =>
    Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > -gap && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > -gap

  it.each(Object.entries(floor))('%s: roads of one person never touch or cross', (_, map) => {
    const roads = Object.entries(map.roads)
    const bad = roads.flatMap(([id, road], i) =>
      roads
        .slice(i + 1)
        .filter(([, other]) => road.ends.some((end) => other.ends.includes(end)))
        .filter(([, other]) =>
          partsOf(road.line).some((a) => partsOf(other.line).some((b) => near(a, b, 23))),
        )
        .map(([other]) => `${id}/${other}`),
    )
    expect(bad).toEqual([])
  })

  it.each(Object.entries(floor))('%s: roads join their own buildings and miss the others', (_, map) => {
    const bad = Object.entries(map.roads).flatMap(([id, { ends, line }]) =>
      Object.entries(map.places)
        .filter(([place, [x, y]]) => {
          const wall = [x - 36, x + 36, y - 36, y + 36] as const
          const point = place === ends[0] ? line[0]! : place === ends[1] ? line[line.length - 1]! : null
          return point
            ? !near([point[0], point[0], point[1], point[1]], wall, 1)
            : partsOf(line).some((part) => near(part, wall, 10))
        })
        .map(([place]) => `${id}/${place}`),
    )
    expect(bad).toEqual([])
  })
})

describe('map', () => {
  it('shows both people and the document of every step', () => {
    const cut: string[] = []
    for (const item of companies.flatMap((id) => casesOf[id]))
      stepsOf(item, 0).forEach((step, i) => {
        const { view, tags, chip } = buildScene(input(item, i + 1))
        const names = tags.filter((tag) => [step.from, step.to].includes(tag.id))
        const [x, y] = chip!.at
        if (!names.every((tag) => inside(tag.box, view)) || !inside([x - 5, y - 5, 10, 10], view))
          cut.push(step.key)
      })
    expect(cut).toEqual([])
  })

  it('keeps the camera still when the next step is easy to see', () => {
    const order = casesOf.trade.find((item) => item.id === 'order')!
    const first = buildScene(input(order, 4))
    const wide: Box = [first.view[0] - 60, first.view[1] - 60, first.view[2] * 1.2, first.view[3] * 1.2]
    expect(buildScene(input(order, 4, { current: wide })).view).toBe(wide)
  })

  it('shows every name on the whole map, also on a tablet', () => {
    const order = casesOf.trade.find((item) => item.id === 'order')!
    for (const size of [
      { width: 612, height: 640 },
      { width: 1100, height: 760 },
    ])
      expect(buildScene(input(order, 0, { size })).tags.filter((tag) => tag.hidden)).toEqual([])
  })

  it('numbers every step on the start view', () => {
    const order = casesOf.trade.find((item) => item.id === 'order')!
    expect(buildScene(input(order, 0)).numbers).toHaveLength(8)
  })

  it('flies from one view to the other', () => {
    const [from, to]: Box[] = [
      [0, 0, 500, 400],
      [900, 300, 600, 480],
    ] as Box[] as [Box, Box]
    const { at, seconds } = flight(from!, to!)
    at(0).forEach((v, i) => expect(v).toBeCloseTo(from![i]!, 0))
    expect(at(1)).toEqual(to)
    expect(at(0.5)[2]).toBeGreaterThan(600)
    expect(seconds).toBeLessThanOrEqual(1.05)
  })

  it('finds a point on a road with a corner', () => {
    expect(
      pointAt(
        [
          [0, 0],
          [10, 0],
          [10, 10],
        ],
        15,
      ),
    ).toEqual([10, 5])
  })
})
