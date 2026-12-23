<template>
  <div class="gas" role="dialog" aria-label="Gas law game">
    <header class="gas__bar">
      <p class="gas__title">Gas cylinders · hit the pressure</p>
      <p class="gas__status">Round {{ round + 1 }} of {{ rounds.length }}</p>
      <button type="button" class="gas__close" aria-label="Close the game" @click="$emit('close')">×</button>
    </header>

    <div class="gas__body">
      <div class="gas__view">
        <svg viewBox="0 0 300 360" class="gas__svg" role="img" :aria-label="`Pressure ${pressure.toFixed(1)} atmospheres`">
          <!-- The cylinder. The piston sits lower when the volume is smaller. -->
          <rect x="70" y="30" width="160" height="300" rx="10" class="gas__wall" />
          <rect x="74" :y="pistonY" width="152" :height="326 - pistonY" class="gas__chamber" :style="{ fill: heat }" />
          <rect x="74" :y="pistonY - 14" width="152" height="14" rx="3" class="gas__piston" />
          <rect x="143" y="6" width="14" :height="pistonY - 14" class="gas__rod" />
          <circle v-for="(dot, index) in dots" :key="index" :cx="dot.x" :cy="dot.y" r="4" class="gas__dot" />
        </svg>

        <div class="gas__gauge">
          <p class="gas__read">{{ pressure.toFixed(1) }} <span>atm</span></p>
          <div class="gas__meter" aria-hidden="true">
            <div class="gas__fill" :class="{ 'gas__fill--hit': hit }" :style="{ width: `${Math.min(100, (pressure / 25) * 100)}%` }" />
            <i class="gas__mark" :style="{ left: `${(current.target / 25) * 100}%` }" />
          </div>
          <p class="gas__goal">Target <strong>{{ current.target.toFixed(1) }} atm</strong></p>
        </div>
      </div>

      <div class="gas__panel">
        <label class="gas__knob">
          <span>Temperature <b>{{ temperature }} K</b></span>
          <input v-model.number="temperature" type="range" min="200" max="600" step="20" :disabled="hit || current.lock === 'T'" />
          <em v-if="current.lock === 'T'">Locked this round</em>
        </label>
        <label class="gas__knob">
          <span>Volume <b>{{ volume.toFixed(1) }} L</b></span>
          <input v-model.number="volume" type="range" min="1" max="10" step="0.5" :disabled="hit || current.lock === 'V'" />
          <em v-if="current.lock === 'V'">Locked this round</em>
        </label>

        <p class="gas__law">P = nRT / V &nbsp;·&nbsp; n = 1 mol</p>

        <template v-if="hit">
          <p class="gas__win">On target.</p>
          <button v-if="round < rounds.length - 1" type="button" class="gas__btn" @click="load(round + 1)">Next round →</button>
          <button v-else type="button" class="gas__btn" @click="load(0)">All {{ rounds.length }} done · play again</button>
        </template>
        <p v-else class="gas__note">
          Heat the gas or squeeze it until the gauge sits on the target. Hotter and smaller both raise the pressure.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// A gas-law game for the cylinders. One mole of ideal gas sits under a piston. The player sets the
// temperature and the volume, and the pressure follows P = nRT / V. Each round has a target pressure,
// and some rounds lock one of the two controls. Every target is reachable with the slider steps.
defineEmits<{ (event: "close"): void }>();

const R = 0.082057; // litre atmospheres per mole kelvin

// lock: the control that cannot be moved this round. start: where the controls begin.
type Round = { target: number; lock: "T" | "V" | null; start: [number, number] };
const at = (kelvin: number, litres: number) => (R * kelvin) / litres;
const rounds: Round[] = [
  { target: at(300, 3), lock: "T", start: [300, 8] },
  { target: at(520, 5), lock: "V", start: [240, 5] },
  { target: at(400, 2), lock: null, start: [260, 9] },
  { target: at(600, 2.5), lock: "T", start: [600, 9.5] },
  { target: at(360, 1.5), lock: null, start: [560, 7] },
];

const round = ref(0);
const temperature = ref(300);
const volume = ref(8);
const current = computed(() => rounds[round.value]);

function load(index: number) {
  round.value = index;
  [temperature.value, volume.value] = rounds[index].start;
}
load(0);

const pressure = computed(() => at(temperature.value, volume.value));
const hit = computed(() => Math.abs(pressure.value - current.value.target) / current.value.target < 0.015);

// Where the piston sits: the chamber runs from the piston down to y = 326.
const pistonY = computed(() => 326 - 30 - (volume.value / 10) * 250);
// Cold gas is blue, hot gas is red.
const heat = computed(() => {
  const warm = (temperature.value - 200) / 400;
  return `rgba(${Math.round(60 + 195 * warm)}, ${Math.round(120 - 40 * warm)}, ${Math.round(230 - 180 * warm)}, 0.28)`;
});

// The molecules: they bounce around the chamber, faster when the gas is hotter.
const dots = ref(Array.from({ length: 26 }, () => ({ x: 150, y: 300, dx: Math.random() * 2 - 1, dy: Math.random() * 2 - 1 })));
let frame = 0;
function step() {
  const speed = 1.2 + ((temperature.value - 200) / 400) * 4.2;
  const top = pistonY.value + 6;
  for (const dot of dots.value) {
    dot.x += dot.dx * speed;
    dot.y += dot.dy * speed;
    if (dot.x < 80 || dot.x > 220) dot.dx *= -1;
    if (dot.y < top || dot.y > 320) dot.dy *= -1;
    dot.x = Math.max(80, Math.min(220, dot.x));
    dot.y = Math.max(top, Math.min(320, dot.y));
  }
  frame = requestAnimationFrame(step);
}
onMounted(() => {
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) frame = requestAnimationFrame(step);
  // Spread the molecules out through the chamber to begin with.
  for (const dot of dots.value) {
    dot.x = 80 + Math.random() * 140;
    dot.y = pistonY.value + 6 + Math.random() * (314 - pistonY.value);
  }
});
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<style scoped>
.gas {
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

.gas__bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 16px;
  background: #1b2023;
}

.gas__title {
  margin: 0;
  font-weight: 600;
}

.gas__status {
  margin: 0 0 0 auto;
  color: #9ba8a1;
}

.gas__close {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #9ba8a1;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.gas__close:hover {
  background: rgba(236, 241, 237, 0.12);
  color: #ecf1ed;
}

.gas__body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 290px;
  gap: 16px;
  padding: 16px;
}

.gas__view {
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(200px, 1fr);
  align-items: center;
  gap: 18px;
  padding: 10px 18px;
  border-radius: 10px;
  border: 2px solid #2f3a36;
  background: #0b0e10;
}

.gas__svg {
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
}

.gas__wall {
  fill: #0f1315;
  stroke: #8d9598;
  stroke-width: 4;
}

.gas__chamber {
  transition: fill 0.2s;
}

.gas__piston {
  fill: #c9d0d3;
}

.gas__rod {
  fill: #8b9498;
}

.gas__dot {
  fill: #e8eeeb;
}

.gas__read {
  margin: 0;
  font-size: 2.4rem;
  font-weight: 600;
  line-height: 1;
}

.gas__read span {
  font-size: 1rem;
  color: #9ba8a1;
}

.gas__meter {
  position: relative;
  height: 12px;
  margin-top: 14px;
  border-radius: 999px;
  background: #242b2e;
}

.gas__fill {
  height: 100%;
  border-radius: 999px;
  background: #ffb020;
  transition: width 0.15s;
}

.gas__fill--hit {
  background: #3ddc97;
}

.gas__mark {
  position: absolute;
  top: -5px;
  width: 3px;
  height: 22px;
  background: #ffffff;
}

.gas__goal {
  margin: 12px 0 0;
  color: #9ba8a1;
}

.gas__goal strong {
  color: #e8eeeb;
}

.gas__panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.gas__knob {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #9ba8a1;
}

.gas__knob span {
  display: flex;
  justify-content: space-between;
}

.gas__knob b {
  color: #e8eeeb;
  font-weight: 600;
}

.gas__knob input {
  width: 100%;
  accent-color: #3ddc97;
}

.gas__knob em {
  font-style: normal;
  color: #ffb020;
}

.gas__law {
  margin: 0;
  padding: 8px 10px;
  border: 1px solid rgba(236, 241, 237, 0.16);
  border-radius: 6px;
  color: #e8eeeb;
}

.gas__note {
  margin: 0;
  color: #9ba8a1;
  line-height: 1.5;
}

.gas__win {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #3ddc97;
}

.gas__btn {
  padding: 9px 14px;
  border: 0;
  border-radius: 999px;
  background: #3ddc97;
  color: #06140e;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

@media (max-width: 899px) {
  .gas {
    position: static;
    margin-top: 10px;
  }

  .gas__body,
  .gas__view {
    grid-template-columns: 1fr;
  }

  .gas__svg {
    height: 240px;
  }
}
</style>
