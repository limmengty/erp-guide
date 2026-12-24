import { useColorMode, useStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { setLocale, type Locale } from '@/i18n'

export type Theme = 'dark' | 'light' | 'auto'

export const useSettingsStore = defineStore('settings', () => {
  const { store: theme } = useColorMode({
    attribute: 'data-theme',
    storageKey: 'erp-guide:theme',
    initialValue: 'dark',
  })
  const locale = useStorage<Locale>('erp-guide:locale', 'en')
  /** Counts up when new text is on screen, so the map can measure its labels again. */
  const textVersion = ref(0)

  watch(
    locale,
    async (value) => {
      await setLocale(value)
      await document.fonts?.ready
      textVersion.value++
    },
    { immediate: true },
  )

  return { theme, locale, textVersion }
})
