import type { GuideCase, Meter, Step } from '@/types/guide'

/** The steps in order, with the steps of the chosen ending put in place. */
export const stepsOf = (item: GuideCase, choice = 0): Step[] =>
  item.steps.flatMap((step) => [step, ...(step.choices?.[choice] ?? [])])

/** Every step, with the steps of every ending. */
export const allStepsOf = (item: GuideCase): Step[] =>
  item.steps.flatMap((step) => [step, ...(step.choices?.flat() ?? [])])

export const touches = (step: Step, place: string) => step.from === place || step.to === place

export const hasPlace = (item: GuideCase, place: string) =>
  allStepsOf(item).some((step) => touches(step, place))

/** Meter values after the first `count` steps. */
export const metersAfter = (item: GuideCase, steps: Step[], count: number): Meter[] => {
  const values = [...item.meters]
  for (const step of steps.slice(0, Math.max(0, count)))
    for (const [i, value] of Object.entries(step.set ?? {})) values[Number(i)] = value
  return values
}

export const isNumber = (value: Meter) => /^\$?-?[\d,.]+$/.test(String(value))
export const isCash = (value: Meter) => String(value).startsWith('$')
export const toNumber = (value: Meter) => Number(String(value).replace(/[$,]/g, '')) || 0

/** The key of an ERP term, such as "Sales Order", in the locale files. */
export const termKey = (term: string) =>
  term
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
