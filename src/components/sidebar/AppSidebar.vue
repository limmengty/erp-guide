<script setup lang="ts">
import { useTimeoutFn, watchDebounced } from '@vueuse/core'
import { computed, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useGuideText } from '@/composables/useGuideText'
import { casesOf, groups, people, placeIcon } from '@/content'
import { groupIcons, shellIcons } from '@/content/icons'
import { allStepsOf, hasPlace } from '@/lib/flow'
import { useGuideStore, type View } from '@/stores/guide'
import { useLayoutStore } from '@/stores/layout'
import type { GuideCase } from '@/types/guide'
import AppIcon from '../ui/AppIcon.vue'
import AppLogo from '../ui/AppLogo.vue'
import SegmentedControl from '../ui/SegmentedControl.vue'
import SettingsMenu from '../ui/SettingsMenu.vue'
import CaseItem from './CaseItem.vue'
import CompanySelect from './CompanySelect.vue'
import GroupList, { type Group } from './GroupList.vue'

const guide = useGuideStore()
const { t, person, personList, caseName, stepText, doc } = useGuideText()
const layout = useLayoutStore()
const list = useTemplateRef('list')
const search = ref('')
const query = ref('')
watchDebounced(search, (value) => (query.value = value.trim().toLowerCase()), { debounce: 120 })

const views = computed(() =>
  (['case', 'person', 'rights'] as const).map((value) => ({ value, name: t(`ui.view.${value}`) })),
)
const view = computed({
  get: () => guide.view,
  set: (value: string) => guide.openView(value as View),
})

const caseGroups = computed((): Group[] =>
  groups.map((id) => ({
    id,
    name: t(`group.${id}.name`),
    about: t(`group.${id}.about`),
    icon: groupIcons[id]!,
    cases: casesOf.trade.filter((item) => item.group === id),
  })),
)
const personGroups = computed((): Group[] =>
  people.map((id) => ({
    id,
    name: person(id),
    about: person(id, 'tag'),
    icon: placeIcon('trade', id),
    cases: casesOf.trade.filter((item) => hasPlace(item, id)),
  })),
)

const foundPeople = computed(() =>
  personGroups.value.filter(({ id, name, about }) =>
    [name, about, person(id, 'who'), ...personList(id, 'does')].join(' ').toLowerCase().includes(query.value),
  ),
)
const openName = ref(guide.person)
watch(
  () => guide.person,
  (id) => (openName.value = id),
)
const pickPerson = (id: string) => {
  openName.value = id
  if (id && (id !== guide.person || guide.index)) guide.openPerson(id)
}
watch(
  () => guide.view,
  () => (search.value = query.value = ''),
)

const openGroup = ref(guide.current.group)
watch(
  () => guide.current.key,
  () => (openGroup.value = guide.current.group),
)

const textOf = (item: GuideCase) =>
  [
    caseName(item),
    t(`${item.key}.title`),
    t(`${item.key}.intro`),
    ...allStepsOf(item).flatMap((step) => [
      stepText(step, 'label'),
      stepText(step, 'title'),
      step.doc,
      doc(step.doc),
      person(step.from),
      person(step.to),
    ]),
  ]
    .join(' ')
    .toLowerCase()
const found = computed(() => guide.cases.filter((item) => textOf(item).includes(query.value)))
const pickerCases = computed(() => (guide.view === 'person' ? guide.personCases : guide.cases))
const findLabel = computed(() => t(guide.view === 'person' ? 'ui.findPerson' : 'ui.findCase'))
const show = (part: string) => document.getElementById(`rights-${part}`)?.scrollIntoView({ block: 'start' })
const value = (event: Event) => (event.target as HTMLSelectElement).value

// Keep the current step in sight when the list is longer than the screen.
const FOLD_MS = 260
const showStep = () => {
  const box = list.value?.getBoundingClientRect()
  const step = (
    list.value?.querySelector('[aria-current="step"]') ??
    list.value?.querySelector('.group[data-state="open"]')
  )?.getBoundingClientRect()
  if (!box || !step || (step.top >= box.top && step.bottom <= box.bottom - 40)) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  list.value?.scrollBy({
    top: step.top - box.top - (guide.index ? box.height * 0.35 : 0),
    behavior: reduced ? 'auto' : 'smooth',
  })
}
// A group that opens changes the height of the list, so wait until it is open.
const { start: showStepSoon } = useTimeoutFn(showStep, FOLD_MS, { immediate: false })
watch(() => [guide.index, guide.current.key, guide.person], showStepSoon)
onMounted(showStepSoon)
</script>

<template>
  <nav class="card sidebar" :aria-label="t('ui.view.case')">
    <div class="brand">
      <AppLogo />
      <h1>ERP <b>Guide</b></h1>
      <SettingsMenu />
      <button
        v-if="!layout.phone"
        class="hide"
        data-test="hide-sidebar"
        :title="`${t('ui.sidebar.hide')} (Ctrl+B)`"
        :aria-label="t('ui.sidebar.hide')"
        aria-expanded="true"
        @click="layout.hide()"
      >
        <AppIcon :path="shellIcons.sidebar!" />
      </button>
    </div>
    <SegmentedControl
      v-if="guide.company === 'trade'"
      v-model="view"
      :options="views"
      :label="t('ui.view.label')"
    />
    <CompanySelect v-if="guide.view === 'case'" />

    <template v-if="layout.phone && guide.view !== 'rights'">
      <select
        v-if="guide.view === 'person'"
        class="field"
        :value="guide.person"
        :aria-label="t('ui.view.person')"
        @change="guide.openPerson(value($event))"
      >
        <option v-for="id in people" :key="id" :value="id">{{ person(id) }}</option>
      </select>
      <select
        class="field"
        :value="guide.current.id"
        :aria-label="t('ui.case')"
        @change="guide.openCase(value($event))"
      >
        <option v-for="item in pickerCases" :key="item.id" :value="item.id">{{ caseName(item) }}</option>
      </select>
    </template>

    <input
      v-if="!layout.phone && guide.view !== 'rights' && guide.company === 'trade'"
      v-model="search"
      class="field"
      type="search"
      :placeholder="findLabel"
      :aria-label="findLabel"
    />
    <div v-if="!layout.phone || guide.view === 'rights'" ref="list" class="list scroll">
      <template v-if="guide.view === 'person'">
        <GroupList topics :model-value="openName" :groups="foundPeople" @update:model-value="pickPerson" />
        <p v-if="!foundPeople.length" class="dim empty">{{ t('ui.noPerson') }}</p>
      </template>
      <template v-else-if="guide.view === 'rights'">
        <ul>
          <li v-for="part in ['table', 'approvals']" :key="part">
            <button class="jump" @click="show(part)">{{ t(`ui.rights.${part}`) }}</button>
          </li>
        </ul>
      </template>
      <template v-else>
        <GroupList v-if="guide.company === 'trade' && !query" v-model="openGroup" :groups="caseGroups" />
        <ol v-else>
          <CaseItem v-for="item in found" :key="item.key" :item />
          <li v-if="!found.length" class="dim empty">{{ t('ui.noCase') }}</li>
        </ol>
      </template>
    </div>
  </nav>
</template>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 12px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 2px 8px;
}
h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 400;
  letter-spacing: -0.02em;
  line-height: 1;
}
b {
  font-weight: 600;
}
.hide {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  margin-left: -8px;
  padding: 0;
}
.hide:hover {
  background: var(--g2);
}
.field {
  flex: none;
}
.jump {
  width: 100%;
  padding: 7px 8px;
}
.jump:hover {
  background: var(--g1);
}
/* Only the list scrolls. The bar sits in the padding, so it never covers text. */
.list {
  flex: 1;
  min-height: 0;
  margin: 0 -10px -16px -4px;
  padding: 0 2px 16px 4px;
  overflow-y: auto;
}
.empty {
  padding: 8px;
}
@media (max-width: 560px) {
  .sidebar {
    padding: 12px 16px 14px;
  }
  .brand {
    margin-left: 0;
  }
}
</style>
