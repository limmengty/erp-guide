<script setup lang="ts">
import { computed } from 'vue'
import { useGuideText } from '@/composables/useGuideText'
import { asksOf, placeIcon } from '@/content'
import { useGuideStore } from '@/stores/guide'
import AppIcon from '../ui/AppIcon.vue'

const props = defineProps<{ id: string }>()
defineEmits<{ open: [id: string] }>()
const { person, personList } = useGuideText()
const guide = useGuideStore()
const rows = computed(() =>
  personList(props.id, 'asks').map((text, i) => ({ text, who: asksOf(guide.company, props.id)[i] ?? [] })),
)
</script>

<template>
  <ul class="asks">
    <li v-for="{ text, who } in rows" :key="text">
      {{ text }}
      <span v-if="who.length" class="who">
        <button
          v-for="other in who"
          :key="other"
          class="person moves"
          @click="$emit('open', other)"
          @pointerenter="guide.hinted = other"
          @pointerleave="guide.hinted = ''"
        >
          <AppIcon :path="placeIcon(guide.company, other)" />{{ person(other) }}
        </button>
      </span>
    </li>
  </ul>
</template>

<style scoped>
.asks li {
  padding: 8px 0;
}
.asks li + li {
  border-top: 1px solid var(--line);
}
.who {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.person {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 3px 10px 3px 7px;
  background: var(--g2);
  font-size: var(--text-s);
}
.person:hover {
  background: var(--line);
}
.person :deep(.icon) {
  width: 16px;
  height: 16px;
}
@media (max-width: 900px) {
  .person {
    min-height: 40px;
  }
}
</style>
