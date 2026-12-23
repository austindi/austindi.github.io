<template>
  <div class="pend" role="dialog" aria-label="Pendulum game">
    <header class="pend__bar">
      <p class="pend__title">Pendulum · match the period</p>
      <p class="pend__status">Round {{ round + 1 }} of {{ rounds.length }}</p>
      <button type="button" class="pend__close" aria-label="Close the game" @click="$emit('close')">×</button>
    </header>

    <div class="pend__body">
      <div class="pend__view">
        <svg viewBox="0 0 400 360" class="pend__svg" role="img" :aria-label="`Period ${period.toFixed(2)} seconds`">
          <rect x="60" y="20" width="280" height="10" rx="3" class="pend__beam" />
          <g :transform="`rotate(${angle} 200 30)`">
            <line x1="200" y1="30" x2="200" :y2="30 + rope" class="pend__string" />
            <circle cx="200" :cy="30 + rope" r="17" class="pend__bob" />
          </g>
        </svg>
        <div class="pend__gauge">
          <p class="pend__read">{{ period.toFixed(2) }} <span>s</span></p>
          <p class="pend__goal">Target period <strong>{{ current.target.toFixed(2) }} s</strong></p>
          <p class="pend__where">Gravity: <strong>{{ current.place }}</strong> · {{ current.g.toFixed(2) }} m/s²</p>
        </div>
      </div>

      <div class="pend__panel">
        <label class="pend__knob">
          <span>String length <b>{{ length.toFixed(2) }} m</b></span>
          <input v-model.number="length" type="range" min="0.2" max="2" step="0.05" :disabled="hit" />
        </label>
        <p class="pend__law">T = 2π √(L / g)</p>
        <template v-if="hit">
          <p class="pend__win">In time.</p>
          <button v-if="round < rounds.length - 1" type="button" class="pend__btn" @click="load(round + 1)">Next round →</button>
          <button v-else type="button" class="pend__btn" @click="load(0)">All {{ rounds.length }} done · play again</button>
        </template>
        <p v-else class="pend__note">
          Change the string length until one full swing takes the target time. A longer string swings slower, and weaker gravity slows it too.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// A pendulum game. The period of a pendulum depends only on its length and on gravity:
// T = 2π √(L / g). Each round gives a target period and a place (Earth, the Moon, Mars), and the
// player sets the string length to match. The pendulum on screen swings at the real period.
defineEmits<{ (event: "close"): void }>();

const periodOf = (metres: number, g: number) => 2 * Math.PI * Math.sqrt(metres / g);
type Round = { place: string; g: number; target: number; start: number };
const make = (place: string, g: number, answer: number, start: number): Round => ({ place, g, target: periodOf(answer, g), start });
const rounds: Round[] = [
  make("Earth", 9.81, 1.0, 0.3),
  make("Earth", 9.81, 0.5, 1.8),
  make("the Moon", 1.62, 0.8, 0.2),
  make("Mars", 3.71, 1.55, 0.4),
  make("Earth", 9.81, 1.75, 0.25),
];

const round = ref(0);
const length = ref(0.3);
const current = computed(() => rounds[round.value]);
function load(index: number) {
  round.value = index;
  length.value = rounds[index].start;
}
load(0);

const period = computed(() => periodOf(length.value, current.value.g));
const hit = computed(() => Math.abs(period.value - current.value.target) < 0.012);
// The string as drawn: 0.2 m to 2 m maps onto the height of the picture.
const rope = computed(() => 60 + (length.value / 2) * 230);

const angle = ref(0);
let frame = 0;
let phase = 0;
let last = 0;
function swing(now: number) {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  phase += (dt / period.value) * Math.PI * 2;
  angle.value = 22 * Math.sin(phase);
  frame = requestAnimationFrame(swing);
}
onMounted(() => {
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) frame = requestAnimationFrame(swing);
});
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<style scoped>
.pend {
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
.pend__bar { display: flex; align-items: center; gap: 14px; padding: 10px 16px; background: #1b2023; }
.pend__title { margin: 0; font-weight: 600; }
.pend__status { margin: 0 0 0 auto; color: #9ba8a1; }
.pend__close { width: 34px; height: 34px; border: 0; border-radius: 999px; background: transparent; color: #9ba8a1; font-size: 1.5rem; line-height: 1; cursor: pointer; }
.pend__close:hover { background: rgba(236, 241, 237, 0.12); color: #ecf1ed; }
.pend__body { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 290px; gap: 16px; padding: 16px; }
.pend__view { min-height: 0; display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(190px, 1fr); align-items: center; gap: 18px; padding: 10px 18px; border-radius: 10px; border: 2px solid #2f3a36; background: #0b0e10; }
.pend__svg { width: 100%; height: 100%; min-height: 0; }
.pend__beam { fill: #8d9598; }
.pend__string { stroke: #c9d0d3; stroke-width: 2; }
.pend__bob { fill: #d9b45a; stroke: #fff3c4; stroke-width: 2; }
.pend__read { margin: 0; font-size: 2.4rem; font-weight: 600; line-height: 1; }
.pend__read span { font-size: 1rem; color: #9ba8a1; }
.pend__goal, .pend__where { margin: 12px 0 0; color: #9ba8a1; }
.pend__goal strong, .pend__where strong { color: #e8eeeb; }
.pend__panel { display: flex; flex-direction: column; gap: 14px; }
.pend__knob { display: flex; flex-direction: column; gap: 6px; color: #9ba8a1; }
.pend__knob span { display: flex; justify-content: space-between; }
.pend__knob b { color: #e8eeeb; font-weight: 600; }
.pend__knob input { width: 100%; accent-color: #3ddc97; }
.pend__law { margin: 0; padding: 8px 10px; border: 1px solid rgba(236, 241, 237, 0.16); border-radius: 6px; }
.pend__note { margin: 0; color: #9ba8a1; line-height: 1.5; }
.pend__win { margin: 0; font-size: 1rem; font-weight: 600; color: #3ddc97; }
.pend__btn { padding: 9px 14px; border: 0; border-radius: 999px; background: #3ddc97; color: #06140e; font: inherit; font-weight: 600; cursor: pointer; }
@media (max-width: 899px) {
  .pend { position: static; margin-top: 10px; }
  .pend__body, .pend__view { grid-template-columns: 1fr; }
  .pend__svg { height: 240px; }
}
</style>
