<template>
  <div ref="root" class="hero-lattice" aria-hidden="true">
    <TresCanvas
      v-if="supported"
      render-mode="on-demand"
      :alpha="true"
      :clear-alpha="0"
      :antialias="true"
      :dpr="[1, 2]"
      power-preference="low-power"
    >
      <HeroLatticeScene
        :active="visible"
        :animate="!reducedMotion"
        :base-color="baseColor"
        :accent-color="accentColor"
        :dark="dark"
        :pointer="pointer"
      />
    </TresCanvas>
  </div>
</template>

<script setup lang="ts">
// Animated lattice behind the home page hero. This wrapper decides whether and when the 3D scene runs:
// - no WebGL: nothing is drawn and the page keeps its plain dot grid;
// - hero scrolled out of view: the scene stops redrawing;
// - visitor prefers reduced motion: a single still frame.
import { TresCanvas } from "@tresjs/core";

const root = ref<HTMLElement | null>(null);
const supported = ref(false);
const visible = ref(true);
const reducedMotion = ref(false);
const dark = ref(false);
const baseColor = ref("#55605a");
const accentColor = ref("#0b7a53");
const pointer = ref<{ x: number; y: number } | null>(null);

let viewObserver: IntersectionObserver | null = null;
let themeObserver: MutationObserver | null = null;
let motionQuery: MediaQueryList | null = null;
let schemeQuery: MediaQueryList | null = null;

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

// The lattice takes its colours from the same CSS variables as the rest of the page.
function readTheme() {
  const styles = getComputedStyle(document.documentElement);
  baseColor.value = styles.getPropertyValue("--muted").trim() || baseColor.value;
  accentColor.value = styles.getPropertyValue("--accent").trim() || accentColor.value;
  dark.value = styles.colorScheme.includes("dark");
}

function readMotion() {
  reducedMotion.value = Boolean(motionQuery?.matches);
}

function onPointerMove(event: PointerEvent) {
  const box = root.value?.getBoundingClientRect();
  if (!box || event.pointerType === "touch") return;
  const x = ((event.clientX - box.left) / box.width) * 2 - 1;
  const y = -(((event.clientY - box.top) / box.height) * 2 - 1);
  pointer.value = Math.abs(x) <= 1 && Math.abs(y) <= 1 ? { x, y } : null;
}

onMounted(() => {
  supported.value = hasWebGL();
  if (!supported.value) return;

  readTheme();
  themeObserver = new MutationObserver(readTheme);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  schemeQuery = window.matchMedia("(prefers-color-scheme: dark)");
  schemeQuery.addEventListener("change", readTheme);

  motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  motionQuery.addEventListener("change", readMotion);
  readMotion();

  if (root.value) {
    viewObserver = new IntersectionObserver(([entry]) => {
      visible.value = entry.isIntersecting;
    });
    viewObserver.observe(root.value);
  }

  window.addEventListener("pointermove", onPointerMove, { passive: true });
});

onBeforeUnmount(() => {
  viewObserver?.disconnect();
  themeObserver?.disconnect();
  schemeQuery?.removeEventListener("change", readTheme);
  motionQuery?.removeEventListener("change", readMotion);
  window.removeEventListener("pointermove", onPointerMove);
});
</script>

<style scoped>
.hero-lattice {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  /* Strongest on the right, clear of the headline, and faded out at the bottom edge. */
  mask-image:
    linear-gradient(90deg, transparent 42%, #000 74%),
    linear-gradient(180deg, #000 58%, transparent 86%);
  mask-composite: intersect;
  -webkit-mask-image:
    linear-gradient(90deg, transparent 42%, #000 74%),
    linear-gradient(180deg, #000 58%, transparent 86%);
  -webkit-mask-composite: source-in;
}

@media (max-width: 960px) {
  .hero-lattice {
    opacity: 0.55;
    mask-image: linear-gradient(180deg, #000 55%, transparent);
    -webkit-mask-image: linear-gradient(180deg, #000 55%, transparent);
  }
}
</style>
