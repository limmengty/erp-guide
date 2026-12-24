import { describe, expect, it } from 'vitest'
import { buildingsOf, casesOf, companies, mapOf, placeIcon } from '@/content'
import asks from '@/content/asks.json'
import rights from '@/content/rights.json'
import { allStepsOf, termKey } from '@/lib/flow'

type Tree = { [key: string]: Tree | string }
const load = (files: Record<string, Tree>) => {
  const keys = new Map<string, string>()
  const walk = (node: Tree | string, path: string) => {
    if (typeof node === 'string') keys.set(path, node)
    else for (const [key, value] of Object.entries(node)) walk(value, path ? `${path}.${key}` : key)
  }
  for (const file of Object.values(files)) walk(file, '')
  return keys
}
const en = load(import.meta.glob<Tree>('../src/locales/en/**/*.json', { eager: true, import: 'default' }))
const km = load(import.meta.glob<Tree>('../src/locales/km/**/*.json', { eager: true, import: 'default' }))
const cases = companies.flatMap((id) => casesOf[id])

describe('content', () => {
  it('has all 58 cases, each id once per company', () => {
    expect(cases).toHaveLength(58)
    expect(new Set(cases.map((item) => item.key)).size).toBe(58)
  })

  it('has a name, an intro, meter names and full step texts', () => {
    const missing: string[] = []
    const need = (key: string) => en.has(key) || missing.push(key)
    for (const item of cases) {
      for (const field of ['name', 'intro']) need(`${item.key}.${field}`)
      item.meters.forEach((_, i) => need(`${item.key}.meters.${i}`))
      if (item.quiz)
        for (const field of ['question', `answers.${item.quiz.answer}`]) need(`${item.key}.${field}`)
      for (const step of allStepsOf(item)) {
        for (const field of ['label', 'lead', 'how']) need(`${step.key}.${field}`)
        step.choices?.forEach((_, i) => need(`${step.key}.choices.${i}.name`))
      }
    }
    expect(missing).toEqual([])
  })

  it('uses only places and roads that are on the map', () => {
    const wrong: string[] = []
    for (const item of cases) {
      const { roads, places } = mapOf(item.company)
      const buildings = buildingsOf(item.company)
      for (const { from, to, by, road, key } of allStepsOf(item)) {
        for (const id of [from, to, by])
          if (
            !places[id] ||
            !buildings[id] ||
            !placeIcon(item.company, id) ||
            !en.has(`people.${item.company}.${id}.name`)
          )
            wrong.push(`${key}: ${id}`)
        const ends = road ? roads[road]?.ends : undefined
        if (from !== to && !(ends?.includes(from) && ends.includes(to))) wrong.push(`${key}: road ${road}`)
      }
    }
    expect(wrong).toEqual([])
  })

  it('links every approval button to a case, with one right per person', () => {
    for (const { case: id } of rights.approvals)
      expect(casesOf.trade.some((item) => item.id === id)).toBe(true)
    for (const { docs } of rights.groups)
      for (const levels of Object.values(docs)) expect(levels).toHaveLength(rights.people.length)
  })

  it('names who to ask for every line, on the map of that company', () => {
    const wrong: string[] = []
    for (const company of companies)
      for (const id of Object.keys(buildingsOf(company))) {
        const lines = [...en.keys()].filter((key) => key.startsWith(`people.${company}.${id}.asks.`))
        const who = (asks as Record<string, Record<string, string[][]>>)[company]?.[id] ?? []
        if (who.length !== lines.length || who.flat().some((other) => !buildingsOf(company)[other]))
          wrong.push(`${company}.${id}`)
      }
    expect(wrong).toEqual([])
  })

  it('has Khmer for every text, document, status and approval button', () => {
    const names = [...en.keys()].filter((key) => !key.endsWith('.docs'))
    const steps = cases.flatMap(allStepsOf)
    const docs = [...steps.map((step) => step.doc), ...rights.groups.flatMap(({ docs }) => Object.keys(docs))]
    const terms = [
      ...docs.filter((name) => name !== 'BOM').map((name) => `doc.${termKey(name)}.name`),
      ...steps.flatMap(({ status }) => (status ? [`status.${termKey(status)}`] : [])),
      ...rights.approvals.map(({ action }) => `action.${termKey(action)}`),
    ]
    expect([...new Set([...names, ...terms])].filter((key) => !km.has(key))).toEqual([])
  })

  it('translates only texts that exist, and keeps their variables', () => {
    const variables = (text = '') => [...new Set(text.match(/\{\w+\}/g))].sort().join()
    // Names of documents and statuses are English terms of the ERP, so they have no English entry.
    const own = [...km.keys()].filter((key) => !/^(status\.|action\.|doc\.\w+\.name$)/.test(key))
    expect(own.filter((key) => !en.has(key))).toEqual([])
    expect(own.filter((key) => variables(km.get(key)) !== variables(en.get(key)))).toEqual([])
  })
})
