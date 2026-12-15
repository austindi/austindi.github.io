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

      <div class="history">
        <article v-for="(role, i) in experience" :key="`${role.org}-${role.role}`" class="history__item">
          <div class="history__when">
            <p class="label">{{ role.date }}</p>
            <p v-if="role.location" class="history__location">{{ role.location }}</p>
            <span v-if="i === 0" class="status">Current role</span>
          </div>
          <div class="history__body">
            <h2>{{ role.org }}</h2>
            <p class="history__role">{{ role.role }}</p>
            <p class="history__summary">{{ role.summary }}</p>
            <ul class="timeline__bullets">
              <li v-for="bullet in role.bullets" :key="bullet">{{ bullet }}</li>
            </ul>
          </div>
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
</script>

<style scoped>
.history {
  border-top: 1px solid var(--text);
}

.history__item {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 40px;
  padding: 32px 0;
  border-bottom: 1px solid var(--line);
}

.history__when {
  display: grid;
  gap: 6px;
  align-content: start;
  justify-items: start;
  position: sticky;
  top: 88px;
  align-self: start;
}

.history__when p {
  margin: 0;
}

.history__location {
  color: var(--muted);
  font-size: 0.92rem;
}

.history__when .status {
  margin-top: 6px;
}

.history__body {
  max-width: 76ch;
}

.history__body h2 {
  margin: 0;
  font-size: 1.7rem;
  line-height: 1.1;
}

.history__role {
  margin: 6px 0 0;
  font-weight: 500;
}

.history__summary {
  margin: 14px 0 0;
  color: var(--muted);
  font-size: 1.04rem;
}

.history__body .timeline__bullets {
  margin-top: 16px;
}

@media (max-width: 820px) {
  .history__item {
    grid-template-columns: 1fr;
    gap: 14px;
    padding: 26px 0;
  }

  .history__when {
    position: static;
  }
}
</style>
