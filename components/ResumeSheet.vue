<template>
  <article class="resume">
    <header class="resume__head">
      <h2 class="resume__name">{{ resumeHeader.name }}</h2>
      <p class="resume__title">{{ resume.title }}</p>
      <p class="resume__contact">
        <template v-for="(item, index) in resumeHeader.contact" :key="item.label">
          <span v-if="index" aria-hidden="true"> | </span>
          <a v-if="item.href" :href="item.href" target="_blank" rel="noopener noreferrer">{{ item.label }}</a>
          <span v-else>{{ item.label }}</span>
        </template>
      </p>
    </header>

    <section>
      <h3 class="resume__heading">Summary</h3>
      <p class="resume__text">{{ resume.summary }}</p>
    </section>

    <section>
      <h3 class="resume__heading">Core skills</h3>
      <p v-for="group in resume.skills" :key="group.label" class="resume__skill">
        <strong>{{ group.label }}:</strong> {{ group.items }}
      </p>
    </section>

    <section>
      <h3 class="resume__heading">Experience</h3>
      <div v-for="job in resume.roles" :key="job.org + job.role" class="resume__job">
        <p class="resume__job-line">
          <strong>{{ job.role }}, {{ job.org }}</strong>
          <span class="resume__job-when">{{ job.location }} · {{ job.date }}</span>
        </p>
        <ul class="resume__bullets">
          <li v-for="bullet in job.bullets" :key="bullet">{{ bullet }}</li>
        </ul>
      </div>
    </section>

    <section>
      <h3 class="resume__heading">Selected projects</h3>
      <ul class="resume__bullets">
        <li v-for="project in resume.projects" :key="project.title">
          <NuxtLink :to="project.link" class="resume__project">{{ project.title }}</NuxtLink>. {{ project.result }}
        </li>
      </ul>
    </section>

    <section>
      <h3 class="resume__heading">Education</h3>
      <p v-for="entry in resumeHeader.education" :key="entry.line" class="resume__text">{{ entry.line }}</p>
      <p class="resume__text">{{ resumeHeader.publications }}</p>
    </section>
  </article>
</template>

<script setup lang="ts">
// One version of the resume, laid out as a printed page: black on white whatever the site's theme.
// Used inside a box on the lab's storage shelf and on the printable /resume page.
import { resumeHeader, type Resume } from "@/data/resumes";

defineProps<{ resume: Resume }>();
</script>

<style scoped>
.resume {
  color: #14181a;
  font-family: "Geist", "Helvetica Neue", Arial, sans-serif;
  font-size: 0.86rem;
  line-height: 1.45;
}

.resume__head {
  text-align: center;
}

.resume__name {
  margin: 0;
  font-family: inherit;
  font-size: 1.6rem;
  line-height: 1.15;
  color: inherit;
}

.resume__title {
  margin: 2px 0 0;
  font-weight: 700;
}

.resume__contact {
  margin: 4px 0 0;
  font-size: 0.8rem;
  color: #3c4548;
}

.resume__contact a,
.resume__project {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: rgba(20, 24, 26, 0.35);
  text-underline-offset: 2px;
}

.resume__heading {
  margin: 14px 0 6px;
  padding-bottom: 2px;
  border-bottom: 1px solid #7f8789;
  font-family: inherit;
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: inherit;
}

.resume__text,
.resume__skill {
  margin: 0 0 3px;
}

.resume__job {
  margin-top: 8px;
  break-inside: avoid;
}

.resume__job:first-of-type {
  margin-top: 0;
}

.resume__job-line {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 2px 14px;
  margin: 0;
}

.resume__job-when {
  font-style: italic;
  color: #3c4548;
}

.resume__bullets {
  display: grid;
  gap: 3px;
  margin: 4px 0 0;
  padding-left: 18px;
  list-style: disc;
}

.resume__project {
  font-weight: 600;
}
</style>
