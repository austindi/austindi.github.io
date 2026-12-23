<template>
  <main class="scan-page">
    <section class="container scan-page__head">
      <div>
        <p class="label">Lab view · the microscope</p>
        <h1 class="scan-page__title">An STM scan of my career</h1>
        <p class="scan-page__intro">
          Six career stops, each a molecule on the surface. Its ligands are what I learned there.
        </p>
      </div>
      <NuxtLink to="/lab" class="btn">← Back to the lab <kbd class="scan-esc">Esc</kbd></NuxtLink>
    </section>

    <section class="container">
      <LabScan @close="navigateTo('/lab')" />
    </section>
  </main>
</template>

<script setup lang="ts">
// The career scan on a page of its own. In the lab it opens as a pop-up over the room; this page
// keeps the direct link working. The scan itself is the LabScan component.
definePageMeta({
  title: "Career Scan — Dave Austin",
  description:
    "Dave Austin's career as a scanning tunnelling microscope image: six stops from physics research to software engineering, and what each one taught.",
});
</script>

<style scoped>
.scan-esc {
  margin-left: 8px;
  padding: 1px 6px;
  border: 1px solid currentColor;
  border-radius: 5px;
  font: inherit;
  font-size: 0.8em;
  opacity: 0.7;
}

.scan-page {
  padding-bottom: 40px;
}

.scan-page__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  padding-top: 40px;
  padding-bottom: 22px;
}

.scan-page__title {
  margin: 8px 0 6px;
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 4vw, 2.8rem);
  line-height: 1.05;
}

.scan-page__intro {
  max-width: 62ch;
  margin: 0;
  color: var(--muted);
}

@media (max-width: 899px) {
  .scan-page__head {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
