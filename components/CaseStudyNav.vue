<template>
  <nav class="container case-nav" aria-label="More case studies">
    <NuxtLink v-if="previous" :to="previous.link" class="case-nav__link">
      <span class="label">← Previous</span>
      <span class="case-nav__title">{{ previous.title }}</span>
    </NuxtLink>
    <NuxtLink v-else to="/projects" class="case-nav__link">
      <span class="label">← Back</span>
      <span class="case-nav__title">All projects</span>
    </NuxtLink>

    <NuxtLink v-if="next" :to="next.link" class="case-nav__link case-nav__link--next">
      <span class="label">Next →</span>
      <span class="case-nav__title">{{ next.title }}</span>
    </NuxtLink>
    <NuxtLink v-else to="/projects" class="case-nav__link case-nav__link--next">
      <span class="label">Next →</span>
      <span class="case-nav__title">All projects</span>
    </NuxtLink>
  </nav>
</template>

<script setup lang="ts">
import { projects } from "@/data/siteContent";

// Previous and next follow the order of the projects list. Pages missing from that list link back to all projects.
const route = useRoute();
const index = computed(() => projects.findIndex((project) => project.link === route.path.replace(/\/$/, "")));
const previous = computed(() => (index.value > 0 ? projects[index.value - 1] : null));
const next = computed(() =>
  index.value >= 0 && index.value < projects.length - 1 ? projects[index.value + 1] : null
);
</script>

<style scoped>
.case-nav {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 28px;
  padding-top: 28px;
  border-top: 1px solid var(--text);
}

.case-nav__link {
  display: grid;
  gap: 8px;
  padding: 18px 20px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--panel);
  color: var(--text);
  text-decoration: none;
  transition: border-color 0.15s ease;
}

.case-nav__link:hover {
  border-color: var(--accent);
  color: var(--text);
}

.case-nav__link--next {
  text-align: right;
}

.case-nav__title {
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.2;
}

@media (max-width: 640px) {
  .case-nav {
    grid-template-columns: 1fr;
  }

  .case-nav__link--next {
    text-align: left;
  }
}
</style>
