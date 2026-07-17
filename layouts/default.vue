<template>
  <div class="site-shell">
    <SiteNav />
    <slot />
    <footer class="footer">
      <div class="container footer__inner">
        <div>
          <p class="footer__eyebrow">Dave Austin</p>
          <p class="footer__summary">
            Software engineer building reliable systems across data platforms, AI infrastructure, and distributed workflows.
          </p>
        </div>
        <div class="footer__links">
          <a href="mailto:austindi1133@gmail.com">austindi1133@gmail.com</a>
          <a href="https://github.com/austindi" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="https://www.linkedin.com/in/dave-austin-ph-d-616865a9" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <NuxtLink to="/about">About</NuxtLink>
          <NuxtLink to="/projects">Projects</NuxtLink>
        </div>
        <p class="footer__meta">© {{ new Date().getFullYear() }} Dave Austin</p>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
// Default layout: nav + page slot + footer. All pages use this unless they set a different layout.
</script>
