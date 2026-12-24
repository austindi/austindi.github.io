<template>
  <div class="archive" role="dialog" aria-label="Resume and CV">
    <header class="archive__bar">
      <p class="archive__title">Storage shelf · resume and CV</p>
      <p class="archive__note">A box for each version of the resume, and one for the full CV.</p>
      <button type="button" class="archive__close" aria-label="Close the archive" @click="$emit('close')">×</button>
    </header>

    <div class="archive__body">
      <ul class="archive__shelf">
        <li v-for="(version, index) in resumes" :key="version.slug">
          <button
            type="button"
            class="carton"
            :class="[`carton--${index % 4}`, { 'carton--open': index === open }]"
            :aria-pressed="index === open"
            @click="open = index; $emit('flip')"
          >
            <span class="carton__tape" aria-hidden="true" />
            <span class="carton__date">Resume · version {{ index + 1 }} of {{ resumes.length }}</span>
            <span class="carton__org">{{ version.box }}</span>
            <span class="carton__role">For {{ version.targets.slice(0, 2).join(", ") }} roles</span>
          </button>
        </li>
        <!-- The last box is the CV: the whole academic record, not a one-page selection. -->
        <li>
          <button
            type="button"
            class="carton carton--cv"
            :class="{ 'carton--open': open === resumes.length }"
            :aria-pressed="open === resumes.length"
            @click="open = resumes.length; $emit('flip')"
          >
            <span class="carton__tape" aria-hidden="true" />
            <span class="carton__date">CV · the full record</span>
            <span class="carton__org">Curriculum vitae</span>
            <span class="carton__role">Education, every role, publications, talks, posters and awards</span>
          </button>
        </li>
      </ul>

      <div ref="sheet" class="archive__sheet">
        <template v-if="resume">
          <div class="archive__actions">
            <p class="archive__label">For: {{ resume.targets.join(" · ") }}</p>
            <NuxtLink :to="{ path: '/resume', query: { version: resume.slug } }" target="_blank" class="archive__print">
              Print or save as PDF →
            </NuxtLink>
          </div>
          <ResumeSheet :key="resume.slug" :resume="resume" class="archive__paper" />
        </template>
        <template v-else>
          <div class="archive__actions">
            <p class="archive__label">The full record, for academic and research roles</p>
          </div>
          <CvSheet class="archive__paper" />
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// The boxes on the storage shelf: one per version of the resume, and a last one for the CV. Opening a
// box lays it out as a page. Every resume version is built from the site's experience list (see
// data/resumes.ts), so the boxes differ in what they put first, not in what happened. The CV lists
// everything: education, every role, publications, talks, posters and awards.
import { resumes } from "@/data/resumes";

// flip: a different box was opened, so the page can play the sound of paper.
defineEmits<{ (event: "close"): void; (event: "flip"): void }>();

const open = ref(0);
// The resume version in the open box, or undefined when the CV's box is the one open.
const resume = computed(() => resumes[open.value]);

// A newly opened box starts at the top of its page.
const sheet = ref<HTMLElement | null>(null);
watch(open, () => sheet.value?.scrollTo({ top: 0 }));
</script>

<style scoped>
/* The CV's box is a different colour from the resume boxes, so it stands apart on the shelf. */
.carton--cv {
  background: #8fa3ad;
}

.archive {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #8d9598;
  background: #e9ece8;
  color: #1c2421;
  cursor: default;
}

.archive__bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 10px 8px 16px;
  background: #d5dad6;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.8rem;
}

.archive__title {
  margin: 0;
  font-weight: 600;
}

.archive__note {
  margin: 0 auto 0 0;
  color: #55615c;
}

.archive__close {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #55615c;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.archive__close:hover {
  background: rgba(28, 36, 33, 0.12);
  color: #1c2421;
}

.archive__body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(230px, 300px) 1fr;
}

.archive__shelf {
  display: grid;
  align-content: start;
  gap: 10px;
  margin: 0;
  padding: 16px;
  overflow-y: auto;
  list-style: none;
  background: repeating-linear-gradient(to bottom, #c3c9c6 0 2px, transparent 2px 100%), #dde1dd;
  border-right: 3px solid #aeb5b8;
}

.carton {
  position: relative;
  display: grid;
  gap: 2px;
  width: 100%;
  padding: 16px 14px 12px;
  border: 1px solid rgba(0, 0, 0, 0.25);
  border-radius: 4px;
  color: #241a10;
  font: inherit;
  text-align: left;
  cursor: pointer;
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.2);
  transition: transform 0.15s;
}

.carton--0 { background: #c9a25d; }
.carton--1 { background: #b98c55; }
.carton--2 { background: #d1b27a; }
.carton--3 { background: #bf9a63; }

.carton:hover,
.carton--open {
  transform: translateX(8px);
}

.carton--open {
  outline: 3px solid #0b7a53;
  outline-offset: 1px;
}

.carton__tape {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 8px;
  background: rgba(255, 255, 255, 0.45);
}

.carton__org {
  font-weight: 700;
}

.carton__role {
  font-size: 0.88rem;
}

.carton__date {
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.72rem;
  opacity: 0.75;
}

.archive__sheet {
  padding: 18px 22px 26px;
  overflow-y: auto;
  background: #cfd5d1;
}

.archive__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px 16px;
  max-width: 820px;
  margin: 0 auto 10px;
}

.archive__label {
  margin: 0;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #3f4a45;
}

.archive__print {
  color: #075c3e;
  font-size: 0.88rem;
  font-weight: 600;
  white-space: nowrap;
}

/* The resume itself, as a sheet of paper lifted out of the box. */
.archive__paper {
  max-width: 820px;
  margin: 0 auto;
  padding: 30px 34px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18), 0 10px 24px rgba(0, 0, 0, 0.12);
  animation: archive-in 0.2s ease-out;
}

@keyframes archive-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .archive__paper {
    animation: none;
  }
}

@media (max-width: 899px) {
  .archive {
    position: static;
    margin-top: 10px;
  }

  .archive__body {
    grid-template-columns: 1fr;
  }

  .archive__shelf {
    border-right: 0;
    border-bottom: 3px solid #aeb5b8;
  }

  .archive__note {
    display: none;
  }

  .archive__sheet {
    padding: 12px;
  }

  .archive__paper {
    padding: 20px 18px;
  }
}
</style>
