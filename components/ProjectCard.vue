<template>
  <article class="project card">
    <div class="project__header">
      <div>
        <p class="project__category">{{ project.category }}</p>
        <h3 class="project__title">
          <NuxtLink v-if="project.link" :to="project.link">{{ project.title }}</NuxtLink>
          <span v-else>{{ project.title }}</span>
        </h3>
      </div>
      <span v-if="project.status" class="project__status">{{ project.status }}</span>
    </div>

    <div class="project__section">
      <span class="project__label">Problem</span>
      <p class="project__body">{{ project.problem }}</p>
    </div>

    <div class="project__section">
      <span class="project__label">System design</span>
      <p class="project__body">{{ project.design }}</p>
    </div>

    <div class="project__section" v-if="project.decisions?.length">
      <span class="project__label">Key decisions</span>
      <ul class="project__decisions">
        <li v-for="decision in project.decisions" :key="decision">{{ decision }}</li>
      </ul>
    </div>

    <div class="project__section">
      <span class="project__label">Result</span>
      <p class="project__body">{{ project.result }}</p>
    </div>

    <div v-if="project.technologies?.length" class="project__tools">
      <span class="project__label">Technologies</span>
      <div class="stack">
        <span v-for="tech in project.technologies" :key="tech" class="badge">{{ tech }}</span>
      </div>
    </div>

    <div v-if="project.link" class="cta">
      <NuxtLink :to="project.link" class="btn">View case study</NuxtLink>
    </div>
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
.project__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.project__category {
  margin: 0 0 6px;
  color: var(--accent);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 0.72rem;
  font-weight: 700;
}

.project__title {
  margin: 0;
  font-size: 1.3rem;
  line-height: 1.15;
}

.project__title a {
  color: inherit;
  text-decoration: none;
}

.project__status {
  flex-shrink: 0;
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid color-mix(in srgb, var(--accent) 25%, transparent);
  padding: 4px 8px;
  border-radius: 999px;
}

.project__section,
.project__tools {
  display: grid;
  gap: 8px;
}

.project__label {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}

.project__body {
  margin: 0;
  color: var(--muted);
  line-height: 1.7;
}

.project__decisions {
  margin: 0;
  padding-left: 18px;
  color: var(--muted);
}

.project__decisions li + li {
  margin-top: 8px;
}

.cta {
  margin-top: 4px;
}
</style>
