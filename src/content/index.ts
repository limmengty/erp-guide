import type { CompanyId, CompanyMap, GuideCase, Step } from '@/types/guide'
import { iso } from '@/map/geometry'
import asks from './asks.json'
import buildings from './buildings.json'
import { buildingIcons, personIcons } from './icons'
import maps from './maps.json'

type RawStep = Omit<Step, 'key' | 'by' | 'choices'> & { by?: string; choices?: RawStep[][] }
type RawCase = Omit<GuideCase, 'key' | 'company' | 'group' | 'steps'> & { steps: RawStep[] }

export const companies: CompanyId[] = ['trade', 'shop', 'make', 'serv']
export const groups = [
  'customers',
  'orders',
  'warehouse-and-delivery',
  'buying',
  'stock',
  'money',
  'shop-counter',
  'setup',
]
export const people = ['rep', 'ssv', 'off', 'own', 'wh', 'ssu', 'drv', 'till', 'acc', 'adm', 'cus', 'sup']
export const isOutside = (place: string) => place === 'cus' || place === 'sup'

const withKeys = (steps: RawStep[], base: string): Step[] =>
  steps.map((step, i) => {
    const key = `${base}.steps.${i}`
    return {
      ...step,
      key,
      by: step.by ?? (isOutside(step.from) ? step.to : step.from),
      choices: step.choices?.map((list, c) => withKeys(list, `${key}.choices.${c}`)),
    }
  })

const files = import.meta.glob<RawCase[]>('./flows/*/*.json', { eager: true, import: 'default' })

const allCases = Object.entries(files).flatMap(([path, list]) => {
  const [, company, group] = /flows\/(\w+)\/([\w-]+)\.json$/.exec(path) as unknown as [
    string,
    CompanyId,
    string,
  ]
  return list.map((item): GuideCase => {
    const key = `flow.${company}.${item.id}`
    return { ...item, key, company, group, steps: withKeys(item.steps, key) }
  })
})

const order = (item: GuideCase) => groups.indexOf(item.group)

export const casesOf = Object.fromEntries(
  companies.map((id) => [
    id,
    allCases.filter((item) => item.company === id).sort((a, b) => order(a) - order(b)),
  ]),
) as Record<CompanyId, GuideCase[]>

/** Roads are written as floor positions, like the places, and drawn as screen positions. */
const onScreen = (raw: unknown): CompanyMap => {
  const map = raw as CompanyMap
  const roads = Object.entries(map.roads).map(([id, road]) => [
    id,
    { ...road, line: road.line.map((point) => iso(...point)) },
  ])
  return { ...map, roads: Object.fromEntries(roads) }
}
const [trade, standard] = [onScreen(maps.trade), onScreen(maps.standard)]
export const mapOf = (company: CompanyId) => (company === 'trade' ? trade : standard)

export const buildingsOf = (company: CompanyId): Record<string, string> => buildings[company]

/** Who to ask, for each line of "asks" in the locale files. */
export const asksOf = (company: CompanyId, person: string) =>
  (asks as Partial<Record<CompanyId, Record<string, string[][]>>>)[company]?.[person] ?? []

export const placeIcon = (company: CompanyId, place: string): string =>
  (company === 'trade' ? personIcons[place] : buildingIcons[buildingsOf(company)[place] ?? '']) ?? ''
