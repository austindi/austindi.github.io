<template>
  <main class="section">
    <div class="container">
      <div class="page-shell">
        <p class="kicker">Experience</p>
        <h1 class="h1">Production data systems, orchestration platforms, and distributed computational infrastructure.</h1>
        <p class="section__desc page-shell__lead">
          The through-line in my experience is building systems that remain useful under real operating constraints: noisy inputs, long-running jobs, ambiguous requirements, and failure-prone environments.
        </p>
      </div>

      <div class="timeline">
        <article v-for="role in experience" :key="`${role.org}-${role.role}`" class="timeline__item">
          <div class="experience-header">
            <div>
              <h2>{{ role.role }}</h2>
              <p class="section__desc experience-meta">{{ role.org }}<template v-if="role.location"> · {{ role.location }}</template></p>
            </div>
            <p class="experience-date">{{ role.date }}</p>
          </div>
          <p class="section__desc experience-summary">{{ role.summary }}</p>
          <ul class="timeline__bullets">
            <li v-for="bullet in role.bullets" :key="bullet">{{ bullet }}</li>
          </ul>
        </article>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { experience } from "@/data/siteContent";

definePageMeta({
  title: "Experience — Dave Austin",
  description:
    "Professional experience of Dave Austin across software engineering, data platforms, workflow orchestration, and scientific computing.",
});

useSeoMeta({
  title: "Experience — Dave Austin",
  description:
    "Professional experience of Dave Austin across software engineering, data platforms, workflow orchestration, and scientific computing.",
  ogTitle: "Experience — Dave Austin",
  ogDescription:
    "Professional experience of Dave Austin across software engineering, data platforms, workflow orchestration, and scientific computing.",
  ogUrl: "https://austindi.github.io/experience",
});

useHead({
  link: [{ rel: "canonical", href: "https://austindi.github.io/experience" }],
});
</script>

<style scoped>
.page-shell {
  max-width: 76ch;
  margin-bottom: 28px;
}

.page-shell__lead {
  margin-top: 18px;
  font-size: 1.04rem;
  line-height: 1.8;
}

.experience-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: start;
}

.experience-header h2 {
  margin: 0;
  font-size: 1.4rem;
}

.experience-meta,
.experience-date,
.experience-summary {
  margin: 0;
}

.experience-date {
  color: var(--muted);
  white-space: nowrap;
}

.experience-summary {
  line-height: 1.75;
}

@media (max-width: 720px) {
  .experience-header {
    flex-direction: column;
  }

  .experience-date {
    white-space: normal;
  }
}
</style>
