<template>
  <main class="section">
    <div class="container">
      <div class="page-shell">
        <p class="kicker">Work</p>
        <h1 class="h1">Case studies in reliability, platform design, and engineering judgment.</h1>
        <p class="section__desc page-shell__lead">
          Each case study covers the problem the system solved, why the architecture was chosen, and what became more reliable as a result.
        </p>
      </div>

      <div class="filters" role="group" aria-label="Filter case studies">
        <button
          v-for="filter in filters"
          :key="filter.label"
          type="button"
          class="filters__btn"
          :class="{ 'filters__btn--active': activeFilter === filter.label }"
          :aria-pressed="activeFilter === filter.label"
          @click="activeFilter = filter.label"
        >
          {{ filter.label }}
          <span class="filters__count">{{ filter.count }}</span>
        </button>
      </div>

      <div class="projects">
        <ProjectCard v-for="project in visibleProjects" :key="project.title" :project="project" />
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { projects } from "@/data/siteContent";

definePageMeta({
  title: "Projects — Dave Austin",
  description:
    "Case studies covering data platforms, AI infrastructure, distributed systems, and scientific computing by Dave Austin.",
});

// The first part of each project's category is where the work was done, e.g. "PowerPay · AI Infrastructure · Platforms".
const sourceOf = (category: string) => category.split(" · ")[0];

const sources = [...new Set(projects.map((project) => sourceOf(project.category)))];
const filters = [
  { label: "All", count: projects.length },
  ...sources.map((source) => ({
    label: source,
    count: projects.filter((project) => sourceOf(project.category) === source).length,
  })),
];

const activeFilter = ref("All");
const visibleProjects = computed(() =>
  activeFilter.value === "All"
    ? projects
    : projects.filter((project) => sourceOf(project.category) === activeFilter.value)
);
</script>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 20px;
  padding-top: 18px;
  border-top: 1px solid var(--text);
}

.filters__btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: transparent;
  font-size: 0.92rem;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.filters__btn:hover {
  border-color: var(--line-strong);
}

.filters__btn--active {
  border-color: var(--text);
  background: var(--text);
  color: var(--bg);
}

.filters__count {
  font-family: var(--font-mono);
  font-size: 0.74rem;
  opacity: 0.65;
}
</style>
