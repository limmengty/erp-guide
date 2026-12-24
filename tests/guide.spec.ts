import { createPinia, type Pinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp, type App } from 'vue'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { routes } from '@/router'
import { useGuideStore } from '@/stores/guide'

let router: Router
let app: App
let pinia: Pinia
const start = async (path = '/') => {
  router = createRouter({ history: createMemoryHistory(), routes })
  pinia = createPinia()
  app = createApp({ render: () => null })
    .use(pinia)
    .use(router)
  await router.push(path)
  return app.runWithContext(() => useGuideStore(pinia))
}

describe('guide store', () => {
  let guide: ReturnType<typeof useGuideStore>
  beforeEach(async () => {
    guide = await start()
  })

  it('starts with the normal order', () => {
    expect([guide.view, guide.company, guide.current.id, guide.index]).toEqual(['case', 'trade', 'order', 0])
  })

  it('walks through a case, to the end and back to the start', async () => {
    await guide.goTo(5)
    expect([guide.before[0], guide.after[0]]).toEqual([40, 30])
    await guide.goTo(9)
    expect(guide.finished).toBe(true)
    await guide.goTo(10)
    expect(guide.index).toBe(0)
  })

  it('changes the steps with the ending', async () => {
    await router.push('/trade/cases/over/2')
    expect(guide.steps).toHaveLength(3)
    await guide.choose(1)
    expect([guide.steps.length, guide.index]).toEqual([4, 2])
  })

  it('opens a place at its first step, in a case that has it', async () => {
    await guide.openPlace('wh')
    expect([guide.place, guide.index]).toEqual(['wh', 3])
    await guide.openPlace('till')
    expect(guide.placeSteps).toContain(guide.index)
    await guide.closePlace()
    expect([guide.place, guide.index]).toEqual(['', 0])
  })

  it('starts a person with a case of that person', async () => {
    await guide.openPerson('till')
    await guide.goTo(1)
    expect(guide.personCases).toContain(guide.current)
    expect([guide.view, guide.person, guide.index]).toEqual(['person', 'till', 1])
  })

  it('falls back when the address is wrong', async () => {
    guide = await start('/trade/cases/unknown/99?place=nowhere&choice=7')
    expect([guide.current.id, guide.place, guide.choice]).toEqual([guide.cases[0]!.id, '', 0])
    await router.push('/people/nobody')
    expect(guide.person).toBe('rep')
  })
})
