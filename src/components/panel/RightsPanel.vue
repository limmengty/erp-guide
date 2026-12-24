<script setup lang="ts">
import { computed } from 'vue'
import { useGuideText } from '@/composables/useGuideText'
import rights from '@/content/rights.json'
import { allStepsOf } from '@/lib/flow'
import { useGuideStore } from '@/stores/guide'

const { t, person, doc, docAbout, caseName } = useGuideText()
const guide = useGuideStore()
const cases = computed(() =>
  guide.cases.filter((item) => allStepsOf(item).some((step) => step.doc === guide.doc)),
)
const levels = ['full', 'submit', 'make', 'change', 'see']
</script>

<template>
  <template v-if="guide.doc">
    <p class="count">{{ t('ui.rights.document') }}</p>
    <h2>{{ doc(guide.doc) }}</h2>
    <p class="lead">{{ docAbout(guide.doc) }}</p>
    <div>
      <h3>{{ t('ui.rights.usedBy', cases.length) }}</h3>
      <ul class="lines">
        <li v-for="item in cases" :key="item.key">
          <button class="link" @click="guide.openCase(item.id)">{{ caseName(item) }}</button>
        </li>
      </ul>
    </div>
  </template>
  <template v-else>
    <p class="count">{{ t('ui.view.rights') }}</p>
    <h2>{{ t('ui.rights.title') }}</h2>
    <p class="lead">{{ t('ui.rights.hint') }}</p>
  </template>
  <dl class="facts">
    <div v-for="level in levels" :key="level">
      <dt>{{ t(`ui.rights.level.${level}`) }}</dt>
      <dd>{{ t(`ui.rights.about.${level}`) }}</dd>
    </div>
  </dl>
  <p class="note">{{ t('ui.rights.note') }}</p>
  <div>
    <h3>{{ t('ui.rights.sees') }}</h3>
    <ul class="lines">
      <li v-for="id in rights.people" :key="id">{{ person(id) }}: {{ person(id, 'who') }}</li>
    </ul>
  </div>
</template>

<style scoped>
.lead {
  font-size: var(--text-l);
}
</style>
