<template>
  <div class="scope" role="dialog" aria-label="Oscilloscope game">
    <header class="scope__bar">
      <p class="scope__title">Oscilloscope · match the signal</p>
      <p class="scope__status">Signal {{ round + 1 }} of {{ targets.length }}</p>
      <button type="button" class="scope__close" aria-label="Close the game" @click="$emit('close')">×</button>
    </header>

    <div class="scope__body">
      <div class="scope__screen">
        <svg viewBox="0 0 1000 400" preserveAspectRatio="none" class="scope__svg" role="img" :aria-label="`Match ${match} percent`">
          <line v-for="line in 9" :key="`v${line}`" :x1="line * 100" y1="0" :x2="line * 100" y2="400" class="scope__grid" />
          <line v-for="line in 3" :key="`h${line}`" x1="0" :y1="line * 100" x2="1000" :y2="line * 100" class="scope__grid" />
          <path :d="targetPath" class="scope__target" />
          <path :d="ownPath" class="scope__own" :class="{ 'scope__own--locked': locked }" />
        </svg>
        <p class="scope__legend"><i class="scope__key scope__key--target" /> incoming signal <i class="scope__key scope__key--own" /> your generator</p>
      </div>

      <div class="scope__panel">
        <label class="scope__knob">
          <span>Frequency <b>{{ frequency.toFixed(1) }} Hz</b></span>
          <input v-model.number="frequency" type="range" min="1" max="6" step="0.5" :disabled="locked" />
        </label>
        <label class="scope__knob">
          <span>Amplitude <b>{{ amplitude.toFixed(1) }} V</b></span>
          <input v-model.number="amplitude" type="range" min="0.2" max="1" step="0.1" :disabled="locked" />
        </label>
        <label class="scope__knob">
          <span>Phase <b>{{ phase * 30 }}°</b></span>
          <input v-model.number="phase" type="range" min="0" max="11" step="1" :disabled="locked" />
        </label>

        <div class="scope__meter" aria-hidden="true">
          <div class="scope__fill" :class="{ 'scope__fill--locked': locked }" :style="{ width: `${match}%` }" />
        </div>
        <p class="scope__match">{{ locked ? "Locked on" : `Match ${match}%` }}</p>

        <button v-if="locked && round < targets.length - 1" type="button" class="scope__btn" @click="load(round + 1)">Next signal →</button>
        <button v-else-if="locked" type="button" class="scope__btn" @click="load(0)">All {{ targets.length }} matched · play again</button>
        <p v-else class="scope__note">Turn the three controls until your wave sits on top of the incoming one.</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// A signal-matching game on the oscilloscope. The scope shows an incoming sine wave. The player
// sets the frequency, amplitude and phase of their own generator until the two waves coincide.
// The match figure is one minus the mean squared difference of the two waves, scaled to a percentage.
defineEmits<{ (event: "close"): void }>();

// Each target is [frequency in Hz, amplitude in volts, phase in steps of 30 degrees].
const targets: [number, number, number][] = [
  [2, 0.8, 0],
  [3, 0.5, 3],
  [1.5, 1.0, 8],
  [4.5, 0.6, 5],
  [5.5, 0.9, 10],
];

const round = ref(0);
const frequency = ref(1);
const amplitude = ref(0.3);
const phase = ref(0);

function load(index: number) {
  round.value = index;
  // Start well away from the answer.
  frequency.value = targets[index][0] > 3 ? 1 : 6;
  amplitude.value = targets[index][1] > 0.6 ? 0.2 : 1;
  phase.value = (targets[index][2] + 6) % 12;
}
load(0);

const SAMPLES = 240;
function wave(hertz: number, volts: number, steps: number) {
  const values: number[] = [];
  for (let sample = 0; sample <= SAMPLES; sample++) {
    values.push(volts * Math.sin((sample / SAMPLES) * Math.PI * 2 * hertz + (steps * Math.PI) / 6));
  }
  return values;
}
const draw = (values: number[]) =>
  values.map((value, sample) => `${sample === 0 ? "M" : "L"}${((sample / SAMPLES) * 1000).toFixed(1)},${(200 - value * 170).toFixed(1)}`).join("");

const targetWave = computed(() => wave(...targets[round.value]));
const ownWave = computed(() => wave(frequency.value, amplitude.value, phase.value));
const targetPath = computed(() => draw(targetWave.value));
const ownPath = computed(() => draw(ownWave.value));

const match = computed(() => {
  let difference = 0;
  let power = 0;
  for (let sample = 0; sample <= SAMPLES; sample++) {
    difference += (targetWave.value[sample] - ownWave.value[sample]) ** 2;
    power += targetWave.value[sample] ** 2;
  }
  return Math.round(Math.max(0, 1 - difference / (2 * power)) * 100);
});
const locked = computed(() => match.value >= 99);
</script>

<style scoped>
.scope {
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

.scope__bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 16px;
  background: #1b2023;
}

.scope__title {
  margin: 0;
  font-weight: 600;
}

.scope__status {
  margin: 0 0 0 auto;
  color: #9ba8a1;
}

.scope__close {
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

.scope__close:hover {
  background: rgba(236, 241, 237, 0.12);
  color: #ecf1ed;
}

.scope__body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 280px;
  gap: 16px;
  padding: 16px;
}

.scope__screen {
  position: relative;
  min-height: 0;
  border-radius: 10px;
  border: 2px solid #2f3a36;
  background: #03110b;
  box-shadow: inset 0 0 50px rgba(61, 220, 151, 0.12);
  overflow: hidden;
}

.scope__svg {
  width: 100%;
  height: 100%;
  display: block;
}

.scope__grid {
  stroke: rgba(61, 220, 151, 0.16);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
}

.scope__target {
  fill: none;
  stroke: #ffb020;
  stroke-width: 2;
  stroke-dasharray: 7 6;
  vector-effect: non-scaling-stroke;
}

.scope__own {
  fill: none;
  stroke: #3ddc97;
  stroke-width: 3;
  vector-effect: non-scaling-stroke;
  filter: drop-shadow(0 0 5px rgba(61, 220, 151, 0.7));
}

.scope__own--locked {
  stroke: #ffffff;
}

.scope__legend {
  position: absolute;
  left: 12px;
  bottom: 8px;
  margin: 0;
  color: #9ba8a1;
}

.scope__key {
  display: inline-block;
  width: 18px;
  height: 3px;
  margin: 0 6px 3px 10px;
  vertical-align: middle;
}

.scope__key--target {
  background: #ffb020;
}

.scope__key--own {
  background: #3ddc97;
}

.scope__panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.scope__knob {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #9ba8a1;
}

.scope__knob span {
  display: flex;
  justify-content: space-between;
}

.scope__knob b {
  color: #e8eeeb;
  font-weight: 600;
}

.scope__knob input {
  width: 100%;
  accent-color: #3ddc97;
}

.scope__meter {
  height: 10px;
  border-radius: 999px;
  background: #242b2e;
  overflow: hidden;
}

.scope__fill {
  height: 100%;
  background: #ffb020;
  transition: width 0.15s;
}

.scope__fill--locked {
  background: #3ddc97;
}

.scope__match {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.scope__note {
  margin: 0;
  color: #9ba8a1;
  line-height: 1.5;
}

.scope__btn {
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
  .scope {
    position: static;
    margin-top: 10px;
  }

  .scope__body {
    grid-template-columns: 1fr;
  }

  .scope__screen {
    aspect-ratio: 5 / 2;
  }
}
</style>
