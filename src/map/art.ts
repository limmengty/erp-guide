import type { Cargo, Point } from '@/types/guide'
import { iso } from './geometry'

/** One SVG shape. The class picks the colour: t = top, l = left side, r = right side. */
export interface Shape {
  tag: 'polygon' | 'path' | 'ellipse'
  class: string
  attrs: Record<string, string | number>
}

const polygon = (name: string, ...points: Point[]): Shape => ({
  tag: 'polygon',
  class: name,
  attrs: { points: points.map((p) => p.map((v) => v.toFixed(1)).join()).join(' ') },
})

const pen = ([ox, oy]: Point) => {
  const p = (x: number, y: number, z = 0) => iso(ox + x, oy + y, z)
  const box = (x: number, y: number, z: number, w: number, d: number, h: number, c: string) => [
    polygon(`${c}l`, p(x, y + d, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x, y + d, z + h)),
    polygon(`${c}r`, p(x + w, y, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x + w, y, z + h)),
    polygon(`${c}t`, p(x, y, z + h), p(x + w, y, z + h), p(x + w, y + d, z + h), p(x, y + d, z + h)),
  ]
  const left = (x0: number, x1: number, y: number, z0: number, z1: number, c: string) =>
    polygon(c, p(x0, y, z0), p(x1, y, z0), p(x1, y, z1), p(x0, y, z1))
  const right = (x: number, y0: number, y1: number, z0: number, z1: number, c: string) =>
    polygon(c, p(x, y0, z0), p(x, y1, z0), p(x, y1, z1), p(x, y0, z1))
  const shadow = (x: number, y: number, w: number, d: number, h: number) =>
    polygon('sh', p(x, y), p(x + w + h * 0.45, y), p(x + w + h * 0.45, y + d), p(x, y + d))
  const coin = (x: number, y: number, z: number, radius: number, h: number): Shape[] => {
    const [u, v] = p(x, y, z)
    const [top, rx, ry] = [v - h * 0.95, radius * 1.16, radius * 0.67]
    const side = `M${u - rx} ${v}A${rx} ${ry} 0 0 0 ${u + rx} ${v}V${top}H${u - rx}z`
    return [
      { tag: 'path', class: 'ml', attrs: { d: side } },
      { tag: 'ellipse', class: 'mt', attrs: { cx: u, cy: top, rx, ry } },
    ]
  }
  const office = (s: number, h: number, floors: number) => [
    shadow(-s, -s, 2 * s, 2 * s, h),
    ...box(-s, -s, 0, 2 * s, 2 * s, h, 'b'),
    ...Array.from({ length: floors }, (_, i) => {
      const z = ((i + 0.38) * h) / floors + (i ? 0 : 4)
      const glass = (h / floors) * 0.42
      return [
        left(i ? -s + 7 : -4, s - 7, s, z, z + glass, 'gs'),
        right(s, -s + 7, s - 7, z, z + glass, 'gs'),
      ]
    }).flat(),
    left(-s + 9, -s + 23, s, 0, Math.min(20, h / floors), 'dr'),
    ...box(-s - 3, -s - 3, h, 2 * s + 6, 2 * s + 6, 5, 'k'),
  ]
  return { p, box, left, right, shadow, coin, office }
}
type Pen = ReturnType<typeof pen>

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

const drawings: Record<string, (g: Pen) => Shape[]> = {
  off: (g) => g.office(36, 64, 3),
  rep: (g) => g.office(33, 36, 1),
  team: (g) => g.office(35, 44, 2),
  app: (g) => g.office(28, 82, 4),
  acc: (g) => [
    ...g.office(32, 46, 2),
    ...g.coin(-22, 50, 0, 8, 14),
    ...g.coin(-2, 50, 0, 8, 9),
    ...g.coin(18, 50, 0, 8, 5),
  ],
  wh: (g) => [
    g.shadow(-42, -36, 84, 72, 46),
    ...g.box(-42, -36, 0, 84, 72, 46, 'b'),
    ...g.box(-45, -39, 46, 90, 78, 6, 'k'),
    g.left(-36, 6, 36, 0, 32, 'dr'),
    ...range(5).map((i) => g.left(-36, 6, 36, (i + 1) * 5.4, (i + 1) * 5.4 + 1, 'sl')),
  ],
  sup: (g) => [
    g.shadow(-40, -32, 80, 66, 40),
    ...g.box(-40, -32, 0, 80, 66, 36, 'b'),
    ...g.box(-43, -35, 36, 86, 72, 5, 'k'),
    ...g.box(-30, -24, 41, 15, 15, 38, 'b'),
    ...g.box(-4, -24, 41, 15, 15, 26, 'b'),
    g.left(-32, -8, 34, 10, 22, 'gs'),
    g.left(2, 28, 34, 0, 24, 'dr'),
  ],
  cus: (g) => [
    g.shadow(-34, -34, 68, 68, 40),
    ...g.box(-34, -34, 0, 68, 68, 40, 'b'),
    ...g.box(-37, -37, 40, 74, 74, 5, 'k'),
    g.left(-28, -10, 34, 0, 25, 'dr'),
    g.left(-4, 28, 34, 8, 25, 'gs'),
    g.right(34, -26, 26, 8, 25, 'gs'),
    ...range(6).map((i) => {
      const [a, b] = [-34 + (i * 68) / 6, -34 + ((i + 1) * 68) / 6]
      return polygon(i % 2 ? 'aw' : 'kl', g.p(a, 34, 34), g.p(b, 34, 34), g.p(b, 48, 28), g.p(a, 48, 28))
    }),
  ],
  drv: (g) => [
    g.shadow(-46, -19, 92, 38, 24),
    ...g.box(-46, -19, 7, 62, 38, 42, 'b'),
    ...g.box(16, -19, 7, 26, 38, 30, 'k'),
    g.right(42, -15, 15, 20, 34, 'gs'),
    g.left(20, 37, 19, 21, 34, 'gs'),
    g.left(-40, 10, 19, 24, 29, 'kl'),
    ...[-30, 28].flatMap((x): Shape[] => {
      const [cx, cy] = g.p(x, 19, 7)
      return [
        { tag: 'ellipse', class: 'ty', attrs: { cx, cy, rx: 7.5, ry: 9 } },
        { tag: 'ellipse', class: 'hb', attrs: { cx, cy, rx: 3, ry: 3.6 } },
      ]
    }),
  ],
  till: (g) => [
    g.shadow(-38, -20, 76, 40, 24),
    ...g.box(-38, -20, 0, 76, 40, 26, 'b'),
    ...g.box(-41, -23, 26, 82, 46, 4, 'k'),
    ...g.box(-14, -10, 30, 26, 20, 16, 'b'),
    g.left(-10, 8, 10, 34, 43, 'gs'),
  ],
  prod: (g) => [
    g.shadow(-42, -34, 84, 68, 44),
    ...g.box(-42, -34, 0, 84, 68, 34, 'b'),
    ...[-42, -14, 14].flatMap((x) => g.box(x, -34, 34, 26, 68, 10, 'k')),
    g.left(-34, -6, 34, 0, 24, 'dr'),
    g.left(4, 34, 34, 10, 24, 'gs'),
  ],
}

export const drawBuilding = (kind: string, at: Point) => drawings[kind]?.(pen(at)) ?? []

/** Cartons beside the warehouse: one box for every 5 in stock, 12 at most. */
export const drawPile = (stock: number, at: Point) =>
  range(Math.min(12, Math.ceil(stock / 5))).map((i) => {
    const spot = i % 6
    return pen(at).box(17 + (spot % 3) * 14, 40 + (spot > 2 ? 14 : 0), i > 5 ? 12 : 0, 12, 12, 12, 'c')
  })

export const drawSlab = ([x0, y0, x1, y1]: readonly number[], tone: string) => [
  polygon(`${tone}l`, iso(x0!, y1!), iso(x1!, y1!), iso(x1!, y1!, -14), iso(x0!, y1!, -14)),
  polygon(`${tone}r`, iso(x1!, y0!), iso(x1!, y1!), iso(x1!, y1!, -14), iso(x1!, y0!, -14)),
  polygon(`${tone}t`, iso(x0!, y0!), iso(x1!, y0!), iso(x1!, y1!), iso(x0!, y1!)),
]

const origin = pen([0, 0])

/** What moves along the road: a carton, a paper or coins. */
export const cargoShapes: Record<Cargo, Shape[]> = {
  goods: [
    origin.shadow(-12, -12, 24, 24, 14),
    ...origin.box(-12, -12, 0, 24, 24, 22, 'c'),
    polygon('tp', origin.p(-3, -12, 22), origin.p(3, -12, 22), origin.p(3, 12, 22), origin.p(-3, 12, 22)),
    origin.left(-3, 3, 12, 14, 22, 'tp'),
  ],
  order: [
    origin.shadow(-14, -3, 28, 6, 16),
    ...origin.box(-14, -3, 0, 28, 3, 38, 'pa'),
    ...[29, 22, 15].map((z) => origin.left(-9, 9, 0, z, z + 2, 'ln')),
    origin.left(-9, 1, 0, 8, 10, 'ln'),
  ],
  money: [origin.shadow(-13, -13, 26, 26, 8), ...[0, 7, 14].flatMap((z) => origin.coin(0, 0, z, 14, 6))],
}
