<script setup lang="ts">
import { useGuideText } from '@/composables/useGuideText'
import { useGuideStore } from '@/stores/guide'
import { useLayoutStore } from '@/stores/layout'
import FoldSection from '../ui/FoldSection.vue'
import AskList from './AskList.vue'
import PersonHeader from './PersonHeader.vue'

const { t, person, personList, personDocs, caseName } = useGuideText()
const guide = useGuideStore()
const layout = useLayoutStore()
</script>

<template>
  <PersonHeader :id="guide.person" />
  <p class="lead">{{ person(guide.person, 'who') }}{{ t('ui.fullStop') }}</p>
  <div>
    <h3>{{ t('ui.place.does') }}</h3>
    <ul class="lines dots">
      <li v-for="line in personList(guide.person, 'does')" :key="line">{{ line }}</li>
    </ul>
  </div>
  <div v-if="personList(guide.person, 'asks').length">
    <h3>{{ t('ui.place.asks') }}</h3>
    <AskList :id="guide.person" @open="guide.openPerson($event)" />
  </div>
  <div>
    <FoldSection :title="t('ui.place.docs')">
      <ul class="lines">
        <li v-for="item in personDocs(guide.person)" :key="item">{{ item }}</li>
      </ul>
    </FoldSection>
    <FoldSection
      v-if="!layout.listShown"
      :key="guide.person"
      :model-value="true"
      :title="t('ui.place.cases', guide.personCases.length)"
    >
      <ul class="lines">
        <li v-for="item in guide.personCases" :key="item.key">
          <button class="link" @click="guide.openCase(item.id)">{{ caseName(item) }}</button>
        </li>
      </ul>
    </FoldSection>
  </div>
  <div class="foot">
    <button class="button" data-test="next-person" @click="guide.nextPerson()">
      {{ t('ui.place.next') }}
    </button>
    <button class="button main" data-test="next" @click="guide.goTo(1)">{{ t('ui.place.start') }}</button>
  </div>
</template>

<style scoped>
.lead {
  font-size: var(--text-l);
}
</style>
