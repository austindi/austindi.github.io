<template>
  <TresPerspectiveCamera :position="[0, -25, 12]" :look-at="[0, 7, 0]" :fov="34" :near="0.1" :far="200" />
  <primitive :object="group" />
</template>

<script setup lang="ts">
// The 3D scene itself: a kagome lattice of atoms and bonds with a slow wave moving through it,
// the way a scanning tunnelling microscope image maps height across a surface.
// All motion runs in the shaders. Each frame only updates a few numbers.
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  LineSegments,
  NormalBlending,
  Plane,
  Points,
  Raycaster,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import { useLoop, useTres } from "@tresjs/core";

const props = defineProps<{
  // False while the hero is scrolled out of view: the scene then stops redrawing.
  active: boolean;
  // False for visitors who asked for reduced motion: one still frame is drawn.
  animate: boolean;
  baseColor: string;
  accentColor: string;
  // Dark backgrounds get glowing atoms, light backgrounds get plain ink.
  dark: boolean;
  // Pointer position over the canvas, each axis from -1 to 1. Null when the pointer is elsewhere.
  pointer: { x: number; y: number } | null;
}>();

// ----- Lattice geometry -----
// Kagome lattice: a triangular grid of cells with three atoms each. Cell vectors a1 and a2, bond length 1.
const A1 = [2, 0];
const A2 = [1, Math.sqrt(3)];
const BASIS = [
  [0, 0],
  [1, 0],
  [0.5, Math.sqrt(3) / 2],
];
// Bonds from each cell, as [atom, atom, cell offset of the second atom along a1, along a2].
const BONDS = [
  [0, 1, 0, 0],
  [0, 2, 0, 0],
  [1, 2, 0, 0],
  [1, 0, 1, 0],
  [2, 0, 0, 1],
  [2, 1, -1, 1],
];
const X_LIMIT = 62;
const Y_MIN = -17;
const Y_MAX = 62;

const atoms: number[] = [];
const bonds: number[] = [];
const site = (i: number, j: number, b: number) => [
  i * A1[0] + j * A2[0] + BASIS[b][0],
  i * A1[1] + j * A2[1] + BASIS[b][1],
];
const inBounds = (p: number[]) => Math.abs(p[0]) <= X_LIMIT && p[1] >= Y_MIN && p[1] <= Y_MAX;

for (let j = -11; j <= 37; j += 1) {
  for (let i = -52; i <= 38; i += 1) {
    for (let b = 0; b < 3; b += 1) {
      const p = site(i, j, b);
      if (inBounds(p)) atoms.push(p[0], p[1], 0);
    }
    for (const [from, to, di, dj] of BONDS) {
      const p = site(i, j, from);
      const q = site(i + di, j + dj, to);
      if (inBounds(p) && inBounds(q)) bonds.push(p[0], p[1], 0, q[0], q[1], 0);
    }
  }
}

// ----- Shaders -----
const uniforms = {
  uTime: { value: 0 },
  uPointer: { value: new Vector2(0, 1000) },
  uPointerStrength: { value: 0 },
  uPixelRatio: { value: 1 },
  uBase: { value: new Color(props.baseColor) },
  uAccent: { value: new Color(props.accentColor) },
  uOpacity: { value: 1 },
};

// Height of the surface at a point: two slow crossing waves plus a bump under the pointer.
const surface = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uPointerStrength;
  varying float vHeight;
  varying float vFade;

  float heightAt(vec2 p) {
    float h = 0.8 * sin(p.x * 0.27 + uTime * 0.7) * cos(p.y * 0.23 - uTime * 0.5);
    h += 0.4 * sin((p.x + p.y) * 0.15 + uTime * 0.35);
    float d = distance(p, uPointer);
    h += uPointerStrength * 2.0 * exp(-d * d * 0.06) * (0.75 + 0.25 * cos(d * 1.6 - uTime * 3.0));
    return h;
  }

  vec4 place(vec3 p) {
    vHeight = heightAt(p.xy);
    vec4 mv = modelViewMatrix * vec4(p.xy, p.z + vHeight, 1.0);
    // Fade out toward the horizon so the lattice has no hard far edge.
    vFade = smoothstep(82.0, 24.0, -mv.z);
    return mv;
  }
`;

const colour = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uAccent;
  uniform float uOpacity;
  varying float vHeight;
  varying float vFade;

  vec3 tint() {
    return mix(uBase, uAccent, smoothstep(0.3, 1.1, vHeight));
  }
`;

const atomMaterial = new ShaderMaterial({
  uniforms,
  transparent: true,
  depthWrite: false,
  vertexShader: /* glsl */ `
    uniform float uPixelRatio;
    ${surface}
    void main() {
      vec4 mv = place(position);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = 105.0 * uPixelRatio * (1.0 + 0.7 * max(vHeight, 0.0)) / -mv.z;
    }
  `,
  fragmentShader: /* glsl */ `
    ${colour}
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float disc = 1.0 - smoothstep(0.34, 0.5, d);
      float lift = smoothstep(0.3, 1.1, vHeight);
      gl_FragColor = vec4(tint(), disc * vFade * uOpacity * (0.6 + 0.4 * lift));
      #include <colorspace_fragment>
    }
  `,
});

const bondMaterial = new ShaderMaterial({
  uniforms,
  transparent: true,
  depthWrite: false,
  vertexShader: /* glsl */ `
    ${surface}
    void main() {
      gl_Position = projectionMatrix * place(position);
    }
  `,
  fragmentShader: /* glsl */ `
    ${colour}
    void main() {
      float lift = smoothstep(0.3, 1.1, vHeight);
      gl_FragColor = vec4(tint(), vFade * uOpacity * (0.3 + 0.45 * lift));
      #include <colorspace_fragment>
    }
  `,
});

const atomGeometry = new BufferGeometry();
atomGeometry.setAttribute("position", new Float32BufferAttribute(atoms, 3));
const bondGeometry = new BufferGeometry();
bondGeometry.setAttribute("position", new Float32BufferAttribute(bonds, 3));

const points = new Points(atomGeometry, atomMaterial);
const lines = new LineSegments(bondGeometry, bondMaterial);
// The shaders move atoms outside the flat geometry's bounds, so never cull them.
points.frustumCulled = false;
lines.frustumCulled = false;

const group = new Group();
group.add(lines, points);

function applyTheme() {
  uniforms.uBase.value.set(props.baseColor);
  uniforms.uAccent.value.set(props.accentColor);
  const blending = props.dark ? AdditiveBlending : NormalBlending;
  atomMaterial.blending = blending;
  bondMaterial.blending = blending;
  atomMaterial.needsUpdate = true;
  bondMaterial.needsUpdate = true;
}
applyTheme();

// ----- Animation -----
const { camera, renderer, invalidate } = useTres();
// Without this the closed view stays in memory. See the composable for why.
useReleaseScene();
const { onBeforeRender } = useLoop();

const raycaster = new Raycaster();
const latticePlane = new Plane(new Vector3(0, 0, 1), 0);
const hit = new Vector3();
const hitOnPlane = new Vector2();
const ndc = new Vector2();
let time = 0;
let lastTick = 0;
let frame = 0;

// Atom size follows the canvas height, so the lattice looks the same at any window size.
onBeforeRender(() => {
  const gl = renderer.instance;
  if (gl) uniforms.uPixelRatio.value = gl.getPixelRatio() * (gl.domElement.clientHeight / 600);
});

// The canvas only redraws when asked ("on-demand"), so this loop is what drives the animation.
// It runs only while the hero is on screen and motion is allowed, and otherwise costs nothing.
function tick(now: number) {
  frame = requestAnimationFrame(tick);

  // Cap the step so a background tab coming back does not jump the wave forward.
  const step = Math.min((now - lastTick) / 1000, 0.05);
  lastTick = now;
  time += step;
  uniforms.uTime.value = time;

  // Find where the pointer sits on the lattice plane and ease the bump in or out.
  const cam = camera.value;
  let target = 0;
  if (props.pointer && cam) {
    ndc.set(props.pointer.x, props.pointer.y);
    raycaster.setFromCamera(ndc, cam);
    if (raycaster.ray.intersectPlane(latticePlane, hit)) {
      hitOnPlane.set(hit.x, hit.y);
      uniforms.uPointer.value.lerp(hitOnPlane, uniforms.uPointerStrength.value < 0.02 ? 1 : 0.18);
      target = 1;
    }
  }
  uniforms.uPointerStrength.value += (target - uniforms.uPointerStrength.value) * Math.min(1, step * 4);

  invalidate();
}

function syncLoop() {
  const shouldRun = props.active && props.animate;
  if (shouldRun && !frame) {
    lastTick = performance.now();
    frame = requestAnimationFrame(tick);
  } else if (!shouldRun && frame) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
}

onMounted(syncLoop);

// Redraw once when something changes while the scene is not animating.
watch(
  () => [props.baseColor, props.accentColor, props.dark],
  () => {
    applyTheme();
    invalidate();
  }
);
watch(
  () => [props.active, props.animate],
  () => {
    syncLoop();
    invalidate();
  }
);

onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame);
  atomGeometry.dispose();
  bondGeometry.dispose();
  atomMaterial.dispose();
  bondMaterial.dispose();
});
</script>
