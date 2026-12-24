<script setup lang="ts">
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui'

defineProps<{ title: string }>()
const open = defineModel<boolean>({ default: false })
</script>

<template>
  <CollapsibleRoot v-model:open="open" class="section">
    <CollapsibleTrigger class="title">
      {{ title }}
      <svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
    </CollapsibleTrigger>
    <CollapsibleContent class="fold"
      ><div class="body"><slot /></div
    ></CollapsibleContent>
  </CollapsibleRoot>
</template>

<style scoped>
.section {
  border-bottom: 1px solid var(--line);
}
.title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 12px 0;
  color: var(--dim);
}
.title:hover,
.title[data-state='open'] {
  color: var(--ink);
}
.chevron {
  width: 16px;
  height: 16px;
  flex: none;
  fill: none;
  stroke: var(--dim);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.22s var(--ease);
}
[data-state='open'] > .chevron {
  transform: rotate(180deg);
}
.body {
  padding-bottom: 12px;
}
</style>
