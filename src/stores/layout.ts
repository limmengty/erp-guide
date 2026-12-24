import { useMediaQuery, useStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

/** Where the list of cases and people is: beside the map, behind a slim bar, or a picker on a phone. */
export const useLayoutStore = defineStore('layout', () => {
  const wide = useMediaQuery('(min-width: 1181px)')
  const phone = useMediaQuery('(max-width: 560px)')
  /** The choice on a wide screen. Smaller screens always start with the slim bar. */
  const pinned = useStorage('erp-guide:sidebar', true)
  /** The list slides over the page. */
  const drawer = ref(false)
  const listShown = computed(() => wide.value && pinned.value)

  const show = () => (wide.value ? (pinned.value = true) : (drawer.value = true))
  const hide = () => (drawer.value ? (drawer.value = false) : (pinned.value = false))
  const toggle = () => (listShown.value || drawer.value ? hide() : show())

  watch([listShown, phone], () => (drawer.value = false))

  return { phone, drawer, listShown, show, hide, toggle }
})
