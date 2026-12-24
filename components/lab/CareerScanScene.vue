<template>
  <TresPerspectiveCamera :position="[0, 8, 10.5]" :fov="38" :near="0.1" :far="100" />
  <primitive :object="root" />
</template>

<script setup>
// Sample 5: an STM tip that scans a surface and reveals the career.
// The surface starts unscanned. Each career stop is a molecule on it: a centre atom with one ligand
// for each thing learned there. The first click starts the tip scanning the whole surface, line by
// line. After that, picking a molecule moves the camera in on it, and picking a ligand moves the tip
// onto it and tells the page which lesson to show. The page can also zoom the view in and out.
import { onBeforeUnmount } from "vue";
import {
  AdditiveBlending,
  BufferAttribute,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DataUtils,
  DoubleSide,
  Group,
  HalfFloatType,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  Plane,
  PlaneGeometry,
  Raycaster,
  RedFormat,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { useLoop, useTres } from "@tresjs/core";
import { buildLayout, PICTURE_SIZE } from "@/data/careerPictures.js";

const props = defineProps({
  // [{ name, ligands: [short labels] }] — one entry per career stop, at most six.
  stops: { type: Array, required: true },
  // Shared with the page, which sets one of these and the scene clears it:
  //   click:  { x, y }   a click on the canvas, each axis from -1 to 1
  //   stop:   index      go to (and scan, if needed) this stop; -1 returns to the whole surface
  //   ligand: index      go to this ligand of the stop in focus
  //   start:  true       start scanning the whole surface
  // The page also sets these and leaves them set:
  //   hover:   { x, y } | null   where the pointer is over the canvas
  //   top:     true              look straight down on the surface
  //   paused:  true              the canvas is off screen, so nothing needs to move
  //   reduced: true              the visitor asked for less motion, so the scan is shown finished
  //   active:  [true, ...]       which stops the chosen tip picks out; the rest stay flat
  //   tipColour: "#rrggbb"       the colour of the chosen tip
  // And the scene writes control.readout = { x, y, z, state } every frame for the page to display.
  // The page also keeps control.zoom here: 1 is the normal view, larger is closer.
  control: { type: Object, required: true },
  // Which finished picture the stops add up to: "grid", "initials", "corral" or "map".
  layout: { type: String, default: "grid" },
});

const emit = defineEmits(["start", "focus", "scanned", "ligand"]);

const SIZE = 10; // width and depth of the surface, in scene units
const RELIEF = 0.75; // how tall the features are drawn
const activeKey = () => (props.control.active ?? []).join();
let builtFor = activeKey(); // the tip choice the picture was last drawn for
const layout = buildLayout(props.layout, props.control.active);
const PATCH = layout.patch; // half the width of one scanned patch, as a fraction of the surface
const RING = layout.ring; // distance from a molecule's centre to its ligands
// Smaller molecules get sharper atoms, so their ligands stay separate.
const ATOM_SHARPNESS = 2000 * (0.082 / RING) ** 2;
const LIGAND_SHARPNESS = 3200 * (0.082 / RING) ** 2;
const SCAN_SECONDS = 8; // how long the tip takes to scan the whole surface
const TRAVEL_SPEED = 0.28; // how fast the tip crosses the surface, in surface-widths per second
const LIGAND_SPEED = 0.09; // the slower pace for the short hop from one ligand to the next
const SWEEP_RATE = 3; // how quickly the tip swings side to side while scanning
const LATTICE = 150; // sets how fine the background atoms are
const MAX_STOPS = 6;
const MAX_LIGANDS = 6;

// Where each stop sits (0 to 1 across, 0 to 1 from near edge to far edge), in career order.
const SPOTS = layout.spots;

// The finished picture, as a texture the shader reads heights from. With no picture it is one flat pixel.
const picture = layout.picture;
const pictureSize = picture ? PICTURE_SIZE : 1;
const pictureData = new Uint16Array(pictureSize * pictureSize);
if (picture) for (let i = 0; i < picture.length; i += 1) pictureData[i] = DataUtils.toHalfFloat(picture[i]);
const pictureTexture = new DataTexture(pictureData, pictureSize, pictureSize, RedFormat, HalfFloatType);
pictureTexture.magFilter = LinearFilter;
pictureTexture.minFilter = LinearFilter;
pictureTexture.needsUpdate = true;

// Draws the picture again for a different tip, since the lines in it depend on which stops are shown.
function redrawPicture() {
  builtFor = activeKey();
  if (!picture) return;
  picture.set(buildLayout(props.layout, props.control.active).picture);
  for (let i = 0; i < picture.length; i += 1) pictureData[i] = DataUtils.toHalfFloat(picture[i]);
  pictureTexture.needsUpdate = true;
}

// The same picture read from JavaScript, blending the four nearest pixels as the texture does.
function pictureAt(u, v) {
  if (!picture) return 0;
  const x = Math.min(PICTURE_SIZE - 1, Math.max(0, u * PICTURE_SIZE - 0.5));
  const y = Math.min(PICTURE_SIZE - 1, Math.max(0, v * PICTURE_SIZE - 0.5));
  const i = Math.min(PICTURE_SIZE - 2, Math.floor(x));
  const j = Math.min(PICTURE_SIZE - 2, Math.floor(y));
  const fx = x - i;
  const fy = y - j;
  const at = (ii, jj) => picture[jj * PICTURE_SIZE + ii];
  return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy;
}

const count = Math.min(props.stops.length, MAX_STOPS);
// Each site: x, y, scan progress (0 to 1), and its number of ligands.
const sites = Array.from({ length: MAX_STOPS }, (_, index) =>
  index < count
    ? new Vector4(SPOTS[index][0], SPOTS[index][1], 0, Math.min(MAX_LIGANDS, props.stops[index].ligands.length))
    : new Vector4(-9, -9, 0, 0)
);

// Where ligand k of a site sits. The shader repeats this formula, so the two must stay the same.
function ligandSpot(site, k) {
  const angle = (k / site.w) * Math.PI * 2 + site.w * 0.9;
  return new Vector2(site.x + Math.cos(angle) * RING, site.y + Math.sin(angle) * RING);
}

const uniforms = {
  uSites: { value: sites },
  uPicture: { value: pictureTexture },
  uFocus: { value: -1 }, // the stop whose card is open
  uLigand: { value: new Vector3(0, 0, 0) }, // x, y: the ligand picked; z: 1 while one is picked
  uScan: { value: 0 }, // how far the scan has got, from 0 (near edge) to 1 (far edge)
  uAll: { value: 0 }, // rises from 0 to 1 once the scan is finished
  uActive: { value: Array.from({ length: MAX_STOPS }, () => 1) }, // 1 for a stop the tip picks out, 0 for one left flat
  uTipColour: { value: new Color("#ff3d81") },
  uTip: { value: new Vector3(0.5, 0.5, 0) }, // x, y: where the tip is; z: how strongly it lights the surface
  uTime: { value: 0 },
  uRelief: { value: RELIEF },
};

// ----- The surface, in JavaScript (used to place the tip) -----
const bump = (u, v, x, y, height, sharpness) => height * Math.exp(-((u - x) ** 2 + (v - y) ** 2) * sharpness);

// The fine background texture. "kagome" is the triangular lattice with every fourth atom missing,
// the pattern of the networks in the Ph.D. work.
const triangular = (x, y) => Math.cos(x) + Math.cos(-0.5 * x + 0.8660254 * y) + Math.cos(-0.5 * x - 0.8660254 * y);
function latticeAt(u, v) {
  if (layout.lattice === "none") return 0;
  const x = (u - 0.5) * LATTICE;
  const y = (v - 0.5) * LATTICE;
  if (layout.lattice === "kagome") {
    const k = Math.min(1, Math.max(0, (triangular(x * 1.4, y * 1.4) - triangular(x * 0.7, y * 0.7)) / 4));
    return k * k * 0.07;
  }
  return ((triangular(x, y) + 1.5) / 4.5) * 0.12;
}

function heightAt(u, v) {
  let h = latticeAt(u, v) + pictureAt(u, v);
  for (let i = 0; i < count; i += 1) {
    const site = sites[i];
    const shown = uniforms.uActive.value[i];
    h += bump(u, v, site.x, site.y, shown, ATOM_SHARPNESS);
    for (let k = 0; k < site.w; k += 1) {
      const spot = ligandSpot(site, k);
      h += bump(u, v, spot.x, spot.y, 0.66 * shown, LIGAND_SHARPNESS);
    }
  }
  return h;
}

// How much of the surface at a point has been scanned so far, from 0 to 1.
function revealedAt(u, v) {
  let revealed = uniforms.uAll.value;
  if (v < uniforms.uScan.value * 1.02) revealed = 1;
  for (let i = 0; i < count; i += 1) {
    const site = sites[i];
    const lx = (u - site.x) / PATCH;
    const ly = (v - site.y) / PATCH;
    if (Math.max(Math.abs(lx), Math.abs(ly)) <= 1 && ly * 0.5 + 0.5 < site.z * 1.03) revealed = 1;
  }
  return revealed;
}

// ----- The same surface, in the shader -----
const surfaceGLSL = /* glsl */ `
  uniform vec4 uSites[${MAX_STOPS}];
  uniform float uAll;
  uniform float uScan;
  uniform float uActive[${MAX_STOPS}];
  uniform sampler2D uPicture;

  float triangular(vec2 p) {
    return cos(p.x) + cos(-0.5 * p.x + 0.8660254 * p.y) + cos(-0.5 * p.x - 0.8660254 * p.y);
  }

  float latticeAt(vec2 uv) {
    vec2 p = (uv - 0.5) * ${LATTICE.toFixed(1)};
    ${
      layout.lattice === "none"
        ? "return 0.0;"
        : layout.lattice === "kagome"
          ? "float k = clamp((triangular(p * 1.4) - triangular(p * 0.7)) / 4.0, 0.0, 1.0); return k * k * 0.07;"
          : "return ((triangular(p) + 1.5) / 4.5) * 0.12;"
    }
  }

  float heightAt(vec2 uv) {
    float h = latticeAt(uv) + texture2D(uPicture, uv).r;
    for (int i = 0; i < ${MAX_STOPS}; i++) {
      vec4 site = uSites[i];
      vec2 c = uv - site.xy;
      // A stop the chosen tip does not pick out has no molecule: its patch of surface stays flat.
      float shown = uActive[i];
      h += shown * exp(-dot(c, c) * ${ATOM_SHARPNESS.toFixed(1)});
      for (int k = 0; k < ${MAX_LIGANDS}; k++) {
        if (float(k) >= site.w) break;
        float angle = float(k) / site.w * 6.2831853 + site.w * 0.9;
        vec2 d = uv - (site.xy + vec2(cos(angle), sin(angle)) * ${RING.toFixed(3)});
        h += shown * 0.66 * exp(-dot(d, d) * ${LIGAND_SHARPNESS.toFixed(1)});
      }
    }
    return h;
  }

  // Position inside patch i: x and y from -1 to 1, and z = 1 when the point is inside the patch.
  vec3 patchAt(vec2 uv, int i) {
    vec2 l = (uv - uSites[i].xy) / ${PATCH.toFixed(3)};
    return vec3(l, step(max(abs(l.x), abs(l.y)), 1.0));
  }

  float revealedAt(vec2 uv) {
    float line = uScan * 1.02;
    float revealed = max(uAll, 1.0 - smoothstep(line - 0.02, line, uv.y));
    for (int i = 0; i < ${MAX_STOPS}; i++) {
      vec3 l = patchAt(uv, i);
      float progress = uSites[i].z * 1.03;
      revealed = max(revealed, l.z * (1.0 - smoothstep(progress - 0.03, progress, l.y * 0.5 + 0.5)));
    }
    return revealed;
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
      vec3 p = position;
      p.z += heightAt(uv) * uRelief * revealedAt(uv);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uFocus;
    uniform vec3 uLigand;
    uniform vec3 uTip;
    uniform vec3 uTipColour;
    uniform float uTime;
    varying vec2 vUv;
    ${surfaceGLSL}

    // The copper look of a published STM image: dark umber in the valleys, warm amber on the atoms,
    // bright cream on the tallest features.
    vec3 palette(float t) {
      vec3 low = vec3(0.045, 0.02, 0.008);
      vec3 mid = vec3(0.62, 0.3, 0.07);
      vec3 high = vec3(1.0, 0.93, 0.76);
      return t < 0.5 ? mix(low, mid, t / 0.5) : mix(mid, high, (t - 0.5) / 0.5);
    }

    void main() {
      float h = heightAt(vUv);
      float revealed = revealedAt(vUv);

      // Light from one corner, estimated from the slope, so the relief reads as solid.
      float slope = h - heightAt(vUv + vec2(0.004, 0.004));
      vec3 lit = palette(clamp(h / 1.0, 0.0, 1.0)) * (0.85 + 2.6 * slope);

      // Contour lines at even heights, like a map. They are left off the fine background atoms,
      // which would otherwise each get a ring of their own.
      float level = h * 8.0;
      float contour = 1.0 - clamp(abs(fract(level - 0.5) - 0.5) / fwidth(level), 0.0, 1.0);
      lit *= 1.0 - 0.4 * contour * smoothstep(0.16, 0.24, h);

      // The part not scanned yet: a dark sheet with a faint grid.
      vec2 cell = abs(fract(vUv * 20.0) - 0.5);
      float grid = 1.0 - smoothstep(0.47, 0.5, max(cell.x, cell.y));
      vec3 blank = vec3(0.05, 0.068, 0.062) + vec3(0.028) * (1.0 - grid);

      vec3 accent = vec3(0.24, 0.86, 0.59);
      vec3 colour = mix(blank, lit, revealed);

      // The ligand that was picked glows green, which stands out against the copper.
      vec2 toLigand = vUv - uLigand.xy;
      float picked = exp(-dot(toLigand, toLigand) * ${LIGAND_SHARPNESS.toFixed(1)}) * uLigand.z;
      colour = mix(colour, accent * (0.9 + 2.6 * slope), clamp(picked * 1.6, 0.0, 1.0) * revealed);

      // While the surface is being scanned: a glowing line at the row the tip is on.
      float sweeping = step(0.0005, uScan) * (1.0 - step(0.9995, uScan));
      colour += accent * sweeping * exp(-pow((vUv.y - uScan) * 110.0, 2.0));

      for (int i = 0; i < ${MAX_STOPS}; i++) {
        vec3 l = patchAt(vUv, i);
        float progress = uSites[i].z;
        float distanceToSite = distance(vUv, uSites[i].xy);

        // An unscanned stop is marked by a ring that pulses, so it reads as something to click.
        float pulse = 0.5 + 0.5 * sin(uTime * 2.4 + float(i));
        float ring = smoothstep(0.012, 0.0, abs(distanceToSite - (${(RING * 0.73).toFixed(3)} + 0.014 * pulse)));
        colour += accent * ring * (0.35 + 0.45 * pulse) * (1.0 - step(0.001, progress)) * (1.0 - uAll) * uActive[i];

        // While a patch is being scanned: a glowing line at the row the tip is on.
        float scanning = step(0.001, progress) * (1.0 - step(0.999, progress));
        colour += accent * l.z * scanning * exp(-pow((l.y * 0.5 + 0.5 - progress) * 45.0, 2.0));

        // The patch whose card is open gets an outline.
        float edge = smoothstep(0.95, 0.985, max(abs(l.x), abs(l.y))) * l.z;
        colour += accent * edge * 0.7 * (1.0 - step(0.5, abs(uFocus - float(i))));
      }

      // The tunnelling glow on the surface right under the tip.
      vec2 toTip = vUv - uTip.xy;
      colour += uTipColour * exp(-dot(toTip, toTip) * 1500.0) * uTip.z;

      gl_FragColor = vec4(colour, 1.0);
      #include <colorspace_fragment>
    }
  `,
});

const root = new Group();

// The plane is built upright, then laid flat. Its "up" (uv.y) then runs away from the viewer.
const sheet = new Mesh(new PlaneGeometry(SIZE, SIZE, 340, 340), material);
sheet.rotation.x = -Math.PI / 2;
sheet.frustumCulled = false;
root.add(sheet);

// Converts a spot on the surface (0 to 1 each way) and a height into a position in the scene.
const toScene = (u, v, y) => new Vector3((u - 0.5) * SIZE, y, -(v - 0.5) * SIZE);

// ----- Text labels -----
// Every label sits on a dark pill, so it stays readable over bright atoms.
function makeLabel(text, colour, fontSize, width) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.font = `500 ${fontSize}px 'Geist Mono', ui-monospace, Menlo, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const pill = Math.min(508, ctx.measureText(text.toUpperCase()).width + 44);
  ctx.fillStyle = "rgba(8, 11, 10, 0.8)";
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(256 - pill / 2, 12, pill, 72, 36);
  else ctx.rect(256 - pill / 2, 12, pill, 72);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.fillText(text.toUpperCase(), 256, 50);
  const sprite = new Sprite(
    new SpriteMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false, depthTest: false })
  );
  sprite.scale.set(width, (width * 96) / 512, 1);
  return sprite;
}

// Each stop carries a small numbered marker, matching the numbered buttons on the page.
function makeBadge(number) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(8, 11, 10, 0.85)";
  ctx.strokeStyle = "#3ddc97";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = "600 64px 'Geist Mono', ui-monospace, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ecf1ed";
  ctx.fillText(String(number), 64, 68);
  const sprite = new Sprite(
    new SpriteMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false, depthTest: false })
  );
  sprite.scale.set(0.46, 0.46, 1);
  return sprite;
}
const badges = props.stops.slice(0, count).map((stop, index) => {
  const badge = makeBadge(index + 1);
  // Just behind the molecule and low, so it is clear which one the number belongs to.
  badge.position.copy(toScene(sites[index].x, sites[index].y + RING + 0.04, 0.45));
  badge.material.opacity = 0.6;
  root.add(badge);
  return badge;
});

// The stop's full name only shows while the pointer is over its molecule.
const stopLabels = props.stops.slice(0, count).map((stop, index) => {
  const label = makeLabel(stop.name, "#ecf1ed", 34, RING < 0.08 ? 2.5 : 3.2);
  label.position.copy(toScene(sites[index].x, sites[index].y + RING + 0.04, 1.05));
  label.material.opacity = 0;
  label.renderOrder = 2;
  root.add(label);
  return label;
});

// Each ligand's short tag sits just outside it. Tags only show for the stop in focus.
const ligandLabels = props.stops.slice(0, count).map((stop, index) =>
  stop.ligands.slice(0, sites[index].w).map((text, k) => {
    const site = sites[index];
    const spot = ligandSpot(site, k);
    // Push the tag outward from the centre so it does not sit on top of the molecule.
    const outward = new Vector2(spot.x - site.x, spot.y - site.y).multiplyScalar(0.7);
    const label = makeLabel(text, "#3ddc97", 30, 1.9);
    label.position.copy(toScene(spot.x + outward.x, spot.y + outward.y, 0.95));
    label.material.opacity = 0;
    root.add(label);
    return label;
  })
);

// Extra names that belong to the finished picture (the cities on the map). They fade in with it.
const noteLabels = layout.notes.map((note) => {
  const label = makeLabel(note.text, "#ecf1ed", 34, 2.8);
  label.position.copy(toScene(note.u, note.v, 0.45));
  label.material.opacity = 0;
  root.add(label);
  return label;
});

// ----- The tip -----
const TIP_LENGTH = 1;
// A smooth cone that runs from a dark shank to a hot, almost white apex, a holder above it, and a
// soft glow at the apex where the tunnelling current flows.
const tip = new Group();
const coneGeometry = new ConeGeometry(0.17, TIP_LENGTH, 48, 12);
coneGeometry.setAttribute("color", new BufferAttribute(new Float32Array(coneGeometry.attributes.position.count * 3), 3));
const cone = new Mesh(coneGeometry, new MeshBasicMaterial({ vertexColors: true }));
cone.rotation.x = Math.PI;
// The tip is not left hanging in the air. As in a real microscope, the etched wire is clamped in a
// tip holder, the holder sits on the end of a piezo tube (the scanner that moves the tip), and the
// tube hangs from the microscope's body, which runs up out of view.
// Nothing in this scene is lit, so each part gets its roundness from a texture: dark at the edges
// and bright along one side, wrapped round it.
function roundShade(base, seams = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 8;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 8);
  // Two turns of light and shadow round the part, so it reads as round from either side.
  const shade = ctx.createLinearGradient(0, 0, 256, 0);
  for (let turn = 0; turn < 2; turn++) {
    shade.addColorStop(turn * 0.5, "rgba(0, 0, 0, 0.55)");
    shade.addColorStop(turn * 0.5 + 0.2, "rgba(255, 255, 255, 0.3)");
    shade.addColorStop(turn * 0.5 + 0.32, "rgba(0, 0, 0, 0)");
  }
  shade.addColorStop(1, "rgba(0, 0, 0, 0.55)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 256, 8);
  // The gaps between the electrodes on a piezo tube.
  ctx.fillStyle = "rgba(40, 30, 10, 0.75)";
  for (let seam = 0; seam < seams; seam++) ctx.fillRect((seam + 0.5) * (256 / seams) - 2, 0, 4, 8);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = "srgb";
  return new MeshBasicMaterial({ map: texture });
}
const steelShade = roundShade("#8d979b");
const darkShade = roundShade("#3b4346");
const holder = new Group();
// part(radius at its top, radius at its bottom, height, how far its bottom is above the top of the cone)
let stacked = TIP_LENGTH / 2;
function part(top, bottom, height, material, into = holder) {
  const mesh = new Mesh(new CylinderGeometry(top, bottom, height, 48), material);
  mesh.position.y = stacked + height / 2;
  stacked += height;
  into.add(mesh);
  return mesh;
}
// The wire's shank, then the collet that grips it, with the screw that tightens it.
part(0.17, 0.17, 0.22, darkShade);
part(0.27, 0.2, 0.34, steelShade);
const screw = new Mesh(new CylinderGeometry(0.045, 0.045, 0.16, 16), darkShade);
screw.rotation.z = Math.PI / 2;
screw.position.set(0.27, stacked - 0.15, 0);
holder.add(screw);
// The plate the holder snaps onto, and the ceramic ring that insulates it from the scanner.
part(0.36, 0.36, 0.07, roundShade("#c9a44c"));
part(0.3, 0.3, 0.1, roundShade("#e9e4d6"));
// Everything above here is hidden in the top-down view, where it would sit between the camera and
// the surface.
const scanner = new Group();
// The piezo tube: gold electrodes in four quarters, with a wire soldered to each.
const tubeFrom = stacked;
part(0.3, 0.3, 2.5, roundShade("#c9a44c", 4), scanner);
for (let wire = 0; wire < 4; wire++) {
  const angle = (wire / 4) * Math.PI * 2 + 0.3;
  const lead = new Mesh(new CylinderGeometry(0.014, 0.014, 2.5, 6), new MeshBasicMaterial({ color: ["#c0392b", "#2f6fb0", "#d9a441", "#2e8b57"][wire] }));
  lead.position.set(Math.cos(angle) * 0.33, tubeFrom + 1.55, Math.sin(angle) * 0.33);
  scanner.add(lead);
}
// The flange it is glued into, and the microscope body above, which carries on out of view.
part(0.4, 0.4, 0.14, steelShade, scanner);
part(0.34, 0.34, 0.5, darkShade, scanner);
part(0.44, 0.44, 9, steelShade, scanner);
holder.add(scanner);
const glowCanvas = document.createElement("canvas");
glowCanvas.width = 64;
glowCanvas.height = 64;
{
  const ctx = glowCanvas.getContext("2d");
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  // Drawn in white, then tinted with the tip's colour.
  gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
  gradient.addColorStop(0.35, "rgba(255, 255, 255, 0.5)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
}
const apexGlow = new Sprite(
  new SpriteMaterial({ map: new CanvasTexture(glowCanvas), transparent: true, depthWrite: false, blending: AdditiveBlending })
);
apexGlow.position.y = -TIP_LENGTH / 2;
apexGlow.scale.setScalar(0.5);
tip.add(cone, holder, apexGlow);
root.add(tip);

// Colours the whole tip from one colour: the cone, the glow at its apex and the glow on the surface.
let tipColour = "";
function paintTip(hex) {
  tipColour = hex;
  const bright = new Color(hex);
  const dark = bright.clone().multiplyScalar(0.3);
  const hot = bright.clone().lerp(new Color("#ffffff"), 0.85);
  const colours = coneGeometry.attributes.color;
  const shade = new Color();
  for (let i = 0; i < colours.count; i += 1) {
    // 0 at the wide end, 1 at the apex.
    const t = coneGeometry.attributes.position.getY(i) / TIP_LENGTH + 0.5;
    if (t < 0.75) shade.copy(dark).lerp(bright, t / 0.75);
    else shade.copy(bright).lerp(hot, (t - 0.75) / 0.25);
    colours.setXYZ(i, shade.r, shade.g, shade.b);
  }
  colours.needsUpdate = true;
  apexGlow.material.color.copy(bright);
  uniforms.uTipColour.value.copy(bright);
}
paintTip("#ff3d81");
const isActive = (index) => props.control.active?.[index] !== false;

const tipSpot = new Vector2(0.5, 0.5); // where the tip is over the surface
const tipGoal = new Vector2(0.5, 0.5);
let tipLift = 0.9; // how far above the surface the tip rides
let mode = "idle"; // idle | travel | scan
let onArrive = null; // what to do when the tip reaches tipGoal
let travelSpeed = TRAVEL_SPEED;
let following = false; // true while the camera stays centred on the tip
let focus = -1; // the stop the camera is on
let afterScan = -1; // a stop picked before the scan finished: the camera goes there once it has
let allDone = false;
let zoom = 1; // the zoom in use, which eases toward the zoom the page asks for
let hovered = -1; // the stop the pointer is over

function travelTo(u, v, then, speed = TRAVEL_SPEED) {
  tipGoal.set(u, v);
  travelSpeed = speed;
  onArrive = then;
  mode = "travel";
}

function setFocus(index) {
  focus = index;
  following = index >= 0;
  uniforms.uFocus.value = index;
  uniforms.uLigand.value.z = 0;
  emit("focus", index);
}

// Sends the tip to the near-left corner and starts scanning the whole surface.
function startScan() {
  if (allDone || mode === "scan" || uniforms.uScan.value > 0) return;
  emit("start");
  if (props.control.reduced) {
    // Less motion was asked for: show the finished image instead of sweeping the tip across it.
    revealAll();
    return;
  }
  travelTo(0.02, 0, () => {
    mode = "scan";
  });
}

function chooseStop(index) {
  if (index < 0 || index >= count) {
    afterScan = -1;
    if (mode !== "scan") {
      // Drop any trip to a stop that is still under way, so it does not pull the view back in.
      onArrive = null;
      setFocus(-1);
    }
    return;
  }
  if (!allDone) {
    // Nothing to look at yet: scan first, then go to this stop.
    afterScan = index;
    startScan();
    return;
  }
  const site = sites[index];
  // The camera goes with the tip from the moment it sets off, so the tip stays in the middle of the view.
  following = true;
  travelTo(site.x, site.y, () => setFocus(index));
}

function chooseLigand(k) {
  if (mode === "scan" || focus < 0 || k < 0 || k >= sites[focus].w) return;
  const stop = focus;
  const spot = ligandSpot(sites[stop], k);
  travelTo(
    spot.x,
    spot.y,
    () => {
      uniforms.uLigand.value.set(spot.x, spot.y, 1);
      emit("ligand", { stop, ligand: k });
    },
    LIGAND_SPEED
  );
}

const raycaster = new Raycaster();
const pointer = new Vector2();
const floor = new Plane(new Vector3(0, 1, 0), 0);
// Ligands stand up from the surface, so clicks on them are measured halfway up their height.
// Measured at floor level, a click on a ligand's top would land behind it and miss.
const ligandLevel = new Plane(new Vector3(0, 1, 0), -0.25);
const hit = new Vector3();
const cameraGoal = new Vector3();
const lookGoal = new Vector3();
const look = new Vector3(0, 0, 0.7);

const { onBeforeRender } = useLoop();
const { camera: activeCamera } = useTres();
// Without this the closed view stays in memory. See the composable for why.
useReleaseScene();

onBeforeRender(({ delta, elapsed }) => {
  // The camera is created a moment after the scene, so the first frames may not have one yet.
  const camera = activeCamera.value;
  if (!camera) return;
  const { control } = props;
  // Off screen, nothing moves. The scan picks up where it left off when the canvas comes back.
  if (control.paused) return;
  const dt = Math.min(delta, 0.05);
  uniforms.uTime.value = elapsed;

  // The chosen tip: its colour, and which stops it picks out. Molecules rise and sink smoothly.
  if (control.tipColour && control.tipColour !== tipColour) paintTip(control.tipColour);
  if (activeKey() !== builtFor) redrawPicture();
  for (let i = 0; i < MAX_STOPS; i += 1) {
    const wanted = isActive(i) ? 1 : 0;
    uniforms.uActive.value[i] += (wanted - uniforms.uActive.value[i]) * Math.min(1, dt * 4);
  }

  // ----- Input: a button on the page, or a click on the surface -----
  // The stop under the pointer, which gets its name shown.
  hovered = -1;
  if (control.hover && allDone) {
    pointer.set(control.hover.x, control.hover.y);
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.ray.intersectPlane(floor, hit)) {
      const u = hit.x / SIZE + 0.5;
      const v = -hit.z / SIZE + 0.5;
      let closest = PATCH;
      for (let i = 0; i < count; i += 1) {
        const distance = Math.hypot(u - sites[i].x, v - sites[i].y);
        if (distance < closest && isActive(i)) {
          closest = distance;
          hovered = i;
        }
      }
    }
  }
  if (control.start) {
    control.start = false;
    startScan();
  }
  if (control.stop !== null && control.stop !== undefined) {
    chooseStop(control.stop);
    control.stop = null;
  }
  if (control.ligand !== null && control.ligand !== undefined) {
    chooseLigand(control.ligand);
    control.ligand = null;
  }
  if (control.click) {
    pointer.set(control.click.x, control.click.y);
    control.click = null;
    raycaster.setFromCamera(pointer, camera);
    // With a stop in focus, a click near one of its ligands picks that ligand.
    let ligand = -1;
    if (focus >= 0 && raycaster.ray.intersectPlane(ligandLevel, hit)) {
      const raised = new Vector2(hit.x / SIZE + 0.5, -hit.z / SIZE + 0.5);
      let nearest = RING * 0.5;
      for (let k = 0; k < sites[focus].w; k += 1) {
        const distance = ligandSpot(sites[focus], k).distanceTo(raised);
        if (distance < nearest) {
          nearest = distance;
          ligand = k;
        }
      }
    }
    if (ligand >= 0) {
      chooseLigand(ligand);
    } else if (raycaster.ray.intersectPlane(floor, hit)) {
      const u = hit.x / SIZE + 0.5;
      const v = -hit.z / SIZE + 0.5;
      // Before the scan, any click on the surface starts it.
      if (!allDone) startScan();
      // Otherwise a click inside a stop's patch picks that stop (the nearest, where patches overlap).
      let index = -1;
      let closest = Infinity;
      for (let i = 0; i < count; i += 1) {
        const site = sites[i];
        const distance = Math.hypot(u - site.x, v - site.y);
        if (isActive(i) && Math.max(Math.abs(u - site.x), Math.abs(v - site.y)) <= PATCH && distance < closest) {
          closest = distance;
          index = i;
        }
      }
      if (allDone && index >= 0 && index !== focus) chooseStop(index);
    }
  }

  // ----- Tip movement -----
  if (mode === "travel") {
    const remaining = tipGoal.clone().sub(tipSpot);
    const step = travelSpeed * dt;
    if (remaining.length() <= step) {
      tipSpot.copy(tipGoal);
      mode = "idle";
      const then = onArrive;
      onArrive = null;
      then?.();
    } else {
      tipSpot.add(remaining.setLength(step));
    }
  } else if (mode === "scan") {
    const progress = Math.min(1, uniforms.uScan.value + dt / SCAN_SECONDS);
    uniforms.uScan.value = progress;
    // The tip sweeps side to side along the row being scanned.
    tipSpot.set(0.5 + 0.48 * Math.sin(elapsed * SWEEP_RATE), progress);
    // A stop counts as scanned once the line has passed over its whole molecule.
    sites.slice(0, count).forEach((site, index) => {
      if (site.z < 1 && (progress >= 1 || progress > site.y + RING + 0.04)) {
        site.z = 1;
        emit("scanned", index);
      }
    });
    if (progress >= 1) {
      allDone = true;
      uniforms.uAll.value = 1;
      mode = "idle";
      const next = afterScan;
      afterScan = -1;
      // Park over the stop that was asked for, or over the middle of the surface.
      if (next >= 0) chooseStop(next);
      else travelTo(0.5, 0.5, null);
    }
  }

  // The tip rides close while scanning and lifts clear of the features while travelling.
  const wantedLift = mode === "scan" ? 0.1 : mode === "travel" ? 0.95 : 0.4 + Math.sin(elapsed * 2) * 0.05;
  tipLift += (wantedLift - tipLift) * Math.min(1, dt * 6);
  const surface = heightAt(tipSpot.x, tipSpot.y) * RELIEF * revealedAt(tipSpot.x, tipSpot.y);
  tip.position.copy(toScene(tipSpot.x, tipSpot.y, surface + tipLift + TIP_LENGTH / 2));
  scanner.visible = !control.top;
  // The closer the tip rides, the brighter it lights the surface beneath it.
  const closeness = Math.max(0, 1 - tipLift);
  uniforms.uTip.value.set(tipSpot.x, tipSpot.y, 0.25 + 0.75 * closeness);
  apexGlow.scale.setScalar(0.4 + 0.25 * closeness + 0.04 * Math.sin(elapsed * 9));
  control.readout = {
    x: tipSpot.x,
    y: tipSpot.y,
    z: surface / RELIEF,
    state: mode === "scan" ? "scanning" : mode === "travel" ? "moving" : allDone ? "holding" : "ready",
  };

  // ----- Camera: the whole surface, or moved in on the stop in focus -----
  if (following) {
    // Close in, centred on the tip, so the tip stays mid-view as it moves between molecules and ligands.
    // Smaller molecules are viewed from closer in.
    const reach = 0.5 + (0.5 * RING) / 0.082;
    const centre = toScene(tipSpot.x, tipSpot.y, 0);
    if (control.top) cameraGoal.copy(centre).add(new Vector3(0, 6.4 * reach, 0.05));
    else cameraGoal.copy(centre).add(new Vector3(0, 4.4 * reach, 4.9 * reach));
    lookGoal.copy(centre).add(new Vector3(0, control.top ? 0 : 0.6, 0));
  } else if (control.top) {
    // Straight down, the way an STM image is normally shown.
    cameraGoal.set(0, 15.5, 0.05);
    lookGoal.set(0, 0, 0);
  } else if (allDone && picture) {
    // The finished picture is viewed from higher up, so it reads more like an image.
    cameraGoal.set(Math.sin(elapsed * 0.18) * 0.5, 15.5, 7.6);
    lookGoal.set(0, 0, 0.75);
  } else {
    cameraGoal.set(Math.sin(elapsed * 0.18) * 0.8, 10, 9.6);
    lookGoal.set(0, 0, 0.45);
  }
  // Zoom moves the camera along its line of sight: closer to what it is looking at, or further away.
  const wantedZoom = Math.min(2.6, Math.max(0.6, control.zoom ?? 1));
  zoom += (wantedZoom - zoom) * Math.min(1, dt * 6);
  cameraGoal.sub(lookGoal).divideScalar(zoom).add(lookGoal);
  camera.position.lerp(cameraGoal, Math.min(1, dt * 2.2));
  look.lerp(lookGoal, Math.min(1, dt * 2.2));
  camera.lookAt(look);

  // A stop's name shows only while the pointer is on it. The stop in focus needs neither name nor
  // number, since its card is open and its ligand tags need the room.
  stopLabels.forEach((label, index) => {
    const wanted = index === hovered && index !== focus ? 1 : 0;
    label.material.opacity += (wanted - label.material.opacity) * Math.min(1, dt * 8);
  });
  badges.forEach((badge, index) => {
    const wanted = index === focus || !isActive(index) ? 0 : sites[index].z >= 1 ? 1 : 0.6;
    badge.material.opacity += (wanted - badge.material.opacity) * Math.min(1, dt * 5);
  });

  noteLabels.forEach((label, index) => {
    // A city's name goes when the tip shows none of the stops there.
    const shown = (layout.notes[index].stops ?? []).some(isActive);
    label.material.opacity = focus >= 0 || !shown ? 0 : uniforms.uAll.value * 0.9;
  });

  // Ligand tags fade in for the stop in focus and out for the rest.
  ligandLabels.forEach((labels, index) => {
    const wanted = index === focus ? 1 : 0;
    labels.forEach((label) => {
      label.material.opacity += (wanted - label.material.opacity) * Math.min(1, dt * 5);
    });
  });
});

// Called by the page for "Scan again": back to a blank surface.
function reset() {
  sites.forEach((site) => {
    site.z = 0;
  });
  uniforms.uAll.value = 0;
  uniforms.uScan.value = 0;
  allDone = false;
  mode = "idle";
  onArrive = null;
  following = false;
  afterScan = -1;
  tipSpot.set(0.5, 0.5);
  setFocus(-1);
}
// Called by the page for "Skip the scan": shows the finished image without playing the scan through.
function revealAll() {
  uniforms.uScan.value = 1;
  uniforms.uAll.value = 1;
  allDone = true;
  afterScan = -1;
  sites.slice(0, count).forEach((site, index) => {
    if (site.z < 1) {
      site.z = 1;
      emit("scanned", index);
    }
  });
  onArrive = null;
  mode = "idle";
  setFocus(-1);
}
defineExpose({ reset, revealAll });

onBeforeUnmount(() => {
  pictureTexture.dispose();
  root.traverse((object) => {
    object.geometry?.dispose?.();
    object.material?.map?.dispose?.();
    object.material?.dispose?.();
  });
});
</script>
