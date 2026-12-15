<template>
  <aside class="toc" aria-label="Table of contents">
    <nav class="toc__nav">
      <div class="toc__title">On this page</div>
      <ul class="toc__list">
        <li v-for="item in items" :key="item.id" class="toc__item">
          <a
            :href="`#${item.id}`"
            class="toc__link"
            :class="{ 'toc__link--active': activeId === item.id }"
            @click.prevent="scrollToSection(item.id)"
          >
            {{ item.label }}
          </a>
        </li>
      </ul>
    </nav>
  </aside>
</template>

<script setup lang="ts">
const props = defineProps<{
  items: { id: string; label: string }[];
}>();

const activeId = ref<string | null>(null);
let observer: IntersectionObserver | null = null;

function scrollToSection(id: string) {
  activeId.value = id;
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(null, "", `#${id}`);
  }
}

onMounted(() => {
  if (typeof window === "undefined") return;
  const ids = props.items.map((i) => i.id);
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          activeId.value = entry.target.id;
        }
      }
    },
    {
      rootMargin: "-80px 0px -55% 0px",
      threshold: 0,
    }
  );
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) observer?.observe(el);
  });
});

onBeforeUnmount(() => {
  observer?.disconnect();
});
</script>

<style scoped>
.toc {
  position: sticky;
  top: 88px;
  align-self: start;
  display: flex;
  width: 100%;
  max-width: 300px;
}

.toc__nav {
  border-left: 1px solid var(--border);
  padding: 8px 0 8px 22px;
  min-width: 220px;
}

.toc__title {
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
  margin-bottom: 16px;
}

.toc__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.toc__item {
  margin-bottom: 10px;
}

.toc__item:last-child {
  margin-bottom: 0;
}

.toc__link {
  font-size: 0.95rem;
  line-height: 1.35;
  color: var(--muted);
  text-decoration: none;
  transition: color 0.15s ease;
  display: block;
}

.toc__link:hover {
  color: var(--accent);
}

.toc__link--active {
  color: var(--accent);
  font-weight: 600;
}

@media (max-width: 1020px) {
  .toc {
    display: none;
  }
}
</style>
