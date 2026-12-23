<template>
  <div class="site-shell">
    <SiteNav />
    <slot />
    <!-- A page can ask for no footer (the lab does, so that it fits one screen with nothing below it). -->
    <footer v-if="!route.meta.hideFooter" class="footer">
      <div class="container footer__cta">
        <div>
          <p class="footer__eyebrow">Contact</p>
          <h2>Let’s build something dependable.</h2>
        </div>
        <div class="cta">
          <a :href="`mailto:${siteMeta.email}`" class="btn btn--primary">{{ siteMeta.email }}</a>
          <a :href="siteMeta.linkedin" target="_blank" rel="noopener noreferrer" class="btn">LinkedIn</a>
        </div>
      </div>
      <div class="container footer__inner">
        <p class="footer__meta">© {{ new Date().getFullYear() }} Dave Austin · {{ siteMeta.location }}</p>
        <div class="footer__links">
          <NuxtLink to="/projects">Work</NuxtLink>
          <NuxtLink to="/experience">Experience</NuxtLink>
          <NuxtLink to="/phd-overview">Research</NuxtLink>
          <NuxtLink to="/about">About</NuxtLink>
          <a :href="siteMeta.github" target="_blank" rel="noopener noreferrer">GitHub</a>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
// Default layout: nav + page slot + footer. All pages use this unless they set a different layout.
import { siteMeta } from "@/data/siteContent";

const route = useRoute();
</script>
