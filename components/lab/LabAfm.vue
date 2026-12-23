<template>
  <div class="afm" role="dialog" aria-label="Atomic force microscope: what I do for fun" @click.capture="closeMenuFrom">
    <header class="afm__bar">
      <p class="afm__title">AFM · what I do for fun</p>
      <p class="afm__mode">Tapping mode · height channel</p>
      <button type="button" class="afm__close" aria-label="Close the microscope" @click="$emit('close')">×</button>
    </header>

    <div class="afm__body">
      <div
        ref="screen"
        class="afm__screen"
        :class="{ 'afm__screen--pointing': hovered >= 0 }"
        @click="onClick"
        @pointermove="onMove"
        @pointerleave="control.hover = null"
      >
        <TresCanvas v-if="supported" clear-color="#06101a" :dpr="[1, 1.5]">
          <AfmScene :stops="funStops" :control="control" @hover="hovered = $event" @pick="pick" @scanned="scanned = true" />
        </TresCanvas>
        <p v-else class="afm__fallback">This browser cannot draw the 3D surface. The six features are listed below.</p>

        <!-- What the instrument prints over its image. -->
        <div class="afm__data" aria-hidden="true">
          <p class="afm__state"><i :class="`afm__led afm__led--${readout.state}`" />TIP {{ readout.state }}</p>
          <p>X <strong>{{ readout.x }}</strong> &nbsp;Y <strong>{{ readout.y }}</strong> &nbsp;Z <strong>{{ readout.z }}</strong></p>
          <p class="afm__dim">CH1 height · tapping mode</p>
          <p class="afm__dim">{{ funStops.length }} features · {{ goalCount }} goals</p>
        </div>
        <div class="afm__scale" aria-hidden="true">
          <span>high</span>
          <i />
          <span>low</span>
        </div>

        <!-- The laser spot on its four-part detector, and the bend of the cantilever over the last few seconds. -->
        <div class="afm__trace" aria-hidden="true">
          <svg viewBox="0 0 46 46" class="afm__quad">
            <rect x="1" y="1" width="44" height="44" rx="4" />
            <line x1="23" y1="1" x2="23" y2="45" />
            <line x1="1" y1="23" x2="45" y2="23" />
            <circle cx="23" :cy="23 - Math.max(-1, Math.min(1, readout.bend)) * 14" r="5" />
          </svg>
          <div>
            <p>Deflection</p>
            <svg viewBox="0 0 160 40" preserveAspectRatio="none" class="afm__wave">
              <line x1="0" y1="20" x2="160" y2="20" />
              <polyline :points="tracePoints" />
            </svg>
          </div>
        </div>

        <!-- The force curve, drawn while the tip presses on a feature. -->
        <div v-if="force >= 0 && focus >= 0" class="afm__force" aria-hidden="true">
          <p>Force curve · {{ funStops[focus].name }}</p>
          <svg viewBox="0 0 220 110">
            <line x1="14" y1="78" x2="212" y2="78" class="afm__axis" />
            <line x1="14" y1="8" x2="14" y2="102" class="afm__axis" />
            <polyline :points="approachPoints" class="afm__approach" />
            <polyline :points="retractPoints" class="afm__retract" />
          </svg>
          <p class="afm__force-key"><i class="afm__key afm__key--in" /> approach <i class="afm__key afm__key--out" /> retract</p>
        </div>

        <p v-if="supported" class="afm__hint">{{ hint }}</p>

        <div v-if="supported" class="afm__menu" @click.stop>
          <button type="button" class="afm__menu-button" aria-haspopup="menu" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">
            Controls <span aria-hidden="true">▾</span>
          </button>
          <div v-if="menuOpen" class="afm__menu-list" role="menu" @click="menuOpen = false">
            <button v-if="scanned" type="button" role="menuitem" @click="scanAgain">Scan again</button>
            <button v-else type="button" role="menuitem" @click="control.skip = true">Skip the scan</button>
            <button type="button" role="menuitem" :disabled="focus < 0" @click="pick(-1)">Back to the whole surface</button>
            <button type="button" role="menuitem" :disabled="!scanned" @click="step(1)">Next feature</button>
            <button type="button" role="menuitem" :disabled="!scanned" @click="step(-1)">Previous feature</button>
          </div>
        </div>

        <div class="afm__markers" @click.stop>
          <button
            v-for="(item, index) in funStops"
            :key="item.name"
            type="button"
            class="afm__marker"
            :class="{ 'afm__marker--on': index === focus }"
            :disabled="supported && !scanned"
            @click="pick(index)"
          >
            {{ item.name }}
          </button>
        </div>
      </div>

      <aside v-if="current" class="afm__card">
        <p class="afm__label">Feature {{ focus + 1 }} of {{ funStops.length }}<template v-if="current.since"> · since {{ current.since }}</template></p>
        <h2 class="afm__name">{{ current.name }}</h2>
        <p class="afm__text">{{ current.line }}</p>
        <ul v-if="current.notes?.length" class="afm__notes">
          <li v-for="note in current.notes" :key="note">{{ note }}</li>
        </ul>
        <!-- Goals: a bar for each number being worked toward, a tick for each one already reached. -->
        <ul v-if="current.goals?.length" class="afm__goals">
          <li v-for="goal in current.goals" :key="goal.label" class="afm__goal" :class="{ 'afm__goal--done': goal.done }">
            <template v-if="goal.done">
              <span class="afm__goal-name"><span aria-hidden="true">✓</span> {{ goal.label }}</span>
              <span class="afm__goal-count">{{ goal.when ?? "Done" }}</span>
            </template>
            <template v-else-if="goal.aim">
              <span class="afm__goal-name"><span aria-hidden="true">○</span> {{ goal.label }}</span>
              <span class="afm__goal-count">Goal</span>
            </template>
            <template v-else>
              <span class="afm__goal-name">{{ goal.label }}</span>
              <span class="afm__goal-count">
                <strong>{{ goal.now }}</strong> of {{ goal.target }} {{ goal.unit }} · {{ goal.target - goal.now }} to go
              </span>
              <span class="afm__goal-bar" role="img" :aria-label="`${Math.round((goal.now / goal.target) * 100)} percent of the way`">
                <i :style="{ width: `${Math.min(100, (goal.now / goal.target) * 100)}%` }" />
              </span>
            </template>
          </li>
        </ul>
        <p class="afm__legend">On the surface: a hill's height is the progress, the ring above it is the target, a gold cap is a goal reached, and an outline is one still to start.</p>
        <div class="afm__nav">
          <button type="button" class="afm__btn" @click="step(-1)">← Previous</button>
          <button type="button" class="afm__btn afm__btn--go" @click="step(1)">Next →</button>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
// The atomic force microscope's screen. A cantilever tip scans a 3D surface line by line, and each
// thing done for fun rises out of it as a group of hills shaped by its goals (see AfmScene). Picking a
// feature sends the tip to press on it, which draws a force curve, and opens its card.
// The list lives in data/funStops.js.
import { TresCanvas } from "@tresjs/core";
import AfmScene from "@/components/lab/AfmScene.vue";
import { funStops } from "@/data/funStops.js";

defineEmits<{ (event: "close"): void }>();

const supported = ref(false);
const screen = ref<HTMLElement | null>(null);
// Shared with the scene and read by it every frame. See AfmScene for the fields.
const control: Record<string, any> = { hover: null, click: null, focus: -1, skip: false, rescan: false, reduced: false, readout: null, force: -1 };

const scanned = ref(false);
const hovered = ref(-1);
const focus = ref(-1);
const current = computed(() => (focus.value >= 0 ? funStops[focus.value] : null));
const goalCount = funStops.reduce((sum, item) => sum + (item.goals?.length ?? 0), 0);

function pick(index: number) {
  if (supported.value && !scanned.value) return;
  focus.value = index;
  control.focus = index;
  if (index < 0) force.value = -1;
}
function step(direction: number) {
  if (!funStops.length) return;
  pick(focus.value < 0 ? (direction > 0 ? 0 : funStops.length - 1) : (focus.value + direction + funStops.length) % funStops.length);
}
function scanAgain() {
  pick(-1);
  scanned.value = false;
  control.rescan = true;
}

const hint = computed(() => {
  if (!scanned.value) return "Scanning…";
  if (focus.value < 0) return "Click a feature";
  return "Click the surface for the whole view";
});

// ----- Pointer -----
function pointerAt(event: MouseEvent) {
  const box = screen.value!.getBoundingClientRect();
  return { x: ((event.clientX - box.left) / box.width) * 2 - 1, y: -(((event.clientY - box.top) / box.height) * 2 - 1) };
}
function onMove(event: PointerEvent) {
  if (event.pointerType !== "touch") control.hover = pointerAt(event);
}
function onClick(event: MouseEvent) {
  control.click = pointerAt(event);
}

// ----- The controls menu -----
const menuOpen = ref(false);
function closeMenuFrom(event: MouseEvent) {
  if (!(event.target as HTMLElement).closest?.(".afm__menu")) menuOpen.value = false;
}

// ----- Readings from the scene, sampled a few times a second -----
const readout = ref({ state: "ready", x: "0.50", y: "0.50", z: "0.00", bend: 0 });
const force = ref(-1);
const TRACE = 70;
const trace = ref<number[]>([]);
const tracePoints = computed(() =>
  trace.value.map((value, index) => `${((index / (TRACE - 1)) * 160).toFixed(1)},${(20 - Math.max(-1, Math.min(1, value)) * 16).toFixed(1)}`).join(" ")
);

// The force curve. On the way in the force is zero until the tip snaps onto the surface, then rises
// as it pushes. On the way out the surface holds on to the tip a little longer before letting go.
const APPROACH: [number, number][] = [[210, 78], [120, 78], [104, 86], [100, 78], [30, 14]];
const RETRACT: [number, number][] = [[30, 14], [100, 78], [128, 100], [132, 78], [210, 78]];
function partOf(points: [number, number][], share: number) {
  const limit = Math.max(0, Math.min(1, share)) * (points.length - 1);
  const shown = points.slice(0, Math.floor(limit) + 1);
  const next = points[Math.floor(limit) + 1];
  if (next) {
    const from = points[Math.floor(limit)];
    const part = limit - Math.floor(limit);
    shown.push([from[0] + (next[0] - from[0]) * part, from[1] + (next[1] - from[1]) * part]);
  }
  return shown.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
}
const approachPoints = computed(() => partOf(APPROACH, force.value / 0.5));
const retractPoints = computed(() => (force.value > 0.5 ? partOf(RETRACT, (force.value - 0.5) / 0.5) : ""));

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

function onKey(event: KeyboardEvent) {
  if (event.key === "ArrowRight") step(1);
  if (event.key === "ArrowLeft") step(-1);
}

let timer = 0;
onMounted(() => {
  supported.value = hasWebGL();
  control.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!supported.value) scanned.value = true;
  timer = window.setInterval(() => {
    const now = control.readout;
    if (!now) return;
    readout.value = { state: now.state, x: now.x.toFixed(2), y: now.y.toFixed(2), z: now.z.toFixed(2), bend: now.deflection };
    trace.value = [...trace.value.slice(-(TRACE - 1)), now.deflection];
    force.value = control.force;
  }, 60);
  window.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => {
  window.clearInterval(timer);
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

.afm__title { margin: 0; font-weight: 600; }
.afm__mode { margin: 0 auto 0 0; color: #8fa6b8; }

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

.afm__close:hover { background: rgba(230, 238, 245, 0.12); color: #e6eef5; }

.afm__body { flex: 1; min-height: 0; display: flex; }

.afm__screen {
  position: relative;
  flex: 1;
  min-width: 0;
  background: #06101a;
  overflow: hidden;
}

.afm__screen--pointing { cursor: pointer; }

.afm__fallback { margin: 0; padding: 60px 20px; color: #c6d4df; text-align: center; }

/* ----- Readouts over the image ----- */
.afm__data,
.afm__scale,
.afm__trace,
.afm__force,
.afm__hint {
  position: absolute;
  z-index: 1;
  pointer-events: none;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #d3e0ea;
}

.afm__data,
.afm__trace,
.afm__force {
  padding: 9px 12px;
  border: 1px solid rgba(230, 238, 245, 0.14);
  border-radius: 8px;
  background: rgba(6, 16, 26, 0.66);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}

.afm__data { top: 12px; left: 12px; display: grid; gap: 3px; }
.afm__data p, .afm__trace p, .afm__force p { margin: 0; }
.afm__data strong { font-weight: 600; color: #ffd27a; }
.afm__state { display: flex; align-items: center; gap: 7px; font-weight: 600; }
.afm__dim { opacity: 0.65; }

.afm__led { width: 8px; height: 8px; border-radius: 999px; background: #ffb020; }
.afm__led--scanning { background: #4db8ff; animation: afm-blink 0.7s steps(2) infinite; }
.afm__led--pressing { background: #ff6b5e; }
.afm__led--ready { background: #7d888d; }

@keyframes afm-blink {
  50% { opacity: 0.25; }
}

.afm__scale { top: 62px; right: 14px; display: grid; justify-items: center; gap: 4px; }
.afm__scale i {
  width: 12px;
  height: 104px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  background: linear-gradient(to bottom, #fff6dc, #ffd27a 30%, #2f7fc4 66%, #0b2540);
}

.afm__trace { right: 14px; bottom: 58px; display: flex; align-items: center; gap: 10px; }
.afm__quad { width: 46px; height: 46px; }
.afm__quad rect { fill: #06101a; stroke: rgba(230, 238, 245, 0.4); }
.afm__quad line { stroke: rgba(230, 238, 245, 0.3); }
.afm__quad circle { fill: #ff4338; filter: drop-shadow(0 0 4px #ff4338); transition: cy 0.06s linear; }
.afm__wave { display: block; width: 160px; height: 40px; margin-top: 3px; }
.afm__wave line { stroke: rgba(255, 255, 255, 0.14); stroke-dasharray: 3 4; vector-effect: non-scaling-stroke; }
.afm__wave polyline { fill: none; stroke: #4db8ff; stroke-width: 1.6; vector-effect: non-scaling-stroke; }

.afm__force { left: 12px; bottom: 44px; width: 244px; }
.afm__force svg { display: block; width: 220px; height: 110px; margin: 4px 0; }
.afm__axis { stroke: rgba(230, 238, 245, 0.35); }
.afm__approach { fill: none; stroke: #4db8ff; stroke-width: 2; }
.afm__retract { fill: none; stroke: #ffd27a; stroke-width: 2; }
.afm__force-key { text-transform: none; color: #8fa6b8; }
.afm__key { display: inline-block; width: 14px; height: 3px; margin: 0 5px 3px 0; vertical-align: middle; }
.afm__key--in { background: #4db8ff; }
.afm__key--out { margin-left: 10px; background: #ffd27a; }

.afm__hint { left: 14px; bottom: 16px; color: #8fa6b8; }

/* ----- Controls menu ----- */
.afm__menu { position: absolute; top: 12px; right: 12px; z-index: 4; }

.afm__menu-button {
  height: 36px;
  padding: 0 14px;
  border: 1px solid rgba(230, 238, 245, 0.2);
  border-radius: 8px;
  background: rgba(6, 16, 26, 0.9);
  color: #e6eef5;
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

.afm__menu-button:hover,
.afm__menu-button[aria-expanded="true"] { border-color: #ffd27a; }

.afm__menu-list {
  position: absolute;
  top: 42px;
  right: 0;
  display: grid;
  width: 220px;
  padding: 6px;
  border: 1px solid rgba(230, 238, 245, 0.2);
  border-radius: 10px;
  background: #0b1620;
  box-shadow: 0 14px 40px rgba(0, 0, 0, 0.55);
}

.afm__menu-list button {
  padding: 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #e6eef5;
  font: inherit;
  font-size: 0.88rem;
  text-align: left;
  cursor: pointer;
}

.afm__menu-list button:hover:not(:disabled) { background: rgba(255, 210, 122, 0.14); }
.afm__menu-list button:disabled { opacity: 0.4; cursor: default; }

/* ----- Feature buttons along the bottom ----- */
.afm__markers {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 12px;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  padding: 0 150px;
}

.afm__marker {
  padding: 6px 13px;
  border: 1px solid rgba(230, 238, 245, 0.3);
  border-radius: 999px;
  background: rgba(6, 16, 26, 0.85);
  color: #e6eef5;
  font: inherit;
  font-size: 0.82rem;
  cursor: pointer;
}

.afm__marker:hover:not(:disabled),
.afm__marker--on { border-color: #ffd27a; color: #ffd27a; }
.afm__marker:disabled { opacity: 0.4; cursor: default; }

/* ----- The card ----- */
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

.afm__name { margin: 8px 0 0; font-size: 1.5rem; line-height: 1.15; }
.afm__text { margin: 10px 0 0; line-height: 1.55; color: #c6d4df; }

.afm__notes { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
.afm__notes li { padding: 5px 10px; border: 1px solid rgba(255, 210, 122, 0.5); border-radius: 999px; font-size: 0.82rem; color: #ffd27a; }

.afm__goals { display: grid; gap: 12px; margin: 16px 0 0; padding: 0; list-style: none; }
.afm__goal { display: grid; grid-template-columns: 1fr auto; gap: 5px 10px; align-items: baseline; }
.afm__goal-name { font-weight: 600; }
.afm__goal-count { font-family: "Geist Mono", ui-monospace, Menlo, monospace; font-size: 0.75rem; color: #8fa6b8; }
.afm__goal-count strong { color: #ffd27a; }
.afm__goal-bar { grid-column: 1 / -1; height: 8px; border-radius: 999px; background: rgba(230, 238, 245, 0.12); overflow: hidden; }
.afm__goal-bar i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(to right, #3f8fd0, #ffd27a); }
.afm__goal--done .afm__goal-name { color: #3ddc97; }

.afm__legend { margin: 16px 0 0; font-size: 0.8rem; line-height: 1.5; color: #8fa6b8; }

.afm__nav { display: flex; gap: 8px; margin-top: 18px; }
.afm__btn { padding: 8px 14px; border: 1px solid rgba(230, 238, 245, 0.3); border-radius: 999px; background: transparent; color: #e6eef5; font: inherit; cursor: pointer; }
.afm__btn--go { border-color: #ffd27a; background: #ffd27a; color: #1a1204; }

@media (max-width: 899px) {
  .afm { position: static; margin-top: 10px; }
  .afm__body { flex-direction: column; }
  .afm__screen { flex: none; height: 440px; }
  .afm__trace, .afm__scale { display: none; }
  /* On a phone the side panels are hidden, so the feature buttons can use the full width. */
  .afm__markers { padding: 0 10px; }
  .afm__hint { display: none; }
  .afm__card { width: auto; border-left: 0; border-top: 1px solid rgba(230, 238, 245, 0.14); }
}
</style>
