<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { shellIcons } from '@/content/icons'
import { useGuideStore, type View } from '@/stores/guide'
import { useLayoutStore } from '@/stores/layout'
import AppIcon from '../ui/AppIcon.vue'
import SettingsMenu from '../ui/SettingsMenu.vue'

const { t } = useI18n()
const guide = useGuideStore()
const layout = useLayoutStore()
const views = computed((): View[] => (guide.company === 'trade' ? ['case', 'person', 'rights'] : ['case']))

const pick = (view: View) => {
  if (guide.view !== view) guide.openView(view)
  layout.drawer = view !== 'rights'
}
</script>

<template>
  <nav class="card rail" :aria-label="t('ui.view.label')">
    <button
      class="tool"
      data-test="show-sidebar"
      :title="`${t('ui.sidebar.show')} (Ctrl+B)`"
      :aria-label="t('ui.sidebar.show')"
      aria-expanded="false"
      @click="layout.show()"
    >
      <AppIcon :path="shellIcons.sidebar!" />
    </button>
    <button
      v-for="view in views"
      :key="view"
      class="view moves"
      :aria-current="guide.view === view ? 'page' : undefined"
      @click="pick(view)"
    >
      <AppIcon :path="shellIcons[view]!" />{{ t(`ui.view.${view}`) }}
    </button>
    <SettingsMenu class="settings" side="right" />
  </nav>
</template>

<style scoped>
.rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 4px;
}
.tool,
.view {
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 3px;
  width: 100%;
  min-height: 44px;
  padding: 6px 0;
  color: var(--dim);
  font-size: var(--text-xs);
  line-height: 1.3;
  text-align: center;
}
.tool {
  margin-bottom: 6px;
}
.tool:hover,
.view:hover {
  background: var(--g1);
}
.view[aria-current] {
  background: var(--g2);
  color: var(--ink);
  font-weight: 500;
}
.view[aria-current] :deep(.icon) {
  stroke: var(--acc);
}
.rail :deep(.settings) {
  width: 44px;
  height: 44px;
  margin: auto 0 0;
}
</style>
