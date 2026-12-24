<template>
  <div class="slit" role="dialog" aria-label="Double-slit game">
    <header class="slit__bar">
      <p class="slit__title">Double slit · match the pattern</p>
      <p class="slit__status">Round {{ round + 1 }} of {{ rounds.length }} · {{ fired }} particles fired</p>
      <button type="button" class="slit__close" aria-label="Close the game" @click="$emit('close')">×</button>
    </header>

    <div class="slit__body">
      <div class="slit__view">
        <!-- The set-up, seen from above: a source, a plate with two slits, and the screen. -->
        <svg viewBox="0 0 300 200" class="slit__bench" aria-hidden="true">
          <rect x="6" y="88" width="34" height="24" rx="4" class="slit__source" />
          <line x1="40" y1="100" x2="118" y2="100" class="slit__ray" />
          <rect x="118" y="10" width="6" :height="90 - gap - 5" class="slit__plate" />
          <rect x="118" :y="100 - gap + 5" width="6" :height="2 * gap - 10" class="slit__plate" />
          <rect x="118" :y="100 + gap + 5" width="6" :height="90 - gap - 5" class="slit__plate" />
          <!-- Waves spreading from each slit, closer together for a shorter wavelength. -->
          <template v-for="ring in 6" :key="ring">
            <path :d="`M124,${100 - gap} m0,${-ring * spacing} a${ring * spacing},${ring * spacing} 0 0 1 0,${2 * ring * spacing}`" class="slit__wave" />
            <path :d="`M124,${100 + gap} m0,${-ring * spacing} a${ring * spacing},${ring * spacing} 0 0 1 0,${2 * ring * spacing}`" class="slit__wave" />
          </template>
          <rect x="286" y="10" width="6" height="180" class="slit__screen" />
        </svg>

        <!-- The screen, face on: each particle lands as one dot, and the bands appear as they pile up. -->
        <div class="slit__wall">
          <canvas ref="canvas" width="560" height="220" class="slit__dots" :aria-label="`Pattern with ${bands} bright bands`" role="img" />
          <svg viewBox="0 0 560 70" preserveAspectRatio="none" class="slit__curves" aria-hidden="true">
            <path :d="targetPath" class="slit__target" />
            <path :d="ownPath" class="slit__own" :class="{ 'slit__own--hit': hit }" />
          </svg>
          <p class="slit__legend"><i class="slit__key slit__key--target" /> pattern to match <i class="slit__key slit__key--own" /> your pattern</p>
        </div>
      </div>

      <div class="slit__panel">
        <label class="slit__knob">
          <span>Slit separation <b>{{ separation.toFixed(1) }} µm</b></span>
          <input v-model.number="separation" type="range" min="1" max="5" step="0.5" :disabled="hit || current.lock === 'd'" />
          <em v-if="current.lock === 'd'">Locked this round</em>
        </label>
        <label class="slit__knob">
          <span>Wavelength <b>{{ wavelength.toFixed(1) }} nm</b></span>
          <input v-model.number="wavelength" type="range" min="1" max="5" step="0.5" :disabled="hit || current.lock === 'w'" />
          <em v-if="current.lock === 'w'">Locked this round</em>
        </label>
        <p class="slit__law">band spacing ∝ wavelength / slit separation</p>

        <template v-if="hit">
          <p class="slit__win">Matched.</p>
          <button v-if="round < rounds.length - 1" type="button" class="slit__btn" @click="load(round + 1)">Next round →</button>
          <button v-else type="button" class="slit__btn" @click="load(0)">All {{ rounds.length }} done · play again</button>
        </template>
        <p v-else class="slit__note">
          Each particle goes through both slits and lands as a single dot. Fire enough and bands appear. Slits closer together, or a longer wavelength, spread the bands out. Match the dashed pattern.
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// The double-slit experiment as a game. Particles are fired one at a time at a plate with two slits.
// Each lands on the screen as a single dot, but where it is likely to land follows an interference
// pattern, so bright and dark bands build up as the dots accumulate. The spacing of the bands is
// proportional to the wavelength divided by the slit separation. Each round shows a target pattern,
// and the player sets the separation and the wavelength to match it.
defineEmits<{ (event: "close"): void }>();

// Every round with both controls free has several settings that match, so it can be found by feel.
// lock: the control that cannot be moved this round ("d" the separation, "w" the wavelength).
type Round = { d: number; w: number; lock: "d" | "w" | null; start: [number, number] };
const rounds: Round[] = [
  { d: 2, w: 2, lock: null, start: [4.5, 1.5] },
  { d: 4.5, w: 3, lock: "w", start: [1.5, 3] },
  { d: 1.5, w: 3, lock: null, start: [4, 1] },
  { d: 5, w: 2, lock: "d", start: [5, 5] },
  // Bands twice as close as round one. Several settings give it: 2 and 1, 3 and 1.5, 4 and 2, 5 and 2.5.
  { d: 4, w: 2, lock: null, start: [1, 4] },
];

const round = ref(0);
const separation = ref(4.5);
const wavelength = ref(1.5);
const fired = ref(0);
const current = computed(() => rounds[round.value]);

function load(index: number) {
  round.value = index;
  [separation.value, wavelength.value] = rounds[index].start;
}

// How bright the screen is at a point from -1 (left edge) to 1 (right edge): bands from the two slits
// interfering, fading toward the edges because each slit has some width.
const BANDS = 1.5;
const brightness = (x: number, d: number, w: number) => Math.cos(Math.PI * BANDS * (d / w) * x) ** 2 * Math.exp(-((x / 0.7) ** 2));

const curve = (d: number, w: number) => {
  let path = "";
  for (let step = 0; step <= 280; step++) {
    const x = step / 140 - 1;
    path += `${step === 0 ? "M" : "L"}${(step * 2).toFixed(0)},${(66 - brightness(x, d, w) * 60).toFixed(1)}`;
  }
  return path;
};
const targetPath = computed(() => curve(current.value.d, current.value.w));
const ownPath = computed(() => curve(separation.value, wavelength.value));
const hit = computed(() => Math.abs(separation.value / wavelength.value - current.value.d / current.value.w) < 0.01);
const bands = computed(() => Math.round(BANDS * 2 * (separation.value / wavelength.value)));

// The diagram: how far each slit is from the middle, and how far apart the wave fronts are drawn.
const gap = computed(() => 8 + separation.value * 6);
const spacing = computed(() => 6 + wavelength.value * 3.4);

// ----- The dots on the screen -----
const canvas = ref<HTMLCanvasElement | null>(null);
let frame = 0;
function clear() {
  const ctx = canvas.value?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#04100b";
  ctx.fillRect(0, 0, 560, 220);
  fired.value = 0;
}
function land(count: number) {
  const ctx = canvas.value?.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "rgba(125, 249, 198, 0.75)";
  let landed = 0;
  // Pick a place at random, and keep it with a chance equal to the brightness there.
  for (let tries = 0; landed < count && tries < count * 40; tries++) {
    const x = Math.random() * 2 - 1;
    if (Math.random() > brightness(x, separation.value, wavelength.value)) continue;
    ctx.fillRect((x + 1) * 280, Math.random() * 216 + 2, 2, 2);
    landed += 1;
  }
  fired.value += landed;
}
function fire() {
  if (fired.value < 6000) land(8);
  frame = requestAnimationFrame(fire);
}
// A new setting is a new experiment: the screen starts empty again.
watch([separation, wavelength, round], clear);

onMounted(() => {
  load(0);
  clear();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // No animation: show a finished pattern for each setting.
    land(2500);
    watch([separation, wavelength, round], () => land(2500), { flush: "post" });
  } else frame = requestAnimationFrame(fire);
});
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<style scoped>
.slit {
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

.slit__bar { display: flex; align-items: center; gap: 14px; padding: 10px 16px; background: #1b2023; }
.slit__title { margin: 0; font-weight: 600; }
.slit__status { margin: 0 0 0 auto; color: #9ba8a1; }
.slit__close { width: 34px; height: 34px; border: 0; border-radius: 999px; background: transparent; color: #9ba8a1; font-size: 1.5rem; line-height: 1; cursor: pointer; }
.slit__close:hover { background: rgba(236, 241, 237, 0.12); color: #ecf1ed; }

.slit__body { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 290px; gap: 16px; padding: 16px; }

.slit__view {
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(150px, 0.55fr) 1fr;
  gap: 14px;
  padding: 12px;
  border-radius: 10px;
  border: 2px solid #2f3a36;
  background: #050a0c;
}

.slit__bench { width: 100%; height: 100%; min-height: 0; }
.slit__source { fill: #0c0e0f; stroke: #7df9c6; stroke-width: 2; }
.slit__ray { stroke: rgba(125, 249, 198, 0.6); stroke-width: 2; }
.slit__plate { fill: #6f7a7e; }
.slit__wave { fill: none; stroke: rgba(125, 249, 198, 0.28); stroke-width: 1.2; }
.slit__screen { fill: #c9d0d3; }

.slit__wall { min-height: 0; display: flex; flex-direction: column; gap: 6px; }
.slit__dots { flex: 1; min-height: 0; width: 100%; border: 1px solid #2f3a36; border-radius: 6px; background: #04100b; }
.slit__curves { width: 100%; height: 70px; flex: none; }
.slit__target { fill: none; stroke: #ffb020; stroke-width: 2; stroke-dasharray: 6 5; vector-effect: non-scaling-stroke; }
.slit__own { fill: none; stroke: #3ddc97; stroke-width: 2.5; vector-effect: non-scaling-stroke; }
.slit__own--hit { stroke: #ffffff; }
.slit__legend { margin: 0; color: #9ba8a1; }
.slit__key { display: inline-block; width: 18px; height: 3px; margin: 0 6px 3px 0; vertical-align: middle; }
.slit__key--target { background: #ffb020; }
.slit__key--own { margin-left: 12px; background: #3ddc97; }

.slit__panel { display: flex; flex-direction: column; gap: 14px; }
.slit__knob { display: flex; flex-direction: column; gap: 6px; color: #9ba8a1; }
.slit__knob span { display: flex; justify-content: space-between; }
.slit__knob b { color: #e8eeeb; font-weight: 600; }
.slit__knob input { width: 100%; accent-color: #3ddc97; }
.slit__knob em { font-style: normal; color: #ffb020; }
.slit__law { margin: 0; padding: 8px 10px; border: 1px solid rgba(236, 241, 237, 0.16); border-radius: 6px; }
.slit__note { margin: 0; color: #9ba8a1; line-height: 1.5; }
.slit__win { margin: 0; font-size: 1rem; font-weight: 600; color: #3ddc97; }
.slit__btn { padding: 9px 14px; border: 0; border-radius: 999px; background: #3ddc97; color: #06140e; font: inherit; font-weight: 600; cursor: pointer; }

@media (max-width: 899px) {
  .slit { position: static; margin-top: 10px; }
  .slit__body, .slit__view { grid-template-columns: 1fr; }
  .slit__bench { height: 150px; }
  .slit__dots { height: 180px; flex: none; }
}
</style>
