<script setup lang="ts">
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui'
import { computed, onBeforeUnmount, ref, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useGuideStore } from '@/stores/guide'

const PRICE = 13.2
const LIMIT = 1000

const { t } = useI18n()
const guide = useGuideStore()
const value = ref([100])
const total = computed(() => value.value[0]! * PRICE)
const over = computed(() => total.value > LIMIT)
const amount = computed(() => `$${total.value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`)

watchEffect(() => (guide.hinted = over.value ? 'own' : 'off'))
onBeforeUnmount(() => (guide.hinted = ''))
</script>

<template>
  <div class="try">
    <p class="label">
      <span>{{ t('ui.try.label') }}</span><b>{{ value[0] }}</b>
    </p>
    <SliderRoot v-model="value" class="slider" :min="10" :max="150" :step="5">
      <SliderTrack class="track"><SliderRange class="range" /></SliderTrack>
      <SliderThumb class="thumb" :aria-label="t('ui.try.label')" />
    </SliderRoot>
    <p role="status">{{ t(over ? 'ui.try.over' : 'ui.try.inside', { amount }) }}</p>
  </div>
</template>

<style scoped>
.try {
  padding-top: 14px;
  border-top: 1px solid var(--line);
}
.label {
  display: flex;
  justify-content: space-between;
}
.slider {
  position: relative;
  display: flex;
  align-items: center;
  height: 36px;
  touch-action: none;
}
.track {
  position: relative;
  flex: 1;
  height: 4px;
  border-radius: var(--round-xs);
  background: var(--line);
}
.range {
  position: absolute;
  height: 100%;
  border-radius: var(--round-xs);
  background: var(--acc);
}
.thumb {
  display: block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--acc);
  cursor: grab;
}
</style>
