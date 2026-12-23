<template>
  <TresPerspectiveCamera :position="[0, 1.4, 13]" :fov="40" :near="0.1" :far="100" />
  <TresAmbientLight :intensity="0.9" />
  <TresDirectionalLight :position="[4, 8, 10]" :intensity="1.6" />
  <primitive :object="root" />
</template>

<script setup>
// Sample 1: a data pipeline that fails and recovers.
// Pulses travel along the edges between stages. On a timer, one stage fails: pulses heading into it
// queue up on its incoming edges, the stage retries, recovers, and the queue drains.
import { onBeforeUnmount } from "vue";
import {
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  QuadraticBezierCurve3,
  RingGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TubeGeometry,
  Vector3,
} from "three";
import { useLoop, useTres } from "@tresjs/core";

const emit = defineEmits(["event"]);

const GREEN = new Color("#3ddc97");
const AMBER = new Color("#ffb020");
const WHITE = new Color("#ffffff");
const IDLE = new Color("#1c5f45");

// ----- The pipeline -----
// "source" stages create work, "sink" stages only receive it, and those two kinds never fail.
// A stage with alternate: true sends each item to one of its outputs in turn, not to all of them.
const stages = [
  { id: "api", label: "partner api", at: [-7.2, 1.7, 0.2], source: true },
  { id: "files", label: "file drops", at: [-7.2, -1.5, -0.2], source: true },
  { id: "ingest", label: "ingest", at: [-4.2, 0.1, 0] },
  { id: "validate", label: "validate", at: [-1.3, 0.1, -0.5] },
  { id: "transform", label: "transform", at: [1.7, 1.5, 0.4] },
  { id: "score", label: "score", at: [1.7, -1.4, -0.3] },
  { id: "warehouse", label: "warehouse", at: [4.6, 0.1, 0], alternate: true },
  { id: "reports", label: "reports", at: [7.3, 1.5, 0.2], sink: true },
  { id: "deliver", label: "deliver", at: [7.3, -1.3, -0.2], sink: true },
];

const links = [
  ["api", "ingest"],
  ["files", "ingest"],
  ["ingest", "validate"],
  ["validate", "transform"],
  ["validate", "score"],
  ["transform", "warehouse"],
  ["score", "warehouse"],
  ["warehouse", "reports"],
  ["warehouse", "deliver"],
];

const PULSE_SPEED = 3.2; // scene units per second
const QUEUE_GAP = 0.075; // spacing between queued pulses, as a fraction of the edge
const MAX_PULSES = 160;

const root = new Group();
const byId = {};

// ----- Stages: a sphere, a ring that ripples on failure, and a text label -----
const sphereGeometry = new SphereGeometry(0.36, 32, 20);
const ringGeometry = new RingGeometry(0.5, 0.55, 48);

function makeLabel(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  ctx.font = "500 30px 'Geist Mono', ui-monospace, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#9ba8a1";
  ctx.fillText(text.toUpperCase(), 192, 40);
  const sprite = new Sprite(new SpriteMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }));
  sprite.scale.set(2.4, 0.5, 1);
  return sprite;
}

for (const stage of stages) {
  stage.position = new Vector3(...stage.at);
  stage.state = "ok"; // ok | failed | retrying
  stage.stateTime = 0;
  stage.flash = 0;
  stage.turn = 0;
  stage.inputs = [];
  stage.outputs = [];

  stage.material = new MeshStandardMaterial({ color: "#0d1513", emissive: IDLE.clone(), roughness: 0.4 });
  stage.mesh = new Mesh(sphereGeometry, stage.material);
  stage.mesh.position.copy(stage.position);

  stage.ringMaterial = new MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0, side: DoubleSide, depthWrite: false });
  stage.ring = new Mesh(ringGeometry, stage.ringMaterial);
  stage.ring.position.copy(stage.position);

  const label = makeLabel(stage.label);
  label.position.copy(stage.position).add(new Vector3(0, -0.78, 0));

  root.add(stage.mesh, stage.ring, label);
  byId[stage.id] = stage;
}

// ----- Edges: a thin tube along a gentle curve -----
const edgeMaterial = new MeshBasicMaterial({ color: "#26312d" });
const edges = links.map(([fromId, toId]) => {
  const from = byId[fromId];
  const to = byId[toId];
  const middle = from.position.clone().lerp(to.position, 0.5).add(new Vector3(0, 0, 0.7));
  const curve = new QuadraticBezierCurve3(from.position, middle, to.position);
  const edge = { from, to, curve, duration: curve.getLength() / PULSE_SPEED, pulses: [] };
  from.outputs.push(edge);
  to.inputs.push(edge);
  root.add(new Mesh(new TubeGeometry(curve, 32, 0.022, 6), edgeMaterial));
  return edge;
});

// ----- Pulses: one instanced mesh, redrawn from the simulation each frame -----
const pulseMesh = new InstancedMesh(new SphereGeometry(0.1, 12, 8), new MeshBasicMaterial(), MAX_PULSES);
pulseMesh.frustumCulled = false;
root.add(pulseMesh);

let pulseCount = 0;
function send(edge) {
  // A full edge accepts nothing more, so a long outage backs up instead of piling up without limit.
  if (pulseCount >= MAX_PULSES || edge.pulses.length >= 11) return;
  edge.pulses.push({ t: 0, held: false });
  pulseCount += 1;
}

function arrive(stage) {
  stage.flash = 1;
  if (stage.sink) return;
  if (stage.alternate) {
    send(stage.outputs[stage.turn % stage.outputs.length]);
    stage.turn += 1;
  } else {
    stage.outputs.forEach(send);
  }
}

// ----- Failure schedule -----
const canFail = stages.filter((stage) => !stage.source && !stage.sink);
let untilFailure = 3.5;
let sourceClock = 0;

function report(kind, text) {
  emit("event", { kind, text });
}

function stepStages(dt) {
  untilFailure -= dt;
  if (untilFailure <= 0 && canFail.every((stage) => stage.state === "ok")) {
    const stage = canFail[Math.floor(Math.random() * canFail.length)];
    stage.state = "failed";
    stage.stateTime = 0;
    report("failed", `${stage.label}: task failed, upstream work is queuing`);
  }

  for (const stage of canFail) {
    if (stage.state === "ok") continue;
    stage.stateTime += dt;
    if (stage.state === "failed" && stage.stateTime > 2.8) {
      stage.state = "retrying";
      stage.stateTime = 0;
      report("info", `${stage.label}: retrying`);
    } else if (stage.state === "retrying" && stage.stateTime > 1.5) {
      const queued = stage.inputs.reduce((sum, edge) => sum + edge.pulses.filter((pulse) => pulse.held).length, 0);
      stage.state = "ok";
      stage.flash = 1.6;
      untilFailure = 5 + Math.random() * 3;
      report("ok", `${stage.label}: recovered, draining ${queued} queued`);
    }
  }
}

function stepPulses(dt) {
  // Sources create new work on a steady beat.
  sourceClock += dt;
  if (sourceClock > 0.85) {
    sourceClock = 0;
    stages.filter((stage) => stage.source).forEach(arrive);
  }

  for (const edge of edges) {
    const blocked = edge.to.state !== "ok";
    // Pulses are stored oldest first, so index 0 is the one closest to the destination.
    for (let i = 0; i < edge.pulses.length; i += 1) {
      const pulse = edge.pulses[i];
      const limit = blocked ? Math.max(0.04, 0.9 - i * QUEUE_GAP) : 1;
      pulse.t = Math.min(pulse.t + dt / edge.duration, limit);
      pulse.held = blocked && pulse.t >= limit;
    }
    while (edge.pulses.length && edge.pulses[0].t >= 1) {
      edge.pulses.shift();
      pulseCount -= 1;
      arrive(edge.to);
    }
  }
}

// ----- Drawing -----
const matrix = new Matrix4();
const point = new Vector3();
const colour = new Color();

function draw(elapsed, camera) {
  let index = 0;
  for (const edge of edges) {
    for (const pulse of edge.pulses) {
      edge.curve.getPoint(pulse.t, point);
      matrix.makeTranslation(point.x, point.y, point.z);
      pulseMesh.setMatrixAt(index, matrix);
      pulseMesh.setColorAt(index, pulse.held ? AMBER : GREEN);
      index += 1;
    }
  }
  pulseMesh.count = index;
  pulseMesh.instanceMatrix.needsUpdate = true;
  if (pulseMesh.instanceColor) pulseMesh.instanceColor.needsUpdate = true;

  for (const stage of stages) {
    if (stage.state === "failed") {
      const beat = 0.55 + 0.45 * Math.sin(elapsed * 7);
      stage.material.emissive.copy(AMBER).multiplyScalar(0.5 + 0.7 * beat);
      // A ring that grows outward and fades, repeating while the stage is down.
      const ripple = (stage.stateTime * 0.9) % 1;
      stage.ring.scale.setScalar(1 + ripple * 1.6);
      stage.ringMaterial.opacity = 0.8 * (1 - ripple);
    } else if (stage.state === "retrying") {
      const blink = Math.sin(elapsed * 16) > 0 ? 1 : 0.25;
      stage.material.emissive.copy(colour.copy(AMBER).lerp(WHITE, 0.35)).multiplyScalar(blink);
      stage.ringMaterial.opacity = 0;
    } else {
      const glow = Math.min(stage.flash, 1);
      stage.material.emissive.copy(colour.copy(IDLE).lerp(GREEN, glow)).multiplyScalar(1 + Math.max(stage.flash - 1, 0));
      stage.ringMaterial.opacity = 0;
    }
    stage.ring.quaternion.copy(camera.quaternion);
  }
}

const { onBeforeRender } = useLoop();
const { camera: activeCamera, renderer } = useTres();

onBeforeRender(({ delta, elapsed }) => {
  // The camera is created a moment after the scene, so the first frames may not have one yet.
  const camera = activeCamera.value;
  if (!camera) return;
  // A background tab can hand back a huge time step. Cap it so the pipeline does not lurch.
  const dt = Math.min(delta, 0.05);

  stepStages(dt);
  stepPulses(dt);
  for (const stage of stages) stage.flash = Math.max(0, stage.flash - dt * 2.4);

  // Pull the camera back on narrow canvases so the whole pipeline stays in frame, and sway it a little.
  const canvas = renderer.instance?.domElement;
  const aspect = canvas && canvas.clientHeight ? canvas.clientWidth / canvas.clientHeight : 2;
  const distance = Math.max(10, (10 * 2.5) / aspect);
  camera.position.set(Math.sin(elapsed * 0.22) * 1.6, 1.1 + Math.cos(elapsed * 0.18) * 0.4, distance);
  camera.lookAt(0, 0, 0);

  draw(elapsed, camera);
});

onBeforeUnmount(() => {
  root.traverse((object) => {
    object.geometry?.dispose?.();
    object.material?.map?.dispose?.();
    object.material?.dispose?.();
  });
});
</script>
