<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useGuideStore } from '@/stores/guide'
import CasePanel from './CasePanel.vue'
import EndPanel from './EndPanel.vue'
import PersonPanel from './PersonPanel.vue'
import PlacePanel from './PlacePanel.vue'
import RightsPanel from './RightsPanel.vue'
import StepPanel from './StepPanel.vue'

const guide = useGuideStore()
const panel = useTemplateRef('panel')

const screen = computed(() => {
  const { view, place, person, doc, current, index, finished } = guide
  if (view === 'rights') return { is: RightsPanel, key: `rights/${doc}` }
  if (view === 'person' && !index) return { is: PersonPanel, key: `person/${person}` }
  if (place) return { is: PlacePanel, key: `place/${place}/${current.key}` }
  if (finished) return { is: EndPanel, key: `end/${current.key}` }
  if (index) return { is: StepPanel, key: `step/${current.key}` }
  return { is: CasePanel, key: `case/${current.key}` }
})
const back = ref(false)
watch(
  () => guide.index,
  (now, old) => (back.value = now < old),
  { flush: 'sync' },
)
watch(
  () => [screen.value.key, guide.place ? 0 : guide.index],
  () => panel.value?.scrollTo({ top: 0 }),
)
</script>

<template>
  <aside ref="panel" class="card panel scroll" :class="{ back }" aria-live="polite">
    <div :key="screen.key" class="screen"><component :is="screen.is" /></div>
  </aside>
</template>

<style>
.panel {
  padding: 24px 12px 0 20px;
  overflow-y: auto;
}
.panel .screen {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 100%;
}
.panel .foot {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: flex;
  gap: 8px;
  margin-top: auto;
  padding: 14px 0 20px;
  background: var(--base);
}
.panel .facts {
  border-top: 1px solid var(--line);
}
.panel .facts > div {
  display: grid;
  grid-template-columns: 92px 1fr;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px solid var(--line);
}
.panel .facts dt {
  color: var(--dim);
}
.panel .facts small {
  display: block;
  font-size: var(--text-s);
}
.panel .lines li {
  padding: 5px 0;
}
.panel .dots li {
  position: relative;
  padding-left: 16px;
}
.panel .dots li::before {
  content: '';
  position: absolute;
  top: calc(5px + 0.75em - 2px);
  left: 3px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--line2);
}

/* New content slides in, one line after the other. A new step comes from the side you go to. */
@media (prefers-reduced-motion: no-preference) {
  .panel .screen > :not(.foot, .content) {
    animation: slide-up 0.24s var(--ease) backwards;
  }
  .panel .screen > :nth-child(2) {
    animation-delay: 28ms;
  }
  .panel .screen > :nth-child(3) {
    animation-delay: 56ms;
  }
  .panel .screen > :nth-child(4) {
    animation-delay: 84ms;
  }
  .panel .screen > :nth-child(n + 5) {
    animation-delay: 112ms;
  }
  .panel .content > * {
    animation: slide-side 0.24s var(--ease) backwards;
  }
  .panel .content > :nth-child(2) {
    animation-delay: 22ms;
  }
  .panel .content > :nth-child(3) {
    animation-delay: 44ms;
  }
  .panel .content > :nth-child(n + 4) {
    animation-delay: 66ms;
  }
  .panel.back .content > * {
    --from: -14px;
  }
}
@keyframes slide-up {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}
@keyframes slide-side {
  from {
    opacity: 0;
    transform: translateX(var(--from, 14px));
  }
}

@media (max-width: 900px) {
  .panel {
    padding: 20px 24px 0;
  }
}
@media (max-width: 560px) {
  .panel {
    scrollbar-gutter: auto;
    padding: 18px 16px 0;
    overflow: visible;
  }
  .panel .foot {
    margin-inline: -16px;
    padding: 10px 16px 14px;
    border-top: 1px solid var(--line);
    border-radius: 0 0 var(--round-l) var(--round-l);
  }
}
</style>
