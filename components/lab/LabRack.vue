<template>
  <div class="rack" role="dialog" aria-label="Infrastructure">
    <header class="rack__bar">
      <p class="rack__title">Server rack · infrastructure</p>
      <p class="rack__note">Each unit is a platform I have run work on. Pick one.</p>
      <button type="button" class="rack__close" aria-label="Close the rack" @click="$emit('close')">×</button>
    </header>

    <div class="rack__body">
      <ul class="rack__units">
        <li v-for="(unit, index) in units" :key="unit.id">
          <button type="button" class="unit" :class="{ 'unit--on': index === open }" :aria-pressed="index === open" @click="open = index">
            <span class="unit__lights" aria-hidden="true"><i /><i /><i /></span>
            <span class="unit__name">{{ unit.name }}</span>
            <span class="unit__kind">{{ unit.kind }}</span>
          </button>
        </li>
      </ul>

      <article :key="open" class="rack__sheet">
        <p class="rack__label">{{ current.kind }}</p>
        <h2 class="rack__name">{{ current.name }}</h2>
        <p class="rack__text">{{ current.text }}</p>
        <ul v-if="current.tags.length" class="rack__tags">
          <li v-for="tag in current.tags" :key="tag">{{ tag }}</li>
        </ul>
        <template v-if="current.work.length">
          <p class="rack__sub">Work that ran on it</p>
          <ul class="rack__work">
            <li v-for="project in current.work" :key="project.title">
              <NuxtLink :to="project.link">{{ project.title }}</NuxtLink>
              <span>{{ project.result }}</span>
            </li>
          </ul>
        </template>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
// The server rack: the infrastructure Dave has worked on, one rack unit each. The tags and the linked
// case studies are picked out of the site's own project list by the technologies each one names, so
// this cannot claim a tool that no case study mentions. Google Cloud is the exception: Dave says he
// has used it, but no case study on the site covers it yet, so its unit says only that.
import { projects } from "@/data/siteContent";

defineEmits<{ (event: "close"): void }>();

type Project = (typeof projects)[number];
const uses = (words: string[]) => (project: Project) =>
  project.technologies.some((tech) => words.some((word) => tech.toLowerCase().includes(word)));
const tagsFor = (words: string[]) => [
  ...new Set(projects.flatMap((project) => project.technologies.filter((tech) => words.some((word) => tech.toLowerCase().includes(word))))),
];
const unit = (id: string, name: string, kind: string, text: string, words: string[]) => ({
  id,
  name,
  kind,
  text,
  tags: tagsFor(words),
  work: projects.filter(uses(words)).map((project) => ({ title: project.title, result: project.result, link: project.link })),
});

const units = [
  unit("aws", "AWS", "Cloud", "Where most of my production work runs: APIs, queues, containers, deploys and secrets.", ["aws", "lambda", "sqs", "ecs", "api gateway", "codebuild", "secrets manager"]),
  unit("hpc", "HPC clusters", "High-performance computing", "National clusters I ran long simulation campaigns on during my Ph.D., under SLURM scheduling.", ["slurm", "hpc", "vasp", "quantum espresso"]),
  unit("terraform", "Terraform", "Infrastructure as code", "Infrastructure written down, reviewed and deployed the same way as application code.", ["terraform"]),
  unit("docker", "Docker and Linux", "Runtime", "Containers and the Linux hosts under them.", ["docker", "linux"]),
  unit("cicd", "CI/CD", "Delivery", "Build, test and deploy pipelines.", ["ci/cd", "github actions", "codebuild", "circleci"]),
  { id: "gcp", name: "Google Cloud", kind: "Cloud", text: "I have also worked on Google Cloud. No case study on this site covers that work yet.", tags: [] as string[], work: [] as { title: string; result: string; link: string }[] },
];

const open = ref(0);
const current = computed(() => units[open.value]);
</script>

<style scoped>
.rack {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #2a3033;
  background: #101416;
  color: #e8eeeb;
  cursor: default;
}

.rack__bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 10px 8px 16px;
  background: #171c1f;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.8rem;
}

.rack__title { margin: 0; font-weight: 600; }
.rack__note { margin: 0 auto 0 0; color: #9ba8a1; }

.rack__close {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #9ba8a1;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.rack__close:hover { background: rgba(236, 241, 237, 0.12); color: #ecf1ed; }

.rack__body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(230px, 300px) 1fr;
}

.rack__units {
  display: grid;
  align-content: start;
  gap: 6px;
  margin: 0;
  padding: 14px;
  overflow-y: auto;
  list-style: none;
  background: #0a0c0d;
  border-right: 3px solid #2a3033;
}

.unit {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2px 12px;
  align-items: center;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #2f3639;
  border-radius: 4px;
  background: linear-gradient(180deg, #23292c, #1a1f22);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.unit:hover,
.unit--on { border-color: #3ddc97; }
.unit--on { background: linear-gradient(180deg, #1f3a30, #16281f); }

.unit__lights { grid-row: 1 / 3; display: flex; gap: 4px; }
.unit__lights i { width: 7px; height: 7px; border-radius: 999px; background: #3ddc97; box-shadow: 0 0 6px #3ddc97; }
.unit__lights i:nth-child(2) { background: #ffb020; box-shadow: 0 0 6px #ffb020; }
.unit__name { font-weight: 600; }
.unit__kind { font-family: "Geist Mono", ui-monospace, Menlo, monospace; font-size: 0.68rem; letter-spacing: 0.05em; text-transform: uppercase; color: #9ba8a1; }

.rack__sheet { padding: 22px 26px; overflow-y: auto; }

.rack__label {
  margin: 0;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #3ddc97;
}

.rack__name { margin: 6px 0 0; font-size: 1.6rem; line-height: 1.15; }
.rack__text { max-width: 70ch; margin: 10px 0 0; line-height: 1.55; color: #c6d0cb; }

.rack__tags { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; padding: 0; list-style: none; }
.rack__tags li { padding: 4px 10px; border: 1px solid rgba(61, 220, 151, 0.5); border-radius: 999px; font-family: "Geist Mono", ui-monospace, Menlo, monospace; font-size: 0.74rem; color: #3ddc97; }

.rack__sub { margin: 20px 0 6px; font-family: "Geist Mono", ui-monospace, Menlo, monospace; font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase; color: #9ba8a1; }
.rack__work { display: grid; gap: 10px; margin: 0; padding: 0; list-style: none; }
.rack__work li { display: grid; gap: 2px; }
.rack__work a { color: #e8eeeb; font-weight: 600; }
.rack__work span { font-size: 0.88rem; line-height: 1.45; color: #9ba8a1; }

@media (max-width: 899px) {
  .rack { position: static; margin-top: 10px; }
  .rack__body { grid-template-columns: 1fr; }
  .rack__units { border-right: 0; border-bottom: 3px solid #2a3033; }
  .rack__note { display: none; }
}
</style>
