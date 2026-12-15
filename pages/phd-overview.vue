<template>
  <div class="page-with-toc">
    <main class="page-with-toc__main">
    <section class="section hero">
      <div class="container">
        <div class="page-header">
          <BackButton />
        </div>
        <h1 class="h1">Scientific Background & Research Foundations</h1>
        <p class="section__desc" style="max-width: 62ch; margin-top: 12px">
          Research experience that shaped how I approach software and systems engineering: computational modeling, large-scale simulation, reproducible analysis, and long-running scientific workflows.
        </p>
        <div class="research-stats">
          <a v-for="stat in researchStats" :key="stat.label" :href="`#${stat.id}`" class="research-stats__item">
            <span class="research-stats__value">{{ stat.value }}</span>
            <span class="research-stats__label">{{ stat.label }}</span>
          </a>
        </div>
      </div>
    </section>

    <!-- Research Experience -->
    <section id="research" class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Research Experience</h2>
          <p class="section__desc">
            The research work most relevant to my engineering background, followed by earlier undergraduate work.
          </p>
        </div>
        <div class="research-experience">
          <article class="research-card card">
            <div class="research-card__label">
              <div class="research-card__row">
                <h3 class="research-card__heading">Postdoctoral Research</h3>
                <p class="research-card__period">Aug 2024 – Mar 2025</p>
              </div>
              <div class="research-card__row">
                <h3 class="research-card__heading">Graduate Research</h3>
                <p class="research-card__period">Aug 2018 – Aug 2024</p>
              </div>
            </div>
            <p class="research-card__text">
              At the University of Central Florida, I built and operated computational workflows for atomic-scale materials research using high-performance computing and simulation tooling. The work centered on modeling electronic structure, catalytic behavior, and nanoscale material interactions, then turning large simulation outputs into reproducible analysis that could support publications and experimental comparison. This work was supported by the National Science Foundation under Professor Talat Rahman.
            </p>
          </article>
          <article class="research-card card">
            <div class="research-card__label">
              <h3 class="research-card__heading">Undergraduate Research</h3>
              <p class="research-card__period">Aug 2014 – July 2018</p>
            </div>
            <p class="research-card__text">
              At the College of Charleston, I built numerical solvers for Hodgkin-Huxley equations and simulated neural networks to study synchronization and phase stability. The work combined mathematical modeling, simulation, and numerical methods, and it laid the foundation for my later work in scientific computing and automation.
            </p>
          </article>
        </div>
      </div>
    </section>

    <!-- Peer-reviewed papers -->
    <section id="publications" class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Peer-reviewed Papers <span class="section__count">{{ publications.length }}</span></h2>
          <p class="section__desc">
            Selected publications in catalysis, surface science, and computational physics.
          </p>
        </div>
        <div class="carousel">
          <button
            type="button"
            class="carousel__arrow"
            aria-label="Previous"
            @click="rotateLeft"
          >
            &#8592;
          </button>
          <div ref="carouselWrapper" class="carousel__wrapper">
            <div class="carousel__slides">
              <article
                v-for="(pub, i) in visiblePublications"
                :key="`${pub.title}-${i}`"
                class="publication-card card"
              >
                <img :src="`/${pub.image_url}`" :alt="pub.title" />
                <h4 class="publication-card__title">{{ pub.title }}</h4>
                <p v-if="pub.journal" class="publication-card__journal">{{ pub.journal }}</p>
                <p v-if="pub.date" class="publication-card__date">{{ pub.date }}</p>
                <p class="publication-card__summary">{{ pub.summary }}</p>
                <div class="publication-card__action">
                  <a :href="pub.link" target="_blank" rel="noopener noreferrer" class="btn">Read More</a>
                </div>
              </article>
            </div>
          </div>
          <button
            type="button"
            class="carousel__arrow"
            aria-label="Next"
            @click="rotateRight"
          >
            &#8594;
          </button>
        </div>
      </div>
    </section>

    <!-- Grants and Awards -->
    <section id="grants-awards" class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Grants and Awards</h2>
          <p class="section__desc">
            Fellowships, travel grants, and recognition from UCF, APS, AVS, and NSF.
          </p>
        </div>
        <div class="awards-list">
          <article
            v-for="(item, i) in grantsAndAwards"
            :key="`award-${i}`"
            class="award-card card"
          >
            <h4 class="award-card__name">{{ item.name }}</h4>
            <p class="award-card__period">{{ item.period }}</p>
            <p v-if="item.organization" class="award-card__org">{{ item.organization }}</p>
            <p v-if="item.details" class="award-card__details">{{ item.details }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- Oral presentations -->
    <section id="oral" class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Oral Presentations <span class="section__count">{{ oralPresentations.length }}</span></h2>
          <p class="section__desc">
            Invited and contributed talks at conferences and symposia.
          </p>
        </div>
        <div class="presentation-list">
          <article
            v-for="(p, i) in visibleOral"
            :key="`oral-${i}`"
            class="presentation-card card"
          >
            <h4 class="presentation-card__title">{{ p.title }}</h4>
            <p class="presentation-card__meta">{{ p.event }}</p>
            <p class="presentation-card__date">{{ p.date }}</p>
            <p class="presentation-card__location">{{ p.location }}</p>
            <p class="presentation-card__authors">{{ p.authors }}</p>
          </article>
        </div>
        <div v-if="oralRest.length > 0" class="presentation-toggle">
          <button
            type="button"
            class="btn"
            @click="showMoreOral = !showMoreOral"
          >
            {{ showMoreOral ? "Show less" : "Show all" }}
          </button>
        </div>
        <div v-if="showMoreOral && oralRest.length" class="presentation-list presentation-list--extra">
          <article
            v-for="(p, i) in oralRest"
            :key="`oral-extra-${i}`"
            class="presentation-card card"
          >
            <h4 class="presentation-card__title">{{ p.title }}</h4>
            <p class="presentation-card__meta">{{ p.event }}</p>
            <p class="presentation-card__date">{{ p.date }}</p>
            <p class="presentation-card__location">{{ p.location }}</p>
            <p class="presentation-card__authors">{{ p.authors }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- Poster presentations -->
    <section id="posters" class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Poster Presentations <span class="section__count">{{ posterPresentations.length }}</span></h2>
          <p class="section__desc">
            Poster presentations at conferences and symposia.
          </p>
        </div>
        <div class="presentation-list">
          <article
            v-for="(p, i) in visiblePoster"
            :key="`poster-${i}`"
            class="presentation-card card"
          >
            <h4 class="presentation-card__title">{{ p.title }}</h4>
            <p class="presentation-card__meta">{{ p.event }}</p>
            <p class="presentation-card__date">{{ p.date }}</p>
            <p class="presentation-card__location">{{ p.location }}</p>
            <p class="presentation-card__authors">{{ p.authors }}</p>
          </article>
        </div>
        <div v-if="posterRest.length > 0" class="presentation-toggle">
          <button
            type="button"
            class="btn"
            @click="showMorePoster = !showMorePoster"
          >
            {{ showMorePoster ? "Show less" : "Show all" }}
          </button>
        </div>
        <div v-if="showMorePoster && posterRest.length" class="presentation-list presentation-list--extra">
          <article
            v-for="(p, i) in posterRest"
            :key="`poster-extra-${i}`"
            class="presentation-card card"
          >
            <h4 class="presentation-card__title">{{ p.title }}</h4>
            <p class="presentation-card__meta">{{ p.event }}</p>
            <p class="presentation-card__date">{{ p.date }}</p>
            <p class="presentation-card__location">{{ p.location }}</p>
            <p class="presentation-card__authors">{{ p.authors }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- Leadership Experience -->
    <section id="leadership" class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Leadership Experience</h2>
          <p class="section__desc">
            Roles in professional and departmental organizations at UCF.
          </p>
        </div>
        <div class="leadership-list">
          <article
            v-for="(item, i) in leadershipExperience"
            :key="`leadership-${i}`"
            class="leadership-card card"
          >
            <h4 class="leadership-card__role">{{ item.role }}</h4>
            <p class="leadership-card__period">{{ item.period }}</p>
            <p class="leadership-card__org">{{ item.organization }}</p>
            <p v-if="item.details" class="leadership-card__details">{{ item.details }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- Contact footer -->
    <footer class="page-footer section">
      <div class="container card page-footer__inner">
        <div class="section__head" style="margin: 0 0 6px">
          <h2 class="section__title" style="margin: 0">Contact</h2>
        </div>
        <p class="section__desc">Open to roles and collaborations.</p>
        <div class="cta">
          <a href="mailto:austindi1133@gmail.com" class="btn btn--primary">Email Me</a>
          <NuxtLink to="/" class="btn">Home</NuxtLink>
          <a href="https://www.linkedin.com/in/dave-austin-ph-d-616865a9" class="btn" target="_blank"
            rel="noopener noreferrer">LinkedIn</a>
          <a href="https://github.com/austindi" class="btn" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </div>
    </footer>
    </main>
    <aside class="page-with-toc__sidebar index-sidebar">
      <div class="index-sidebar__inner">
        <div class="hero__photo" aria-label="Dave Austin portrait"></div>
        <div class="index-sidebar__toc-wrap">
          <PageToc :items="tocItems" />
        </div>
      </div>
    </aside>
  </div>
</template>

<script setup lang="ts">
import presentationData from "@/data/presentations.json";
import publicationData from "@/data/publications.json";

definePageMeta({
  title: "Scientific Background & Research Foundations — Dave Austin",
  description: "Peer-reviewed publications, oral and poster presentations",
});

const tocItems = [
  { id: "research", label: "Research Experience" },
  { id: "publications", label: "Peer-reviewed Papers" },
  { id: "grants-awards", label: "Grants and Awards" },
  { id: "oral", label: "Oral Presentations" },
  { id: "posters", label: "Poster Presentations" },
  { id: "leadership", label: "Leadership Experience" },
];

interface Presentation {
  title: string;
  event: string;
  date: string;
  location: string;
  authors: string;
}

interface Publication {
  title: string;
  journal?: string;
  date?: string;
  image_url: string;
  summary: string;
  link: string;
}

interface LeadershipItem {
  role: string;
  period: string;
  organization: string;
  details?: string;
}

interface GrantOrAward {
  name: string;
  period: string;
  organization?: string;
  details?: string;
}

const grantsAndAwards: GrantOrAward[] = [
  { name: "UCF Order of the Pegasus", period: "2025" },
  { name: "AVS NSTD Graduate Student", period: "2024" },
  { name: "UCF Order of the Pegasus Nomination", period: "2024" },
  { name: "AVS Dorothy M. and Earl S. Hoffman Travel Grant", period: "2024" },
  {
    name: "Resolv Cluster International Research Fellowship",
    period: "August 2023 – December 2023",
    organization: "Bochum, Germany",
  },
  { name: "UCF Physics Department Student of the Year Award", period: "2022–2023" },
  { name: "American Physical Society Leadership Summit", period: "2023, 2024" },
  { name: "UCF College of Graduate Studies Presentation Fellowship", period: "2022, 2023, 2024" },
  { name: "UCF Student Government Association Travel Grant", period: "2022, 2023, 2024" },
  {
    name: "Alliance for Graduate Education and the Professoriate",
    period: "2020 – 2024",
    organization: "National Science Foundation",
  },
  {
    name: "Outstanding Undergraduate Research",
    period: "2018",
    organization: "Department of Physics and Astronomy, College of Charleston",
  },
  {
    name: "Best Poster Presentation",
    period: "Fall 2016",
    details: "A Generalized Phase Resetting Method for Phase-Locked Modes Prediction",
    organization: "Southern Atlantic Coast Section of the American Association of Physics Teachers (SACS-AAPT)",
  },
];

const leadershipExperience: LeadershipItem[] = [
  { role: "Vice Chair", period: "2023–2024", organization: "APS Chapter at the University of Central Florida" },
  { role: "Founding Treasurer", period: "2020–2023", organization: "APS Chapter at the University of Central Florida" },
  { role: "Treasurer", period: "2019–2020", organization: "Graduate Society of Physics Students, UCF" },
  { role: "Committee Member", period: "2020–2022", organization: "APS IDEALS Committee" },
  {
    role: "Committee Member",
    period: "2018–2021",
    organization: "Outreach Committee, UCF Department of Physics",
    details: "STEM Day, Physics Career Day, Florida Prison Education Project",
  },
];

// Publications and presentations are bundled with the page at build time, so they always render with it.
// They used to be fetched after load, and one failed request left all three sections empty.
const publicationYear = (pub: Publication) => parseInt(String(pub.date || "0"), 10) || 0;

const oralPresentations = ref<Presentation[]>(presentationData.oral ?? []);
const posterPresentations = ref<Presentation[]>(presentationData.poster ?? []);
const publications = ref<Publication[]>(
  [...(publicationData as Publication[])].sort((a, b) => publicationYear(b) - publicationYear(a))
);
// Totals shown under the page heading. They count the data files, so they stay right as entries are added.
const researchStats = computed(() => [
  { id: "publications", value: publications.value.length, label: "Peer-reviewed papers" },
  { id: "oral", value: oralPresentations.value.length, label: "Oral presentations" },
  { id: "posters", value: posterPresentations.value.length, label: "Poster presentations" },
]);

const visibleCount = ref(1);
// Narrowest a publication card may get. Cards then stretch to share the carousel's width evenly.
const minSlideWidth = 260;
const gap = 20;
const carouselWrapper = ref<HTMLElement | null>(null);
let carouselObserver: ResizeObserver | null = null;
const showMoreOral = ref(false);
const showMorePoster = ref(false);

const INITIAL_COUNT = 6;

function parseDate(p: Presentation): number {
  const d = new Date(p.date);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

function isImportantOral(p: Presentation): boolean {
  const e = (p.event || "").toLowerCase();
  const loc = (p.location || "").toLowerCase();
  return (
    e.includes("avs") ||
    e.includes("american physical society") ||
    e.includes("aps") ||
    e.includes("american chemical society") ||
    e.includes("acs")
  );
}

function isImportantPoster(p: Presentation): boolean {
  const e = (p.event || "").toLowerCase();
  const loc = (p.location || "").toLowerCase();
  return (
    loc.includes("germany") ||
    e.includes("gordon") ||
    e.includes("cns") ||
    e.includes("organization for computational neurosciences") ||
    e.includes("aapt") ||
    (e.includes("science") && e.includes("emerging")) ||
    (e.includes("technology") && e.includes("emerging")) ||
    e.includes("emerging materials")
  );
}

const sortedOral = computed(() => {
  const list = [...oralPresentations.value];
  list.sort((a, b) => parseDate(b) - parseDate(a));
  const important = list.filter(isImportantOral);
  const rest = list.filter((p) => !isImportantOral(p));
  return [...important, ...rest];
});

const sortedPoster = computed(() => {
  const list = [...posterPresentations.value];
  list.sort((a, b) => parseDate(b) - parseDate(a));
  const important = list.filter(isImportantPoster);
  const rest = list.filter((p) => !isImportantPoster(p));
  return [...important, ...rest];
});

const visibleOral = computed(() => sortedOral.value.slice(0, INITIAL_COUNT));
const oralRest = computed(() => {
  const rest = sortedOral.value.slice(INITIAL_COUNT);
  return [...rest].sort((a, b) => parseDate(b) - parseDate(a));
});
const visiblePoster = computed(() => sortedPoster.value.slice(0, INITIAL_COUNT));
const posterRest = computed(() => {
  const rest = sortedPoster.value.slice(INITIAL_COUNT);
  return [...rest].sort((a, b) => parseDate(b) - parseDate(a));
});

const visiblePublications = computed(() =>
  publications.value.slice(0, Math.max(1, visibleCount.value))
);

// Counts how many whole cards fit in the carousel itself. Measuring the window instead rendered more
// cards than the column could hold, so the extra ones were cut off.
function calculateVisibleCount() {
  const width = carouselWrapper.value?.clientWidth ?? 0;
  visibleCount.value = Math.max(1, Math.floor((width + gap) / (minSlideWidth + gap)));
}

function rotateLeft() {
  const last = publications.value.pop();
  if (last) publications.value.unshift(last);
}

function rotateRight() {
  const first = publications.value.shift();
  if (first) publications.value.push(first);
}

onMounted(() => {
  calculateVisibleCount();
  if (carouselWrapper.value) {
    carouselObserver = new ResizeObserver(calculateVisibleCount);
    carouselObserver.observe(carouselWrapper.value);
  }
});

onBeforeUnmount(() => {
  carouselObserver?.disconnect();
});
</script>

<style scoped>
.research-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 32px;
  border-top: 1px solid var(--text);
  border-bottom: 1px solid var(--line);
}

.research-stats__item {
  display: grid;
  gap: 6px;
  padding: 18px 16px 20px 0;
  color: var(--text);
  text-decoration: none;
}

.research-stats__item + .research-stats__item {
  padding-left: 16px;
  border-left: 1px solid var(--line);
}

.research-stats__value {
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 3.4vw, 2.6rem);
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  transition: color 0.15s ease;
}

.research-stats__item:hover .research-stats__value {
  color: var(--accent);
}

.research-stats__label {
  color: var(--muted);
  font-size: 0.9rem;
  line-height: 1.4;
}

.section__count {
  margin-left: 6px;
  font-family: var(--font-mono);
  font-size: 0.5em;
  font-weight: 500;
  letter-spacing: 0;
  color: var(--accent);
  vertical-align: super;
}

/* Hover pop and border for cards and interactive elements (like project section) */
.card {
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.card:hover {
  box-shadow: var(--shadow-lg);
  border-color: var(--border-hover);
}

.btn {
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.btn:hover {
  border-color: var(--text);
}

.carousel__arrow {
  transition: transform 0.2s ease, filter 0.15s ease, border 0.2s ease;
  border: 2px solid transparent;
}

.carousel__arrow:hover {
  transform: scale(1.08);
  filter: brightness(1.1);
  border-color: var(--border-hover);
}

.presentation-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 14px;
}

.presentation-list--extra {
  margin-top: 14px;
}

.presentation-toggle {
  margin-top: 16px;
}

.presentation-card {
  padding: 16px;
}

.presentation-card__title {
  margin: 0 0 8px;
  font-size: 1rem;
  font-weight: 600;
}

.presentation-card__meta {
  margin: 0 0 4px;
  font-size: 0.9rem;
  color: var(--muted);
}

.presentation-card__date {
  margin: 0 0 4px;
  font-size: 0.875rem;
  color: var(--muted);
}

.presentation-card__location {
  margin: 0 0 4px;
  font-size: 0.85rem;
  color: var(--muted);
}

.presentation-card__authors {
  margin: 0;
  font-size: 0.85rem;
  color: var(--muted);
}

.research-experience {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.research-card {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 24px;
  padding: 20px 24px;
}

.research-card__label {
  flex-shrink: 0;
  width: 180px;
}

.research-card__row {
  margin-bottom: 12px;
}

.research-card__row:last-child {
  margin-bottom: 0;
}

.research-card__heading {
  margin: 0 0 4px;
  font-size: 1.125rem;
  font-weight: 600;
}

.research-card__period {
  margin: 0;
  font-size: 0.875rem;
  color: var(--muted);
}

@media (max-width: 520px) {
  .research-card {
    flex-direction: column;
    gap: 10px;
  }
  .research-card__label {
    width: auto;
  }
}

.research-card__text {
  margin: 0;
  flex: 1;
  min-width: 0;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: var(--muted);
}

.awards-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}

.award-card {
  padding: 16px;
}

.award-card__name {
  margin: 0 0 4px;
  font-size: 1rem;
  font-weight: 600;
}

.award-card__period {
  margin: 0 0 6px;
  font-size: 0.9rem;
  color: var(--muted);
}

.award-card__org {
  margin: 0 0 4px;
  font-size: 0.9rem;
  color: var(--muted);
}

.award-card__details {
  margin: 0;
  font-size: 0.85rem;
  color: var(--muted);
  line-height: 1.4;
}

.leadership-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 14px;
}

.leadership-card {
  padding: 16px;
}

.leadership-card__role {
  margin: 0 0 4px;
  font-size: 1rem;
  font-weight: 600;
}

.leadership-card__period {
  margin: 0 0 6px;
  font-size: 0.9rem;
  color: var(--muted);
}

.leadership-card__org {
  margin: 0 0 4px;
  font-size: 0.9rem;
  color: var(--muted);
}

.leadership-card__details {
  margin: 0;
  font-size: 0.85rem;
  color: var(--muted);
  line-height: 1.4;
}

/* Only the slide area clips. Clipping the whole carousel cut off the arrow buttons' focus ring. */
.carousel {
  display: flex;
  align-items: center;
  gap: 12px;
}

.carousel__wrapper {
  overflow: hidden;
  flex: 1;
  min-width: 0;
}

.carousel__slides {
  display: flex;
  gap: 20px;
  flex-wrap: nowrap;
}

.carousel__arrow {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  font-size: 20px;
  background: var(--accent);
  color: var(--btn-primary-color);
  border: 2px solid transparent;
  border-radius: 50%;
  cursor: pointer;
  font-weight: 700;
  transition: filter 0.15s ease;
}


.publication-card {
  flex: 1 1 0;
  min-width: 0;
  min-height: 420px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  text-align: center;
}

.publication-card img {
  width: 100%;
  max-height: 180px;
  object-fit: cover;
  border-radius: 8px;
}

.publication-card__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.3;
}

.publication-card__journal {
  margin: 0 0 4px;
  font-size: 0.875rem;
  color: var(--muted);
}

.publication-card__date {
  margin: 0 0 8px;
  font-size: 0.8125rem;
  color: var(--muted);
}

.publication-card__summary {
  margin: 0;
  flex: 1 1 auto;
  font-size: 0.875rem;
  color: var(--muted);
  line-height: 1.5;
  -webkit-line-clamp: 5;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.publication-card__action {
  margin-top: auto;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
}

.page-header {
  margin-bottom: 20px;
}

.page-footer {
  border-top: 1px solid var(--border);
  margin-top: 24px;
}

.page-footer__inner {
  padding: 18px;
}

.page-with-toc {
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 40px;
  align-items: start;
}

@media (max-width: 1020px) {
  .page-with-toc {
    grid-template-columns: minmax(0, 1fr);
  }

  .page-with-toc__sidebar {
    order: -1;
    position: static;
    max-height: none;
  }
}
</style>
