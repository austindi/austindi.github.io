<template>
  <main class="section">
    <div class="container">
      <div class="page-shell">
        <p class="kicker">Projects</p>
        <h1 class="h1">Case studies in reliability, platform design, and engineering judgment.</h1>
        <p class="section__desc page-shell__lead">
          I use projects to show how I reason about constraints, design choices, failure modes, and operational behavior. The emphasis here is not on screenshots or tool lists. It is on what problem the system solved, why the architecture was chosen, and what became more reliable as a result.
        </p>
      </div>

      <div class="projects">
        <ProjectCard v-for="project in projects" :key="project.title" :project="project" />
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

useSeoMeta({
  title: "Projects — Dave Austin",
  description:
    "Case studies covering data platforms, AI infrastructure, distributed systems, and scientific computing by Dave Austin.",
  ogTitle: "Projects — Dave Austin",
  ogDescription:
    "Case studies covering data platforms, AI infrastructure, distributed systems, and scientific computing by Dave Austin.",
  ogUrl: "https://austindi.github.io/projects",
});

useHead({
  link: [{ rel: "canonical", href: "https://austindi.github.io/projects" }],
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
</style>
