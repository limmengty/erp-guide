<script setup lang="ts">
import { computed } from 'vue'
import { useGuideText } from '@/composables/useGuideText'
import { isCash, isNumber, metersAfter, toNumber } from '@/lib/flow'
import { useGuideStore } from '@/stores/guide'

const MAX_CELLS = 60
const { list, status } = useGuideText()
const guide = useGuideStore()

const highest = (i: number) => {
  const { current, steps } = guide
  const cash = isCash(current.meters[i]!)
  const all = [current.meters, ...steps.map((_, n) => metersAfter(current, steps, n + 1))]
  const values = all.flatMap((row) => (cash ? row.filter(isCash) : [row[i]!]))
  return Math.max(...values.map(toNumber), 1)
}
const meters = computed(() => {
  const names = list(`${guide.current.key}.meters`)
  const now = guide.arrived ? guide.after : guide.before
  return names.map((name, i) => {
    const [before, value] = [guide.before[i]!, now[i]!]
    const [a, b, top] = [toNumber(before), toNumber(value), highest(i)]
    const changed = !!guide.step && before !== value
    const [low, high] = changed ? [Math.min(a, b), Math.max(a, b)] : [b, b]
    const cells = !isCash(guide.current.meters[i]!) && top <= MAX_CELLS && !guide.current.bars?.includes(i)
    const kind = !isNumber(value) ? 'text' : cells ? 'cells' : 'bar'
    return { name, before, value, changed, low, high, top, kind, grows: b > a }
  })
})
const cellClass = (n: number, m: (typeof meters.value)[number]) =>
  n <= m.low ? 'full' : m.changed && n <= m.high ? (m.grows ? 'new' : 'gone') : ''
</script>

<template>
  <dl class="card numbers" :style="{ '--n': meters.length }">
    <div v-for="meter in meters" :key="meter.name">
      <dt>{{ meter.name }}</dt>
      <dd :key="String(meter.value)" :class="{ changed: meter.changed }">
        <span v-if="meter.changed" class="dim">{{ status(meter.before) }} → </span>{{ status(meter.value) }}
      </dd>
      <div v-if="meter.kind === 'cells'" class="cells" aria-hidden="true">
        <i v-for="n in meter.top" :key="n" :class="cellClass(n, meter)" />
      </div>
      <div v-else-if="meter.kind === 'bar'" class="amount" aria-hidden="true">
        <i :style="{ width: `${(meter.low / meter.top) * 100}%` }" />
        <i
          :class="meter.grows ? 'new' : 'gone'"
          :style="{ width: `${((meter.high - meter.low) / meter.top) * 100}%` }"
        />
      </div>
    </div>
  </dl>
</template>

<style scoped>
.numbers {
  display: grid;
  grid-template-columns: repeat(var(--n), minmax(0, 1fr));
  padding: 16px 8px;
}
.numbers > div {
  padding: 0 16px;
}
.numbers > div + div {
  border-left: 1px solid var(--line);
}
dt {
  color: var(--dim);
  font-size: var(--text-s);
}
dd {
  font-size: var(--text-3xl);
  font-weight: 500;
  line-height: 1.35;
  letter-spacing: -0.02em;
}
dd .dim {
  font-weight: 400;
}
dd.changed {
  animation: changed 0.24s var(--ease);
}
.cells {
  display: grid;
  grid-template-columns: repeat(20, 7px);
  gap: 2px;
  margin-top: 8px;
}
.cells i {
  height: 7px;
  border: 1px solid var(--line2);
  border-radius: var(--round-xs);
  transition:
    background-color 0.2s,
    border-color 0.2s;
}
.cells .full {
  background: var(--dim);
  border-color: var(--dim);
}
.cells .new {
  background: var(--acc);
  border-color: var(--acc);
}
.cells .gone {
  border-color: var(--acc);
  border-style: dashed;
}
.amount {
  display: flex;
  height: 7px;
  margin-top: 8px;
  overflow: hidden;
  border-radius: var(--round-xs);
  background: var(--g2);
}
.amount i {
  background: var(--dim);
  transition: width 0.3s;
}
.amount .new {
  background: var(--acc);
}
.amount .gone {
  background: repeating-linear-gradient(135deg, var(--acc) 0 2px, transparent 2px 5px);
}
@keyframes changed {
  from {
    opacity: 0.25;
    transform: translateY(5px);
  }
}
@media (max-width: 560px) {
  .numbers {
    padding: 12px 4px;
  }
  .numbers > div {
    padding: 0 10px;
  }
  dd {
    font-size: var(--text-xl);
  }
  .cells {
    grid-template-columns: repeat(10, 6px);
  }
  .cells i {
    height: 6px;
  }
}
</style>
