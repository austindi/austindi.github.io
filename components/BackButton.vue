<template>
  <NuxtLink :to="to" class="back-btn">
    <span aria-hidden="true">←</span> {{ label }}
  </NuxtLink>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ to?: string; label?: string }>(), {
  to: "/",
  label: "Back to home",
});
</script>

<style scoped>
.back-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
  text-decoration: none;
  transition: color 0.15s ease;
}

.back-btn:hover {
  color: var(--accent);
}
</style>
