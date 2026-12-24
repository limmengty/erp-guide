<script setup lang="ts">
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from 'reka-ui'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAccess } from '@/composables/useAccess'
import { locales } from '@/i18n'
import { useSettingsStore } from '@/stores/settings'
import AppIcon from './AppIcon.vue'

withDefaults(defineProps<{ side?: 'bottom' | 'right' }>(), { side: 'bottom' })
defineOptions({ inheritAttrs: false })
const { t } = useI18n()
const { canLock, lock } = useAccess()
const { theme, locale } = storeToRefs(useSettingsStore())
const themes = computed(() =>
  (['dark', 'light', 'auto'] as const).map((value) => ({ value, name: t(`ui.theme.${value}`) })),
)
const languages = Object.entries(locales).map(([value, name]) => ({ value, name }))
const sliders =
  '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle class="sl1" cx="16" cy="7" r="2.5"/><circle class="sl2" cx="8" cy="17" r="2.5"/>'
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger v-bind="$attrs" class="trigger moves" :aria-label="t('ui.settings')"
      ><AppIcon :path="sliders"
    /></DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent class="popup menu" align="end" :side :side-offset="6">
        <DropdownMenuLabel class="label">{{ t('ui.theme.label') }}</DropdownMenuLabel>
        <DropdownMenuRadioGroup v-model="theme">
          <DropdownMenuRadioItem v-for="item in themes" :key="item.value" class="item" :value="item.value">{{
            item.name
          }}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuLabel class="label">{{ t('ui.language') }}</DropdownMenuLabel>
        <DropdownMenuRadioGroup v-model="locale">
          <DropdownMenuRadioItem
            v-for="item in languages"
            :key="item.value"
            class="item"
            :lang="item.value"
            :value="item.value"
            >{{ item.name }}</DropdownMenuRadioItem
          >
        </DropdownMenuRadioGroup>
        <template v-if="canLock">
          <DropdownMenuSeparator class="line" />
          <DropdownMenuItem class="item" data-test="lock" @select="lock">{{ t('ui.lock') }}</DropdownMenuItem>
        </template>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

<style scoped>
.trigger {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  margin-left: auto;
  padding: 0;
}
.trigger:hover,
.trigger[data-state='open'] {
  background: var(--g2);
}
.menu {
  min-width: 190px;
}
.label {
  padding: 8px 10px 4px;
  color: var(--dim);
  font-size: var(--text-s);
}
.item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 7px 10px;
  border-radius: var(--round-m);
  cursor: pointer;
  outline: none;
}
.line {
  height: 1px;
  margin: 4px 0;
  background: var(--line);
}
.item[data-highlighted] {
  background: var(--g2);
}
.item[data-state='checked'] {
  font-weight: 500;
}
.item[data-state='checked']::after {
  content: '';
  width: 9px;
  height: 5px;
  border: solid var(--acc);
  border-width: 0 0 2px 2px;
  transform: translateY(-2px) rotate(-45deg);
}
</style>
