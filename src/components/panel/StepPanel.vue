<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGuideText } from '@/composables/useGuideText'
import { isOutside } from '@/content'
import { useGuideStore } from '@/stores/guide'
import { usePlayerStore } from '@/stores/player'
import FoldSection from '../ui/FoldSection.vue'
import SegmentedControl from '../ui/SegmentedControl.vue'
import StepButtons from './StepButtons.vue'

const { t, person, doc, docAbout, status, stepText } = useGuideText()
const guide = useGuideStore()
const player = usePlayerStore()
const step = computed(() => guide.step!)
const other = computed(() => (step.value.by === step.value.from ? step.value.to : step.value.from))
const title = computed(() => stepText(step.value, 'title'))
const endings = computed(() =>
  (step.value.choices ?? []).map((_, i) => ({
    value: String(i),
    name: stepText(step.value, `choices.${i}.name`),
  })),
)
const ending = computed({ get: () => String(guide.choice), set: (value) => guide.choose(Number(value)) })
const how = ref(false)
</script>

<template>
  <p class="count">{{ t('ui.stepOf', { step: guide.index, total: guide.steps.length }) }}</p>
  <div
    class="bar"
    :class="{ playing: player.playing }"
    :style="{ '--time': `${player.duration}ms` }"
    aria-hidden="true"
  >
    <i v-for="i in guide.steps.length" :key="i" :class="{ done: i <= guide.index, now: i === guide.index }" />
  </div>
  <div :key="step.key" class="content">
    <h2>{{ stepText(step, 'label') }}</h2>
    <p class="lead">{{ title && `${title}${t('ui.fullStop')} ` }}{{ stepText(step, 'lead') }}</p>
    <ul class="way">
      <li class="giver">
        {{ person(step.by) }}<small>{{ t(isOutside(step.from) ? 'ui.records' : 'ui.doesStep') }}</small>
      </li>
      <li v-if="step.from !== step.to">
        {{ person(other) }}<small>{{ t('ui.otherSide') }}</small>
      </li>
    </ul>
    <dl class="facts">
      <div>
        <dt>{{ t('ui.document') }}</dt>
        <dd>
          {{ doc(step.doc) }}<small>{{ docAbout(step.doc) }}</small>
        </dd>
      </div>
      <div v-if="step.status">
        <dt>{{ t('ui.status') }}</dt>
        <dd>{{ status(step.status) }}</dd>
      </div>
    </dl>
    <SegmentedControl v-if="endings.length" v-model="ending" :options="endings" :label="t('ui.ending')" />
    <FoldSection v-else v-model="how" :title="t('ui.how')">
      <p class="how">{{ stepText(step, 'how') }}</p>
      <p v-if="stepText(step, 'more')">{{ stepText(step, 'more') }}</p>
      <p v-if="stepText(step, 'note')" class="note">{{ stepText(step, 'note') }}</p>
    </FoldSection>
  </div>
  <StepButtons />
</template>

<style scoped>
small {
  display: block;
  font-size: var(--text-s);
}
.content {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.lead {
  font-size: var(--text-l);
}
.bar {
  display: flex;
  gap: 3px;
  margin-top: -6px;
}
.bar i {
  position: relative;
  flex: 1;
  height: 3px;
  overflow: hidden;
  border-radius: var(--round-xs);
  background: var(--line);
}
.bar .done::after {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--acc);
  transform-origin: left;
}
.bar .now::after {
  animation: fill 0.3s ease-out;
}
.bar.playing .now::after {
  animation: fill var(--time) linear;
}
@keyframes fill {
  from {
    transform: scaleX(0);
  }
}
.way {
  display: grid;
  gap: 12px;
}
.way li {
  position: relative;
  padding-left: 26px;
  line-height: 1.4;
}
.way li::before {
  content: '';
  position: absolute;
  z-index: 1;
  top: 4px;
  left: 2px;
  width: 12px;
  height: 12px;
  border: 2px solid var(--acc);
  border-radius: var(--round-xs);
  background: var(--base);
}
.way .giver::before {
  background: var(--acc);
}
.way li + li::after {
  content: '';
  position: absolute;
  bottom: calc(100% - 4px);
  left: 7px;
  height: 36px;
  border-left: 2px solid var(--line2);
}
.how {
  font-weight: 500;
}
.fold p + p {
  margin-top: 10px;
}
</style>
