import { createI18n } from 'vue-i18n'

export const locales = { en: 'English', km: 'ខ្មែរ' } as const
export type Locale = keyof typeof locales

type Messages = { [key: string]: string | string[] | Messages }
const files = import.meta.glob<Messages>('../locales/*/**/*.json', { import: 'default' })

const merge = (target: Messages, source: Messages): Messages => {
  for (const [key, value] of Object.entries(source)) {
    const old = target[key]
    const nested = old && typeof old === 'object' && !Array.isArray(old)
    target[key] = nested ? merge(old as Messages, value as Messages) : value
  }
  return target
}

// A text without a translation is shown in English.
export const i18n = createI18n<false>({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  missingWarn: false,
  fallbackWarn: false,
  messages: {},
})

const loaded = new Set<Locale>()

export const loadLocale = async (locale: Locale) => {
  if (loaded.has(locale)) return
  const parts = await Promise.all(
    Object.entries(files)
      .filter(([path]) => path.startsWith(`../locales/${locale}/`))
      .map(([, load]) => load()),
  )
  i18n.global.setLocaleMessage(locale, parts.reduce(merge, {} as Messages))
  loaded.add(locale)
}

export const setLocale = async (locale: Locale) => {
  await loadLocale(locale)
  i18n.global.locale.value = locale
  document.documentElement.lang = locale
}
