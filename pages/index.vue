<template>
  <main>
    <section class="hero home-hero">
      <div class="container home-hero__layout">
        <div class="home-hero__copy">
          <p class="kicker">Software Engineer · Distributed Systems · AI Infrastructure</p>
          <h1 class="h1">{{ hero.headline }}</h1>
          <p class="home-hero__identity">{{ hero.identity }}</p>
          <p class="home-hero__summary">{{ hero.supporting }}</p>

          <div class="cta">
            <NuxtLink to="/projects" class="btn btn--primary">View My Work</NuxtLink>
            <NuxtLink to="/about" class="btn">Read My Background</NuxtLink>
            <NuxtLink to="/phd-overview" class="btn">Research Foundations</NuxtLink>
            <a :href="`mailto:${siteMeta.email}`" class="btn">Contact Me</a>
          </div>
        </div>

        <aside class="home-hero__panel card">
          <div class="home-hero__portrait" aria-label="Dave Austin portrait" />
          <div class="home-hero__panel-body">
            <div>
              <p class="section__eyebrow">Positioning</p>
              <h2>Systems-oriented software engineer with scientific rigor and production ownership.</h2>
            </div>

            <ul class="home-hero__signals">
              <li>Builds production data, ML and application platforms at PowerPay, a consumer lending fintech.</li>
              <li>Built distributed orchestration and recovery systems across national HPC environments.</li>
              <li>Uses AI inside operational systems for diagnostics, observability, and recovery support.</li>
              <li>Contributed to 8 peer-reviewed publications through computational infrastructure and analysis systems.</li>
            </ul>
          </div>
        </aside>
      </div>
    </section>

    <section class="section section--tight">
      <div class="container">
        <div class="home-highlight-grid">
          <article v-for="item in homepageHighlights" :key="item.title" class="card home-highlight">
            <p class="section__eyebrow">{{ item.eyebrow }}</p>
            <h2>{{ item.title }}</h2>
            <p>{{ item.body }}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container split-layout">
        <div>
          <div class="section__head">
            <h2 class="section__title">About</h2>
            <p class="section__eyebrow">Unified narrative</p>
          </div>
          <div class="prose-block">
            <p v-for="paragraph in unifiedNarrative" :key="paragraph">{{ paragraph }}</p>
          </div>
        </div>
        <div class="card process-card">
          <p class="section__eyebrow">How I Work</p>
          <h3>I treat engineering problems as systems to be modeled, tested, and refined.</h3>
          <ol class="process-list">
            <li v-for="step in howIWork" :key="step">{{ step }}</li>
          </ol>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">What I Bring</h2>
          <p class="section__eyebrow">Working style</p>
        </div>
        <div class="bring-grid">
          <article v-for="item in whatIBring" :key="item.title" class="card bring-card">
            <h3>{{ item.title }}</h3>
            <p>{{ item.body }}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Experience Snapshot</h2>
          <p class="section__eyebrow">Current through-line</p>
        </div>
        <div class="timeline">
          <article v-for="role in homeExperience" :key="`${role.org}-${role.role}`" class="timeline__item">
            <h3>{{ role.role }} — {{ role.org }}</h3>
            <p class="section__desc home-role__meta">{{ role.date }}<template v-if="role.location"> · {{ role.location }}</template></p>
            <p class="section__desc">{{ role.summary }}</p>
            <ul class="timeline__bullets">
              <li v-for="bullet in role.bullets.slice(0, 3)" :key="bullet">{{ bullet }}</li>
            </ul>
          </article>
        </div>
        <div class="home-link-row">
          <NuxtLink to="/experience" class="btn">View full experience</NuxtLink>
          <NuxtLink to="/phd-overview" class="btn">View research page</NuxtLink>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Selected Projects</h2>
          <p class="section__eyebrow">Evidence of engineering judgment</p>
        </div>
        <p class="section__desc section__lead">
          These projects show how I think about architecture, failure recovery, observability, reproducibility, and operating constraints.
        </p>
        <div class="projects">
          <ProjectCard v-for="project in featuredProjects" :key="project.title" :project="project" />
        </div>
        <div class="home-link-row">
          <NuxtLink to="/projects" class="btn btn--primary">See all case studies</NuxtLink>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container split-layout">
        <div>
        <div class="section__head">
          <h2 class="section__title">Core Skills</h2>
          <p class="section__eyebrow">What I use to ship and operate systems</p>
        </div>
          <div class="card core-skills">
            <div v-for="group in skillGroups" :key="group.title" class="core-skills__row">
              <h3>{{ group.title }}</h3>
              <p>{{ group.items.join(", ") }}.</p>
            </div>
          </div>
        </div>
        <div>
          <div class="section__head">
            <h2 class="section__title">Resume Downloads</h2>
            <p class="section__eyebrow">Role-targeted versions</p>
          </div>
          <div class="resume-stack">
            <a v-for="resume in resumeDownloads" :key="resume.label" :href="resume.path" class="card resume-card" download>
              <h3>{{ resume.label }}</h3>
              <p>{{ resume.note }}</p>
            </a>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import {
  experience,
  hero,
  homepageHighlights,
  howIWork,
  projects,
  resumeDownloads,
  siteMeta,
  unifiedNarrative,
  whatIBring,
  skillGroups,
} from "@/data/siteContent";

definePageMeta({
  title: "Dave Austin | Engineering Reliable Systems for Complex Problems",
  description:
    "Software engineer with a Ph.D. in computational physics building reliable systems across cloud platforms, data infrastructure, machine-learning and AI platforms, and distributed computing.",
});

useSeoMeta({
  title: "Dave Austin | Engineering Reliable Systems for Complex Problems",
  description:
    "Software engineer with a Ph.D. in computational physics building reliable systems across cloud platforms, data infrastructure, machine-learning and AI platforms, and distributed computing.",
  ogTitle: "Dave Austin | Engineering Reliable Systems for Complex Problems",
  ogDescription:
    "Software engineer with a Ph.D. in computational physics building reliable systems across cloud platforms, data infrastructure, machine-learning and AI platforms, and distributed computing.",
  ogUrl: "https://austindi.github.io/",
  twitterTitle: "Dave Austin | Engineering Reliable Systems for Complex Problems",
  twitterDescription:
    "Software engineer with a Ph.D. in computational physics building reliable systems across cloud platforms, data infrastructure, machine-learning and AI platforms, and distributed computing.",
});

useHead({
  link: [{ rel: "canonical", href: "https://austindi.github.io/" }],
});

const featuredProjects = projects.slice(0, 4);
// Roles marked showOnHome: false appear only on the Experience page.
const homeExperience = experience.filter((role) => role.showOnHome !== false).slice(0, 3);
</script>

<style scoped>
.home-hero__layout,
.split-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(320px, 0.9fr);
  gap: 28px;
  align-items: start;
}

.home-hero__identity {
  margin: 16px 0 0;
  color: var(--accent-strong);
  font-size: 0.95rem;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.home-hero__summary {
  max-width: 62ch;
  margin: 20px 0 28px;
  color: var(--muted);
  font-size: 1.08rem;
  line-height: 1.75;
}

.home-hero__panel {
  padding: 18px;
}

.home-hero__portrait {
  aspect-ratio: 1;
  border-radius: 18px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0), rgba(0, 0, 0, 0.08)),
    url("/images/Dave-Austin.png") center top / cover no-repeat,
    var(--hero-photo-bg);
  border: 1px solid var(--border);
}

.home-hero__panel-body {
  display: grid;
  gap: 16px;
  margin-top: 16px;
}

.home-hero__panel-body h2 {
  margin: 4px 0 0;
  font-size: 1.45rem;
  line-height: 1.18;
}

.home-hero__signals {
  margin: 0;
  padding-left: 18px;
  color: var(--muted);
}

.home-hero__signals li + li {
  margin-top: 10px;
}

.home-highlight-grid,
.bring-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.home-highlight,
.bring-card,
.process-card,
.skill-block,
.resume-card {
  padding: 22px;
}

.home-highlight h2,
.bring-card h3,
.process-card h3,
.skill-block h3,
.resume-card h3 {
  margin: 8px 0 12px;
}

.home-highlight p:last-child,
.bring-card p,
.skill-block p,
.resume-card p {
  margin: 0;
  color: var(--muted);
  line-height: 1.7;
}

.prose-block {
  display: grid;
  gap: 16px;
  color: var(--muted);
  line-height: 1.8;
}

.prose-block p {
  margin: 0;
}

.process-list {
  margin: 0;
  padding-left: 18px;
  color: var(--muted);
}

.process-list li + li {
  margin-top: 10px;
}

.home-role__meta {
  font-size: 0.94rem;
}

.home-link-row {
  margin-top: 20px;
}

.skill-stack,
.resume-stack {
  display: grid;
  gap: 16px;
}

.core-skills {
  padding: 22px;
  display: grid;
  gap: 16px;
}

.core-skills__row {
  display: grid;
  gap: 6px;
}

.core-skills__row h3 {
  margin: 0;
  font-size: 0.95rem;
  color: var(--accent-strong);
}

.core-skills__row p {
  margin: 0;
  color: var(--muted);
}

.resume-card {
  text-decoration: none;
}

@media (max-width: 1080px) {
  .home-hero__layout,
  .split-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 820px) {
  .home-highlight-grid,
  .bring-grid {
    grid-template-columns: 1fr;
  }
}
</style>
