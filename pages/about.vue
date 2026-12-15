<template>
  <main class="section">
    <div class="container">
      <div class="page-shell">
        <p class="kicker">About</p>
        <h1 class="h1">A software engineer shaped by scientific computing, production data systems, and first-principles debugging.</h1>
      </div>

      <div class="about-grid">
        <div class="about-prose">
          <p v-for="paragraph in unifiedNarrative" :key="paragraph">{{ paragraph }}</p>
        </div>

        <aside class="about-facts">
          <div class="about-portrait" role="img" aria-label="Portrait of Dave Austin" />
          <dl>
            <div>
              <dt class="label">Now</dt>
              <dd>{{ experience[0].role }}, {{ experience[0].org }}</dd>
            </div>
            <div>
              <dt class="label">Based in</dt>
              <dd>{{ siteMeta.location }}</dd>
            </div>
            <div v-for="item in education" :key="item.degree">
              <dt class="label">{{ item.date }}</dt>
              <dd>{{ item.degree }}, {{ item.institution }}</dd>
            </div>
          </dl>
        </aside>
      </div>

      <section class="section section--tight">
        <div class="section__head">
          <h2 class="section__title">What I bring</h2>
          <p class="section__eyebrow">Working style</p>
        </div>
        <div class="bring-grid">
          <article v-for="(item, i) in whatIBring" :key="item.title" class="bring">
            <p class="label">{{ String(i + 1).padStart(2, "0") }}</p>
            <h3>{{ item.title }}</h3>
            <p>{{ item.body }}</p>
          </article>
        </div>
      </section>

      <section class="section section--tight">
        <div class="split-layout">
          <div>
            <div class="section__head">
              <h2 class="section__title">How I work</h2>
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
                <p class="label">{{ item.date }}</p>
                <h3>{{ item.degree }}</h3>
                <p class="section__desc">
                  {{ item.institution }}<template v-if="item.field"> · {{ item.field }}</template>
                </p>
                <p v-if="item.note" class="section__desc education-note">{{ item.note }}</p>
              </article>
            </div>
            <NuxtLink to="/phd-overview" class="arrow-link education-link">Research and publications</NuxtLink>
          </div>
        </div>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { education, experience, howIWork, siteMeta, unifiedNarrative, whatIBring } from "@/data/siteContent";

definePageMeta({
  title: "About — Dave Austin",
  description:
    "Background, working style, and engineering philosophy of Dave Austin, a software engineer with a Ph.D. in computational physics.",
});
</script>

<style scoped>
.about-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 56px;
  align-items: start;
}

.about-prose {
  display: grid;
  gap: 18px;
  max-width: 68ch;
  font-size: 1.06rem;
  line-height: 1.75;
}

.about-prose p {
  margin: 0;
  color: var(--muted);
}

.about-prose p:first-child {
  color: var(--text);
  font-size: 1.2rem;
  line-height: 1.6;
}

.about-portrait {
  aspect-ratio: 4 / 5;
  border-radius: var(--radius);
  border: 1px solid var(--line);
  background:
    url("/images/Dave-Austin.png") center top / cover no-repeat,
    var(--hero-photo-bg);
}

.about-facts dl {
  margin: 16px 0 0;
}

.about-facts dl > div {
  display: grid;
  gap: 2px;
  padding: 12px 0;
  border-top: 1px solid var(--line);
}

.about-facts dd {
  margin: 0;
  font-weight: 500;
  line-height: 1.4;
}

.section--tight {
  padding-bottom: 0;
}

.bring-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 28px;
}

.bring h3 {
  margin: 12px 0 8px;
  font-size: 1.2rem;
  line-height: 1.15;
}

.bring p:last-child {
  margin: 0;
  color: var(--muted);
  font-size: 0.96rem;
}

.split-layout {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 48px;
  align-items: start;
}

.about-process {
  list-style: none;
  counter-reset: step;
  margin: 0;
  padding: 0;
}

.about-process li {
  counter-increment: step;
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr);
  padding: 11px 0;
  border-bottom: 1px solid var(--line);
}

.about-process li:first-child {
  padding-top: 0;
}

.about-process li::before {
  content: counter(step, decimal-leading-zero);
  font-family: var(--font-mono);
  font-size: 0.78rem;
  line-height: 1.6rem;
  color: var(--accent);
}

.education-note {
  font-size: 0.92rem;
}

.education-link {
  margin-top: 18px;
}

@media (max-width: 980px) {
  .about-grid,
  .split-layout {
    grid-template-columns: 1fr;
    gap: 32px;
  }

  .about-facts {
    max-width: 320px;
  }

  .bring-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .bring-grid {
    grid-template-columns: 1fr;
  }
}
</style>
