<template>
  <TresPerspectiveCamera :position="[0, 3, 11]" :fov="40" :near="0.1" :far="120" />
  <TresAmbientLight :intensity="0.9" />
  <TresDirectionalLight :position="[4, 8, 10]" :intensity="1.6" />
  <primitive :object="root" />
</template>

<script setup>
// Sample 4: the resume as a pipeline you travel along.
// Each station is one stop in the career. A glowing packet rides the track to whichever station the
// page asks for, picking up skill tokens on the way. The page shows the resume card for each arrival.
import { onBeforeUnmount } from "vue";
import {
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  Raycaster,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { useLoop, useTres } from "@tresjs/core";

const props = defineProps({
  // [{ short, year, skills: [names picked up on the way to this stop] }]
  stops: { type: Array, required: true },
  // Index of the station the packet should travel to.
  target: { type: Number, required: true },
  // Shared with the page: { click: { x, y } | null }, a click on the canvas with each axis from -1 to 1.
  control: { type: Object, required: true },
});

const emit = defineEmits(["arrive", "collect", "pick"]);

const GREEN = new Color("#3ddc97");
const IDLE = new Color("#1c5f45");
const AMBER = new Color("#ffb020");
const SECONDS_PER_LEG = 1.1;

const root = new Group();
const count = props.stops.length;

// ----- Track: stations climb from left to right along a gentle S-curve -----
const stationPoints = props.stops.map((_, index) => {
  const along = count > 1 ? index / (count - 1) : 0;
  return new Vector3(-9 + along * 18, -1.4 + along * 2.8, Math.sin(along * Math.PI * 2) * 1.6);
});
// The curve passes through every station, and station i sits exactly at position i / (count - 1).
const track = new CatmullRomCurve3(stationPoints, false, "catmullrom", 0.5);
root.add(new Mesh(new TubeGeometry(track, 200, 0.03, 6), new MeshBasicMaterial({ color: "#26312d" })));

function makeLabel(text, colour, size) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.font = `500 ${size}px 'Geist Mono', ui-monospace, Menlo, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = colour;
  ctx.fillText(text.toUpperCase(), 256, 48);
  const sprite = new Sprite(new SpriteMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }));
  sprite.scale.set(3.6, 0.675, 1);
  return sprite;
}

// ----- Stations -----
const stationGeometry = new SphereGeometry(0.4, 32, 20);
const stations = props.stops.map((stop, index) => {
  const material = new MeshStandardMaterial({ color: "#0d1513", emissive: IDLE.clone(), roughness: 0.4 });
  const mesh = new Mesh(stationGeometry, material);
  mesh.position.copy(stationPoints[index]);
  mesh.userData.index = index;

  const name = makeLabel(stop.short, "#ecf1ed", 34);
  name.position.copy(stationPoints[index]).add(new Vector3(0, -0.85, 0));
  const year = makeLabel(stop.year, "#9ba8a1", 26);
  year.position.copy(stationPoints[index]).add(new Vector3(0, -1.3, 0));

  root.add(mesh, name, year);
  return { mesh, material, visited: false, flash: 0 };
});

// ----- Skill tokens, spaced along the leg leading into each station -----
const tokenGeometry = new OctahedronGeometry(0.17);
const tokens = [];
props.stops.forEach((stop, index) => {
  if (index === 0) return;
  const skills = stop.skills ?? [];
  skills.forEach((skill, k) => {
    const along = (index - 1 + (k + 1) / (skills.length + 1)) / (count - 1);
    const position = track.getPoint(along).add(new Vector3(0, 0.55, 0));
    const mesh = new Mesh(tokenGeometry, new MeshBasicMaterial({ color: AMBER }));
    mesh.position.copy(position);
    const label = makeLabel(skill, "#ffb020", 26);
    label.position.copy(position).add(new Vector3(0, 0.5, 0));
    root.add(mesh, label);
    tokens.push({ skill, along, mesh, label, collected: false, pop: 0 });
  });
});

// ----- The packet -----
const packet = new Mesh(new SphereGeometry(0.2, 24, 16), new MeshBasicMaterial({ color: "#eafff5" }));
const halo = new Mesh(
  new SphereGeometry(0.42, 24, 16),
  new MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.25, depthWrite: false })
);
root.add(packet, halo);

let position = 0; // where the packet is along the track, from 0 (first station) to 1 (last)
let resting = -1; // index of the station the packet last arrived at

const raycaster = new Raycaster();
const pointer = new Vector2();
const packetPoint = new Vector3();
const cameraGoal = new Vector3();
const lookGoal = new Vector3();
const look = new Vector3();
const colour = new Color();
let cameraReady = false;

const { onBeforeRender } = useLoop();
const { camera: activeCamera } = useTres();

onBeforeRender(({ delta, elapsed }) => {
  // The camera is created a moment after the scene, so the first frames may not have one yet.
  const camera = activeCamera.value;
  if (!camera) return;
  const dt = Math.min(delta, 0.05);

  // A click on a station asks the page to travel there.
  if (props.control.click) {
    pointer.set(props.control.click.x, props.control.click.y);
    props.control.click = null;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(stations.map((station) => station.mesh))[0];
    if (hit) emit("pick", hit.object.userData.index);
  }

  // Move toward the target station at a steady pace.
  const goal = count > 1 ? props.target / (count - 1) : 0;
  const before = position;
  const step = dt / (SECONDS_PER_LEG * Math.max(1, count - 1));
  position = Math.abs(goal - position) <= step ? goal : position + Math.sign(goal - position) * step;

  // Pick up any token the packet passed over this frame.
  for (const token of tokens) {
    if (token.collected) continue;
    if (token.along >= Math.min(before, position) && token.along <= Math.max(before, position)) {
      token.collected = true;
      token.pop = 1;
      emit("collect", token.skill);
    }
  }

  if (position === goal && resting !== props.target) {
    resting = props.target;
    stations[resting].visited = true;
    stations[resting].flash = 1.6;
    emit("arrive", resting);
  }

  // ----- Draw -----
  track.getPoint(position, packetPoint);
  packet.position.copy(packetPoint).add(new Vector3(0, 0.55, 0));
  halo.position.copy(packet.position);
  halo.scale.setScalar(1 + 0.15 * Math.sin(elapsed * 5));

  stations.forEach((station, index) => {
    station.flash = Math.max(0, station.flash - dt * 2);
    const base = station.visited ? GREEN : IDLE;
    const isTarget = index === props.target && position !== goal;
    const pulse = isTarget ? 0.6 + 0.4 * Math.sin(elapsed * 6) : 1;
    station.material.emissive.copy(colour.copy(base)).multiplyScalar((station.visited ? 0.75 : 1) * pulse + station.flash);
  });

  for (const token of tokens) {
    token.mesh.rotation.y = elapsed * 1.6;
    token.mesh.position.y += Math.sin(elapsed * 2 + token.along * 40) * 0.0015;
    if (token.collected) {
      // A collected token swells and fades out, taking its label with it.
      token.pop = Math.max(0, token.pop - dt * 3);
      token.mesh.scale.setScalar(token.pop > 0 ? 1 + (1 - token.pop) * 1.5 : 0);
      token.label.material.opacity = token.pop;
    }
  }

  // The camera trails the packet, looking a little ahead of it.
  cameraGoal.copy(packetPoint).add(new Vector3(0.8, 2.4, 9.5));
  lookGoal.copy(packetPoint).add(new Vector3(0.8, 0.1, 0));
  if (!cameraReady) {
    camera.position.copy(cameraGoal);
    look.copy(lookGoal);
    cameraReady = true;
  }
  camera.position.lerp(cameraGoal, Math.min(1, dt * 2.5));
  look.lerp(lookGoal, Math.min(1, dt * 2.5));
  camera.lookAt(look);
});

// Called by the page for "Play again": everything back to unvisited.
function reset() {
  position = 0;
  resting = -1;
  stations.forEach((station) => {
    station.visited = false;
    station.flash = 0;
  });
  tokens.forEach((token) => {
    token.collected = false;
    token.pop = 0;
    token.mesh.scale.setScalar(1);
    token.label.material.opacity = 1;
  });
}
defineExpose({ reset });

onBeforeUnmount(() => {
  root.traverse((object) => {
    object.geometry?.dispose?.();
    object.material?.map?.dispose?.();
    object.material?.dispose?.();
  });
});
</script>
