<template>
  <div class="research" role="dialog" aria-label="Research">
    <header class="research__bar">
      <p class="research__title">Research workstation</p>
      <p class="research__note">~/research · {{ education[0]?.field }}</p>
      <button type="button" class="research__close" aria-label="Close the workstation" @click="$emit('close')">×</button>
    </header>

    <div class="research__body">
      <section class="research__main">
        <p class="research__label">Ph.D. in Physics · {{ education[0]?.institution }} · {{ education[0]?.date }}</p>
        <h2 class="research__name">{{ education[0]?.field }}</h2>
        <p class="research__text">{{ education[0]?.note }}</p>

        <dl class="research__numbers">
          <div><dt>{{ publicationData.length }}</dt><dd>peer-reviewed publications</dd></div>
          <div><dt>{{ presentationData.oral.length }}</dt><dd>talks</dd></div>
          <div><dt>{{ presentationData.poster.length }}</dt><dd>posters</dd></div>
          <div><dt>{{ grantsAndAwards.length }}</dt><dd>grants, fellowships and awards</dd></div>
        </dl>

        <p class="research__sub">Research software I built</p>
        <ul class="research__work">
          <li v-for="project in work" :key="project.title">
            <NuxtLink :to="project.link">{{ project.title }}</NuxtLink>
            <span>{{ project.result }}</span>
          </li>
        </ul>
        <NuxtLink to="/phd-overview" class="research__more">Full research page →</NuxtLink>
      </section>

      <aside class="research__side">
        <p class="research__sub">Research roles</p>
        <div v-for="job in roles" :key="job.org + job.role" class="research__role">
          <strong>{{ job.role }}</strong>
          <span>{{ job.org }} · {{ job.date }}</span>
          <p>{{ job.summary }}</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
// The research workstation in the lab: the Ph.D. in brief, the counts of papers, talks, posters and
// awards, the research software, and the research roles. Everything is read from the site's lists.
import { education, experience, projects } from "@/data/siteContent";
import { grantsAndAwards } from "@/data/awards";
import presentationData from "@/data/presentations.json";
import publicationData from "@/data/publications.json";

defineEmits<{ (event: "close"): void }>();

const work = projects.filter((project) => project.category.startsWith("UCF Research"));
const roles = experience.filter((job) => job.org.includes("University of Central Florida") || job.org.includes("UCF"));
</script>

<style scoped>
.research {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #1d2a36;
  background: #07121c;
  color: #e6eef5;
  cursor: default;
  box-shadow: 0 0 60px rgba(77, 184, 255, 0.16);
}

.research__bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 10px 8px 16px;
  background: #0e1c29;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.8rem;
}

.research__title { margin: 0; font-weight: 600; }
.research__note { margin: 0 auto 0 0; color: #8fa6b8; }

.research__close {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #8fa6b8;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.research__close:hover { background: rgba(230, 238, 245, 0.12); color: #e6eef5; }

.research__body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  overflow: hidden;
}

.research__main,
.research__side { padding: 20px 24px; overflow-y: auto; }
.research__side { border-left: 1px solid rgba(230, 238, 245, 0.14); background: #0a1722; }

.research__label,
.research__sub {
  margin: 0;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #4db8ff;
}

.research__sub { margin: 20px 0 8px; color: #8fa6b8; }
.research__side .research__sub { margin-top: 0; }

.research__name { margin: 6px 0 0; font-size: 1.6rem; line-height: 1.15; }
.research__text { margin: 10px 0 0; line-height: 1.55; color: #c6d4df; }

.research__numbers { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin: 18px 0 0; }
.research__numbers div { padding: 10px 12px; border: 1px solid rgba(230, 238, 245, 0.14); border-radius: 8px; }
.research__numbers dt { font-size: 1.7rem; font-weight: 700; line-height: 1; color: #ffd27a; }
.research__numbers dd { margin: 4px 0 0; font-size: 0.8rem; line-height: 1.3; color: #8fa6b8; }

.research__work { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.research__work li { display: grid; gap: 2px; }
.research__work a { color: #e6eef5; font-weight: 600; }
.research__work span { font-size: 0.88rem; line-height: 1.45; color: #8fa6b8; }

.research__more { display: inline-block; margin-top: 16px; color: #4db8ff; font-weight: 600; }

.research__role { display: grid; gap: 2px; margin-bottom: 14px; }
.research__role span { font-size: 0.82rem; color: #8fa6b8; }
.research__role p { margin: 4px 0 0; font-size: 0.88rem; line-height: 1.5; color: #c6d4df; }

@media (max-width: 899px) {
  .research { position: static; margin-top: 10px; }
  .research__body { grid-template-columns: 1fr; overflow: visible; }
  .research__side { border-left: 0; border-top: 1px solid rgba(230, 238, 245, 0.14); }
}
</style>
