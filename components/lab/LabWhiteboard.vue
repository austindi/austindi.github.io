<template>
  <div class="wb" role="dialog" aria-label="Whiteboard">
    <div class="wb__board">
      <!-- The key restarts every stroke's animation when the board changes or is redrawn. -->
      <svg :key="`${index}-${run}`" class="wb__ink" viewBox="0 0 1000 520" role="img" :aria-label="board.title">
        <template v-for="(item, i) in timeline" :key="i">
          <path
            v-if="item.kind === 'path'"
            :d="item.d"
            pathLength="1"
            class="wb__stroke"
            :stroke="item.colour"
            :stroke-width="item.weight"
            :style="{ animationDelay: `${item.delay}s`, animationDuration: `${item.dur}s` }"
          />
          <text
            v-else
            :x="item.x"
            :y="item.y"
            :font-size="item.size"
            :fill="item.colour"
            :text-anchor="item.anchor"
            :font-weight="item.bold ? 700 : 500"
            class="wb__text"
            :style="{ animationDelay: `${item.delay}s`, animationDuration: `${item.dur}s` }"
          >
            {{ item.text }}
          </text>
        </template>

        <!-- Invisible click targets over the boxes and numbers that open something. -->
        <rect
          v-for="spot in board.spots"
          :key="spot.id"
          :x="spot.x"
          :y="spot.y"
          :width="spot.w"
          :height="spot.h"
          class="wb__spot"
          :class="{ 'wb__spot--on': spot.id === picked }"
          rx="8"
          tabindex="0"
          role="button"
          :aria-label="spot.label"
          @click="pick(spot)"
          @keydown.enter="pick(spot)"
        />

        <!-- The marker follows whatever is being drawn. -->
        <g v-if="marker.show" :transform="`translate(${marker.x} ${marker.y})`" class="wb__marker" aria-hidden="true">
          <g transform="rotate(32)">
            <polygon points="-4,-14 4,-14 0,0" :fill="marker.colour" />
            <rect x="-8" y="-70" width="16" height="57" rx="4" fill="#26302c" />
            <rect x="-8" y="-28" width="16" height="6" :fill="marker.colour" />
          </g>
        </g>
      </svg>

      <!-- A sticky note with the details of the box that was clicked. -->
      <div v-if="note" class="wb__note">
        <p class="wb__note-title">{{ note.label }}</p>
        <p class="wb__note-tools">{{ note.tools }}</p>
        <p class="wb__note-head">Case studies</p>
        <NuxtLink v-for="study in note.studies" :key="study.link" :to="study.link" class="wb__note-link">
          {{ study.title }} →
        </NuxtLink>
      </div>

      <!-- Erasing: a wipe crosses the board before the next one is drawn. -->
      <div v-if="erasing" class="wb__wipe" aria-hidden="true"><i /></div>
    </div>

    <div class="wb__bar">
      <button type="button" class="wb__btn" aria-label="Previous board" @click="go(-1)">←</button>
      <p class="wb__count">{{ index + 1 }} / {{ boards.length }} · {{ board.title }}</p>
      <button type="button" class="wb__btn wb__btn--next" aria-label="Erase and draw the next board" @click="go(1)">
        Next board →
      </button>
      <button type="button" class="wb__btn wb__btn--quiet" @click="redraw">Draw again</button>
      <button type="button" class="wb__close" aria-label="Close the whiteboard" @click="$emit('close')">×</button>
    </div>
  </div>
</template>

<script setup lang="ts">
// The whiteboard in the lab. It holds four boards. A marker draws each one quickly, and the arrow
// erases it and draws the next. Each board is a list of strokes and lines of text in drawing order,
// so the animation is just "show the next item, with the marker at its position".
// The words come from the site's content file. Only the layout is written here.
import { howIWork, impactStats, projects, skillGroups } from "@/data/siteContent";

defineEmits<{ (event: "close"): void }>();

const INK = "#1e2b26";
const GREEN = "#0b7a53";
const BLUE = "#1f5f99";
const RED = "#c0392b";
const DRAW_SECONDS = 2.6; // how long the marker takes to draw one whole board
const ERASE_SECONDS = 0.45;

type Item = {
  kind: "path" | "text";
  colour: string;
  // Where the marker starts and ends while drawing this item.
  from: [number, number];
  to: [number, number];
  // How much drawing time the item takes, before all items are scaled to fit DRAW_SECONDS.
  cost: number;
  d?: string;
  weight?: number;
  x?: number;
  y?: number;
  text?: string;
  size?: number;
  anchor?: string;
  bold?: boolean;
  delay?: number;
  dur?: number;
};
type Spot = { id: string; label: string; x: number; y: number; w: number; h: number; link?: string };
type Board = { title: string; items: Item[]; spots: Spot[] };

// ----- Drawing helpers -----
// A repeatable wobble, so lines look hand-drawn but come out the same on every visit.
let seed = 7;
function wobble(amount = 2.5) {
  seed = (seed * 16807) % 2147483647;
  return ((seed / 2147483647) * 2 - 1) * amount;
}

function line(x1: number, y1: number, x2: number, y2: number, colour = INK, weight = 3): Item {
  const a: [number, number] = [x1 + wobble(), y1 + wobble()];
  const b: [number, number] = [x2 + wobble(), y2 + wobble()];
  return { kind: "path", d: `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`, colour, weight, from: a, to: b, cost: 0.5 + Math.hypot(x2 - x1, y2 - y1) / 500 };
}

// A box is four separate strokes that overshoot the corners a little.
function box(x: number, y: number, w: number, h: number, colour = INK): Item[] {
  return [line(x - 4, y, x + w + 4, y, colour), line(x + w, y - 4, x + w, y + h + 4, colour), line(x + w + 4, y + h, x - 4, y + h, colour), line(x, y + h + 4, x, y - 4, colour)];
}

function arrow(x1: number, y1: number, x2: number, y2: number, colour = INK): Item[] {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = (turn: number) => line(x2, y2, x2 - 16 * Math.cos(angle + turn), y2 - 16 * Math.sin(angle + turn), colour);
  return [line(x1, y1, x2, y2, colour), head(0.5), head(-0.5)];
}

function circle(cx: number, cy: number, r: number, colour = INK): Item {
  return {
    kind: "path",
    d: `M${cx - r} ${cy + wobble(1)} a${r} ${r} 0 1 1 ${r * 2} 0 a${r} ${r} 0 1 1 ${-r * 2} ${wobble(1)}`,
    colour,
    weight: 3,
    from: [cx - r, cy],
    to: [cx + r, cy],
    cost: 0.8,
  };
}

function write(text: string, x: number, y: number, size = 26, colour = INK, anchor = "start", bold = false): Item {
  // Estimated width of the handwriting font, to know where the marker ends up.
  const width = text.length * size * 0.4;
  const left = anchor === "middle" ? x - width / 2 : x;
  return { kind: "text", text, x, y, size, colour, anchor, bold, from: [left, y - size * 0.3], to: [left + width, y - size * 0.3], cost: 0.6 + text.length / 28 };
}

function heading(text: string): Item[] {
  return [write(text, 40, 62, 46, INK, "start", true), line(40, 76, 40 + text.length * 19, 74, GREEN, 4)];
}

function wrap(text: string, limit: number) {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(" ")) {
    if (current && (current + " " + word).length > limit) {
      lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

// ----- Board 1: the kind of system I build, as an architecture sketch -----
// Each box names the tools I use there and the case studies where that part was the hard problem.
const study = (link: string) => ({ link, title: projects.find((project) => project.link === link)?.title ?? link });
const parts = [
  { id: "sources", label: "Sources", x: 40, y: 135, tools: "APIs · SQL Server · semi-structured and messy partner data", studies: ["/automation-messy-data", "/loan-reporting-engine"] },
  { id: "workflows", label: "Workflows", x: 265, y: 135, tools: "Prefect · Python · workflow orchestration · data pipelines", studies: ["/prefect-workflow-ecosystem", "/applicant-remarketing-system", "/agentic-repair"] },
  { id: "warehouse", label: "Warehouse", x: 490, y: 135, tools: "Snowflake · PostgreSQL · Parquet · SQL", studies: ["/loan-reporting-engine", "/underwriting-risk-model"] },
  { id: "models", label: "Models", x: 265, y: 275, tools: "MLflow model platforms · model serving and batch scoring", studies: ["/ml-model-platform", "/underwriting-risk-model"] },
  { id: "apps", label: "Apps", x: 490, y: 275, tools: "Nuxt / Vue · TypeScript · APIs", studies: ["/applicant-remarketing-system", "/esign-document-platform"] },
  { id: "infra", label: "Infrastructure", x: 40, y: 405, w: 620, h: 62, tools: "AWS · Terraform · Docker · CI/CD · observability", studies: ["/ai-driven-pipeline-observability", "/hpc-orchestration-pipelines"] },
].map((part) => ({ w: 170, h: 70, ...part, studies: part.studies.map(study) }));

function systemBoard(): Board {
  const items: Item[] = [...heading("How I build systems"), write("click a box", 420, 60, 26, GREEN)];
  for (const part of parts) {
    items.push(...box(part.x, part.y, part.w, part.h, part.id === "infra" ? BLUE : INK));
    const label = part.id === "infra" ? "Infrastructure under all of it: AWS · Terraform · CI/CD" : part.label;
    items.push(write(label, part.x + part.w / 2, part.y + part.h / 2 + 10, 30, part.id === "infra" ? BLUE : INK, "middle"));
  }
  items.push(...arrow(214, 170, 261, 170), ...arrow(439, 170, 486, 170), ...arrow(350, 209, 350, 271), ...arrow(575, 209, 575, 271), ...arrow(439, 310, 486, 310));
  return { title: "How I build systems", items, spots: parts.map((part) => ({ id: part.id, label: part.label, x: part.x, y: part.y, w: part.w, h: part.h })) };
}

// ----- Board 2: the headline numbers, each one leading to its case study -----
function numbersBoard(): Board {
  const items: Item[] = [...heading("The numbers")];
  const spots: Spot[] = [];
  impactStats.forEach((stat, i) => {
    const x = 50 + (i % 2) * 470;
    const y = 120 + Math.floor(i / 2) * 195;
    items.push(write(stat.value, x, y + 68, 84, i % 2 ? BLUE : GREEN, "start", true));
    items.push(line(x, y + 82, x + stat.value.length * 36, y + 80, RED, 4));
    wrap(stat.label, 38).forEach((text, row) => items.push(write(text, x, y + 116 + row * 30, 28)));
    spots.push({ id: stat.link, label: `${stat.value}: ${stat.label}`, x: x - 14, y: y - 4, w: 440, h: 172, link: stat.link });
  });
  return { title: "The numbers", items, spots };
}

// ----- Board 3: how I work, as numbered steps -----
function methodBoard(): Board {
  const items: Item[] = [...heading("How I work")];
  howIWork.forEach((step, i) => {
    const y = 128 + i * 54;
    items.push(circle(62, y - 9, 19, GREEN), write(String(i + 1), 62, y, 28, GREEN, "middle", true), write(step, 100, y, 29));
    if (i < howIWork.length - 1) items.push(line(62, y + 12, 62, y + 24, GREEN));
  });
  return { title: "How I work", items, spots: [] };
}

// ----- Board 4: the toolbox, one cluster per skill group -----
function toolboxBoard(): Board {
  const items: Item[] = [...heading("Toolbox")];
  const places = [
    [40, 125],
    [370, 125],
    [700, 125],
    [40, 345],
    [370, 345],
  ];
  skillGroups.forEach((group, i) => {
    const [x, y] = places[i] ?? [700, 345];
    const colour = [BLUE, GREEN, RED, BLUE, GREEN][i % 5];
    items.push(write(group.title, x, y, 30, colour, "start", true), line(x, y + 10, x + group.title.length * 12.5, y + 9, colour));
    wrap(group.items.join(" · "), 31).forEach((text, row) => items.push(write(text, x, y + 42 + row * 28, 25)));
  });
  return { title: "Toolbox", items, spots: [] };
}

const boards: Board[] = [systemBoard(), numbersBoard(), methodBoard(), toolboxBoard()];

// ----- State and timing -----
const index = ref(0);
const run = ref(0);
const erasing = ref(false);
const picked = ref<string | null>(null);
const board = computed(() => boards[index.value]);
const note = computed(() => (index.value === 0 ? parts.find((part) => part.id === picked.value) ?? null : null));
const marker = reactive({ show: false, x: 0, y: 0, colour: INK });

// Every item gets a start time and a duration, scaled so the whole board takes DRAW_SECONDS.
const timeline = computed(() => {
  const total = board.value.items.reduce((sum, item) => sum + item.cost, 0);
  let at = 0;
  return board.value.items.map((item) => {
    const dur = (item.cost / total) * DRAW_SECONDS;
    const timed = { ...item, delay: at, dur };
    at += dur;
    return timed;
  });
});

let frame = 0;
let started = 0;
let eraseTimer = 0;
let reduced = false;

function moveMarker() {
  const elapsed = (performance.now() - started) / 1000;
  const item = timeline.value.find((entry) => elapsed < entry.delay! + entry.dur!);
  if (!item) {
    marker.show = false;
    return;
  }
  const part = Math.max(0, (elapsed - item.delay!) / item.dur!);
  marker.show = true;
  marker.x = item.from[0] + (item.to[0] - item.from[0]) * part;
  marker.y = item.from[1] + (item.to[1] - item.from[1]) * part;
  marker.colour = item.colour;
  frame = requestAnimationFrame(moveMarker);
}

function draw() {
  cancelAnimationFrame(frame);
  run.value += 1;
  marker.show = false;
  if (reduced) return; // the finished board is shown at once
  started = performance.now();
  frame = requestAnimationFrame(moveMarker);
}

function redraw() {
  if (!erasing.value) draw();
}

// Erase the board, then let the marker draw the next one.
function go(direction: number) {
  if (erasing.value) return;
  const next = (index.value + direction + boards.length) % boards.length;
  cancelAnimationFrame(frame);
  marker.show = false;
  picked.value = null;
  const swap = () => {
    index.value = next;
    erasing.value = false;
    draw();
  };
  if (reduced) return swap();
  erasing.value = true;
  eraseTimer = window.setTimeout(swap, ERASE_SECONDS * 1000);
}

function pick(spot: Spot) {
  if (spot.link) return navigateTo(spot.link);
  picked.value = picked.value === spot.id ? null : spot.id;
}

function onKey(event: KeyboardEvent) {
  if (event.key === "ArrowRight") go(1);
  if (event.key === "ArrowLeft") go(-1);
}

onMounted(() => {
  reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.addEventListener("keydown", onKey);
  draw();
});

onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  window.clearTimeout(eraseTimer);
  window.removeEventListener("keydown", onKey);
});
</script>

<style scoped>
/* The whiteboard is white in both themes, with a grey metal frame like the one on the lab wall. */
.wb {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #6f7a7e;
  background: #f3f5f1;
  color: #1e2b26;
  cursor: default;
  animation: wb-open 0.25s ease-out;
}

.wb__board {
  position: relative;
  flex: 1;
  min-height: 0;
}

.wb__ink {
  display: block;
  width: 100%;
  height: 100%;
  font-family: "Caveat", "Bradley Hand", "Segoe Print", cursive;
}

/* Each stroke starts hidden and is drawn along its length. */
.wb__stroke {
  fill: none;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: wb-draw linear forwards;
}

/* Each line of text is uncovered from left to right, as if written. */
.wb__text {
  clip-path: inset(-20% 100% -20% 0);
  animation: wb-write linear forwards;
}

.wb__spot {
  fill: transparent;
  stroke: transparent;
  stroke-width: 3;
  cursor: pointer;
  outline: none;
}

.wb__spot:hover,
.wb__spot:focus-visible {
  fill: rgba(11, 122, 83, 0.1);
}

.wb__spot--on {
  fill: rgba(255, 221, 87, 0.35);
}

.wb__marker {
  pointer-events: none;
  filter: drop-shadow(2px 4px 3px rgba(0, 0, 0, 0.25));
}

.wb__note {
  position: absolute;
  top: 21%;
  right: 2.5%;
  width: 27%;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 14px 16px;
  background: #ffe873;
  color: #1e2b26;
  box-shadow: 3px 6px 12px rgba(0, 0, 0, 0.22);
  transform: rotate(1.2deg);
  animation: wb-open 0.2s ease-out;
}

.wb__note-title {
  margin: 0;
  font-family: "Caveat", "Bradley Hand", cursive;
  font-size: 1.7rem;
  font-weight: 700;
  line-height: 1;
}

.wb__note-tools {
  margin: 0;
  font-size: 0.86rem;
  line-height: 1.4;
}

.wb__note-head {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: 0.66rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #5c5320;
}

.wb__note-link,
.wb__note-link:visited {
  font-size: 0.88rem;
  font-weight: 600;
  line-height: 1.3;
  color: #0b5c3f;
}

/* The wipe grows from the left with the eraser on its leading edge. */
.wb__wipe {
  position: absolute;
  inset: 0 auto 0 0;
  width: 0;
  background: #f3f5f1;
  animation: wb-erase 0.45s ease-in-out forwards;
}

.wb__wipe i {
  position: absolute;
  top: 8%;
  right: -22px;
  width: 44px;
  height: 84%;
  border-radius: 8px;
  background: linear-gradient(90deg, #39423f 0 55%, #c9cfcb 55%);
  box-shadow: 2px 4px 8px rgba(0, 0, 0, 0.3);
}

.wb__bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 8px 8px 14px;
  border-top: 2px solid #c9cfcb;
  background: #e4e8e4;
}

.wb__count {
  min-width: 190px;
  margin: 0;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  color: #46524d;
}

.wb__btn {
  min-height: 38px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1px solid #1e2b26;
  background: transparent;
  color: #1e2b26;
  font-weight: 600;
  cursor: pointer;
}

.wb__btn:hover {
  background: rgba(30, 43, 38, 0.08);
}

.wb__btn--next {
  background: #1e2b26;
  color: #f3f5f1;
}

.wb__btn--next:hover {
  background: #0b7a53;
  border-color: #0b7a53;
}

.wb__btn--quiet {
  margin-left: auto;
  border-color: transparent;
  font-weight: 500;
  color: #46524d;
}

.wb__close {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #46524d;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.wb__close:hover {
  background: rgba(30, 43, 38, 0.1);
}

@keyframes wb-draw {
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes wb-write {
  to {
    clip-path: inset(-20% -5% -20% 0);
  }
}

@keyframes wb-erase {
  to {
    width: 104%;
  }
}

@keyframes wb-open {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
}

@media (prefers-reduced-motion: reduce) {
  .wb,
  .wb__note {
    animation: none;
  }

  .wb__stroke {
    stroke-dashoffset: 0;
    animation: none;
  }

  .wb__text {
    clip-path: none;
    animation: none;
  }
}

/* On a phone the board sits under the room and keeps its shape. */
@media (max-width: 899px) {
  .wb {
    position: static;
    margin-top: 10px;
  }

  .wb__board {
    aspect-ratio: 1000 / 520;
    flex: none;
  }

  .wb__note {
    position: static;
    width: auto;
    margin: 10px;
    transform: none;
  }

  .wb__bar {
    flex-wrap: wrap;
  }

  .wb__count {
    min-width: 0;
    flex: 1;
  }
}
</style>
