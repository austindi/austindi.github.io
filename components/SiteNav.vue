<template>
  <nav class="site-nav">
    <div class="container site-nav__shell">
      <NuxtLink to="/" class="brand" @click="closeMenu">
        <span class="brand__dot" aria-hidden="true" />
        <span>
          <span class="brand__eyebrow">{{ roleLabels.join(" · ") }}</span>
          <span class="brand__name">Dave Austin</span>
        </span>
      </NuxtLink>

      <button
        type="button"
        class="site-nav__toggle"
        :aria-expanded="menuOpen"
        aria-controls="site-navigation-links"
        aria-label="Toggle navigation"
        @click="menuOpen = !menuOpen"
      >
        <span />
        <span />
        <span />
      </button>

      <div
        id="site-navigation-links"
        class="site-nav__panel"
        :class="{ 'site-nav__panel--open': menuOpen }"
      >
        <div class="navlinks">
          <component
            :is="link.external ? 'a' : NuxtLink"
            v-for="link in navLinks"
            :key="link.label"
            :to="link.external ? undefined : link.to"
            :href="link.external ? link.to : undefined"
            :target="link.external ? '_blank' : undefined"
            :rel="link.external ? 'noopener noreferrer' : undefined"
            class="navlinks__item"
            active-class="active"
            @click="closeMenu"
          >
            {{ link.label }}
          </component>
        </div>

        <div class="site-nav__actions">
          <a href="mailto:austindi1133@gmail.com" class="btn btn--nav" @click="closeMenu">Email</a>
          <a
            href="https://www.linkedin.com/in/dave-austin-ph-d-616865a9"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn--primary btn--nav"
            @click="closeMenu"
          >
            LinkedIn
          </a>
        </div>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { roleLabels } from "@/data/siteContent";

// The template picks each link's component with :is, which needs the component itself, not its tag name.
const NuxtLink = resolveComponent("NuxtLink");

const menuOpen = ref(false);
const route = useRoute();

const navLinks: { label: string; to: string; external?: boolean }[] = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Experience", to: "/experience" },
  { label: "Projects", to: "/projects" },
  { label: "Research", to: "/phd-overview" },
];

function closeMenu() {
  menuOpen.value = false;
}

watch(
  () => route.fullPath,
  () => {
    closeMenu();
  }
);
</script>
