<template>
  <div class="beam" role="dialog" aria-label="Beam and magnet game">
    <header class="beam__bar">
      <p class="beam__title">Beam &amp; magnet · hit the detector</p>
      <p class="beam__status">Round {{ round + 1 }} of {{ rounds.length }}</p>
      <button type="button" class="beam__close" aria-label="Close the game" @click="$emit('close')">×</button>
    </header>

    <div class="beam__body">
      <div class="beam__view">
        <svg :viewBox="`0 0 ${W} ${H}`" class="beam__svg" role="img" :aria-label="hit ? 'The beam hits the detector.' : 'The beam misses the detector.'">
          <!-- The field: dots for a field pointing out of the screen, crosses for into it. -->
          <template v-for="row in 6" :key="`r${row}`">
            <text v-for="col in 11" :key="`f${row}-${col}`" :x="col * 50" :y="row * 50 + 6" class="beam__field" :style="{ opacity: Math.abs(field) / 12 + 0.06 }">
              {{ field >= 0 ? "•" : "×" }}
            </text>
          </template>
          <rect x="0" :y="H / 2 - 16" width="26" height="32" rx="4" class="beam__gun" />
          <polyline :points="trail" class="beam__glow" />
          <polyline :points="trail" class="beam__line" />
          <g :transform="`translate(${target[0]} ${target[1]})`">
            <circle r="16" class="beam__det" :class="{ 'beam__det--lit': hit }" />
            <circle r="6" class="beam__eye" :class="{ 'beam__eye--lit': hit }" />
          </g>
        </svg>
      </div>

      <div class="beam__panel">
        <label class="beam__knob">
          <span>Field strength <b>{{ field > 0 ? "+" : "" }}{{ field.toFixed(1) }} mT</b></span>
          <input v-model.number="field" type="range" min="-10" max="10" step="0.5" :disabled="hit" />
        </label>
        <p class="beam__law">r = m v / (q B)</p>
        <template v-if="hit">
          <p class="beam__win">Detector hit.</p>
          <button v-if="round < rounds.length - 1" type="button" class="beam__btn" @click="load(round + 1)">Next round →</button>
          <button v-else type="button" class="beam__btn" @click="load(0)">All {{ rounds.length }} done · play again</button>
        </template>
        <p v-else class="beam__note">
          The coils' field bends the electron beam into a circle. A stronger field bends it tighter, and reversing the field bends it the other way. Set the field so the beam lands on the detector.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// A beam-steering game. An electron beam enters a uniform magnetic field from the left. The field
// bends it into a circle of radius r = m v / (q B): a stronger field means a tighter circle, and the
// sign of the field sets which way it curves. Each round places a detector on the edge of the
// chamber at the point one particular field strength reaches, so every round can be solved.
defineEmits<{ (event: "close"): void }>();

const W = 600;
const H = 360;
const SCALE = 1500; // radius in drawing units for a field of 1 mT

// Follows the beam from the gun until it leaves the chamber. Returns the points and where it left.
function fly(tesla: number) {
  const points: [number, number][] = [[26, H / 2]];
  let x = 26;
  let y = H / 2;
  let heading = 0;
  const stepLength = 4;
  for (let step = 0; step < 900; step++) {
    if (tesla !== 0) heading -= (stepLength * tesla) / SCALE;
    x += Math.cos(heading) * stepLength;
    y += Math.sin(heading) * stepLength;
    points.push([x, y]);
    if (x <= 0 || x >= W || y <= 0 || y >= H) break;
  }
  return points;
}
const endOf = (tesla: number) => fly(tesla).at(-1)!;

// Each round's detector sits where this field strength sends the beam.
const rounds = [3, -4.5, 6.5, -8, 1.5];
const round = ref(0);
const field = ref(0);
function load(index: number) {
  round.value = index;
  field.value = 0;
}

const target = computed(() => endOf(rounds[round.value]));
const flight = computed(() => fly(field.value));
const trail = computed(() => flight.value.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" "));
const hit = computed(() => {
  const [x, y] = flight.value.at(-1)!;
  return Math.hypot(x - target.value[0], y - target.value[1]) < 12;
});
</script>

<style scoped>
.beam {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #2a3033;
  background: #14181a;
  color: #e8eeeb;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.8rem;
  cursor: default;
}
.beam__bar { display: flex; align-items: center; gap: 14px; padding: 10px 16px; background: #1b2023; }
.beam__title { margin: 0; font-weight: 600; }
.beam__status { margin: 0 0 0 auto; color: #9ba8a1; }
.beam__close { width: 34px; height: 34px; border: 0; border-radius: 999px; background: transparent; color: #9ba8a1; font-size: 1.5rem; line-height: 1; cursor: pointer; }
.beam__close:hover { background: rgba(236, 241, 237, 0.12); color: #ecf1ed; }
.beam__body { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 290px; gap: 16px; padding: 16px; }
.beam__view { min-height: 0; display: flex; padding: 10px; border-radius: 10px; border: 2px solid #2f3a36; background: #050a0c; }
.beam__svg { width: 100%; height: 100%; }
.beam__field { fill: #4db8ff; font-size: 20px; text-anchor: middle; }
.beam__gun { fill: #0c0e0f; stroke: #7df9c6; stroke-width: 2; }
.beam__line { fill: none; stroke: #7df9c6; stroke-width: 3; }
.beam__glow { fill: none; stroke: rgba(125, 249, 198, 0.25); stroke-width: 12; }
.beam__det { fill: #0c0e0f; stroke: #7d888d; stroke-width: 3; }
.beam__det--lit { stroke: #ffb020; }
.beam__eye { fill: #2a3033; }
.beam__eye--lit { fill: #ffb020; }
.beam__panel { display: flex; flex-direction: column; gap: 14px; }
.beam__knob { display: flex; flex-direction: column; gap: 6px; color: #9ba8a1; }
.beam__knob span { display: flex; justify-content: space-between; }
.beam__knob b { color: #e8eeeb; font-weight: 600; }
.beam__knob input { width: 100%; accent-color: #3ddc97; }
.beam__law { margin: 0; padding: 8px 10px; border: 1px solid rgba(236, 241, 237, 0.16); border-radius: 6px; }
.beam__note { margin: 0; color: #9ba8a1; line-height: 1.5; }
.beam__win { margin: 0; font-size: 1rem; font-weight: 600; color: #3ddc97; }
.beam__btn { padding: 9px 14px; border: 0; border-radius: 999px; background: #3ddc97; color: #06140e; font: inherit; font-weight: 600; cursor: pointer; }
@media (max-width: 899px) {
  .beam { position: static; margin-top: 10px; }
  .beam__body { grid-template-columns: 1fr; }
  .beam__view { aspect-ratio: 5 / 3; }
}
</style>
