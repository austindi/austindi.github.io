<template>
  <TresPerspectiveCamera :position="[0, 2.6, 11]" :fov="FOV" :near="0.1" :far="80" />
  <primitive :object="root" />
</template>

<script setup lang="ts">
// The lab view of the site: one room, seen from a fixed camera, where each object opens a section.
// Everything is built from simple shapes in code, so there are no model files to download.
// The page owns the content. This scene only reports which object the visitor hovers or clicks,
// and moves the camera to the object the page says is selected.
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  HemisphereLight,
  PCFSoftShadowMap,
  PMREMGenerator,
  PointLight,
  RepeatWrapping,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Raycaster,
  CapsuleGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  LatheGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useLoop, useTres } from "@tresjs/core";
import presentationData from "@/data/presentations.json";
import publicationData from "@/data/publications.json";
import { grantsAndAwards } from "@/data/awards";

const props = defineProps<{
  // Id of the object the camera should move to, or null for the whole room.
  selected: string | null;
  // Shared with the page and read every frame, so pointer movement does not re-render the page:
  // { hover: {x, y} | null, click: {x, y} | null, reduced: boolean, panelShift: number, move: {x, z} }
  // move is the direction held on the keyboard: x is right, z is toward the camera, each -1, 0 or 1.
  // x and y run from -1 to 1 across the canvas. panelShift is 1 when the info panel covers the
  // right side of the canvas, so the selected object is framed in the space left of it.
  control: Record<string, any>;
}>();

const emit = defineEmits<{
  (event: "hover", id: string | null): void;
  (event: "select", id: string | null): void;
  // The object the scientist is standing next to, or null.
  (event: "near", id: string | null): void;
}>();

const FOV = 55;
const HALF_FOV_TAN = Math.tan(((FOV / 2) * Math.PI) / 180);
const WALL_Z = -3;
const ACCENT = new Color("#3ddc97");
const LABEL_IDLE = new Color("#aeb9b3");

const root = new Group();

// ----- Small builders -----
function solid(colour: string, options: Record<string, unknown> = {}) {
  return new MeshStandardMaterial({ color: colour, roughness: 0.8, metalness: 0.05, ...options });
}

function box(parent: Group, size: [number, number, number], at: [number, number, number], material: any) {
  const mesh = new Mesh(new BoxGeometry(...size), material);
  mesh.position.set(...at);
  parent.add(mesh);
  return mesh;
}

function tube(parent: Group, radius: number, length: number, at: [number, number, number], material: any, axis = "y") {
  const mesh = new Mesh(new CylinderGeometry(radius, radius, length, 40), material);
  mesh.position.set(...at);
  if (axis === "x") mesh.rotation.z = Math.PI / 2;
  if (axis === "z") mesh.rotation.x = Math.PI / 2;
  parent.add(mesh);
  return mesh;
}

// Draws on a 2D canvas and returns it as a texture, for screens, posters and labels.
function drawn(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Printed surfaces take the room's light like paper does. Screens and lit signs pass glowing = true.
function picture(parent: Group, size: [number, number], at: [number, number, number], texture: CanvasTexture, glowing = false) {
  const material = glowing
    ? new MeshBasicMaterial({ map: texture })
    : new MeshStandardMaterial({ map: texture, roughness: 0.85, metalness: 0 });
  const mesh = new Mesh(new PlaneGeometry(...size), material);
  mesh.position.set(...at);
  parent.add(mesh);
  return mesh;
}

// Writes text wrapped to a width, at most a given number of lines, and returns the y below the last line.
function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lineHeight: number, maxLines: number) {
  const words = text.split(" ");
  let line = "";
  let lines = 0;
  for (let index = 0; index < words.length && lines < maxLines; index++) {
    const next = line ? `${line} ${words[index]}` : words[index];
    if (ctx.measureText(next).width > width && line) {
      const last = lines === maxLines - 1;
      ctx.fillText(last ? `${line}…` : line, x, y + lines * lineHeight);
      lines += 1;
      line = words[index];
      if (last) return y + lines * lineHeight;
    } else line = next;
  }
  if (line && lines < maxLines) {
    ctx.fillText(line, x, y + lines * lineHeight);
    lines += 1;
  }
  return y + lines * lineHeight;
}

// Rows of short bars that read as text from a distance.
function textLines(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, rows: number, colour: string, gap = 14) {
  ctx.fillStyle = colour;
  for (let row = 0; row < rows; row++) {
    const length = width * (0.55 + 0.45 * Math.abs(Math.sin(row * 2.3 + x)));
    ctx.fillRect(x, y + row * gap, length, 5);
  }
}

// A surface texture: a base colour with fine random speckle, and an optional pattern drawn over it.
// Real paint, vinyl and laminate are never one flat colour, and that unevenness is most of what
// separates them from a cartoon.
function surface(base: string, speckle: number, repeat: [number, number], pattern?: (ctx: CanvasRenderingContext2D, size: number) => void) {
  const size = 512;
  const texture = drawn(size, size, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    for (let dot = 0; dot < 9000; dot++) {
      const shade = Math.random() < 0.5 ? 0 : 255;
      ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${Math.random() * speckle})`;
      const length = 1 + Math.random() * 3;
      ctx.fillRect(Math.random() * size, Math.random() * size, length, length);
    }
    pattern?.(ctx, size);
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.anisotropy = 8;
  return texture;
}

// ----- Room -----
// The room is a real box: a back wall, two side walls, a ceiling, and an open front the camera looks through.
const SIDE_X = 8.6; // the lab's side walls
const FRONT_Z = 8.4; // the front wall, opposite the back wall
const CEILING_Y = 3.7; // a suspended ceiling at an ordinary height for a lab
// Three rooms stand side by side, each as wide as the lab: the office on the left, the lab in the
// middle and the classroom on the right. ROOM_WIDTH is the width of the whole building.
const ROOM_SPAN = SIDE_X * 2;
const BUILD_X = SIDE_X * 3; // the building's outer side walls
const ROOM_WIDTH = BUILD_X * 2;
// The office is narrower than the other two rooms: it only has to hold a desk, a rack and some walls.
const OFFICE_WIDTH = 8.5;
// It is also shallower: its own front wall stands well short of the building's.
const OFFICE_FRONT = 4.2;
// The lab has its own front wall too, a little short of the building's.
const LAB_FRONT = 6.6;
const FRIDGE_Z = 3.1; // where the fridge stands along the lab's right wall
const WEST_X = SIDE_X + 0.2 + OFFICE_WIDTH; // distance from the middle of the lab to the office's far wall
const OFFICE_X = -(SIDE_X + 0.2 + OFFICE_WIDTH / 2); // centre of the office
// The classroom is smaller than the lab too, in both directions.
const CLASS_WIDTH = 11;
const CLASS_FRONT = 6.0;
const EAST_X = SIDE_X + 0.2 + CLASS_WIDTH; // the classroom's far wall
const CLASS_X = SIDE_X + 0.2 + CLASS_WIDTH / 2; // centre of the classroom
// Which room a point is in: -1 the office, 0 the lab, 1 the classroom.
const roomOf = (x: number) => Math.max(-1, Math.min(1, Math.round(x / ROOM_SPAN)));
// The left and right walls of a room, as x positions. The rooms are not all the same width.
// How far a room runs toward the front.
const roomFront = (room: number) => (room < 0 ? OFFICE_FRONT : room === 0 ? LAB_FRONT : CLASS_FRONT);
const roomWalls = (room: number): [number, number] =>
  room < 0 ? [-(SIDE_X + 0.2 + OFFICE_WIDTH), -(SIDE_X + 0.2)] : room > 0 ? [SIDE_X + 0.2, EAST_X] : [-SIDE_X, SIDE_X];
// The doorways in the two inner walls: [the wall's x, the middle of the gap along z].
const DOOR_GAP = 1.7;
// Each inner wall is 0.2 thick and stands just outside the lab, so the lab's own wall face stays at
// SIDE_X, where its objects were built to hang. INNER is the wall's far face, in the room next door.
const INNER = SIDE_X + 0.2;
const DOORWAYS: [number, number][] = [
  [-(SIDE_X + 0.1), WALL_Z + 0.95],
  [SIDE_X + 0.1, 0.15],
];
const ROOM_DEPTH = FRONT_Z - WALL_Z;
// The walls, floor and ceiling run on past the walkable floor, so the camera always stands inside the room.
const SHELL_DEPTH = ROOM_DEPTH + 13;
// Painted wall.
const wallMaterial = new MeshStandardMaterial({ map: surface("#b9c0bc", 0.05, [8, 3.5]), roughness: 0.95, metalness: 0 });
box(root, [ROOM_WIDTH + 0.4, CEILING_Y, 0.2], [0, CEILING_Y / 2, WALL_Z - 0.1], wallMaterial);
const sideWallMaterial = new MeshStandardMaterial({ map: surface("#b3bab6", 0.05, [4, 3.5]), roughness: 0.95, metalness: 0 });
const skirting = solid("#4a5250", { roughness: 0.6 });
// The two outer walls: the office's far wall on the left, the classroom's on the right.
for (const x of [-WEST_X, EAST_X]) {
  const side = Math.sign(x);
  box(root, [0.2, CEILING_Y, ROOM_DEPTH + 0.4], [x + side * 0.1, CEILING_Y / 2, WALL_Z + ROOM_DEPTH / 2], sideWallMaterial);
  box(root, [0.04, 0.14, ROOM_DEPTH], [x - side * 0.02, 0.07, WALL_Z + ROOM_DEPTH / 2], skirting);
}
// The two inner walls, each with a doorway: a length of wall either side of the gap and a piece above it.
const innerWalls: [number, number, number][] = []; // x, from z, to z: kept for the list of obstacles
for (const [x, gapZ] of DOORWAYS) {
  const lengths: [number, number][] = [
    [WALL_Z, gapZ - DOOR_GAP / 2],
    [gapZ + DOOR_GAP / 2, FRONT_Z],
  ];
  for (const [from, to] of lengths) {
    box(root, [0.2, CEILING_Y, to - from], [x, CEILING_Y / 2, (from + to) / 2], sideWallMaterial);
    for (const face of [-1, 1]) box(root, [0.03, 0.14, to - from], [x + face * 0.115, 0.07, (from + to) / 2], skirting);
    innerWalls.push([x, from, to]);
  }
  box(root, [0.2, CEILING_Y - 2.5, DOOR_GAP], [x, 2.5 + (CEILING_Y - 2.5) / 2, gapZ], sideWallMaterial);
  // A frame round the opening.
  const trim = solid("#d5d9d7", { roughness: 0.5 });
  for (const edge of [-1, 1]) box(root, [0.26, 2.5, 0.08], [x, 1.25, gapZ + edge * (DOOR_GAP / 2)], trim);
  box(root, [0.26, 0.08, DOOR_GAP + 0.08], [x, 2.5, gapZ], trim);
}
// The fourth wall closes the room when seen from inside. It is one-sided, so the camera can still
// look in through it from outside when it pulls back to show an object.
const frontWall = new Mesh(new PlaneGeometry(ROOM_WIDTH + 0.4, CEILING_Y), sideWallMaterial);
frontWall.rotation.y = Math.PI;
frontWall.position.set(0, CEILING_Y / 2, FRONT_Z);
frontWall.userData.noShadow = true;
root.add(frontWall);
const frontSkirting = new Mesh(new PlaneGeometry(ROOM_WIDTH, 0.14), solid("#4a5250", { roughness: 0.6 }));
frontSkirting.rotation.y = Math.PI;
frontSkirting.position.set(0, 0.07, FRONT_Z - 0.01);
frontSkirting.userData.noShadow = true;
root.add(frontSkirting);
const ceiling = box(root, [ROOM_WIDTH + 0.4, 0.2, SHELL_DEPTH], [0, CEILING_Y + 0.1, WALL_Z + (SHELL_DEPTH) / 2], new MeshStandardMaterial({
  // Suspended ceiling tiles, 0.6 square, in a metal grid.
  map: surface("#d9dddb", 0.07, [(ROOM_WIDTH + 0.4) / 2.4, SHELL_DEPTH / 2.4], (ctx, size) => {
    ctx.strokeStyle = "rgba(120, 128, 126, 0.9)";
    ctx.lineWidth = 5;
    for (let line = 0; line <= 4; line++) {
      ctx.beginPath();
      ctx.moveTo((line * size) / 4, 0);
      ctx.lineTo((line * size) / 4, size);
      ctx.moveTo(0, (line * size) / 4);
      ctx.lineTo(size, (line * size) / 4);
      ctx.stroke();
    }
  }),
  roughness: 1,
  emissive: "#5d6260",
}));
ceiling.userData.noShadow = true;
// Vinyl floor tiles with thin joints and a slight sheen.
const floorMaterial = new MeshStandardMaterial({
  // The texture is four tiles by four, so neighbouring tiles differ a little and the scuff marks do
  // not repeat on every tile.
  map: surface("#7d8583", 0.09, [ROOM_WIDTH / 4.8, SHELL_DEPTH / 4.8], (ctx, size) => {
    const tile = size / 4;
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 4; column++) {
        const tone = ((row * 7 + column * 13) % 5) - 2;
        ctx.fillStyle = tone > 0 ? `rgba(255, 255, 255, ${tone * 0.022})` : `rgba(0, 0, 0, ${-tone * 0.03})`;
        ctx.fillRect(column * tile, row * tile, tile, tile);
        ctx.strokeStyle = "rgba(20, 24, 23, 0.55)";
        ctx.lineWidth = 2;
        ctx.strokeRect(column * tile, row * tile, tile, tile);
      }
    }
    // Scuffs from shoes and chair legs: short, faint, curved marks.
    ctx.lineCap = "round";
    for (let mark = 0; mark < 26; mark++) {
      const x = (mark * 197) % size;
      const y = (mark * 331) % size;
      ctx.strokeStyle = `rgba(25, 28, 27, ${0.05 + (mark % 4) * 0.025})`;
      ctx.lineWidth = 1 + (mark % 3);
      ctx.beginPath();
      ctx.arc(x, y, 14 + (mark % 5) * 9, mark, mark + 0.5 + (mark % 3) * 0.3);
      ctx.stroke();
    }
  }),
  roughness: 0.42,
  metalness: 0,
});
const floor = new Mesh(new PlaneGeometry(ROOM_WIDTH, SHELL_DEPTH), floorMaterial);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, 0, WALL_Z + (SHELL_DEPTH) / 2);
root.add(floor);
// Skirting board, and a rail of trunking with sockets along the wall as lab benches have.
box(root, [ROOM_WIDTH, 0.14, 0.04], [0, 0.07, WALL_Z + 0.02], solid("#4a5250", { roughness: 0.6 }));
box(root, [ROOM_WIDTH, 0.1, 0.05], [0, 1.42, WALL_Z + 0.025], solid("#d9dddb", { roughness: 0.5 }));
for (let socket = -7; socket <= 7; socket += 2.3) box(root, [0.16, 0.075, 0.012], [socket, 1.42, WALL_Z + 0.056], solid("#f3f4f2", { roughness: 0.4 }));
// Ceiling light fittings: a housing with a bright diffuser.
for (const x of [OFFICE_X - 2.9, OFFICE_X + 2.9, -5.2, 0, 5.2, CLASS_X - 2.8, CLASS_X + 2.8]) {
  // In the lab the three rows sit a quarter, a half and three quarters of the way down the room,
  // 2.4 m clear of the wall at each end. On the shared spacing the first row was close to the back
  // wall and the last sat hard against the front one.
  const inLab = Math.abs(x) < SIDE_X;
  for (const z of inLab ? [WALL_Z + 2.4, WALL_Z + 4.8, WALL_Z + 7.2] : [WALL_Z + 1.9, WALL_Z + 5.7, WALL_Z + 9.5]) {
    box(root, [3.4, 0.08, 0.5], [x, CEILING_Y - 0.04, z], solid("#cfd4d2", { roughness: 0.5 })).userData.noShadow = true;
    box(root, [3.2, 0.03, 0.36], [x, CEILING_Y - 0.09, z], new MeshBasicMaterial({ color: "#f6fbf8" }));
  }
}

// Things the scientist cannot walk through: [min x, max x, min z, max z] on the floor.
const obstacles: [number, number, number, number][] = [];
function blocks(minX: number, maxX: number, minZ: number, maxZ: number) {
  obstacles.push([minX, maxX, minZ, maxZ]);
}
// The inner walls stop the scientist, except at the doorways.
for (const [x, from, to] of innerWalls) blocks(x - 0.1, x + 0.1, from, to);
// The office's own front wall, and the unused space behind it.
box(root, [OFFICE_WIDTH + 0.2, CEILING_Y, 0.2], [OFFICE_X, CEILING_Y / 2, OFFICE_FRONT + 0.1], sideWallMaterial);
box(root, [OFFICE_WIDTH, 0.14, 0.04], [OFFICE_X, 0.07, OFFICE_FRONT - 0.02], solid("#4a5250", { roughness: 0.6 }));
blocks(-WEST_X, -(SIDE_X + 0.2), OFFICE_FRONT, FRONT_Z);
// The lab's own front wall, and the unused space behind it.
box(root, [SIDE_X * 2 + 0.2, CEILING_Y, 0.2], [0, CEILING_Y / 2, LAB_FRONT + 0.1], sideWallMaterial);
box(root, [SIDE_X * 2, 0.14, 0.04], [0, 0.07, LAB_FRONT - 0.02], solid("#4a5250", { roughness: 0.6 }));
blocks(-SIDE_X, SIDE_X, LAB_FRONT, FRONT_Z);
// And the classroom's.
box(root, [CLASS_WIDTH + 0.2, CEILING_Y, 0.2], [CLASS_X, CEILING_Y / 2, CLASS_FRONT + 0.1], sideWallMaterial);
box(root, [CLASS_WIDTH, 0.14, 0.04], [CLASS_X, 0.07, CLASS_FRONT - 0.02], solid("#4a5250", { roughness: 0.6 }));
blocks(SIDE_X + 0.2, EAST_X, CLASS_FRONT, FRONT_Z);

// Furniture along the side walls. It is scenery for now, and marks where more machines can go.
let fridgeDoor: Group | null = null;
let shelfBox: Group | null = null;
let shelfLid: Group | null = null;
let codeTexture: CanvasTexture | null = null;
let afmLine: Mesh | null = null;
const rackLights: Mesh[] = [];
let cabinetDrawer: Group | null = null;
let drawerOut = 0;
{
  const shelfMetal = solid("#aeb5b8", { roughness: 0.45, metalness: 0.7 });
  // Left wall: open shelving with storage boxes and bottles.
  const shelf = new Group();
  shelf.position.set(-WEST_X + 0.3, 0, 1.6);
  for (const z of [-1.1, 1.1]) for (const x of [-0.22, 0.22]) box(shelf, [0.04, 2.2, 0.04], [x, 1.1, z], shelfMetal);
  // What is on the shelves: cardboard file boxes in brown and white, and plastic storage tubs.
  // Card: a flat colour with paper fibres and the faint ribs of the corrugation showing through.
  const cardboard = (base: string, fibre: string) =>
    new MeshStandardMaterial({
      roughness: 0.92,
      map: drawn(128, 128, (ctx) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillStyle = "rgba(0, 0, 0, 0.035)";
        for (let x = 0; x < 128; x += 4) ctx.fillRect(x, 0, 1, 128);
        ctx.fillStyle = fibre;
        for (let fleck = 0; fleck < 260; fleck++) ctx.fillRect((fleck * 53) % 128, (fleck * 89) % 128, 1 + (fleck % 3), 1);
      }),
    });
  const kraft = cardboard("#b98f56", "rgba(90, 60, 25, 0.22)");
  const whiteCard = cardboard("#e4e1d6", "rgba(90, 90, 80, 0.14)");
  // The front of a file box: a hand hole, and a label with a coloured band and a few written lines.
  const boxFront = (base: string, band: string, title = "") =>
    drawn(256, 160, (ctx) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 256, 160);
      ctx.fillStyle = "rgba(0, 0, 0, 0.035)";
      for (let x = 0; x < 256; x += 5) ctx.fillRect(x, 0, 1, 160);
      // The hand hole, with the dark inside of the box showing and a worn lower edge.
      ctx.fillStyle = "#15110c";
      ctx.beginPath();
      ctx.roundRect(88, 18, 80, 26, 13);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
      ctx.fillRect(98, 42, 60, 2);
      // The label.
      ctx.fillStyle = "#f6f7f3";
      ctx.fillRect(58, 64, 140, 70);
      ctx.fillStyle = band;
      ctx.fillRect(58, 64, 140, 14);
      if (title) {
        ctx.fillStyle = "#1c2421";
        ctx.font = "700 30px 'Geist Mono', ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(title, 128, 108);
      } else textLines(ctx, 68, 92, 120, 3, "rgba(28, 36, 33, 0.5)", 13);
    });
  const bands = ["#3ddc97", "#4db8ff", "#ffb020", "#c0392b"];
  // A file box: the body, a lid that overhangs it, and the printed front facing the room.
  const fileBox = (parent: Group, height: number, at: [number, number, number], white: boolean, band: string, title = "") => {
    const card = white ? whiteCard : kraft;
    box(parent, [0.36, height - 0.03, 0.4], [at[0], at[1] + (height - 0.03) / 2, at[2]], card);
    box(parent, [0.385, 0.07, 0.425], [at[0], at[1] + height - 0.035, at[2]], card);
    // The shadow line under the lid's rim.
    box(parent, [0.362, 0.006, 0.402], [at[0], at[1] + height - 0.073, at[2]], solid("#2a2118", { roughness: 1 }));
    const front = picture(parent, [0.4, height - 0.075], [at[0] + 0.181, at[1] + (height - 0.075) / 2, at[2]], boxFront(white ? "#e4e1d6" : "#b98f56", band, title));
    front.rotation.y = Math.PI / 2;
  };
  // A plastic storage tub: a body that narrows toward the bottom, a darker lid with a rim, two latches.
  const tub = (parent: Group, height: number, at: [number, number, number], tint: string) => {
    const plastic = solid(tint, { roughness: 0.38 });
    const lidPlastic = solid("#2f3538", { roughness: 0.45 });
    const body = new Mesh(new CylinderGeometry(0.275, 0.25, height - 0.04, 4), plastic);
    body.rotation.y = Math.PI / 4;
    body.scale.set(0.93, 1, 1.03);
    body.position.set(at[0], at[1] + (height - 0.04) / 2, at[2]);
    parent.add(body);
    // Ribs moulded into the front.
    for (const z of [-0.1, 0, 0.1]) box(parent, [0.012, height * 0.5, 0.02], [at[0] + 0.176, at[1] + height * 0.42, at[2] + z], plastic);
    box(parent, [0.39, 0.04, 0.43], [at[0], at[1] + height - 0.02, at[2]], lidPlastic);
    box(parent, [0.3, 0.012, 0.34], [at[0], at[1] + height + 0.004, at[2]], lidPlastic);
    for (const z of [-0.2, 0.2]) box(parent, [0.07, 0.07, 0.03], [at[0], at[1] + height - 0.05, at[2] + z * 1.05], lidPlastic);
  };
  const tubTints = ["#4f6d7a", "#7b8c6f", "#8a5a4a", "#c9ccd0"];
  for (let level = 0; level < 4; level++) {
    box(shelf, [0.5, 0.03, 2.24], [0, 0.3 + level * 0.6, 0], shelfMetal);
    for (let item = 0; item < 4; item++) {
      // One box, at chest height, is the one the scientist pulls out and opens. It is built below.
      if (level === 1 && item === 1) continue;
      const height = 0.24 + ((level * 3 + item * 5) % 4) * 0.05;
      const at: [number, number, number] = [(((level + item) % 3) - 1) * 0.012, 0.315 + level * 0.6, -0.8 + item * 0.54];
      const kind = (level * 2 + item) % 3;
      // The box beside the resume box holds the CV.
      if (level === 1 && item === 2) fileBox(shelf, height, at, false, bands[1], "CV");
      else if (kind === 2) tub(shelf, height, at, tubTints[(level + item) % tubTints.length]);
      else fileBox(shelf, height, at, kind === 1, bands[(level + item * 3) % bands.length]);
    }
  }
  // The box that opens: a file box of papers with a hinged lid, labelled on the front.
  {
    const card = kraft;
    shelfBox = new Group();
    shelfBox.position.set(0, 0.915, -0.26);
    box(shelfBox, [0.36, 0.2, 0.4], [0, 0.1, 0], card);
    // Papers showing at the top, once the lid is up.
    const papers = picture(shelfBox, [0.32, 0.36], [0, 0.202, 0], drawn(128, 144, (ctx) => {
      ctx.fillStyle = "#f6f7f3";
      ctx.fillRect(0, 0, 128, 144);
      ctx.fillStyle = "#1c2421";
      ctx.fillRect(12, 12, 60, 7);
      textLines(ctx, 12, 30, 104, 13, "rgba(28, 36, 33, 0.45)", 8);
    }));
    papers.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    const tag = picture(shelfBox, [0.4, 0.2], [0.181, 0.1, 0], boxFront("#b98f56", bands[0], "RESUME"));
    tag.rotation.y = Math.PI / 2;
    // The lid is hinged along the edge nearest the wall.
    shelfLid = new Group();
    shelfLid.position.set(-0.19, 0.2, 0);
    box(shelfLid, [0.385, 0.03, 0.425], [0.1925, 0.015, 0], card);
    box(shelfLid, [0.012, 0.07, 0.425], [0.386, -0.02, 0], card);
    for (const z of [-0.2065, 0.2065]) box(shelfLid, [0.385, 0.07, 0.012], [0.1925, -0.02, z], card);
    shelfBox.add(shelfLid);
    shelf.add(shelfBox);
  }
  root.add(shelf);
  blocks(-WEST_X, -WEST_X + 0.6, 0.4, 2.8);
  // Right wall: gas cylinders chained to a rack, and a tall freezer.
  for (let bottle = 0; bottle < 3; bottle++) {
    const z = WALL_Z + 0.5 + bottle * 0.42;
    tube(root, 0.16, 1.35, [SIDE_X - 0.28, 0.675, z], solid(["#2f5d8a", "#6c7a80", "#2e7d57"][bottle], { roughness: 0.4, metalness: 0.5 }));
    const cap = new Mesh(new SphereGeometry(0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), steelCap());
    cap.position.set(SIDE_X - 0.28, 1.35, z);
    root.add(cap);
    tube(root, 0.04, 0.14, [SIDE_X - 0.28, 1.56, z], steelCap());
  }
  box(root, [0.05, 0.05, 1.4], [SIDE_X - 0.08, 1.0, WALL_Z + 0.92], shelfMetal);
  blocks(SIDE_X - 0.5, SIDE_X, WALL_Z + 0.2, WALL_Z + 1.7);
  // The fridge is in the lab, on the right wall between the classroom doorway and the games.
  // It is built facing forward and then turned to face into the room.
  const fridge = new Group();
  const fridgeWhite = solid("#e6e9e7", { roughness: 0.35 });
  box(fridge, [0.85, 2.0, 0.72], [0, 1.0, -0.04], fridgeWhite);
  // The inside, seen when the door is open: a lit back, four shelves and a few things on them.
  box(fridge, [0.75, 1.86, 0.006], [0, 1.0, 0.322], new MeshBasicMaterial({ color: "#f3f0e2" }));
  for (const y of [0.45, 0.85, 1.25, 1.62]) box(fridge, [0.75, 0.02, 0.012], [0, y, 0.328], new MeshBasicMaterial({ color: "#b9c2c0" }));
  const inside: [number, number, number, number, string][] = [
    [-0.22, 0.56, 0.12, 0.2, "#3f6fa8"], [0.02, 0.54, 0.1, 0.16, "#c0563f"], [0.24, 0.57, 0.09, 0.22, "#3d8f6a"],
    [-0.15, 0.95, 0.2, 0.18, "#d9a441"], [0.2, 0.97, 0.1, 0.22, "#7a5aa8"],
    [-0.24, 1.34, 0.09, 0.16, "#3d8f6a"], [0.0, 1.36, 0.12, 0.2, "#c0563f"], [0.22, 1.33, 0.14, 0.14, "#3f6fa8"],
  ];
  for (const [x, y, w, h, colour] of inside) box(fridge, [w, h, 0.012], [x, y, 0.33], new MeshBasicMaterial({ color: colour }));
  // The door hangs on the left edge and swings out when the scientist opens it.
  fridgeDoor = new Group();
  fridgeDoor.position.set(-0.425, 0, 0.32);
  box(fridgeDoor, [0.85, 2.0, 0.08], [0.425, 1.0, 0.04], fridgeWhite);
  box(fridgeDoor, [0.04, 0.6, 0.03], [0.74, 1.2, 0.095], shelfMetal);
  box(fridgeDoor, [0.22, 0.1, 0.01], [0.3, 1.75, 0.085], new MeshBasicMaterial({ color: "#0f2a22" }));
  fridge.add(fridgeDoor);
  fridge.position.set(SIDE_X - 0.42, 0, FRIDGE_Z);
  fridge.rotation.y = -Math.PI / 2;
  root.add(fridge);
  blocks(SIDE_X - 0.85, SIDE_X, FRIDGE_Z - 0.45, FRIDGE_Z + 0.45);
}
function steelCap() {
  return solid("#c9d0d3", { roughness: 0.25, metalness: 1 });
}

// ----- Lights -----
// Sky and floor bounce, then one overhead light that casts the shadows.
root.add(new HemisphereLight("#eef3f4", "#565c5a", 0.85));
const overhead = new DirectionalLight("#fff8ee", 2.1);
overhead.position.set(1.5, 12, 5.2);
overhead.target.position.set(0, 0, WALL_Z + 5);
overhead.castShadow = true;
overhead.shadow.mapSize.set(2048, 2048);
overhead.shadow.camera.left = -14;
overhead.shadow.camera.right = 14;
overhead.shadow.camera.top = 13;
overhead.shadow.camera.bottom = -11;
overhead.shadow.camera.near = 1;
overhead.shadow.camera.far = 30;
overhead.shadow.bias = -0.0004;
overhead.shadow.normalBias = 0.03;
overhead.shadow.radius = 5;
root.add(overhead, overhead.target);
// A softer light from the other side, without shadows, so the front wall and the benches on it are lit too.
const fill = new DirectionalLight("#eef3f4", 0.9);
fill.position.set(-2, 9, WALL_Z - 4);
fill.target.position.set(0, 1, FRONT_Z);
root.add(fill, fill.target);
// The glow of the monitors on the desk, and of the hot sample through the microscope's window.
// They are added to the desk and the microscope further down, so they move with them.
const monitorGlow = new PointLight("#9fe8d0", 1.6, 4, 2);
monitorGlow.position.set(0.7, 1.8, WALL_Z + 1.1);
const sampleLight = new PointLight("#ff9a4a", 1.6, 4, 2);
sampleLight.position.set(4.25, 1.6, WALL_Z + 2.5);

// ----- Stations: the clickable objects -----
type Station = {
  id: string;
  group: Group;
  // Holds the object, its click box, outline and label. Turning and moving it puts the object on another wall.
  place: Group;
  // How far it is turned about the vertical: 0 on the back wall, where every object is first built.
  turn: number;
  hit: Mesh;
  outline: LineSegments;
  label: Sprite;
  centre: Vector3;
  // Where the camera looks when the object is selected, if that is not its centre.
  aim?: Vector3;
  width: number;
  distance: number;
  glow: number;
  // True for the games. They have no label over them, so they do not compete with the real content.
  quiet?: boolean;
};
const stations: Station[] = [];

// A label is a pill sized to its own text, however long, so the words never run past its ends.
const measure = document.createElement("canvas").getContext("2d")!;
const LABEL_FONT = "500 40px 'Geist Mono', ui-monospace, Menlo, monospace";
function makeLabel(text: string) {
  const words = text.toUpperCase();
  measure.font = LABEL_FONT;
  // The mono font may still be loading, in which case a wider fallback is drawn: allow for that.
  const textWidth = Math.max(measure.measureText(words).width, words.length * 25);
  const width = Math.ceil(textWidth + 76);
  const texture = drawn(width + 16, 112, (ctx) => {
    ctx.font = LABEL_FONT;
    ctx.fillStyle = "rgba(8, 12, 11, 0.86)";
    ctx.beginPath();
    ctx.roundRect(8, 20, width, 72, 36);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // Squeezed to fit as a last resort, if the fallback font turns out wider still.
    ctx.fillText(words, 8 + width / 2, 58, width - 44);
  });
  const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true, depthTest: false, color: LABEL_IDLE.clone() }));
  // Half a metre tall, and as wide as the pill needs.
  sprite.scale.set((0.5 * (width + 16)) / 112, 0.5, 1);
  sprite.renderOrder = 10;
  return sprite;
}

// size and centre describe the box a click must land in. distance is how close the camera comes.
function station(id: string, label: string, centre: [number, number, number], size: [number, number, number], distance: number) {
  const place = new Group();
  root.add(place);
  const group = new Group();
  place.add(group);

  const hit = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial());
  hit.position.set(...centre);
  hit.visible = false;
  hit.userData.id = id;
  place.add(hit);

  const outline = new LineSegments(
    new EdgesGeometry(new BoxGeometry(size[0] + 0.12, size[1] + 0.12, size[2] + 0.12)),
    new LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0 })
  );
  outline.position.set(...centre);
  place.add(outline);

  const tag = makeLabel(label);
  tag.position.set(centre[0], centre[1] + size[1] / 2 + 0.36, centre[2] + size[2] / 2);
  place.add(tag);

  const entry: Station = { id, group, place, turn: 0, hit, outline, label: tag, centre: new Vector3(...centre), width: size[0], distance, glow: 0 };
  stations.push(entry);
  return group;
}

// Bench tops are black epoxy resin, as in a working lab. Frames are powder-coated steel.
const wood = solid("#17191a", { roughness: 0.32 });
const dark = solid("#121516", { roughness: 0.45 });
// Brushed metal: fine streaks along the surface, light and dark.
const brushed = drawn(256, 256, (ctx) => {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 256);
  for (let streak = 0; streak < 700; streak++) {
    const shade = Math.random() < 0.5 ? 0 : 255;
    ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${Math.random() * 0.1})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 30 + Math.random() * 120, 1);
  }
});
brushed.wrapS = brushed.wrapT = RepeatWrapping;
const frame = solid("#8d9598", { roughness: 0.45, metalness: 0.6, map: brushed });
const steel = solid("#c9d0d3", { roughness: 0.26, metalness: 1, map: brushed });
const steelDark = solid("#8b9498", { roughness: 0.34, metalness: 1, map: brushed });
// Wood with a grain: long wavy lines of a darker tone, and a few knots.
function grained(base: string, dark: string, options: Record<string, unknown> = {}) {
  const texture = drawn(512, 512, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = dark;
    for (let line = 0; line < 70; line++) {
      const y = (line * 512) / 70 + Math.random() * 5;
      ctx.globalAlpha = 0.12 + Math.random() * 0.3;
      ctx.lineWidth = 0.6 + Math.random() * 1.8;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) ctx.lineTo(x, y + Math.sin(x / 70 + line) * 3.5);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.3;
    for (let knot = 0; knot < 3; knot++) {
      ctx.beginPath();
      ctx.ellipse(80 + knot * 170, 110 + ((knot * 190) % 330), 15, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  return new MeshStandardMaterial({ map: texture, roughness: 0.5, metalness: 0, ...options });
}
const oak = grained("#c9a25d", "#7d5a26");
const walnut = grained("#6b4226", "#2e1a0c");
const corkBoard = new MeshStandardMaterial({ map: surface("#9c7850", 0.22, [3, 2]), roughness: 1 });
const whiteboardFrame = solid("#c4c9cb", { roughness: 0.35, metalness: 0.8 });

// --- Poster board: talks and posters ---
{
  const group = station("posters", "Talks & posters", [-5.6, 2.05, WALL_Z + 0.1], [2.7, 2.1, 0.2], 4.9);
  box(group, [2.7, 2.1, 0.08], [-5.6, 2.05, WALL_Z + 0.04], solid("#b08a5c", { roughness: 0.7 }));
  box(group, [2.54, 1.94, 0.04], [-5.6, 2.05, WALL_Z + 0.09], corkBoard);
  // Nine sheets in three rows, each a real talk or poster: what it was, its title, the meeting, the
  // place and the date, and nothing else. Each is picked from the full list by its title and meeting.
  const sheets: [kind: "oral" | "poster", title: string, event: string][] = [
    ["oral", "Molecular Interactions at Organic-Inorganic Interfaces: Formation of Kagome-like Lattices", "American Physical Society March Meeting"],
    ["oral", "Water-Gas Shift Reaction Mechanisms on Ligand Coordinated Pt-Single Atom Catalyst: insights from DFT", "AVS 70th International Symposium and Exhibition"],
    ["oral", "The use of high-performance computers in studying chemical reactions and novel structure formation on surfaces", "UCF Research Computing Symposium"],
    ["poster", "Ligand Coordinated Pt Single-Atom Catalyst for Hydrogen Production", "Dynamics at Surfaces Gordon Research Conference"],
    ["poster", "Florida Prison Education Project - Physics and Everyday Thinking", "AAPT Winter Conference"],
    ["poster", "A Generalized Phase Resetting Method for Phase-Locked Modes Prediction", "CNS - Organization for Computational Neurosciences"],
    ["poster", "Ligand Coordinated Pt Single-Atom Catalyst Allows Heteroatom Bond Formation During Water-Gas Shift Reaction", "796 WE-Heraeus-Seminar"],
    ["oral", "Interplay of the metal surface electronic state and non-covalent molecular bonds in synergistic molecular assembly formation on Au(111)", "American Physical Society March Meeting"],
    ["oral", "Determination of Location of Pt Single Atom Catalyst on the Ce2O(110) Surface: first principles investigation", "American Chemical Society March Meeting"],
  ];
  const tints = ["#3ddc97", "#4db8ff", "#ffb020"];
  sheets.forEach(([kind, title, event], index) => {
    const same = (text: string, other: string) => text.trim().toLowerCase() === other.toLowerCase();
    const list = presentationData[kind];
    // The meeting's name can be longer in the list than it is here, so it is matched by how it starts.
    const shown = list.find((item) => same(item.title, title) && item.event.toLowerCase().startsWith(event.toLowerCase())) ?? list.find((item) => same(item.title, title));
    const tint = tints[(index + Math.floor(index / 3)) % 3];
    const sheet = drawn(448, 320, (ctx) => {
      ctx.fillStyle = "#f3f5f1";
      ctx.fillRect(0, 0, 448, 320);
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, 448, 34);
      ctx.textBaseline = "top";
      ctx.fillStyle = "#10201a";
      ctx.font = "700 17px 'Geist Mono', ui-monospace, monospace";
      ctx.fillText(kind === "oral" ? "TALK" : "POSTER", 20, 9);
      ctx.fillStyle = "#1c2a25";
      ctx.font = "700 23px 'Geist', system-ui, sans-serif";
      const titleEnd = wrapText(ctx, shown?.title.trim() ?? "", 20, 48, 408, 27, 6);
      // The meeting, the place and the date sit at the foot of the sheet.
      ctx.font = "600 17px 'Geist', system-ui, sans-serif";
      ctx.fillStyle = "#33443d";
      const eventEnd = wrapText(ctx, shown?.event ?? "", 20, Math.max(titleEnd + 12, 226), 408, 21, 2);
      ctx.font = "500 16px 'Geist Mono', ui-monospace, monospace";
      ctx.fillStyle = "#5c6a64";
      ctx.fillText(`${shown?.location ?? ""} · ${shown?.date ?? ""}`, 20, Math.min(eventEnd + 4, 294), 408);
    });
    const x = -6.42 + (index % 3) * 0.82;
    const y = 2.65 - Math.floor(index / 3) * 0.6;
    picture(group, [0.76, 0.543], [x, y, WALL_Z + 0.12], sheet);
    // A pin through the top of the sheet.
    const head = new Mesh(new SphereGeometry(0.014, 12, 8), solid(index % 2 ? "#1f4d8a" : "#c0392b", { roughness: 0.3 }));
    head.position.set(x, y + 0.245, WALL_Z + 0.13);
    group.add(head);
  });
}

// --- Papers on a table: publications ---
{
  const group = station("papers", "Publications", [-5.6, 0.75, WALL_Z + 1.25], [2.5, 1.5, 1.3], 4.4);
  box(group, [2.4, 0.1, 1.1], [-5.6, 1.0, WALL_Z + 1.25], wood);
  for (const x of [-6.65, -4.55]) for (const z of [0.82, 1.68]) box(group, [0.07, 0.95, 0.07], [x, 0.475, WALL_Z + z], frame);
  // The top sheet of each stack is the first page of a real paper: journal, title and its figure.
  const frontPage = (index: number) => {
    const paper = publicationData[index];
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 496;
    const ctx = canvas.getContext("2d")!;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const draw = (figure?: HTMLImageElement) => {
      ctx.fillStyle = "#f6f7f3";
      ctx.fillRect(0, 0, 384, 496);
      ctx.textBaseline = "top";
      ctx.fillStyle = "#0b7a53";
      ctx.font = "600 17px 'Geist Mono', ui-monospace, Menlo, monospace";
      ctx.fillText(`${paper?.journal ?? ""} · ${paper?.date ?? ""}`.toUpperCase(), 26, 26, 332);
      ctx.fillStyle = "#1c2421";
      ctx.font = "700 23px 'Geist', system-ui, sans-serif";
      const titleEnd = wrapText(ctx, paper?.title ?? "", 26, 56, 332, 28, 5);
      textLines(ctx, 26, titleEnd + 16, 150, 14, "#9aa29d", 15);
      if (figure) ctx.drawImage(figure, 196, titleEnd + 16, 162, (162 * figure.height) / figure.width);
      else {
        ctx.fillStyle = "#d9e6df";
        ctx.fillRect(196, titleEnd + 16, 162, 130);
      }
      texture.needsUpdate = true;
    };
    draw();
    if (paper?.image_url) {
      const figure = new Image();
      figure.onload = () => draw(figure);
      figure.src = `/${paper.image_url}`;
    }
    return texture;
  };
  const pages = [frontPage(0), frontPage(1), frontPage(2)];
  const paper = solid("#e9ece7", { roughness: 1 });
  [
    [-6.25, 0.12, 0.18, 8],
    [-5.55, -0.2, 0.08, 5],
    [-4.9, 0.3, 0.14, 11],
  ].forEach(([x, turn, shift, sheets], stackIndex) => {
    const height = sheets * 0.012;
    const stack = box(group, [0.5, height, 0.66], [x, 1.05 + height / 2, WALL_Z + 1.2 + shift], paper);
    stack.rotation.y = turn;
    const top = picture(group, [0.5, 0.66], [x, 1.052 + height, WALL_Z + 1.2 + shift], pages[stackIndex]);
    top.rotation.set(-Math.PI / 2, 0, turn);
  });
}

// --- Whiteboard: how I build systems, the numbers, how I work and the toolbox ---
{
  const group = station("whiteboard", "How I build", [-2.5, 1.9, WALL_Z + 0.1], [2.5, 1.6, 0.2], 4.4);
  box(group, [2.5, 1.6, 0.06], [-2.5, 1.9, WALL_Z + 0.03], whiteboardFrame);
  const sketch = drawn(768, 480, (ctx) => {
    ctx.fillStyle = "#eef1ed";
    ctx.fillRect(0, 0, 768, 480);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#1e2b26";
    ctx.fillStyle = "#1e2b26";
    ctx.font = "600 26px 'Geist', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const nodes: [number, number, string][] = [
      [120, 130, "Sources"],
      [384, 130, "Workflows"],
      [648, 130, "Warehouse"],
      [384, 330, "Models"],
      [648, 330, "Apps"],
    ];
    nodes.forEach(([x, y, name]) => {
      ctx.strokeRect(x - 92, y - 42, 184, 84);
      ctx.fillText(name, x, y);
    });
    const arrow = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      const angle = Math.atan2(y2 - y1, x2 - x1);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - 18 * Math.cos(angle - 0.45), y2 - 18 * Math.sin(angle - 0.45));
      ctx.lineTo(x2 - 18 * Math.cos(angle + 0.45), y2 - 18 * Math.sin(angle + 0.45));
      ctx.fill();
    };
    arrow(212, 130, 288, 130);
    arrow(476, 130, 552, 130);
    arrow(384, 172, 384, 284);
    arrow(648, 172, 648, 284);
    arrow(476, 330, 552, 330);
    ctx.strokeStyle = "#0b7a53";
    ctx.beginPath();
    ctx.moveTo(40, 430);
    ctx.bezierCurveTo(160, 400, 220, 450, 330, 425);
    ctx.stroke();
  });
  const board = picture(group, [2.36, 1.46], [-2.5, 1.9, WALL_Z + 0.07], sketch);
  // A whiteboard is glossy.
  (board.material as MeshStandardMaterial).roughness = 0.3;
  box(group, [1.2, 0.05, 0.1], [-2.5, 1.08, WALL_Z + 0.1], whiteboardFrame);
}

// ----- A keyboard and a mouse, shared by every computer in the building -----
// Keyboard: an aluminium body tilted toward the typist, with rows of separate keycaps drawn on top.
// `at` is the middle of the keyboard on the desk's surface.
let keyTexture: CanvasTexture | null = null;
function keyboardAt(parent: Group, at: [number, number, number]) {
  const keyboard = new Group();
  keyboard.position.set(at[0], at[1], at[2]);
  keyboard.rotation.x = 0.07;
  box(keyboard, [0.66, 0.022, 0.24], [0, 0.016, 0], solid("#2b3033", { roughness: 0.35, metalness: 0.7 }));
  keyTexture ??= drawn(660, 240, (ctx) => {
    ctx.fillStyle = "#1c2023";
    ctx.fillRect(0, 0, 660, 240);
    // Five rows. Each list is the width of every key in that row, in key units.
    const rows = [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
      [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
      [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.2],
      [2.3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.7],
      [1.3, 1.3, 1.3, 6.2, 1.3, 1.3, 1.3, 1.3],
    ];
    const unit = 42;
    rows.forEach((row, rowIndex) => {
      let x = 16;
      for (const width of row) {
        const w = width * unit - 5;
        ctx.fillStyle = "#3a4044";
        ctx.beginPath();
        ctx.roundRect(x, 14 + rowIndex * 43, w, 38, 6);
        ctx.fill();
        // A lighter top face, so each cap reads as raised.
        ctx.fillStyle = "#4a5156";
        ctx.beginPath();
        ctx.roundRect(x + 3, 16 + rowIndex * 43, w - 6, 30, 5);
        ctx.fill();
        x += width * unit;
      }
    });
  });
  const top = picture(keyboard, [0.64, 0.23], [0, 0.0285, 0], keyTexture);
  top.rotation.x = -Math.PI / 2;
  (top.material as MeshStandardMaterial).roughness = 0.6;
  parent.add(keyboard);
}
// Mouse: a rounded body on a mat, with a split for the two buttons and a scroll wheel.
// `at` is the middle of the mat on the desk's surface.
function mouseAt(parent: Group, at: [number, number, number]) {
  box(parent, [0.3, 0.006, 0.26], [at[0], at[1] + 0.003, at[2]], solid("#15181a", { roughness: 1 }));
  const mouse = new Group();
  mouse.position.set(at[0], at[1] + 0.006, at[2] + 0.01);
  const shell = new Mesh(new SphereGeometry(1, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), solid("#2b3033", { roughness: 0.3, metalness: 0.2 }));
  shell.scale.set(0.05, 0.036, 0.085);
  mouse.add(shell);
  box(mouse, [0.003, 0.004, 0.07], [0, 0.03, -0.045], solid("#0c0e0f")).rotation.x = 0.42;
  const wheel = tube(mouse, 0.011, 0.012, [0, 0.031, -0.04], solid("#7d888d", { roughness: 0.4, metalness: 0.6 }), "x");
  wheel.userData.noShadow = true;
  parent.add(mouse);
}

// --- Desk and computer: software and data engineering work ---
// How much higher the seats the scientist uses are than a plain 0.5 m chair.
const SEAT_LIFT = 0.08;
// The task chairs at the two computers are higher again: the desks they stand at are tall.
const DESK_SEAT_LIFT = 0.17;
// A task chair on a five-star base, its back to the room.
function taskChair(parent: Group, x: number, z: number) {
  const fabric = solid("#2b3238", { roughness: 0.95 });
  const chair = new Group();
  chair.position.set(x, 0, z);
  chair.rotation.y = Math.PI;
  box(chair, [0.48, 0.08, 0.46], [0, 0.5 + DESK_SEAT_LIFT, 0], fabric);
  box(chair, [0.44, 0.5, 0.06], [0, 0.88 + DESK_SEAT_LIFT, -0.22], fabric);
  box(chair, [0.05, 0.3, 0.03], [0, 0.6 + DESK_SEAT_LIFT, -0.25], dark);
  tube(chair, 0.03, 0.36 + DESK_SEAT_LIFT, [0, 0.28 + DESK_SEAT_LIFT / 2, 0], frame);
  for (let spoke = 0; spoke < 5; spoke++) {
    const angle = (spoke / 5) * Math.PI * 2;
    const arm = box(chair, [0.3, 0.035, 0.045], [Math.cos(angle) * 0.15, 0.09, Math.sin(angle) * 0.15], dark);
    arm.rotation.y = -angle;
    tube(chair, 0.035, 0.03, [Math.cos(angle) * 0.3, 0.035, Math.sin(angle) * 0.3], dark, "x");
  }
  parent.add(chair);
}
const CHAIR_X = 0.55;
// The office desk stands against the wall: DESK_Z is the middle of its top.
const DESK_Z = WALL_Z + 0.7;
const CHAIR_Z = WALL_Z + 1.98;
let screenTexture: CanvasTexture | null = null;
let screenCtx: CanvasRenderingContext2D | null = null;
{
  const group = station("computer", "Software & data work", [0.7, 1.15, DESK_Z], [3.3, 2.3, 1.5], 5.2);
  box(group, [3.2, 0.1, 1.3], [0.7, 1.0, DESK_Z], walnut);
  const cabinet = solid("#dfe3e1", { roughness: 0.55 });
  for (const x of [-0.6, 2.0]) {
    box(group, [0.55, 0.92, 1.15], [x, 0.49, DESK_Z], cabinet);
    // Three drawer fronts with handles.
    for (let drawer = 0; drawer < 3; drawer++) {
      box(group, [0.49, 0.27, 0.012], [x, 0.2 + drawer * 0.3, DESK_Z + 0.581], solid("#eceeed", { roughness: 0.5 }));
      box(group, [0.2, 0.018, 0.02], [x, 0.29 + drawer * 0.3, DESK_Z + 0.597], frame);
    }
  }
  // A task chair, pushed back from the desk.
  taskChair(group, CHAIR_X, CHAIR_Z);
  // Two monitors, angled slightly toward the chair.
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 400;
  screenCtx = canvas.getContext("2d");
  screenTexture = new CanvasTexture(canvas);
  screenTexture.colorSpace = SRGBColorSpace;
  const code = drawn(640, 400, (ctx) => {
    ctx.fillStyle = "#07100d";
    ctx.fillRect(0, 0, 640, 400);
    const colours = ["#3ddc97", "#8fa39a", "#4db8ff", "#8fa39a", "#ffb020"];
    for (let row = 0; row < 19; row++) {
      const indent = 24 + (row % 5 === 0 ? 0 : row % 3 === 0 ? 56 : 28);
      ctx.fillStyle = colours[row % colours.length];
      ctx.fillRect(indent, 22 + row * 19, 90 + ((row * 97) % 260), 8);
      if (row % 4 === 1) ctx.fillRect(indent + 120 + ((row * 97) % 260), 22 + row * 19, 70, 8);
    }
  });
  // The code scrolls slowly up the left monitor.
  code.wrapT = RepeatWrapping;
  codeTexture = code;
  [
    [-0.12, 0.16, code],
    [1.52, -0.16, screenTexture],
  ].forEach(([x, turn, texture]) => {
    const monitor = new Group();
    monitor.position.set(x as number, 1.05, DESK_Z - 0.3);
    monitor.rotation.y = turn as number;
    box(monitor, [1.5, 0.95, 0.06], [0, 0.72, 0], dark);
    picture(monitor, [1.4, 0.85], [0, 0.72, 0.035], texture as CanvasTexture, true);
    box(monitor, [0.1, 0.3, 0.06], [0, 0.15, -0.03], dark);
    box(monitor, [0.5, 0.03, 0.26], [0, 0.015, 0], dark);
    group.add(monitor);
  });
  keyboardAt(group, [0.62, 1.05, DESK_Z + 0.32]);
  mouseAt(group, [1.32, 1.05, DESK_Z + 0.32]);
  // The tower stands on the floor under the desk, beside the right-hand drawers, clear of the monitors.
  box(group, [0.22, 0.46, 0.46], [1.52, 0.23, DESK_Z - 0.1], dark);
  box(group, [0.03, 0.03, 0.01], [1.52, 0.38, DESK_Z + 0.132], new MeshBasicMaterial({ color: ACCENT }));
}

// The right-hand monitor shows a pipeline run: a row of tasks that complete one after another.
function drawScreen(elapsed: number) {
  if (!screenCtx || !screenTexture) return;
  const ctx = screenCtx;
  ctx.fillStyle = "#07100d";
  ctx.fillRect(0, 0, 640, 400);
  ctx.fillStyle = "#8fa39a";
  ctx.fillRect(28, 26, 200, 10);
  const rows = 6;
  const progress = (elapsed * 0.9) % (rows + 2);
  for (let row = 0; row < rows; row++) {
    const y = 70 + row * 50;
    const done = progress > row + 1;
    const running = !done && progress > row;
    ctx.fillStyle = done ? "#3ddc97" : running ? "#ffb020" : "#25322d";
    ctx.beginPath();
    ctx.arc(46, y + 12, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a2521";
    ctx.fillRect(80, y, 520, 24);
    ctx.fillStyle = done ? "#1f8f63" : "#b9801f";
    if (done || running) ctx.fillRect(80, y, 520 * (done ? 1 : progress - row), 24);
  }
  screenTexture.needsUpdate = true;
}
drawScreen(0);

// --- Award plaques on the wall ---
{
  const group = station("awards", "Awards", [0.7, 2.05, WALL_Z + 0.1], [2.5, 1.8, 0.2], 4.6);
  // The six plaques on the wall in the room, in two rows of three, chosen by name. The full list
  // opens when the wall is used.
  const wallAwards = [
    "UCF Order of the Pegasus",
    "AVS NSTD Graduate Student",
    "Resolv Cluster International Research Fellowship",
    "UCF Physics Department Student of the Year Award",
    "AVS Dorothy M. and Earl S. Hoffman Travel Grant",
    "Outstanding Undergraduate Research",
  ].map((name) => grantsAndAwards.find((award) => award.name === name));
  const tints = ["#ffb020", "#4db8ff", "#3ddc97", "#3ddc97", "#ffb020", "#4db8ff"];
  tints.forEach((tint, index) => {
    const x = -0.1 + (index % 3) * 0.8;
    const y = index < 3 ? 2.5 : 1.6;
    // A plaque: a walnut board with a bevelled edge, and an engraved brass plate screwed to it.
    box(group, [0.68, 0.82, 0.05], [x, y, WALL_Z + 0.03], solid("#3d2413", { roughness: 0.45 }));
    box(group, [0.62, 0.76, 0.02], [x, y, WALL_Z + 0.06], solid("#5c391f", { roughness: 0.4 }));
    const certificate = drawn(256, 320, (ctx) => {
      const brass = ctx.createLinearGradient(0, 0, 256, 320);
      brass.addColorStop(0, "#e9cf86");
      brass.addColorStop(0.45, "#c9a44c");
      brass.addColorStop(0.7, "#f0dc9c");
      brass.addColorStop(1, "#b98f3a");
      ctx.fillStyle = brass;
      ctx.fillRect(0, 0, 256, 320);
      // Brushed lines across the metal.
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      for (let line = 0; line < 320; line += 3) ctx.fillRect(0, line, 256, 1);
      // The seal: a ring in the badge's colour around an engraved star.
      ctx.strokeStyle = tint;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(128, 92, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#4a3610";
      ctx.beginPath();
      for (let spike = 0; spike < 10; spike++) {
        const radius = spike % 2 ? 12 : 28;
        const angle = (spike / 10) * Math.PI * 2 - Math.PI / 2;
        ctx.lineTo(128 + Math.cos(angle) * radius, 92 + Math.sin(angle) * radius);
      }
      ctx.fill();
      // The award's name and year, engraved.
      const award = wallAwards[index];
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.font = "700 21px Georgia, 'Times New Roman', serif";
      const nameEnd = wrapText(ctx, award?.name ?? "", 128, 158, 212, 25, 4);
      ctx.font = "700 18px Georgia, 'Times New Roman', serif";
      ctx.fillText(award?.period ?? "", 128, Math.max(nameEnd + 8, 268), 212);
      // A screw in each corner.
      for (const [sx, sy] of [[16, 16], [240, 16], [16, 304], [240, 304]]) {
        ctx.fillStyle = "#7a5a1c";
        ctx.beginPath();
        ctx.arc(sx, sy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f3dfa0";
        ctx.fillRect(sx - 5, sy - 1, 10, 2);
      }
    });
    const plate = picture(group, [0.5, 0.64], [x, y, WALL_Z + 0.072], certificate);
    // Polished metal, so it catches the room's light.
    (plate.material as MeshStandardMaterial).metalness = 0.75;
    (plate.material as MeshStandardMaterial).roughness = 0.32;
  });
}

// --- Scanning tunnelling microscope: the career path ---
// Centre of the microscope's monitor, in the coordinates the microscope is built in.
const STM_SCREEN: [number, number, number] = [5.0, 1.95, WALL_Z + 2.05];
let stmTexture: CanvasTexture | null = null;
let stmCtx: CanvasRenderingContext2D | null = null;
let stmImage: HTMLCanvasElement | null = null;

// The finished image: a surface of atoms in false colour, with the six career stops as a ring of
// bright molecules and standing waves inside the ring, as in the career scan itself.
function stmPicture() {
  const image = document.createElement("canvas");
  image.width = 512;
  image.height = 300;
  const ctx = image.getContext("2d")!;
  ctx.fillStyle = "#2a1203";
  ctx.fillRect(0, 0, 512, 300);
  const blob = (x: number, y: number, radius: number, colour: string) => {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, colour);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };
  // The lattice of surface atoms.
  for (let row = 0; row < 26; row++) {
    for (let col = 0; col < 40; col++) blob(col * 13.5 + (row % 2) * 6.75, row * 11.7 + 4, 7, "rgba(214, 120, 30, 0.55)");
  }
  // Standing waves inside the ring.
  for (let ring = 1; ring <= 4; ring++) {
    ctx.strokeStyle = `rgba(255, 190, 90, ${0.34 - ring * 0.06})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(256, 150, ring * 19, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The six stops.
  for (let stop = 0; stop < 6; stop++) {
    const angle = (stop / 6) * Math.PI * 2 - Math.PI / 2;
    const x = 256 + Math.cos(angle) * 104;
    const y = 150 + Math.sin(angle) * 104;
    blob(x, y, 30, "rgba(255, 244, 205, 1)");
    blob(x, y, 15, "rgba(255, 255, 255, 1)");
  }
  return image;
}

// The monitor shows the image being built up line by line, then holds it for a moment.
function drawStmScreen(elapsed: number) {
  if (!stmCtx || !stmTexture) return;
  stmImage ??= stmPicture();
  const ctx = stmCtx;
  ctx.fillStyle = "#0b0d0e";
  ctx.fillRect(0, 0, 512, 340);
  const done = Math.min(1, ((elapsed * 0.16) % 1.35) / 1);
  const rows = Math.round(300 * done);
  ctx.drawImage(stmImage, 0, 0, 512, rows, 0, 40, 512, rows);
  if (done < 1) {
    ctx.fillStyle = "#fff3c4";
    ctx.fillRect(0, 40 + rows, 512, 2);
  }
  ctx.fillStyle = "#151a1c";
  ctx.fillRect(0, 0, 512, 40);
  ctx.fillStyle = "#3ddc97";
  ctx.font = "600 20px 'Geist Mono', ui-monospace, Menlo, monospace";
  ctx.textBaseline = "middle";
  ctx.fillText(done < 1 ? `STM · scanning ${Math.round(done * 100)}%` : "STM · scan complete", 14, 21);
  stmTexture.needsUpdate = true;
}
let sampleGlow: MeshBasicMaterial | null = null;
{
  const group = station("stm", "Career path", [4.1, 1.5, WALL_Z + 1.4], [2.5, 3.0, 1.7], 5.6);
  // A heavy table on thick legs, the kind that keeps vibration away from the instrument.
  box(group, [2.4, 0.22, 1.5], [4.4, 0.95, WALL_Z + 1.4], solid("#3c4346", { roughness: 0.35, metalness: 0.7 }));
  for (const x of [3.45, 5.35]) for (const z of [0.85, 1.95]) tube(group, 0.12, 0.84, [x, 0.42, WALL_Z + z], solid("#2a2f31", { roughness: 0.5, metalness: 0.5 }));
  // Main chamber with flanges, a load lock out to the side, and a cryostat on top.
  tube(group, 0.52, 1.0, [4.3, 1.56, WALL_Z + 1.4], steel);
  tube(group, 0.6, 0.07, [4.3, 2.08, WALL_Z + 1.4], steelDark);
  tube(group, 0.6, 0.07, [4.3, 1.08, WALL_Z + 1.4], steelDark);
  tube(group, 0.3, 0.75, [4.3, 2.5, WALL_Z + 1.4], steel);
  tube(group, 0.36, 0.06, [4.3, 2.9, WALL_Z + 1.4], steelDark);
  tube(group, 0.2, 0.8, [5.1, 1.56, WALL_Z + 1.4], steel, "x");
  tube(group, 0.26, 0.06, [5.5, 1.56, WALL_Z + 1.4], steelDark, "x");
  tube(group, 0.07, 0.5, [3.62, 1.78, WALL_Z + 1.4], steelDark, "x");
  // Viewport on the front: through it, the sample glows.
  const rim = new Mesh(new TorusGeometry(0.24, 0.045, 12, 40), steelDark);
  rim.position.set(4.3, 1.56, WALL_Z + 1.93);
  group.add(rim);
  sampleGlow = new MeshBasicMaterial({ color: "#ff9a4a" });
  tube(group, 0.21, 0.04, [4.3, 1.56, WALL_Z + 1.91], sampleGlow, "z");
  // A monitor on an arm beside the chamber shows the image as it is scanned.
  {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 340;
    stmCtx = canvas.getContext("2d");
    stmTexture = new CanvasTexture(canvas);
    stmTexture.colorSpace = SRGBColorSpace;
    stmTexture.anisotropy = 4;
    const x = STM_SCREEN[0] + 0.3; // this group is shifted 0.3 to the left further down
    tube(group, 0.03, 0.75, [x, 1.43, STM_SCREEN[2] - 0.1], dark);
    box(group, [1.0, 0.68, 0.05], [x, STM_SCREEN[1], STM_SCREEN[2] - 0.03], dark);
    picture(group, [0.92, 0.6], [x, STM_SCREEN[1], STM_SCREEN[2]], stmTexture, true);
  }
  // Controller box beside the chamber.
  box(group, [0.5, 0.36, 0.5], [5.15, 1.24, WALL_Z + 1.85], solid("#151b1a"));
  for (let light = 0; light < 3; light++) {
    box(group, [0.05, 0.05, 0.02], [5.02 + light * 0.12, 1.3, WALL_Z + 2.11], new MeshBasicMaterial({ color: light === 1 ? "#ffb020" : ACCENT }));
  }
}

// --- Door: contact ---
// The microscope was laid out 0.3 to the right of where it now stands.
stations[stations.length - 1].group.position.x = -0.3;
// The door swings open on its right edge, and three scientists walk in from the lit corridor behind it.
// Each one carries a sign for one way to get in touch.
const DOOR_X = 6.9;
const doorLeaf = new Group();
{
  // The door is the way out of the lab: using it goes back to the home page.
  const group = station("door", "Exit", [DOOR_X, 1.6, WALL_Z + 0.1], [1.5, 3.2, 0.25], 5.6);
  box(group, [1.4, 2.9, 0.06], [DOOR_X, 1.45, WALL_Z + 0.03], solid("#d5d9d7", { roughness: 0.5 }));
  picture(group, [1.2, 2.75], [DOOR_X, 1.4, WALL_Z + 0.065], drawn(64, 128, (ctx) => {
    const light = ctx.createLinearGradient(0, 0, 0, 128);
    light.addColorStop(0, "#fff6dc");
    light.addColorStop(1, "#c9b98f");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 64, 128);
  }), true);
  // The leaf is built to the left of its hinge, so turning the group swings it into the room.
  doorLeaf.position.set(DOOR_X + 0.6, 0, WALL_Z + 0.11);
  box(doorLeaf, [1.2, 2.75, 0.06], [-0.6, 1.4, 0], solid("#55646b", { roughness: 0.55 }));
  box(doorLeaf, [0.34, 0.7, 0.02], [-0.6, 2.05, 0.035], solid("#1b2a2e", { roughness: 0.08, metalness: 0.4 }));
  tube(doorLeaf, 0.045, 0.12, [-1.05, 1.3, 0.06], steel, "z");
  group.add(doorLeaf);
  const sign = drawn(256, 72, (ctx) => {
    ctx.fillStyle = "#0d2219";
    ctx.fillRect(0, 0, 256, 72);
    ctx.fillStyle = "#3ddc97";
    ctx.font = "600 38px 'Geist Mono', ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("EXIT", 128, 38);
  });
  picture(group, [0.9, 0.25], [DOOR_X, 3.08, WALL_Z + 0.08], sign, true);
}

type Visitor = {
  id: string;
  group: Group;
  hit: Mesh;
  label: Sprite;
  legs: Mesh[];
  stand: Vector3;
  delay: number;
  arrived: number;
  lift: number;
  facing: number;
};
const visitors: Visitor[] = [];
const CORRIDOR = new Vector3(DOOR_X, 0, WALL_Z - 1.3);
const THRESHOLD = new Vector3(DOOR_X, 0, WALL_Z + 0.9);

const HEAD_HEIGHT = 1.62;
const WAIST = 0.92;
const labCoat = solid("#e9ece8", { roughness: 0.85 });
const trouserCloth = solid("#262d33", { roughness: 0.9 });
const shoeLeather = solid("#15181a", { roughness: 0.5 });
const shirtCloth = solid("#3f5566", { roughness: 0.9 });

// A scientist in a lab coat and glasses, 1.75 tall with ordinary adult proportions, facing +z.
// Legs and arms hang from groups at the hip and shoulder so they swing from the joint, and the head
// is its own group so it can tilt to look at things.
// casual: a colour for an ordinary top. Given one, the figure wears that with trousers and no lab
// coat or safety glasses: a student, not a scientist.
function person(skin: string, hair: string, tintColour: string, carrying: boolean, casual?: string) {
  const group = new Group();
  const coatCloth = casual ? solid(casual, { roughness: 0.9 }) : labCoat;
  const skinTone = solid(skin, { roughness: 0.65 });

  // Legs bend at the hip and the knee, so the figure can walk and sit.
  const knees: Group[] = [];
  const legs = [-0.085, 0.085].map((x) => {
    const hip = new Group();
    hip.position.set(x, 0.88, 0);
    const thigh = new Mesh(new CapsuleGeometry(0.066, 0.3, 6, 16), trouserCloth);
    thigh.position.y = -0.2;
    hip.add(thigh);
    // The lower coat is split into a panel over each thigh that moves with the leg, as an open lab
    // coat does. A single rigid skirt would let the legs swing out through it.
    const panel = new Mesh(new CylinderGeometry(0.112, 0.128, 0.46, 20), coatCloth);
    panel.scale.set(1, 1, 0.9);
    panel.position.set(Math.sign(x) * 0.012, -0.17, 0);
    if (!casual) hip.add(panel);
    const knee = new Group();
    knee.position.y = -0.42;
    const shin = new Mesh(new CapsuleGeometry(0.056, 0.3, 6, 16), trouserCloth);
    shin.position.y = -0.2;
    knee.add(shin);
    const shoe = new Mesh(new CapsuleGeometry(0.05, 0.14, 6, 12), shoeLeather);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.42, 0.05);
    knee.add(shoe);
    // A sole under the shoe, and the trouser hem over its top.
    box(knee, [0.1, 0.02, 0.25], [0, -0.465, 0.05], solid("#0a0b0c", { roughness: 0.9 }));
    const hem = new Mesh(new CylinderGeometry(0.062, 0.066, 0.05, 16), trouserCloth);
    hem.position.y = -0.37;
    knee.add(hem);
    hip.add(knee);
    knees.push(knee);
    group.add(hip);
    return hip;
  });

  // A band of coat around the hips joins the chest to the two leg panels.
  const band = new Mesh(new CylinderGeometry(0.172, 0.2, 0.2, 28), coatCloth);
  band.scale.z = 0.66;
  band.position.y = 0.86;
  if (!casual) group.add(band);

  // Everything above the waist turns about the hips, so the figure can bend forward.
  const upper = new Group();
  upper.position.y = WAIST;
  group.add(upper);
  const chest = new Mesh(new CylinderGeometry(0.185, 0.17, 0.56, 28), coatCloth);
  chest.scale.z = 0.6;
  chest.position.y = 1.17 - WAIST;
  upper.add(chest);
  // Shirt and the line where the coat closes.
  if (!casual) {
    box(upper, [0.09, 0.16, 0.01], [0, 1.37 - WAIST, 0.106], shirtCloth);
    box(upper, [0.006, 0.5, 0.006], [0, 1.1 - WAIST, 0.118], solid("#aeb4b0"));
  }
  const neck = new Mesh(new CylinderGeometry(0.045, 0.05, 0.1, 16), skinTone);
  neck.position.y = 1.49 - WAIST;
  upper.add(neck);

  const elbows: Group[] = [];
  const arms = [-1, 1].map((side) => {
    const shoulder = new Group();
    shoulder.position.set(side * 0.225, 1.4 - WAIST, 0);
    shoulder.add(new Mesh(new SphereGeometry(0.062, 16, 12), coatCloth));
    const upperArm = new Mesh(new CapsuleGeometry(0.047, 0.22, 6, 12), coatCloth);
    upperArm.position.y = -0.15;
    shoulder.add(upperArm);
    const elbow = new Group();
    elbow.position.y = -0.3;
    const fore = new Mesh(new CapsuleGeometry(0.042, 0.2, 6, 12), coatCloth);
    fore.position.y = -0.13;
    elbow.add(fore);
    // A cuff, then the hand: a flat palm, four fingers and a thumb on the inside.
    const cuff = new Mesh(new CylinderGeometry(0.044, 0.046, 0.03, 14), coatCloth);
    cuff.position.y = -0.245;
    elbow.add(cuff);
    const hand = new Mesh(new SphereGeometry(0.04, 14, 10), skinTone);
    hand.scale.set(0.5, 1.05, 0.95);
    hand.position.y = -0.29;
    elbow.add(hand);
    for (let finger = 0; finger < 4; finger++) {
      const digit = new Mesh(new CapsuleGeometry(0.0085, 0.038 - Math.abs(finger - 1.5) * 0.006, 4, 8), skinTone);
      digit.position.set(0, -0.345, -0.027 + finger * 0.018);
      digit.rotation.x = -0.18;
      elbow.add(digit);
    }
    const thumb = new Mesh(new CapsuleGeometry(0.0095, 0.028, 4, 8), skinTone);
    thumb.position.set(-side * 0.012, -0.305, 0.045);
    thumb.rotation.x = 0.75;
    elbow.add(thumb);
    shoulder.add(elbow);
    elbows.push(elbow);
    // Holding a sign: upper arms forward, forearms level. Otherwise the arms hang with a slight bend.
    shoulder.rotation.x = carrying ? -0.55 : 0;
    shoulder.rotation.z = side * (carrying ? 0.12 : 0.07);
    elbow.rotation.x = carrying ? -1.0 : -0.12;
    upper.add(shoulder);
    return shoulder;
  });

  const head = new Group();
  head.position.set(0, HEAD_HEIGHT - WAIST, 0);
  upper.add(head);
  const skull = new Mesh(new SphereGeometry(0.112, 28, 20), skinTone);
  skull.scale.set(0.88, 1.1, 0.98);
  head.add(skull);
  const top = new Mesh(new SphereGeometry(0.118, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), solid(hair, { roughness: 1 }));
  top.scale.set(0.9, 1.08, 1);
  top.position.set(0, 0.012, -0.012);
  head.add(top);
  for (const x of [-0.1, 0.1]) {
    const ear = new Mesh(new SphereGeometry(0.022, 10, 8), skinTone);
    ear.position.set(x, 0, 0);
    head.add(ear);
  }
  // The face: eyes with brows, a nose and a mouth.
  const faceDark = new MeshBasicMaterial({ color: "#1a1513" });
  for (const x of [-0.04, 0.04]) {
    const white = new Mesh(new SphereGeometry(0.0155, 12, 10), solid("#f4f1ea", { roughness: 0.3 }));
    white.scale.set(1.15, 0.8, 0.5);
    white.position.set(x, 0.02, 0.097);
    head.add(white);
    const pupil = new Mesh(new SphereGeometry(0.0075, 10, 8), faceDark);
    pupil.position.set(x, 0.02, 0.105);
    head.add(pupil);
    const brow = box(head, [0.04, 0.007, 0.008], [x, 0.047, 0.1], solid(hair, { roughness: 1 }));
    brow.rotation.z = -Math.sign(x) * 0.12;
  }
  const nose = new Mesh(new SphereGeometry(0.016, 12, 10), skinTone);
  nose.scale.set(0.8, 1.25, 1);
  nose.position.set(0, -0.012, 0.108);
  head.add(nose);
  box(head, [0.042, 0.006, 0.006], [0, -0.056, 0.098], new MeshBasicMaterial({ color: "#7a3b33" }));
  // Hair down the back of the head, and a collar at the neck.
  const back = new Mesh(new SphereGeometry(0.116, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.72), solid(hair, { roughness: 1 }));
  back.scale.set(0.9, 1.08, 1);
  back.rotation.x = -0.9;
  back.position.set(0, 0.004, -0.016);
  head.add(back);
  const collar = new Mesh(new TorusGeometry(0.056, 0.014, 8, 20), coatCloth);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.455 - WAIST;
  upper.add(collar);
  // Safety glasses: a thin frame and two lightly tinted lenses.
  if (!casual) {
    box(head, [0.2, 0.012, 0.012], [0, 0.04, 0.1], new MeshBasicMaterial({ color: "#1a2220" }));
    for (const x of [-0.045, 0.045]) {
      box(head, [0.07, 0.042, 0.008], [x, 0.02, 0.104], new MeshStandardMaterial({ color: tintColour, transparent: true, opacity: 0.55, roughness: 0.1 }));
    }
  }
  return { group, legs, knees, arms, elbows, upper, head };
}

// Every seated student, so the frame loop can move them: looking up, writing, raising a hand.
const students: { head: Group; arms: Group[]; elbows: Group[]; upper: Group; reach: [number, number]; turn: number }[] = [];
// A student sitting down: a smaller figure in ordinary clothes, thighs level, hands resting forward.
// seatTop is the height of the seat they are on. They face +z unless turned.
// reach is the shoulder and elbow angles that rest the hands on top of the desk in front of them. The
// default suits the classroom desks, with the upper arms nearly down and the forearms level.
function seatedStudent(parent: Group, at: [number, number], facing: number, seatTop: number, top: string, skin: string, hair: string, reach: [number, number] = [-0.56, -1.42]) {
  const student = person(skin, hair, "#000000", false, top);
  const SIZE = 0.9;
  student.group.scale.setScalar(SIZE);
  student.group.position.set(at[0], seatTop + 0.066 - 0.88 * SIZE, at[1]);
  student.group.rotation.y = facing;
  student.upper.rotation.x = 0.12;
  for (const index of [0, 1]) {
    student.legs[index].rotation.x = -1.5;
    student.knees[index].rotation.x = 1.5;
    student.arms[index].rotation.x = reach[0];
    student.elbows[index].rotation.x = reach[1];
  }
  student.head.rotation.x = 0.18;
  parent.add(student.group);
  students.push({ ...student, reach, turn: students.length });
  return student;
}

function visitor(id: string, name: string, glyph: string, stand: [number, number], skin: string, hair: string, tintColour: string, delay: number) {
  const { group, legs } = person(skin, hair, tintColour, true);
  // The sign.
  const card = drawn(256, 200, (ctx) => {
    ctx.fillStyle = "#f7f6f0";
    ctx.fillRect(0, 0, 256, 200);
    ctx.fillStyle = tintColour;
    ctx.fillRect(0, 0, 256, 14);
    ctx.fillStyle = "#1b1f1d";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 84px 'Geist', system-ui, sans-serif";
    ctx.fillText(glyph, 128, 92);
    ctx.font = "600 34px 'Geist Mono', ui-monospace, Menlo, monospace";
    ctx.fillText(name.toUpperCase(), 128, 166);
  });
  box(group, [0.5, 0.4, 0.02], [0, 1.16, 0.4], solid("#3b2a1c"));
  picture(group, [0.46, 0.36], [0, 1.16, 0.412], card);
  group.position.copy(CORRIDOR);
  root.add(group);

  const hit = new Mesh(new BoxGeometry(0.8, 2.0, 0.9), new MeshBasicMaterial());
  hit.visible = false;
  hit.userData.contact = id;
  root.add(hit);

  const label = makeLabel(name);
  label.scale.multiplyScalar(0.76);
  (label.material as SpriteMaterial).opacity = 0;
  root.add(label);

  visitors.push({ id, group, hit, label, legs, stand: new Vector3(stand[0], 0, stand[1]), delay, arrived: 0, lift: 0, facing: 0 });
}
visitor("email", "Email", "@", [DOOR_X - 1.15, WALL_Z + 2.0], "#8d5a3b", "#1c1512", "#3ddc97", 0);
visitor("linkedin", "LinkedIn", "in", [DOOR_X - 0.15, WALL_Z + 2.35], "#e2b48f", "#6b4423", "#4db8ff", 0.55);
visitor("github", "GitHub", "</>", [DOOR_X + 0.85, WALL_Z + 2.0], "#c08a5e", "#2b2b2b", "#ffb020", 1.1);

// ----- The resident scientist -----
// One scientist stays in the room. When an object is picked they walk over, look at it, and then it opens.
// Each spot is where they stand, a little to one side so the object stays in view.
const VIEWING_SPOTS: Record<string, [number, number]> = {
  posters: [-5.6, WALL_Z + 1.6],
  papers: [-6.3, WALL_Z + 2.45],
  whiteboard: [-1.75, WALL_Z + 1.35],
  computer: [1.75, WALL_Z + 2.6],
  awards: [0.7, WALL_Z + 1.5],
  stm: [5.15, WALL_Z + 2.85],
};
// Furniture that belongs to an object is noted in the same back-wall coordinates the object is built
// in, and moved to its wall along with it further down.
const benchBlocks: [string, number, number, number, number][] = [
  ["papers", -6.85, -4.35, WALL_Z, WALL_Z + 1.85],
  ["computer", -0.95, 2.35, WALL_Z, WALL_Z + 1.7],
  ["stm", 2.85, 5.35, WALL_Z, WALL_Z + 2.2],
];
VIEWING_SPOTS.whiteboard = [-2.5, WALL_Z + 1.7];

// --- Two benches that are physics games. They are built here and stand against the front wall. ---
const ISLAND_Z = WALL_Z + 0.85;
{
  // Optical table: a laser, mirrors on posts and a detector, with the beam drawn between them.
  const group = station("laser", "Laser table · game", [-4.6, 1.15, ISLAND_Z], [2.7, 1.5, 1.4], 4.8);
  const top = new MeshStandardMaterial({
    map: surface("#2c3134", 0.06, [10, 5], (ctx, size) => {
      ctx.fillStyle = "#0a0c0d";
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }),
    roughness: 0.4,
    metalness: 0.7,
  });
  box(group, [2.6, 0.14, 1.3], [-4.6, 0.98, ISLAND_Z], top);
  for (const x of [-5.75, -3.45]) for (const z of [-0.5, 0.5]) box(group, [0.1, 0.91, 0.1], [x, 0.455, ISLAND_Z + z], frame);
  box(group, [2.3, 0.06, 0.06], [-4.6, 0.25, ISLAND_Z - 0.5], frame);
  box(group, [2.3, 0.06, 0.06], [-4.6, 0.25, ISLAND_Z + 0.5], frame);
  // The laser head.
  box(group, [0.5, 0.16, 0.18], [-5.45, 1.17, ISLAND_Z + 0.3], dark);
  box(group, [0.02, 0.05, 0.05], [-5.19, 1.17, ISLAND_Z + 0.3], new MeshBasicMaterial({ color: "#ff4338" }));
  // Mirrors on posts, and the beam path between them: [x, z] on the table.
  const beamPath: [number, number][] = [[-5.2, 0.3], [-3.8, 0.3], [-3.8, -0.35], [-5.0, -0.35], [-5.0, 0.0], [-4.35, 0.0]];
  beamPath.slice(1, -1).forEach(([x, z], index) => {
    tube(group, 0.025, 0.14, [x, 1.12, ISLAND_Z + z], steel);
    const mirror = box(group, [0.2, 0.16, 0.02], [x, 1.2, ISLAND_Z + z], solid("#dfeef5", { roughness: 0.05, metalness: 1 }));
    mirror.rotation.y = (index % 2 === 0 ? 1 : -1) * (Math.PI / 4);
  });
  const beamGlow = new MeshBasicMaterial({ color: "#ff4338" });
  for (let leg = 0; leg < beamPath.length - 1; leg++) {
    const [fromX, fromZ] = beamPath[leg];
    const [toX, toZ] = beamPath[leg + 1];
    const along = fromZ === toZ ? "x" : "z";
    const length = Math.abs(along === "x" ? toX - fromX : toZ - fromZ);
    tube(group, 0.008, length, [(fromX + toX) / 2, 1.2, ISLAND_Z + (fromZ + toZ) / 2], beamGlow, along);
  }
  // The detector the beam ends on.
  box(group, [0.14, 0.2, 0.2], [-4.27, 1.17, ISLAND_Z], dark);
  tube(group, 0.05, 0.02, [-4.345, 1.2, ISLAND_Z], solid("#3b4a52", { roughness: 0.1, metalness: 0.8 }), "x");
  benchBlocks.push(["laser", -5.95, -3.25, WALL_Z, ISLAND_Z + 0.7]);
  VIEWING_SPOTS.laser = [-4.6, ISLAND_Z + 1.15];
}
let scopeTexture: CanvasTexture | null = null;
let scopeCtx: CanvasRenderingContext2D | null = null;
{
  // Electronics bench: an oscilloscope with a live trace, a signal generator and a coil of cable.
  const group = station("scope", "Oscilloscope · game", [4.4, 1.15, ISLAND_Z], [2.5, 1.5, 1.3], 4.6);
  box(group, [2.4, 0.08, 1.1], [4.4, 1.0, ISLAND_Z], wood);
  for (const x of [3.3, 5.5]) for (const z of [-0.45, 0.45]) box(group, [0.07, 0.96, 0.07], [x, 0.48, ISLAND_Z + z], frame);
  box(group, [2.2, 0.05, 0.9], [4.4, 0.3, ISLAND_Z], solid("#d9dddb", { roughness: 0.6 }));
  // The oscilloscope, facing the camera.
  box(group, [0.95, 0.6, 0.5], [4.0, 1.34, ISLAND_Z - 0.1], solid("#cfd3d1", { roughness: 0.5 }));
  box(group, [0.97, 0.62, 0.03], [4.0, 1.34, ISLAND_Z + 0.15], solid("#2b3134", { roughness: 0.5 }));
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 256;
  scopeCtx = canvas.getContext("2d");
  scopeTexture = new CanvasTexture(canvas);
  scopeTexture.colorSpace = SRGBColorSpace;
  picture(group, [0.56, 0.42], [3.84, 1.36, ISLAND_Z + 0.167], scopeTexture, true);
  for (let knob = 0; knob < 6; knob++) {
    tube(group, 0.035, 0.04, [4.24 + (knob % 2) * 0.13, 1.5 - Math.floor(knob / 2) * 0.15, ISLAND_Z + 0.18], dark, "z");
  }
  // The signal generator beside it.
  box(group, [0.7, 0.26, 0.45], [5.0, 1.17, ISLAND_Z - 0.1], solid("#3a4246", { roughness: 0.5 }));
  box(group, [0.3, 0.1, 0.01], [4.85, 1.2, ISLAND_Z + 0.13], new MeshBasicMaterial({ color: "#123a2a" }));
  for (const x of [5.1, 5.24]) tube(group, 0.03, 0.04, [x, 1.2, ISLAND_Z + 0.14], dark, "z");
  const cable = new Mesh(new TorusGeometry(0.14, 0.016, 8, 28), solid("#15181a", { roughness: 0.7 }));
  cable.rotation.x = Math.PI / 2;
  cable.position.set(4.75, 1.06, ISLAND_Z + 0.36);
  group.add(cable);
  benchBlocks.push(["scope", 3.15, 5.65, WALL_Z, ISLAND_Z + 0.6]);
  VIEWING_SPOTS.scope = [4.4, ISLAND_Z + 1.1];
}
// The trace on the oscilloscope in the room: a sine wave that drifts across the screen.
function drawScope(elapsed: number) {
  if (!scopeCtx || !scopeTexture) return;
  const ctx = scopeCtx;
  ctx.fillStyle = "#03110b";
  ctx.fillRect(0, 0, 384, 256);
  ctx.strokeStyle = "rgba(61, 220, 151, 0.22)";
  ctx.lineWidth = 1;
  for (let line = 1; line < 8; line++) {
    ctx.beginPath();
    ctx.moveTo(line * 48, 0);
    ctx.lineTo(line * 48, 256);
    ctx.moveTo(0, line * 32);
    ctx.lineTo(384, line * 32);
    ctx.stroke();
  }
  ctx.strokeStyle = "#3ddc97";
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = 0; x <= 384; x += 4) {
    const y = 128 - 78 * Math.sin(x * 0.045 + elapsed * 3);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  scopeTexture.needsUpdate = true;
}
drawScope(0);
// Start on the finished image, which is also what stays up when motion is reduced.
drawStmScreen(6.5);
// At two objects the scientist does more than look: they sit at the computer, and pick a paper up
// off the table. They stand square to the wall for these.
// They stand between the desk and the chair, then sit back onto the seat.
const SIT_BACK = 0.36;
VIEWING_SPOTS.computer = [CHAIR_X, CHAIR_Z - SIT_BACK];
// To reach that gap without walking through the chair, they come in from its left side, and leave the same way.
const APPROACH: Record<string, [number, number]> = { computer: [CHAIR_X - 0.62, CHAIR_Z - SIT_BACK] };
benchBlocks.push(["computer", CHAIR_X - 0.26, CHAIR_X + 0.26, CHAIR_Z - 0.25, CHAIR_Z + 0.3]);

// At the microscope they stand at its monitor, a little to one side so the image stays in view.
VIEWING_SPOTS.stm = [STM_SCREEN[0] + 0.42, WALL_Z + 2.95];
VIEWING_SPOTS.papers = [-5.55, WALL_Z + 2.12];
// faceRoom: they do it facing into the room, with the wall behind them, as at the podium.
const ACTIONS: Record<string, { kind: "sit" | "peer" | "pick" | "call" | "open"; seconds: number; faceRoom?: boolean }> = {
  fridge: { kind: "open", seconds: 1.3 },
  shelf: { kind: "open", seconds: 1.4 },
  tutoring: { kind: "sit", seconds: 0.9 },
  teaching: { kind: "pick", seconds: 1.8, faceRoom: true },
  phone: { kind: "call", seconds: 0.9 },
  "phone-lab": { kind: "call", seconds: 0.9 },
  computer: { kind: "sit", seconds: 0.9 },
  research: { kind: "sit", seconds: 0.9 },
  papers: { kind: "pick", seconds: 1.8 },
};
// --- Atomic force microscope: the things done for fun ---
{
  const AFM_X = 50;
  const group = station("afm", "AFM · for fun", [AFM_X, 1.2, WALL_Z + 0.8], [2.3, 1.7, 1.4], 4.6);
  // A heavy bench, with the microscope on a granite slab to keep it still.
  box(group, [2.2, 0.1, 1.2], [AFM_X, 1.0, WALL_Z + 0.8], wood);
  for (const x of [-1.0, 1.0]) for (const z of [0.3, 1.3]) box(group, [0.08, 0.95, 0.08], [AFM_X + x, 0.475, WALL_Z + z], frame);
  box(group, [0.9, 0.12, 0.8], [AFM_X - 0.45, 1.11, WALL_Z + 0.8], solid("#3a3d40", { roughness: 0.25, metalness: 0.2 }));
  // The scanner head on two pillars, bridging the sample stage.
  for (const x of [-0.3, 0.3]) box(group, [0.12, 0.34, 0.3], [AFM_X - 0.45 + x, 1.34, WALL_Z + 0.75], steelDark);
  box(group, [0.78, 0.2, 0.42], [AFM_X - 0.45, 1.6, WALL_Z + 0.78], solid("#e3e6e4", { roughness: 0.4 }));
  box(group, [0.3, 0.02, 0.02], [AFM_X - 0.45, 1.56, WALL_Z + 0.995], new MeshBasicMaterial({ color: "#4db8ff" }));
  // The optical microscope tube on top, used to line the cantilever up.
  tube(group, 0.07, 0.42, [AFM_X - 0.45, 1.9, WALL_Z + 0.78], dark);
  tube(group, 0.09, 0.06, [AFM_X - 0.45, 2.13, WALL_Z + 0.78], steel);
  // The sample: a gold disc on the stage, with the cantilever's laser spot on it.
  tube(group, 0.16, 0.03, [AFM_X - 0.45, 1.185, WALL_Z + 0.8], solid("#d9b45a", { roughness: 0.3, metalness: 0.9 }));
  tube(group, 0.012, 0.3, [AFM_X - 0.45, 1.35, WALL_Z + 0.8], new MeshBasicMaterial({ color: "#ff4338" }));
  // The monitor: a height image in the blue-to-gold colours AFM software uses.
  const image = drawn(384, 256, (ctx) => {
    ctx.fillStyle = "#06121f";
    ctx.fillRect(0, 0, 384, 256);
    for (let row = 0; row < 64; row++) {
      for (let col = 0; col < 96; col++) {
        const height =
          Math.sin(col * 0.21 + row * 0.07) * 0.5 + Math.sin(row * 0.33 - col * 0.05) * 0.35 + Math.sin((col + row) * 0.6) * 0.15;
        const level = (height + 1) / 2;
        ctx.fillStyle = `rgb(${Math.round(20 + 235 * level)}, ${Math.round(60 + 150 * level)}, ${Math.round(140 - 90 * level)})`;
        ctx.fillRect(col * 4, 24 + row * 3.625, 4, 4);
      }
    }
    ctx.fillStyle = "#0d1a26";
    ctx.fillRect(0, 0, 384, 24);
    ctx.fillStyle = "#4db8ff";
    ctx.font = "600 15px 'Geist Mono', ui-monospace, Menlo, monospace";
    ctx.textBaseline = "middle";
    ctx.fillText("AFM · height · tapping mode", 10, 13);
  });
  tube(group, 0.03, 0.5, [AFM_X + 0.55, 1.3, WALL_Z + 0.6], dark);
  box(group, [0.86, 0.6, 0.05], [AFM_X + 0.55, 1.72, WALL_Z + 0.62], dark);
  picture(group, [0.8, 0.53], [AFM_X + 0.55, 1.72, WALL_Z + 0.65], image, true);
  // The line the tip is scanning, moving down the picture.
  afmLine = box(group, [0.8, 0.008, 0.002], [AFM_X + 0.55, 1.72, WALL_Z + 0.654], new MeshBasicMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.85 }));
  keyboardAt(group, [AFM_X + 0.45, 1.05, WALL_Z + 1.17]);
  mouseAt(group, [AFM_X + 0.96, 1.05, WALL_Z + 1.17]);
  benchBlocks.push(["afm", AFM_X - 1.15, AFM_X + 1.15, WALL_Z, WALL_Z + 1.45]);
  VIEWING_SPOTS.afm = [AFM_X + 0.1, WALL_Z + 2.1];
}

// --- Two free-standing benches in the middle of the room, each another physics game ---
let pendulumArm: Group | null = null;
{
  // A pendulum on a tall stand.
  const X = 60;
  const group = station("pendulum", "Pendulum · game", [X, 1.25, WALL_Z + 0.7], [1.9, 2.4, 1.2], 4.8);
  box(group, [1.8, 0.1, 1.1], [X, 1.0, WALL_Z + 0.7], wood);
  for (const x of [-0.8, 0.8]) for (const z of [0.25, 1.15]) box(group, [0.08, 0.95, 0.08], [X + x, 0.475, WALL_Z + z], frame);
  box(group, [0.5, 0.04, 0.4], [X, 1.07, WALL_Z + 0.7], steelDark);
  tube(group, 0.025, 1.35, [X - 0.2, 1.76, WALL_Z + 0.7], steel);
  tube(group, 0.02, 0.5, [X + 0.03, 2.42, WALL_Z + 0.7], steel, "x");
  pendulumArm = new Group();
  pendulumArm.position.set(X + 0.24, 2.42, WALL_Z + 0.7);
  tube(pendulumArm, 0.006, 0.95, [0, -0.475, 0], dark);
  const bob = new Mesh(new SphereGeometry(0.09, 24, 16), solid("#d9b45a", { roughness: 0.2, metalness: 1 }));
  bob.position.y = -0.98;
  pendulumArm.add(bob);
  group.add(pendulumArm);
  // A ruler behind it to read the swing against.
  box(group, [0.9, 0.06, 0.01], [X + 0.24, 1.3, WALL_Z + 0.45], solid("#e9e2c0", { roughness: 0.8 }));
  benchBlocks.push(["pendulum", X - 0.95, X + 0.95, WALL_Z + 0.1, WALL_Z + 1.3]);
  VIEWING_SPOTS.pendulum = [X - 0.5, WALL_Z + 2.0];
}
{
  // An electron beam tube between two coils: the coils' magnetic field bends the beam.
  const X = 70;
  const group = station("beam", "Beam & magnet · game", [X, 1.25, WALL_Z + 0.7], [1.9, 1.7, 1.2], 4.4);
  box(group, [1.8, 0.1, 1.1], [X, 1.0, WALL_Z + 0.7], wood);
  for (const x of [-0.8, 0.8]) for (const z of [0.25, 1.15]) box(group, [0.08, 0.95, 0.08], [X + x, 0.475, WALL_Z + z], frame);
  const copper = solid("#b87333", { roughness: 0.35, metalness: 0.9 });
  for (const z of [0.42, 0.98]) {
    const coil = new Mesh(new TorusGeometry(0.36, 0.045, 12, 40), copper);
    coil.position.set(X, 1.5, WALL_Z + z);
    group.add(coil);
    box(group, [0.1, 0.12, 0.08], [X, 1.1, WALL_Z + z], dark);
  }
  // The glass bulb between them, with the beam curving inside.
  const glass = new MeshStandardMaterial({ color: "#cfe9f4", transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1 });
  const bulb = new Mesh(new SphereGeometry(0.27, 28, 20), glass);
  bulb.position.set(X, 1.5, WALL_Z + 0.7);
  bulb.userData.noShadow = true;
  group.add(bulb);
  const ring = new Mesh(new TorusGeometry(0.15, 0.008, 8, 40), new MeshBasicMaterial({ color: "#7df9c6" }));
  ring.position.set(X, 1.52, WALL_Z + 0.7);
  ring.rotation.y = Math.PI / 2;
  group.add(ring);
  box(group, [0.4, 0.22, 0.3], [X - 0.6, 1.16, WALL_Z + 0.75], solid("#3a4246", { roughness: 0.5 }));
  tube(group, 0.03, 0.04, [X - 0.6, 1.2, WALL_Z + 0.92], dark, "z");
  benchBlocks.push(["beam", X - 0.95, X + 0.95, WALL_Z + 0.1, WALL_Z + 1.3]);
  VIEWING_SPOTS.beam = [X + 0.45, WALL_Z + 2.0];
}

// --- Wall phone: contact ---
// A phone on the wall to the right of the computer. The scientist lifts the handset to make contact.
const wallHandsets: Record<string, Group> = {};
const handsetShape = () => {
  const handset = new Group();
  const plastic = solid("#1c2023", { roughness: 0.4 });
  box(handset, [0.07, 0.3, 0.05], [0, 0, 0], plastic);
  box(handset, [0.085, 0.085, 0.075], [0, 0.125, 0.012], plastic);
  box(handset, [0.085, 0.085, 0.075], [0, -0.125, 0.012], plastic);
  return handset;
};
// There is one in the office and one in the lab. Each is built here against the back wall and placed in its room below.
function wallPhone(id: string, X: number) {
  const group = station(id, "Contact", [X, 1.55, WALL_Z + 0.12], [0.9, 1.1, 0.3], 3.6);
  VIEWING_SPOTS[id] = [X - 0.15, WALL_Z + 1.15];
  box(group, [0.34, 0.5, 0.07], [X, 1.55, WALL_Z + 0.035], solid("#e3e6e4", { roughness: 0.4 }));
  // Keypad and a small lit display.
  picture(group, [0.2, 0.24], [X + 0.03, 1.47, WALL_Z + 0.072], drawn(160, 192, (ctx) => {
    ctx.fillStyle = "#cfd4d2";
    ctx.fillRect(0, 0, 160, 192);
    ctx.fillStyle = "#3a4246";
    for (let key = 0; key < 12; key++) {
      ctx.beginPath();
      ctx.roundRect(14 + (key % 3) * 46, 12 + Math.floor(key / 3) * 44, 38, 34, 7);
      ctx.fill();
    }
  }));
  box(group, [0.2, 0.06, 0.012], [X + 0.03, 1.68, WALL_Z + 0.076], new MeshBasicMaterial({ color: "#3ddc97" }));
  // The handset on its cradle, and the coiled cord hanging below.
  const onCradle = handsetShape();
  onCradle.position.set(X - 0.12, 1.55, WALL_Z + 0.1);
  group.add(onCradle);
  wallHandsets[id] = onCradle;
  for (let loop = 0; loop < 6; loop++) {
    const coil = new Mesh(new TorusGeometry(0.022, 0.006, 6, 14), solid("#1c2023", { roughness: 0.6 }));
    coil.position.set(X - 0.12 + Math.sin(loop * 0.9) * 0.012, 1.34 - loop * 0.04, WALL_Z + 0.09);
    coil.rotation.x = Math.PI / 2;
    group.add(coil);
  }
  // A small "contact" sign above it.
  picture(group, [0.5, 0.14], [X, 1.95, WALL_Z + 0.02], drawn(250, 70, (ctx) => {
    ctx.fillStyle = "#0d2219";
    ctx.fillRect(0, 0, 250, 70);
    ctx.fillStyle = "#3ddc97";
    ctx.font = "600 32px 'Geist Mono', ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SAY HELLO", 125, 37);
  }), true);
}
wallPhone("phone", 90);
wallPhone("phone-lab", 92);

// --- Lanyard rack: certifications as ID badges ---
// A rail of hooks on the wall. Each certification held is a badge on a lanyard. Each one still being
// worked toward is an empty hook. The list is the site's own certifications file, read when the room loads.
{
  const X = 80;
  const group = station("badges", "Certifications", [X, 1.5, WALL_Z + 0.12], [2.2, 1.3, 0.25], 4.2);
  VIEWING_SPOTS.badges = [X, WALL_Z + 1.5];
  box(group, [2.1, 0.09, 0.03], [X, 2.0, WALL_Z + 0.015], solid("#5c391f", { roughness: 0.45 }));
  const strapTints = ["#1f8f63", "#2f6fb0", "#b0572f", "#7a4fb0"];
  const hang = (held: { name: string; image?: string }[], waiting: number) => {
    const total = Math.max(1, held.length + waiting);
    const gap = Math.min(0.3, 1.9 / total);
    for (let hook = 0; hook < total; hook++) {
      const x = X - ((total - 1) * gap) / 2 + hook * gap;
      // The hook: a peg sticking out of the rail.
      tube(group, 0.014, 0.09, [x, 2.0, WALL_Z + 0.07], steel, "z");
      if (hook >= held.length) continue;
      // The lanyard: two straps down to a clip, then the badge.
      const strap = solid(strapTints[hook % strapTints.length], { roughness: 0.9 });
      for (const side of [-1, 1]) {
        const half = box(group, [0.016, 0.36, 0.006], [x + side * 0.03, 1.82, WALL_Z + 0.1], strap);
        half.rotation.z = side * 0.17;
      }
      box(group, [0.03, 0.035, 0.012], [x, 1.635, WALL_Z + 0.1], steelDark);
      const cert = held[hook];
      const canvas = document.createElement("canvas");
      canvas.width = 200;
      canvas.height = 280;
      const ctx = canvas.getContext("2d")!;
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      const draw = (emblem?: HTMLImageElement) => {
        ctx.fillStyle = "#fbfbf7";
        ctx.fillRect(0, 0, 200, 280);
        ctx.fillStyle = strapTints[hook % strapTints.length];
        ctx.fillRect(0, 0, 200, 40);
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 20px 'Geist Mono', ui-monospace, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("CERTIFIED", 100, 21);
        if (emblem) ctx.drawImage(emblem, 40, 52, 120, 120);
        ctx.fillStyle = "#1c2421";
        ctx.font = "700 17px 'Geist', system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        wrapText(ctx, cert.name, 14, 184, 172, 21, 4);
        texture.needsUpdate = true;
      };
      draw();
      if (cert.image) {
        const emblem = new Image();
        emblem.onload = () => draw(emblem);
        emblem.src = `/images/${cert.image}`;
      }
      const card = picture(group, [0.2, 0.28], [x, 1.47, WALL_Z + 0.105], texture);
      card.castShadow = true;
      box(group, [0.21, 0.29, 0.006], [x, 1.47, WALL_Z + 0.1], solid("#dfe3e1", { roughness: 0.4 }));
    }
  };
  fetch("/images/certs.json")
    .then((response) => response.json())
    .then((data) => hang(data.have ?? [], (data.next?.length ?? 0) + (data.want?.length ?? 0)))
    // Without the list the rack is simply shown with bare hooks.
    .catch(() => hang([], 6));
}

// --- Exit doors for the office and the classroom ---
// Every room has its own way out. These are the same door as the lab's, built against the back wall
// and placed in their rooms below. Each swings open when it is used.
const moreDoors: { id: string; leaf: Group; clock: number }[] = [];
function exitDoor(id: string, X: number) {
  const group = station(id, "Exit", [X, 1.6, WALL_Z + 0.1], [1.5, 3.2, 0.25], 5.6);
  box(group, [1.4, 2.9, 0.06], [X, 1.45, WALL_Z + 0.03], solid("#d5d9d7", { roughness: 0.5 }));
  picture(group, [1.2, 2.75], [X, 1.4, WALL_Z + 0.065], drawn(64, 128, (ctx) => {
    const light = ctx.createLinearGradient(0, 0, 0, 128);
    light.addColorStop(0, "#fff6dc");
    light.addColorStop(1, "#c9b98f");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 64, 128);
  }), true);
  const leaf = new Group();
  leaf.position.set(X + 0.6, 0, WALL_Z + 0.11);
  box(leaf, [1.2, 2.75, 0.06], [-0.6, 1.4, 0], solid("#55646b", { roughness: 0.55 }));
  box(leaf, [0.34, 0.7, 0.02], [-0.6, 2.05, 0.035], solid("#1b2a2e", { roughness: 0.08, metalness: 0.4 }));
  tube(leaf, 0.045, 0.12, [-1.05, 1.3, 0.06], steel, "z");
  group.add(leaf);
  picture(group, [0.9, 0.25], [X, 3.08, WALL_Z + 0.08], drawn(256, 72, (ctx) => {
    ctx.fillStyle = "#0d2219";
    ctx.fillRect(0, 0, 256, 72);
    ctx.fillStyle = "#3ddc97";
    ctx.font = "600 38px 'Geist Mono', ui-monospace, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("EXIT", 128, 38);
  }), true);
  VIEWING_SPOTS[id] = [X - 0.1, WALL_Z + 1.9];
  moreDoors.push({ id, leaf, clock: 0 });
}
exitDoor("door-office", 150);
exitDoor("door-class", 160);

// --- Research workstation: the computer in the lab ---
// A standing bench with a workstation tower and a wide monitor showing a simulation running.
let simTexture: CanvasTexture | null = null;
let simCtx: CanvasRenderingContext2D | null = null;
{
  const X = 100;
  const group = station("research", "Research", [X, 1.2, WALL_Z + 0.7], [2.4, 2.2, 1.2], 4.6);
  box(group, [2.3, 0.1, 1.0], [X, 1.08, WALL_Z + 0.6], wood);
  for (const x of [-1.05, 1.05]) for (const z of [0.2, 1.0]) box(group, [0.07, 1.03, 0.07], [X + x, 0.515, WALL_Z + z], frame);
  box(group, [2.1, 0.05, 0.8], [X, 0.35, WALL_Z + 0.6], solid("#d9dddb", { roughness: 0.6 }));
  // A workstation tower with its lights, and a stack of drives.
  box(group, [0.34, 0.6, 0.6], [X + 0.85, 1.43, WALL_Z + 0.5], dark);
  for (let light = 0; light < 3; light++) box(group, [0.03, 0.03, 0.01], [X + 0.75 + light * 0.08, 1.62, WALL_Z + 0.805], new MeshBasicMaterial({ color: light === 1 ? "#4db8ff" : ACCENT }));
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 360;
  simCtx = canvas.getContext("2d");
  simTexture = new CanvasTexture(canvas);
  simTexture.colorSpace = SRGBColorSpace;
  box(group, [1.45, 0.86, 0.06], [X - 0.25, 1.75, WALL_Z + 0.42], dark);
  picture(group, [1.37, 0.78], [X - 0.25, 1.75, WALL_Z + 0.455], simTexture, true);
  box(group, [0.1, 0.25, 0.06], [X - 0.25, 1.25, WALL_Z + 0.4], dark);
  box(group, [0.45, 0.03, 0.24], [X - 0.25, 1.145, WALL_Z + 0.42], dark);
  keyboardAt(group, [X - 0.25, 1.13, WALL_Z + 0.88]);
  mouseAt(group, [X + 0.32, 1.13, WALL_Z + 0.88]);
  benchBlocks.push(["research", X - 1.2, X + 1.2, WALL_Z, WALL_Z + 1.15]);
  // A chair at the screen. The scientist sits in it, stepping in from the side as at the office desk.
  const SEAT_Z = WALL_Z + 1.73;
  taskChair(group, X - 0.25, SEAT_Z);
  benchBlocks.push(["research", X - 0.51, X + 0.01, SEAT_Z - 0.25, SEAT_Z + 0.3]);
  VIEWING_SPOTS.research = [X - 0.25, SEAT_Z - SIT_BACK];
  APPROACH.research = [X - 0.87, SEAT_Z - SIT_BACK];
}
// The workstation's screen: a lattice of atoms relaxing, with an energy trace falling as it converges.
function drawSim(elapsed: number) {
  if (!simCtx || !simTexture) return;
  const ctx = simCtx;
  ctx.fillStyle = "#06101a";
  ctx.fillRect(0, 0, 640, 360);
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 9; col++) {
      const wobble = Math.sin(elapsed * 2 + row * 0.9 + col * 0.6) * 3;
      const x = 34 + col * 38 + (row % 2) * 19 + wobble;
      const y = 40 + row * 33 + Math.cos(elapsed * 2 + col) * 2;
      ctx.fillStyle = (row + col) % 3 === 0 ? "#ffd27a" : "#4db8ff";
      ctx.beginPath();
      ctx.arc(x, y, (row + col) % 3 === 0 ? 9 : 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The energy of each step, settling toward its final value.
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.strokeRect(400, 40, 216, 150);
  ctx.strokeStyle = "#3ddc97";
  ctx.lineWidth = 3;
  ctx.beginPath();
  const steps = 1 + Math.floor((elapsed * 4) % 44);
  for (let step = 0; step <= steps; step++) {
    const x = 404 + step * 4.8;
    const y = 180 - 130 * (1 - Math.exp(-step / 9)) + Math.sin(step * 1.7) * 4 * Math.exp(-step / 12);
    if (step === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = "#8fa39a";
  ctx.font = "500 15px 'Geist Mono', ui-monospace, Menlo, monospace";
  ctx.fillText("energy per step", 402, 214);
  ctx.fillText(`ionic step ${steps} / 44`, 402, 240);
  ctx.fillStyle = "#3ddc97";
  ctx.fillText("job running on the cluster", 402, 266);
  simTexture.needsUpdate = true;
}
drawSim(0);

// --- Server rack: infrastructure ---
// --- A filing cabinet in the office: photos ---
{
  const X = 180;
  const group = station("photos", "Photos", [X, 0.7, WALL_Z + 0.33], [0.65, 1.45, 0.7], 4.2);
  const metal = solid("#8f989c", { roughness: 0.45, metalness: 0.6 });
  box(group, [0.55, 1.36, 0.62], [X, 0.68, WALL_Z + 0.31], metal);
  // Four drawers. The top one slides out while the cabinet is in use.
  for (let drawer = 0; drawer < 4; drawer++) {
    const front = new Group();
    front.position.set(X, 0.19 + drawer * 0.33, WALL_Z + 0.625);
    box(front, [0.5, 0.3, 0.02], [0, 0, 0], solid("#a4adb1", { roughness: 0.4, metalness: 0.6 }));
    box(front, [0.2, 0.025, 0.03], [0, 0.02, 0.022], frame);
    box(front, [0.14, 0.06, 0.004], [0, 0.1, 0.012], solid("#f3f0e2", { roughness: 0.8 }));
    if (drawer === 3) {
      // The drawer's body, and the tops of the folders standing in it.
      box(front, [0.46, 0.24, 0.5], [0, -0.02, -0.26], solid("#7d868a", { roughness: 0.5, metalness: 0.5 }));
      for (let folder = 0; folder < 6; folder++) box(front, [0.4, 0.05, 0.012], [0, 0.125, -0.07 - folder * 0.07], solid("#d9bf7f", { roughness: 0.9 }));
      cabinetDrawer = front;
    }
    group.add(front);
  }
  benchBlocks.push(["photos", X - 0.32, X + 0.32, WALL_Z, WALL_Z + 0.66]);
  // They stand to one side of it, away from the rack, so the open drawer can be seen.
  VIEWING_SPOTS.photos = [X + 0.6, WALL_Z + 1.35];
}
{
  const X = 110;
  const group = station("rack", "Infrastructure", [X, 1.15, WALL_Z + 0.55], [1.5, 2.3, 1.1], 4.6);
  box(group, [1.3, 2.2, 1.0], [X, 1.1, WALL_Z + 0.5], solid("#16191b", { roughness: 0.45, metalness: 0.5 }));
  // Rack units down the front, each with its own lights.
  for (let unit = 0; unit < 9; unit++) {
    const y = 2.0 - unit * 0.215;
    box(group, [1.12, 0.17, 0.02], [X, y, WALL_Z + 1.01], solid(unit % 3 === 2 ? "#2c3237" : "#22272a", { roughness: 0.4, metalness: 0.6 }));
    for (let light = 0; light < 4; light++) {
      rackLights.push(box(group, [0.03, 0.03, 0.01], [X - 0.46 + light * 0.07, y, WALL_Z + 1.025], new MeshBasicMaterial({ color: (unit + light) % 5 === 0 ? "#ffb020" : ACCENT })));
    }
    box(group, [0.5, 0.05, 0.01], [X + 0.22, y, WALL_Z + 1.025], solid("#0c0e0f", { roughness: 0.8 }));
  }
  // A loop of patch cables down one side.
  for (const [tint, offset] of [["#4db8ff", 0], ["#ffb020", 0.05], ["#3ddc97", 0.1]] as const) {
    tube(group, 0.012, 1.7, [X + 0.6 - offset * 0.2, 1.15, WALL_Z + 1.03 + offset * 0.2], new MeshBasicMaterial({ color: tint }));
  }
  benchBlocks.push(["rack", X - 0.7, X + 0.7, WALL_Z, WALL_Z + 1.05]);
  VIEWING_SPOTS.rack = [X, WALL_Z + 1.95];
}

// --- Classroom: chalkboard (teaching), tutoring table, mentoring board ---
{
  // The chalkboard, and a podium in front of it. Teaching is the podium: the scientist stands behind
  // it, facing the class, and picks up the lecture notes lying on it. The board is the backdrop.
  const X = 120;
  const PODIUM_X = X + 2.6;
  const PODIUM_Z = WALL_Z + 1.55;
  const group = station("teaching", "Teaching", [PODIUM_X, 0.85, PODIUM_Z], [1.0, 1.7, 1.0], 4.6);
  box(group, [4.6, 1.9, 0.06], [X, 2.4, WALL_Z + 0.03], solid("#6b4a2b", { roughness: 0.6 }));
  picture(group, [4.4, 1.7], [X, 2.4, WALL_Z + 0.065], drawn(1024, 400, (ctx) => {
    ctx.fillStyle = "#23382f";
    ctx.fillRect(0, 0, 1024, 400);
    ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
    for (let smear = 0; smear < 40; smear++) ctx.fillRect(Math.random() * 1024, Math.random() * 400, 120 + Math.random() * 200, 10 + Math.random() * 16);
    ctx.fillStyle = "#f3f1e6";
    ctx.font = "600 46px 'Caveat', 'Comic Sans MS', cursive";
    ctx.fillText("Physics 1 & 2", 40, 70);
    ctx.font = "500 38px 'Caveat', 'Comic Sans MS', cursive";
    ctx.fillText("F = ma", 60, 150);
    ctx.fillText("E = ½mv² + mgh", 60, 205);
    ctx.fillText("∮ E · dA = Q / ε₀", 60, 260);
    ctx.fillText("V = IR", 60, 315);
    // A block on a slope, the first picture of every mechanics course.
    ctx.strokeStyle = "#f3f1e6";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(600, 330);
    ctx.lineTo(960, 330);
    ctx.lineTo(960, 130);
    ctx.closePath();
    ctx.stroke();
    ctx.save();
    ctx.translate(790, 218);
    ctx.rotate(-0.507);
    ctx.strokeRect(-36, -52, 72, 52);
    ctx.restore();
    ctx.fillText("θ", 650, 322);
  }));
  box(group, [4.2, 0.05, 0.12], [X, 1.43, WALL_Z + 0.1], solid("#6b4a2b", { roughness: 0.6 }));
  box(group, [0.6, 1.15, 0.5], [PODIUM_X, 0.575, PODIUM_Z], walnut);
  // The reading top slopes down toward the speaker, who stands on the board side of it.
  const podiumTop = box(group, [0.7, 0.05, 0.6], [PODIUM_X, 1.17, PODIUM_Z], walnut);
  podiumTop.rotation.x = -0.18;
  // The lecture notes lying on it.
  const notes = picture(group, [0.34, 0.44], [PODIUM_X, 1.2, PODIUM_Z - 0.02], drawn(170, 220, (ctx) => {
    ctx.fillStyle = "#fbf6c9";
    ctx.fillRect(0, 0, 170, 220);
    ctx.fillStyle = "#1f4d8a";
    ctx.fillRect(14, 16, 110, 9);
    textLines(ctx, 14, 40, 140, 11, "rgba(31, 77, 138, 0.55)", 15);
  }));
  notes.rotation.x = -Math.PI / 2 - 0.18;
  benchBlocks.push(["teaching", PODIUM_X - 0.4, PODIUM_X + 0.4, PODIUM_Z - 0.3, PODIUM_Z + 0.3]);
  VIEWING_SPOTS.teaching = [PODIUM_X, PODIUM_Z - 0.82];
}
{
  // The tutoring table: two chairs, an open book and a worksheet.
  const X = 130;
  const group = station("tutoring", "Tutoring", [X, 0.9, WALL_Z + 1.4], [2.3, 1.7, 2.6], 4.8);
  // The table stands out from the wall. The student sits on the wall side, and the tutor's place is
  // on the room side, facing them across it.
  const TABLE_Z = WALL_Z + 1.45;
  box(group, [1.9, 0.08, 1.0], [X, 0.95, TABLE_Z], oak);
  for (const x of [-0.85, 0.85]) for (const z of [-0.4, 0.4]) box(group, [0.07, 0.91, 0.07], [X + x, 0.455, TABLE_Z + z], frame);
  // Two chairs: [how far from the wall the seat is, which way its back is].
  for (const [seatZ, back] of [[0.55, -1], [2.58, 1]] as const) {
    // The tutor's chair, the one the scientist sits in, is a little higher than the student's.
    const lift = back > 0 ? SEAT_LIFT : 0;
    box(group, [0.42, 0.06, 0.42], [X, 0.5 + lift, WALL_Z + seatZ], solid("#2b3238", { roughness: 0.9 }));
    box(group, [0.42, 0.5, 0.05], [X, 0.8 + lift, WALL_Z + seatZ + back * 0.2], solid("#2b3238", { roughness: 0.9 }));
    for (const lx of [-0.18, 0.18]) for (const lz of [-0.17, 0.17]) box(group, [0.035, 0.47 + lift, 0.035], [X + lx, 0.235 + lift / 2, WALL_Z + seatZ + lz], frame);
  }
  // This table is higher and further from the chair than a classroom desk, so the arms reach further.
  seatedStudent(group, [X, WALL_Z + 0.55], 0, 0.53, "#3f6fa8", "#c08a5e", "#2b1d12", [-1.15, -1.1]);
  const book = picture(group, [0.5, 0.36], [X - 0.45, 0.995, TABLE_Z], drawn(256, 184, (ctx) => {
    ctx.fillStyle = "#f6f7f3";
    ctx.fillRect(0, 0, 256, 184);
    ctx.fillStyle = "#c9ccc6";
    ctx.fillRect(126, 0, 4, 184);
    textLines(ctx, 14, 20, 96, 10, "#9aa29d", 15);
    textLines(ctx, 142, 20, 96, 6, "#9aa29d", 15);
    ctx.strokeStyle = "#0b7a53";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= 90; x += 3) ctx.lineTo(146 + x, 150 - 30 * Math.sin(x / 14));
    ctx.stroke();
  }));
  book.rotation.x = -Math.PI / 2;
  const sheet = picture(group, [0.3, 0.4], [X + 0.5, 0.993, TABLE_Z + 0.05], drawn(150, 200, (ctx) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 150, 200);
    ctx.fillStyle = "#1c2421";
    ctx.font = "600 17px 'Caveat', cursive";
    ["2x + 3 = 11", "x = 4  ✓", "d/dx x² = 2x", "∫ 2x dx = x²"].forEach((line, row) => ctx.fillText(line, 12, 34 + row * 42));
  }));
  sheet.rotation.set(-Math.PI / 2, 0, 0.12);
  benchBlocks.push(["tutoring", X - 1.0, X + 1.0, WALL_Z, WALL_Z + 1.97]);
  benchBlocks.push(["tutoring", X - 0.26, X + 0.26, WALL_Z + 2.33, WALL_Z + 2.88]);
  // The scientist sits in the tutor's chair, facing the student. They step in from the side, between
  // the chair and the table, as at the office desk.
  APPROACH.tutoring = [X - 0.62, WALL_Z + 2.58 - SIT_BACK];
  VIEWING_SPOTS.tutoring = [X, WALL_Z + 2.58 - SIT_BACK];
}
{
  // The mentoring board: a pinboard of notes and photos on the wall.
  const X = 140;
  const group = station("mentoring", "Mentoring", [X, 2.2, WALL_Z + 0.1], [3.0, 1.7, 0.25], 5.0);
  box(group, [3.0, 1.7, 0.07], [X, 2.2, WALL_Z + 0.035], solid("#b08a5c", { roughness: 0.7 }));
  box(group, [2.84, 1.54, 0.03], [X, 2.2, WALL_Z + 0.08], corkBoard);
  const notes = ["#fff3a8", "#bfe6ff", "#ffd0c2", "#c8f2d8", "#fff3a8", "#e3d2ff"];
  notes.forEach((tint, index) => {
    const note = picture(group, [0.5, 0.5], [X - 1.05 + (index % 3) * 1.05, 2.58 - Math.floor(index / 3) * 0.75, WALL_Z + 0.1], drawn(128, 128, (ctx) => {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, 128, 128);
      textLines(ctx, 14, 26, 100, 5, "rgba(0, 0, 0, 0.45)", 18);
      ctx.fillStyle = "#c0392b";
      ctx.beginPath();
      ctx.arc(64, 12, 7, 0, Math.PI * 2);
      ctx.fill();
    }));
    note.rotation.z = (index % 2 ? 1 : -1) * 0.07;
  });
  VIEWING_SPOTS.mentoring = [X, WALL_Z + 1.7];
}
// Rows of student desks in the middle of the classroom. They are scenery, and something to walk round.
for (let row = 0; row < 2; row++) {
  for (let seat = 0; seat < 2; seat++) {
    const x = CLASS_X - 2.3 + seat * 2.9;
    const z = 1.0 + row * 1.9;
    box(root, [1.1, 0.05, 0.6], [x, 0.76, z], oak);
    for (const lx of [-0.5, 0.5]) for (const lz of [-0.25, 0.25]) box(root, [0.04, 0.74, 0.04], [x + lx, 0.37, z + lz], frame);
    box(root, [0.4, 0.05, 0.4], [x, 0.46, z + 0.62], solid("#2b3238", { roughness: 0.9 }));
    box(root, [0.4, 0.42, 0.04], [x, 0.7, z + 0.82], solid("#2b3238", { roughness: 0.9 }));
    for (const lx of [-0.17, 0.17]) for (const lz of [0.46, 0.8]) box(root, [0.03, 0.44, 0.03], [x + lx, 0.22, z + lz], frame);
    blocks(x - 0.55, x + 0.55, z - 0.3, z + 0.85);
    // A student in the chair, facing the chalkboard.
    const look = [
      ["#b5483a", "#e2b48f", "#6b4423"],
      ["#3f8f6a", "#8d5a3b", "#1c1512"],
      ["#d9a441", "#c08a5e", "#2b2b2b"],
      ["#6a5acd", "#e8c2a0", "#a0522d"],
    ][row * 2 + seat];
    seatedStudent(root, [x, z + 0.62], Math.PI, 0.485, look[0], look[1], look[2]);
  }
}
// Signs over the two doorways, one facing each room.
{
  const sign = (text: string, x: number, z: number, facing: number) => {
    const plate = picture(root, [1.5, 0.34], [x + facing * 0.12, 2.82, z], drawn(440, 100, (ctx) => {
      ctx.fillStyle = "#0d2219";
      ctx.fillRect(0, 0, 440, 100);
      ctx.fillStyle = "#3ddc97";
      ctx.font = "600 46px 'Geist Mono', ui-monospace, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 220, 53);
    }), true);
    plate.rotation.y = facing * (Math.PI / 2);
  };
  sign("← OFFICE", DOORWAYS[0][0], DOORWAYS[0][1], 1);
  sign("LAB →", DOORWAYS[0][0], DOORWAYS[0][1], -1);
  sign("CLASSROOM →", DOORWAYS[1][0], DOORWAYS[1][1], -1);
  sign("← LAB", DOORWAYS[1][0], DOORWAYS[1][1], 1);
}

// --- Double-slit bench: a game, beside the laser table ---
{
  const X = 170;
  const group = station("slit", "Double slit · game", [X, 1.2, WALL_Z + 0.75], [2.5, 1.6, 1.3], 4.6);
  box(group, [2.4, 0.12, 1.1], [X, 0.98, WALL_Z + 0.7], solid("#2c3134", { roughness: 0.4, metalness: 0.7 }));
  for (const x of [-1.1, 1.1]) for (const z of [0.25, 1.15]) box(group, [0.09, 0.92, 0.09], [X + x, 0.46, WALL_Z + z], frame);
  // Left to right along the bench: the source, a plate with two slits, and the screen the pattern lands on.
  box(group, [0.4, 0.16, 0.18], [X - 0.95, 1.14, WALL_Z + 0.7], dark);
  box(group, [0.02, 0.05, 0.05], [X - 0.74, 1.14, WALL_Z + 0.7], new MeshBasicMaterial({ color: "#7df9c6" }));
  tube(group, 0.02, 0.12, [X - 0.15, 1.1, WALL_Z + 0.7], steel);
  box(group, [0.02, 0.3, 0.5], [X - 0.15, 1.3, WALL_Z + 0.7], solid("#1c2023", { roughness: 0.5 }));
  for (const z of [-0.05, 0.05]) box(group, [0.024, 0.16, 0.025], [X - 0.15, 1.3, WALL_Z + 0.7 + z], new MeshBasicMaterial({ color: "#7df9c6" }));
  const beams = new MeshBasicMaterial({ color: "#7df9c6", transparent: true, opacity: 0.45 });
  tube(group, 0.006, 0.6, [X - 0.45, 1.3, WALL_Z + 0.7], beams, "x");
  for (const lean of [-0.35, -0.12, 0.12, 0.35]) {
    const ray = tube(group, 0.005, 1.05, [X + 0.37, 1.3, WALL_Z + 0.7 + lean * 0.55], beams, "x");
    ray.rotation.y = -lean * 0.9;
  }
  tube(group, 0.02, 0.12, [X + 0.9, 1.1, WALL_Z + 0.7], steel);
  box(group, [0.03, 0.5, 0.9], [X + 0.92, 1.36, WALL_Z + 0.7], dark);
  const fringes = picture(group, [0.84, 0.44], [X + 0.9, 1.36, WALL_Z + 0.7], drawn(256, 128, (ctx) => {
    ctx.fillStyle = "#04100b";
    ctx.fillRect(0, 0, 256, 128);
    // Bright and dark bands, strongest in the middle.
    for (let x = 0; x < 256; x++) {
      const offset = (x - 128) / 128;
      const level = Math.cos(offset * 9) ** 2 * Math.exp(-offset * offset * 3);
      ctx.fillStyle = `rgba(125, 249, 198, ${level.toFixed(3)})`;
      ctx.fillRect(x, 0, 1, 128);
    }
  }), true);
  fringes.rotation.y = -Math.PI / 2;
  benchBlocks.push(["slit", X - 1.25, X + 1.25, WALL_Z + 0.1, WALL_Z + 1.3]);
  VIEWING_SPOTS.slit = [X, WALL_Z + 2.0];
}

// --- The shelf, the gas cylinders and the fridge ---
// These were built with the room, as scenery. Each gets a click box, outline and label here, laid out
// against the back wall like every other object, then moved onto the scenery it belongs to below.
station("shelf", "Resume & CV", [20, 1.2, WALL_Z + 0.3], [2.4, 2.4, 0.6], 5.2);
// Close enough to reach the box.
// They stand square in front of the box they open, a hand at each side of it.
VIEWING_SPOTS.shelf = [20.26, WALL_Z + 1.25];
station("gas", "Gas laws · game", [30, 0.85, WALL_Z + 0.3], [1.3, 1.7, 0.55], 4.2);
VIEWING_SPOTS.gas = [30, WALL_Z + 1.45];
station("fridge", "About me", [40, 1.0, WALL_Z + 0.42], [0.9, 2.0, 0.85], 4.6);
VIEWING_SPOTS.fridge = [40.12, WALL_Z + 1.95];

for (const id of ["laser", "scope", "gas", "pendulum", "beam", "slit"]) stations.find((entry) => entry.id === id)!.quiet = true;
// The exit doors each have a lit EXIT sign above them already, so they get no floating label as well.
for (const entry of stations) if (entry.id === "door" || entry.id.startsWith("door-")) entry.quiet = true;

// ----- Where each object stands -----
// Every object above is built against the back wall. Here each one is moved to its wall: "from" is its
// x position as built, "to" is the point on the wall it goes to, and "turn" faces it into the room.
const PLACES: Record<string, { from: number; to: [number, number]; turn: number }> = {
  // No object sits above or in front of another, so the scientist can walk right up to each one.
  whiteboard: { from: -2.5, to: [-6.6, WALL_Z], turn: 0 },
  // --- The office, on the left: the engineer's side of the site ---
  // Every wall of the office is used. Back wall: the computer desk and the phone, leaving the corner
  // by the doorway clear. Far wall: the shelf. Front wall: the award plaques and the server rack.
  // The wall shared with the lab: the lanyard rack, beside the doorway.
  computer: { from: 0.7, to: [-WEST_X + 2.0, WALL_Z], turn: 0 },
  phone: { from: 90, to: [-WEST_X + 4.75, WALL_Z], turn: 0 },
  shelf: { from: 20, to: [-WEST_X, 1.6], turn: Math.PI / 2 },
  awards: { from: 0.7, to: [-WEST_X + 2.4, OFFICE_FRONT], turn: Math.PI },
  rack: { from: 110, to: [-WEST_X + 6.7, OFFICE_FRONT], turn: Math.PI },
  photos: { from: 180, to: [-WEST_X + 4.75, OFFICE_FRONT], turn: Math.PI },
  badges: { from: 80, to: [-INNER, 1.6], turn: -Math.PI / 2 },
  // The office's way out, in the back wall beside the doorway to the lab.
  "door-office": { from: 150, to: [-(SIDE_X + 0.2) - 1.55, WALL_Z], turn: 0 },
  // --- The classroom, on the right: teaching, tutoring and mentoring ---
  "door-class": { from: 160, to: [EAST_X - 1.5, WALL_Z], turn: 0 },
  // Back wall, left to right: chalkboard and lectern, phone, exit door. Far wall: the tutoring table.
  // Front wall: the mentoring board.
  teaching: { from: 120, to: [CLASS_X - 2.0, WALL_Z], turn: 0 },
  tutoring: { from: 130, to: [EAST_X, 2.4], turn: -Math.PI / 2 },
  mentoring: { from: 140, to: [CLASS_X + 0.5, CLASS_FRONT], turn: Math.PI },
  // One physics demonstration, as a classroom has: the pendulum, in the front corner.
  pendulum: { from: 60, to: [INNER + 1.9, CLASS_FRONT], turn: Math.PI },
  // --- The lab, in the middle ---
  "phone-lab": { from: 92, to: [4.5, WALL_Z], turn: 0 },
  research: { from: 100, to: [1.7, WALL_Z], turn: 0 },


  // The doorway to the office is in the back corner of this wall, so the poster board starts past it.
  posters: { from: -5.6, to: [-SIDE_X, 0.7], turn: Math.PI / 2 },
  // The publications table is against the back wall, beside the second scientist.
  // The table was built 0.7 out from its wall. It is set back by 0.65 here so it stands against it.
  papers: { from: -5.6, to: [-3.35, WALL_Z - 0.65], turn: 0 },
  // The two microscopes stand in the middle of the lab, the first things seen on walking in.
  stm: { from: 4.1, to: [-2.7, 0.5], turn: 0 },
  gas: { from: 30, to: [SIDE_X, WALL_Z + 0.92], turn: -Math.PI / 2 },
  fridge: { from: 40, to: [SIDE_X, FRIDGE_Z], turn: -Math.PI / 2 },
  afm: { from: 50, to: [2.7, 0.5], turn: 0 },
  // The two in the middle face the back wall, so they are worked from the side nearer the front.
  // The four games stand in a row along the front wall, evenly spaced across its width.
  laser: { from: -4.6, to: [-SIDE_X * 0.75, LAB_FRONT], turn: Math.PI },
  slit: { from: 170, to: [-SIDE_X * 0.25, LAB_FRONT], turn: Math.PI },
  scope: { from: 4.4, to: [SIDE_X * 0.25, LAB_FRONT], turn: Math.PI },
  beam: { from: 70, to: [SIDE_X * 0.75, LAB_FRONT], turn: Math.PI },
};
// A floor point given in an object's back-wall coordinates, moved to where the object now stands.
function moved(id: string, x: number, z: number): [number, number] {
  const spot = PLACES[id];
  if (!spot) return [x, z];
  const along = x - spot.from;
  const out = z - WALL_Z;
  const cos = Math.cos(spot.turn);
  const sin = Math.sin(spot.turn);
  return [spot.to[0] + along * cos + out * sin, spot.to[1] - along * sin + out * cos];
}
for (const entry of stations) {
  const spot = PLACES[entry.id];
  if (!spot) continue;
  entry.turn = spot.turn;
  entry.place.rotation.y = spot.turn;
  const origin = moved(entry.id, 0, 0);
  entry.place.position.set(origin[0], 0, origin[1]);
  const centre = moved(entry.id, entry.centre.x, entry.centre.z);
  entry.centre.set(centre[0], entry.centre.y, centre[1]);
}
// At the door they stand facing it, just clear of the leaf as it swings open.
VIEWING_SPOTS.door = [DOOR_X - 0.1, WALL_Z + 1.9];
for (const id of Object.keys(VIEWING_SPOTS)) VIEWING_SPOTS[id] = moved(id, ...VIEWING_SPOTS[id]);
// Every object must have exactly one spot the scientist uses it from, however they got there:
// a click, the E key, the list or the tour. A missing one is a mistake in this file.
for (const entry of stations) {
  if (!VIEWING_SPOTS[entry.id]) console.warn(`Lab: "${entry.id}" has no spot for the scientist to stand at.`);
}
// Where the scientist looks at an object, when that is not its centre.
const LOOK_AT: Record<string, Vector3> = {};
{
  const [x, z] = moved("stm", STM_SCREEN[0], STM_SCREEN[2]);
  LOOK_AT.stm = new Vector3(x, STM_SCREEN[1], z);
}
// At the door they watch the doorway the visitors come through.
LOOK_AT.door = new Vector3(DOOR_X, 1.5, WALL_Z);
for (const id of Object.keys(APPROACH)) APPROACH[id] = moved(id, ...APPROACH[id]);
for (const [id, minX, maxX, minZ, maxZ] of benchBlocks) {
  const [ax, az] = moved(id, minX, minZ);
  const [bx, bz] = moved(id, maxX, maxZ);
  blocks(Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz));
}
stations.find((entry) => entry.id === "computer")!.group.add(monitorGlow);
stations.find((entry) => entry.id === "stm")!.group.add(sampleLight);
// The middle of the room, clear of everything against the walls. Walks that cannot go straight cross it.
const CLEAR = { minX: -SIDE_X + 3.4, maxX: SIDE_X - 3.4, minZ: WALL_Z + 3.4, maxZ: FRONT_Z - 3.4 };

for (const [id, aimY, distance] of [["posters", 1.9, 5.6], ["whiteboard", 1.9, 5.6], ["awards", 1.7, 5.6]] as const) {
  const entry = stations.find((item) => item.id === id)!;
  entry.aim = new Vector3(entry.centre.x, aimY, entry.centre.z);
  entry.distance = distance;
}
// The benches against the back wall.
// Standing here counts as being at the door.
const DOOR_SPOT: [number, number] = [DOOR_X - 0.2, WALL_Z + 1.3];
const BODY = 0.3; // how much room the scientist takes up
const REACH = 1.4; // how close they must be to an object to use it
const HOME = new Vector3(0.6, 0, WALL_Z + 5.9);
const WALK_SPEED = 4.2; // floor units a second
const LOOK_SECONDS = 0.75; // how long they look before the object opens
const resident = person("#b97d55", "#3a2a1e", "#3ddc97", false);
// A name tag on the coat.
picture(resident.upper, [0.13, 0.055], [0.085, 1.3 - WAIST, 0.118], drawn(208, 88, (ctx) => {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 208, 88);
  ctx.fillStyle = "#0b7a53";
  ctx.fillRect(0, 0, 208, 22);
  ctx.fillStyle = "#1c2421";
  ctx.font = "700 34px 'Geist', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("D. AUSTIN", 104, 57);
}));

// ----- A colleague -----
// Another scientist stands in the room. Walk up to them and they say something useful about the lab.
// They stand in the lab, to the left of the research workstation.
const COLLEAGUE = new Vector3(-0.85, 0, WALL_Z + 1.0);
const colleague = person("#e2b48f", "#8a4b2a", "#ffb020", false);
colleague.group.position.copy(COLLEAGUE);
colleague.group.rotation.y = 0;
root.add(colleague.group);
blocks(COLLEAGUE.x - 0.25, COLLEAGUE.x + 0.25, COLLEAGUE.z - 0.25, COLLEAGUE.z + 0.25);
const COLLEAGUE_LINES = [
  "Welcome to Dr. Dave's Lab. Start with the STM, the microscope in the middle on the left: it scans through Dave's career.",
  "Walk up to anything and press E to open it. Esc puts it down again.",
  "The two microscopes in the middle are the research: a career on one, life outside work on the other.",
  "The office is through the door in the back left corner: the software work, resume and server rack.",
  "The classroom is through the door on the right: teaching, tutoring and mentoring.",
  "Some of the benches round the walls are physics games. Walk up to one and see.",
  "Want to get in touch? There is a phone on the wall here in the lab, and one in the office.",
];
function speech(text: string) {
  const texture = drawn(1024, 200, (ctx) => {
    ctx.font = "500 36px 'Geist', system-ui, sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.beginPath();
    ctx.roundRect(12, 12, 1000, 150, 36);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(480, 160);
    ctx.lineTo(512, 196);
    ctx.lineTo(544, 160);
    ctx.fill();
    ctx.fillStyle = "#16212a";
    ctx.textBaseline = "top";
    wrapText(ctx, text, 44, 44, 940, 46, 2);
  });
  const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true, depthTest: false, opacity: 0 }));
  sprite.scale.set(3.6, 0.7, 1);
  sprite.renderOrder = 11;
  sprite.position.set(COLLEAGUE.x, 2.35, COLLEAGUE.z);
  sprite.visible = false;
  root.add(sprite);
  return sprite;
}
const bubbles = COLLEAGUE_LINES.map(speech);
let bubbleIndex = 0;
let talking = false;
let lastStride = 0;

// The paper they pick up. It rides in their hands and is hidden the rest of the time.
const heldPaper = new Mesh(new BoxGeometry(0.3, 0.004, 0.4), solid("#f3f4ef", { roughness: 1 }));
// It sits in the right hand, reaching across to the left, so it travels with the hands from the table up.
// Centred between the two hands, with its plane passing between the thumb and the fingers of each:
// set forward of the palm, as it was, the sheet hung in the air a few centimetres in front of them.
heldPaper.position.set(-0.151, -0.32, 0);
heldPaper.rotation.x = 0.9;
heldPaper.visible = false;
resident.elbows[1].add(heldPaper);
// The paper rides on one forearm, which angles inward to grip it. These undo that lean, so the sheet
// stays square between the two hands.
const paperTurn = heldPaper.quaternion.clone();
const AXIS_X = new Vector3(1, 0, 0);
const AXIS_Z = new Vector3(0, 0, 1);
// 0 standing normally, 1 fully into the action for the selected object.
let acting = 0;
let actingKind: "sit" | "peer" | "pick" | "call" | "open" | null = null;
// Which object the action is being done at: the fridge and the shelf box both open.
let actingAt: string | null = null;
// The handset in their hand while they are on the phone. The one on the wall is hidden meanwhile.
const heldHandset = handsetShape();
heldHandset.position.set(0, -0.3, 0.03);
heldHandset.rotation.x = 0.3;
heldHandset.visible = false;
resident.elbows[1].add(heldHandset);
resident.group.position.copy(HOME);
root.add(resident.group);
const residentGoal = new Vector3().copy(HOME);
// Where they are on the floor. The figure itself is drawn slightly off this spot while seated.
const residentAt = new Vector3().copy(HOME);
// The points still to walk through, in order.
let path: [number, number][] = [];
// The object whose spot they are standing at, if any.
let standingAt: string | null = null;
const residentLook = new Vector3();
let residentTarget: string | null = null;
// Which way they face: 0 is toward the camera side of the room, pi is toward the back wall.
// Walking around is seen through their eyes, so this is also the way the visitor is looking.
let residentFacing = Math.PI;
// Looking up or down, set by dragging.
let lookTilt = 0;
// Set when an object is closed: once they have stepped clear they turn back toward the back wall.
let turnBack = false;
// The wall direction of the last object used, kept while they stand up and step away from it.
let lastTurn = 0;
const TURN_SPEED = 2.4; // radians a second on the keyboard
const STEER_SPEED = 3.2; // floor units a second when steered by hand
const forward = new Vector3();
// True while they are walking to a spot the visitor clicked on the floor.
let strolling = false;
let nearby: string | null = null;
const floorPoint = new Vector3();
const labelAt = new Vector3();

function blocked(x: number, z: number) {
  if (x < -WEST_X + BODY || x > EAST_X - BODY || z < WALL_Z + BODY || z > FRONT_Z - BODY) return true;
  return obstacles.some(([minX, maxX, minZ, maxZ]) => x > minX - BODY && x < maxX + BODY && z > minZ - BODY && z < maxZ + BODY);
}

// True when a point is inside a piece of furniture. The camera uses this to keep out of benches.
// except: the object being looked at, whose own furniture the camera may stand close to.
function insideFurniture(x: number, z: number, except: string | null) {
  const own = except ? stations.find((entry) => entry.id === except) : undefined;
  return obstacles.some(([minX, maxX, minZ, maxZ]) => {
    if (x < minX - 0.2 || x > maxX + 0.2 || z < minZ - 0.2 || z > maxZ + 0.2) return false;
    // Furniture that belongs to the object in view does not count.
    return !(own && own.centre.x > minX - 0.4 && own.centre.x < maxX + 0.4 && own.centre.z > minZ - 0.4 && own.centre.z < maxZ + 0.4);
  });
}

// True when a straight walk between two points meets no furniture. The ends themselves are not
// tested, because the spots at the benches are right up against them.
function clearWalk(fromX: number, fromZ: number, toX: number, toZ: number) {
  const length = Math.hypot(toX - fromX, toZ - fromZ);
  for (let along = 0.4; along < length - 0.4; along += 0.12) {
    const share = along / length;
    if (blocked(fromX + (toX - fromX) * share, fromZ + (toZ - fromZ) * share)) return false;
  }
  return true;
}

// ----- Finding a way round furniture -----
// The floor is cut into small squares. A search over the free squares finds the shortest way between
// two points, and the result is then straightened wherever a direct walk is clear.
const CELL = 0.3;
const GRID_X = Math.ceil((BUILD_X * 2) / CELL);
const GRID_Z = Math.ceil((FRONT_Z - WALL_Z) / CELL);
const cellX = (column: number) => -BUILD_X + (column + 0.5) * CELL;
const cellZ = (row: number) => WALL_Z + (row + 0.5) * CELL;
let freeCells: Uint8Array | null = null;
function freeGrid() {
  if (freeCells) return freeCells;
  freeCells = new Uint8Array(GRID_X * GRID_Z);
  for (let row = 0; row < GRID_Z; row++) {
    for (let column = 0; column < GRID_X; column++) freeCells[row * GRID_X + column] = blocked(cellX(column), cellZ(row)) ? 0 : 1;
  }
  return freeCells;
}
// The free square nearest a point, which may itself be inside furniture (a seat at a desk, say).
function nearestFree(x: number, z: number) {
  const free = freeGrid();
  let best = -1;
  let bestGap = Infinity;
  for (let index = 0; index < free.length; index++) {
    if (!free[index]) continue;
    const gap = Math.hypot(cellX(index % GRID_X) - x, cellZ(Math.floor(index / GRID_X)) - z);
    if (gap < bestGap) {
      bestGap = gap;
      best = index;
    }
  }
  return best;
}
// The points to walk through from one place to another, ending at the second. Empty if they coincide.
function findWay(fromX: number, fromZ: number, toX: number, toZ: number): [number, number][] {
  if (Math.hypot(toX - fromX, toZ - fromZ) < 0.01) return [];
  if (clearWalk(fromX, fromZ, toX, toZ)) return [[toX, toZ]];
  const free = freeGrid();
  const start = nearestFree(fromX, fromZ);
  const end = nearestFree(toX, toZ);
  if (start < 0 || end < 0) return [[toX, toZ]];
  // Breadth-first search outward from the end, so every square learns its next step toward it.
  const next = new Int32Array(free.length).fill(-1);
  const queue = [end];
  next[end] = end;
  for (let head = 0; head < queue.length && next[start] < 0; head++) {
    const index = queue[head];
    const column = index % GRID_X;
    const row = Math.floor(index / GRID_X);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = column + dx;
      const r = row + dz;
      if (c < 0 || c >= GRID_X || r < 0 || r >= GRID_Z) continue;
      const neighbour = r * GRID_X + c;
      if (!free[neighbour] || next[neighbour] >= 0) continue;
      next[neighbour] = index;
      queue.push(neighbour);
    }
  }
  if (next[start] < 0) return [[toX, toZ]];
  const squares: [number, number][] = [];
  for (let index = start; ; index = next[index]) {
    squares.push([cellX(index % GRID_X), cellZ(Math.floor(index / GRID_X))]);
    if (index === end) break;
  }
  squares.push([toX, toZ]);
  // Straighten: from each point, skip ahead to the furthest one that can be walked to directly.
  const way: [number, number][] = [];
  let hereX = fromX;
  let hereZ = fromZ;
  let at = 0;
  while (at < squares.length) {
    let reach = at;
    for (let ahead = squares.length - 1; ahead > at; ahead--) {
      if (clearWalk(hereX, hereZ, squares[ahead][0], squares[ahead][1])) {
        reach = ahead;
        break;
      }
    }
    way.push(squares[reach]);
    [hereX, hereZ] = squares[reach];
    at = reach + 1;
  }
  return way;
}

// The points to walk through to get from where they stand to a spot, going round furniture.
// forStation is the object they are going to use, if any.
function route(goalX: number, goalZ: number, forStation: string | null) {
  const points: [number, number][] = [];
  let fromX = residentAt.x;
  let fromZ = residentAt.z;
  const go = (x: number, z: number) => {
    points.push([x, z]);
    fromX = x;
    fromZ = z;
  };
  // Step out of a tight spot the way they came in.
  const leaving = standingAt && standingAt !== forStation ? APPROACH[standingAt] : undefined;
  if (leaving) go(leaving[0], leaving[1]);
  const entry = forStation && forStation !== standingAt ? APPROACH[forStation] : undefined;
  const nextX = entry ? entry[0] : goalX;
  const nextZ = entry ? entry[1] : goalZ;
  for (const [x, z] of findWay(fromX, fromZ, nextX, nextZ)) go(x, z);
  if (entry) go(entry[0], entry[1]);
  go(goalX, goalZ);
  return points;
}

// Which object the scientist is standing close enough to use: the nearest one whose outline on the
// floor is within reach. Measuring to the object itself, not to one spot in front of it, means walking
// up to any side of it counts.
function stationNear() {
  const at = residentAt;
  let best: string | null = null;
  let bestGap = REACH;
  for (const entry of stations) {
    if (!inThisRoom(entry)) continue;
    const shape = (entry.hit.geometry as BoxGeometry).parameters;
    const sideways = Math.abs(Math.sin(entry.turn)) > 0.5;
    // Things hung flat on a wall are treated as half a metre deep, so standing in front of them is in reach.
    const depth = Math.max(shape.depth, 1);
    const halfX = (sideways ? depth : shape.width) / 2;
    const halfZ = (sideways ? shape.width : depth) / 2;
    const gap = Math.hypot(
      Math.max(0, Math.abs(at.x - entry.centre.x) - halfX),
      Math.max(0, Math.abs(at.z - entry.centre.z) - halfZ)
    );
    if (gap < bestGap) {
      bestGap = gap;
      best = entry.id;
    }
  }
  return best;
}

// Seconds from a click on this object until the scientist has reached it and had a look.
function walkTime(id: string) {
  const spot = VIEWING_SPOTS[id];
  if (!spot || props.control.reduced || props.control.jump) return 0;
  // At the microscope they watch the monitor for a moment longer before the scan opens.
  const pause = ACTIONS[id] ? ACTIONS[id].seconds + 0.35 : id === "stm" ? 1.8 : LOOK_SECONDS;
  let length = 0;
  let fromX = residentAt.x;
  let fromZ = residentAt.z;
  for (const [x, z] of route(spot[0], spot[1], id)) {
    length += Math.hypot(x - fromX, z - fromZ);
    fromX = x;
    fromZ = z;
  }
  // If they are seated or holding a paper, they finish with that first.
  return length / WALK_SPEED + pause + (acting > 0 ? 0.5 : 0);
}

// ----- Camera and interaction -----
const raycaster = new Raycaster();
const pointer = new Vector2();
const cameraGoal = new Vector3();
const lookGoal = new Vector3();
const look = new Vector3(0, 2, WALL_Z);
const tint = new Color();
let hovered: string | null = null;
let hoveredVisitor: string | null = null;
let cameraReady = false;
// 1 when the view has settled into the scientist's eyes, 0 when it is out at an object.
let firstPerson = 1;
let lastCamera: any = null;
// Seconds since the door was opened. It runs backwards when the door closes, so the visitors walk out again.
let doorClock = 0;
const WALK_SECONDS = 1.5;
const VISITORS_COME_IN = false;
const step = new Vector3();

function visitorUnder(point: { x: number; y: number }, camera: any) {
  pointer.set(point.x, point.y);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(visitors.filter((entry) => entry.arrived > 0.9).map((entry) => entry.hit))[0];
  return hit ? (hit.object.userData.contact as string) : null;
}

// The page calls this inside its click handler, so a link can open as a direct result of the click.
function contactAt(point: { x: number; y: number }) {
  return lastCamera && props.selected === "door" ? visitorUnder(point, lastCamera) : null;
}
defineExpose({ contactAt, walkTime });
let lastScreen = -1;

const { camera: activeCamera, renderer, scene } = useTres();
// Without this the closed view stays in memory. See the composable for why.
useReleaseScene();

// ----- Making the rooms look lived in: shading, windows, fittings and clutter -----
// None of this can be opened or walked into. It is scenery.

// --- Soft shading where surfaces meet, which flat lighting leaves out ---
// One gradient, dark along its top edge and clear at the bottom, laid wherever a wall meets the
// floor, the ceiling or another wall.
const shadeTexture = drawn(8, 64, (ctx) => {
  const fade = ctx.createLinearGradient(0, 0, 0, 64);
  fade.addColorStop(0, "rgba(0, 0, 0, 0.42)");
  fade.addColorStop(0.45, "rgba(0, 0, 0, 0.12)");
  fade.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 8, 64);
});
const shadeMaterial = new MeshBasicMaterial({ map: shadeTexture, transparent: true, depthWrite: false });
// A strip of that shading. onFloor lays it flat. turn faces a wall strip into the room, or points
// the dark edge of a floor strip at its wall. spin turns the strip in its own plane.
function shade(length: number, width: number, at: [number, number, number], turn: number, onFloor: boolean, spin = 0) {
  const strip = new Mesh(new PlaneGeometry(length, width), shadeMaterial);
  strip.position.set(...at);
  if (onFloor) strip.rotation.set(-Math.PI / 2, 0, turn);
  else strip.rotation.set(0, turn, spin);
  strip.renderOrder = 1;
  root.add(strip);
}
// Each room as [west, east, back, front].
const ROOMS: [number, number, number, number][] = [
  [-WEST_X, -INNER, WALL_Z, OFFICE_FRONT],
  [-SIDE_X, SIDE_X, WALL_Z, LAB_FRONT],
  [INNER, EAST_X, WALL_Z, CLASS_FRONT],
];
for (const [west, east, back, front] of ROOMS) {
  const wide = east - west;
  const deep = front - back;
  const midX = (west + east) / 2;
  const midZ = (back + front) / 2;
  const EDGE = 0.75;
  // The four walls of the room: [a point on it, the angle it faces, its length].
  const walls: [number, number, number, number][] = [
    [midX, back, 0, wide],
    [midX, front, Math.PI, wide],
    [west, midZ, Math.PI / 2, deep],
    [east, midZ, -Math.PI / 2, deep],
  ];
  for (const [x, z, faces, length] of walls) {
    const nx = Math.sin(faces);
    const nz = Math.cos(faces);
    // On the floor along the foot of the wall, and on the wall under the ceiling.
    shade(length, EDGE, [x + nx * (EDGE / 2), 0.006, z + nz * (EDGE / 2)], faces, true);
    shade(length, 0.6, [x + nx * 0.014, CEILING_Y - 0.3, z + nz * 0.014], faces, false);
    // Up each end of the wall, where it meets the next one.
    for (const end of [-1, 1]) {
      const along = (length / 2 - 0.3) * end;
      shade(CEILING_Y, 0.6, [x + nx * 0.014 + Math.cos(faces) * along, CEILING_Y / 2, z + nz * 0.014 - Math.sin(faces) * along], faces, false, (-end * Math.PI) / 2);
    }
  }
}

// A soft dark patch on the floor under every bench, desk and cabinet, so they sit on the floor
// instead of floating over it.
const contactTexture = drawn(128, 128, (ctx) => {
  ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(30, 30, 68, 68);
});
const contactMaterial = new MeshBasicMaterial({ map: contactTexture, transparent: true, depthWrite: false });
for (const [minX, maxX, minZ, maxZ] of obstacles) {
  const wide = maxX - minX;
  const deep = maxZ - minZ;
  // Walls and the closed-off space behind the rooms are obstacles too. They are skipped by size.
  if (wide < 0.3 || deep < 0.3 || wide > 4 || deep > 4) continue;
  const patch = new Mesh(new PlaneGeometry(wide * 1.9, deep * 1.9), contactMaterial);
  patch.rotation.x = -Math.PI / 2;
  patch.position.set((minX + maxX) / 2, 0.008, (minZ + maxZ) / 2);
  patch.renderOrder = 2;
  root.add(patch);
}

// --- Windows, and the daylight they throw on the floor ---
const skyTexture = drawn(256, 256, (ctx) => {
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, "#8fc0ea");
  sky.addColorStop(0.7, "#d5e8f5");
  sky.addColorStop(1, "#eef4f2");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 256);
  // A few clouds.
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  for (const [x, y, size] of [[50, 60, 26], [84, 52, 34], [120, 64, 24], [190, 104, 22], [216, 98, 28]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, size, size * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Trees and a far building along the bottom.
  ctx.fillStyle = "#8a9aa6";
  ctx.fillRect(150, 176, 60, 80);
  ctx.fillStyle = "#4f7a56";
  for (let tree = 0; tree < 9; tree++) {
    ctx.beginPath();
    ctx.arc(tree * 32 + 10, 232 - ((tree * 37) % 22), 30, 0, Math.PI * 2);
    ctx.fill();
  }
});
const sunTexture = drawn(128, 256, (ctx) => {
  // Four panes of light leaning to one side, brightest by the wall and fading into the room.
  ctx.filter = "blur(5px)";
  for (const [column, row] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const fade = ctx.createLinearGradient(0, 20, 0, 240);
    fade.addColorStop(0, "rgba(255, 244, 214, 0.55)");
    fade.addColorStop(1, "rgba(255, 244, 214, 0.16)");
    ctx.fillStyle = fade;
    const top = 22 + row * 108;
    const left = 14 + column * 42;
    ctx.beginPath();
    ctx.moveTo(left + row * 14, top);
    ctx.lineTo(left + 36 + row * 14, top);
    ctx.lineTo(left + 36 + (row + 1) * 14, top + 100);
    ctx.lineTo(left + (row + 1) * 14, top + 100);
    ctx.fill();
  }
});
const sunMaterial = new MeshBasicMaterial({ map: sunTexture, transparent: true, depthWrite: false });
const windowTrim = solid("#eef0ee", { roughness: 0.5 });
// x and z are a point on the wall, faces is the angle the wall faces into the room.
function windowAt(x: number, z: number, faces: number, width: number) {
  const HEIGHT = 1.5;
  const SILL = 1.25;
  const pane = new Group();
  pane.position.set(x, 0, z);
  pane.rotation.y = faces;
  picture(pane, [width, HEIGHT], [0, SILL + HEIGHT / 2, 0.02], skyTexture, true);
  // The frame, a bar each way across the glass, and the sill.
  for (const side of [-1, 1]) box(pane, [0.07, HEIGHT + 0.14, 0.08], [(side * (width + 0.07)) / 2, SILL + HEIGHT / 2, 0.04], windowTrim);
  for (const y of [SILL - 0.035, SILL + HEIGHT + 0.035]) box(pane, [width + 0.14, 0.07, 0.08], [0, y, 0.04], windowTrim);
  box(pane, [0.04, HEIGHT, 0.05], [0, SILL + HEIGHT / 2, 0.04], windowTrim);
  box(pane, [width, 0.04, 0.05], [0, SILL + HEIGHT / 2, 0.04], windowTrim);
  box(pane, [width + 0.3, 0.04, 0.2], [0, SILL - 0.09, 0.1], windowTrim);
  root.add(pane);
  // The patch of daylight on the floor in front of it.
  const LENGTH = 3.0;
  const sun = new Mesh(new PlaneGeometry(width * 1.25, LENGTH), sunMaterial);
  sun.rotation.set(-Math.PI / 2, 0, faces);
  sun.position.set(x + Math.sin(faces) * (0.35 + LENGTH / 2), 0.012, z + Math.cos(faces) * (0.35 + LENGTH / 2));
  sun.renderOrder = 3;
  root.add(sun);
}
// The lab's windows are in its front wall, between the game benches.
for (const x of [-SIDE_X * 0.5, 0, SIDE_X * 0.5]) windowAt(x, LAB_FRONT, Math.PI, 1.7);
// The classroom's are in its far wall, either side of the tutoring table. The office has two in its.
for (const z of [-0.55, 4.75]) windowAt(EAST_X, z, -Math.PI / 2, 1.5);
for (const z of [-1.5, 3.45]) windowAt(-WEST_X, z, Math.PI / 2, 1.2);

// --- Fittings: what every real room has on its walls and ceiling ---
const clocks: { hour: Group; minute: Group; second: Group }[] = [];
function clockAt(x: number, y: number) {
  const clock = new Group();
  clock.position.set(x, y, WALL_Z + 0.03);
  tube(clock, 0.2, 0.04, [0, 0, 0], solid("#1c2023", { roughness: 0.4 }), "z");
  const face = picture(clock, [0.36, 0.36], [0, 0, 0.022], drawn(128, 128, (ctx) => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = "#f6f7f3";
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1c2421";
    for (let tick = 0; tick < 12; tick++) {
      const angle = (tick / 12) * Math.PI * 2;
      ctx.lineWidth = tick % 3 === 0 ? 5 : 2;
      ctx.beginPath();
      ctx.moveTo(64 + Math.sin(angle) * 48, 64 - Math.cos(angle) * 48);
      ctx.lineTo(64 + Math.sin(angle) * 57, 64 - Math.cos(angle) * 57);
      ctx.stroke();
    }
  }));
  (face.material as MeshStandardMaterial).transparent = true;
  const hand = (length: number, thick: number, colour: string) => {
    const pivot = new Group();
    pivot.position.z = 0.026;
    box(pivot, [thick, length, 0.004], [0, length / 2 - 0.015, 0], new MeshBasicMaterial({ color: colour }));
    clock.add(pivot);
    return pivot;
  };
  clocks.push({ hour: hand(0.09, 0.016, "#1c2421"), minute: hand(0.14, 0.011, "#1c2421"), second: hand(0.15, 0.005, "#c0392b") });
  root.add(clock);
}
clockAt(-0.85, 3.0);
clockAt(-WEST_X + 5.7, 2.9);
clockAt(CLASS_X + 2.3, 2.9);

// A fire extinguisher and a light switch beside each exit door.
const extinguisherRed = solid("#c0261c", { roughness: 0.35, metalness: 0.2 });
function byTheDoor(x: number, switchX: number) {
  tube(root, 0.075, 0.42, [x, 0.95, WALL_Z + 0.1], extinguisherRed);
  const dome = new Mesh(new SphereGeometry(0.075, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), extinguisherRed);
  dome.position.set(x, 1.16, WALL_Z + 0.1);
  root.add(dome);
  tube(root, 0.02, 0.07, [x, 1.26, WALL_Z + 0.1], dark);
  box(root, [0.1, 0.02, 0.03], [x + 0.03, 1.3, WALL_Z + 0.1], dark);
  const hose = tube(root, 0.012, 0.3, [x + 0.09, 1.12, WALL_Z + 0.1], dark);
  hose.rotation.z = 0.2;
  box(root, [0.05, 0.3, 0.02], [x, 1.0, WALL_Z + 0.02], frame);
  picture(root, [0.2, 0.2], [x, 1.62, WALL_Z + 0.012], drawn(64, 64, (ctx) => {
    ctx.fillStyle = "#c0261c";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(26, 12, 12, 30);
    ctx.fillRect(22, 8, 20, 6);
    ctx.fillRect(18, 46, 28, 8);
  }));
  box(root, [0.085, 0.125, 0.012], [switchX, 1.22, WALL_Z + 0.006], solid("#f1f2f0", { roughness: 0.4 }));
  box(root, [0.025, 0.045, 0.012], [switchX, 1.23, WALL_Z + 0.014], solid("#dcdedb", { roughness: 0.4 }));
}
byTheDoor(DOOR_X + 1.0, DOOR_X - 0.8);
byTheDoor(-(SIDE_X + 0.2) - 1.55 - 0.95, -(SIDE_X + 0.2) - 1.55 + 0.8);
byTheDoor(EAST_X - 1.5 + 0.95, EAST_X - 1.5 - 0.8);

// Air vents and sprinkler heads in the ceiling.
const grille = drawn(64, 64, (ctx) => {
  ctx.fillStyle = "#c2c7c5";
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = "#4b5250";
  for (let slat = 0; slat < 7; slat++) ctx.fillRect(6, 7 + slat * 8, 52, 4);
});
for (const [west, east, back, front] of ROOMS) {
  // The lab's vents sit between its rows of lights.
  const lab = west > -SIDE_X - 0.5 && east < SIDE_X + 0.5;
  for (const [fx, fz] of lab ? [[0.25, 0.37], [0.75, 0.63]] : [[0.25, 0.3], [0.75, 0.7]]) {
    const vent = picture(root, [0.58, 0.58], [west + (east - west) * fx, CEILING_Y - 0.004, back + (front - back) * fz], grille);
    vent.rotation.x = Math.PI / 2;
    vent.userData.noShadow = true;
  }
  for (const [fx, fz] of [[0.3, 0.75], [0.7, 0.28], [0.5, 0.34]]) {
    const x = west + (east - west) * fx;
    const z = back + (front - back) * fz;
    tube(root, 0.016, 0.07, [x, CEILING_Y - 0.035, z], frame).userData.noShadow = true;
    tube(root, 0.04, 0.008, [x, CEILING_Y - 0.075, z], frame).userData.noShadow = true;
  }
}

// --- Clutter: the things that say whose rooms these are ---
{
  // The office desk. DESK turns the desk's own coordinates into the room's.
  const DESK = -WEST_X + 2.0 - 0.7;
  const TOP = 1.05;
  // A coffee mug, with coffee in it. Everything on the desk is a little larger than life, so it
  // reads from across the room.
  const mug = solid("#2f6f8f", { roughness: 0.35 });
  tube(root, 0.065, 0.15, [DESK - 0.3, TOP + 0.075, WALL_Z + 1.02], mug);
  tube(root, 0.057, 0.004, [DESK - 0.3, TOP + 0.149, WALL_Z + 1.02], solid("#2b1a10", { roughness: 0.2 }));
  const handle = new Mesh(new TorusGeometry(0.042, 0.012, 8, 16), mug);
  handle.position.set(DESK - 0.225, TOP + 0.078, WALL_Z + 1.02);
  root.add(handle);
  // A pot of pens.
  tube(root, 0.06, 0.15, [DESK + 2.08, TOP + 0.075, WALL_Z + 0.85], solid("#3a4044", { roughness: 0.6 }));
  ["#c0392b", "#1f4d8a", "#1c2421", "#d9a441"].forEach((colour, pen) => {
    const stick = tube(root, 0.008, 0.22, [DESK + 2.058 + (pen % 2) * 0.045, TOP + 0.2, WALL_Z + 0.83 + Math.floor(pen / 2) * 0.045], solid(colour));
    stick.rotation.z = (pen - 1.5) * 0.1;
  });
  // Pool balls: the eight, the nine and the cue ball. Each is a polished resin ball, so it is glossy
  // enough to pick up the room's reflections. A numbered ball has its number in a white circle; the
  // nine also has its stripe.
  const poolBall = (colour: string, digit: string, striped: boolean) => {
    const skin = drawn(256, 128, (ctx) => {
      ctx.fillStyle = striped ? "#f4f1e4" : colour;
      ctx.fillRect(0, 0, 256, 128);
      if (striped) {
        ctx.fillStyle = colour;
        ctx.fillRect(0, 36, 256, 56);
      }
      if (!digit) return;
      // The number is printed on both sides of the ball.
      for (const x of [64, 192]) {
        ctx.fillStyle = "#f4f1e4";
        ctx.beginPath();
        ctx.arc(x, 64, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#101214";
        ctx.font = "700 27px 'Geist', system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(digit, x, 66);
      }
    });
    return new Mesh(new SphereGeometry(0.05, 40, 28), new MeshStandardMaterial({ map: skin, roughness: 0.06, metalness: 0.05, envMapIntensity: 1.6 }));
  };
  const eightBall = poolBall("#0d0e10", "8", false);
  eightBall.position.set(DESK + 1.76, TOP + 0.05, WALL_Z + 1.15);
  // Turned so the number looks up at whoever sits at the desk.
  eightBall.rotation.set(-0.55, 0.25, 0);
  root.add(eightBall);
  const nineBall = poolBall("#f2c21a", "9", true);
  nineBall.position.set(DESK + 1.87, TOP + 0.05, WALL_Z + 1.06);
  nineBall.rotation.set(-0.5, -0.2, 0.35);
  root.add(nineBall);
  const cueBall = poolBall("#f4f1e4", "", false);
  cueBall.position.set(DESK + 1.99, TOP + 0.05, WALL_Z + 1.18);
  root.add(cueBall);
  // Sticky notes along the bottom of the left monitor.
  ["#ffe66b", "#ff9fb0", "#9fe0ff"].forEach((colour, note) => {
    const sticky = box(root, [0.12, 0.12, 0.002], [DESK - 0.62 + note * 0.15, TOP + 0.31 + (note % 2) * 0.015, WALL_Z + 0.52], solid(colour, { roughness: 0.9 }));
    sticky.rotation.set(-0.08, 0.16, (note - 1) * 0.06);
  });
  // A desk lamp at the right-hand end.
  tube(root, 0.11, 0.025, [DESK + 2.12, TOP + 0.012, WALL_Z + 0.38], dark);
  const stem = tube(root, 0.014, 0.6, [DESK + 2.06, TOP + 0.3, WALL_Z + 0.38], frame);
  stem.rotation.z = 0.2;
  const lampShade = new Mesh(new CylinderGeometry(0.05, 0.12, 0.16, 20), dark);
  lampShade.position.set(DESK + 1.94, TOP + 0.61, WALL_Z + 0.4);
  lampShade.rotation.z = 0.5;
  root.add(lampShade);

  // Pennants over the monitors: the teams.
  const teams: [string, string, string][] = [
    ["CELTICS", "#0b7a3e", "#ffffff"],
    ["COLTS", "#12357a", "#ffffff"],
    ["KENTUCKY", "#0033a0", "#ffffff"],
    ["USC TROJANS", "#990000", "#ffcc00"],
  ];
  teams.forEach(([name, cloth, ink], index) => {
    const flag = picture(root, [0.9, 0.34], [DESK - 0.75 + index * 0.98, 2.78, WALL_Z + 0.015], drawn(360, 136, (ctx) => {
      ctx.clearRect(0, 0, 360, 136);
      ctx.fillStyle = cloth;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(360, 68);
      ctx.lineTo(0, 136);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.fillRect(0, 0, 14, 136);
      ctx.font = "700 40px 'Geist', system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.fillText(name, 26, 70, 210);
    }));
    const cloth3d = flag.material as MeshStandardMaterial;
    cloth3d.transparent = true;
    cloth3d.alphaTest = 0.5;
    flag.userData.noShadow = true;
  });

  // On the floor under the window: a rugby ball and a basketball. A pool cue leans in the corner.
  // A match rugby ball: longer than it is wide and pointed at the ends, four panels with seams
  // between them, a band of colour toward each end, and the laced valve panel.
  const rugbyProfile: Vector2[] = [];
  for (let step = 0; step <= 28; step++) {
    const t = (step / 28) * Math.PI;
    rugbyProfile.push(new Vector2(0.1 * Math.pow(Math.sin(t), 1.15) + 0.0005, -0.15 * Math.cos(t)));
  }
  const rugbySkin = drawn(512, 256, (ctx) => {
    ctx.fillStyle = "#f4f1e6";
    ctx.fillRect(0, 0, 512, 256);
    // Pimpled grip.
    ctx.fillStyle = "rgba(0, 0, 0, 0.05)";
    for (let y = 2; y < 256; y += 5) for (let x = (y % 10) / 2; x < 512; x += 5) ctx.fillRect(x, y, 2, 2);
    // A swept band of colour toward each end. The canvas's height runs along the ball.
    for (const [from, to] of [[26, 70], [186, 230]]) {
      ctx.fillStyle = "#12357a";
      ctx.fillRect(0, from, 512, to - from);
      ctx.fillStyle = "#c0261c";
      ctx.fillRect(0, from < 128 ? to - 9 : from, 512, 9);
    }
    // Four seams running end to end.
    ctx.fillStyle = "#2a2a2a";
    for (let seam = 0; seam < 4; seam++) ctx.fillRect(seam * 128 + 62, 0, 4, 256);
    // Stitches across one seam, in the middle.
    ctx.fillStyle = "#f4f1e6";
    for (let stitch = 0; stitch < 7; stitch++) ctx.fillRect(52, 98 + stitch * 10, 24, 4);
  });
  const rugby = new Mesh(new LatheGeometry(rugbyProfile, 32), new MeshStandardMaterial({ map: rugbySkin, roughness: 0.55 }));
  // It lies on its side, on a low kicking tee.
  // Turned side-on to the middle of the room, so its shape shows.
  rugby.rotation.set(Math.PI / 2, 0, -0.8);
  rugby.scale.setScalar(1.15);
  rugby.position.set(-WEST_X + 0.6, 0.15, 3.45);
  root.add(rugby);
  tube(root, 0.07, 0.035, [-WEST_X + 0.6, 0.018, 3.45], solid("#e06a1b", { roughness: 0.7 }));
  // A basketball: pebbled orange leather in eight panels, with the black channels between them.
  // The same drawing, in greys, also shapes the surface: channels sunk in, pebbles raised.
  const ballSkin = (relief: boolean) =>
    drawn(1024, 512, (ctx) => {
      if (relief) ctx.fillStyle = "#8a8a8a";
      else {
        const leather = ctx.createLinearGradient(0, 0, 0, 512);
        leather.addColorStop(0, "#c8601f");
        leather.addColorStop(0.5, "#d9742c");
        leather.addColorStop(1, "#b9551a");
        ctx.fillStyle = leather;
      }
      ctx.fillRect(0, 0, 1024, 512);
      // Pebbles, in staggered rows.
      ctx.fillStyle = relief ? "#c4c4c4" : "rgba(255, 190, 130, 0.22)";
      for (let y = 3; y < 512; y += 6) {
        for (let x = (y % 12) / 2; x < 1024; x += 6) {
          ctx.beginPath();
          ctx.arc(x, y, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // The channels: one round the middle, one over the top, and a curved one on each side.
      ctx.strokeStyle = relief ? "#000000" : "#17120e";
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(0, 256);
      ctx.lineTo(1024, 256);
      for (const x of [0, 512, 1024]) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
      }
      ctx.stroke();
      for (const x of [256, 768]) {
        ctx.beginPath();
        ctx.ellipse(x, 256, 150, 190, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  const basketball = new Mesh(
    new SphereGeometry(0.12, 48, 32),
    new MeshStandardMaterial({ map: ballSkin(false), bumpMap: ballSkin(true), bumpScale: 0.6, roughness: 0.82 })
  );
  basketball.position.set(-WEST_X + 0.45, 0.12, 2.9);
  // Rolled a little, so the channels are not square to the room.
  basketball.rotation.set(0.5, 0.9, 0.3);
  root.add(basketball);
  // A two-piece pool cue, built from the floor up: rubber bumper, butt sleeve, linen wrap, a stained
  // forearm with inlaid points, a brass joint, the pale maple shaft, a white ferrule and a chalked tip.
  const cue = new Group();
  const maple = grained("#e8d3a2", "#b8975a");
  const stained = grained("#5a2d16", "#1e0d05");
  const linen = new MeshStandardMaterial({
    roughness: 0.95,
    map: drawn(32, 64, (ctx) => {
      ctx.fillStyle = "#16181a";
      ctx.fillRect(0, 0, 32, 64);
      ctx.fillStyle = "#c9ccc6";
      for (let y = 0; y < 64; y += 2) for (let x = (y % 4) * 2; x < 32; x += 8) ctx.fillRect(x, y, 2, 1);
    }),
  });
  const points = new MeshStandardMaterial({
    roughness: 0.3,
    map: drawn(128, 128, (ctx) => {
      ctx.fillStyle = "#5a2d16";
      ctx.fillRect(0, 0, 128, 128);
      // Four long points of pale wood running up the forearm, each edged in a thin dark veneer.
      for (let point = 0; point < 4; point++) {
        const x = point * 32 + 16;
        ctx.fillStyle = "#15100c";
        ctx.beginPath();
        ctx.moveTo(x - 11, 128);
        ctx.lineTo(x, 4);
        ctx.lineTo(x + 11, 128);
        ctx.fill();
        ctx.fillStyle = "#e8d3a2";
        ctx.beginPath();
        ctx.moveTo(x - 8, 128);
        ctx.lineTo(x, 22);
        ctx.lineTo(x + 8, 128);
        ctx.fill();
      }
    }),
  });
  const brass = solid("#c9a44c", { roughness: 0.25, metalness: 0.9 });
  // Each part: [length, radius at its bottom, radius at its top, material].
  const parts: [number, number, number, MeshStandardMaterial][] = [
    [0.02, 0.0155, 0.016, solid("#0c0d0e", { roughness: 0.9 })],
    [0.1, 0.016, 0.0158, stained],
    [0.012, 0.0158, 0.0158, brass],
    [0.3, 0.0156, 0.015, linen],
    [0.012, 0.015, 0.015, brass],
    [0.29, 0.015, 0.0128, points],
    [0.022, 0.0128, 0.0126, brass],
    [0.012, 0.0126, 0.0126, solid("#0c0d0e", { roughness: 0.5 })],
    [0.67, 0.0126, 0.0066, maple],
    [0.025, 0.0066, 0.0064, solid("#f4f1e6", { roughness: 0.3 })],
    [0.008, 0.0064, 0.006, solid("#3f7fb8", { roughness: 1 })],
  ];
  let reached = 0;
  for (const [length, low, high, material] of parts) {
    const part = new Mesh(new CylinderGeometry(high, low, length, 20), material);
    part.position.y = reached + length / 2;
    cue.add(part);
    reached += length;
  }
  // Its butt is on the floor and its tip rests on the front wall, clear of the window and its sill.
  cue.position.set(-WEST_X + 0.75, 0, OFFICE_FRONT - 0.22);
  cue.rotation.set(0.135, 0, 0.04);
  root.add(cue);
  // A cube of chalk on the floor beside it.
  box(root, [0.024, 0.024, 0.024], [-WEST_X + 0.9, 0.012, OFFICE_FRONT - 0.12], solid("#3f7fb8", { roughness: 1 })).rotation.y = 0.5;
}
{
  // The research desk in the lab: a notebook with a pen across it, and a box of gloves.
  const DESK = 1.7;
  const TOP = 1.13;
  const notebook = box(root, [0.22, 0.02, 0.3], [DESK - 0.92, TOP + 0.01, WALL_Z + 0.78], solid("#1d3b2f", { roughness: 0.7 }));
  notebook.rotation.y = 0.15;
  const page = picture(root, [0.2, 0.28], [DESK - 0.92, TOP + 0.0215, WALL_Z + 0.78], drawn(100, 140, (ctx) => {
    ctx.fillStyle = "#f6f7f3";
    ctx.fillRect(0, 0, 100, 140);
    textLines(ctx, 8, 14, 84, 12, "rgba(31, 77, 138, 0.5)", 10);
  }));
  page.rotation.set(-Math.PI / 2, 0, 0.15);
  const pen = tube(root, 0.005, 0.14, [DESK - 0.9, TOP + 0.027, WALL_Z + 0.78], solid("#1c2421"), "x");
  pen.rotation.y = 0.6;
  box(root, [0.24, 0.07, 0.12], [DESK - 0.9, TOP + 0.035, WALL_Z + 0.35], solid("#6e8fc7", { roughness: 0.8 }));
  box(root, [0.1, 0.004, 0.05], [DESK - 0.9, TOP + 0.072, WALL_Z + 0.35], solid("#e9ecf2", { roughness: 0.9 }));
}
// The classroom: paper and a pencil on each desk, and a bag on the floor beside it.
for (let row = 0; row < 2; row++) {
  for (let seat = 0; seat < 2; seat++) {
    const x = CLASS_X - 2.3 + seat * 2.9;
    const z = 1.0 + row * 1.9;
    const sheet = box(root, [0.21, 0.003, 0.29], [x - 0.05, 0.787, z + 0.05], solid("#f6f7f3", { roughness: 0.9 }));
    sheet.rotation.y = (row - seat) * 0.12;
    const pencil = tube(root, 0.004, 0.16, [x + 0.14, 0.791, z + 0.05], solid("#e0b23a"), "z");
    pencil.rotation.z = 0.3;
    // A backpack on the floor beside the desk: the body, a front pocket with a zip, a grab handle
    // on top, and two padded shoulder straps looping down its back.
    const cloth = solid(["#2f4f7a", "#7a2f3a", "#33573d", "#4a4a52"][row * 2 + seat], { roughness: 0.9 });
    const trim = solid("#1c2023", { roughness: 0.9 });
    const bag = new Group();
    bag.position.set(x + 0.72, 0, z + 0.7);
    bag.rotation.y = 0.3 - seat * 0.5;
    box(bag, [0.3, 0.36, 0.17], [0, 0.18, 0], cloth);
    // The rounded top.
    const crown = tube(bag, 0.085, 0.3, [0, 0.36, 0], cloth, "x");
    crown.scale.set(1, 0.6, 1);
    box(bag, [0.22, 0.15, 0.035], [0, 0.13, 0.1], cloth);
    box(bag, [0.2, 0.008, 0.004], [0, 0.19, 0.119], trim);
    box(bag, [0.24, 0.008, 0.004], [0, 0.33, 0.087], trim);
    const grab = new Mesh(new TorusGeometry(0.035, 0.008, 8, 16, Math.PI), trim);
    grab.position.set(0, 0.405, -0.03);
    bag.add(grab);
    for (const side of [-1, 1]) {
      // Each strap leaves the top of the back, bows out, and comes back in at the bottom corner.
      const strap = new Mesh(new TorusGeometry(0.165, 0.014, 8, 24, Math.PI), trim);
      strap.scale.set(1, 0.42, 1.9);
      strap.rotation.set(0, -Math.PI / 2, Math.PI / 2);
      strap.position.set(side * 0.085, 0.2, -0.085);
      bag.add(strap);
      // The adjuster buckle near the bottom of the strap.
      box(bag, [0.034, 0.02, 0.012], [side * 0.085, 0.1, -0.135], solid("#8a9094", { roughness: 0.4, metalness: 0.6 }));
    }
    root.add(bag);
  }
}

// Everything solid casts and receives shadows. Screens, signs, labels and click boxes do not.
root.traverse((object: any) => {
  if (!object.isMesh || !object.material?.isMeshStandardMaterial) return;
  object.castShadow = object !== floor && !object.userData.noShadow;
  object.receiveShadow = true;
});

// Reflections for the steel and the glossy surfaces come from a small generated studio environment,
// set up once the renderer exists.
let environmentReady = false;
function prepareEnvironment() {
  const webgl = (renderer as any)?.instance;
  const stage = scene.value as any;
  if (!webgl?.shadowMap || !stage) return;
  environmentReady = true;
  webgl.shadowMap.enabled = true;
  webgl.shadowMap.type = PCFSoftShadowMap;
  const generator = new PMREMGenerator(webgl);
  stage.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
  stage.environmentIntensity = 0.4;
  generator.dispose();
}
const { onBeforeRender } = useLoop();

// True when an object is in the room the scientist is standing in. Walls are solid: an object next
// door cannot be seen, pointed at or reached, however close it is on the other side.
const inThisRoom = (entry: Station) => roomOf(entry.centre.x) === roomOf(residentAt.x);

function stationUnder(point: { x: number; y: number }, camera: any) {
  pointer.set(point.x, point.y);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(stations.filter(inThisRoom).map((entry) => entry.hit))[0];
  return hit ? (hit.object.userData.id as string) : null;
}

onBeforeRender(({ delta, elapsed }) => {
  // The camera is created a moment after the scene, so the first frames may not have one yet.
  const camera = activeCamera.value as any;
  if (!camera) return;
  if (!environmentReady) prepareEnvironment();
  const dt = Math.min(delta, 0.05);
  const control = props.control;
  const aspect = camera.aspect || 1.6;
  lastCamera = camera;

  if (control.click) {
    const id = stationUnder(control.click, camera);
    if (id || props.selected) emit("select", id);
    else {
      // A click on the floor sends the scientist there.
      pointer.set(control.click.x, control.click.y);
      raycaster.setFromCamera(pointer, camera);
      const ray = raycaster.ray;
      if (ray.direction.y < -0.01) {
        ray.at(-ray.origin.y / ray.direction.y, floorPoint);
        const goalX = Math.max(-WEST_X + BODY, Math.min(EAST_X - BODY, floorPoint.x));
        const goalZ = Math.max(WALL_Z + BODY, Math.min(FRONT_Z - BODY, floorPoint.z));
        // A click on furniture is not a place to stand.
        if (!blocked(goalX, goalZ)) {
          path = route(goalX, goalZ, null);
          strolling = true;
        }
      }
    }
    control.click = null;
  }
  // With the door open, the visitors are what the pointer is looking for.
  hoveredVisitor = control.hover && props.selected === "door" ? visitorUnder(control.hover, camera) : null;
  const under = hoveredVisitor ? `contact:${hoveredVisitor}` : control.hover ? stationUnder(control.hover, camera) : null;
  if (under !== hovered) {
    hovered = under;
    emit("hover", hovered);
  }

  // ----- The door and its visitors -----
  const doorOpen = props.selected === "door";
  const lastStart = visitors[visitors.length - 1].delay;
  doorClock = control.reduced
    ? doorOpen ? lastStart + WALK_SECONDS + 1 : 0
    : Math.min(lastStart + WALK_SECONDS + 1, Math.max(0, doorClock + (doorOpen ? dt : -dt * 1.6)));
  const swing = Math.min(1, doorClock / 0.5);
  doorLeaf.rotation.y = 1.85 * swing * swing * (3 - 2 * swing);
  for (const entry of visitors) {
    // 0 in the corridor, 1 standing in the room. The path goes straight through the doorway, then turns aside.
    // The three contact scientists used to come in through this door. Contact is now the phone, so
    // they stay out in the corridor, out of sight. Set VISITORS_COME_IN to true to bring them back.
    const walked = VISITORS_COME_IN ? Math.min(1, Math.max(0, (doorClock - 0.35 - entry.delay) / WALK_SECONDS)) : 0;
    entry.arrived = walked;
    if (walked < 0.45) step.lerpVectors(CORRIDOR, THRESHOLD, walked / 0.45);
    else step.lerpVectors(THRESHOLD, entry.stand, (walked - 0.45) / 0.55);
    const moving = walked > 0 && walked < 1;
    const stride = moving ? Math.sin(elapsed * 9 + entry.delay * 5) : 0;
    entry.lift += ((entry.id === hoveredVisitor ? 0.12 : 0) - entry.lift) * Math.min(1, dt * 10);
    entry.group.position.set(step.x, Math.abs(stride) * 0.02 + entry.lift, step.z);
    entry.legs[0].rotation.x = stride * 0.45;
    entry.legs[1].rotation.x = -stride * 0.45;
    // Walking, they face the way they are going. Standing, they turn to the visitor.
    // Leaving, they turn round and walk out forwards, back the way they came.
    const heading = walked < 0.45 ? 0 : Math.atan2(entry.stand.x - THRESHOLD.x, entry.stand.z - THRESHOLD.z);
    const settle = Math.min(1, Math.max(0, (walked - 0.8) / 0.2));
    const leaving = !doorOpen && walked > 0;
    const want = leaving ? heading + Math.PI : heading * (1 - settle);
    const turn = Math.atan2(Math.sin(want - entry.facing), Math.cos(want - entry.facing));
    entry.facing += turn * (control.reduced || walked === 0 ? 1 : Math.min(1, dt * 9));
    entry.group.rotation.y = entry.facing;
    entry.hit.position.set(step.x, 1.0, step.z);
    entry.label.position.set(step.x, 2.08 + entry.lift, step.z);
    const labelMaterial = entry.label.material as SpriteMaterial;
    labelMaterial.opacity = leaving ? 0 : settle;
    labelMaterial.color.copy(entry.id === hoveredVisitor ? ACCENT : LABEL_IDLE);
  }

  // The light that casts shadows covers one room at a time: the one the scientist is in.
  {
    const [west, east] = roomWalls(roomOf(residentAt.x));
    const centre = (west + east) / 2;
    overhead.position.x = centre + 1.5;
    overhead.target.position.x = centre;
    fill.position.x = centre - 2;
    fill.target.position.x = centre;
  }

  // ----- The resident scientist -----
  // With an object selected they walk to it and look at it. Otherwise the visitor steers them with the
  // keyboard, or sends them to a spot on the floor with a click.
  // Which way the object in use faces into the room.
  const wallTurn = stations.find((entry) => entry.id === (residentTarget ?? standingAt))?.turn ?? lastTurn;
  lastTurn = wallTurn;
  const viewing = props.selected ? VIEWING_SPOTS[props.selected] : undefined;
  const viewed = viewing ? stations.find((entry) => entry.id === props.selected) : undefined;
  const at = residentAt;
  const keys = control.move ?? { x: 0, z: 0 };
  // In a tight spot (the gap at the desk) they walk themselves out before the keys take over.
  const boxedIn = blocked(at.x, at.z);
  const steering = !props.selected && !boxedIn && acting === 0 && (keys.x !== 0 || keys.z !== 0);
  if (viewing && viewed) {
    if (residentTarget !== viewed.id && control.jump) {
      // Asked to skip the walk: they are simply there, already doing what they do at that object.
      at.set(viewing[0], 0, viewing[1]);
      path = [];
      residentLook.copy(LOOK_AT[viewed.id] ?? viewed.centre);
      residentTarget = viewed.id;
      standingAt = viewed.id;
      strolling = false;
      residentFacing = viewed.turn + Math.PI;
      if (ACTIONS[viewed.id]) {
        acting = 1;
        actingKind = ACTIONS[viewed.id].kind;
        actingAt = viewed.id;
      } else acting = 0;
    }
    if (residentTarget !== viewed.id) {
      path = route(viewing[0], viewing[1], viewed.id);
      residentLook.copy(LOOK_AT[viewed.id] ?? viewed.centre);
      residentTarget = viewed.id;
      strolling = false;
    }
  } else if (residentTarget) {
    // Closed again. They stay where they are, unless that is a tight spot, which they step out of.
    const out = standingAt ? APPROACH[standingAt] : undefined;
    // Out of the gap the way they came in, then a step back into the room.
    const clearOf = out && standingAt ? stations.find((entry) => entry.id === standingAt) : undefined;
    path = out && clearOf ? [out, [out[0] + Math.sin(clearOf.turn) * 1.15, out[1] + Math.cos(clearOf.turn) * 1.15]] : [];
    strolling = Boolean(out);
    residentTarget = null;
    turnBack = true;
  }
  if (steering) {
    strolling = false;
    path = [];
  }
  {
    let stepX = 0;
    let stepZ = 0;
    // They get up from the chair, or put the paper down, before walking anywhere.
    const busy = acting > 0 && !(residentTarget && ACTIONS[residentTarget] && path.length === 0);
    // Dragging turns the head at any time the room itself is showing.
    if (!props.selected) {
      residentFacing -= control.turn ?? 0;
      lookTilt = Math.max(-0.7, Math.min(0.6, lookTilt + (control.tilt ?? 0)));
    }
    control.turn = 0;
    control.tilt = 0;
    if (steering) {
      // Forward and back go the way they are facing. Left and right turn.
      residentFacing -= keys.x * TURN_SPEED * dt;
      stepX = Math.sin(residentFacing) * -keys.z * STEER_SPEED * dt;
      stepZ = Math.cos(residentFacing) * -keys.z * STEER_SPEED * dt;
    } else if (path.length && !busy) {
      const gapX = path[0][0] - at.x;
      const gapZ = path[0][1] - at.z;
      const gap = Math.hypot(gapX, gapZ);
      const travel = control.reduced ? gap : Math.min(gap, WALK_SPEED * dt);
      if (gap > 0.0001) {
        stepX = (gapX / gap) * travel;
        stepZ = (gapZ / gap) * travel;
      }
      if (gap - travel < 0.001) path.shift();
    }
    // Routed walks are already clear of furniture. Steering by hand slides along walls and furniture.
    let movedX = stepX;
    let movedZ = stepZ;
    if (steering) {
      if (blocked(at.x + stepX, at.z)) movedX = 0;
      if (blocked(at.x + movedX, at.z + stepZ)) movedZ = 0;
    }
    at.x += movedX;
    at.z += movedZ;
    const walking = Math.hypot(movedX, movedZ) > 0.0005;
    if (!path.length) strolling = false;
    if (residentTarget && !path.length && !walking) standingAt = residentTarget;
    else if (standingAt && Math.hypot(VIEWING_SPOTS[standingAt][0] - at.x, VIEWING_SPOTS[standingAt][1] - at.z) > 0.2) standingAt = null;
    const stride = walking && !control.reduced ? Math.sin(elapsed * 9) : 0;
    // A foot lands each time the stride swings through the middle. The page plays the footstep.
    if (walking && stride * lastStride < 0) control.onStep?.();
    lastStride = stride;
    // Which room they are in (-1 office, 0 lab, 1 classroom), for the page's background sounds.
    control.room = roomOf(at.x);

    // Once they have arrived at an object that has an action, they ease into it. Leaving, they ease out.
    const action = residentTarget && !walking && !path.length ? ACTIONS[residentTarget] : undefined;
    if (action) {
      actingKind = action.kind;
      actingAt = residentTarget;
    }
    const pace = action ? dt / action.seconds : -dt / 0.5;
    acting = control.reduced ? (action ? 1 : 0) : Math.max(0, Math.min(1, acting + pace));
    if (acting === 0) actingKind = null;
    const eased = acting * acting * (3 - 2 * acting);
    let sink = 0; // how far the hips drop
    let back = 0; // how far they move back onto the seat
    let bend = 0; // forward bend at the waist
    let thigh = 0; // hips forward, as when seated
    let shoulder = 0;
    let elbow = -0.12;
    let nod = 0;
    heldPaper.visible = false;
    let oneArm = false;
    let pinch = 0; // how far the arms angle in toward each other
    // The handset is in the hand from the moment it leaves the cradle.
    const onThePhone = actingKind === "call" && acting > 0.45;
    heldHandset.visible = onThePhone;
    // Only the phone being used loses its handset from the wall.
    for (const [id, handset] of Object.entries(wallHandsets)) handset.visible = !(onThePhone && id === (residentTarget ?? standingAt));
    if (actingKind === "sit") {
      // Hips down to the seat, thighs level, hands to the keyboard.
      // The seat is higher at the computers than at the tutoring table. On the higher seat the
      // thighs slope down a little, so the feet still reach the floor.
      const high = actingAt !== "tutoring";
      sink = (0.31 - (high ? DESK_SEAT_LIFT : SEAT_LIFT)) * eased;
      back = SIT_BACK * eased;
      thigh = (high ? -1.28 : -1.5) * eased;
      bend = 0.3 * eased;
      shoulder = -0.75 * eased;
      elbow = -0.12 - 0.55 * eased;
    } else if (actingKind === "peer") {
      // Bend at the waist until the eyes are level with the window, one hand on the chamber.
      bend = 0.72 * eased;
      shoulder = -0.35 * eased;
      nod = -0.25 * eased;
    } else if (actingKind === "call") {
      // The right arm lifts the handset from the wall up to the ear. The left arm stays down.
      oneArm = true;
      const reach = Math.sin(Math.PI * Math.min(1, acting / 0.5) * 0.5);
      const toEar = Math.max(0, Math.min(1, (acting - 0.5) / 0.5));
      shoulder = -1.2 * reach * (1 - toEar) - 0.75 * toEar;
      elbow = -0.12 - 0.5 * reach * (1 - toEar) - 2.15 * toEar;
      nod = -0.05 * toEar;
    } else if (actingKind === "open") {
      // At the fridge the right arm reaches out to the handle, pulls the door round, then comes back
      // down. At the shelf both hands take the box, one at each side.
      oneArm = actingAt !== "shelf";
      // At the shelf the hand stays on the lid, holding the box open.
      const reach = actingAt === "shelf" ? Math.min(1, acting / 0.5) * (1 - 0.25 * Math.max(0, (acting - 0.6) / 0.4)) : Math.sin(Math.PI * Math.min(1, acting / 0.85));
      shoulder = -1.15 * reach;
      elbow = -0.12 - 0.35 * reach;
    } else if (actingKind === "pick") {
      // Reach down to the stack, then straighten up holding a paper and read it.
      // The table top is at 1.05, so the hands have to come up over its edge and out above the stack.
      // Angles are worked out for that: at full reach the hands are about 1.12 high and 0.75 forward.
      const smooth = (value: number) => value * value * (3 - 2 * value);
      const reach = smooth(Math.min(1, acting / 0.35)); // 0 to 1: out to the stack
      const hold = smooth(Math.max(0, Math.min(1, (acting - 0.45) / 0.55))); // 0 to 1: back up, reading
      bend = 0.45 * reach * (1 - hold) + 0.05 * hold;
      shoulder = -1.62 * reach * (1 - hold) - 0.45 * hold;
      // Elbows fold on the way out so the hands clear the table edge, then straighten at the stack.
      elbow = -0.12 - 1.5 * Math.sin(Math.PI * reach) * (1 - hold) - 1.35 * hold;
      nod = 0.2 * reach * (1 - hold) + 0.35 * hold;
      // The sheet is narrower than the shoulders, so the arms angle in until the palms are on its
      // edges. Hanging straight down, the hands were a few centimetres clear of the paper each side.
      pinch = 0.125 * reach;
      heldPaper.visible = acting > 0.35;
    }
    // Seated they face the wall, so back onto the seat is toward the camera.
    resident.group.position.set(at.x + Math.sin(wallTurn) * back, Math.abs(stride) * 0.02 - sink, at.z + Math.cos(wallTurn) * back);
    resident.upper.rotation.x = bend;
    for (const index of [0, 1]) {
      const swing = (index === 0 ? 1 : -1) * stride;
      resident.legs[index].rotation.x = swing * 0.38 + thigh;
      resident.knees[index].rotation.x = Math.max(0, -swing) * 0.5 - thigh;
      // Arms swing against the legs.
      const working = !oneArm || index === 1;
      resident.arms[index].rotation.x = -swing * 0.35 + (working ? shoulder : 0);
      resident.elbows[index].rotation.x = working ? elbow : -0.12;
      resident.arms[index].rotation.z = (index === 0 ? 1 : -1) * pinch;
      if (index === 1) {
        heldPaper.quaternion
          .setFromAxisAngle(AXIS_X, -elbow)
          .multiply(paperTurn.setFromAxisAngle(AXIS_Z, pinch))
          .multiply(paperTurn.setFromAxisAngle(AXIS_X, elbow + 0.9));
      }
    }
    // Walking, they face where they are going. At a selected object they face it and tilt their head
    // at it. Standing idle they keep the way they were facing.
    let facing = residentFacing;
    let pitch = 0;
    if (steering || residentTarget) turnBack = false;
    if (steering) facing = residentFacing;
    else if (turnBack && !walking && !path.length && acting === 0) {
      // Turn round to face the room.
      facing = wallTurn;
      if (Math.abs(Math.atan2(Math.sin(facing - residentFacing), Math.cos(facing - residentFacing))) < 0.03) turnBack = false;
    } else if (walking) facing = Math.atan2(movedX, movedZ);
    else if (acting > 0 || (residentTarget && ACTIONS[residentTarget] && !path.length)) {
      // Square to the wall, facing the object.
      // With the paper in hand they turn round to the room, so the visitor can see them read it.
      const acted = ACTIONS[residentTarget ?? standingAt ?? ""];
      facing = acted?.faceRoom ? wallTurn : wallTurn + (actingKind === "pick" && acting > 0.62 && residentTarget ? 0.25 : Math.PI);
      pitch = -nod;
    } else if (residentTarget && !path.length) {
      const flat = Math.hypot(residentLook.x - at.x, residentLook.z - at.z);
      facing = Math.atan2(residentLook.x - at.x, residentLook.z - at.z);
      pitch = Math.max(-0.6, Math.min(0.6, Math.atan2(residentLook.y - HEAD_HEIGHT, flat)));
      pitch += control.reduced ? 0 : Math.sin(elapsed * 3) * 0.05;
    }
    // Turn the short way round.
    const turn = Math.atan2(Math.sin(facing - residentFacing), Math.cos(facing - residentFacing));
    residentFacing += turn * (control.reduced ? 1 : Math.min(1, dt * (turnBack ? 4 : 10)));
    resident.group.rotation.y = residentFacing;
    resident.head.rotation.x += (-pitch - resident.head.rotation.x) * (control.reduced ? 1 : Math.min(1, dt * 8));
  }
  // The colleague turns to face the scientist, and speaks while they are close. Each visit gets the next line.
  {
    const gapX = at.x - COLLEAGUE.x;
    const gapZ = at.z - COLLEAGUE.z;
    const closeBy = !props.selected && Math.hypot(gapX, gapZ) < 2.3;
    if (closeBy && !talking) bubbleIndex = (bubbleIndex + 1) % bubbles.length;
    talking = closeBy;
    const want = Math.atan2(gapX, gapZ);
    const turn = Math.atan2(Math.sin(want - colleague.group.rotation.y), Math.cos(want - colleague.group.rotation.y));
    if (Math.hypot(gapX, gapZ) < 5) colleague.group.rotation.y += turn * Math.min(1, dt * 4);
    bubbles.forEach((bubble, index) => {
      const material = bubble.material as SpriteMaterial;
      const target = talking && index === bubbleIndex ? 1 : 0;
      material.opacity += (target - material.opacity) * Math.min(1, dt * 8);
      bubble.visible = material.opacity > 0.02;
    });
  }
  // The office's and the classroom's exit doors swing open while they are in use, and shut again after.
  for (const door of moreDoors) {
    door.clock = control.reduced
      ? props.selected === door.id ? 0.5 : 0
      : Math.min(0.5, Math.max(0, door.clock + (props.selected === door.id ? dt : -dt * 1.6)));
    const open = door.clock / 0.5;
    door.leaf.rotation.y = 1.85 * open * open * (3 - 2 * open);
  }
  // The filing cabinet's top drawer slides out once the scientist is standing at it.
  if (cabinetDrawer) {
    const want = standingAt === "photos" && props.selected === "photos" ? 1 : 0;
    drawerOut = control.reduced ? want : Math.max(0, Math.min(1, drawerOut + (want ? dt : -dt) / 0.6));
    cabinetDrawer.position.z = WALL_Z + 0.625 + 0.42 * drawerOut * drawerOut * (3 - 2 * drawerOut);
  }
  // The fridge door follows the scientist's hand: it starts to move once they have hold of the handle.
  if (fridgeDoor) {
    const pull = actingKind === "open" && actingAt === "fridge" ? Math.max(0, Math.min(1, (acting - 0.3) / 0.7)) : 0;
    fridgeDoor.rotation.y = -1.9 * pull * pull * (3 - 2 * pull);
  }
  // The box on the shelf: pulled out to the edge first, then the lid goes up.
  if (shelfBox && shelfLid) {
    const smooth = (value: number) => value * value * (3 - 2 * value);
    const mine = actingKind === "open" && actingAt === "shelf";
    const slide = mine ? smooth(Math.max(0, Math.min(1, (acting - 0.25) / 0.35))) : 0;
    const lift = mine ? smooth(Math.max(0, Math.min(1, (acting - 0.6) / 0.4))) : 0;
    shelfBox.position.x = 0.24 * slide;
    shelfLid.rotation.z = 1.05 * lift;
  }
  if (!control.reduced) {
    // Screens: code scrolling, the AFM's scan line, and the rack's activity lights.
    if (codeTexture) codeTexture.offset.y = (elapsed * 0.012) % 1;
    if (afmLine) afmLine.position.y = 1.72 + 0.26 - ((elapsed * 0.09) % 1) * 0.52;
    rackLights.forEach((light, index) => {
      // Each light has its own rhythm. Most are on most of the time.
      light.visible = Math.sin(elapsed * (2.1 + (index % 7) * 0.9) + index * 1.7) > -0.55 - (index % 3) * 0.2;
    });
    // Students: each looks down at their paper and writes, then up at the board. Every so often
    // one of them puts a hand up.
    const asking = Math.floor(elapsed / 9) % (students.length + 2);
    const raise = Math.sin(Math.min(1, (elapsed % 9) / 1.2) * Math.PI * 0.5) * Math.sin(Math.min(1, (9 - (elapsed % 9)) / 1.2) * Math.PI * 0.5);
    for (const student of students) {
      const cycle = Math.sin(elapsed * 0.33 + student.turn * 1.9);
      const down = Math.max(0, Math.min(1, cycle * 2 + 0.5)); // 1 while writing, 0 while looking up
      student.head.rotation.x = -0.06 + 0.34 * down;
      student.head.rotation.y = (1 - down) * 0.25 * Math.sin(elapsed * 0.21 + student.turn);
      student.upper.rotation.x = 0.1 + 0.07 * down;
      const up = student.turn === asking ? raise : 0;
      // The right hand writes: small quick movements at the wrist end of the forearm.
      const scribble = down * (1 - up) * Math.sin(elapsed * 9 + student.turn) * 0.035;
      student.arms[1].rotation.x = student.reach[0] * (1 - up) - 2.75 * up;
      student.arms[1].rotation.z = 0.07 + scribble;
      student.elbows[1].rotation.x = student.reach[1] * (1 - up) - 0.25 * up + scribble;
    }
    // The colleague is never quite still: breathing, and a slow shift of weight.
    colleague.upper.rotation.x = 0.012 * Math.sin(elapsed * 1.5);
    colleague.upper.rotation.z = 0.02 * Math.sin(elapsed * 0.37);
    colleague.head.rotation.x = 0.05 * Math.sin(elapsed * 0.5 + 1);
    colleague.group.position.y = 0.004 * Math.sin(elapsed * 1.5);
  }
  // The wall clocks show the visitor's own time.
  {
    const now = new Date();
    const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
    const minutes = now.getMinutes() + seconds / 60;
    const hours = (now.getHours() % 12) + minutes / 60;
    for (const clock of clocks) {
      clock.second.rotation.z = -(control.reduced ? 0 : Math.floor(seconds) / 60) * Math.PI * 2;
      clock.minute.rotation.z = -(minutes / 60) * Math.PI * 2;
      clock.hour.rotation.z = -(hours / 12) * Math.PI * 2;
    }
  }
  // The pendulum on its stand swings all the time.
  if (pendulumArm && !control.reduced) pendulumArm.rotation.z = 0.38 * Math.sin(elapsed * 3.1);

  const close = props.selected ? null : stationNear();
  if (close !== nearby) {
    nearby = close;
    emit("near", nearby);
  }

  // Where the camera should be: close to the selected object, or far enough back to see the room.
  const chosen = stations.find((entry) => entry.id === props.selected);
  // On a long walk, to another room say, the camera stays with the scientist and only moves out to
  // the object once they are nearly there. Otherwise it would sit watching an empty bench.
  const spotOf = chosen ? VIEWING_SPOTS[chosen.id] : undefined;
  const stillFar = Boolean(spotOf) && Math.hypot(spotOf![0] - at.x, spotOf![1] - at.z) > 5.5;
  const target = stillFar ? undefined : chosen;
  if (target) {
    const fit = (target.width * 0.72) / (HALF_FOV_TAN * aspect);
    // The distances were set for a narrower lens, so they are scaled to frame the object the same way.
    const distance = Math.max(target.distance * 0.7, fit);
    const aim = target.aim ?? target.centre;
    // Straight out from the object's wall, never outside the room, and never inside another piece of
    // furniture: on a narrow screen the camera has to stand a long way back, which can put it in the
    // bench next door. If so it comes in closer until it is standing on clear floor.
    let out = distance;
    let camX = 0;
    let camZ = 0;
    for (;;) {
      // Kept inside the room the object is in.
      const [west, east] = roomWalls(roomOf(aim.x));
      // At the shelf the camera stands off to one side, along the wall. From straight behind, the
      // scientist's back would hide the box they are opening.
      const aside = target.id === "shelf" ? 1.5 : 0;
      camX = Math.max(west + 0.4, Math.min(east - 0.4, aim.x + Math.sin(target.turn) * out + Math.cos(target.turn) * aside));
      camZ = Math.max(WALL_Z + 0.4, Math.min(roomFront(roomOf(aim.x)) - 0.4, aim.z + Math.cos(target.turn) * out - Math.sin(target.turn) * aside));
      if (out <= 1.8 || !insideFurniture(camX, camZ, target.id)) break;
      out -= 0.25;
    }
    cameraGoal.set(camX, aim.y + 0.5, camZ);
    lookGoal.set(aim.x, aim.y + 0.1, aim.z);
  } else {
    // Over the shoulder: the camera rides just behind and above the scientist and looks the way they
    // face, so the visitor sees them and what they see. It is kept inside the room's walls.
    forward.set(Math.sin(residentFacing), 0, Math.cos(residentFacing));
    // Near a wall there is no room behind them, so the camera stops a metre short of the wall, clear
    // of what stands against it, and rises to look down over their head instead.
    const KEEP = 1.1;
    let behind = 2.9;
    let camX = 0;
    let camZ = 0;
    // If the spot behind them is inside a bench, the camera comes in closer until it is clear.
    for (;;) {
      // Kept inside the room the scientist is in, so it never looks through a wall.
      const [west, east] = roomWalls(roomOf(at.x));
      const rawX = at.x - forward.x * behind;
      const rawZ = at.z - forward.z * behind;
      let lowX = west + KEEP;
      let highX = east - KEEP;
      // Going through a doorway, the camera follows through the opening behind them. Held to the
      // new room's side of the wall it would have nowhere to go but up over their head, and the
      // view would swing down at the floor each time they changed rooms.
      let opening: number | null = null;
      for (const [doorX, gapZ] of DOORWAYS) {
        if (Math.abs(at.z - gapZ) > DOOR_GAP / 2 - 0.15 || Math.abs(at.x - doorX) > 3.4) continue;
        if (doorX < at.x && rawX < doorX + KEEP) {
          lowX = -Infinity;
          opening = gapZ;
        } else if (doorX > at.x && rawX > doorX - KEEP) {
          highX = Infinity;
          opening = gapZ;
        }
      }
      camX = Math.max(lowX, Math.min(highX, rawX));
      if (opening === null) camZ = Math.max(WALL_Z + KEEP, Math.min(roomFront(roomOf(at.x)) - KEEP, rawZ));
      else camZ = Math.max(opening - DOOR_GAP / 2 + 0.4, Math.min(opening + DOOR_GAP / 2 - 0.4, rawZ));
      if (behind <= 0.4 || !insideFurniture(camX, camZ, null)) break;
      behind -= 0.25;
    }
    const room = Math.hypot(camX - at.x, camZ - at.z);
    // The rise stops well short of the ceiling. Left unchecked it put the camera inside the ceiling
    // slab when they stood with their back to a wall, which blacked out the view.
    cameraGoal.set(camX, Math.min(CEILING_Y - 0.5, 2.25 + Math.max(0, 2.9 - room) * 0.55), camZ);
    lookGoal.set(at.x + forward.x * 3, 1.3 + lookTilt * 3, at.z + forward.z * 3);
  }
  // The view through their eyes follows closely. Moving out to an object, or back, is a slower glide.
  firstPerson += ((target ? 0 : 1) - firstPerson) * Math.min(1, dt * 2.5);
  const ease = control.reduced || !cameraReady ? 1 : Math.min(1, dt * (3 + 5 * (target ? 0 : firstPerson * firstPerson)));

  camera.position.lerp(cameraGoal, ease);
  look.lerp(lookGoal, ease);
  camera.lookAt(look);
  cameraReady = true;

  // Hovered and selected objects get an outline and a brighter label.
  for (const entry of stations) {
    const lit = entry.id === hovered || entry.id === props.selected || entry.id === nearby;
    entry.glow += ((lit ? 1 : 0) - entry.glow) * Math.min(1, dt * 10);
    // The open doorway gets no outline: the visitors are the focus there.
    (entry.outline.material as LineBasicMaterial).opacity = entry.id === "door" && props.selected === "door" ? 0 : entry.glow * 0.9;
    (entry.label.material as SpriteMaterial).color.copy(tint.copy(LABEL_IDLE).lerp(ACCENT, entry.glow));
    // With one object in focus, the other labels step back.
    // The object in focus needs no label: the panel beside it says what it is.
    // A label right in front of the camera would fill the screen, so it fades out as the camera nears it.
    const nearness = Math.min(1, Math.max(0, (camera.position.distanceTo(entry.label.getWorldPosition(labelAt)) - 1.6) / 1.4));
    // Labels are drawn over everything so they stay readable, which would also show them through
    // walls. So only the labels of the room the scientist is in are shown.
    const faded = inThisRoom(entry) && !entry.quiet ? (!props.selected ? 1 : entry.id === props.selected ? 0 : 0.25) * nearness : 0;
    (entry.label.material as SpriteMaterial).opacity += (faded - (entry.label.material as SpriteMaterial).opacity) * Math.min(1, dt * 6);
  }

  if (!control.reduced) {
    // Redraw the pipeline screen a few times a second, not every frame.
    const tick = Math.floor(elapsed * 8);
    if (tick !== lastScreen) {
      lastScreen = tick;
      drawScreen(elapsed);
      drawScope(elapsed);
      drawSim(elapsed);
      drawStmScreen(elapsed);
    }
    sampleGlow?.color.setRGB(1, 0.5 + 0.12 * Math.sin(elapsed * 2), 0.2);
    sampleLight.intensity = 1.6 + 0.4 * Math.sin(elapsed * 2);
  }
});

onBeforeUnmount(() => {
  root.traverse((object: any) => {
    object.geometry?.dispose?.();
    object.material?.map?.dispose?.();
    object.material?.dispose?.();
  });
});
</script>
