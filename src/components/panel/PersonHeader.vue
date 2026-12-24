<script setup lang="ts">
import { computed } from 'vue'
import { useGuideText } from '@/composables/useGuideText'
import { isOutside, placeIcon } from '@/content'
import { useGuideStore } from '@/stores/guide'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ id: string }>()
const { t, person } = useGuideText()
const guide = useGuideStore()
const where = computed(() => t(isOutside(props.id) ? 'ui.place.outside' : 'ui.place.inside'))
</script>

<template>
  <div class="header">
    <span class="tile"><AppIcon :path="placeIcon(guide.company, id)" /></span>
    <div>
      <p class="count">{{ where }}</p>
      <h2>{{ person(id) }}</h2>
    </div>
  </div>
</template>

<style scoped>
.header {
  display: grid;
  grid-template-columns: 40px 1fr;
  gap: 12px;
  align-items: center;
}
.tile {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: var(--round-l);
  background: var(--g2);
}
.tile :deep(.icon) {
  width: 22px;
  height: 22px;
  stroke: var(--acc);
}
h2 {
  line-height: 1.2;
}
</style>
