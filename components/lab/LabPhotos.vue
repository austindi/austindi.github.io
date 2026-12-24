<template>
  <div class="files" role="dialog" aria-label="Photos">
    <header class="files__bar">
      <p class="files__title">Filing cabinet · photos</p>
      <button type="button" class="files__close" aria-label="Close the cabinet" @click="$emit('close')">×</button>
    </header>

    <!-- The open drawer: a tab for each folder. -->
    <ul class="files__tabs">
      <li v-for="(folder, index) in photoFolders" :key="folder.id">
        <button type="button" class="files__tab" :class="{ 'files__tab--on': index === open }" :aria-pressed="index === open" @click="open = index; $emit('flip')">
          {{ folder.label }} <span>{{ folder.photos.length }}</span>
        </button>
      </li>
    </ul>

    <div class="files__folder">
      <ul v-if="current.photos.length" class="files__prints">
        <li v-for="(photo, index) in current.photos" :key="photo.file" class="files__print" :style="{ '--tilt': `${((index % 3) - 1) * 1.6}deg` }">
          <img :src="`/photos/${photo.file}`" :alt="photo.caption" loading="lazy" />
          <p>{{ photo.caption }}<span v-if="photo.year"> · {{ photo.year }}</span></p>
        </li>
      </ul>
      <p v-else class="files__empty">This folder is empty. Photos are on the way.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
// The office filing cabinet, opened: a drawer of folders, each holding photo prints.
import { photoFolders } from "~/data/photos";

// flip: a different folder was pulled out, so the page can play the sound of paper.
defineEmits<{ (event: "close"): void; (event: "flip"): void }>();

// Start on the first folder that has something in it.
const open = ref(Math.max(0, photoFolders.findIndex((folder) => folder.photos.length)));
const current = computed(() => photoFolders[open.value]);
</script>

<style scoped>
.files {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  border: 6px solid #7d868a;
  background: linear-gradient(180deg, #a9b1b4, #8f989c);
  color: #1c2421;
  cursor: default;
}

.files__bar { display: flex; align-items: center; padding: 10px 16px; font-family: "Geist Mono", ui-monospace, Menlo, monospace; font-size: 0.8rem; }
.files__title { margin: 0; font-weight: 600; }
.files__close { margin-left: auto; width: 34px; height: 34px; border: 0; border-radius: 999px; background: transparent; color: #1c2421; font-size: 1.5rem; line-height: 1; cursor: pointer; }
.files__close:hover { background: rgba(0, 0, 0, 0.12); }

.files__tabs { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; padding: 0 18px; list-style: none; }
.files__tab {
  padding: 8px 16px 10px;
  border: 0;
  border-radius: 8px 8px 0 0;
  background: #cdb37a;
  color: #3d2f12;
  font: 600 0.85rem "Geist Mono", ui-monospace, Menlo, monospace;
  cursor: pointer;
}
.files__tab span { margin-left: 6px; opacity: 0.6; }
.files__tab--on { background: #ead7a4; }

/* The inside of a manila folder. */
.files__folder { flex: 1; min-height: 0; margin: 0 12px 12px; padding: 22px; overflow-y: auto; border-radius: 6px; background: #ead7a4; }
.files__prints { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 22px; margin: 0; padding: 0; list-style: none; }
.files__print { padding: 10px 10px 4px; background: #fdfdfb; box-shadow: 0 6px 14px rgba(0, 0, 0, 0.3); transform: rotate(var(--tilt)); }
.files__print img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
.files__print p { margin: 8px 0 6px; font-family: "Caveat", "Comic Sans MS", cursive; font-size: 1.25rem; text-align: center; }
.files__empty { margin: 40px 0; text-align: center; color: #6b5a2e; font-family: "Geist Mono", ui-monospace, Menlo, monospace; font-size: 0.85rem; }

@media (max-width: 899px) {
  .files { position: static; margin-top: 10px; min-height: 60vh; }
}
</style>
