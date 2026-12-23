<template>
  <div class="afm" role="dialog" aria-label="Atomic force microscope: what I do for fun">
    <header class="afm__bar">
      <p class="afm__title">AFM · what I do for fun</p>
      <p class="afm__mode">Tapping mode · height channel</p>
      <button type="button" class="afm__close" aria-label="Close the microscope" @click="$emit('close')">×</button>
    </header>

    <div class="afm__body">
      <div class="afm__screen">
        <svg viewBox="0 0 1000 420" preserveAspectRatio="none" class="afm__svg" role="img" :aria-label="summary">
          <defs>
            <linearGradient id="afm-height" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#ffd27a" />
              <stop offset="0.5" stop-color="#3f8fd0" />
              <stop offset="1" stop-color="#0b2540" />
            </linearGradient>
          </defs>
          <line v-for="line in 9" :key="line" :x1="line * 100" y1="0" :x2="line * 100" y2="420" class="afm__grid" />
          <!-- The surface in cross-section: each thing done for fun is a feature the tip rides over. -->
          <path :d="`${profile} L1000,420 L0,420 Z`" fill="url(#afm-height)" />
          <path :d="profile" class="afm__line" />
          <!-- The cantilever: a beam with a tip that follows the surface, and the laser reflected off it. -->
          <g :transform="`translate(${tipX} ${tipY})`">
            <line x1="0" y1="-10" x2="150" y2="-46" class="afm__beam" />
            <rect x="140" y="-64" width="70" height="26" rx="3" class="afm__holder" />
            <path d="M-9,-12 L9,-12 L0,0 Z" class="afm__tip" />
            <line x1="40" y1="-22" x2="-60" y2="-260" class="afm__laser" />
            <line x1="40" y1="-22" x2="150" y2="-260" class="afm__laser" />
          </g>
        </svg>

        <p class="afm__readout" aria-hidden="true">
          X <strong>{{ (tipX / 10).toFixed(1) }}</strong> µm &nbsp; Z <strong>{{ ((330 - tipY) / 2.4).toFixed(0) }}</strong> nm
        </p>

        <!-- One marker per feature, placed over its peak. -->
        <button
          v-for="(item, index) in funStops"
          :key="item.name"
          type="button"
          class="afm__marker"
          :class="{ 'afm__marker--on': index === picked }"
          :style="{ left: `${peaks[index] / 10}%` }"
          @click="pick(index)"
        >
          {{ item.name }}
        </button>

        <p v-if="!funStops.length" class="afm__empty">
          <strong>No sample loaded yet.</strong>
          The list of things I do for fun is still being written. The tip is scanning a bare surface for now.
        </p>
      </div>

      <aside v-if="current" class="afm__card">
        <p class="afm__label">Feature {{ picked + 1 }} of {{ funStops.length }}<template v-if="current.since"> · since {{ current.since }}</template></p>
        <h2 class="afm__name">{{ current.name }}</h2>
        <p class="afm__text">{{ current.line }}</p>
        <ul v-if="current.notes?.length" class="afm__notes">
          <li v-for="note in current.notes" :key="note">{{ note }}</li>
        </ul>
        <div class="afm__nav">
          <button type="button" class="afm__btn" @click="pick((picked - 1 + funStops.length) % funStops.length)">← Previous</button>
          <button type="button" class="afm__btn afm__btn--go" @click="pick((picked + 1) % funStops.length)">Next →</button>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
// The atomic force microscope: a cantilever with a sharp tip rides over a surface and traces its
// height. Here each thing done for fun is one feature on that surface. Picking a feature sends the
// tip to it and shows what it is. The list lives in data/funStops.js; while it is empty the tip
// scans a bare surface and the screen says so.
import { funStops } from "@/data/funStops.js";

defineEmits<{ (event: "close"): void }>();

const BASE = 330; // height of the bare surface in the drawing
const picked = ref(funStops.length ? 0 : -1);
const current = computed(() => (picked.value >= 0 ? funStops[picked.value] : null));

// Where each feature's peak sits along the scan line.
const peaks = funStops.map((_, index) => ((index + 1) / (funStops.length + 1)) * 1000);

// Surface height at a point along the line: gentle roughness, plus a rounded hill for each feature.
function surface(x: number) {
  let y = BASE - 6 * Math.sin(x * 0.045) - 4 * Math.sin(x * 0.11 + 1);
  peaks.forEach((peak, index) => {
    const tall = 120 + (index % 3) * 35;
    y -= tall * Math.exp(-((x - peak) ** 2) / (2 * 34 ** 2));
  });
  return y;
}
const profile = Array.from({ length: 201 }, (_, step) => `${step === 0 ? "M" : "L"}${step * 5},${surface(step * 5).toFixed(1)}`).join(" ");

// The tip: it sweeps back and forth on its own, and glides to a feature when one is picked.
const tipX = ref(60);
const tipY = computed(() => surface(tipX.value));
let goal: number | null = funStops.length ? peaks[0] : null;
let heading = 1;
let frame = 0;
let still = false;

function pick(index: number) {
  picked.value = index;
  goal = peaks[index];
  if (still) tipX.value = goal;
}

function step() {
  if (goal !== null) {
    tipX.value += (goal - tipX.value) * 0.08;
  } else {
    tipX.value += heading * 3;
    if (tipX.value > 940 || tipX.value < 60) heading *= -1;
  }
  frame = requestAnimationFrame(step);
}

const summary = funStops.length ? `A surface with ${funStops.length} features, one for each thing I do for fun.` : "A bare surface.";

function onKey(event: KeyboardEvent) {
  if (!funStops.length) return;
  if (event.key === "ArrowRight") pick((picked.value + 1) % funStops.length);
  if (event.key === "ArrowLeft") pick((picked.value - 1 + funStops.length) % funStops.length);
}

onMounted(() => {
  still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) tipX.value = goal ?? 500;
  else frame = requestAnimationFrame(step);
  window.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  window.removeEventListener("keydown", onKey);
});
</script>

<style scoped>
.afm {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #22303c;
  background: #0b1620;
  color: #e6eef5;
  cursor: default;
}

.afm__bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 10px 8px 16px;
  background: #101f2c;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.8rem;
}

.afm__title {
  margin: 0;
  font-weight: 600;
}

.afm__mode {
  margin: 0 auto 0 0;
  color: #8fa6b8;
}

.afm__close {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #8fa6b8;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.afm__close:hover {
  background: rgba(230, 238, 245, 0.12);
  color: #e6eef5;
}

.afm__body {
  flex: 1;
  min-height: 0;
  display: flex;
}

.afm__screen {
  position: relative;
  flex: 1;
  min-width: 0;
  background: #06101a;
}

.afm__svg {
  display: block;
  width: 100%;
  height: 100%;
}

.afm__grid {
  stroke: rgba(77, 184, 255, 0.1);
  vector-effect: non-scaling-stroke;
}

.afm__line {
  fill: none;
  stroke: #ffe2a6;
  stroke-width: 2;
  vector-effect: non-scaling-stroke;
}

.afm__beam {
  stroke: #c9d0d3;
  stroke-width: 6;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
}

.afm__holder {
  fill: #5d6b74;
}

.afm__tip {
  fill: #e6eef5;
}

.afm__laser {
  stroke: rgba(255, 67, 56, 0.75);
  stroke-width: 1.5;
  vector-effect: non-scaling-stroke;
}

.afm__readout {
  position: absolute;
  top: 12px;
  left: 12px;
  margin: 0;
  padding: 8px 12px;
  border: 1px solid rgba(230, 238, 245, 0.14);
  border-radius: 8px;
  background: rgba(6, 16, 26, 0.7);
  backdrop-filter: blur(8px);
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  color: #c6d4df;
}

.afm__readout strong {
  color: #ffd27a;
}

.afm__marker {
  position: absolute;
  bottom: 12px;
  transform: translateX(-50%);
  max-width: 150px;
  padding: 6px 12px;
  border: 1px solid rgba(230, 238, 245, 0.3);
  border-radius: 999px;
  background: rgba(6, 16, 26, 0.85);
  color: #e6eef5;
  font: inherit;
  font-size: 0.82rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}

.afm__marker:hover,
.afm__marker--on {
  border-color: #ffd27a;
  color: #ffd27a;
}

.afm__empty {
  position: absolute;
  left: 50%;
  top: 34%;
  transform: translate(-50%, -50%);
  width: min(460px, calc(100% - 32px));
  margin: 0;
  padding: 16px 18px;
  border: 1px dashed rgba(230, 238, 245, 0.35);
  border-radius: 10px;
  background: rgba(6, 16, 26, 0.8);
  color: #c6d4df;
  line-height: 1.5;
  text-align: center;
}

.afm__empty strong {
  display: block;
  margin-bottom: 4px;
  color: #e6eef5;
}

.afm__card {
  width: min(340px, 40%);
  padding: 20px;
  overflow-y: auto;
  border-left: 1px solid rgba(230, 238, 245, 0.14);
  background: #0e1b27;
}

.afm__label {
  margin: 0;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #4db8ff;
}

.afm__name {
  margin: 8px 0 0;
  font-size: 1.5rem;
  line-height: 1.15;
}

.afm__text {
  margin: 10px 0 0;
  line-height: 1.55;
  color: #c6d4df;
}

.afm__notes {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.afm__notes li {
  padding: 5px 10px;
  border: 1px solid rgba(255, 210, 122, 0.5);
  border-radius: 999px;
  font-size: 0.82rem;
  color: #ffd27a;
}

.afm__nav {
  display: flex;
  gap: 8px;
  margin-top: 18px;
}

.afm__btn {
  padding: 8px 14px;
  border: 1px solid rgba(230, 238, 245, 0.3);
  border-radius: 999px;
  background: transparent;
  color: #e6eef5;
  font: inherit;
  cursor: pointer;
}

.afm__btn--go {
  border-color: #ffd27a;
  background: #ffd27a;
  color: #1a1204;
}

@media (max-width: 899px) {
  .afm {
    position: static;
    margin-top: 10px;
  }

  .afm__body {
    flex-direction: column;
  }

  .afm__screen {
    aspect-ratio: 5 / 3;
  }

  .afm__card {
    width: auto;
    border-left: 0;
    border-top: 1px solid rgba(230, 238, 245, 0.14);
  }
}
</style>
