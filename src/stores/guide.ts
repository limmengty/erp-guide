import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useRoute, useRouter, type LocationQueryRaw, type RouteParamsRaw } from 'vue-router'
import { buildingsOf, casesOf, people } from '@/content'
import { hasPlace, metersAfter, stepsOf, touches } from '@/lib/flow'
import type { CompanyId } from '@/types/guide'

export type View = 'case' | 'person' | 'rights'

interface Target {
  view?: View
  company?: CompanyId
  caseId?: string
  step?: number
  person?: string
  place?: string
  choice?: number
  doc?: string
}

const text = (value: unknown) => (typeof value === 'string' ? value : '')

/** What is on screen. Everything is read from the address, so links and the Back button work. */
export const useGuideStore = defineStore('guide', () => {
  const route = useRoute()
  const router = useRouter()

  const view = computed(() => (route.name as View | undefined) ?? 'case')
  const company = computed(() => (text(route.params.company) || 'trade') as CompanyId)
  const cases = computed(() => casesOf[company.value])
  const person = computed(() => {
    const id = text(route.params.person)
    return people.includes(id) ? id : people[0]!
  })
  const doc = computed(() => text(route.params.doc))
  const current = computed(
    () => cases.value.find((item) => item.id === route.params.caseId) ?? cases.value[0]!,
  )
  const choice = computed(() => {
    const count = current.value.steps.find((step) => step.choices)?.choices?.length ?? 1
    return Math.min(Number(route.query.choice) || 0, count - 1)
  })
  const personCases = computed(() => cases.value.filter((item) => hasPlace(item, person.value)))
  const steps = computed(() => stepsOf(current.value, choice.value))
  /** 0 = start, 1 to n = a step, n + 1 = finished. */
  const index = computed(() => {
    if (view.value === 'rights' || (view.value === 'person' && !route.params.caseId)) return 0
    return Math.min(Number(route.params.step) || 0, steps.value.length + 1)
  })
  const step = computed(() => steps.value[index.value - 1] ?? null)
  const finished = computed(() => index.value > steps.value.length)
  const place = computed(() => {
    const id = text(route.query.place)
    return view.value === 'case' && buildingsOf(company.value)[id] ? id : ''
  })
  /** The place the map highlights: the open place, or the person of the People view. */
  const focus = computed(() => place.value || (view.value === 'person' && !index.value ? person.value : ''))
  const placeSteps = computed(() =>
    steps.value.flatMap((item, i) => (touches(item, place.value) ? [i + 1] : [])),
  )

  const before = computed(() => metersAfter(current.value, steps.value, index.value - 1))
  const after = computed(() => metersAfter(current.value, steps.value, index.value))
  /** False while the cargo is still on its way: the numbers change when it arrives. */
  const arrived = ref(true)
  /** A place to mark on the map while the pointer is on its step in the list. */
  const hinted = ref('')
  const replays = ref(0)

  const open = (target: Target, replace = false) => {
    const next = {
      view: view.value,
      company: company.value,
      caseId: current.value.id,
      step: index.value,
      person: person.value,
      place: '',
      choice: 0,
      doc: '',
      ...target,
    }
    const params: RouteParamsRaw =
      next.view === 'rights'
        ? { doc: next.doc }
        : next.view === 'person'
          ? { person: next.person, ...(next.step ? { caseId: next.caseId, step: next.step } : {}) }
          : { company: next.company, caseId: next.caseId, ...(next.step ? { step: next.step } : {}) }
    const query: LocationQueryRaw = {
      ...(next.choice ? { choice: next.choice } : {}),
      ...(next.place && next.view === 'case' ? { place: next.place } : {}),
    }
    return router[replace ? 'replace' : 'push']({ name: next.view, params, query })
  }

  const goTo = (step: number, keep: Target = {}) => {
    // From the page of a person, the first step is in the first case of that person.
    if (view.value === 'person' && !index.value)
      return step > 0 ? open({ caseId: personCases.value[0]!.id, step: 1 }) : undefined
    return open({
      step: step > steps.value.length + 1 ? 0 : Math.max(0, step),
      choice: choice.value,
      ...keep,
    })
  }
  const openCase = (caseId: string) =>
    open(view.value === 'person' ? { caseId, step: 1 } : { view: 'case', caseId, step: 0 })
  const openCompany = (id: CompanyId) =>
    open({ view: 'case', company: id, caseId: casesOf[id][0]!.id, step: 0 })
  const openPerson = (id: string) =>
    open({ view: 'person', company: 'trade', person: people.includes(id) ? id : 'wh', step: 0 })
  const nextPerson = () => openPerson(people[(people.indexOf(person.value) + 1) % people.length]!)
  const openView = (next: View) =>
    next === 'person' ? openPerson(person.value) : open({ view: next, step: 0 })
  const openPlace = (id: string, caseId = current.value.id) => {
    const wanted = cases.value.find((item) => item.id === caseId)!
    const item = hasPlace(wanted, id) ? wanted : (cases.value.find((other) => hasPlace(other, id)) ?? wanted)
    const kept = item.id === current.value.id ? choice.value : 0
    const first = stepsOf(item, kept).findIndex((s) => touches(s, id)) + 1
    return open({ view: 'case', caseId: item.id, place: id, step: first, choice: kept })
  }
  const closePlace = () => open({ step: 0 })
  const choose = (option: number) => goTo(index.value, { choice: option })
  const replay = () => replays.value++

  return {
    view,
    company,
    cases,
    personCases,
    person,
    doc,
    current,
    choice,
    steps,
    index,
    step,
    finished,
    place,
    focus,
    placeSteps,
    before,
    after,
    arrived,
    hinted,
    replays,
    open,
    goTo,
    openCase,
    openCompany,
    openPerson,
    nextPerson,
    openView,
    openPlace,
    closePlace,
    choose,
    replay,
  }
})
