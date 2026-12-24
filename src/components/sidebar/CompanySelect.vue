<script setup lang="ts">
import {
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectViewport,
} from 'reka-ui'
import { useI18n } from 'vue-i18n'
import { companies } from '@/content'
import { personIcons } from '@/content/icons'
import { useGuideStore } from '@/stores/guide'
import type { CompanyId } from '@/types/guide'
import AppIcon from '../ui/AppIcon.vue'

const { t } = useI18n()
const guide = useGuideStore()
const icons = {
  trade: personIcons.drv!,
  shop: personIcons.till!,
  make: personIcons.sup!,
  serv: personIcons.ssv!,
}
</script>

<template>
  <div>
    <p class="count label">{{ t('ui.companyType') }}</p>
    <SelectRoot :model-value="guide.company" @update:model-value="guide.openCompany($event as CompanyId)">
      <SelectTrigger class="trigger moves" :aria-label="t('ui.companyType')">
        <AppIcon :path="icons[guide.company]" />
        <span
          >{{ t(`ui.company.${guide.company}.name`)
          }}<small>{{ t(`ui.company.${guide.company}.about`) }}</small></span
        >
        <svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
      </SelectTrigger>
      <SelectPortal>
        <SelectContent class="popup list" position="popper" :side-offset="6">
          <SelectViewport>
            <SelectItem v-for="id in companies" :key="id" class="option" :value="id">
              <AppIcon :path="icons[id]" />
              <span
                ><SelectItemText>{{ t(`ui.company.${id}.name`) }}</SelectItemText
                ><small>{{ t(`ui.company.${id}.about`) }}</small></span
              >
            </SelectItem>
          </SelectViewport>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>
  </div>
</template>

<style scoped>
.label {
  margin: 0 8px 6px;
}
.trigger,
.option {
  display: grid;
  grid-template-columns: 20px 1fr 16px;
  gap: 10px;
  align-items: center;
  line-height: 1.35;
}
.trigger {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--line);
  background: var(--base);
  font-weight: 500;
}
.trigger:hover {
  border-color: var(--line2);
}
.trigger[data-state='open'] {
  border-color: var(--acc);
}
.list {
  width: var(--reka-select-trigger-width);
}
.option {
  padding: 8px 6px;
  border-radius: var(--round-m);
  cursor: pointer;
  outline: none;
}
.option[data-highlighted] {
  background: var(--g2);
}
.option[data-state='checked'] {
  font-weight: 500;
}
.option[data-state='checked'] :deep(.icon) {
  stroke: var(--acc);
}
.option[data-state='checked']::after {
  content: '';
  width: 10px;
  height: 6px;
  border: solid var(--acc);
  border-width: 0 0 2px 2px;
  transform: rotate(-45deg);
}
small {
  display: block;
}
.chevron {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: var(--dim);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.18s;
}
[data-state='open'] > .chevron {
  transform: rotate(180deg);
}
</style>
