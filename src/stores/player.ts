import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useGuideStore } from './guide'

const PLACE_MS = 3600

/** Plays the steps one after the other. Any other navigation stops it. */
export const usePlayerStore = defineStore('player', () => {
  const guide = useGuideStore()
  const { t } = useI18n({ useScope: 'global' })
  const mode = ref<'' | 'case' | 'place'>('')
  const duration = ref(0)
  const playing = computed(() => mode.value !== '')
  let timer = 0
  let own = false

  const stop = () => {
    window.clearTimeout(timer)
    mode.value = ''
  }

  const move = async (action: () => unknown) => {
    own = true
    await action()
    own = false
  }

  /** Time to watch the movement and read the text. Khmer has no spaces, so length counts, not words. */
  const readingTime = () =>
    guide.step ? 1500 + Math.max(2600, (t(`${guide.step.key}.lead`).length + 24) * 55) : 0

  const next = () => {
    duration.value = mode.value === 'place' ? PLACE_MS : readingTime()
    timer = window.setTimeout(async () => {
      if (mode.value === 'place') {
        const following = guide.placeSteps.find((i) => i > guide.index)
        if (!following) return stop()
        await move(() => guide.goTo(following, { place: guide.place }))
      } else {
        const last = guide.index >= guide.steps.length
        await move(() => guide.goTo(guide.index + 1))
        if (last) return stop()
      }
      next()
    }, duration.value)
  }

  const playCase = async () => {
    if (playing.value) return stop()
    if (!guide.index || guide.finished) await move(() => guide.goTo(1))
    mode.value = 'case'
    next()
  }

  const playPlace = async () => {
    if (playing.value) return stop()
    const { placeSteps, index, place } = guide
    if (index >= (placeSteps.at(-1) ?? 0)) await move(() => guide.goTo(placeSteps[0] ?? 0, { place }))
    guide.replay()
    mode.value = 'place'
    next()
  }

  /** Open a place and play its steps in this case. */
  const openPlace = async (id: string, caseId?: string) => {
    stop()
    await move(() => guide.openPlace(id, caseId))
    if (!guide.index) return
    mode.value = 'place'
    next()
  }

  useRouter().afterEach(() => {
    if (!own) stop()
  })

  return { mode, duration, playing, stop, playCase, playPlace, openPlace }
})
