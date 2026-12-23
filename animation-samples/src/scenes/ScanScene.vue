<template>
  <TresPerspectiveCamera :position="[0, 7.6, 11]" :fov="36" :near="0.1" :far="100" />
  <primitive :object="root" />
</template>

<script setup>
// Sample 3: a scanning tunnelling microscope building an image line by line.
// It draws the STM images listed in public/stm/index.json, one per pass, reading brightness as height.
// With no images it falls back to a generated surface: a hexagonal lattice of atoms with a step edge
// and a few defects. Either way the same heights are used in the shader (to draw the surface) and
// here (to place the tip).
import { onBeforeUnmount, onMounted } from "vue";
import {
  CanvasTexture,
  ConeGeometry,
  DoubleSide,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import { useLoop, useTres } from "@tresjs/core";

const emit = defineEmits(["readout"]);

const SIZE = 10; // width and depth of the scanned square, in scene units
const RELIEF = 0.6; // how tall the tallest features are drawn
const SCAN_SECONDS = 10;
const HOLD_SECONDS = 2.2;
const LATTICE = 86; // sets how many atoms fit across the square (about twelve)
const DEFECTS = 4;

const uniforms = {
  uProgress: { value: 0 },
  uAngle: { value: 0.3 },
  uStep: { value: new Vector2(0.1, 0.5) }, // x: offset of the step edge from centre, y: its direction
  uDefects: { value: Array.from({ length: DEFECTS }, () => new Vector3(0.5, 0.5, 0)) }, // x, y: position; z: depth or height
  uRelief: { value: RELIEF },
  uMap: { value: null }, // the current STM image, as a height map
  uUseMap: { value: 0 }, // 1 while an image is being drawn, 0 for the generated surface
};

// ----- STM images -----
const MAP_SIZE = 256;
const IMAGE_HEIGHT = 1.15; // the brightest pixel of an image is drawn this tall
let images = []; // { label, texture, heights }
let imageIndex = -1;
let current = null;

// Turns one image file into a square grey height map: a texture for the shader and numbers for the tip.
function loadImage(entry) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = MAP_SIZE;
      canvas.height = MAP_SIZE;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      // Centre-crop to a square, and blur slightly so pixel noise does not become spikes.
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const blur = Math.max(1.2, MAP_SIZE / side);
      ctx.filter = `blur(${blur}px)`;
      ctx.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, MAP_SIZE, MAP_SIZE);
      ctx.filter = "none";

      // Brightness becomes height, stretched so the darkest pixel is 0 and the brightest is 1.
      const pixels = ctx.getImageData(0, 0, MAP_SIZE, MAP_SIZE);
      const heights = new Float32Array(MAP_SIZE * MAP_SIZE);
      let low = Infinity;
      let high = -Infinity;
      for (let i = 0; i < heights.length; i += 1) {
        const value = 0.2126 * pixels.data[i * 4] + 0.7152 * pixels.data[i * 4 + 1] + 0.0722 * pixels.data[i * 4 + 2];
        heights[i] = value;
        low = Math.min(low, value);
        high = Math.max(high, value);
      }
      const range = high - low || 1;
      for (let i = 0; i < heights.length; i += 1) {
        heights[i] = (heights[i] - low) / range;
        const grey = Math.round(heights[i] * 255);
        pixels.data[i * 4] = grey;
        pixels.data[i * 4 + 1] = grey;
        pixels.data[i * 4 + 2] = grey;
        pixels.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(pixels, 0, 0);

      const texture = new CanvasTexture(canvas);
      texture.minFilter = LinearFilter;
      texture.magFilter = LinearFilter;
      texture.generateMipmaps = false;
      resolve({ label: entry.label ?? entry.file, texture, heights });
    };
    // A file that fails to load is skipped, and the others still play.
    image.onerror = () => resolve(null);
    image.src = `${import.meta.env.BASE_URL}stm/${entry.file}`;
  });
}

async function loadImages() {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}stm/index.json`);
    if (!response.ok) return;
    const entries = await response.json();
    images = (await Promise.all(entries.map(loadImage))).filter(Boolean);
  } catch {
    images = [];
  }
}

// ----- The surface formula, in JavaScript -----
function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function heightAt(u, v) {
  if (current) {
    // The image's top row is the far edge of the sheet (v = 1), matching how the shader reads it.
    const column = Math.min(MAP_SIZE - 1, Math.max(0, Math.round(u * (MAP_SIZE - 1))));
    const row = Math.min(MAP_SIZE - 1, Math.max(0, Math.round((1 - v) * (MAP_SIZE - 1))));
    return current.heights[row * MAP_SIZE + column] * IMAGE_HEIGHT;
  }
  const angle = uniforms.uAngle.value;
  const cx = (u - 0.5) * LATTICE;
  const cy = (v - 0.5) * LATTICE;
  const x = Math.cos(angle) * cx - Math.sin(angle) * cy;
  const y = Math.sin(angle) * cx + Math.cos(angle) * cy;
  // Three plane waves 120 degrees apart add up to a hexagonal lattice of bumps.
  const lattice = Math.cos(x) + Math.cos(-0.5 * x + 0.8660254 * y) + Math.cos(-0.5 * x - 0.8660254 * y);
  let h = ((lattice + 1.5) / 4.5) * 0.55;

  const step = uniforms.uStep.value;
  const side = (u - 0.5) * Math.cos(step.y) + (v - 0.5) * Math.sin(step.y) - step.x;
  h += 0.45 * smoothstep(-0.012, 0.012, side);

  for (const defect of uniforms.uDefects.value) {
    const d2 = (u - defect.x) ** 2 + (v - defect.y) ** 2;
    h += defect.z * Math.exp(-d2 * 1100);
  }
  return h;
}

// ----- The same formula, in the shader -----
const surfaceGLSL = /* glsl */ `
  uniform float uProgress;
  uniform float uAngle;
  uniform vec2 uStep;
  uniform vec3 uDefects[${DEFECTS}];
  uniform sampler2D uMap;
  uniform float uUseMap;

  float heightAt(vec2 uv) {
    if (uUseMap > 0.5) {
      return texture2D(uMap, uv).r * ${IMAGE_HEIGHT.toFixed(2)};
    }
    vec2 c = (uv - 0.5) * ${LATTICE.toFixed(1)};
    vec2 p = vec2(cos(uAngle) * c.x - sin(uAngle) * c.y, sin(uAngle) * c.x + cos(uAngle) * c.y);
    float lattice = cos(p.x) + cos(-0.5 * p.x + 0.8660254 * p.y) + cos(-0.5 * p.x - 0.8660254 * p.y);
    float h = ((lattice + 1.5) / 4.5) * 0.55;

    float side = dot(uv - 0.5, vec2(cos(uStep.y), sin(uStep.y))) - uStep.x;
    h += 0.45 * smoothstep(-0.012, 0.012, side);

    for (int i = 0; i < ${DEFECTS}; i++) {
      vec2 d = uv - uDefects[i].xy;
      h += uDefects[i].z * exp(-dot(d, d) * 1100.0);
    }
    return h;
  }
`;

const material = new ShaderMaterial({
  uniforms,
  side: DoubleSide,
  vertexShader: /* glsl */ `
    uniform float uRelief;
    varying vec2 vUv;
    ${surfaceGLSL}
    void main() {
      vUv = uv;
      // Only the part already scanned rises out of the flat sheet.
      float scanned = 1.0 - smoothstep(uProgress - 0.006, uProgress, uv.y);
      vec3 p = position;
      p.z += heightAt(uv) * uRelief * scanned;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    ${surfaceGLSL}

    // Dark green in the valleys, bright green on the atoms, near white on the tallest features.
    vec3 palette(float t) {
      vec3 low = vec3(0.016, 0.07, 0.05);
      vec3 mid = vec3(0.05, 0.56, 0.37);
      vec3 high = vec3(0.86, 1.0, 0.93);
      return t < 0.55 ? mix(low, mid, t / 0.55) : mix(mid, high, (t - 0.55) / 0.45);
    }

    void main() {
      float h = heightAt(vUv);
      float scanned = 1.0 - smoothstep(uProgress - 0.004, uProgress, vUv.y);

      // Light from one corner, estimated from the slope, so the relief reads as solid.
      float slope = h - heightAt(vUv + vec2(0.006, 0.006));
      vec3 lit = palette(clamp(h / 1.25, 0.0, 1.0)) * (0.82 + 2.4 * slope);

      // The part not scanned yet: a dark sheet with a faint grid.
      vec2 cell = abs(fract(vUv * 16.0) - 0.5);
      float grid = 1.0 - smoothstep(0.47, 0.5, max(cell.x, cell.y));
      vec3 blank = vec3(0.05, 0.068, 0.062) + vec3(0.03) * (1.0 - grid);

      vec3 colour = mix(blank, lit, scanned);
      // Glow along the line being scanned right now.
      float front = exp(-pow((vUv.y - uProgress) * 110.0, 2.0));
      colour += vec3(0.24, 0.86, 0.59) * front * 0.9;

      gl_FragColor = vec4(colour, 1.0);
      #include <colorspace_fragment>
    }
  `,
});

const root = new Group();

// The plane is built upright, then laid flat. Its "up" (uv.y) then runs away from the viewer.
const sheet = new Mesh(new PlaneGeometry(SIZE, SIZE, 220, 220), material);
sheet.rotation.x = -Math.PI / 2;
sheet.frustumCulled = false;
root.add(sheet);

// The microscope tip: a small cone pointing down at the surface.
const TIP_LENGTH = 0.9;
const tip = new Mesh(new ConeGeometry(0.16, TIP_LENGTH, 20), new MeshBasicMaterial({ color: "#ecf1ed" }));
tip.rotation.x = Math.PI;
root.add(tip);

// ----- A new surface for each pass -----
function newSurface() {
  // With images loaded, each pass draws the next one in the list.
  if (images.length) {
    imageIndex = (imageIndex + 1) % images.length;
    current = images[imageIndex];
    uniforms.uMap.value = current.texture;
    uniforms.uUseMap.value = 1;
    return;
  }
  current = null;
  uniforms.uUseMap.value = 0;
  uniforms.uAngle.value = Math.random() * Math.PI;
  uniforms.uStep.value.set((Math.random() - 0.5) * 0.3, Math.random() * Math.PI);
  uniforms.uDefects.value.forEach((defect, index) => {
    // Two missing atoms (dips) and two extra atoms on top (bumps).
    defect.set(0.12 + Math.random() * 0.76, 0.12 + Math.random() * 0.76, index < 2 ? -0.35 : 0.55);
  });
}
newSurface();

// Images arrive a moment after the scene starts. When they do, restart the scan on the first one.
onMounted(async () => {
  await loadImages();
  if (images.length) {
    progress = 0;
    hold = 0;
    newSurface();
  }
});

let progress = 0;
let hold = 0;
let lastReadout = 0;

const { onBeforeRender } = useLoop();
const { camera: activeCamera } = useTres();

onBeforeRender(({ delta, elapsed }) => {
  // The camera is created a moment after the scene, so the first frames may not have one yet.
  const camera = activeCamera.value;
  const dt = Math.min(delta, 0.05);

  if (progress < 1) {
    progress = Math.min(1, progress + dt / SCAN_SECONDS);
  } else {
    hold += dt;
    if (hold > HOLD_SECONDS) {
      hold = 0;
      progress = 0;
      newSurface();
    }
  }
  uniforms.uProgress.value = progress;

  // The tip sweeps side to side along the current line and rides just above the surface.
  const u = 0.5 + 0.48 * Math.sin(elapsed * 6);
  const height = heightAt(u, progress);
  tip.visible = progress < 1;
  tip.position.set((u - 0.5) * SIZE, height * RELIEF + TIP_LENGTH / 2 + 0.08, -(progress - 0.5) * SIZE);

  if (camera) {
    camera.position.set(Math.sin(elapsed * 0.2) * 1.6, 7.6, 11);
    camera.lookAt(0, 0, 0.6);
  }

  // The numbers under the canvas update ten times a second, which is plenty to read.
  if (elapsed - lastReadout > 0.1) {
    lastReadout = elapsed;
    emit("readout", {
      line: Math.round(progress * 256),
      // Shown from 0 (lowest point) to 1 (highest). An image carries no real height scale.
      height: Math.min(1, height / (current ? IMAGE_HEIGHT : 1.25)).toFixed(2),
      state: progress < 1 ? "scanning" : "scan complete, moving to the next area",
      label: current ? current.label : "Generated surface",
    });
  }
});

onBeforeUnmount(() => {
  images.forEach((image) => image.texture.dispose());
  root.traverse((object) => {
    object.geometry?.dispose?.();
    object.material?.dispose?.();
  });
});
</script>
