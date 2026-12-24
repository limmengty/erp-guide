<script setup lang="ts">
import { useGuideText } from '@/composables/useGuideText'
import { placeIcon } from '@/content'
import { useGuideStore } from '@/stores/guide'
import { useLayoutStore } from '@/stores/layout'
import AppIcon from '../ui/AppIcon.vue'
import StepButtons from './StepButtons.vue'
import TryOrder from './TryOrder.vue'

const { t, person, caseName, stepText } = useGuideText()
const guide = useGuideStore()
const layout = useLayoutStore()
</script>

<template>
  <p class="count">{{ t('ui.steps', guide.steps.length) }}</p>
  <h2>{{ caseName(guide.current) }}</h2>
  <p>{{ t(`${guide.current.key}.intro`) }}</p>
  <TryOrder v-if="guide.current.id === 'over'" />
  <!-- Without the list beside the map, the panel shows the steps. -->
  <ol v-if="!layout.listShown" class="board">
    <li v-for="(step, i) in guide.steps" :key="step.key">
      <button @click="guide.goTo(i + 1)">
        <AppIcon :path="placeIcon(guide.company, step.by)" />
        <span
          >{{ i + 1 }}. {{ stepText(step, 'label') }}<small>{{ person(step.by) }}</small></span
        >
      </button>
    </li>
  </ol>
  <StepButtons />
</template>

<style scoped>
.board {
  display: grid;
  gap: 2px;
  padding-top: 8px;
  border-top: 1px solid var(--line);
}
.board button {
  display: grid;
  grid-template-columns: 24px 1fr;
  gap: 10px;
  align-items: center;
  width: 100%;
  min-height: 44px;
  padding: 4px 0;
}
.board button:hover {
  background: var(--g1);
}
.board small {
  display: block;
}
</style>
