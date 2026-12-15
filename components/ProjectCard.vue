<template>
  <article class="project card">
    <header class="project__header">
      <p class="label">{{ project.category }}</p>
      <span v-if="project.status" class="status" :class="{ 'status--progress': project.status !== 'In production' }">
        {{ project.status }}
      </span>
    </header>

    <h3 class="project__title">
      <NuxtLink v-if="project.link" :to="project.link">{{ project.title }}</NuxtLink>
      <span v-else>{{ project.title }}</span>
    </h3>

    <p class="project__problem">{{ project.problem }}</p>

    <div class="project__result">
      <span class="label">Result</span>
      <p>{{ project.result }}</p>
    </div>

    <details class="project__details">
      <summary>Design and key decisions</summary>
      <p>{{ project.design }}</p>
      <ul v-if="project.decisions?.length">
        <li v-for="decision in project.decisions" :key="decision">{{ decision }}</li>
      </ul>
    </details>

    <footer class="project__footer">
      <div v-if="project.technologies?.length" class="stack">
        <span v-for="tech in project.technologies" :key="tech" class="badge">{{ tech }}</span>
      </div>
      <NuxtLink v-if="project.link" :to="project.link" class="arrow-link">Read case study</NuxtLink>
    </footer>
  </article>
</template>

<script setup lang="ts">
defineProps<{
  project: {
    title: string
    category: string
    problem: string
    design: string
    decisions?: string[]
    result: string
    technologies?: string[]
    link?: string
    status?: string
  }
}>()
</script>

<style scoped>
.project {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 24px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.project:hover {
  border-color: var(--line-strong);
  box-shadow: var(--shadow-lg);
}

.project__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.project__title {
  margin: 0;
  font-size: 1.45rem;
  line-height: 1.12;
}

.project__title a {
  color: inherit;
  text-decoration: none;
}

.project__title a:hover {
  color: var(--accent);
}

.project__problem {
  margin: 0;
  color: var(--muted);
}

.project__result {
  display: grid;
  gap: 4px;
  padding-left: 14px;
  border-left: 2px solid var(--accent);
}

.project__result .label {
  color: var(--accent);
}

.project__result p {
  margin: 0;
  font-weight: 500;
  line-height: 1.5;
}

.project__details {
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  color: var(--muted);
}

.project__details summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--text);
  cursor: pointer;
  list-style: none;
}

.project__details summary::-webkit-details-marker {
  display: none;
}

.project__details summary::after {
  content: "+";
  font-family: var(--font-mono);
  font-size: 1rem;
  color: var(--muted);
}

.project__details[open] summary::after {
  content: "−";
}

.project__details p {
  margin: 0 0 10px;
  font-size: 0.95rem;
}

.project__details ul {
  margin: 0 0 14px;
  padding-left: 18px;
  font-size: 0.95rem;
}

.project__details li + li {
  margin-top: 6px;
}

.project__details li::marker {
  color: var(--accent);
}

.project__footer {
  display: grid;
  gap: 16px;
  justify-items: start;
  margin-top: auto;
}
</style>
