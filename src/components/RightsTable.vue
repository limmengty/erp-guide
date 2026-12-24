<script setup lang="ts">
import { useGuideText } from '@/composables/useGuideText'
import { casesOf } from '@/content'
import rights from '@/content/rights.json'
import { useGuideStore } from '@/stores/guide'

const { t, person, doc, action, caseName } = useGuideText()
const guide = useGuideStore()
const fill = (level: string) =>
  level === 'none' ? 'none' : level === 'see' ? 'low' : ['make', 'change'].includes(level) ? 'half' : 'high'
const caseOf = (id: string) => casesOf.trade.find((item) => item.id === id)!
</script>

<template>
  <section class="card rights scroll" :aria-label="t('ui.view.rights')">
    <h2 id="rights-table">{{ t('ui.rights.table') }}</h2>
    <p class="dim">{{ t('ui.rights.source') }}</p>
    <table>
      <thead>
        <tr>
          <th>{{ t('ui.rights.document') }}</th>
          <th v-for="id in rights.people" :key="id" scope="col">{{ person(id) }}</th>
        </tr>
      </thead>
      <tbody v-for="group in rights.groups" :key="group.id">
        <tr class="group">
          <th :colspan="rights.people.length + 1">{{ t(`rightsGroup.${group.id}`) }}</th>
        </tr>
        <tr v-for="(levels, name) in group.docs" :key="name" :class="{ open: name === guide.doc }">
          <th scope="row">
            <button class="link" @click="guide.open({ view: 'rights', doc: String(name) })">
              {{ doc(String(name)) }}
            </button>
          </th>
          <td v-for="(level, i) in levels" :key="i" :class="fill(level)">
            {{ t(`ui.rights.level.${level}`) }}
          </td>
        </tr>
      </tbody>
    </table>
    <h2 id="rights-approvals">{{ t('ui.rights.approvals') }}</h2>
    <p class="dim">{{ t('ui.rights.approvalsNote') }}</p>
    <table class="approvals">
      <thead>
        <tr>
          <th>{{ t('ui.rights.document') }}</th>
          <th>{{ t('ui.rights.button') }}</th>
          <th>{{ t('ui.rights.who') }}</th>
          <th>{{ t('ui.rights.case') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rights.approvals" :key="row.doc + row.action">
          <td>{{ doc(row.doc) }}</td>
          <td>{{ action(row.action) }}</td>
          <td>{{ row.who.map((id) => person(id)).join(', ') }}</td>
          <td>
            <button class="link" @click="guide.openCase(row.case)">{{ caseName(caseOf(row.case)) }}</button>
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<style scoped>
.rights {
  flex: 1;
  padding: 0 20px 24px;
  overflow: auto;
  animation: pop-in 0.24s var(--ease);
}
h2 {
  padding-top: 18px;
}
table {
  width: 100%;
  min-width: 980px;
  border-collapse: separate;
  border-spacing: 0;
}
.approvals {
  min-width: 0;
  max-width: 860px;
}
th {
  font-weight: 500;
  text-align: left;
}
thead th {
  position: sticky;
  z-index: 2;
  top: 0;
  padding: 14px 8px 10px;
  border-bottom: 1px solid var(--line2);
  background: var(--base);
  line-height: 1.3;
  vertical-align: bottom;
}
td,
tbody th {
  padding: 7px 8px;
  border-bottom: 1px solid var(--line);
}
tr > th:first-child {
  position: sticky;
  z-index: 1;
  left: 0;
  background: var(--base);
}
thead tr > th:first-child {
  z-index: 3;
}
.group th {
  padding-top: 20px;
  color: var(--dim);
  font-size: var(--text-s);
}
.open > * {
  background: var(--g2) !important;
}
td[class] {
  white-space: nowrap;
}
.high {
  font-weight: 500;
}
.low {
  color: var(--dim);
}
.none {
  color: var(--line2);
}
:is(.high, .half, .low)::before {
  content: '';
  display: inline-block;
  width: 9px;
  height: 9px;
  margin-right: 6px;
  border: 1.5px solid var(--acc);
  border-radius: var(--round-xs);
}
.high::before {
  background: var(--acc);
}
.half::before {
  background: linear-gradient(90deg, var(--acc) 50%, transparent 50%);
}
.low::before {
  border-color: var(--line2);
}
</style>
