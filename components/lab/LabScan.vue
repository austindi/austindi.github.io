<template>
      <div class="career-scan" :class="{ 'career-scan--fit': fit }" @click.capture="closeMenuFrom">
        <p v-if="!supported" class="career-scan__fallback">
          This browser cannot draw the 3D scan. The same career path is on the
          <NuxtLink to="/experience">Experience page</NuxtLink>.
        </p>
        <template v-else>
      <div
        ref="scanStage"
        class="stage stage--game stage--tall"
        @click="clickScan"
        @wheel="wheelScan"
        @pointermove="hoverScan"
        @pointerleave="scanControl.hover = null"
      >
        <TresCanvas :key="scanLayout" clear-color="#0e1211" :dpr="[1, 1.5]">
          <CareerScanScene
            ref="scan"
            :layout="scanLayout"
            :stops="scanStops"
            :control="scanControl"
            @start="scanStarted = true"
            @focus="scanFocused"
            @scanned="scanScanned"
            @ligand="scanLigand"
          />
        </TresCanvas>
        <p class="label stage__note">{{ scanHint }}</p>
        <div v-if="!scanTip" class="tip-picker" role="dialog" aria-label="Choose your tip" @click.stop>
          <div class="tip-picker__box">
            <p class="label label--accent">Before the scan</p>
            <h3>Choose your tip</h3>
            <p class="tip-picker__lead">An STM tip decides what the scan picks out. Each of these brings up a different part of the career.</p>
            <div class="tip-picker__options">
              <button v-for="option in scanTips" :key="option.id" type="button" class="tip-option" :disabled="option.disabled" @click="chooseTip(option.id)">
                <i class="tip-option__swatch" :style="{ background: option.colour }" />
                <strong>{{ option.name }}</strong>
                <span>{{ option.about }}</span>
              </button>
            </div>
          </div>
        </div>
        <!-- The stop's details open over the image and can be closed to see the whole surface. -->
        <article
          v-if="scanCard && scanPop"
          class="scan-pop"
          role="dialog"
          :aria-label="scanCard.org"
          @click.stop
          @pointermove.stop="scanControl.hover = null"
        >
          <button type="button" class="scan-pop__close" aria-label="Close details" @click="scanPop = false">×</button>
          <p class="label label--accent">Stop {{ scanFocus + 1 }} of {{ scanStops.length }} · {{ scanCard.track }}</p>
          <h3>{{ scanCard.org }}</h3>
          <p class="scan-pop__role">{{ scanCard.role }}</p>
          <p class="label">{{ scanCard.date }}</p>
          <p class="scan-pop__summary">{{ scanCard.summary }}</p>
          <p class="label resume-card__sub">What I learned here</p>
          <div class="ligand-list">
            <button
              v-for="(lesson, k) in scanCard.lessons"
              :key="lesson.label"
              type="button"
              class="ligand-chip"
              :class="{ 'is-current': k === scanLesson, 'is-found': found.has(`${scanFocus}-${k}`) }"
              @click="scanControl.ligand = k"
            >
              {{ lesson.label }}
            </button>
          </div>
          <div class="scan-pop__note">
            <template v-if="scanLesson >= 0">
              <h4 class="lesson__title">{{ scanCard.lessons[scanLesson].label }}</h4>
              <p class="lesson__text">{{ scanCard.lessons[scanLesson].text }}</p>
            </template>
            <p v-else class="toolkit__empty">Click a ligand on the molecule, or a tag above.</p>
            <p v-if="tipFound === tipLessonTotal" class="toolkit__done">All {{ tipLessonTotal }} field notes read.</p>
          </div>
          <div class="tour">
            <button type="button" class="game-btn" @click="stepStop(-1)">← Previous</button>
            <button type="button" class="game-btn game-btn--primary" @click="stepStop(1)">Next stop →</button>
          </div>
        </article>
        <button v-else-if="scanCard" type="button" class="scan-pop__open" @click.stop="scanPop = true">
          Show details
        </button>
        <!-- What an STM control screen prints over the image: the tip's state and position, the
             set-up, a height scale, a scale bar and the trace of the line being scanned. -->
        <div class="stm-data" aria-hidden="true">
          <p class="stm-data__state"><i :class="`stm-led stm-led--${tipReadout.state}`" />TIP {{ tipReadout.state }}</p>
          <p>X <strong>{{ tipReadout.x }}</strong> &nbsp;Y <strong>{{ tipReadout.y }}</strong> &nbsp;Z <strong>{{ tipReadout.z }}</strong></p>
          <p class="stm-data__dim">CH1 topography · constant current</p>
          <p class="stm-data__dim">{{ scanProgress }}</p>
        </div>
        <div class="stm-scale" aria-hidden="true">
          <span>high</span>
          <i class="stm-scale__bar" />
          <span>low</span>
          <span class="stm-scale__unit">z</span>
        </div>
        <div class="stm-trace" aria-hidden="true">
          <p>Z trace · tip height</p>
          <svg viewBox="0 0 200 46" preserveAspectRatio="none">
            <line x1="0" y1="23" x2="200" y2="23" class="stm-trace__mid" />
            <polyline :points="tracePoints" class="stm-trace__line" />
          </svg>
        </div>

        <!-- Every action lives in one menu at the right of the image. -->
        <!-- It is hidden while the tip is being chosen: that step comes first, and nothing in the menu applies yet. -->
        <div v-if="scanTip" class="stm-menu" @click.stop>
          <button type="button" class="stm-menu__button" :aria-expanded="menuOpen" aria-haspopup="menu" @click="menuOpen = !menuOpen">
            <i v-if="scanTipChoice" class="tip-option__swatch" :style="{ background: scanTipChoice.colour }" />
            Controls <span aria-hidden="true">▾</span>
          </button>
          <div v-if="menuOpen" class="stm-menu__list" role="menu" @click="menuOpen = false">
            <p class="stm-menu__head">Scan</p>
            <button v-if="scanFocus < 0" type="button" role="menuitem" :disabled="!scanTip" @click="scanControl.stop = tipStops[0]">
              {{ scanDone ? "Start the tour" : "Scan and start the tour" }}
            </button>
            <button v-else type="button" role="menuitem" @click="scanControl.stop = -1">Back to the whole surface</button>
            <button v-if="scanDone" type="button" role="menuitem" @click="scanAgain">Scan again</button>
            <button v-else type="button" role="menuitem" @click="scan?.revealAll()">Skip the scan</button>
            <button type="button" role="menuitem" @click="scanTip = null">
              {{ scanTipChoice ? `Change tip (${scanTipChoice.name})` : "Choose tip" }}
            </button>
            <p class="stm-menu__head">View</p>
            <button type="button" role="menuitem" @click="toggleTop">{{ scanTop ? "Angled view" : "Top view" }}</button>
            <button type="button" role="menuitem" :disabled="scanZoom >= 2.6" @click.stop="zoomScan(1.3)">Zoom in</button>
            <button type="button" role="menuitem" :disabled="scanZoom <= 0.6" @click.stop="zoomScan(1 / 1.3)">Zoom out</button>
            <button type="button" role="menuitem" :disabled="scanZoom === 1" @click="zoomScan(0)">Reset zoom</button>
          </div>
        </div>
      </div>

      <div class="game-bar">
        <button
          v-for="(stop, index) in scanStops"
          :key="stop.name"
          type="button"
          class="game-btn game-btn--chip game-btn--step"
          :class="{ 'is-current': index === scanFocus }"
          :disabled="!tipPicks(index)"
          @click="scanControl.stop = index"
        >
          <span class="step-number">{{ index + 1 }}</span>{{ stop.name }}
        </button>
      </div>
        </template>
      </div>
</template>

<script setup lang="ts">
// @ts-nocheck
// The microscope's scan of the career path, shown as a pop-up in the lab and on its own page. The STM tip sweeps a surface, each career stop
// rises as a molecule, and clicking a molecule or one of its ligands shows what was learned there.
// The text comes from the site's own content file, so this page and the Experience page cannot drift apart.
import { TresCanvas } from "@tresjs/core";
import CareerScanScene from "@/components/lab/CareerScanScene.vue";
import { careerLessons } from "@/data/careerLessons.js";
import { education, experience } from "@/data/siteContent";

// fit: fill the height of the box it is placed in (the pop-up in the lab) instead of using its own height.
defineProps({ fit: { type: Boolean, default: false } });
const emit = defineEmits(["close"]);

const supported = ref(false);

const role = (org, word) => experience.find((item) => item.org === org && item.role.includes(word));
const degree = (word) => education.find((item) => item.degree.includes(word));

function fromRole(item, short, skills) {
  return {
    short,
    year: item.date.split(" – ")[0].split(" ").pop(),
    skills,
    date: item.date,
    org: item.org,
    role: item.role,
    summary: item.summary,
    bullets: item.bullets.slice(0, 3),
  };
}

const bachelors = degree("B.S.");
const doctorate = degree("Ph.D.");
const graduate = role("University of Central Florida", "Graduate");

const careerStops = [
  {
    short: "College of Charleston",
    year: bachelors.date,
    skills: [],
    date: bachelors.date,
    org: bachelors.institution,
    role: bachelors.degree,
    summary: "Where the physics started: an undergraduate degree and first research in numerical simulation.",
    bullets: [],
  },
  {
    ...fromRole(graduate, "UCF Ph.D.", ["Python", "SLURM", "Linux"]),
    role: `${graduate.role} · ${doctorate.degree}, ${doctorate.date}`,
  },
  fromRole(role("University of Central Florida", "Postdoctoral"), "UCF Postdoc", ["Reproducibility"]),
  fromRole(role("Bear Cognition", ""), "Bear Cognition", ["Snowflake", "Prefect", "SQL"]),
  fromRole(role("Coca-Cola", ""), "Coca-Cola", ["TypeScript"]),
  fromRole(role("PowerPay", ""), "PowerPay", ["AWS", "Terraform", "MLflow"]),
];

// Each stop becomes a molecule on the surface, and its ligands are the lessons from careerLessons.js.
const scanStops = careerStops.map((stop) => {
  const lessons = careerLessons.find((entry) => entry.stop === stop.short)?.lessons ?? [];
  return { ...stop, name: stop.short, lessons, ligands: lessons.map((lesson) => lesson.label) };
});
// The first three stops are the academic path, the last three the industry one.
scanStops.forEach((stop, index) => {
  stop.track = index < 3 ? "academic" : "industry";
});

// The tips on offer. Each one picks out the stops on its own path and dims the rest.
const scanTips = [
  { id: "industry", name: "Industry tip", colour: "#ff3d81", about: "Data engineering: Bear Cognition, Coca-Cola, PowerPay." },
  { id: "academic", name: "Academic tip", colour: "#4db8ff", about: "Physics and research: College of Charleston, UCF Ph.D., UCF postdoc." },
  { id: "both", name: "Both", colour: "#c79bff", about: "The whole path, all six stops." },
];
const scanTip = ref(null);
// The tip last chosen stays in use while the picker is open again, so the surface does not jump.
const scanTipUsed = ref(null);
const scanTipChoice = computed(() => scanTips.find((option) => option.id === scanTipUsed.value) ?? null);
const tipPicks = (index) => !scanTipUsed.value || scanTipUsed.value === "both" || scanStops[index].track === scanTipUsed.value;
const tipStops = computed(() => scanStops.map((_, index) => index).filter(tipPicks));
const tipLessonTotal = computed(() => tipStops.value.reduce((sum, index) => sum + scanStops[index].lessons.length, 0));
const tipFound = computed(() => [...found.value].filter((key) => tipPicks(Number(key.split("-")[0]))).length);
function chooseTip(id) {
  scanTip.value = id;
  scanTipUsed.value = id;
  const choice = scanTips.find((option) => option.id === id);
  scanControl.tipColour = choice.colour;
  scanControl.active = scanStops.map((_, index) => tipPicks(index));
  // Leave a stop the new tip does not pick out, then start the scan if it has not run yet.
  if (scanFocus.value >= 0 && !tipPicks(scanFocus.value)) scanControl.stop = -1;
  scanControl.start = true;
}
const lessonTotal = scanStops.reduce((sum, stop) => sum + stop.lessons.length, 0);

// The finished pictures on offer. The scene is rebuilt when the choice changes.
const scanLayouts = [
  // {
  //   id: "initials",
  //   name: "Initials and bonds",
  //   about:
  //     "The finished scan spells DA in single atoms. The six stops sit on the letters, faint bonds join them in career order, and the background is a kagome lattice.",
  // },
  {
    id: "corral",
    name: "Quantum corral",
    about:
      "The six stops form a ring of atoms. The finished scan shows waves standing inside the ring, with the monogram in the middle.",
  },
  // {
  //   id: "map",
  //   name: "Route map",
  //   about:
  //     "The surface is the US East Coast. Each stop sits at its city, or just offshore where one city holds two stops, and a ridge traces the route.",
  // },
  { id: "grid", name: "Plain grid", about: "The first version: six molecules in two rows and no overall picture." },
];
const scanLayout = ref("corral");
// Picking a picture starts its scan straight away. Picking the one already showing scans it again.
function chooseLayout(id) {
  if (id === scanLayout.value) scan.value?.reset();
  scanLayout.value = id;
  scanFocus.value = -1;
  scanLesson.value = -1;
  scanned.value = new Set();
  found.value = new Set();
  scanStarted.value = false;
  scanControl.click = null;
  scanControl.stop = null;
  scanControl.ligand = null;
  // The scan starts straight away, unless the visitor has not chosen a tip yet.
  scanControl.start = Boolean(scanTip.value);
  zoomScan(0);
}

const scan = ref(null);
const scanControl = {
  click: null,
  stop: null,
  ligand: null,
  start: false,
  zoom: 1,
  hover: null,
  top: false,
  paused: false,
  // Visitors who ask their system for less motion get the finished image instead of the sweep.
  reduced: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
  readout: null,
};
const scanStage = ref(null);
const scanTop = ref(false);
const scanPop = ref(true); // whether the stop's details are open over the image
function toggleTop() {
  scanTop.value = !scanTop.value;
  scanControl.top = scanTop.value;
}

// The instrument strip under the surface. The scene writes the tip's position every frame, and the
// page reads it a few times a second, which is plenty for numbers.
const tipReadout = ref({ state: "ready", x: "0.50", y: "0.50", z: "0.00" });
let readoutTimer = 0;
let stageWatcher = null;
onMounted(() => {
  readoutTimer = window.setInterval(() => {
    const now = scanControl.readout;
    if (!now || scanControl.paused) return;
    tipReadout.value = { state: now.state, x: now.x.toFixed(2), y: now.y.toFixed(2), z: now.z.toFixed(2) };
    // The last few seconds of tip height, drawn as the trace in the corner of the image.
    zTrace.value = [...zTrace.value.slice(-(TRACE_LENGTH - 1)), now.z];
  }, 150);
  // Nothing moves while the surface is scrolled out of view.
  if (scanStage.value && "IntersectionObserver" in window) {
    stageWatcher = new IntersectionObserver(([entry]) => {
      scanControl.paused = !entry.isIntersecting;
    });
    stageWatcher.observe(scanStage.value);
  }
});
// Escape steps back one level: it closes a stop's details if they are open, and otherwise leaves
// the microscope and returns to the lab, the same as Escape on every other object in the room.
// The controls menu at the right of the image.
const menuOpen = ref(false);
const closeMenu = () => (menuOpen.value = false);
// A click anywhere on the screen outside the menu closes it. This is caught on the way down, because
// the lab's pop-up stops clicks from travelling any further up the page.
function closeMenuFrom(event) {
  if (!event.target.closest?.(".stm-menu")) closeMenu();
}
onMounted(() => window.addEventListener("click", closeMenu));
onBeforeUnmount(() => window.removeEventListener("click", closeMenu));

// Recent tip heights, oldest first.
const TRACE_LENGTH = 80;
const zTrace = ref([]);
const tracePoints = computed(() => {
  const values = zTrace.value;
  if (values.length < 2) return "";
  const top = Math.max(1.2, ...values);
  return values.map((value, index) => `${((index / (TRACE_LENGTH - 1)) * 200).toFixed(1)},${(42 - (value / top) * 38).toFixed(1)}`).join(" ");
});

function onEscape(event) {
  if (event.key !== "Escape") return;
  if (menuOpen.value) return closeMenu();
  if (scanCard.value && scanPop.value) scanPop.value = false;
  else emit("close");
}
onMounted(() => window.addEventListener("keydown", onEscape));
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onEscape);
  window.clearInterval(readoutTimer);
  stageWatcher?.disconnect();
});
const scanZoom = ref(1);
const scanStarted = ref(false);
const scanFocus = ref(-1);
const scanLesson = ref(-1);
const scanned = ref(new Set());
const found = ref(new Set());
const scanCard = computed(() => (scanFocus.value >= 0 ? scanStops[scanFocus.value] : null));
const scanDone = computed(() => scanned.value.size === scanStops.length);
const scanHint = computed(() => {
  if (scanFocus.value >= 0) return "Click a ligand";
  if (scanDone.value) return "Click a molecule";
  return scanStarted.value ? "Scanning…" : "Click the surface to start the scan";
});
// Progress only appears once there is some, so the page does not open on a row of zeros.
const scanProgress = computed(() => {
  if (!tipFound.value) return `${tipStops.value.length} stops · ${tipLessonTotal.value} field notes`;
  return `Field notes read ${tipFound.value} / ${tipLessonTotal.value}`;
});
// "Next stop" and "Previous stop" walk the six stops in career order, wrapping at the ends.
// Only the stops the chosen tip picks out are on the tour.
function stepStop(direction) {
  const stops = tipStops.value;
  const at = stops.indexOf(scanFocus.value);
  scanControl.stop = stops[(at + direction + stops.length) % stops.length];
}
function hoverScan(event) {
  const box = event.currentTarget.getBoundingClientRect();
  scanControl.hover = {
    x: ((event.clientX - box.left) / box.width) * 2 - 1,
    y: -(((event.clientY - box.top) / box.height) * 2 - 1),
  };
}

// Zoom: the buttons on the stage, a pinch on a trackpad, or the wheel with Ctrl or Cmd held.
// A plain wheel is left alone so the page still scrolls. A factor of 0 resets the zoom.
function zoomScan(factor) {
  const next = factor ? scanZoom.value * factor : 1;
  scanZoom.value = Math.abs(next - 1) < 0.02 ? 1 : Math.min(2.6, Math.max(0.6, next));
  scanControl.zoom = scanZoom.value;
}
function wheelScan(event) {
  if (!event.ctrlKey && !event.metaKey) return;
  event.preventDefault();
  zoomScan(Math.exp(-event.deltaY * 0.01));
}

function clickScan(event) {
  const box = event.currentTarget.getBoundingClientRect();
  scanControl.click = {
    x: ((event.clientX - box.left) / box.width) * 2 - 1,
    y: -(((event.clientY - box.top) / box.height) * 2 - 1),
  };
}
function scanFocused(index) {
  // Arriving at a stop opens its details again, even if the last ones were closed.
  scanPop.value = true;
  scanFocus.value = index;
  scanLesson.value = -1;
}
function scanScanned(index) {
  scanned.value = new Set([...scanned.value, index]);
}
function scanLigand({ stop, ligand }) {
  scanPop.value = true;
  scanLesson.value = ligand;
  found.value = new Set([...found.value, `${stop}-${ligand}`]);
}
function scanAgain() {
  scan.value?.reset();
  scanStarted.value = false;
  scanned.value = new Set();
  found.value = new Set();
}

onMounted(() => {
  try {
    const canvas = document.createElement("canvas");
    supported.value = Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    supported.value = false;
  }
});
</script>

<style>
/* The scan is an instrument console: dark in both themes, with its own colours. */
.career-scan {
  --bg: #0a0d0c;
  --panel: #0e1211;
  --text: #ecf1ed;
  --muted: #9ba8a1;
  --accent: #3ddc97;
  --amber: #ffb020;
  --line: rgba(236, 241, 237, 0.12);
  color-scheme: dark;
  padding: 0 0 14px;
  overflow: hidden;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background: var(--bg);
  color: var(--text);
}

.career-scan__fallback {
  margin: 0;
  padding: 26px 14px 12px;
  color: var(--muted);
}

.career-scan .label {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}

.career-scan .label--accent {
  color: var(--accent);
}

.career-scan .stage {
  position: relative;
  height: 460px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--panel);
  overflow: hidden;
}

.career-scan .stage--grab {
  cursor: grab;
  touch-action: none;
}

.career-scan .stage--grab:active {
  cursor: grabbing;
}

.career-scan .stage__note {
  position: absolute;
  left: 16px;
  bottom: 14px;
  pointer-events: none;
}

.career-scan .readout {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 22px;
  min-height: 24px;
  margin: 12px 0 0;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--muted);
}

.career-scan .readout strong {
  font-weight: 500;
  color: var(--text);
}

@media (max-width: 760px) {
  .career-scan .stage {
    height: 360px;
  }
}

.career-scan .stage--game {
  cursor: pointer;
}

.career-scan .stage--game:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}

.career-scan .game-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  margin-top: 14px;
}

.career-scan .game-btn {
  min-height: 42px;
  padding: 0 18px;
  border: 1px solid rgba(236, 241, 237, 0.36);
  border-radius: 999px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.career-scan .game-btn:hover:not(:disabled) {
  border-color: var(--text);
}

.career-scan .game-btn:disabled {
  opacity: 0.35;
  cursor: default;
}

.career-scan .game-btn--primary {
  border-color: var(--text);
  background: var(--text);
  color: var(--bg);
}

.career-scan .game-btn--primary:hover:not(:disabled) {
  border-color: var(--accent);
  background: var(--accent);
}

.career-scan .toolkit__empty {
  margin: 12px 0 0;
  color: var(--muted);
  font-size: 0.92rem;
}

.career-scan .toolkit__done {
  margin: 16px 0 0;
  color: var(--accent);
  font-weight: 600;
}

/* The scan window is the same size as the room in the lab, so moving between them does not jump. */
.career-scan .stage--tall {
  height: min(68vh, 640px);
  min-height: 440px;
  border: 0;
  border-bottom: 1px solid var(--line);
  border-radius: 0;
}

.career-scan > .readout,
.career-scan > .game-bar {
  padding-inline: 14px;
}

.career-scan .game-btn--chip {
  min-height: 36px;
  padding: 0 14px;
  border-color: var(--line);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--muted);
}

.career-scan .game-btn--chip.is-done {
  border-color: rgba(61, 220, 151, 0.5);
  color: var(--text);
}

.career-scan .game-btn--chip.is-done::before {
  content: "";
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 8px;
  border-radius: 999px;
  background: var(--accent);
}

.career-scan .game-btn--chip.is-current {
  border-color: var(--accent);
  background: rgba(61, 220, 151, 0.13);
  color: var(--text);
}

.career-scan .resume-card__sub {
  margin-top: 20px;
}

.career-scan .ligand-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.career-scan .ligand-chip {
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid rgba(61, 220, 151, 0.45);
  border-radius: 8px;
  background: transparent;
  color: var(--accent);
  font-family: var(--font-mono);
  font-size: 0.8rem;
  cursor: pointer;
}

.career-scan .ligand-chip:hover {
  border-color: var(--accent);
}

.career-scan .ligand-chip.is-found {
  background: rgba(61, 220, 151, 0.12);
}

.career-scan .ligand-chip.is-current {
  border-color: var(--accent);
  background: var(--accent);
  color: #04130c;
}

.career-scan .lesson__title {
  margin: 10px 0 0;
  font-family: var(--font-display);
  font-size: 1.3rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.15;
  color: var(--accent);
}

.career-scan .lesson__text {
  margin: 10px 0 0;
}

@media (max-width: 760px) {
  .career-scan .stage--tall {
    height: 420px;
  }
}

.career-scan .zoom {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  gap: 6px;
}

.career-scan .zoom__btn {
  min-width: 34px;
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--line, #26312d);
  border-radius: 8px;
  background: rgba(14, 18, 17, 0.8);
  color: inherit;
  font: inherit;
  font-size: 1.05rem;
  line-height: 1;
  cursor: pointer;
}

.career-scan .zoom__btn--text {
  font-size: 0.8rem;
}

.career-scan .zoom__btn:hover:not(:disabled) {
  border-color: #3ddc97;
}

.career-scan .zoom__btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.career-scan .step-number {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  margin-right: 8px;
  border: 1px solid var(--accent);
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--text);
}

.career-scan .surface-mode {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.career-scan .surface-mode select {
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--panel);
  color: var(--text);
  font: inherit;
  font-size: 0.9rem;
}

.career-scan .tour {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 22px;
}

.career-scan .readout--tip {
  margin-top: 10px;
}

.career-scan .readout__note {
  opacity: 0.6;
}

.career-scan .zoom__btn.is-on {
  border-color: var(--accent);
  background: rgba(61, 220, 151, 0.16);
}

.career-scan .tip-picker {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(8, 11, 10, 0.72);
  backdrop-filter: blur(3px);
}

.career-scan .tip-picker__box {
  width: min(640px, 100%);
  padding: 24px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--panel);
}

.career-scan .tip-picker__box h3 {
  margin: 6px 0 0;
  font-family: var(--font-display);
  font-size: 1.6rem;
  letter-spacing: -0.02em;
}

.career-scan .tip-picker__lead {
  margin: 8px 0 0;
  color: var(--muted);
}

.career-scan .tip-picker__options {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-top: 18px;
}

.career-scan .tip-option {
  display: grid;
  gap: 6px;
  align-content: start;
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: transparent;
  color: var(--text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.career-scan .tip-option:hover, .career-scan .tip-option:focus-visible {
  border-color: var(--accent);
  background: rgba(61, 220, 151, 0.08);
}

.career-scan .tip-option span {
  font-size: 0.85rem;
  line-height: 1.4;
  color: var(--muted);
}

.career-scan .tip-option__swatch {
  display: inline-block;
  width: 12px;
  height: 12px;
  margin-right: 6px;
  border-radius: 999px;
  vertical-align: -1px;
}

.career-scan .game-btn--step:disabled {
  opacity: 0.35;
  cursor: default;
}

@media (max-width: 620px) {
  .career-scan .tip-picker__options {
    grid-template-columns: 1fr;
  }
}

.career-scan .scan-pop {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 2;
  width: min(380px, calc(100% - 24px));
  max-height: calc(100% - 24px);
  overflow-y: auto;
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: rgba(14, 18, 17, 0.92);
  backdrop-filter: blur(6px);
}

.career-scan .scan-pop h3 {
  margin: 6px 0 0;
  padding-right: 28px;
  font-family: var(--font-display);
  font-size: 1.35rem;
  letter-spacing: -0.02em;
  line-height: 1.15;
}

.career-scan .scan-pop__role {
  margin: 6px 0 8px;
  font-size: 0.92rem;
  line-height: 1.4;
}

.career-scan .scan-pop__summary {
  margin: 10px 0 0;
  font-size: 0.92rem;
  line-height: 1.5;
  color: var(--muted);
}

.career-scan .scan-pop__note {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}

.career-scan .scan-pop__note .lesson__title {
  margin-top: 0;
}

.career-scan .scan-pop .tour {
  margin-top: 18px;
}

.career-scan .scan-pop__close {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 32px;
  height: 32px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: transparent;
  color: var(--text);
  font-size: 1.2rem;
  line-height: 1;
  cursor: pointer;
}

.career-scan .scan-pop__close:hover, .career-scan .scan-pop__open:hover {
  border-color: var(--accent);
}

.career-scan .scan-pop__open {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 2;
  height: 34px;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: rgba(14, 18, 17, 0.85);
  color: var(--text);
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

@media (max-width: 720px) {
  .career-scan .scan-pop {
    top: auto;
    bottom: 12px;
    max-height: 58%;
  }
}
/* ----- The instrument's readouts, printed over the image ----- */
.career-scan .stm-data,
.career-scan .stm-scale,
.career-scan .stm-trace {
  position: absolute;
  z-index: 1;
  pointer-events: none;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #d7e2dc;
  text-shadow: 0 1px 2px #000;
}

.career-scan .stm-data {
  top: 12px;
  left: 12px;
  display: grid;
  gap: 3px;
  /* A blurred, darkened panel, so the readout stays legible when the surface is behind it. */
  padding: 9px 12px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: rgba(8, 11, 10, 0.62);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
}

.career-scan .stm-data p,
.career-scan .stm-trace p {
  margin: 0;
}

.career-scan .stm-data strong {
  font-weight: 600;
  color: #ffd27a;
}

.career-scan .stm-data__state {
  display: flex;
  align-items: center;
  gap: 7px;
  font-weight: 600;
}

.career-scan .stm-data__dim {
  opacity: 0.65;
}

.career-scan .stm-led {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #ffb020;
  box-shadow: 0 0 8px currentColor;
}

.career-scan .stm-led--scanning {
  background: #3ddc97;
  animation: stm-blink 0.7s steps(2) infinite;
}

.career-scan .stm-led--ready {
  background: #7d888d;
}

@keyframes stm-blink {
  50% {
    opacity: 0.25;
  }
}

.career-scan .stm-scale {
  top: 64px;
  right: 14px;
  display: grid;
  justify-items: center;
  gap: 4px;
}

.career-scan .stm-scale__bar {
  width: 12px;
  height: 110px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  background: linear-gradient(to bottom, #fff6dc, #f0b44c 30%, #b8651c 62%, #3a1a06);
}

.career-scan .stm-scale__unit {
  opacity: 0.65;
}

.career-scan .stm-trace {
  right: 14px;
  bottom: 12px;
  width: 200px;
  padding: 6px 8px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: rgba(8, 11, 10, 0.72);
}

.career-scan .stm-trace svg {
  display: block;
  width: 100%;
  height: 46px;
  margin-top: 4px;
}

.career-scan .stm-trace__mid {
  stroke: rgba(255, 255, 255, 0.14);
  stroke-dasharray: 3 4;
  vector-effect: non-scaling-stroke;
}

.career-scan .stm-trace__line {
  fill: none;
  stroke: #3ddc97;
  stroke-width: 1.6;
  vector-effect: non-scaling-stroke;
}

/* "Show details" sits on the right, beside the controls menu. */
.career-scan .scan-pop__open {
  top: 12px;
  left: auto;
  right: 142px;
  height: 36px;
}

/* ----- The controls menu ----- */
.career-scan .stm-menu {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 4;
}

.career-scan .stm-menu__button {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: rgba(14, 18, 17, 0.9);
  color: var(--text);
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

.career-scan .stm-menu__button:hover,
.career-scan .stm-menu__button[aria-expanded="true"] {
  border-color: var(--accent);
}

.career-scan .stm-menu__list {
  position: absolute;
  top: 42px;
  right: 0;
  display: grid;
  width: 230px;
  padding: 6px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #0e1211;
  box-shadow: 0 14px 40px rgba(0, 0, 0, 0.55);
}

.career-scan .stm-menu__head {
  margin: 6px 8px 2px;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}

.career-scan .stm-menu__list button {
  padding: 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 0.88rem;
  text-align: left;
  cursor: pointer;
}

.career-scan .stm-menu__list button:hover:not(:disabled) {
  background: rgba(61, 220, 151, 0.14);
}

.career-scan .stm-menu__list button:disabled {
  opacity: 0.4;
  cursor: default;
}

.career-scan .tip-option:disabled {
  opacity: 0.45;
  cursor: default;
}

@media (max-width: 760px) {
  .career-scan .stm-trace,
  .career-scan .stm-scale {
    display: none;
  }
}

/* In the lab's pop-up the scan fills the window it is given: the image takes the spare height. */
.career-scan--fit {
  display: flex;
  flex-direction: column;
  height: 100%;
  border: 0;
  border-radius: 0;
  overflow-y: auto;
}

.career-scan--fit .stage--tall {
  flex: 1 1 0;
  height: auto;
  min-height: 240px;
}

/* On a phone the pop-up sits under the room at its own height, so the image needs a height of its own. */
@media (max-width: 899px) {
  .career-scan--fit {
    height: auto;
  }

  .career-scan--fit .stage--tall {
    flex: none;
    height: 440px;
  }
}

/* The image is shorter here, so the tip picker is wider and more compact, and scrolls if it must. */
.career-scan--fit .tip-picker {
  padding: 10px;
  overflow-y: auto;
}

.career-scan--fit .tip-picker__box {
  width: min(860px, 100%);
  padding: 16px 18px;
}

.career-scan--fit .tip-picker__box h3 {
  font-size: 1.3rem;
}

.career-scan--fit .tip-picker__options {
  margin-top: 12px;
}

.career-scan--fit .tip-option {
  padding: 10px 12px;
}
</style>
