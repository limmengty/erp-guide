<script setup lang="ts">
import { AccordionContent, AccordionHeader, AccordionItem, AccordionRoot, AccordionTrigger } from 'reka-ui'
import { useI18n } from 'vue-i18n'
import type { GuideCase } from '@/types/guide'
import AppIcon from '../ui/AppIcon.vue'
import CaseItem from './CaseItem.vue'

export interface Group {
  id: string
  name: string
  about: string
  icon: string
  cases: GuideCase[]
}
/** `topics`: put the name of the topic above its cases. */
defineProps<{ groups: Group[]; topics?: boolean }>()
const open = defineModel<string>({ required: true })
const { t } = useI18n()
</script>

<template>
  <AccordionRoot
    type="single"
    collapsible
    :model-value="open"
    @update:model-value="open = typeof $event === 'string' ? $event : ''"
  >
    <AccordionItem v-for="group in groups" :key="group.id" :value="group.id">
      <AccordionHeader as="div">
        <AccordionTrigger class="group moves">
          <AppIcon :path="group.icon" />
          <span
            >{{ group.name }}<small>{{ group.about }}</small></span
          >
          <span class="count" :title="t('ui.casesCount', group.cases.length)">{{ group.cases.length }}</span>
        </AccordionTrigger>
      </AccordionHeader>
      <AccordionContent class="fold">
        <ol class="cases">
          <template v-for="(item, i) in group.cases" :key="item.key">
            <li v-if="topics && item.group !== group.cases[i - 1]?.group" class="topic">
              {{ t(`group.${item.group}.name`) }}
            </li>
            <CaseItem :item />
          </template>
        </ol>
      </AccordionContent>
    </AccordionItem>
  </AccordionRoot>
</template>

<style scoped>
.group {
  display: grid;
  grid-template-columns: 20px 1fr auto;
  gap: 0 10px;
  align-items: start;
  width: 100%;
  padding: 8px;
  font-weight: 500;
}
.group:hover {
  background: var(--g1);
}
.group[data-state='open'] {
  font-weight: 600;
}
.group[data-state='open'] :deep(.icon) {
  stroke: var(--acc);
}
.group .count {
  font-weight: 400;
}
small {
  display: block;
  line-height: 1.35;
}
.topic {
  padding: 10px 8px 2px;
  color: var(--faint);
  font-size: var(--text-s);
}
.topic:first-child {
  padding-top: 2px;
}
.cases {
  margin: 2px 0 12px 17px;
  padding-left: 9px;
  border-left: 1px solid var(--line);
}
</style>
