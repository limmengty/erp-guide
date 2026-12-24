<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { cargoIcons } from '@/content/icons'
import { useGuideStore } from '@/stores/guide'
import { usePlayerStore } from '@/stores/player'
import AppIcon from '../ui/AppIcon.vue'

defineProps<{ free: boolean; whole: boolean }>()
defineEmits<{ zoom: [factor: number]; fit: []; whole: [] }>()

const { t } = useI18n()
const guide = useGuideStore()
const player = usePlayerStore()
const touch = useMediaQuery('(pointer: coarse)')
const cargo = computed(() => [
  { id: 'order', name: t('ui.cargo.order') },
  { id: 'goods', name: t(guide.company === 'serv' ? 'ui.cargo.work' : 'ui.cargo.goods') },
  { id: 'money', name: t('ui.cargo.money') },
])
</script>

<template>
  <div class="toolbar" :class="{ stepping: guide.step }">
    <p v-if="guide.focus" class="key">{{ t(guide.step ? 'ui.map.playingPlace' : 'ui.map.placeLines') }}</p>
    <div v-else class="key">
      <span v-for="item in cargo" :key="item.id">
        <AppIcon :path="cargoIcons[item.id]!" box="-10 -10 20 20" />{{ item.name }}
      </span>
      <span v-if="guide.index > 1 && !guide.finished">{{ t('ui.map.done') }}</span>
      <span v-if="!guide.index">{{ t(touch ? 'ui.map.hintTouch' : 'ui.map.hint') }}</span>
    </div>
    <div class="zoom" role="group" :aria-label="t('ui.map.zoom')">
      <button class="button" :aria-label="t('ui.map.zoomOut')" @click="$emit('zoom', 1 / 0.7)">−</button>
      <button class="button" :aria-label="t('ui.map.zoomIn')" @click="$emit('zoom', 0.7)">+</button>
      <button class="button" :disabled="!free" @click="$emit('fit')">{{ t('ui.map.fit') }}</button>
    </div>
    <button v-if="guide.step" class="button whole" @click="$emit('whole')">
      {{ t(whole ? 'ui.map.step' : 'ui.map.whole') }}
    </button>
    <button v-if="guide.step && !guide.place" class="button" @click="guide.replay()">
      {{ t('ui.again') }}
    </button>
    <button v-if="!guide.place" class="button" data-test="play" @click="player.playCase()">
      {{ t(player.mode === 'case' ? 'ui.pause' : 'ui.play') }}
    </button>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding: 0 14px;
}
.key {
  display: flex;
  flex: 1 1 0;
  flex-wrap: wrap;
  gap: 4px 16px;
  color: var(--dim);
  font-size: var(--text-s);
}
.key :deep(svg) {
  width: 18px;
  height: 18px;
  margin-right: 6px;
  vertical-align: -4px;
}
.zoom {
  display: flex;
  gap: 2px;
}
.zoom .button {
  padding: 0 13px;
  border-radius: 0;
}
.zoom .button:first-child {
  border-radius: var(--round-m) 0 0 var(--round-m);
}
.zoom .button:last-child {
  border-radius: 0 var(--round-m) var(--round-m) 0;
}
@media (min-width: 1181px) {
  .toolbar {
    flex-wrap: nowrap;
    height: 46px;
  }
}
@media (max-width: 1180px) {
  .key {
    flex-basis: 260px;
  }
}
@media (max-width: 560px) {
  .stepping {
    justify-content: flex-end;
    margin-top: 8px;
  }
  .stepping .key {
    display: none;
  }
  .key {
    font-size: var(--text-xs);
  }
  .whole {
    display: none;
  }
}
</style>
