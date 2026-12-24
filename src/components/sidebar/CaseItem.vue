<script setup lang="ts">
import { computed } from 'vue'
import { useGuideText } from '@/composables/useGuideText'
import { placeIcon } from '@/content'
import { useGuideStore } from '@/stores/guide'
import type { GuideCase } from '@/types/guide'
import { allStepsOf, touches } from '@/lib/flow'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ item: GuideCase }>()
const { t, person, caseName, casePeople, stepText } = useGuideText()
const guide = useGuideStore()

const inPeople = computed(() => guide.view === 'person')
const isOpen = computed(() => props.item.id === guide.current.id && (!inPeople.value || guide.index > 0))
const about = computed(() => {
  if (isOpen.value && guide.index)
    return guide.finished
      ? t('ui.finished')
      : t('ui.stepOf', { step: guide.index, total: guide.steps.length })
  if (!inPeople.value) return casePeople(props.item)
  const all = allStepsOf(props.item)
  const done = all.filter((step) => step.by === guide.person).length
  if (done) return t('ui.place.doesSteps', { done, total: all.length })
  return all.some((step) => touches(step, guide.person)) ? t('ui.place.takesPart') : ''
})
const choiceAt = computed(() => guide.steps.findIndex((step) => step.choices))
const stateOf = (i: number) => (i < guide.index ? 'done' : i === guide.index ? 'now' : '')
const ending = (i: number) =>
  choiceAt.value >= 0 && i > choiceAt.value
    ? ` · ${stepText(guide.steps[choiceAt.value]!, `choices.${guide.choice}.name`)}`
    : ''
</script>

<template>
  <li>
    <button class="case" :class="{ open: isOpen }" :aria-expanded="isOpen" @click="guide.openCase(item.id)">
      {{ caseName(item) }}<small>{{ about }}</small>
    </button>
    <ol v-if="isOpen" class="steps">
      <li v-for="(step, i) in guide.steps" :key="step.key" :class="stateOf(i + 1)">
        <button
          class="step moves"
          :class="{ mine: inPeople && step.by === guide.person }"
          :aria-current="i + 1 === guide.index ? 'step' : undefined"
          @click="guide.goTo(i + 1)"
          @pointerenter="guide.hinted = step.by"
          @pointerleave="guide.hinted = ''"
        >
          <span class="dot"><AppIcon :path="placeIcon(guide.company, step.by)" /></span>
          <span
            >{{ i + 1 }}. {{ stepText(step, 'label')
            }}<small>{{ person(step.by) }}{{ ending(i) }}</small></span
          >
        </button>
      </li>
    </ol>
  </li>
</template>

<style scoped>
small {
  display: block;
  line-height: 1.4;
}
.case {
  width: 100%;
  padding: 6px 8px;
  line-height: 1.4;
}
.case:hover {
  background: var(--g1);
}
.case.open {
  font-weight: 600;
}
.steps {
  margin: 4px 0 12px 8px;
  animation: pop-in 0.18s ease-out;
}
.steps li {
  position: relative;
}
.step {
  display: grid;
  grid-template-columns: 24px 1fr;
  gap: 10px;
  width: 100%;
  padding: 5px 8px 7px 0;
  line-height: 1.35;
}
.dot {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border: 1.5px solid var(--line2);
  border-radius: 50%;
  background: var(--base);
  transition:
    background-color 0.2s,
    border-color 0.2s;
}
.dot :deep(.icon) {
  width: 14px;
  height: 14px;
  stroke-width: 1.9;
}
.step:hover .dot,
.done .dot {
  border-color: var(--acc);
}
.done .dot :deep(.icon) {
  stroke: var(--acc);
}
/* The line between two dots fills up when a step is done. */
.steps li:not(:last-child)::before,
.steps li:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 28px;
  bottom: -6px;
  left: 11.25px;
  width: 1.5px;
  background: var(--line2);
}
.steps li:not(:last-child)::after {
  background: var(--acc);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 0.3s ease-out;
}
.steps li.done::after {
  transform: none;
}
.now .step {
  font-weight: 600;
}
.now .dot {
  border-color: var(--acc);
  background: var(--acc);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--acc) 18%, transparent);
}
.now .dot :deep(.icon) {
  stroke: var(--onacc);
}
li:not(.now) > .mine .dot {
  background: color-mix(in srgb, var(--acc) 16%, var(--base));
}
.mine small {
  color: var(--ink);
  font-weight: 500;
}
</style>
