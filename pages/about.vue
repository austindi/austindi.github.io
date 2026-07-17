<template>
  <main class="section">
    <div class="container">
      <div class="about-grid">
        <div>
          <p class="kicker">About</p>
          <h1 class="h1">A software engineer shaped by scientific computing, production data systems, and first-principles debugging.</h1>
          <div class="about-prose">
            <p v-for="paragraph in unifiedNarrative" :key="paragraph">{{ paragraph }}</p>
          </div>
        </div>

        <aside class="card about-panel">
          <p class="section__eyebrow">What I Bring</p>
          <div class="about-panel__list">
            <article v-for="item in whatIBring" :key="item.title">
              <h2>{{ item.title }}</h2>
              <p>{{ item.body }}</p>
            </article>
          </div>
        </aside>
      </div>

      <section class="section section--tight">
        <div class="split-layout">
          <div>
            <div class="section__head">
              <h2 class="section__title">How I Work</h2>
              <p class="section__eyebrow">Engineering process</p>
            </div>
            <ol class="about-process">
              <li v-for="step in howIWork" :key="step">{{ step }}</li>
            </ol>
          </div>

          <div>
            <div class="section__head">
              <h2 class="section__title">Education</h2>
              <p class="section__eyebrow">Foundation</p>
            </div>
            <div class="timeline">
              <article v-for="item in education" :key="item.degree" class="timeline__item">
                <h3>{{ item.degree }} — {{ item.institution }}</h3>
                <p v-if="item.field" class="section__desc">{{ item.field }}</p>
                <p class="section__desc">{{ item.date }}</p>
                <p v-if="item.note" class="section__desc">{{ item.note }}</p>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section class="section section--tight">
        <div class="section__head">
          <h2 class="section__title">Resume Downloads</h2>
          <p class="section__eyebrow">Targeted by role</p>
        </div>
        <div class="resume-grid">
          <a v-for="resume in resumeDownloads" :key="resume.label" :href="resume.path" class="card resume-card" download>
            <h3>{{ resume.label }}</h3>
            <p>{{ resume.note }}</p>
          </a>
        </div>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { education, howIWork, resumeDownloads, unifiedNarrative, whatIBring } from "@/data/siteContent";

definePageMeta({
  title: "About — Dave Austin",
  description:
    "Background, working style, and engineering philosophy of Dave Austin, a software engineer with a Ph.D. in computational physics.",
});

useSeoMeta({
  title: "About — Dave Austin",
  description:
    "Background, working style, and engineering philosophy of Dave Austin, a software engineer with a Ph.D. in computational physics.",
  ogTitle: "About — Dave Austin",
  ogDescription:
    "Background, working style, and engineering philosophy of Dave Austin, a software engineer with a Ph.D. in computational physics.",
  ogUrl: "https://austindi.github.io/about",
});

useHead({
  link: [{ rel: "canonical", href: "https://austindi.github.io/about" }],
});
</script>

<style scoped>
.about-grid,
.split-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(320px, 0.8fr);
  gap: 28px;
  align-items: start;
}

.about-prose {
  display: grid;
  gap: 16px;
  margin-top: 20px;
  color: var(--muted);
  line-height: 1.8;
}

.about-prose p {
  margin: 0;
}

.about-panel {
  padding: 22px;
}

.about-panel__list {
  display: grid;
  gap: 18px;
}

.about-panel__list h2,
.resume-card h3 {
  margin: 8px 0 10px;
}

.about-panel__list p,
.resume-card p {
  margin: 0;
  color: var(--muted);
  line-height: 1.7;
}

.about-process {
  margin: 0;
  padding-left: 18px;
  color: var(--muted);
}

.about-process li + li {
  margin-top: 10px;
}

.resume-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.resume-card {
  padding: 22px;
  text-decoration: none;
}

@media (max-width: 980px) {
  .about-grid,
  .split-layout,
  .resume-grid {
    grid-template-columns: 1fr;
  }
}
</style>
