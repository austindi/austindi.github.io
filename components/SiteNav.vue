<template>
  <nav class="site-nav" aria-label="Primary">
    <div class="container site-nav__shell">
      <NuxtLink to="/" class="brand" @click="closeMenu">
        <span class="brand__dot" aria-hidden="true" />
        <span class="brand__name">Dave Austin</span>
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
          <NuxtLink
            v-for="link in navLinks"
            :key="link.label"
            :to="link.to"
            class="navlinks__item"
            :class="{ active: isActive(link.to) }"
            @click="closeMenu"
          >
            {{ link.label }}
          </NuxtLink>
        </div>

        <div class="site-nav__actions">
          <button type="button" class="btn btn--nav" @click="toggleView">
            {{ inLab ? "Standard view" : "Lab view" }}
          </button>
          <button
            type="button"
            class="theme-toggle"
            :aria-label="theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
            @click="toggleTheme"
          >
            <svg v-if="theme === 'dark'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
            </svg>
          </button>
          <a
            :href="siteMeta.linkedin"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn--nav"
            @click="closeMenu"
          >
            LinkedIn
          </a>
          <a :href="`mailto:${siteMeta.email}`" class="btn btn--primary btn--nav" @click="closeMenu">Get in touch</a>
        </div>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { projects, siteMeta } from "@/data/siteContent";
import { saveViewMode } from "@/composables/useViewMode";

const menuOpen = ref(false);
const theme = ref<"light" | "dark">("light");
const route = useRoute();

const navLinks = [
  { label: "Work", to: "/projects" },
  { label: "Experience", to: "/experience" },
  { label: "Research", to: "/phd-overview" },
  { label: "About", to: "/about" },
];

const caseStudyPaths = projects.map((project) => project.link);

// Case study pages live at the top level, so they count as part of Work.
function isActive(to: string) {
  const path = route.path.replace(/\/$/, "") || "/";
  if (path === to) return true;
  return to === "/projects" && caseStudyPaths.includes(path);
}

// Switches between the standard pages and the lab, a 3D room holding the same content.
const inLab = computed(() => route.path.startsWith("/lab"));

function toggleView() {
  closeMenu();
  saveViewMode(inLab.value ? "standard" : "lab");
  navigateTo(inLab.value ? "/" : "/lab");
}

function closeMenu() {
  menuOpen.value = false;
}

// The saved choice is applied before first paint by the inline script in nuxt.config.ts.
function toggleTheme() {
  theme.value = theme.value === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = theme.value;
  try {
    localStorage.setItem("theme", theme.value);
  } catch {
    // Storage can be unavailable in private windows. The choice then lasts for this visit only.
  }
}

onMounted(() => {
  const saved = document.documentElement.dataset.theme;
  if (saved === "light" || saved === "dark") {
    theme.value = saved;
  } else {
    theme.value = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
});

watch(
  () => route.fullPath,
  () => {
    closeMenu();
  }
);
</script>
