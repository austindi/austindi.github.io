<template>
  <div class="archive" role="dialog" aria-label="Experience archive">
    <header class="archive__bar">
      <p class="archive__title">Storage shelf · experience</p>
      <p class="archive__note">One box per role. Open a box to see the work inside.</p>
      <button type="button" class="archive__close" aria-label="Close the archive" @click="$emit('close')">×</button>
    </header>

    <div class="archive__body">
      <ul class="archive__shelf">
        <li v-for="(job, index) in experience" :key="job.org + job.role">
          <button
            type="button"
            class="carton"
            :class="[`carton--${index % 4}`, { 'carton--open': index === open }]"
            :aria-pressed="index === open"
            @click="open = index"
          >
            <span class="carton__tape" aria-hidden="true" />
            <span class="carton__org">{{ job.org }}</span>
            <span class="carton__role">{{ job.role }}</span>
            <span class="carton__date">{{ job.date }}</span>
          </button>
        </li>
      </ul>

      <article :key="open" class="archive__sheet">
        <p class="archive__label">{{ job.date }} · {{ job.location }}</p>
        <h2 class="archive__role">{{ job.role }}</h2>
        <p class="archive__org">{{ job.org }}</p>
        <p class="archive__summary">{{ job.summary }}</p>
        <ul class="archive__list">
          <li v-for="bullet in job.bullets" :key="bullet">{{ bullet }}</li>
        </ul>
        <NuxtLink to="/experience" class="archive__more">Full experience page →</NuxtLink>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
// The boxes on the storage shelf: one per role from the site's experience list. Opening a box shows
// that role's summary and what was built there. The text is the same data the Experience page uses.
import { experience } from "@/data/siteContent";

defineEmits<{ (event: "close"): void }>();

const open = ref(0);
const job = computed(() => experience[open.value]);
</script>

<style scoped>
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
  padding: 22px 26px;
  overflow-y: auto;
  background: #f7f8f4;
  animation: archive-in 0.2s ease-out;
}

@keyframes archive-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}

.archive__label {
  margin: 0;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.75rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #0b7a53;
}

.archive__role {
  margin: 6px 0 0;
  font-size: 1.5rem;
  line-height: 1.15;
}

.archive__org {
  margin: 2px 0 0;
  font-weight: 600;
  color: #55615c;
}

.archive__summary {
  margin: 12px 0 0;
  line-height: 1.55;
}

.archive__list {
  display: grid;
  gap: 8px;
  margin: 14px 0 0;
  padding-left: 18px;
  font-size: 0.93rem;
  line-height: 1.5;
}

.archive__more {
  display: inline-block;
  margin-top: 16px;
  color: #0b7a53;
  font-weight: 600;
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
}
</style>
