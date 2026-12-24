import { h, type FunctionalComponent } from 'vue'
import type { Shape } from '@/map/art'

export const MapShapes: FunctionalComponent<{ shapes: Shape[] }> = ({ shapes }) =>
  shapes.map((shape) => h(shape.tag, { class: shape.class, ...shape.attrs }))
MapShapes.props = ['shapes']
