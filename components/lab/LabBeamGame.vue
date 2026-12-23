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
          <defs>
            <clipPath id="beam-coil">
              <circle :cx="COIL_X" :cy="COIL_Y" :r="COIL_R - 8" />
            </clipPath>
            <radialGradient id="beam-bulb">
              <stop offset="0.7" stop-color="rgba(125, 249, 198, 0)" />
              <stop offset="1" stop-color="rgba(160, 220, 255, 0.16)" />
            </radialGradient>
          </defs>
          <!-- The far coil, a little offset, so the pair reads as two rings one behind the other. -->
          <circle :cx="COIL_X + 14" :cy="COIL_Y - 9" :r="COIL_R" class="beam__coil beam__coil--far" />
          <!-- The glass bulb the beam travels in, between the coils. -->
          <circle :cx="COIL_X" :cy="COIL_Y" :r="COIL_R - 8" fill="url(#beam-bulb)" />
          <!-- The field exists only inside the coils: dots for out of the screen, crosses for into it. -->
          <g clip-path="url(#beam-coil)">
            <template v-for="row in 7" :key="`r${row}`">
              <text v-for="col in 11" :key="`f${row}-${col}`" :x="col * 50" :y="row * 50 - 14" class="beam__field" :style="{ opacity: Math.abs(field) / 12 + 0.06 }">
                {{ field >= 0 ? "•" : "×" }}
              </text>
            </template>
          </g>
          <rect x="0" :y="H / 2 - 16" width="26" height="32" rx="4" class="beam__gun" />
          <!-- The beam: a faint track with the particles themselves streaming along it. -->
          <polyline :points="trail" class="beam__glow" />
          <polyline :points="trail" class="beam__line" />
          <circle v-for="(spot, index) in particles" :key="index" :cx="spot[0]" :cy="spot[1]" r="4.5" class="beam__particle" />
          <!-- The near coil, drawn over the beam, with its windings. -->
          <circle :cx="COIL_X" :cy="COIL_Y" :r="COIL_R" class="beam__coil" />
          <circle :cx="COIL_X" :cy="COIL_Y" :r="COIL_R" class="beam__winding" />
          <g :transform="`translate(${Math.max(18, Math.min(W - 18, target[0]))} ${Math.max(18, Math.min(H - 18, target[1]))})`">
            <circle r="16" class="beam__det" :class="{ 'beam__det--lit': hit }" />
            <circle r="6" class="beam__eye" :class="{ 'beam__eye--lit': hit }" />
          </g>
        </svg>
      </div>

      <div class="beam__panel">
        <label class="beam__knob">
          <span>Field strength <b>{{ field > 0 ? "+" : "" }}{{ field.toFixed(1) }} mT</b></span>
          <input v-model.number="field" type="range" min="-10" max="10" step="0.5" :disabled="hit || current.lock === 'B'" />
          <em v-if="current.lock === 'B'">Locked this round</em>
        </label>
        <label class="beam__knob">
          <span>Particle speed <b>{{ speed.toFixed(2) }} × 10⁷ m/s</b></span>
          <input v-model.number="speed" type="range" min="0.5" max="2" step="0.25" :disabled="hit || current.lock === 'V'" />
          <em v-if="current.lock === 'V'">Locked this round</em>
        </label>
        <p class="beam__law">r = m v / (q B) &nbsp;·&nbsp; faster or weaker field = wider curve</p>
        <template v-if="hit">
          <p class="beam__win">Detector hit.</p>
          <button v-if="round < rounds.length - 1" type="button" class="beam__btn" @click="load(round + 1)">Next round →</button>
          <button v-else type="button" class="beam__btn" @click="load(0)">All {{ rounds.length }} done · play again</button>
        </template>
        <p v-else class="beam__note">
          Between the two copper coils the field bends the stream of electrons into a curve. A stronger field bends it tighter, faster particles bend less, and reversing the field bends it the other way. Set the field and the speed so the stream lands on the detector.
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

// The coils, seen face on: the field fills the circle between them and is zero outside it.
const COIL_X = 300;
const COIL_Y = 180;
const COIL_R = 168;

// Follows the beam from the gun until it leaves the chamber. It travels straight until it enters the
// coils, curves while inside them, and goes straight again once out.
function fly(tesla: number, pace: number) {
  const points: [number, number][] = [[26, H / 2]];
  let x = 26;
  let y = H / 2;
  let heading = 0;
  const stepLength = 4;
  for (let step = 0; step < 900; step++) {
    if (tesla !== 0 && Math.hypot(x - COIL_X, y - COIL_Y) < COIL_R) heading -= (stepLength * tesla) / (SCALE * pace);
    x += Math.cos(heading) * stepLength;
    y += Math.sin(heading) * stepLength;
    points.push([x, y]);
    if (x <= 0 || x >= W || y <= 0 || y >= H) break;
  }
  return points;
}
const endOf = (tesla: number, pace: number) => fly(tesla, pace).at(-1)!;

// Each round's detector sits where one field strength and speed send the beam. Some rounds lock one
// of the two controls at its answer, so the other has to do the work.
type Round = { field: number; speed: number; lock: "B" | "V" | null };
const rounds: Round[] = [
  { field: 3, speed: 1, lock: null },
  { field: 6, speed: 1.5, lock: "B" },
  { field: -4.5, speed: 1, lock: null },
  { field: -8, speed: 0.75, lock: "B" },
  { field: 5, speed: 2, lock: "V" },
];
const round = ref(0);
const field = ref(0);
const speed = ref(1);
const current = computed(() => rounds[round.value]);
function load(index: number) {
  round.value = index;
  const next = rounds[index];
  // A locked control starts on its answer. The free ones start away from theirs.
  field.value = next.lock === "B" ? next.field : 0;
  speed.value = next.lock === "V" ? next.speed : next.lock === "B" ? (next.speed > 1 ? 0.5 : 2) : 1;
}

const target = computed(() => endOf(current.value.field, current.value.speed));
const flight = computed(() => fly(field.value, speed.value));
const trail = computed(() => flight.value.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" "));
const hit = computed(() => {
  const [x, y] = flight.value.at(-1)!;
  return Math.hypot(x - target.value[0], y - target.value[1]) < 10;
});

// The particles: a stream of electrons spaced along the track, all moving away from the gun.
const SPACING = 9; // track points between one particle and the next
const drift = ref(0);
const particles = computed(() => {
  const points = flight.value;
  const spots: [number, number][] = [];
  for (let at = drift.value % SPACING; at < points.length - 1; at += SPACING) {
    const index = Math.floor(at);
    const part = at - index;
    spots.push([
      points[index][0] + (points[index + 1][0] - points[index][0]) * part,
      points[index][1] + (points[index + 1][1] - points[index][1]) * part,
    ]);
  }
  return spots;
});
let frame = 0;
function stream() {
  // Faster particles stream along the track faster.
  drift.value += 0.55 * speed.value;
  frame = requestAnimationFrame(stream);
}
onMounted(() => {
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) frame = requestAnimationFrame(stream);
});
onBeforeUnmount(() => cancelAnimationFrame(frame));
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
.beam__line { fill: none; stroke: rgba(125, 249, 198, 0.45); stroke-width: 1.5; }
.beam__glow { fill: none; stroke: rgba(125, 249, 198, 0.16); stroke-width: 12; }
.beam__particle { fill: #d9fff0; filter: drop-shadow(0 0 5px #7df9c6); }
.beam__coil { fill: none; stroke: #b87333; stroke-width: 14; }
.beam__coil--far { stroke: #6e4520; }
.beam__winding { fill: none; stroke: rgba(255, 214, 170, 0.55); stroke-width: 14; stroke-dasharray: 2 5; }
.beam__det { fill: #0c0e0f; stroke: #7d888d; stroke-width: 3; }
.beam__det--lit { stroke: #ffb020; }
.beam__eye { fill: #2a3033; }
.beam__eye--lit { fill: #ffb020; }
.beam__panel { display: flex; flex-direction: column; gap: 14px; }
.beam__knob { display: flex; flex-direction: column; gap: 6px; color: #9ba8a1; }
.beam__knob span { display: flex; justify-content: space-between; }
.beam__knob b { color: #e8eeeb; font-weight: 600; }
.beam__knob input { width: 100%; accent-color: #3ddc97; }
.beam__knob em { font-style: normal; color: #ffb020; }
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
