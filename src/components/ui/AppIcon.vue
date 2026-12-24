<script setup lang="ts">
withDefaults(defineProps<{ path: string; box?: string }>(), { box: '0 0 24 24' })
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- the paths are constants in content/icons.ts -->
  <svg class="icon" :viewBox="box" aria-hidden="true" v-html="path" />
</template>

<style>
.icon {
  width: 20px;
  height: 20px;
  flex: none;
  fill: none;
  stroke: var(--dim);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  overflow: visible;
}
.icon :is(.pop, .flip) {
  transform-box: fill-box;
  transform-origin: center;
}

/* Each icon moves once, when the pointer or the keyboard reaches its button. */
@media (prefers-reduced-motion: no-preference) {
  .moves:is(:hover, :focus-visible) .icon {
    .pop {
      animation: icon-pop 0.35s ease-out backwards;
    }
    .dr2 {
      stroke-dasharray: 1;
      animation: icon-draw 0.4s ease-out backwards;
    }
    .fall {
      animation: icon-fall 0.35s ease-out backwards;
    }
    .rise {
      animation: icon-rise 0.35s ease-out backwards;
    }
    .go2 {
      animation: icon-go 0.4s ease-out backwards;
    }
    .flip {
      animation: icon-flip 0.4s ease-out;
    }
    .sl1 {
      animation: icon-right 0.4s ease-out backwards;
    }
    .sl2 {
      animation: icon-left 0.4s ease-out backwards;
    }
  }
}
@keyframes icon-pop {
  0% {
    transform: scale(0);
  }
  70% {
    transform: scale(1.15);
  }
}
@keyframes icon-draw {
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
}
@keyframes icon-fall {
  from {
    transform: translateY(-5px);
    opacity: 0;
  }
}
@keyframes icon-rise {
  from {
    transform: translateY(5px);
    opacity: 0;
  }
}
@keyframes icon-go {
  from {
    transform: translateX(-6px);
    opacity: 0.2;
  }
}
@keyframes icon-flip {
  50% {
    transform: scaleX(0.1);
  }
}
@keyframes icon-right {
  from {
    transform: translateX(5px);
  }
}
@keyframes icon-left {
  from {
    transform: translateX(-5px);
  }
}
</style>
