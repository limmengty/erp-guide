import type { Box, Point } from '@/types/guide'

/** Floor position (and height) to screen position. */
export const iso = (x: number, y: number, z = 0): Point => [(x - y) * 0.8227, (x + y) * 0.475 - z * 0.95]

export const lengthOf = (line: Point[]) =>
  line.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1]) : 0), 0)

export const pointAt = (line: Point[], distance: number): Point => {
  let left = Math.max(0, distance)
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!]
    const size = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (left <= size && size > 0)
      return [a[0] + ((b[0] - a[0]) * left) / size, a[1] + ((b[1] - a[1]) * left) / size]
    left -= size
  }
  return [...line[line.length - 1]!] as Point
}

export const pathOf = (line: Point[]) => `M${line.map((p) => p.join(' ')).join('L')}`

/** The area two boxes share. */
export const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) *
  Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]))

export const around = ([x, y]: Point, width: number, height = width): Box => [
  x - width / 2,
  y - height / 2,
  width,
  height,
]

/** The smallest box with this shape that holds all points. */
export const fitBox = (points: Point[], aspect: number, minWidth = 0): Box => {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const [left, top] = [Math.min(...xs), Math.min(...ys)]
  const [w, h] = [Math.max(...xs) - left, Math.max(...ys) - top]
  const width = Math.max(w, h * aspect, minWidth)
  const height = width / aspect
  return [left - (width - w) / 2, top - (height - h) / 2, width, height]
}

/** Zoom out a little, travel, zoom in (van Wijk and Nuij, 2003). */
export const flight = (from: Box, to: Box) => {
  const center = (b: Box): Point => [b[0] + b[2] / 2, b[1] + b[3] / 2]
  const [[x0, y0], [x1, y1], w0, w1] = [center(from), center(to), from[2], to[2]]
  const [dx, dy, aspect, curve] = [x1 - x0, y1 - y0, to[3] / to[2], 1.1]
  const distance = Math.hypot(dx, dy)
  let size: number
  let step: (t: number) => [travelled: number, width: number]
  if (distance < 1) {
    const ratio = Math.log(w1 / w0)
    size = Math.abs(ratio) / curve
    step = (t) => [t, w0 * Math.exp(ratio * t)]
  } else {
    const c2 = curve ** 2
    const root = (sign: number, w: number) =>
      (w1 ** 2 - w0 ** 2 + sign * c2 ** 2 * distance ** 2) / (2 * w * c2 * distance)
    const log = (v: number) => Math.log(Math.sqrt(v * v + 1) - v)
    const [r0, r1] = [log(root(1, w0)), log(root(-1, w1))]
    size = Math.abs(r1 - r0) / curve
    step = (t) => {
      const s = (r1 - r0) * t + r0
      return [
        (w0 / (c2 * distance)) * (Math.cosh(r0) * Math.tanh(s) - Math.sinh(r0)),
        (w0 * Math.cosh(r0)) / Math.cosh(s),
      ]
    }
  }
  return {
    seconds: Math.max(0.32, Math.min(1.05, 0.34 + size * 0.6)),
    at: (t: number): Box => {
      if (t >= 1) return to
      const [u, w] = step(t)
      return [x0 + dx * u - w / 2, y0 + dy * u - (w * aspect) / 2, w, w * aspect]
    },
  }
}
