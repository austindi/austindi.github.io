<template>
  <main class="lab">
    <section class="container lab__head">
      <div>
        <p class="label">Lab view</p>
        <h1 class="lab__title">Welcome to the lab.</h1>
        <p class="lab__intro">
          Everything on this site, laid out as a room. You are the scientist: walk around, or pick an object to see what it holds.
        </p>
      </div>
      <div class="lab__quick">
        <button type="button" class="btn btn--primary" @click="touring ? stopTour() : startTour()">
          {{ touring ? `Stop the tour (${tourStep} of ${stations.length})` : "Take the tour" }}
        </button>
        <a href="#lab-list" class="btn">In a hurry? Jump to the list ↓</a>
      </div>
    </section>

    <section class="container">
      <div
        ref="stage"
        class="lab__stage"
        :class="{ 'lab__stage--pointing': hovered }"
        @click="onClick"
        @pointermove="onMove"
        @pointerenter="overStage = true"
        @pointerdown="startLook"
        @pointerup="endLook"
        @pointercancel="endLook"
        @pointerleave="control.hover = null; overStage = false"
      >
        <TresCanvas v-if="supported" clear-color="#0a0e0d" :dpr="[1, 2]" shadows>
          <LabScene ref="scene" :selected="selected" :control="control" @hover="hovered = $event" @near="near = $event" @select="select" />
        </TresCanvas>
        <p v-else class="lab__fallback">
          This browser cannot draw the 3D room. Every object is listed below and opens the same content.
        </p>

        <button
          v-if="supported && !current && nearStation"
          type="button"
          class="lab__hint lab__hint--action label"
          @click.stop="select(nearStation.id)"
        >
          <kbd v-if="!touch">E</kbd> Open the {{ nearStation.object === nearStation.object.toUpperCase() ? nearStation.object : nearStation.object.toLowerCase() }}
        </button>
        <p v-else-if="supported && !current && touch" class="lab__hint label">Arrows to walk and turn · tap the floor or an object</p>
        <p v-else-if="supported && !current" class="lab__hint label">
          <kbd>W</kbd><kbd>S</kbd> walk · <kbd>A</kbd><kbd>D</kbd> turn · drag to look · click the floor or an object
        </p>

        <button
          v-if="supported"
          type="button"
          class="lab__sound"
          :aria-pressed="sound.on.value"
          @click.stop="sound.toggle()"
        >
          {{ sound.on.value ? "Sound on" : "Sound off" }}
        </button>

        <!-- On touch screens there is no keyboard, so the walk keys are buttons. -->
        <div v-if="supported && touch && !current" class="lab__pad" @click.stop>
          <button
            v-for="key in padKeys"
            :key="key.id"
            type="button"
            class="lab__pad-key"
            :class="`lab__pad-key--${key.id}`"
            :aria-label="key.label"
            @pointerdown.stop.prevent="padDown(key.key)"
            @pointerup.stop="padUp(key.key)"
            @pointerleave="padUp(key.key)"
            @pointercancel="padUp(key.key)"
            @contextmenu.prevent
          >
            {{ key.sign }}
          </button>
        </div>
        <p v-if="current?.id === 'stm' && !opened" class="lab__hint label">Opening the career scan…</p>
        <p v-else-if="current && current.id !== 'door' && !opened" class="lab__hint label">Taking a look…</p>

        <!-- The computer opens as a screen listing every case study. -->
        <div v-if="opened === 'computer'" class="lab-screen" role="dialog" aria-label="Software and data engineering work" @click.stop>
          <div class="lab-screen__bar">
            <span class="lab-screen__dots" aria-hidden="true"><i /><i /><i /></span>
            <p class="lab-screen__path">~/work · {{ shownProjects.length }} of {{ projects.length }} case studies</p>
            <button type="button" class="lab-overlay__close" aria-label="Close the screen" @click="select(null)">×</button>
          </div>
          <div class="lab-screen__filters">
            <button
              v-for="name in projectGroups"
              :key="name"
              type="button"
              class="lab-filter"
              :class="{ 'lab-filter--on': projectGroup === name }"
              :aria-pressed="projectGroup === name"
              @click="projectGroup = name"
            >
              {{ name }}
            </button>
          </div>
          <div class="lab-screen__body">
            <NuxtLink v-for="project in shownProjects" :key="project.title" :to="project.link" class="lab-app">
              <span class="lab-app__top">
                <span class="lab-app__group">{{ project.category.split(" · ").slice(1).join(" · ") }}</span>
                <span v-if="project.status" class="lab-app__status" :class="{ 'lab-app__status--progress': project.status !== 'In production' }">
                  {{ project.status }}
                </span>
              </span>
              <span class="lab-app__title">{{ project.title }}</span>
              <span class="lab-app__result">{{ project.result }}</span>
              <span class="lab-app__tech">{{ project.technologies.slice(0, 5).join(" · ") }}</span>
            </NuxtLink>
          </div>
        </div>

        <!-- The papers open one at a time, and the buttons flip through them. -->
        <div v-if="opened === 'papers'" class="lab-papers" role="dialog" aria-label="Publications" @click.stop>
          <button type="button" class="lab-overlay__close lab-papers__close" aria-label="Close the papers" @click="select(null)">×</button>
          <div class="lab-papers__desk">
            <Transition :name="paperTurn" mode="out-in">
              <article :key="paperIndex" class="paper">
                <p class="paper__journal">{{ paper.journal }} · {{ paper.date }}</p>
                <h2 class="paper__title">{{ paper.title }}</h2>
                <div class="paper__columns">
                  <p class="paper__summary"><strong>Summary.</strong> {{ paper.summary }}</p>
                  <img v-if="paper.image_url" :src="`/${paper.image_url}`" alt="" class="paper__figure" />
                </div>
                <a :href="paper.link" target="_blank" rel="noopener noreferrer" class="paper__link">Read the paper →</a>
              </article>
            </Transition>
          </div>
          <div class="lab-papers__nav">
            <button type="button" class="lab-flip" @click="flipPaper(-1)">← Previous</button>
            <p class="lab-papers__count">Paper {{ paperIndex + 1 }} of {{ publicationData.length }}</p>
            <button type="button" class="lab-flip lab-flip--next" @click="flipPaper(1)">Next paper →</button>
          </div>
        </div>

        <!-- The poster board opens as a cork board with every talk and poster pinned to it. -->
        <div v-if="opened === 'posters'" class="lab-board" role="dialog" aria-label="Talks and posters" @click.stop>
          <div class="lab-board__bar">
            <div class="lab-board__filters">
              <button
                v-for="kind in boardKinds"
                :key="kind.id"
                type="button"
                class="lab-board__filter"
                :class="{ 'lab-board__filter--on': boardKind === kind.id }"
                :aria-pressed="boardKind === kind.id"
                @click="boardKind = kind.id"
              >
                {{ kind.label }}
              </button>
            </div>
            <button type="button" class="lab-overlay__close lab-board__close" aria-label="Close the board" @click="select(null)">×</button>
          </div>
          <ul class="lab-board__cork">
            <li
              v-for="(item, index) in shownBoard"
              :key="item.kind + item.title + item.date"
              class="pinned"
              :class="[`pinned--${item.kind}`, `pinned--tilt${index % 4}`]"
            >
              <span class="pinned__pin" aria-hidden="true" />
              <span class="pinned__kind">{{ item.kind === "talk" ? "Talk" : "Poster" }} · {{ item.date }}</span>
              <span class="pinned__title">{{ item.title }}</span>
              <span class="pinned__event">{{ item.event }}</span>
              <span class="pinned__place">{{ item.location }}</span>
            </li>
          </ul>
        </div>

        <!-- The certificates open as a wall of frames: earned ones in full, the ones in progress as outlines. -->
        <div v-if="opened === 'certificates'" class="lab-wall" role="dialog" aria-label="Certifications" @click.stop>
          <div class="lab-wall__bar">
            <p class="lab-wall__count">{{ wallEarned.length }} earned · {{ wallPursuing.filter((cert) => cert.next).length }} up next · {{ wallPursuing.filter((cert) => !cert.next).length }} planned</p>
            <button type="button" class="lab-overlay__close" aria-label="Close the wall" @click="select(null)">×</button>
          </div>
          <div class="lab-wall__frames">
            <a
              v-for="cert in wallEarned"
              :key="cert.name"
              :href="cert.link"
              target="_blank"
              rel="noopener noreferrer"
              class="framed"
            >
              <span class="framed__mat">
                <img :src="`/images/${cert.image}`" alt="" class="framed__badge" />
                <span class="framed__name">{{ cert.name }}</span>
                <span class="framed__meta">{{ cert.issuer }} · {{ certDate(cert.date) }}</span>
                <span class="framed__verify">Verify →</span>
              </span>
            </a>
            <div v-for="cert in wallPursuing" :key="cert.name" class="framed framed--empty">
              <span class="framed__mat">
                <img :src="`/images/${cert.image}`" alt="" class="framed__badge" />
                <span class="framed__name">{{ cert.name }}</span>
                <span class="framed__meta">{{ cert.next ? "Up next" : "Planned" }}</span>
              </span>
            </div>
          </div>
        </div>

        <!-- The whiteboard: a marker draws each board, and the arrow erases it and draws the next. -->
        <LabWhiteboard v-if="opened === 'whiteboard'" @click.stop @close="select(null)" />

        <!-- The microscope opens the career scan in a window over the room. -->
        <div v-if="opened === 'stm'" class="lab-scan" role="dialog" aria-label="STM scan of my career" @click.stop>
          <div class="lab-scan__bar">
            <p class="lab-scan__title">STM · a scan of my career</p>
            <p class="lab-scan__note">Six stops, each a molecule. Its ligands are what I learned there.</p>
            <button type="button" class="lab-overlay__close" aria-label="Close the scan" @click="select(null)">×</button>
          </div>
          <div class="lab-scan__body">
            <LabScan fit @close="select(null)" />
          </div>
        </div>

        <!-- The shelf's boxes hold the experience, the fridge is about me, and the gas cylinders are a game. -->
        <LabArchive v-if="opened === 'shelf'" @click.stop @close="select(null)" />
        <LabFridge v-if="opened === 'fridge'" @click.stop @close="select(null)" />
        <LabGasGame v-if="opened === 'gas'" @click.stop @close="select(null)" />
        <LabPendulumGame v-if="opened === 'pendulum'" @click.stop @close="select(null)" />
        <LabBeamGame v-if="opened === 'beam'" @click.stop @close="select(null)" />
        <!-- The atomic force microscope shows the things done for fun. -->
        <LabAfm v-if="opened === 'afm'" @click.stop @close="select(null)" />

        <!-- The two benches on the front wall are physics games. -->
        <LabLaserGame v-if="opened === 'laser'" @click.stop @close="select(null)" />
        <LabScopeGame v-if="opened === 'scope'" @click.stop @close="select(null)" />

        <!-- The door: three scientists walk in, one for each way to get in touch. These links do the same job. -->
        <div v-if="opened === 'door' && !supported" class="lab-contact" @click.stop>
          <p class="lab-contact__lead">Pick a scientist, or use these:</p>
          <a v-for="way in contactWays" :key="way.id" :href="way.href" :target="way.target" rel="noopener noreferrer" class="lab-contact__link">
            {{ way.label }}
          </a>
          <button type="button" class="lab-overlay__close" aria-label="Close the door" @click="select(null)">×</button>
        </div>

        <aside v-if="current && !ownView.includes(current.id)" class="lab-panel" aria-live="polite" @click.stop>
          <button type="button" class="lab-panel__close" aria-label="Close and see the whole room" @click="select(null)">×</button>
          <p class="label lab-panel__eyebrow">{{ current.eyebrow }}</p>
          <h2 class="lab-panel__title">{{ current.title }}</h2>
          <p class="lab-panel__text">{{ current.text }}</p>

          <ul v-if="current.items.length" class="lab-panel__list">
            <li v-for="item in current.items" :key="item.title">
              <component
                :is="item.to ? NuxtLink : item.href ? 'a' : 'div'"
                :to="item.to"
                :href="item.href"
                :target="item.href && !item.href.startsWith('mailto:') ? '_blank' : undefined"
                :rel="item.href ? 'noopener noreferrer' : undefined"
                class="lab-item"
                :class="{ 'lab-item--link': item.to || item.href }"
              >
                <span class="lab-item__title">{{ item.title }}</span>
                <span v-if="item.note" class="lab-item__note">{{ item.note }}</span>
              </component>
            </li>
          </ul>

          <NuxtLink v-if="current.more" :to="current.more.to" class="btn btn--primary lab-panel__more">
            {{ current.more.label }}
          </NuxtLink>
        </aside>
      </div>

      <div id="lab-list" class="lab__notebook">
        <p class="lab__notebook-title">
          Lab notebook · {{ visited.length }} of {{ stations.length }} opened
          <template v-if="visited.length === stations.length"> · you have seen everything</template>
        </p>
        <div class="lab__notebook-bar" aria-hidden="true">
          <i :style="{ width: `${(visited.length / stations.length) * 100}%` }" />
        </div>
        <p class="lab__notebook-note">Everything in the room is listed here. Picking one opens it straight away, with no walking.</p>
        <button v-if="visited.length" type="button" class="lab__notebook-reset" @click="clearVisited">Clear the notebook</button>
      </div>
      <nav class="lab__stations" aria-label="Objects in the lab">
        <button
          v-for="entry in stations"
          :key="entry.id"
          type="button"
          class="lab-chip"
          :class="{ 'lab-chip--on': selected === entry.id, 'lab-chip--seen': visited.includes(entry.id) }"
          :aria-pressed="selected === entry.id"
          @click="selected === entry.id ? select(null) : jumpTo(entry.id)"
        >
          <span class="lab-chip__object">
            {{ entry.object }}
            <span v-if="visited.includes(entry.id)" class="lab-chip__tick" aria-label="opened">✓</span>
          </span>
          <span class="lab-chip__holds">{{ entry.eyebrow }}</span>
        </button>
      </nav>
    </section>
  </main>
</template>

<script setup lang="ts">
// The lab view: the same content as the standard pages, reached by clicking objects in a 3D room.
// Each object shows a short summary in a panel and links to the full page that already exists.
// The buttons under the room open the same panels, so the page works by keyboard and without WebGL.
import { TresCanvas } from "@tresjs/core";
import { NuxtLink } from "#components";
import { experience, projects, siteMeta } from "@/data/siteContent";
import presentationData from "@/data/presentations.json";
import publicationData from "@/data/publications.json";
import { saveViewMode } from "@/composables/useViewMode";

definePageMeta({
  title: "The Lab — Dave Austin",
  description:
    "Dave Austin's work as a lab you can look around: software and data engineering projects, experience, publications, talks and certifications.",
});

type Item = { title: string; note?: string; to?: string; href?: string };
type StationContent = {
  id: string;
  object: string;
  eyebrow: string;
  title: string;
  text: string;
  items: Item[];
  more?: { label: string; to: string };
};

const certificates = ref<Item[]>([]);

const stations = computed<StationContent[]>(() => [
  {
    id: "computer",
    object: "Computer",
    eyebrow: "Software and data · opens the screen",
    title: `${projects.length} case studies`,
    text: "Production platforms, data pipelines, machine-learning infrastructure and full-stack applications, each written up with the problem, the design and the result.",
    items: projects.slice(0, 6).map((project) => ({
      title: project.title,
      note: project.status ?? project.category,
      to: project.link,
    })),
    more: { label: `All ${projects.length} case studies`, to: "/projects" },
  },
  {
    id: "whiteboard",
    object: "Whiteboard",
    eyebrow: "How I build · drawn for you",
    title: "How I build systems",
    text: "From research computing on national supercomputers to production systems at a lending fintech.",
    items: experience.slice(0, 5).map((role) => ({ title: role.role, note: `${role.org} · ${role.date}` })),
    more: { label: "Full experience", to: "/experience" },
  },
  {
    id: "stm",
    object: "STM",
    eyebrow: "Career path · opens the scan",
    title: "From physics to engineering",
    text: "A scanning tunnelling microscope images a surface atom by atom. I simulated its images for my Ph.D. In this lab it traces the path from physics research to software engineering.",
    items: [...experience]
      .reverse()
      .filter((role) => role.role !== "Teaching Assistant")
      .map((role) => ({ title: role.org, note: role.date })),
    more: { label: "Full experience", to: "/experience" },
  },
  {
    id: "papers",
    object: "Papers on the table",
    eyebrow: "Publications · flip through",
    title: `${publicationData.length} peer-reviewed papers`,
    text: "Computational physics research on catalysts, molecular lattices and electron tunnelling, published with experimental collaborators.",
    items: publicationData.slice(0, 5).map((paper) => ({
      title: paper.title,
      note: `${paper.journal} · ${paper.date}`,
      href: paper.link,
    })),
    more: { label: "All publications", to: "/phd-overview#publications" },
  },
  {
    id: "posters",
    object: "Poster board",
    eyebrow: "Talks and posters · on the board",
    title: `${presentationData.oral.length} talks · ${presentationData.poster.length} posters`,
    text: "Conference presentations of my research, from national meetings to international seminars.",
    items: [...presentationData.oral.slice(0, 3), ...presentationData.poster.slice(0, 2)].map((talk, index) => ({
      title: talk.title,
      note: `${index < 3 ? "Talk" : "Poster"} · ${talk.event} · ${talk.date}`,
    })),
    more: { label: "All talks and posters", to: "/phd-overview#oral" },
  },
  {
    id: "certificates",
    object: "Framed certificates",
    eyebrow: "Certifications · on the wall",
    title: "Cloud and data certifications",
    text: "Certifications I hold, with the ones I am working toward listed on the About page.",
    items: certificates.value,
    more: { label: "About me", to: "/about" },
  },
  {
    id: "door",
    object: "Door",
    eyebrow: "Contact · open the door",
    title: "Say hello",
    text: `I am based in ${siteMeta.location} and glad to talk about engineering roles and hard systems problems.`,
    items: [
      { title: "Email", note: siteMeta.email, href: `mailto:${siteMeta.email}` },
      { title: "LinkedIn", note: "Profile and messages", href: siteMeta.linkedin },
      { title: "GitHub", note: "Code", href: siteMeta.github },
    ],
  },
  {
    id: "pendulum",
    object: "Pendulum",
    eyebrow: "Game · match the period",
    title: "Pendulum",
    text: "Set the string length so a swing takes the target time, on Earth, the Moon and Mars.",
    items: [],
  },
  {
    id: "beam",
    object: "Beam and magnet",
    eyebrow: "Game · hit the detector",
    title: "Beam and magnet",
    text: "Bend an electron beam with a magnetic field until it lands on the detector.",
    items: [],
  },
  {
    id: "afm",
    object: "AFM",
    eyebrow: "For fun · scan the sample",
    title: "Outside work",
    text: "An atomic force microscope, loaded with the things I do for fun.",
    items: [],
  },
  {
    id: "shelf",
    object: "Storage shelf",
    eyebrow: "Experience · open a box",
    title: "Experience",
    text: "One storage box per role, each holding what was built there.",
    items: [],
  },
  {
    id: "fridge",
    object: "Fridge",
    eyebrow: "About me · open the door",
    title: "About me",
    text: "Who I am, what I bring and where I studied.",
    items: [],
  },
  {
    id: "gas",
    object: "Gas cylinders",
    eyebrow: "Game · hit the pressure",
    title: "Gas laws",
    text: "Heat or squeeze a gas until the gauge reads the target pressure.",
    items: [],
  },
  {
    id: "laser",
    object: "Laser table",
    eyebrow: "Game · align the beam",
    title: "Laser alignment",
    text: "Turn the mirrors on the optical table until the beam reaches the detector.",
    items: [],
  },
  {
    id: "scope",
    object: "Oscilloscope",
    eyebrow: "Game · match the signal",
    title: "Signal matching",
    text: "Set frequency, amplitude and phase until your wave sits on the incoming one.",
    items: [],
  },
]);

const stage = ref<HTMLElement | null>(null);
const supported = ref(false);
const selected = ref<string | null>(null);
const hovered = ref<string | null>(null);
const current = computed(() => stations.value.find((entry) => entry.id === selected.value) ?? null);

// Read by the scene every frame. It is a plain object on purpose: pointer movement should not re-render the page.
const control: Record<string, any> = { hover: null, click: null, reduced: false, panelShift: 1, move: { x: 0, z: 0 } };
// The object the scientist is standing next to. E or Enter opens it.
const near = ref<string | null>(null);
const nearStation = computed(() => stations.value.find((entry) => entry.id === near.value) ?? null);

// These objects do not use the summary panel. The computer, the papers, the poster board, the
// certificates and the whiteboard open their own view over the room, and the microscope opens the career scan.
const ownView = ["computer", "papers", "posters", "certificates", "whiteboard", "door", "stm", "laser", "scope", "shelf", "fridge", "gas", "afm", "pendulum", "beam"];
// Which of those views is showing. It opens a moment after the click, once the camera has moved in.
const opened = ref<string | null>(null);
let leaving = 0;
let opening = 0;

// ----- Sound -----
const sound = useLabSound();
control.onStep = () => sound.step();

// ----- The notebook: which objects this visitor has opened, remembered on their device -----
const visited = ref<string[]>([]);
function markVisited(id: string) {
  if (visited.value.includes(id)) return;
  visited.value = [...visited.value, id];
  try {
    localStorage.setItem("lab-visited", JSON.stringify(visited.value));
  } catch {
    // The notebook simply starts empty next time.
  }
}
function clearVisited() {
  visited.value = [];
  try {
    localStorage.removeItem("lab-visited");
  } catch {
    // Nothing was stored.
  }
}

// ----- Touch: the walk keys as buttons -----
const touch = ref(false);
const padKeys = [
  { id: "up", key: "w", sign: "▲", label: "Walk forward" },
  { id: "left", key: "a", sign: "◀", label: "Turn left" },
  { id: "right", key: "d", sign: "▶", label: "Turn right" },
  { id: "down", key: "s", sign: "▼", label: "Walk back" },
];
function padDown(key: string) {
  held.add(key);
  readHeld();
}
function padUp(key: string) {
  held.delete(key);
  readHeld();
}

// Opening from the list skips the walk: the scientist is simply there.
function jumpTo(id: string) {
  stopTour();
  control.jump = true;
  select(id);
  window.setTimeout(() => (control.jump = false), 400);
  stage.value?.scrollIntoView({ behavior: control.reduced ? "auto" : "smooth", block: "nearest" });
}

// ----- The tour: the scientist visits every object in turn -----
const touring = ref(false);
const tourStep = ref(0);
let tourRun = 0;
const pause = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
async function startTour() {
  const run = ++tourRun;
  touring.value = true;
  stage.value?.scrollIntoView({ behavior: control.reduced ? "auto" : "smooth", block: "center" });
  for (let index = 0; index < stations.value.length && run === tourRun; index++) {
    const id = stations.value[index].id;
    tourStep.value = index + 1;
    select(id, true);
    // Wait for the scientist to get there and the view to open, then give it a few seconds on screen.
    for (let waited = 0; waited < 12000 && run === tourRun && opened.value !== id; waited += 200) await pause(200);
    if (run !== tourRun) return;
    await pause(id === "door" ? 4500 : 3800);
    if (run !== tourRun) return;
    select(null, true);
    await pause(900);
  }
  if (run === tourRun) touring.value = false;
}
function stopTour() {
  tourRun += 1;
  touring.value = false;
}

// byTour: the tour itself is making the change. Anything else the visitor does ends the tour.
function select(id: string | null, byTour = false) {
  if (!byTour) stopTour();
  stopWalking();
  if (id === "door") sound.door();
  else if (!id && selected.value) sound.close();
  selected.value = id;
  opened.value = null;
  window.clearTimeout(leaving);
  window.clearTimeout(opening);
  // The door's links appear once the three scientists have walked in. Every other object opens once
  // the lab's own scientist has walked over and had a look at it.
  const walk = id ? (scene.value?.walkTime(id) ?? 0) * 1000 : 0;
  const wait = control.reduced ? 0 : id === "door" ? 3200 : control.jump ? 250 : Math.max(800, walk);
  // With a full view over the room there is no side panel to make space for, so the object stays centred.
  control.panelShift = id && ownView.includes(id) ? 0 : wide?.matches ? 1 : 0;
  if (id && ownView.includes(id)) {
    opening = window.setTimeout(() => {
      opened.value = id;
      markVisited(id);
      if (id !== "door") sound.open();
    }, wait);
  }
}

// ----- The computer screen: every case study, filtered by where the work was done -----
const projectGroups = ["All", ...new Set(projects.map((project) => project.category.split(" · ")[0]))];
const projectGroup = ref("All");
const shownProjects = computed(() =>
  projects.filter((project) => projectGroup.value === "All" || project.category.startsWith(projectGroup.value))
);

// ----- The door: three scientists walk in, each one a way to get in touch -----
const scene = ref<{ contactAt: (point: { x: number; y: number }) => string | null; walkTime: (id: string) => number } | null>(null);
const contactWays = [
  { id: "email", label: `Email · ${siteMeta.email}`, href: `mailto:${siteMeta.email}`, target: undefined },
  { id: "linkedin", label: "LinkedIn", href: siteMeta.linkedin, target: "_blank" },
  { id: "github", label: "GitHub", href: siteMeta.github, target: "_blank" },
];

function openContact(id: string) {
  const way = contactWays.find((entry) => entry.id === id);
  if (!way) return;
  if (way.target) window.open(way.href, "_blank", "noopener");
  else window.location.href = way.href;
}

// ----- The certificate wall: earned certifications framed, the ones in progress as empty frames -----
type Cert = { name: string; image: string; issuer?: string; date?: string; link?: string; next?: boolean };
const wallEarned = ref<Cert[]>([]);
const wallPursuing = ref<Cert[]>([]);
const certDate = (date?: string) =>
  date ? new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "";

// ----- The poster board: every talk and poster, pinned up -----
const boardItems = [
  ...presentationData.oral.map((item) => ({ ...item, kind: "talk" })),
  ...presentationData.poster.map((item) => ({ ...item, kind: "poster" })),
];
const boardKinds = [
  { id: "all", label: `All ${boardItems.length}` },
  { id: "talk", label: `${presentationData.oral.length} talks` },
  { id: "poster", label: `${presentationData.poster.length} posters` },
];
const boardKind = ref("all");
const shownBoard = computed(() => boardItems.filter((item) => boardKind.value === "all" || item.kind === boardKind.value));

// ----- The papers: one at a time, flipped forward or back -----
const paperIndex = ref(0);
const paperTurn = ref("paper-next");
const paper = computed(() => publicationData[paperIndex.value]);

function flipPaper(direction: number) {
  paperTurn.value = direction > 0 ? "paper-next" : "paper-back";
  paperIndex.value = (paperIndex.value + direction + publicationData.length) % publicationData.length;
}

function pointerAt(event: MouseEvent) {
  const box = stage.value!.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * 2 - 1,
    y: -(((event.clientY - box.top) / box.height) * 2 - 1),
  };
}

// Dragging across the room turns the view. A press that barely moves still counts as a click.
let looking = false;
let lookedFar = false;
let lookX = 0;
let lookY = 0;
let lookTravel = 0;
function startLook(event: PointerEvent) {
  if (selected.value || (event.target as HTMLElement).closest("[role=dialog], button, a")) return;
  looking = true;
  lookedFar = false;
  lookTravel = 0;
  lookX = event.clientX;
  lookY = event.clientY;
}
function endLook() {
  looking = false;
}

function onMove(event: PointerEvent) {
  if (looking) {
    const width = stage.value?.clientWidth || 1000;
    const dx = event.clientX - lookX;
    const dy = event.clientY - lookY;
    lookX = event.clientX;
    lookY = event.clientY;
    lookTravel += Math.abs(dx) + Math.abs(dy);
    if (lookTravel > 6) lookedFar = true;
    // Dragging the view right turns the head left, as if pulling the room across.
    control.turn = (control.turn ?? 0) - (dx / width) * 2.6;
    control.tilt = (control.tilt ?? 0) + (dy / width) * 1.6;
  }
  if (event.pointerType !== "touch") control.hover = pointerAt(event);
}

function onClick(event: MouseEvent) {
  // The end of a drag is not a click.
  if (lookedFar) return (lookedFar = false);
  const point = pointerAt(event);
  // A click on one of the scientists opens their link here, while the browser still counts it as the visitor's click.
  const who = scene.value?.contactAt(point);
  if (who) return openContact(who);
  control.click = point;
}

// Keys that walk the scientist. They only apply while the room itself is showing and the visitor is
// not typing or using a button, and the arrow keys only once the pointer or focus is on the room.
const walkKeys: Record<string, [string, number]> = {
  w: ["z", -1], s: ["z", 1], a: ["x", -1], d: ["x", 1],
  arrowup: ["z", -1], arrowdown: ["z", 1], arrowleft: ["x", -1], arrowright: ["x", 1],
};
const held = new Set<string>();
let overStage = false;
function readHeld() {
  const move = { x: 0, z: 0 } as Record<string, number>;
  for (const key of held) move[walkKeys[key][0]] += walkKeys[key][1];
  control.move = { x: Math.sign(move.x), z: Math.sign(move.z) };
}
function stopWalking() {
  held.clear();
  readHeld();
}
function onKeyUp(event: KeyboardEvent) {
  held.delete(event.key.toLowerCase());
  readHeld();
}

function onKey(event: KeyboardEvent) {
  const key = event.key.toLowerCase();
  const target = event.target as HTMLElement | null;
  const typing = target?.closest?.("input, textarea, select, [contenteditable]");
  // Enter on a focused button or link presses it. E always opens the object, even with a button focused.
  const onControl = target?.closest?.("button, a");
  if (!selected.value && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
    if (walkKeys[key] && (!key.startsWith("arrow") || overStage)) {
      event.preventDefault();
      held.add(key);
      readHeld();
      return;
    }
    if ((key === "e" || (key === "enter" && !onControl)) && near.value) {
      event.preventDefault();
      stopWalking();
      return select(near.value);
    }
  }
  // The scan handles Escape itself: the first press closes a stop's details, the next closes the scan.
  if (event.key === "Escape" && opened.value !== "stm") select(null);
  if (opened.value === "papers" && event.key === "ArrowRight") flipPaper(1);
  if (opened.value === "papers" && event.key === "ArrowLeft") flipPaper(-1);
}

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

let wide: MediaQueryList | null = null;
let motion: MediaQueryList | null = null;
// On narrow screens the panel sits under the room, so the selected object stays centred.
const readWide = () => (control.panelShift = wide?.matches && !ownView.includes(selected.value ?? "") ? 1 : 0);
const readMotion = () => (control.reduced = Boolean(motion?.matches));

onMounted(async () => {
  saveViewMode("lab");
  supported.value = hasWebGL();
  wide = window.matchMedia("(min-width: 900px)");
  motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  wide.addEventListener("change", readWide);
  motion.addEventListener("change", readMotion);
  readWide();
  readMotion();
  touch.value = window.matchMedia("(pointer: coarse)").matches;
  sound.restore();
  try {
    const stored = JSON.parse(localStorage.getItem("lab-visited") ?? "[]");
    if (Array.isArray(stored)) visited.value = stored.filter((id) => typeof id === "string");
  } catch {
    // Start with an empty notebook.
  }
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", stopWalking);

  try {
    const response = await fetch("/images/certs.json");
    const data = await response.json();
    wallEarned.value = data.have ?? [];
    wallPursuing.value = [
      ...(data.next ?? []).map((cert: Cert) => ({ ...cert, next: true })),
      ...(data.want ?? []),
    ];
    certificates.value = (data.have ?? []).map((cert: any) => ({
      title: cert.name,
      note: `${cert.issuer} · ${String(cert.date).slice(0, 4)}`,
      href: cert.link,
    }));
  } catch {
    // The panel still links to the About page, which lists the certifications.
  }
});

onBeforeUnmount(() => {
  wide?.removeEventListener("change", readWide);
  motion?.removeEventListener("change", readMotion);
  stopTour();
  sound.stop();
  window.removeEventListener("keydown", onKey);
  window.removeEventListener("keyup", onKeyUp);
  window.removeEventListener("blur", stopWalking);
  window.clearTimeout(leaving);
  window.clearTimeout(opening);
});
</script>

<style scoped>
.lab {
  padding-bottom: 40px;
}

.lab__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  padding-top: 40px;
  padding-bottom: 22px;
}

.lab__title {
  margin: 8px 0 6px;
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 4vw, 2.8rem);
  line-height: 1.05;
}

.lab__intro {
  margin: 0;
  color: var(--muted);
}

/* The room is always dark, in both themes, like a lab with the lights down. */
.lab__stage {
  position: relative;
  height: min(68vh, 640px);
  min-height: 440px;
  overflow: hidden;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background: #0a0e0d;
}

.lab__stage--pointing {
  cursor: pointer;
}

.lab__fallback {
  margin: 0;
  padding: 40px 24px;
  color: #9ba8a1;
}

.lab__hint {
  position: absolute;
  left: 18px;
  bottom: 16px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(8, 12, 11, 0.82);
  color: #e6ece9;
  pointer-events: none;
}

button.lab__hint {
  border: 0;
  font: inherit;
  font-family: var(--font-mono);
  cursor: pointer;
  pointer-events: auto;
}

.lab__sound {
  position: absolute;
  top: 14px;
  left: 16px;
  padding: 6px 12px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  background: rgba(8, 12, 11, 0.82);
  color: #e6ece9;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}

.lab__sound[aria-pressed="true"] {
  border-color: #3ddc97;
  color: #3ddc97;
}

.lab__pad {
  position: absolute;
  right: 14px;
  bottom: 14px;
  display: grid;
  grid-template: "a up b" 52px "left down right" 52px / 52px 52px 52px;
  gap: 6px;
  touch-action: none;
}

.lab__pad-key {
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 12px;
  background: rgba(8, 12, 11, 0.78);
  color: #e6ece9;
  font-size: 1.1rem;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.lab__pad-key:active {
  background: #3ddc97;
  color: #06140e;
}

.lab__pad-key--up { grid-area: up; }
.lab__pad-key--left { grid-area: left; }
.lab__pad-key--right { grid-area: right; }
.lab__pad-key--down { grid-area: down; }

.lab__quick {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.lab__notebook {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px 14px;
  align-items: center;
  margin-top: 18px;
  scroll-margin-top: 90px;
}

.lab__notebook-title {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.lab__notebook-bar {
  grid-column: 1 / -1;
  height: 6px;
  border-radius: 999px;
  background: var(--line);
  overflow: hidden;
}

.lab__notebook-bar i {
  display: block;
  height: 100%;
  background: var(--accent);
  transition: width 0.3s;
}

.lab__notebook-note {
  margin: 0;
  color: var(--muted);
  font-size: 0.9rem;
}

.lab__notebook-reset {
  grid-row: 1;
  grid-column: 2;
  border: 0;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 0.85rem;
  text-decoration: underline;
  cursor: pointer;
}

.lab-chip--seen {
  border-color: color-mix(in srgb, var(--accent) 45%, var(--line));
}

.lab-chip__tick {
  margin-left: 4px;
  color: var(--accent);
}

.lab__hint kbd {
  display: inline-block;
  min-width: 1.5em;
  margin-right: 3px;
  padding: 1px 5px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 5px;
  font: inherit;
  text-align: center;
}

.lab__hint--action {
  background: #3ddc97;
  color: #06140e;
}

.lab__hint--action kbd {
  border-color: rgba(6, 20, 14, 0.5);
}

.lab-panel {
  position: absolute;
  top: 16px;
  right: 16px;
  bottom: 16px;
  width: min(380px, calc(100% - 32px));
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 22px;
  overflow-y: auto;
  border-radius: var(--radius);
  border: 1px solid rgba(236, 241, 237, 0.16);
  background: rgba(14, 19, 17, 0.94);
  color: #ecf1ed;
  cursor: default;
}

.lab-panel__close {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #9ba8a1;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.lab-panel__close:hover {
  background: rgba(236, 241, 237, 0.1);
  color: #ecf1ed;
}

.lab-panel__eyebrow {
  color: #3ddc97;
}

.lab-panel__title {
  margin: 0;
  padding-right: 30px;
  font-family: var(--font-display);
  font-size: 1.5rem;
  line-height: 1.15;
}

.lab-panel__text {
  margin: 0;
  color: #b4c0ba;
  font-size: 0.95rem;
}

.lab-panel__list {
  display: grid;
  gap: 2px;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}

.lab-item {
  display: grid;
  gap: 2px;
  padding: 9px 10px;
  margin-inline: -10px;
  border-radius: var(--radius-sm);
  color: inherit;
  text-decoration: none;
}

.lab-item--link:hover {
  background: rgba(61, 220, 151, 0.1);
}

.lab-item__title {
  font-weight: 600;
  font-size: 0.94rem;
  line-height: 1.3;
}

.lab-item--link .lab-item__title::after {
  content: " →";
  color: #3ddc97;
}

.lab-item__note {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: #9ba8a1;
}

/* The panel is dark in both themes, so its main button uses fixed colours that read on it. */
.lab-panel__more,
.lab-panel__more:visited {
  margin-top: auto;
  flex-shrink: 0;
  background: #3ddc97;
  border-color: #3ddc97;
  color: #06130d;
}

.lab-panel__more:hover {
  background: #7cf0bb;
  border-color: #7cf0bb;
  color: #06130d;
}

/* Shared close button for the views that open over the room. */
.lab-overlay__close {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #9ba8a1;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.lab-overlay__close:hover {
  background: rgba(236, 241, 237, 0.12);
  color: #ecf1ed;
}

/* ----- The microscope's scan ----- */
.lab-scan {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #1d2422;
  background: #0a0d0c;
  color: #ecf1ed;
  cursor: default;
  box-shadow: 0 0 60px rgba(255, 154, 74, 0.16);
}

.lab-scan__bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 6px 8px 6px 16px;
  background: #111715;
  font-family: var(--font-mono, "Geist Mono", ui-monospace, Menlo, monospace);
  font-size: 0.8rem;
}

.lab-scan__title {
  margin: 0;
  font-weight: 600;
}

.lab-scan__note {
  margin: 0 auto 0 0;
  color: #9ba8a1;
}

.lab-scan__body {
  flex: 1;
  min-height: 0;
}

@media (max-width: 899px) {
  .lab-scan {
    position: static;
    margin-top: 10px;
  }

  .lab-scan__note {
    display: none;
  }
}

/* ----- The computer screen ----- */
.lab-screen {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #1d2422;
  background: #07100d;
  color: #ecf1ed;
  box-shadow: 0 0 60px rgba(61, 220, 151, 0.18);
  cursor: default;
  animation: lab-open 0.25s ease-out;
}

.lab-screen__bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 8px 6px 14px;
  background: #111a17;
  border-bottom: 1px solid rgba(236, 241, 237, 0.1);
}

.lab-screen__dots {
  display: flex;
  gap: 6px;
}

.lab-screen__dots i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #2e3a36;
}

.lab-screen__dots i:first-child {
  background: #3ddc97;
}

.lab-screen__path {
  flex: 1;
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: #9ba8a1;
}

.lab-screen__filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 12px 16px 0;
}

.lab-filter {
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(236, 241, 237, 0.18);
  background: transparent;
  color: #b4c0ba;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  cursor: pointer;
}

.lab-filter:hover {
  border-color: #3ddc97;
}

.lab-filter--on {
  background: #3ddc97;
  border-color: #3ddc97;
  color: #06130d;
}

.lab-screen__body {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 10px;
  padding: 14px 16px 18px;
  overflow-y: auto;
}

.lab-app {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px;
  border-radius: 10px;
  border: 1px solid rgba(236, 241, 237, 0.12);
  background: #0d1714;
  color: inherit;
  text-decoration: none;
}

.lab-app:hover {
  border-color: #3ddc97;
  background: #11201b;
}

.lab-app__top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.lab-app__group {
  color: #9ba8a1;
}

.lab-app__status {
  flex-shrink: 0;
  color: #3ddc97;
}

.lab-app__status--progress {
  color: #ffb020;
}

.lab-app__title {
  font-family: var(--font-display);
  font-size: 1.08rem;
  font-weight: 600;
  line-height: 1.2;
}

.lab-app__result {
  font-size: 0.86rem;
  line-height: 1.45;
  color: #b4c0ba;
}

.lab-app__tech {
  margin-top: auto;
  padding-top: 4px;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: #7f8c86;
}

/* ----- The poster board ----- */
.lab-board {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #3a3f3c;
  /* Cork: a warm brown with a fine speckle. */
  background:
    radial-gradient(rgba(0, 0, 0, 0.16) 1px, transparent 1.6px) 0 0 / 9px 9px,
    radial-gradient(rgba(255, 235, 200, 0.1) 1px, transparent 1.6px) 4px 5px / 11px 11px,
    #7a5c3d;
  cursor: default;
  animation: lab-open 0.25s ease-out;
}

.lab-board__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 10px 0 16px;
}

.lab-board__filters {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.lab-board__filter {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(20, 14, 8, 0.5);
  background: rgba(20, 14, 8, 0.45);
  color: #f6efe2;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  cursor: pointer;
}

.lab-board__filter:hover {
  background: rgba(20, 14, 8, 0.65);
}

.lab-board__filter--on,
.lab-board__filter--on:hover {
  background: #f7f6f0;
  border-color: #f7f6f0;
  color: #1b1f1d;
}

.lab-board__close {
  color: #f6efe2;
  background: rgba(20, 14, 8, 0.45);
}

.lab-board__cork {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 20px 18px;
  margin: 0;
  padding: 20px 20px 26px;
  overflow-y: auto;
  list-style: none;
}

/* One pinned sheet. Talks and posters differ by the colour of the strip and the pin. */
.pinned {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 20px 14px 14px;
  border-top: 5px solid #0b7a53;
  background: #f7f6f0;
  color: #1b1f1d;
  box-shadow: 2px 4px 8px rgba(0, 0, 0, 0.35);
}

.pinned--poster {
  border-top-color: #2f7fc2;
}

.pinned--tilt0 {
  transform: rotate(-1.2deg);
}

.pinned--tilt1 {
  transform: rotate(0.8deg);
}

.pinned--tilt2 {
  transform: rotate(-0.4deg);
}

.pinned--tilt3 {
  transform: rotate(1.4deg);
}

.pinned__pin {
  position: absolute;
  top: -9px;
  left: 50%;
  width: 14px;
  height: 14px;
  margin-left: -7px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #ff9a8a, #c0392b 60%);
  box-shadow: 1px 2px 3px rgba(0, 0, 0, 0.45);
}

.pinned--poster .pinned__pin {
  background: radial-gradient(circle at 35% 30%, #9ad0ff, #1f5f99 60%);
}

.pinned__kind {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #0b7a53;
}

.pinned--poster .pinned__kind {
  color: #1f5f99;
}

.pinned__title {
  font-weight: 600;
  font-size: 0.9rem;
  line-height: 1.3;
}

.pinned__event {
  margin-top: auto;
  padding-top: 4px;
  font-size: 0.8rem;
  color: #3d4541;
}

.pinned__place {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: #6a726e;
}

/* ----- The door's contact links ----- */
.lab-contact {
  position: absolute;
  left: 50%;
  bottom: 12px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: max-content;
  max-width: calc(100% - 32px);
  padding: 8px 8px 8px 16px;
  border-radius: 999px;
  border: 1px solid rgba(236, 241, 237, 0.2);
  background: rgba(14, 19, 17, 0.92);
  color: #ecf1ed;
  transform: translateX(-50%);
  cursor: default;
  animation: lab-rise 0.3s ease-out;
}

.lab-contact__lead {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: #9ba8a1;
}

.lab-contact__link,
.lab-contact__link:visited {
  padding: 7px 14px;
  border-radius: 999px;
  border: 1px solid rgba(236, 241, 237, 0.3);
  color: #ecf1ed;
  font-size: 0.88rem;
  font-weight: 600;
  text-decoration: none;
}

.lab-contact__link:hover {
  border-color: #3ddc97;
  color: #3ddc97;
}

@keyframes lab-rise {
  from {
    opacity: 0;
    transform: translate(-50%, 10px);
  }
}

/* ----- The certificate wall ----- */
.lab-wall {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #1d2422;
  background: linear-gradient(180deg, #24312d, #1a2421);
  color: #ecf1ed;
  cursor: default;
  animation: lab-open 0.25s ease-out;
}

.lab-wall__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 8px 0 18px;
}

.lab-wall__count {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #b4c0ba;
}

.lab-wall__frames {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 22px;
  padding: 16px 22px 26px;
  overflow-y: auto;
}

/* A frame: dark wood edge, cream mat, the badge in the middle. */
.framed {
  display: flex;
  padding: 9px;
  border-radius: 3px;
  background: linear-gradient(135deg, #3b2a1c, #23180f);
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.45);
  color: #1b1f1d;
  text-decoration: none;
}

a.framed:hover {
  background: linear-gradient(135deg, #3ddc97, #1f8f63);
}

.framed__mat {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 18px 12px 14px;
  background: #f7f6f0;
  text-align: center;
}

.framed__badge {
  width: 104px;
  height: 104px;
  object-fit: contain;
}

.framed__name {
  font-weight: 600;
  font-size: 0.9rem;
  line-height: 1.3;
}

.framed__meta {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: #5d6661;
}

.framed__verify {
  margin-top: auto;
  padding-top: 4px;
  font-size: 0.82rem;
  font-weight: 600;
  color: #0b7a53;
}

/* Not earned yet: an outline of a frame with the badge faded, so it cannot be mistaken for one held. */
.framed--empty {
  background: transparent;
  border: 2px dashed rgba(236, 241, 237, 0.3);
  box-shadow: none;
  padding: 7px;
}

.framed--empty .framed__mat {
  background: rgba(236, 241, 237, 0.05);
  color: #b4c0ba;
}

.framed--empty .framed__badge {
  filter: grayscale(1);
  opacity: 0.4;
}

.framed--empty .framed__meta {
  color: #ffb020;
}

/* ----- The papers ----- */
/* The papers open in a window the same size as the computer screen. */
.lab-papers {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 16px 16px 12px;
  border-radius: 12px;
  border: 6px solid #1d2422;
  background: rgba(8, 12, 11, 0.94);
  cursor: default;
  animation: lab-open 0.25s ease-out;
}

.lab-papers__close {
  position: absolute;
  top: 6px;
  right: 6px;
}

.lab-papers__desk {
  flex: 1;
  min-height: 0;
  width: calc(100% - 80px);
  perspective: 1600px;
}

/* A sheet of paper: light in both themes, with a second sheet showing underneath. */
.paper {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  padding: 30px 34px;
  overflow-y: auto;
  border-radius: 4px;
  background: #f7f6f0;
  color: #1b1f1d;
  box-shadow:
    6px 6px 0 -1px #e4e2d8,
    6px 6px 0 0 #c9c6ba,
    0 18px 40px rgba(0, 0, 0, 0.5);
  transform-origin: left center;
}

.paper__journal {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #0b7a53;
}

.paper__title {
  margin: 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(1.2rem, 2.4vw, 1.6rem);
  font-weight: 700;
  line-height: 1.25;
}

.paper__columns {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 22px;
  align-items: start;
  padding-top: 12px;
  border-top: 1px solid #cfcdc2;
}

.paper__summary {
  margin: 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 0.98rem;
  line-height: 1.6;
}

.paper__figure {
  width: 100%;
  max-height: 260px;
  object-fit: contain;
  border: 1px solid #cfcdc2;
  background: #ffffff;
}

.paper__link,
.paper__link:visited {
  margin-top: auto;
  align-self: flex-start;
  font-weight: 600;
  color: #0b7a53;
}

.lab-papers__nav {
  display: flex;
  align-items: center;
  gap: 16px;
}

.lab-papers__count {
  min-width: 110px;
  margin: 0;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: #b4c0ba;
}

.lab-flip {
  min-height: 42px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid rgba(236, 241, 237, 0.4);
  background: rgba(14, 19, 17, 0.9);
  color: #ecf1ed;
  font-weight: 600;
  cursor: pointer;
}

.lab-flip:hover {
  border-color: #ecf1ed;
}

.lab-flip--next {
  background: #3ddc97;
  border-color: #3ddc97;
  color: #06130d;
}

.lab-flip--next:hover {
  background: #7cf0bb;
  border-color: #7cf0bb;
}

/* Turning a page: the sheet swings away on its left edge and the next one swings in. */
.paper-next-enter-active,
.paper-next-leave-active,
.paper-back-enter-active,
.paper-back-leave-active {
  transition: transform 0.22s ease-in, opacity 0.22s ease-in;
}

.paper-next-leave-to,
.paper-back-enter-from {
  transform: rotateY(-75deg);
  opacity: 0;
}

.paper-next-enter-from,
.paper-back-leave-to {
  transform: rotateY(35deg);
  opacity: 0;
}

@keyframes lab-open {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
}

@media (prefers-reduced-motion: reduce) {
  .lab-screen,
  .lab-papers,
  .lab-board,
  .lab-wall {
    animation: none;
  }

  .pinned {
    transform: none;
  }

  .paper-next-enter-active,
  .paper-next-leave-active,
  .paper-back-enter-active,
  .paper-back-leave-active {
    transition: none;
  }
}

.lab__stations {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px;
  margin-top: 12px;
}

.lab-chip {
  display: grid;
  gap: 3px;
  padding: 10px 12px;
  text-align: left;
  border-radius: var(--radius-sm);
  border: 1px solid var(--line);
  background: var(--panel);
  color: var(--text);
  cursor: pointer;
}

.lab-chip:hover,
.lab-chip--on {
  border-color: var(--accent);
}

.lab-chip--on {
  background: var(--accent-soft);
}

.lab-chip__object {
  font-weight: 600;
  font-size: 0.92rem;
}

.lab-chip__holds {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--muted);
}

@media (max-width: 899px) {
  .lab__head {
    flex-direction: column;
    align-items: flex-start;
  }

  .lab__stage {
    height: auto;
    min-height: 0;
    overflow: visible;
    background: transparent;
    border: 0;
  }

  .lab__stage :deep(canvas),
  .lab__stage > :first-child {
    height: 56vh !important;
    min-height: 320px;
    border-radius: var(--radius);
  }

  .lab-panel {
    position: static;
    width: auto;
    margin-top: 10px;
  }

  /* On a phone the screen and the papers sit under the room at their natural height. */
  .lab-screen,
  .lab-papers,
  .lab-board,
  .lab-wall {
    position: static;
    margin-top: 10px;
  }

  .lab-papers {
    padding: 12px 0;
    border: 0;
    background: transparent;
  }

  .lab-papers__desk {
    width: 100%;
  }

  .lab-papers__close {
    display: none;
  }

  .lab-contact {
    position: static;
    max-width: none;
    margin-top: 10px;
    border-radius: var(--radius);
    transform: none;
    animation: none;
  }

  .lab-papers__count {
    color: var(--muted);
  }

  .lab-flip:not(.lab-flip--next) {
    background: var(--panel);
    color: var(--text);
    border-color: var(--line-strong);
  }

  .paper {
    height: auto;
    padding: 22px;
  }

  .paper__columns {
    grid-template-columns: 1fr;
  }

  .lab__hint {
    display: none;
  }
}
</style>
