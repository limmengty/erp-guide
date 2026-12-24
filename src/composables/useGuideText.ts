import { useI18n } from 'vue-i18n'
import { isOutside } from '@/content'
import { allStepsOf, termKey } from '@/lib/flow'
import { useGuideStore } from '@/stores/guide'
import type { GuideCase, Step } from '@/types/guide'

/** Reads content texts: people, documents, cases and steps. */
export const useGuideText = () => {
  const { t, te } = useI18n({ useScope: 'global' })
  const guide = useGuideStore()

  /** The text, or an empty string when no language has it. */
  const maybe = (key: string) => (te(key) || te(key, 'en') ? t(key) : '')
  const list = (key: string) => {
    const items: string[] = []
    for (let text = maybe(`${key}.0`); text; text = maybe(`${key}.${items.length}`)) items.push(text)
    return items
  }

  const person = (id: string, field = 'name') => maybe(`people.${guide.company}.${id}.${field}`)
  const personList = (id: string, field: string) => list(`people.${guide.company}.${id}.${field}`)
  const shortName = (id: string) => person(id, 'short') || person(id)
  const placeLabel = (id: string) => ({
    name: person(id),
    module: isOutside(id) ? t('ui.outside') : person(id, 'module'),
  })

  const doc = (name: string) => maybe(`doc.${termKey(name)}.name`) || name
  const docAbout = (name: string) => maybe(`doc.${termKey(name)}.about`)
  /** The documents a person works with. The locale file has their English names. */
  const personDocs = (id: string) => person(id, 'docs').split(', ').map(doc)
  /** A button of the ERP. */
  const action = (name: string) => maybe(`action.${termKey(name)}`) || name
  const status = (value: string | number) =>
    maybe(`status.${termKey(String(value)) || 'none'}`) || String(value)

  const caseName = (item: GuideCase) => t(`${item.key}.name`)
  /** Who takes part, in order: "Rep → Office → Owner". */
  const casePeople = (item: GuideCase) =>
    [...new Set(allStepsOf(item).map((step) => step.by))].map(shortName).join(' → ')
  const stepText = (step: Step, field: string) => maybe(`${step.key}.${field}`)

  return {
    t,
    maybe,
    list,
    person,
    personList,
    personDocs,
    shortName,
    placeLabel,
    doc,
    docAbout,
    action,
    status,
    caseName,
    casePeople,
    stepText,
  }
}
