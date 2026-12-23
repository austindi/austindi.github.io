<template>
  <div class="laser" role="dialog" aria-label="Laser alignment game">
    <header class="laser__bar">
      <p class="laser__title">Optical table · align the beam</p>
      <p class="laser__status">Level {{ level + 1 }} of {{ levels.length }} · {{ flips }} {{ flips === 1 ? "turn" : "turns" }}</p>
      <button type="button" class="laser__close" aria-label="Close the game" @click="$emit('close')">×</button>
    </header>

    <div class="laser__table">
      <svg class="laser__svg" :viewBox="`0 0 ${COLS * CELL} ${ROWS * CELL}`" role="img" :aria-label="summary">
        <!-- The breadboard's grid of mounting holes. -->
        <template v-for="row in ROWS + 1" :key="`r${row}`">
          <circle v-for="col in COLS + 1" :key="`h${row}-${col}`" :cx="(col - 1) * CELL" :cy="(row - 1) * CELL" r="2.2" class="laser__hole" />
        </template>

        <!-- The laser, on the left edge. -->
        <rect :x="-6" :y="current.row * CELL + CELL / 2 - 13" width="30" height="26" rx="4" class="laser__source" />

        <rect v-for="wall in current.walls" :key="`w${wall[0]}-${wall[1]}`" :x="wall[0] * CELL + 14" :y="wall[1] * CELL + 14" :width="CELL - 28" :height="CELL - 28" rx="5" class="laser__wall" />

        <!-- The detector. -->
        <g :transform="`translate(${current.target[0] * CELL + CELL / 2} ${current.target[1] * CELL + CELL / 2})`">
          <circle r="22" class="laser__detector" :class="{ 'laser__detector--lit': aligned }" />
          <circle r="9" class="laser__eye" :class="{ 'laser__eye--lit': aligned }" />
        </g>

        <polyline :points="beam" class="laser__glow" />
        <polyline :points="beam" class="laser__beam" />

        <!-- Each mirror is a button: a click or Enter turns it a quarter turn. -->
        <g
          v-for="(mirror, index) in mirrors"
          :key="`m${index}`"
          class="laser__mirror"
          role="button"
          tabindex="0"
          :aria-label="`Mirror ${index + 1}, leaning ${mirror.lean === '/' ? 'right' : 'left'}. Turn it.`"
          :transform="`translate(${mirror.col * CELL + CELL / 2} ${mirror.row * CELL + CELL / 2})`"
          @click="turn(index)"
          @keydown.enter.prevent="turn(index)"
          @keydown.space.prevent="turn(index)"
        >
          <circle r="27" class="laser__mount" />
          <line :x1="-19" :y1="mirror.lean === '/' ? 19 : -19" :x2="19" :y2="mirror.lean === '/' ? -19 : 19" class="laser__glass" />
        </g>
      </svg>
    </div>

    <footer class="laser__foot">
      <p v-if="aligned && level < levels.length - 1" class="laser__note laser__note--win">Aligned. The detector reads full power.</p>
      <p v-else-if="aligned" class="laser__note laser__note--win">All {{ levels.length }} tables aligned in {{ total }} turns.</p>
      <p v-else class="laser__note">Click a mirror to turn it. Steer the beam into the detector.</p>
      <button type="button" class="laser__btn" @click="load(level)">Reset</button>
      <button v-if="aligned && level < levels.length - 1" type="button" class="laser__btn laser__btn--go" @click="load(level + 1)">Next table →</button>
      <button v-else-if="aligned" type="button" class="laser__btn laser__btn--go" @click="restart">Play again</button>
    </footer>
  </div>
</template>

<script setup lang="ts">
// A mirror puzzle on the optical table. A laser enters from the left edge and travels in straight
// lines. Each mirror leans one of two ways and turns the beam through a right angle. The player
// turns mirrors until the beam reaches the detector. Every level was checked to be solvable.
defineEmits<{ (event: "close"): void }>();

const COLS = 9;
const ROWS = 5;
const CELL = 100;

type Lean = "/" | "\\";
type Level = { row: number; target: [number, number]; mirrors: [number, number, Lean][]; walls: [number, number][] };
const levels: Level[] = [
  { row: 2, target: [4, 0], mirrors: [[4, 2, "\\"]], walls: [] },
  { row: 4, target: [6, 4], mirrors: [[2, 4, "\\"], [2, 1, "\\"], [6, 1, "/"], [4, 3, "/"]], walls: [] },
  { row: 0, target: [7, 0], mirrors: [[3, 0, "/"], [3, 3, "/"], [7, 3, "\\"], [5, 2, "/"], [1, 3, "\\"]], walls: [[5, 0]] },
  {
    row: 2,
    target: [7, 1],
    mirrors: [[1, 2, "\\"], [1, 0, "\\"], [4, 0, "/"], [4, 4, "/"], [7, 4, "\\"], [6, 0, "/"], [2, 4, "\\"]],
    walls: [[2, 2], [6, 2]],
  },
];

const level = ref(0);
const flips = ref(0);
const total = ref(0);
const mirrors = ref<{ col: number; row: number; lean: Lean }[]>([]);
const current = computed(() => levels[level.value]);

function load(index: number) {
  level.value = index;
  flips.value = 0;
  mirrors.value = levels[index].mirrors.map(([col, row, lean]) => ({ col, row, lean }));
}
function restart() {
  total.value = 0;
  load(0);
}
load(0);

// Follows the beam cell by cell. Rows count downward, so "/" sends a beam travelling right upward.
const trace = computed(() => {
  const points: [number, number][] = [[0, current.value.row + 0.5]];
  let col = -1;
  let row = current.value.row;
  let dx = 1;
  let dy = 0;
  let hit = false;
  for (let step = 0; step < 200; step++) {
    col += dx;
    row += dy;
    const centre: [number, number] = [col + 0.5, row + 0.5];
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) {
      // Off the table: draw the beam to the edge.
      points.push([centre[0] - dx * 0.5, centre[1] - dy * 0.5]);
      break;
    }
    if (col === current.value.target[0] && row === current.value.target[1]) {
      points.push(centre);
      hit = true;
      break;
    }
    if (current.value.walls.some(([wallCol, wallRow]) => wallCol === col && wallRow === row)) {
      points.push([centre[0] - dx * 0.36, centre[1] - dy * 0.36]);
      break;
    }
    const mirror = mirrors.value.find((entry) => entry.col === col && entry.row === row);
    if (mirror) {
      points.push(centre);
      [dx, dy] = mirror.lean === "/" ? [-dy, -dx] : [dy, dx];
    }
  }
  return { points, hit };
});
const aligned = computed(() => trace.value.hit);
const beam = computed(() => trace.value.points.map(([x, y]) => `${x * CELL},${y * CELL}`).join(" "));
const summary = computed(() => (aligned.value ? "The beam reaches the detector." : "The beam misses the detector."));

function turn(index: number) {
  if (aligned.value) return;
  const mirror = mirrors.value[index];
  mirror.lean = mirror.lean === "/" ? "\\" : "/";
  flips.value += 1;
  total.value += 1;
}
</script>

<style scoped>
.laser {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #2a3033;
  background: #101416;
  color: #e8eeeb;
  cursor: default;
}

.laser__bar,
.laser__foot {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 16px;
  background: #171c1f;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.8rem;
}

.laser__title {
  margin: 0;
  font-weight: 600;
}

.laser__status {
  margin: 0 0 0 auto;
  color: #9ba8a1;
}

.laser__close {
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

.laser__close:hover {
  background: rgba(236, 241, 237, 0.12);
  color: #ecf1ed;
}

.laser__table {
  flex: 1;
  min-height: 0;
  display: flex;
  padding: 14px;
  background: radial-gradient(circle at 50% 40%, #2b3135, #1a1e21);
}

.laser__svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}

.laser__hole {
  fill: #0b0d0e;
}

.laser__source {
  fill: #0c0e0f;
  stroke: #ff5a4f;
  stroke-width: 2;
}

.laser__wall {
  fill: #3a4246;
  stroke: #596267;
  stroke-width: 2;
}

.laser__detector {
  fill: #0c0e0f;
  stroke: #7d888d;
  stroke-width: 3;
  transition: stroke 0.2s;
}

.laser__detector--lit {
  stroke: #3ddc97;
}

.laser__eye {
  fill: #2a3033;
  transition: fill 0.2s;
}

.laser__eye--lit {
  fill: #3ddc97;
}

.laser__beam {
  fill: none;
  stroke: #ff4338;
  stroke-width: 3.5;
  stroke-linejoin: round;
  pointer-events: none;
}

.laser__glow {
  fill: none;
  stroke: rgba(255, 67, 56, 0.28);
  stroke-width: 13;
  stroke-linejoin: round;
  pointer-events: none;
}

.laser__mirror {
  cursor: pointer;
  outline: none;
}

.laser__mount {
  fill: rgba(12, 14, 15, 0.85);
  stroke: #7d888d;
  stroke-width: 2;
  transition: stroke 0.15s;
}

.laser__mirror:hover .laser__mount,
.laser__mirror:focus-visible .laser__mount {
  stroke: #3ddc97;
  stroke-width: 3;
}

.laser__glass {
  stroke: #cfe9f4;
  stroke-width: 7;
  stroke-linecap: round;
}

.laser__note {
  margin: 0 auto 0 0;
  color: #9ba8a1;
}

.laser__note--win {
  color: #3ddc97;
}

.laser__btn {
  padding: 7px 14px;
  border: 1px solid rgba(236, 241, 237, 0.3);
  border-radius: 999px;
  background: transparent;
  color: #e8eeeb;
  font: inherit;
  cursor: pointer;
}

.laser__btn:hover {
  border-color: #e8eeeb;
}

.laser__btn--go {
  border-color: #3ddc97;
  background: #3ddc97;
  color: #06140e;
}

@media (max-width: 899px) {
  .laser {
    position: static;
    margin-top: 10px;
  }

  .laser__table {
    aspect-ratio: 9 / 5;
    padding: 8px;
  }

  .laser__foot {
    flex-wrap: wrap;
  }
}
</style>
