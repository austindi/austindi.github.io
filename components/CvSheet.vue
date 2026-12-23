<template>
  <article class="cv">
    <header class="cv__head">
      <h2 class="cv__name">{{ resumeHeader.name }}</h2>
      <p class="cv__title">Curriculum vitae</p>
      <p class="cv__contact">
        <template v-for="(item, index) in resumeHeader.contact" :key="item.label">
          <span v-if="index" aria-hidden="true"> | </span>
          <a v-if="item.href" :href="item.href" target="_blank" rel="noopener noreferrer">{{ item.label }}</a>
          <span v-else>{{ item.label }}</span>
        </template>
      </p>
    </header>

    <section>
      <h3 class="cv__heading">Education</h3>
      <div v-for="entry in education" :key="entry.degree" class="cv__entry">
        <p class="cv__line">
          <strong>{{ entry.degree }}<template v-if="entry.field">, {{ entry.field }}</template></strong>
          <span class="cv__when">{{ entry.date }}</span>
        </p>
        <p class="cv__text">{{ entry.institution }}</p>
        <p v-if="entry.note" class="cv__text cv__text--note">{{ entry.note }}</p>
      </div>
    </section>

    <section>
      <h3 class="cv__heading">Professional and research experience</h3>
      <div v-for="job in experience" :key="job.org + job.role" class="cv__entry">
        <p class="cv__line">
          <strong>{{ job.role }}, {{ job.org }}</strong>
          <span class="cv__when">{{ job.location }} · {{ job.date }}</span>
        </p>
        <p class="cv__text">{{ job.summary }}</p>
      </div>
    </section>

    <section>
      <h3 class="cv__heading">Publications ({{ publications.length }})</h3>
      <ol class="cv__list">
        <li v-for="paper in publications" :key="paper.title">
          <a v-if="paper.link" :href="paper.link" target="_blank" rel="noopener noreferrer">{{ paper.title }}</a>
          <template v-else>{{ paper.title }}</template>. <em>{{ paper.journal }}</em>, {{ paper.date }}.
        </li>
      </ol>
    </section>

    <section>
      <h3 class="cv__heading">Talks ({{ presentations.oral.length }})</h3>
      <ol class="cv__list">
        <li v-for="talk in presentations.oral" :key="talk.title + talk.date">
          {{ talk.title }}. {{ talk.event }}<template v-if="talk.location">, {{ talk.location }}</template>, {{ talk.date }}.
        </li>
      </ol>
    </section>

    <section>
      <h3 class="cv__heading">Posters ({{ presentations.poster.length }})</h3>
      <ol class="cv__list">
        <li v-for="poster in presentations.poster" :key="poster.title + poster.date">
          {{ poster.title }}. {{ poster.event }}<template v-if="poster.location">, {{ poster.location }}</template>, {{ poster.date }}.
        </li>
      </ol>
    </section>

    <section>
      <h3 class="cv__heading">Grants, fellowships and awards ({{ grantsAndAwards.length }})</h3>
      <ul class="cv__list cv__list--plain">
        <li v-for="award in grantsAndAwards" :key="award.name + award.period">
          <strong>{{ award.name }}</strong><template v-if="award.organization">, {{ award.organization }}</template>, {{ award.period }}.
          <template v-if="award.details"> {{ award.details }}.</template>
        </li>
      </ul>
    </section>
  </article>
</template>

<script setup lang="ts">
// The curriculum vitae: the full academic record, where a resume is a one-page selection. It is put
// together from the same lists the rest of the site uses (education, experience, publications, talks,
// posters and awards), so it cannot fall out of step with them. Laid out as a printed page: black on
// white whatever the site's theme.
import { resumeHeader } from "@/data/resumes";
import { education, experience } from "@/data/siteContent";
import { grantsAndAwards } from "@/data/awards";
import presentations from "@/data/presentations.json";
import publications from "@/data/publications.json";
</script>

<style scoped>
.cv {
  color: #14181a;
  font-family: "Geist", "Helvetica Neue", Arial, sans-serif;
  font-size: 0.86rem;
  line-height: 1.45;
}

.cv__head {
  text-align: center;
}

.cv__name {
  margin: 0;
  font-family: inherit;
  font-size: 1.6rem;
  line-height: 1.15;
  color: inherit;
}

.cv__title {
  margin: 2px 0 0;
  font-weight: 700;
}

.cv__contact {
  margin: 4px 0 0;
  font-size: 0.8rem;
  color: #3c4548;
}

.cv a {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: rgba(20, 24, 26, 0.35);
  text-underline-offset: 2px;
}

.cv__heading {
  margin: 14px 0 6px;
  padding-bottom: 2px;
  border-bottom: 1px solid #7f8789;
  font-family: inherit;
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: inherit;
}

.cv__entry {
  margin-top: 8px;
  break-inside: avoid;
}

.cv__entry:first-of-type {
  margin-top: 0;
}

.cv__line {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 2px 14px;
  margin: 0;
}

.cv__when {
  font-style: italic;
  color: #3c4548;
}

.cv__text {
  margin: 0 0 3px;
}

.cv__text--note {
  color: #3c4548;
}

.cv__list {
  display: grid;
  gap: 4px;
  margin: 0;
  padding-left: 22px;
}

.cv__list--plain {
  padding-left: 0;
  list-style: none;
}
</style>
