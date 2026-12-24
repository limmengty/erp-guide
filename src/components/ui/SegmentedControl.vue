<script setup lang="ts">
import { ToggleGroupItem, ToggleGroupRoot } from 'reka-ui'
import { computed } from 'vue'

const props = defineProps<{ options: { value: string; name: string }[]; label: string }>()
const model = defineModel<string>({ required: true })

const at = computed(() =>
  Math.max(
    0,
    props.options.findIndex((o) => o.value === model.value),
  ),
)
// Reka UI gives an empty value when the active item is pressed again: one item must stay active.
const pick = (value: unknown) => {
  if (typeof value === 'string' && value) model.value = value
}
</script>

<template>
  <ToggleGroupRoot
    class="segments"
    type="single"
    :model-value="model"
    :aria-label="label"
    :style="{ '--n': options.length, '--at': at }"
    @update:model-value="pick"
  >
    <ToggleGroupItem v-for="option in options" :key="option.value" class="segment" :value="option.value">
      {{ option.name }}
    </ToggleGroupItem>
  </ToggleGroupRoot>
</template>

<style scoped>
.segments {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--n), 1fr);
  padding: 3px;
  background: var(--g2);
  border-radius: var(--round-m);
}
.segments::before {
  content: '';
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / var(--n));
  border-radius: var(--round-s);
  background: var(--base);
  box-shadow: var(--shadow-s);
  transform: translateX(calc(var(--at) * 100%));
  transition: transform 0.24s var(--ease);
}
.segment {
  position: relative;
  padding: 5px 0;
  border-radius: var(--round-s);
  color: var(--dim);
  text-align: center;
}
.segment:hover,
.segment[data-state='on'] {
  color: var(--ink);
}
.segment[data-state='on'] {
  font-weight: 500;
}
@media (max-width: 900px) {
  .segment {
    height: 38px;
  }
}
</style>
