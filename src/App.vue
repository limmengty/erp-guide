<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { ConfigProvider } from 'reka-ui'
import { computed, defineAsyncComponent, nextTick, watch } from 'vue'
import CompanyMap from './components/map/CompanyMap.vue'
import NumbersBar from './components/NumbersBar.vue'
import AppPanel from './components/panel/AppPanel.vue'
import AppRail from './components/sidebar/AppRail.vue'
import AppSidebar from './components/sidebar/AppSidebar.vue'
import SideDrawer from './components/ui/SideDrawer.vue'
import { useAccess } from './composables/useAccess'
import { useGuideText } from './composables/useGuideText'
import { useGuideStore } from './stores/guide'
import { useLayoutStore } from './stores/layout'
import { useSettingsStore } from './stores/settings'

const RightsTable = defineAsyncComponent(() => import('./components/RightsTable.vue'))

const guide = useGuideStore()
useSettingsStore()
useAccess().watchAccess()
const layout = useLayoutStore()
const { t } = useGuideText()
// On a phone a step fills the screen: the picker comes back at the end.
const showSidebar = computed(() => (layout.phone ? !guide.step : layout.listShown))

// The drawer has done its work when a case, a step or the rights are open.
watch(
  () => [guide.view, guide.company, guide.current.key, guide.index] as const,
  ([view, company, , index], [oldView, oldCompany]) => {
    const picked = view === 'person' ? index > 0 : view === oldView && company === oldCompany
    if (picked || view === 'rights') layout.drawer = false
  },
)
// The button that was pressed is gone, so the keyboard goes on from its twin.
watch(
  () => layout.listShown,
  async (shown) => {
    await nextTick()
    if (document.activeElement === document.body)
      document.querySelector<HTMLElement>(`[data-test=${shown ? 'hide' : 'show'}-sidebar]`)?.focus()
  },
)

useEventListener('keydown', (event) => {
  const target = event.target as HTMLElement
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b' && !layout.phone) {
    event.preventDefault()
    return layout.toggle()
  }
  // Menus, sliders and fields use the arrow keys themselves.
  if (
    event.defaultPrevented ||
    event.ctrlKey ||
    event.metaKey ||
    target.closest(
      'input, select, [role=slider], [role=menu], [role=dialog], [role=listbox], [role=group][data-orientation]',
    )
  )
    return
  if (guide.view === 'rights') return
  if (event.key === 'ArrowRight') guide.goTo(guide.index + 1)
  if (event.key === 'ArrowLeft') guide.goTo(guide.index - 1)
  if (event.key === 'Escape' && guide.place) guide.closePlace()
})
</script>

<template>
  <ConfigProvider :scroll-body="false">
    <div class="app" :class="{ railed: !layout.listShown }">
      <AppSidebar v-if="showSidebar" />
      <AppRail v-else-if="!layout.phone" />
      <main>
        <RightsTable v-if="guide.view === 'rights'" />
        <template v-else>
          <CompanyMap />
          <NumbersBar v-if="guide.view === 'case' || guide.index" />
        </template>
      </main>
      <AppPanel />
      <SideDrawer v-model="layout.drawer" :title="t('ui.sidebar.show')"><AppSidebar /></SideDrawer>
    </div>
  </ConfigProvider>
</template>

<style scoped>
.app {
  --side: 252px;
  --panel: 320px;
  display: grid;
  grid-template-columns: var(--side) minmax(0, 1fr) var(--panel);
  gap: 8px;
  height: 100dvh;
  padding: 8px;
}
main {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}
.app > :deep(:is(.sidebar, .panel)) {
  min-height: 0;
}
@media (min-width: 1700px) {
  .app {
    --side: 288px;
    --panel: 380px;
  }
}
.app.railed {
  --side: 60px;
}
@media (max-width: 1180px) {
  .app {
    --panel: 300px;
  }
}
/* A tablet held upright: the text goes under the map. */
@media (max-width: 900px) {
  .app {
    grid-template-columns: var(--side) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1.25fr) minmax(0, 1fr);
    min-height: 720px;
  }
  .app > :deep(.rail) {
    grid-row: 1 / 3;
  }
}
@media (max-width: 560px) {
  .app {
    display: flex;
    flex-direction: column;
    height: auto;
    min-height: 100dvh;
  }
}
</style>
