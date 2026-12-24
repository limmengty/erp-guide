let brush: CanvasRenderingContext2D | null | undefined

/** Text width in px. Without a canvas (unit tests) it uses a safe guess. */
export const textWidth = (text: string, size: number, weight: number) => {
  if (brush === undefined)
    brush = import.meta.env.MODE === 'test' ? null : document.createElement('canvas').getContext('2d')
  if (!brush) return text.length * size * 0.56
  brush.font = `${weight} ${size}px 'Inter Variable', 'Noto Sans Khmer Variable', sans-serif`
  return brush.measureText(text).width
}
