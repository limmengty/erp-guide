<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGuideText } from '@/composables/useGuideText'
import { useGuideStore } from '@/stores/guide'
import StepButtons from './StepButtons.vue'

const { t, list, status, caseName } = useGuideText()
const guide = useGuideStore()
const guess = ref(-1)
const item = computed(() => guide.current)
const names = computed(() => list(`${item.value.key}.meters`))
const answers = computed(() => list(`${item.value.key}.answers`))
const next = computed(() => {
  const all = guide.view === 'person' ? guide.personCases : guide.cases
  return all[all.indexOf(item.value) + 1]
})
</script>

<template>
  <p class="count">{{ t('ui.finished') }}</p>
  <h2>{{ t('ui.changed') }}</h2>
  <dl class="facts">
    <div v-for="(name, i) in names" :key="name">
      <dt>{{ name }}</dt>
      <dd v-if="item.meters[i] !== guide.after[i]">
        <span class="dim">{{ status(item.meters[i]!) }} →</span> {{ status(guide.after[i]!) }}
      </dd>
      <dd v-else>
        {{ status(guide.after[i]!) }} <span class="dim">{{ t('ui.noChange') }}</span>
      </dd>
    </div>
  </dl>
  <div v-if="item.quiz" class="quiz">
    <h3>{{ t('ui.quiz.title') }}</h3>
    <p>{{ t(`${item.key}.question`) }}</p>
    <button
      v-for="(answer, i) in answers"
      :key="answer"
      class="answer"
      :class="{ right: guess >= 0 && i === item.quiz.answer, wrong: guess === i && i !== item.quiz.answer }"
      @click="guess = i"
    >
      {{ answer }}<template v-if="guess >= 0 && i === item.quiz.answer"> ✓</template>
    </button>
    <template v-if="guess >= 0">
      <p role="status">
        {{ t(guess === item.quiz.answer ? 'ui.quiz.right' : 'ui.quiz.wrong', { step: item.quiz.step }) }}
      </p>
      <button class="link" @click="guide.goTo(item.quiz.step)">
        {{ t('ui.quiz.show', { step: item.quiz.step }) }}
      </button>
    </template>
  </div>
  <div v-if="next">
    <h3>{{ t('ui.nextCase') }}</h3>
    <button class="link next" @click="guide.openCase(next.id)">{{ caseName(next) }}</button>
  </div>
  <StepButtons />
</template>

<style scoped>
.facts > div {
  grid-template-columns: 1fr auto;
}
.quiz {
  display: grid;
  gap: 8px;
}
.answer {
  min-height: 40px;
  padding: 9px 12px;
  border: 1px solid var(--line);
}
.answer:hover {
  background: var(--g1);
}
.right {
  border: 2px solid var(--acc);
  font-weight: 500;
  animation: right 0.3s ease-out;
}
.wrong {
  color: var(--dim);
  text-decoration: line-through;
}
.next {
  padding: 6px 0;
}
@keyframes right {
  from {
    transform: scale(0.97);
    background: var(--g2);
  }
}
</style>
