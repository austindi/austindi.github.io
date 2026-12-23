<template>
  <div class="fridge" role="dialog" aria-label="About me">
    <header class="fridge__bar">
      <p class="fridge__title">Sample fridge · about me</p>
      <p class="fridge__temp" aria-hidden="true">4.0 °C</p>
      <button type="button" class="fridge__close" aria-label="Close the fridge" @click="$emit('close')">×</button>
    </header>

    <div class="fridge__inside">
      <!-- Top shelf: who I am. -->
      <section class="fridge__shelf">
        <p class="fridge__tag">Shelf 1 · who I am</p>
        <h2 class="fridge__name">{{ siteMeta.fullName }}</h2>
        <p class="fridge__line">{{ siteMeta.title }} · {{ siteMeta.location }}</p>
        <p v-for="paragraph in unifiedNarrative" :key="paragraph" class="fridge__text">{{ paragraph }}</p>
      </section>

      <!-- Middle shelf: what I bring, one sample vial each. -->
      <section class="fridge__shelf">
        <p class="fridge__tag">Shelf 2 · what I bring</p>
        <ul class="fridge__vials">
          <li v-for="(item, index) in whatIBring" :key="item.title" class="vial">
            <span class="vial__cap" :class="`vial__cap--${index % 4}`" aria-hidden="true" />
            <strong class="vial__title">{{ item.title }}</strong>
            <span class="vial__text">{{ item.body }}</span>
          </li>
        </ul>
      </section>

      <!-- Bottom shelf: education. -->
      <section class="fridge__shelf">
        <p class="fridge__tag">Shelf 3 · education</p>
        <ul class="fridge__degrees">
          <li v-for="degree in education" :key="degree.degree">
            <strong>{{ degree.degree }}</strong>
            <span>{{ degree.institution }} · {{ degree.date }}</span>
            <span v-if="degree.field" class="fridge__field">{{ degree.field }}</span>
          </li>
        </ul>
        <NuxtLink to="/about" class="fridge__more">Full About page →</NuxtLink>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
// The tall fridge in the corner opens on three shelves: who I am, what I bring and education.
// All of it comes from the site's content file, the same text the home and About pages use.
import { education, siteMeta, unifiedNarrative, whatIBring } from "@/data/siteContent";

defineEmits<{ (event: "close"): void }>();
</script>

<style scoped>
.fridge {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #e6e9e7;
  background: #f4f8fa;
  color: #16212a;
  cursor: default;
  box-shadow: inset 0 0 70px rgba(120, 190, 230, 0.35);
}

.fridge__bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 10px 8px 16px;
  background: #dfe6ea;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.8rem;
}

.fridge__title {
  margin: 0;
  font-weight: 600;
}

.fridge__temp {
  margin: 0 0 0 auto;
  padding: 3px 8px;
  border-radius: 4px;
  background: #0f2a22;
  color: #3ddc97;
}

.fridge__close {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #4a5a66;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}

.fridge__close:hover {
  background: rgba(22, 33, 42, 0.1);
  color: #16212a;
}

.fridge__inside {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.fridge__shelf {
  padding: 16px 22px 18px;
  border-bottom: 5px solid #c9d3d9;
  box-shadow: 0 3px 0 rgba(255, 255, 255, 0.8);
}

.fridge__tag {
  margin: 0 0 8px;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #2f6f93;
}

.fridge__name {
  margin: 0;
  font-size: 1.5rem;
  line-height: 1.15;
}

.fridge__line {
  margin: 3px 0 0;
  font-weight: 600;
  color: #4a5a66;
}

.fridge__text {
  max-width: 90ch;
  margin: 10px 0 0;
  font-size: 0.93rem;
  line-height: 1.55;
}

.fridge__vials {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.vial {
  display: grid;
  gap: 4px;
  padding: 0 12px 12px;
  border: 1px solid #c2d0d8;
  border-radius: 4px 4px 14px 14px;
  background: rgba(255, 255, 255, 0.75);
  font-size: 0.88rem;
  line-height: 1.45;
}

.vial__cap {
  height: 9px;
  margin: 0 -12px 6px;
  border-radius: 4px 4px 0 0;
}

.vial__cap--0 { background: #3ddc97; }
.vial__cap--1 { background: #4db8ff; }
.vial__cap--2 { background: #ffb020; }
.vial__cap--3 { background: #ff6b81; }

.vial__text {
  color: #3b4a55;
}

.fridge__degrees {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.fridge__degrees li {
  display: grid;
  gap: 1px;
}

.fridge__degrees span {
  color: #4a5a66;
  font-size: 0.9rem;
}

.fridge__more {
  display: inline-block;
  margin-top: 14px;
  color: #1f6f97;
  font-weight: 600;
}

@media (max-width: 899px) {
  .fridge {
    position: static;
    margin-top: 10px;
  }
}
</style>
