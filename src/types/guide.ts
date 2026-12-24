export type CompanyId = 'trade' | 'shop' | 'make' | 'serv'
export type Cargo = 'order' | 'goods' | 'money'
export type Meter = string | number
export type Point = [x: number, y: number]
export type Box = [x: number, y: number, width: number, height: number]

export interface Step {
  /** Path of this step's text in the locale files. */
  key: string
  from: string
  to: string
  /** The person who does the step in the ERP. */
  by: string
  road?: string
  cargo: Cargo
  doc: string
  status?: string
  /** New meter values after this step, by meter index. */
  set?: Record<string, Meter>
  choices?: Step[][]
}

export interface GuideCase {
  id: string
  key: string
  company: CompanyId
  group: string
  meters: Meter[]
  /** The first meter is stock: show cartons beside the warehouse. */
  pile?: boolean
  /** Meters drawn as a bar, not as one cell per unit. */
  bars?: number[]
  quiz?: { answer: number; step: number }
  steps: Step[]
}

export interface CompanyMap {
  places: Record<string, Point>
  roads: Record<string, { ends: [string, string]; line: Point[] }>
  /** Roads shown only when a case uses them. */
  quiet: string[]
  full: Box
  slabs: { area: Box; tone: string }[]
  labels: { road: string; text: string; at: Point }[]
}
