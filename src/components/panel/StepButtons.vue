<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useGuideStore } from '@/stores/guide'

const { t } = useI18n()
const guide = useGuideStore()
const next = computed(() => {
  if (!guide.index) return t('ui.start')
  if (guide.finished) return t('ui.close')
  return t(guide.index === guide.steps.length ? 'ui.finish' : 'ui.next')
})
</script>

<template>
  <div class="foot">
    <button class="button" :disabled="!guide.index" data-test="back" @click="guide.goTo(guide.index - 1)">
      {{ t('ui.back') }}
    </button>
    <button class="button main" data-test="next" @click="guide.goTo(guide.index + 1)">{{ next }}</button>
  </div>
</template>
