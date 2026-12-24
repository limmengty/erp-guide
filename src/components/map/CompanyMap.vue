<script setup lang="ts">
import { useElementSize, useMediaQuery, usePreferredReducedMotion } from '@vueuse/core'
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useGuideText } from '@/composables/useGuideText'
import { useMapCamera } from '@/composables/useMapCamera'
import { useMapGestures } from '@/composables/useMapGestures'
import { useStepStory, type Story } from '@/composables/useStepStory'
import { buildingsOf, mapOf } from '@/content'
import { toNumber } from '@/lib/flow'
import { cargoShapes, drawBuilding, drawPile, drawSlab } from '@/map/art'
import { pathOf } from '@/map/geometry'
import { isForward } from '@/map/placement'
import { buildScene, scaleFor, type PlaceState, type Scene } from '@/map/scene'
import { useGuideStore } from '@/stores/guide'
import { usePlayerStore } from '@/stores/player'
import { useSettingsStore } from '@/stores/settings'
import type { Box } from '@/types/guide'
import MapToolbar from './MapToolbar.vue'
import { MapShapes } from './MapShapes'

const guide = useGuideStore()
const player = usePlayerStore()
const settings = useSettingsStore()
const { t, placeLabel, doc } = useGuideText()

const svg = ref<SVGSVGElement | null>(null)
const { width, height } = useElementSize(svg)
const small = useMediaQuery('(max-width: 560px)')
const motion = usePreferredReducedMotion()
const still = computed(() => motion.value === 'reduce')

const scene = shallowRef<Scene | null>(null)
const whole = ref(false)
const free = shallowRef<Box | null>(null)
const pointed = ref('')
const cargoKey = ref('')
const receiver = ref('')
const receiverDelay = ref('0s')

const camera = useMapCamera(svg, still)
const story = useStepStory(svg, still, () => (guide.arrived = true))

const map = computed(() => mapOf(guide.company))
const buildings = computed(() => buildingsOf(guide.company))
const labels = computed(() =>
  Object.fromEntries(Object.keys(buildings.value).map((id) => [id, placeLabel(id)])),
)
const roadWords = computed(() => ({
  orders: t('ui.road.orders'),
  goods: t(guide.company === 'serv' ? 'ui.road.work' : 'ui.road.goods'),
  money: t('ui.road.money'),
}))
const art = computed(() =>
  Object.fromEntries(
    Object.entries(buildings.value).map(([id, kind]) => [id, drawBuilding(kind, map.value.places[id]!)]),
  ),
)
const slabs = computed(() =>
  map.value.slabs
    .filter((_, i) => i > 0 || buildings.value.sup)
    .flatMap(({ area, tone }) => drawSlab(area, tone)),
)
const pile = computed(() => {
  const at = map.value.places.wh
  if (!guide.current.pile || !at || !buildings.value.wh) return []
  return drawPile(toNumber((guide.arrived ? guide.after : guide.before)[0] ?? 0), at)
})

/** One key for each step on screen: a new key tells its story once. */
const stepKey = computed(() =>
  guide.step ? [guide.current.key, guide.choice, guide.index, guide.replays].join('/') : '',
)
const caseView = computed(() => [guide.current.key, guide.focus, !!guide.step].join('/'))
let told = { key: '', base: '', index: 0, to: '', kind: '', caseView: '' }
let cargoCount = 0

const render = async (quick = false) => {
  if (!width.value || !height.value) return
  const { step, index } = guide
  const base = [guide.current.key, guide.choice].join('/')
  const isNew = !!step && stepKey.value !== told.key
  const wentBack = isNew && told.base === base && index < told.index

  scene.value = buildScene({
    map: map.value,
    buildings: buildings.value,
    labels: labels.value,
    words: roadWords.value,
    steps: guide.steps,
    index,
    place: guide.focus,
    docName: step ? doc(step.doc) : '',
    size: { width: width.value, height: height.value },
    small: small.value,
    whole: whole.value,
    free: free.value,
    current: told.caseView === caseView.value ? camera.target() : null,
  })
  const { view, k, rest } = scene.value
  const cameraSeconds = camera.flyTo(view, k, quick)

  if (!step || !rest) {
    story.reset()
    told = { key: '', base, index: 0, to: '', kind: '', caseView: caseView.value }
    guide.arrived = true
    receiver.value = ''
    await nextTick()
    camera.repaint()
    return
  }

  let next: Story | null = null
  if (isNew) {
    // The same paper goes on when the last receiver now gives it to the next person.
    const kind = `${base}/${step.cargo}`
    const carriesOn = !wentBack && story.carries() && told.kind === kind && told.to === step.from
    if (!carriesOn) {
      story.reset()
      cargoCount++
    }
    cargoKey.value = `cargo-${cargoCount}`
    const road = step.road ? map.value.roads[step.road]!.line : null
    next = {
      line: road && (isForward(map.value, step) ? road : [...road].reverse()),
      rest: rest.at,
      left: rest.left,
      cameraSeconds,
      skip: wentBack,
    }
    const { wait, travel } = story.plan(next)
    guide.arrived = wait + travel === 0
    receiver.value = step.to === step.from ? '' : step.to
    receiverDelay.value = `${Math.max(0, wait + travel - 0.12).toFixed(2)}s`
    told = { key: stepKey.value, base, index, to: step.to, kind, caseView: caseView.value }
  }
  told.caseView = caseView.value
  await nextTick()
  camera.repaint()
  if (next) story.play(next)
  else if (guide.arrived) story.play({ line: null, rest: rest.at, left: 0, cameraSeconds: 0, skip: true })
}

const { dragging, zoomed } = useMapGestures(svg, {
  view: () => camera.view(),
  full: () => scene.value?.full ?? map.value.full,
  bounds: () => map.value.full,
  onStart: () => player.stop(),
  onMove: (view) => {
    free.value = view
    camera.jumpTo(view, scaleFor(view, width.value))
  },
  onRest: () => render(),
})
const zoom = (factor: number) => {
  const view = camera.target()
  if (!view) return
  player.stop()
  free.value = zoomed(view, factor)
  render(true)
}
const fit = () => {
  free.value = null
  render(true)
}
const toggleWhole = () => {
  whole.value = !whole.value
  free.value = null
}
defineExpose({ zoom, fit })

watch([stepKey, caseView, () => guide.index, whole, () => settings.textVersion, small], (now, old) => {
  if (now[0] !== old[0] || now[1] !== old[1]) free.value = null
  render()
})
watch([width, height], ([w, h], [before]) => {
  if (!w || !h) return
  camera.resize(before, w, h)
  free.value = null
  render(true)
})
onBeforeUnmount(() => (guide.arrived = true))

const placeClass = (id: string, state: PlaceState) => ({
  ...state,
  receives: receiver.value === id,
  hinted: guide.hinted === id,
})
const roadClass = (ends: string[]) => ({
  pointed: !!pointed.value && !guide.index && !guide.focus && ends.includes(pointed.value),
})
/** The line is drawn from the giver, so its path starts there. */
const activePath = ({ id, d }: { id: string; d: string }) =>
  guide.step && !isForward(map.value, guide.step) ? pathOf([...map.value.roads[id]!.line].reverse()) : d
const openPlace = (id: string) => {
  if (guide.view === 'person') return guide.openPerson(id)
  if (guide.place === id) return guide.closePlace()
  return player.openPlace(id)
}
</script>

<template>
  <div class="stage">
    <svg
      ref="svg"
      class="map"
      role="group"
      :aria-label="t('ui.map.label')"
      :class="{
        near: scene?.near || free,
        focused: guide.step || guide.focus,
        free,
        dragging,
        stepping: guide.step,
      }"
      :style="{ '--arrive': receiverDelay }"
    >
      <template v-if="scene">
        <g><MapShapes :shapes="slabs" /></g>
        <TransitionGroup tag="g" name="fade">
          <path
            v-for="road in scene.roads"
            :key="road.id"
            class="road"
            :class="roadClass(road.ends)"
            :d="road.d"
          />
        </TransitionGroup>
        <TransitionGroup tag="g" name="fade">
          <path v-for="road in scene.roads" :key="road.id" class="road-dash" :d="road.d" />
        </TransitionGroup>
        <TransitionGroup tag="g" name="fade">
          <path v-for="road in scene.past" :key="road.id" class="road-past" :d="road.d" />
        </TransitionGroup>
        <TransitionGroup tag="g" name="leave">
          <path
            v-for="road in scene.active"
            :key="road.id + (stepKey || guide.focus)"
            class="road-active"
            :d="activePath(road)"
          />
        </TransitionGroup>
        <TransitionGroup tag="g" name="leave">
          <path
            v-if="scene.arrow"
            :key="stepKey"
            class="arrow"
            d="M-8 -8L9 0L-8 8z"
            :transform="`translate(${scene.arrow.at.join(' ')}) rotate(${scene.arrow.angle})`"
          />
        </TransitionGroup>
        <TransitionGroup tag="g" name="fade" class="scaled">
          <text
            v-for="word in scene.words"
            :key="word.id"
            class="road-word"
            :class="{ hidden: word.hidden }"
            :x="word.at[0]"
            :y="word.at[1]"
          >
            {{ word.text }}
          </text>
        </TransitionGroup>
        <TransitionGroup tag="g" name="fade">
          <g
            v-for="place in scene.places"
            :key="`${guide.company === 'trade'}${place.id}${place.kind}`"
            class="place"
            :class="placeClass(place.id, place.state)"
            :data-place="place.id"
            tabindex="0"
            role="button"
            :aria-label="labels[place.id]!.name"
            @click="openPlace(place.id)"
            @keydown.enter.space.prevent="openPlace(place.id)"
            @pointerenter="pointed = place.id"
            @pointerleave="pointed = ''"
          >
            <MapShapes :shapes="art[place.id]!" />
            <TransitionGroup v-if="place.id === 'wh'" tag="g" name="drop">
              <g v-for="(box, i) in pile" :key="i" class="carton"><MapShapes :shapes="box" /></g>
            </TransitionGroup>
          </g>
        </TransitionGroup>
        <g class="scaled">
          <TransitionGroup tag="g" name="fade">
            <g
              v-for="tag in scene.tags"
              :key="`${guide.company === 'trade'}${tag.id}`"
              class="tag"
              :class="[placeClass(tag.id, tag.state), { hidden: tag.hidden }]"
              :data-place="tag.id"
              :style="{
                transform: `translate(${tag.x}px, calc(${tag.base}px - 25px * var(--k))) scale(var(--k))`,
              }"
              @click="openPlace(tag.id)"
            >
              <rect :x="-tag.width / 2" y="-28" :width="tag.width" height="47" rx="8" />
              <path d="M-6 18L0 25L6 18" />
              <text y="-8">{{ tag.name }}</text>
              <text class="module" y="11">{{ tag.module }}</text>
            </g>
          </TransitionGroup>
          <TransitionGroup tag="g" name="fade">
            <g
              v-for="(at, i) in scene.numbers"
              :key="`${guide.current.key}/${i}`"
              class="number"
              :style="{
                transform: `translate(${at[0]}px, ${at[1]}px) scale(calc(var(--k) * ${small ? 1.2 : 1}))`,
              }"
            >
              <circle r="12" />
              <text y="5">{{ i + 1 }}</text>
            </g>
          </TransitionGroup>
          <TransitionGroup tag="g" name="fade">
            <g
              v-if="scene.chip"
              :key="stepKey"
              class="chip"
              :style="{
                transform: `translate(${scene.chip.at[0]}px, ${scene.chip.at[1]}px) scale(var(--k))`,
              }"
            >
              <rect :x="-scene.chip.width / 2" y="-14" :width="scene.chip.width" height="28" rx="6" />
              <text y="5">{{ doc(guide.step!.doc) }}</text>
            </g>
          </TransitionGroup>
        </g>
        <TransitionGroup tag="g" name="leave">
          <g v-if="guide.step" :key="cargoKey" class="cargo">
            <MapShapes :shapes="cargoShapes[guide.step.cargo]" />
          </g>
        </TransitionGroup>
      </template>
    </svg>
    <MapToolbar :free="!!free" :whole @zoom="zoom" @fit="fit" @whole="toggleWhole" />
  </div>
</template>

<style src="./map.css"></style>
