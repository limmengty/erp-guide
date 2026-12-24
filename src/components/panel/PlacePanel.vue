<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useGuideText } from '@/composables/useGuideText'
import { hasPlace } from '@/lib/flow'
import { useGuideStore } from '@/stores/guide'
import { usePlayerStore } from '@/stores/player'
import FoldSection from '../ui/FoldSection.vue'
import AskList from './AskList.vue'
import PersonHeader from './PersonHeader.vue'

const { t, person, personList, personDocs, doc, caseName, stepText } = useGuideText()
const guide = useGuideStore()
const player = usePlayerStore()
const asks = computed(() => personList(guide.place, 'asks'))
const others = computed(() =>
  guide.cases.filter((item) => item !== guide.current && hasPlace(item, guide.place)),
)

// One highlight glides from step to step.
const parts = useTemplateRef('parts')
const mark = ref({ top: '0px', height: '0px' })
watch(
  () => [guide.index, guide.place, guide.current.key],
  async () => {
    await nextTick()
    const now = parts.value?.querySelector<HTMLElement>('[aria-current]')
    if (now) mark.value = { top: `${now.offsetTop}px`, height: `${now.offsetHeight}px` }
  },
  { immediate: true },
)
</script>

<template>
  <PersonHeader :id="guide.place" />
  <p>{{ person(guide.place, 'who') }}{{ t('ui.fullStop') }}</p>
  <div v-if="guide.placeSteps.length">
    <h3>{{ t('ui.place.part', { name: caseName(guide.current) }) }}</h3>
    <div
      ref="parts"
      class="parts"
      :class="{ playing: player.playing }"
      :style="{ '--time': `${player.duration}ms` }"
    >
      <span class="mark" :style="mark"><i :key="guide.index" /></span>
      <button
        v-for="i in guide.placeSteps"
        :key="i"
        class="part"
        :aria-current="i === guide.index ? 'step' : undefined"
        @click="guide.goTo(i, { place: guide.place })"
      >
        <span>{{ i }}</span>
        <span
          >{{ stepText(guide.steps[i - 1]!, 'label')
          }}<small>{{ person(guide.steps[i - 1]!.by) }} · {{ doc(guide.steps[i - 1]!.doc) }}</small></span
        >
      </button>
    </div>
  </div>
  <p v-else class="note">{{ t('ui.place.noPart') }}</p>
  <div>
    <FoldSection :title="t('ui.place.does')">
      <ul class="lines dots">
        <li v-for="line in personList(guide.place, 'does')" :key="line">{{ line }}</li>
      </ul>
    </FoldSection>
    <FoldSection v-if="asks.length" :title="t('ui.place.asks')">
      <AskList :id="guide.place" @open="player.openPlace($event)" />
    </FoldSection>
    <FoldSection :title="t('ui.place.docs')"
      ><p>{{ personDocs(guide.place).join(', ') }}</p></FoldSection
    >
    <FoldSection v-if="others.length" :title="t('ui.place.also', others.length)">
      <ul class="lines">
        <li v-for="item in others" :key="item.key">
          <button class="link" @click="player.openPlace(guide.place, item.id)">{{ caseName(item) }}</button>
        </li>
      </ul>
    </FoldSection>
  </div>
  <div class="foot">
    <button class="button" data-test="close" @click="guide.closePlace()">{{ t('ui.close') }}</button>
    <button v-if="guide.placeSteps.length" class="button main" @click="player.playPlace()">
      {{ t(player.playing ? 'ui.pause' : 'ui.playPlace') }}
    </button>
  </div>
</template>

<style scoped>
.parts {
  position: relative;
  display: grid;
  gap: 2px;
  margin-top: 6px;
}
.part {
  position: relative;
  display: grid;
  grid-template-columns: 18px 1fr;
  gap: 6px;
  padding: 8px 10px 9px 12px;
}
.part:hover:not([aria-current]) {
  background: var(--g1);
}
.part[aria-current] {
  font-weight: 500;
}
.part small {
  display: block;
  font-size: var(--text-s);
}
.mark {
  position: absolute;
  inset-inline: 0;
  overflow: hidden;
  border-radius: var(--round-m);
  background: var(--g2);
  transition:
    top 0.26s var(--ease),
    height 0.26s var(--ease);
}
.mark::before {
  content: '';
  position: absolute;
  top: 8px;
  bottom: 8px;
  left: 0;
  width: 3px;
  border-radius: var(--round-xs);
  background: var(--acc);
}
.mark i {
  position: absolute;
  inset: auto 0 0;
  height: 2px;
  background: var(--acc);
  transform: scaleX(0);
  transform-origin: left;
}
.playing .mark i {
  animation: run var(--time) linear forwards;
}
@keyframes run {
  to {
    transform: none;
  }
}
</style>
