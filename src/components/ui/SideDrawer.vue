<script setup lang="ts">
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'

defineProps<{ title: string }>()
const open = defineModel<boolean>({ required: true })
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="scrim" />
      <DialogContent class="drawer" :aria-describedby="undefined">
        <DialogTitle class="hidden-text">{{ title }}</DialogTitle>
        <slot />
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style>
.scrim {
  position: fixed;
  inset: 0;
  z-index: 8;
  background: var(--scrim);
  animation: scrim-in 0.2s ease-out;
}
.scrim[data-state='closed'] {
  animation: scrim-in 0.18s ease-out reverse forwards;
}
.drawer {
  position: fixed;
  inset: 8px auto 8px 8px;
  z-index: 9;
  display: grid;
  grid-template-rows: minmax(0, 1fr);
  width: min(320px, calc(100vw - 56px));
  border-radius: var(--round-l);
  outline: none;
  box-shadow: var(--shadow-l);
  animation: drawer-in 0.24s var(--ease);
}
.drawer[data-state='closed'] {
  animation: drawer-out 0.18s ease-in forwards;
}
@keyframes scrim-in {
  from {
    opacity: 0;
  }
}
@keyframes drawer-in {
  from {
    transform: translateX(calc(-100% - 8px));
  }
}
@keyframes drawer-out {
  to {
    transform: translateX(calc(-100% - 8px));
  }
}
</style>
