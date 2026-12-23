<template>
  <main>
    <section class="hero home-hero">
      <LazyHeroLattice />
      <div class="container home-hero__layout">
        <div class="home-hero__copy">
          <p class="home-hero__status">
            <span class="status">Software Engineer at PowerPay</span>
            <span class="label">{{ siteMeta.location }}</span>
          </p>
          <h1 class="home-hero__title">{{ hero.headline }}</h1>
          <p class="home-hero__summary">
            I’m Dave Austin, a software engineer with a Ph.D. in computational physics. {{ hero.supporting }}
          </p>

          <div class="cta">
            <NuxtLink to="/projects" class="btn btn--primary">See my work</NuxtLink>
            <a :href="`mailto:${siteMeta.email}`" class="btn">Get in touch</a>
            <NuxtLink to="/lab" class="btn">Enter the lab</NuxtLink>
            <NuxtLink to="/about" class="arrow-link home-hero__more">About me</NuxtLink>
          </div>
        </div>

        <figure class="home-hero__figure">
          <div class="home-hero__portrait" role="img" aria-label="Portrait of Dave Austin" />
          <figcaption class="label">
            <span>Dave Austin, Ph.D.</span>
            <span>{{ roleLabels[1] }} · {{ roleLabels[2] }}</span>
          </figcaption>
        </figure>
      </div>

      <div class="container">
        <div class="stats">
          <NuxtLink v-for="stat in impactStats" :key="stat.label" :to="stat.link" class="stats__item">
            <span class="stats__value">{{ stat.value }}</span>
            <span class="stats__label">{{ stat.label }}</span>
          </NuxtLink>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Selected work</h2>
          <NuxtLink to="/projects" class="arrow-link">All {{ projects.length }} case studies</NuxtLink>
        </div>
        <ol class="work-list">
          <li v-for="(project, i) in featuredProjects" :key="project.title">
            <NuxtLink :to="project.link" class="work-row">
              <span class="work-row__index">{{ String(i + 1).padStart(2, "0") }}</span>
              <span class="work-row__main">
                <span class="work-row__title">{{ project.title }}</span>
                <span class="work-row__result">{{ project.result }}</span>
              </span>
              <span class="work-row__meta">
                <span v-if="project.status" class="status" :class="{ 'status--progress': project.status !== 'In production' }">
                  {{ project.status }}
                </span>
                <span class="label">{{ project.category.split(" · ").slice(0, 2).join(" · ") }}</span>
              </span>
              <span class="work-row__arrow" aria-hidden="true">→</span>
            </NuxtLink>
          </li>
        </ol>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">How I approach engineering</h2>
          <p class="section__eyebrow">Three things I hold to</p>
        </div>
        <div class="principles">
          <article v-for="(item, i) in homepageHighlights" :key="item.title" class="principle">
            <p class="label">{{ String(i + 1).padStart(2, "0") }} / {{ item.eyebrow }}</p>
            <h3>{{ item.title }}</h3>
            <p>{{ item.body }}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section__head">
          <h2 class="section__title">Experience</h2>
          <NuxtLink to="/experience" class="arrow-link">Full history</NuxtLink>
        </div>
        <div class="roles">
          <article v-for="(role, i) in homeExperience" :key="`${role.org}-${role.role}`" class="role">
            <p class="role__date label">
              {{ role.date }}
              <span v-if="i === 0" class="status">Now</span>
            </p>
            <div>
              <h3>{{ role.org }}</h3>
              <p class="role__title">{{ role.role }}</p>
            </div>
            <p class="role__summary">{{ role.summary }}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container split-layout">
        <div>
          <div class="section__head">
            <h2 class="section__title">How I work</h2>
            <p class="section__eyebrow">Process</p>
          </div>
          <ol class="process-list">
            <li v-for="step in howIWork" :key="step">{{ step }}</li>
          </ol>
        </div>
        <div>
          <div class="section__head">
            <h2 class="section__title">Toolkit</h2>
            <p class="section__eyebrow">What I ship with</p>
          </div>
          <dl class="toolkit">
            <div v-for="group in skillGroups" :key="group.title" class="toolkit__row">
              <dt class="label">{{ group.title }}</dt>
              <dd class="stack">
                <span v-for="item in group.items" :key="item" class="badge">{{ item }}</span>
              </dd>
            </div>
          </dl>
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
  impactStats,
  projects,
  roleLabels,
  siteMeta,
  skillGroups,
} from "@/data/siteContent";
import { savedViewMode } from "@/composables/useViewMode";

definePageMeta({
  // A visitor who last chose the lab view gets the lab as their home page. "Standard view" switches back.
  middleware: [
    () => {
      if (savedViewMode() === "lab") return navigateTo("/lab", { replace: true });
    },
  ],
  title: "Dave Austin | Engineering Reliable Systems for Complex Problems",
  description:
    "Software engineer with a Ph.D. in computational physics building reliable systems across cloud platforms, data infrastructure, machine-learning and AI platforms, and distributed computing.",
});

const featuredProjects = projects.slice(0, 4);
// Roles marked showOnHome: false appear only on the Experience page.
const homeExperience = experience.filter((role) => role.showOnHome !== false).slice(0, 3);
</script>

<style scoped>
.home-hero {
  position: relative;
  padding-top: 72px;
}

/* Keep the hero content above the animated lattice. */
.home-hero > .container {
  position: relative;
  z-index: 1;
}

.home-hero__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(240px, 320px);
  gap: 56px;
  align-items: end;
}

.home-hero__status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 18px;
  margin: 0 0 22px;
}

.home-hero__title {
  margin: 0;
  max-width: 14ch;
  font-size: clamp(2.7rem, 7.2vw, 5.4rem);
  font-weight: 700;
  line-height: 0.96;
  letter-spacing: -0.045em;
}

.home-hero__summary {
  max-width: 58ch;
  margin: 26px 0 30px;
  color: var(--muted);
  font-size: 1.12rem;
  line-height: 1.65;
}

.home-hero__more {
  margin-left: 10px;
}

.home-hero__figure {
  margin: 0;
}

.home-hero__portrait {
  aspect-ratio: 4 / 5;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background:
    url("/images/Dave-Austin.png") center top / cover no-repeat,
    var(--hero-photo-bg);
}

.home-hero__figure figcaption {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 12px;
  margin-top: 10px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-top: 56px;
  border-top: 1px solid var(--text);
  border-bottom: 1px solid var(--line);
}

.stats__item {
  display: grid;
  gap: 8px;
  align-content: start;
  padding: 22px 20px 24px 0;
  color: var(--text);
  text-decoration: none;
}

.stats__item + .stats__item {
  padding-left: 20px;
  border-left: 1px solid var(--line);
}

.stats__value {
  font-family: var(--font-display);
  font-size: clamp(2rem, 3.6vw, 2.8rem);
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  transition: color 0.15s ease;
}

.stats__item:hover .stats__value {
  color: var(--accent);
}

.stats__label {
  color: var(--muted);
  font-size: 0.9rem;
  line-height: 1.45;
}

.work-list {
  list-style: none;
  margin: -24px 0 0;
  padding: 0;
}

.work-row {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto 28px;
  gap: 20px;
  align-items: center;
  padding: 24px 0;
  border-bottom: 1px solid var(--line);
  color: var(--text);
  text-decoration: none;
  transition: padding 0.2s ease, background-color 0.2s ease;
}

.work-row:hover {
  color: var(--text);
  padding-left: 12px;
  background: linear-gradient(90deg, var(--hover-bg), transparent 70%);
}

.work-row__index {
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--accent);
}

.work-row__main {
  display: grid;
  gap: 6px;
}

.work-row__title {
  font-family: var(--font-display);
  font-size: clamp(1.25rem, 2.4vw, 1.7rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.work-row__result {
  max-width: 70ch;
  color: var(--muted);
  font-size: 0.96rem;
  line-height: 1.5;
}

.work-row__meta {
  display: grid;
  gap: 6px;
  justify-items: end;
  text-align: right;
}

.work-row__arrow {
  font-size: 1.2rem;
  color: var(--muted);
  transition: transform 0.2s ease, color 0.2s ease;
}

.work-row:hover .work-row__arrow {
  color: var(--accent);
  transform: translateX(4px);
}

.principles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 32px;
}

.principle h3 {
  margin: 14px 0 10px;
  font-size: 1.35rem;
  line-height: 1.15;
}

.principle p:last-child {
  margin: 0;
  color: var(--muted);
}

.roles {
  margin-top: -24px;
}

.role {
  display: grid;
  grid-template-columns: 220px minmax(0, 0.8fr) minmax(0, 1.2fr);
  gap: 24px;
  align-items: baseline;
  padding: 22px 0;
  border-bottom: 1px solid var(--line);
}

.role__date {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
}

.role h3 {
  margin: 0;
  font-size: 1.25rem;
}

.role__title {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 0.95rem;
}

.role__summary {
  margin: 0;
  color: var(--muted);
}

.split-layout {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 48px;
  align-items: start;
}

.process-list {
  list-style: none;
  counter-reset: step;
  margin: 0;
  padding: 0;
}

.process-list li {
  counter-increment: step;
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr);
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
}

.process-list li:first-child {
  padding-top: 0;
}

.process-list li::before {
  content: counter(step, decimal-leading-zero);
  font-family: var(--font-mono);
  font-size: 0.78rem;
  line-height: 1.6rem;
  color: var(--accent);
}

.toolkit {
  display: grid;
  gap: 18px;
  margin: 0;
}

.toolkit__row {
  display: grid;
  gap: 8px;
}

.toolkit dd {
  margin: 0;
}

@media (max-width: 960px) {
  .home-hero__layout {
    grid-template-columns: 1fr;
    gap: 36px;
    align-items: start;
  }

  .home-hero__figure {
    max-width: 300px;
  }

  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .stats__item:nth-child(3) {
    padding-left: 0;
    border-left: 0;
  }

  .stats__item:nth-child(n + 3) {
    border-top: 1px solid var(--line);
  }

  .principles,
  .split-layout {
    grid-template-columns: 1fr;
  }

  .role {
    grid-template-columns: 1fr;
    gap: 8px;
  }
}

@media (max-width: 720px) {
  .work-row {
    grid-template-columns: 30px minmax(0, 1fr) 20px;
    gap: 12px;
    align-items: start;
  }

  .work-row__meta {
    grid-column: 2;
    grid-row: 2;
    justify-items: start;
    text-align: left;
  }

  .work-row__arrow {
    grid-column: 3;
    grid-row: 1;
  }

  .home-hero__more {
    margin-left: 0;
  }
}

@media (max-width: 480px) {
  .stats__item,
  .stats__item + .stats__item {
    padding: 18px 12px 18px 0;
  }

  .stats__item:nth-child(even) {
    padding-left: 12px;
  }
}
</style>
