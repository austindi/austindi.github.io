<template>
  <TresPerspectiveCamera :position="[0, 5.2, 12.5]" :look-at="[0, 0.4, 0]" :fov="34" :near="0.1" :far="100" />
  <TresAmbientLight :intensity="0.75" />
  <TresDirectionalLight :position="[6, 10, 7]" :intensity="2.4" />
  <TresDirectionalLight :position="[-7, 4, -5]" :intensity="0.7" color="#3ddc97" />
  <primitive :object="model" />
</template>

<script setup>
// Sample 2: a single-atom catalyst you can turn.
// One platinum atom sits on a two-layer gold surface, held by two ring-shaped ligands. The model is a
// simplified illustration for the page, not a computed structure.
import { onBeforeUnmount } from "vue";
import {
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { useLoop } from "@tresjs/core";

const props = defineProps({
  // Shared with the page: { dragging, dx, dy }. dx and dy are pixels moved since the last frame.
  control: { type: Object, required: true },
});

const model = new Group();
const UP = new Vector3(0, 1, 0);

// ----- Gold surface: two close-packed layers, cut to a disc -----
const SPACING = 1;
const ROW = SPACING * Math.sqrt(3) / 2;
const LAYER_DROP = SPACING * Math.sqrt(2 / 3);
const DISC_RADIUS = 5.4;

const surfaceSites = [];
for (let layer = 0; layer < 2; layer += 1) {
  for (let j = -8; j <= 8; j += 1) {
    for (let i = -8; i <= 8; i += 1) {
      // Odd rows are offset by half a spacing, and the lower layer sits in the hollows of the upper one.
      const x = (i + (Math.abs(j) % 2) * 0.5 + layer * 0.5) * SPACING;
      const z = (j + layer / 3) * ROW;
      if (Math.hypot(x, z) <= DISC_RADIUS) surfaceSites.push([x, -layer * LAYER_DROP, z]);
    }
  }
}

const surface = new InstancedMesh(
  new SphereGeometry(0.5, 24, 16),
  new MeshStandardMaterial({ color: "#c9a646", roughness: 0.42, metalness: 0.25 }),
  surfaceSites.length
);
const matrix = new Matrix4();
const shade = new Color();
surfaceSites.forEach(([x, y, z], index) => {
  matrix.makeTranslation(x, y, z);
  surface.setMatrixAt(index, matrix);
  // The lower layer is darker so the two layers read as separate.
  surface.setColorAt(index, shade.set(y < -0.1 ? "#8f752f" : "#c9a646"));
});
model.add(surface);

// ----- Ball-and-stick molecule -----
const ELEMENTS = {
  Pt: { radius: 0.62, color: "#e8eeeb", emissive: "#1d6b4c" },
  N: { radius: 0.32, color: "#5b8def", emissive: "#000000" },
  O: { radius: 0.32, color: "#e5534b", emissive: "#000000" },
  C: { radius: 0.3, color: "#8a9590", emissive: "#000000" },
};

const atomGeometry = new SphereGeometry(1, 32, 20);
const bondGeometry = new CylinderGeometry(0.075, 0.075, 1, 12);
const bondMaterial = new MeshStandardMaterial({ color: "#aab5b0", roughness: 0.5 });
const elementMaterials = Object.fromEntries(
  Object.entries(ELEMENTS).map(([name, element]) => [
    name,
    new MeshStandardMaterial({ color: element.color, emissive: element.emissive, roughness: 0.35 }),
  ])
);

const molecule = new Group();
const HEIGHT = 1.12; // how far the molecule sits above the top layer of the surface

function addAtom(element, position) {
  const mesh = new Mesh(atomGeometry, elementMaterials[element]);
  mesh.scale.setScalar(ELEMENTS[element].radius);
  mesh.position.copy(position);
  molecule.add(mesh);
  return position;
}

function addBond(from, to) {
  const mesh = new Mesh(bondGeometry, bondMaterial);
  const direction = to.clone().sub(from);
  mesh.scale.y = direction.length();
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.copy(new Quaternion().setFromUnitVectors(UP, direction.normalize()));
  molecule.add(mesh);
}

const platinum = addAtom("Pt", new Vector3(0, HEIGHT, 0));

// Each ligand is a six-atom ring lying flat. The two ring atoms nearest the platinum are nitrogen
// and bond to it; the two farthest carry an oxygen each.
for (const side of [1, -1]) {
  const centre = new Vector3(side * 2.65, HEIGHT + 0.05, 0);
  const ring = [];
  for (let k = 0; k < 6; k += 1) {
    const angle = ((30 + 60 * k) * Math.PI) / 180;
    const nearPlatinum = k === 2 || k === 3;
    const position = centre.clone().add(new Vector3(side * Math.cos(angle) * 0.92, 0, Math.sin(angle) * 0.92));
    ring.push(addAtom(nearPlatinum ? "N" : "C", position));
    if (nearPlatinum) addBond(platinum, position);
    if (k === 0 || k === 5) {
      const oxygen = centre.clone().add(new Vector3(side * Math.cos(angle) * 1.78, 0, Math.sin(angle) * 1.78));
      addAtom("O", oxygen);
      addBond(position, oxygen);
    }
  }
  ring.forEach((atom, k) => addBond(atom, ring[(k + 1) % 6]));
}
model.add(molecule);

// ----- Motion: slow turn, taken over by dragging -----
const BASE_TILT = 0.12;
let yaw = 0.6;
let tilt = BASE_TILT;
let spin = 0.22; // radians per second; dragging replaces it, then it eases back

const { onBeforeRender } = useLoop();

onBeforeRender(({ delta, elapsed }) => {
  const dt = Math.min(delta, 0.05);
  const { control } = props;

  if (control.dragging) {
    yaw += control.dx * 0.008;
    tilt = Math.min(0.75, Math.max(-0.35, tilt + control.dy * 0.005));
    // Remember the drag speed so the model keeps turning for a moment after release.
    spin = dt > 0 ? (control.dx * 0.008) / dt : spin;
  } else {
    spin += (0.22 - spin) * Math.min(1, dt * 1.5);
    tilt += (BASE_TILT - tilt) * Math.min(1, dt * 0.8);
    yaw += spin * dt;
  }
  control.dx = 0;
  control.dy = 0;

  model.rotation.set(tilt, yaw, 0);
  // The molecule breathes slightly above the surface.
  molecule.position.y = Math.sin(elapsed * 1.3) * 0.05;
});

onBeforeUnmount(() => {
  model.traverse((object) => {
    object.geometry?.dispose?.();
    object.material?.dispose?.();
  });
});
</script>
