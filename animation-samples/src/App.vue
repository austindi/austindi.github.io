<template>
  <main class="page">
    <p class="label label--accent">Tres.js samples</p>
    <h1>Animation ideas for the portfolio</h1>
    <p class="intro">
      Each one is a working Tres.js scene. They are shown in the site's dark theme, at roughly the size they would
      appear in place.
    </p>

    <section class="sample">
      <div class="sample__head">
        <div>
          <p class="label label--accent">05 / Scan the career</p>
          <h2>An STM scan of my career</h2>
        </div>
        <p class="sample__desc">Six stops, each a molecule. Its ligands are what I learned there.</p>
      </div>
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
              <button v-for="option in scanTips" :key="option.id" type="button" class="tip-option" @click="chooseTip(option.id)">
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
        <div class="zoom" @click.stop>
          <button type="button" class="zoom__btn zoom__btn--text" :class="{ 'is-on': scanTop }" :aria-pressed="scanTop" @click="toggleTop">
            Top view
          </button>
          <button type="button" class="zoom__btn" aria-label="Zoom in" :disabled="scanZoom >= 2.6" @click="zoomScan(1.3)">+</button>
          <button type="button" class="zoom__btn" aria-label="Zoom out" :disabled="scanZoom <= 0.6" @click="zoomScan(1 / 1.3)">−</button>
          <button type="button" class="zoom__btn zoom__btn--text" :disabled="scanZoom === 1" @click="zoomScan(0)">Reset</button>
        </div>
      </div>
      <p class="readout readout--tip" aria-hidden="true">
        <span>Tip <strong>{{ tipReadout.state }}</strong></span>
        <span>x <strong>{{ tipReadout.x }}</strong></span>
        <span>y <strong>{{ tipReadout.y }}</strong></span>
        <span>height <strong>{{ tipReadout.z }}</strong></span>
        <span class="readout__note">relative units</span>
      </p>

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
      <div class="game-bar">
        <button
          v-if="scanFocus < 0"
          type="button"
          class="game-btn game-btn--primary"
          :disabled="!scanTip"
          @click="scanControl.stop = tipStops[0]"
        >
          {{ scanDone ? "Start the tour →" : "Scan and start the tour →" }}
        </button>
        <button v-else type="button" class="game-btn" @click="scanControl.stop = -1">← Whole surface</button>
        <button v-if="scanDone" type="button" class="game-btn" @click="scanAgain">Scan again</button>
        <button v-else type="button" class="game-btn" @click="scan?.revealAll()">Skip the scan</button>
        <button type="button" class="game-btn" @click="scanTip = null">
          <i v-if="scanTipChoice" class="tip-option__swatch" :style="{ background: scanTipChoice.colour }" />
          {{ scanTipChoice ? `${scanTipChoice.name} · change` : "Choose tip" }}
        </button>
        <p class="label">{{ scanProgress }}</p>
        <label class="surface-mode">
          <span class="label">Surface</span>
          <select :value="scanLayout" @change="chooseLayout($event.target.value)">
            <option v-for="option in scanLayouts" :key="option.id" :value="option.id">{{ option.name }}</option>
          </select>
        </label>
      </div>

      <p class="fit"><strong>Where it would go:</strong> the About or Experience page, or the Research page as a nod to the STM work.</p>
    </section>

    <section class="sample">
      <div class="sample__head">
        <div>
          <p class="label">04 / The resume as a game</p>
          <h2>Ride the pipeline through my career</h2>
        </div>
        <p class="sample__desc">
          Move the packet from stop to stop. Each stop opens that part of the resume, and the skills picked up on
          the way collect in the toolkit. Use the buttons, the arrow keys, or click a stop.
        </p>
      </div>
      <div
        class="stage stage--game"
        tabindex="0"
        aria-label="Career pipeline. Use the left and right arrow keys to move between stops."
        @keydown.right.prevent="go(1)"
        @keydown.left.prevent="go(-1)"
        @click="clickStage"
      >
        <TresCanvas clear-color="#0e1211" :dpr="[1, 2]">
          <CareerScene
            ref="career"
            :stops="careerStops"
            :target="careerTarget"
            :control="careerControl"
            @arrive="arrived"
            @collect="collected"
            @pick="careerTarget = $event"
          />
        </TresCanvas>
        <p v-if="!started" class="label stage__note">Press → or "Next stop" to begin</p>
      </div>

      <div class="game-bar">
        <button type="button" class="game-btn" :disabled="careerTarget === 0" @click="go(-1)">← Back</button>
        <button v-if="!finished" type="button" class="game-btn game-btn--primary" @click="go(1)">Next stop →</button>
        <button v-else type="button" class="game-btn game-btn--primary" @click="playAgain">Play again</button>
        <p class="label">Stops visited {{ visited.size }} / {{ careerStops.length }}</p>
      </div>

      <div class="game-panel">
        <article v-if="card" class="resume-card">
          <p class="label label--accent">{{ card.date }}</p>
          <h3>{{ card.org }}</h3>
          <p class="resume-card__role">{{ card.role }}</p>
          <p class="resume-card__summary">{{ card.summary }}</p>
          <ul v-if="card.bullets.length">
            <li v-for="bullet in card.bullets" :key="bullet">{{ bullet }}</li>
          </ul>
        </article>
        <article v-else class="resume-card resume-card--empty">
          <p class="label">Start</p>
          <h3>Six stops, from a physics degree to PowerPay</h3>
          <p class="resume-card__summary">Each stop shows the role, what it was about, and the main things built there.</p>
        </article>

        <aside class="toolkit">
          <p class="label">Toolkit collected</p>
          <ul v-if="skills.length" class="toolkit__list">
            <li v-for="skill in skills" :key="skill">{{ skill }}</li>
          </ul>
          <p v-else class="toolkit__empty">Nothing yet. Skills are picked up between stops.</p>
          <p v-if="finished" class="toolkit__done">Pipeline complete. Every stop is green.</p>
        </aside>
      </div>
      <p class="fit"><strong>Where it would go:</strong> the About or Experience page, above the written timeline.</p>
    </section>

    <section class="sample">
      <div class="sample__head">
        <div>
          <p class="label">01 / Home page</p>
          <h2>A pipeline that heals itself</h2>
        </div>
        <p class="sample__desc">
          Data moves through the stages of a pipeline. Every few seconds a stage fails, work queues up behind it, it
          retries, recovers, and the backlog drains.
        </p>
      </div>
      <div class="stage">
        <TresCanvas clear-color="#0e1211" :dpr="[1, 2]">
          <PipelineScene @event="addEvent" />
        </TresCanvas>
      </div>
      <ul class="log" aria-live="off">
        <li v-for="entry in events" :key="entry.id" :class="`is-${entry.kind}`">{{ entry.text }}</li>
      </ul>
      <p class="fit"><strong>Where it would go:</strong> beside or under the home page headline.</p>
    </section>

    <section class="sample">
      <div class="sample__head">
        <div>
          <p class="label">02 / Research page</p>
          <h2>A molecule you can turn</h2>
        </div>
        <p class="sample__desc">
          A single platinum atom held by two ligands on a gold surface, like the single-atom catalysts in the Ph.D.
          work. It rotates slowly. Drag to turn it yourself.
        </p>
      </div>
      <div
        class="stage stage--grab"
        @pointerdown="startDrag"
        @pointermove="moveDrag"
        @pointerup="endDrag"
        @pointercancel="endDrag"
        @pointerleave="endDrag"
      >
        <TresCanvas clear-color="#0e1211" :dpr="[1, 2]">
          <MoleculeScene :control="control" />
        </TresCanvas>
        <p class="label stage__note">Drag to rotate</p>
      </div>
      <ul class="legend">
        <li><i style="background: #e8eeeb" />Platinum</li>
        <li><i style="background: #5b8def" />Nitrogen</li>
        <li><i style="background: #e5534b" />Oxygen</li>
        <li><i style="background: #8a9590" />Carbon</li>
        <li><i style="background: #c9a646" />Gold surface</li>
      </ul>
      <p class="fit"><strong>Where it would go:</strong> the top of the Research page, in place of the portrait.</p>
    </section>

    <section class="sample">
      <div class="sample__head">
        <div>
          <p class="label">03 / Research page or a divider</p>
          <h2>A microscope scan that draws itself</h2>
        </div>
        <p class="sample__desc">
          A tip sweeps back and forth and builds up an STM image one line at a time, the way a scanning tunnelling
          microscope does. It draws the images in the <code>public/stm</code> folder, one per pass.
        </p>
      </div>
      <div class="stage">
        <TresCanvas clear-color="#0e1211" :dpr="[1, 2]">
          <ScanScene @readout="readout = $event" />
        </TresCanvas>
      </div>
      <p class="readout">
        <span>Line <strong>{{ readout.line }}</strong> / 256</span>
        <span>Relative height <strong>{{ readout.height }}</strong></span>
        <span>{{ readout.state }}</span>
      </p>
      <p class="readout"><strong>{{ readout.label }}</strong></p>
      <p class="fit"><strong>Where it would go:</strong> a header strip on the Research page, or between sections on the home page.</p>
    </section>
  </main>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import { TresCanvas } from "@tresjs/core";
import PipelineScene from "./scenes/PipelineScene.vue";
import MoleculeScene from "./scenes/MoleculeScene.vue";
import ScanScene from "./scenes/ScanScene.vue";
import CareerScene from "./scenes/CareerScene.vue";
import CareerScanScene from "./scenes/CareerScanScene.vue";
import { careerLessons } from "./careerLessons.js";
import { education, experience } from "../../data/siteContent.ts";

// ----- Sample 4: the resume as a pipeline -----
// The text comes from the main site's own content file, so the game and the site cannot drift apart.
// Only the short station names and the skills picked up on each leg are written here.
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

const career = ref(null);
const careerTarget = ref(0);
const careerControl = { click: null };
const card = ref(null);
const visited = ref(new Set());
const skills = ref([]);
const started = ref(false);
const finished = computed(() => visited.value.size === careerStops.length);

function go(direction) {
  started.value = true;
  careerTarget.value = Math.min(careerStops.length - 1, Math.max(0, careerTarget.value + direction));
}
function arrived(index) {
  card.value = careerStops[index];
  visited.value = new Set([...visited.value, index]);
}
function collected(skill) {
  if (!skills.value.includes(skill)) skills.value = [...skills.value, skill];
}
function clickStage(event) {
  started.value = true;
  const box = event.currentTarget.getBoundingClientRect();
  careerControl.click = {
    x: ((event.clientX - box.left) / box.width) * 2 - 1,
    y: -(((event.clientY - box.top) / box.height) * 2 - 1),
  };
}
function playAgain() {
  career.value?.reset();
  careerTarget.value = 0;
  card.value = null;
  visited.value = new Set();
  skills.value = [];
  started.value = false;
}

// ----- Sample 5: the STM tip reveals each stop, and its ligands are the lessons -----
// Dates, roles and summaries come from the same stops as sample 4. The lessons are in careerLessons.js.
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
  {
    id: "initials",
    name: "Initials and bonds",
    about:
      "The finished scan spells DA in single atoms. The six stops sit on the letters, faint bonds join them in career order, and the background is a kagome lattice.",
  },
  {
    id: "corral",
    name: "Quantum corral",
    about:
      "The six stops form a ring of atoms. The finished scan shows waves standing inside the ring, with the monogram in the middle.",
  },
  {
    id: "map",
    name: "Route map",
    about:
      "The surface is the US East Coast. Each stop sits at its city, or just offshore where one city holds two stops, and a ridge traces the route.",
  },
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
  }, 150);
  // Nothing moves while the surface is scrolled out of view.
  if (scanStage.value && "IntersectionObserver" in window) {
    stageWatcher = new IntersectionObserver(([entry]) => {
      scanControl.paused = !entry.isIntersecting;
    });
    stageWatcher.observe(scanStage.value);
  }
});
onBeforeUnmount(() => {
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

// ----- Sample 1: event log under the pipeline -----
const events = ref([{ id: 0, kind: "info", text: "pipeline running" }]);
let nextId = 1;
function addEvent(event) {
  events.value = [{ id: nextId++, ...event }, ...events.value].slice(0, 3);
}

// ----- Sample 2: drag to rotate -----
// A plain object the scene reads every frame. It is not reactive on purpose: nothing needs to re-render.
const control = { dragging: false, dx: 0, dy: 0 };
let lastX = 0;
let lastY = 0;
function startDrag(event) {
  control.dragging = true;
  lastX = event.clientX;
  lastY = event.clientY;
  event.currentTarget.setPointerCapture?.(event.pointerId);
}
function moveDrag(event) {
  if (!control.dragging) return;
  control.dx += event.clientX - lastX;
  control.dy += event.clientY - lastY;
  lastX = event.clientX;
  lastY = event.clientY;
}
function endDrag() {
  control.dragging = false;
}

// ----- Sample 3: scan readout -----
const readout = ref(reactive({ line: 0, height: "0.00", state: "scanning", label: "" }));
</script>
