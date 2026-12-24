<template>
  <div class="room" :class="`room--${start}`" role="dialog" :aria-label="topic.title">
    <header class="room__bar">
      <p class="room__kicker">Classroom · {{ topic.title }}</p>
      <button type="button" class="room__close" :aria-label="`Close ${topic.title}`" @click="$emit('close')">×</button>
    </header>

    <!-- Teaching: the lecture notes picked up from the podium, a yellow pad with a page per heading. -->
    <div v-if="start === 'teaching'" class="podium">
      <article class="pad pad--cover">
        <p class="pad__label">Lecture notes</p>
        <h2 class="pad__title">{{ topic.title }}</h2>
        <p class="pad__lead">{{ topic.lead }}</p>
      </article>
      <article v-for="(group, index) in topic.groups" :key="group.label" class="pad">
        <p class="pad__label">Page {{ index + 1 }}</p>
        <h3 class="pad__heading">{{ group.label }}</h3>
        <ul class="pad__list">
          <li v-for="item in group.items" :key="item">{{ item }}</li>
        </ul>
      </article>
    </div>

    <!-- Tutoring: sheets of paper spread on the tutoring desk. -->
    <div v-else-if="start === 'tutoring'" class="desk">
      <article class="sheet sheet--cover">
        <p class="sheet__label">Tutoring</p>
        <h2 class="sheet__title">{{ topic.title }}</h2>
        <p class="sheet__lead">{{ topic.lead }}</p>
      </article>
      <article v-for="(group, index) in topic.groups" :key="group.label" class="sheet" :class="`sheet--${index % 3}`">
        <p class="sheet__label">Worksheet {{ index + 1 }}</p>
        <h3 class="sheet__heading">{{ group.label }}</h3>
        <ul class="sheet__list">
          <li v-for="item in group.items" :key="item">{{ item }}</li>
        </ul>
      </article>
    </div>

    <!-- Mentoring: notes pinned to a bulletin board. -->
    <div v-else class="bulletin">
      <article class="note note--title">
        <span class="note__pin" aria-hidden="true" />
        <h2 class="note__title">{{ topic.title }}</h2>
        <p class="note__text">{{ topic.lead }}</p>
      </article>
      <template v-for="group in topic.groups" :key="group.label">
        <article v-for="(item, index) in group.items" :key="item" class="note" :class="`note--${index % 4}`">
          <span class="note__pin" aria-hidden="true" />
          <p class="note__label">{{ group.label }}</p>
          <p class="note__text">{{ item }}</p>
        </article>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
// The classroom's three topics, each shown as the thing it is opened from: teaching as the lecture
// notes from the podium, tutoring as sheets of paper on the desk, and mentoring as notes pinned to a
// bulletin board.
import { classroom, type ClassroomTopic } from "@/data/teaching";

const props = defineProps<{ start: ClassroomTopic }>();
defineEmits<{ (event: "close"): void }>();

const topic = computed(() => classroom[props.start]);
</script>

<style scoped>
.room {
  position: absolute;
  inset: 18px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  cursor: default;
}

.room__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 8px 0 18px;
}

.room__kicker {
  margin: 0;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  opacity: 0.7;
}

.room__close {
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-size: 1.5rem;
  line-height: 1;
  opacity: 0.75;
  cursor: pointer;
}

.room__close:hover {
  background: rgba(127, 127, 127, 0.2);
  opacity: 1;
}

/* ----- Teaching: lecture notes on the podium ----- */
/* The top of the walnut podium in the classroom, seen from where the lecturer stands: dark grained
   wood inside a raised rim, with the ledge along the near edge that stops the notes sliding off. */
.room--teaching {
  border: 10px solid #2e1a0c;
  border-bottom-width: 0;
  background:
    repeating-linear-gradient(90.4deg, rgba(46, 26, 12, 0.5) 0 1px, transparent 1px 6px),
    repeating-linear-gradient(89.3deg, rgba(46, 26, 12, 0.28) 0 3px, transparent 3px 31px),
    repeating-linear-gradient(90.9deg, rgba(255, 220, 170, 0.05) 0 2px, transparent 2px 17px),
    linear-gradient(175deg, #7a4c2c, #6b4226 45%, #55341d);
  box-shadow:
    inset 0 3px 0 rgba(255, 220, 170, 0.14),
    inset 0 22px 30px -18px rgba(0, 0, 0, 0.55);
  color: #f3e6cf;
}

/* The ledge: a strip of the same wood standing proud of the top, lit along its upper edge. */
.room--teaching::after {
  content: "";
  flex: none;
  height: 26px;
  background:
    repeating-linear-gradient(90.4deg, rgba(46, 26, 12, 0.5) 0 1px, transparent 1px 6px),
    linear-gradient(to bottom, #8a5a36, #6b4226 30%, #3d2413);
  border-top: 2px solid rgba(255, 220, 170, 0.35);
  box-shadow: 0 -12px 16px -6px rgba(0, 0, 0, 0.6);
}

.podium {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 22px;
  align-content: start;
  padding: 14px 26px 28px;
  overflow-y: auto;
}

/* A page from a yellow legal pad: a red margin, blue rules, and a strip of binding along the top. */
.pad {
  padding: 30px 20px 22px 44px;
  border-top: 14px solid #6f1d1b;
  background:
    linear-gradient(90deg, transparent 32px, rgba(217, 74, 61, 0.55) 32px 33px, transparent 33px),
    repeating-linear-gradient(to bottom, transparent 0 27px, rgba(47, 111, 176, 0.25) 27px 28px),
    #fbf6c9;
  color: #1c2421;
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.45);
}

.pad__label {
  margin: 0;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.68rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #6f1d1b;
}

.pad__title {
  margin: 6px 0 0;
  font-size: 1.7rem;
  line-height: 1.1;
  color: inherit;
}

.pad__lead {
  margin: 10px 0 0;
  line-height: 28px;
}

.pad__heading {
  margin: 6px 0 0;
  font-family: "Caveat", "Comic Sans MS", cursive;
  font-size: 1.8rem;
  line-height: 1.1;
  color: #1f4d8a;
}

.pad__list {
  margin: 6px 0 0;
  padding-left: 18px;
  font-family: "Caveat", "Comic Sans MS", cursive;
  font-size: 1.45rem;
  line-height: 28px;
}

/* ----- Tutoring: papers on the desk ----- */
/* The oak top of the tutoring table in the classroom, seen from the tutor's chair: pale grained wood
   in planks, a rounded front edge, and a pencil left on it. */
.room--tutoring {
  border: 0;
  background:
    repeating-linear-gradient(90.5deg, rgba(125, 90, 38, 0.32) 0 1px, transparent 1px 7px),
    repeating-linear-gradient(89.4deg, rgba(125, 90, 38, 0.17) 0 3px, transparent 3px 29px),
    repeating-linear-gradient(to bottom, transparent 0 199px, rgba(80, 52, 16, 0.4) 199px 200px),
    linear-gradient(172deg, #d6b26e, #c9a25d 50%, #b68c48);
  box-shadow: inset 0 0 0 2px rgba(80, 52, 16, 0.35);
  color: #2a1d08;
}

/* The front edge of the table top. */
.room--tutoring::after {
  content: "";
  flex: none;
  height: 20px;
  background: linear-gradient(to bottom, #e2c182, #b68c48 35%, #7d5a26);
  box-shadow: 0 -10px 14px -8px rgba(0, 0, 0, 0.4);
}

/* A pencil lying on the table: a yellow barrel with a sharpened point and an eraser. */
.room--tutoring::before {
  content: "";
  position: absolute;
  right: 34px;
  bottom: 40px;
  width: 190px;
  height: 9px;
  border-radius: 2px;
  background: linear-gradient(
    90deg,
    #e58f9a 0 14px,
    #b9bcc0 14px 24px,
    #f0c238 24px 164px,
    #e8cfa0 164px 182px,
    #2b2b2b 182px 190px
  );
  clip-path: polygon(0 0, 164px 0, 100% 50%, 164px 100%, 0 100%);
  box-shadow: 0 5px 6px rgba(0, 0, 0, 0.4);
  transform: rotate(-14deg);
  pointer-events: none;
}

.room--tutoring .sheet {
  position: relative;
}

.desk {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 22px;
  align-content: start;
  padding: 14px 26px 28px;
  overflow-y: auto;
}

/* A sheet of ruled paper, each lying at a slightly different angle. */
.sheet {
  padding: 18px 20px 22px 34px;
  background:
    linear-gradient(90deg, transparent 22px, rgba(217, 74, 61, 0.45) 22px 23px, transparent 23px),
    repeating-linear-gradient(to bottom, transparent 0 27px, rgba(47, 111, 176, 0.22) 27px 28px),
    #fdfdf8;
  color: #1c2421;
  box-shadow: 0 10px 22px rgba(0, 0, 0, 0.35);
  transform: rotate(-1.2deg);
}

.sheet--1 { transform: rotate(1.4deg); }
.sheet--2 { transform: rotate(-0.5deg); }
.sheet--cover { transform: rotate(0.6deg); }

.sheet__label {
  margin: 0;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.68rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #0b7a53;
}

.sheet__title {
  margin: 6px 0 0;
  font-size: 1.7rem;
  line-height: 1.1;
  color: inherit;
}

.sheet__lead {
  margin: 10px 0 0;
  line-height: 28px;
}

.sheet__heading {
  margin: 6px 0 0;
  font-family: "Caveat", "Comic Sans MS", cursive;
  font-size: 1.8rem;
  line-height: 1.1;
  color: #1f4d8a;
}

.sheet__list {
  margin: 6px 0 0;
  padding-left: 18px;
  font-family: "Caveat", "Comic Sans MS", cursive;
  font-size: 1.45rem;
  line-height: 28px;
}

/* ----- Mentoring: the bulletin board ----- */
.room--mentoring {
  border: 10px solid #b08a5c;
  background:
    radial-gradient(circle at 20% 30%, rgba(0, 0, 0, 0.08) 0 2px, transparent 3px) 0 0 / 22px 22px,
    radial-gradient(circle at 70% 60%, rgba(255, 255, 255, 0.07) 0 2px, transparent 3px) 0 0 / 28px 28px,
    #9c7850;
  color: #1c2421;
}

.room--mentoring .room__kicker,
.room--mentoring .room__close {
  color: #2a1d08;
}

.bulletin {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 22px;
  align-content: start;
  padding: 16px 26px 28px;
  overflow-y: auto;
}

.note {
  position: relative;
  padding: 24px 18px 18px;
  background: #fff3a8;
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.32);
  transform: rotate(-1.5deg);
}

.note--1 { background: #bfe6ff; transform: rotate(1.2deg); }
.note--2 { background: #ffd0c2; transform: rotate(-0.6deg); }
.note--3 { background: #c8f2d8; transform: rotate(1.8deg); }
.note--title { background: #fdfdf8; transform: rotate(0.5deg); }

.note__pin {
  position: absolute;
  top: 8px;
  left: 50%;
  width: 14px;
  height: 14px;
  margin-left: -7px;
  border-radius: 999px;
  background: radial-gradient(circle at 35% 30%, #ff8a7a, #c0392b);
  box-shadow: 0 2px 3px rgba(0, 0, 0, 0.4);
}

.note__title {
  margin: 0;
  font-size: 1.6rem;
  line-height: 1.1;
  color: inherit;
}

.note__label {
  margin: 0 0 4px;
  font-family: "Geist Mono", ui-monospace, Menlo, monospace;
  font-size: 0.66rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(28, 36, 33, 0.65);
}

.note__text {
  margin: 6px 0 0;
  font-family: "Caveat", "Comic Sans MS", cursive;
  font-size: 1.5rem;
  line-height: 1.2;
}

.note__label + .note__text {
  margin-top: 0;
}

@media (max-width: 899px) {
  .room {
    position: static;
    margin-top: 10px;
  }

  .podium,
  .desk,
  .bulletin {
    padding: 12px 16px 22px;
  }
}
</style>
