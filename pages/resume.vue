<template>
  <main class="resume-page">
    <div class="resume-page__bar">
      <NuxtLink to="/lab" class="resume-page__back">← Back to the lab</NuxtLink>
      <div class="resume-page__versions" role="group" aria-label="Resume version">
        <button
          v-for="version in resumes"
          :key="version.slug"
          type="button"
          class="resume-page__version"
          :class="{ 'resume-page__version--on': version.slug === resume.slug }"
          :aria-pressed="version.slug === resume.slug"
          @click="show(version.slug)"
        >
          {{ version.box }}
        </button>
      </div>
      <button type="button" class="resume-page__print" @click="print">Print or save as PDF</button>
    </div>

    <ResumeSheet :resume="resume" class="resume-page__paper" />
  </main>
</template>

<script setup lang="ts">
// The resume on a page of its own, for printing or saving as a PDF. ?version= picks which version,
// using the same names as the boxes on the lab's storage shelf. Only the sheet itself is printed.
import { resumes } from "@/data/resumes";

definePageMeta({
  layout: false,
  title: "Resume — Dave Austin",
  description: "Dave Austin's resume, in versions for software, AI infrastructure, platform and data engineering roles.",
});

const route = useRoute();
const router = useRouter();
const resume = computed(() => resumes.find((version) => version.slug === route.query.version) ?? resumes[0]);

function show(slug: string) {
  router.replace({ query: { version: slug } });
}

function print() {
  window.print();
}
</script>

<style scoped>
.resume-page {
  min-height: 100vh;
  padding: 20px 16px 48px;
  background: #cfd5d1;
}

.resume-page__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
  max-width: 8.5in;
  margin: 0 auto 16px;
  color: #1c2421;
  font-size: 0.88rem;
}

.resume-page__back {
  color: #075c3e;
  font-weight: 600;
}

.resume-page__versions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0 auto;
}

.resume-page__version,
.resume-page__print {
  padding: 7px 12px;
  border: 1px solid rgba(28, 36, 33, 0.35);
  border-radius: 999px;
  background: transparent;
  color: #1c2421;
  font: inherit;
  cursor: pointer;
}

.resume-page__version:hover {
  background: rgba(28, 36, 33, 0.08);
}

.resume-page__version--on,
.resume-page__print {
  border-color: #075c3e;
  background: #075c3e;
  color: #ffffff;
}

.resume-page__version--on:hover {
  background: #075c3e;
}

.resume-page__print {
  font-weight: 600;
}

.resume-page__paper {
  max-width: 8.5in;
  margin: 0 auto;
  padding: 0.55in 0.6in;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18), 0 10px 24px rgba(0, 0, 0, 0.12);
}

@media (max-width: 640px) {
  .resume-page__paper {
    padding: 22px 18px;
  }
}

@media print {
  .resume-page {
    min-height: 0;
    padding: 0;
    background: none;
  }

  .resume-page__bar {
    display: none;
  }

  .resume-page__paper {
    max-width: none;
    padding: 0;
    box-shadow: none;
    font-size: 9.6pt;
  }
}

@page {
  margin: 0.5in 0.55in;
}
</style>
