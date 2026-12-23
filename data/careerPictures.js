// The picture the finished career scan adds up to.
// Each layout says where the six stops sit and supplies a height map (the "picture") that is laid
// under the molecules. The picture is hidden until a patch is scanned, and shows in full once every
// stop has been scanned.
//
// A layout returns:
//   spots    where each stop sits: [across, away], both 0 to 1, in career order
//   patch    half the width of the square the tip scans for one stop
//   ring     distance from a molecule's centre to its ligands
//   lattice  the fine background texture: "triangular", "kagome" or "none"
//   picture  Float32Array of SIZE * SIZE heights (row 0 is the near edge), or null
//   notes    extra text labels shown with the finished picture: [{ text, u, v, stops }], where
//            stops lists the stops the label belongs to; it is hidden when none of them is shown
//
// Every layout is given on(index), which says whether the chosen tip shows that stop. Lines that
// lead to a stop the tip leaves out are not drawn.

export const PICTURE_SIZE = 512;
const N = PICTURE_SIZE;

// ----- Drawing helpers: all work on a Float32Array of N * N heights -----

// Adds one round atom.
function atom(field, u, v, height, sharpness) {
  const reach = Math.sqrt(7 / sharpness);
  const i0 = Math.max(0, Math.floor((u - reach) * N));
  const i1 = Math.min(N - 1, Math.ceil((u + reach) * N));
  const j0 = Math.max(0, Math.floor((v - reach) * N));
  const j1 = Math.min(N - 1, Math.ceil((v + reach) * N));
  for (let j = j0; j <= j1; j += 1) {
    for (let i = i0; i <= i1; i += 1) {
      const du = (i + 0.5) / N - u;
      const dv = (j + 0.5) / N - v;
      field[j * N + i] += height * Math.exp(-(du * du + dv * dv) * sharpness);
    }
  }
}

// Raises a low ridge along a line of points (a "bond"). Overlapping ridges do not pile up.
function ridge(field, points, height, width) {
  const reach = width * 3;
  for (let s = 0; s < points.length - 1; s += 1) {
    const [ax, ay] = points[s];
    const [bx, by] = points[s + 1];
    const lengthSquared = (bx - ax) ** 2 + (by - ay) ** 2 || 1e-9;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach) * N));
    const i1 = Math.min(N - 1, Math.ceil((Math.max(ax, bx) + reach) * N));
    const j0 = Math.max(0, Math.floor((Math.min(ay, by) - reach) * N));
    const j1 = Math.min(N - 1, Math.ceil((Math.max(ay, by) + reach) * N));
    for (let j = j0; j <= j1; j += 1) {
      for (let i = i0; i <= i1; i += 1) {
        const u = (i + 0.5) / N;
        const v = (j + 0.5) / N;
        const t = Math.min(1, Math.max(0, ((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / lengthSquared));
        const d2 = (u - ax - t * (bx - ax)) ** 2 + (v - ay - t * (by - ay)) ** 2;
        const value = height * Math.exp(-d2 / (2 * width * width));
        if (value > field[j * N + i]) field[j * N + i] = value;
      }
    }
  }
}

// Softens a field so hard edges become slopes.
function blur(field, radius, passes = 2) {
  const scratch = new Float32Array(N * N);
  for (let pass = 0; pass < passes; pass += 1) {
    for (const [stepI, stepJ, from, to] of [
      [1, 0, field, scratch],
      [0, 1, scratch, field],
    ]) {
      for (let j = 0; j < N; j += 1) {
        for (let i = 0; i < N; i += 1) {
          let sum = 0;
          for (let k = -radius; k <= radius; k += 1) {
            const ii = Math.min(N - 1, Math.max(0, i + k * stepI));
            const jj = Math.min(N - 1, Math.max(0, j + k * stepJ));
            sum += from[jj * N + ii];
          }
          to[j * N + i] = sum / (2 * radius + 1);
        }
      }
    }
  }
  return field;
}

// Draws with the browser's 2D canvas and returns how covered each pixel is, 0 to 1.
// The canvas counts rows from the top, so rows are flipped to put row 0 at the near edge.
function fromCanvas(draw) {
  const canvas = document.createElement("canvas");
  canvas.width = N;
  canvas.height = N;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  draw(ctx);
  const pixels = ctx.getImageData(0, 0, N, N).data;
  const field = new Float32Array(N * N);
  for (let j = 0; j < N; j += 1) {
    for (let i = 0; i < N; i += 1) field[(N - 1 - j) * N + i] = pixels[(j * N + i) * 4 + 3] / 255;
  }
  return field;
}

// Points spaced evenly along a line of points.
function along(points, spacing) {
  const out = [];
  let carry = 0;
  for (let s = 0; s < points.length - 1; s += 1) {
    const [ax, ay] = points[s];
    const [bx, by] = points[s + 1];
    const length = Math.hypot(bx - ax, by - ay);
    let d = carry;
    for (; d <= length; d += spacing) out.push([ax + ((bx - ax) * d) / length, ay + ((by - ay) * d) / length]);
    carry = d - length;
  }
  return out;
}

const far = (point, spots, distance) => spots.every(([x, y]) => Math.hypot(point[0] - x, point[1] - y) >= distance);

// ----- Layout 0: the plain grid (no picture) -----
function grid() {
  return {
    spots: [
      [0.2, 0.72],
      [0.5, 0.72],
      [0.8, 0.72],
      [0.2, 0.28],
      [0.5, 0.28],
      [0.8, 0.28],
    ],
    patch: 0.15,
    ring: 0.082,
    lattice: "triangular",
    picture: null,
    notes: [],
  };
}

// ----- Layout A: the initials "DA" written in atoms, with bonds tracing the career order -----
function initials(on) {
  // The D: a straight stem and a half-oval bowl. The A: two legs and a crossbar.
  const bowl = (from, to) =>
    Array.from({ length: 25 }, (_, k) => {
      const angle = ((from + ((to - from) * k) / 24) * Math.PI) / 180;
      return [0.15 + 0.28 * Math.cos(angle), 0.5 + 0.3 * Math.sin(angle)];
    });
  const stem = [
    [0.15, 0.2],
    [0.15, 0.8],
  ];
  const leftLeg = [
    [0.57, 0.2],
    [0.72, 0.8],
  ];
  const rightLeg = [
    [0.72, 0.8],
    [0.87, 0.2],
  ];
  const crossbar = [
    [0.625, 0.42],
    [0.815, 0.42],
  ];

  // The stops sit on the letters, in the order a pen would visit them.
  const spots = [
    [0.15, 0.2], // foot of the D
    [0.15, 0.8], // top of the D
    [0.43, 0.5], // widest point of the D
    [0.57, 0.2], // left foot of the A
    [0.72, 0.8], // peak of the A
    [0.87, 0.2], // right foot of the A
  ];

  const picture = new Float32Array(N * N);
  // Bonds in career order: up the stem, round the top of the D, across to the A, up and over it.
  // A bond is only drawn when the stops at both of its ends are shown.
  const bonds = [stem, bowl(90, 0), [spots[2], spots[3]], leftLeg, rightLeg];
  bonds.forEach((bond, index) => {
    if (on(index) && on(index + 1)) ridge(picture, bond, 0.22, 0.008);
  });

  // Atoms along every stroke, left out where a molecule already stands.
  const strokes = [stem, bowl(90, -90), leftLeg, rightLeg, crossbar];
  for (const stroke of strokes) {
    for (const point of along(stroke, 0.043)) {
      if (far(point, spots, 0.12)) atom(picture, point[0], point[1], 0.72, 2400);
    }
  }

  return { spots, patch: 0.14, ring: 0.082, lattice: "kagome", picture, notes: [] };
}

// ----- Layout B: a quantum corral. The stops form a ring and waves stand inside it -----
function corral() {
  const RADIUS = 0.33;
  const spots = [150, 90, 30, -30, -90, -150].map((degrees) => {
    const angle = (degrees * Math.PI) / 180;
    return [0.5 + RADIUS * Math.cos(angle), 0.5 + RADIUS * Math.sin(angle)];
  });

  // The monogram in the middle, as raised lettering.
  const monogram = blur(
    fromCanvas((ctx) => {
      ctx.font = `800 ${Math.round(N * 0.15)}px 'Bricolage Grotesque', 'Helvetica Neue', Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("DA", N / 2, N / 2 + N * 0.008);
    }),
    2
  );

  const picture = new Float32Array(N * N);
  const smooth = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };
  const wavelength = RADIUS / 4.25;
  for (let j = 0; j < N; j += 1) {
    for (let i = 0; i < N; i += 1) {
      const r = Math.hypot((i + 0.5) / N - 0.5, (j + 0.5) / N - 0.5);
      // Rings that stand between the middle and the wall, fading a little toward the wall.
      const inside = smooth(0.12, 0.17, r) * (1 - smooth(RADIUS - 0.05, RADIUS - 0.015, r));
      const wave = Math.cos((Math.PI * r) / wavelength) ** 2 * 0.26 * (1 - 0.35 * (r / RADIUS));
      picture[j * N + i] = wave * inside + monogram[j * N + i] * 0.6;
    }
  }

  // The wall of the corral: single atoms on the ring between the molecules.
  for (let degrees = 0; degrees < 360; degrees += 6) {
    const angle = (degrees * Math.PI) / 180;
    const point = [0.5 + RADIUS * Math.cos(angle), 0.5 + RADIUS * Math.sin(angle)];
    if (far(point, spots, 0.1)) atom(picture, point[0], point[1], 0.55, 3500);
  }

  return { spots, patch: 0.14, ring: 0.082, lattice: "triangular", picture, notes: [] };
}

// ----- Layout C: a map of the route up the US East Coast -----
// A rough outline of the coast from the Gulf to New England, as [longitude, latitude].
const COAST = [
  [-91, 29.3], [-89.2, 29.1], [-89.6, 30.2], [-88.0, 30.3], [-87.2, 30.4], [-86.3, 30.4], [-85.6, 30.1],
  [-85.3, 29.7], [-84.3, 30.0], [-83.7, 29.8], [-83.0, 29.1], [-82.7, 28.2], [-82.8, 27.7], [-82.3, 26.9],
  [-81.9, 26.4], [-81.7, 25.9], [-81.1, 25.2], [-80.4, 25.2], [-80.1, 25.8], [-80.0, 26.8], [-80.3, 27.6],
  [-80.6, 28.4], [-80.9, 29.1], [-81.3, 30.0], [-81.4, 30.7], [-81.1, 31.7], [-80.8, 32.1], [-79.9, 32.7],
  [-79.2, 33.2], [-78.9, 33.7], [-78.0, 33.9], [-77.2, 34.6], [-76.5, 34.7], [-75.6, 35.3], [-75.8, 36.2],
  [-76.0, 36.9], [-75.9, 37.3], [-75.3, 38.0], [-75.1, 38.7], [-75.5, 39.4], [-74.9, 39.0], [-74.3, 39.6],
  [-74.0, 40.3], [-73.9, 40.6], [-72.0, 40.95], [-72.6, 41.25], [-71.5, 41.4], [-70.6, 41.5], [-70.0, 41.7],
  [-70.1, 42.0], [-70.7, 42.3], [-70.8, 43.5], [-91, 43.5],
];

// Longitude and latitude to a position on the surface. The window is 22 degrees wide and 18 tall,
// which is close to square on the ground at this latitude.
const place = (longitude, latitude) => [(longitude + 90) / 22, (latitude - 24.5) / 18];

function map(on) {
  const charleston = place(-79.93, 32.78);
  const orlando = place(-81.38, 28.54);
  const atlanta = place(-84.39, 33.75);
  const wayne = place(-75.39, 40.04);

  // Two cities hold two stops each, so those molecules sit just offshore, tied to their city.
  const spots = [
    [0.62, 0.36], // College of Charleston
    [0.2, 0.2], // UCF Ph.D.
    [0.58, 0.17], // UCF postdoc
    [0.72, 0.52], // Bear Cognition
    atlanta, // Coca-Cola
    wayne, // PowerPay
  ];

  const land = blur(
    fromCanvas((ctx) => {
      ctx.beginPath();
      COAST.forEach(([longitude, latitude], index) => {
        const [u, v] = place(longitude, latitude);
        ctx[index ? "lineTo" : "moveTo"](u * N, (1 - v) * N);
      });
      ctx.closePath();
      ctx.fill();
    }),
    2
  );

  // The Appalachians, as one soft ridge.
  const mountains = new Float32Array(N * N);
  ridge(
    mountains,
    [[-84.2, 34.8], [-82.5, 35.8], [-81, 36.8], [-79.5, 38.3], [-78.2, 39.8], [-77, 41]].map((p) => place(...p)),
    0.2,
    0.02
  );

  // The route between the cities, and a tie from each shared city to its two molecules.
  const lines = new Float32Array(N * N);
  // Each is only drawn when the stops it joins are shown by the chosen tip.
  if (on(0)) ridge(lines, [charleston, spots[0]], 0.16, 0.005);
  if (on(3)) ridge(lines, [charleston, spots[3]], 0.16, 0.005);
  if (on(1)) ridge(lines, [orlando, spots[1]], 0.16, 0.005);
  if (on(2)) ridge(lines, [orlando, spots[2]], 0.16, 0.005);
  if ((on(0) && on(1)) || (on(2) && on(3))) ridge(lines, [charleston, orlando], 0.3, 0.006);
  if (on(3) && on(4)) ridge(lines, [charleston, atlanta], 0.3, 0.006);
  if (on(4) && on(5)) ridge(lines, [atlanta, wayne], 0.3, 0.006);

  const picture = new Float32Array(N * N);
  for (let j = 0; j < N; j += 1) {
    for (let i = 0; i < N; i += 1) {
      const index = j * N + i;
      // The land is a low plateau textured with atoms; the sea is left flat.
      const x = ((i + 0.5) / N - 0.5) * 150;
      const y = ((j + 0.5) / N - 0.5) * 150;
      const atoms = Math.cos(x) + Math.cos(-0.5 * x + 0.8660254 * y) + Math.cos(-0.5 * x - 0.8660254 * y);
      picture[index] = land[index] * (0.3 + ((atoms + 1.5) / 4.5) * 0.1 + mountains[index]) + lines[index];
    }
  }
  if (on(0) || on(3)) atom(picture, charleston[0], charleston[1], 0.45, 3500);
  if (on(1) || on(2)) atom(picture, orlando[0], orlando[1], 0.45, 3500);

  return {
    spots,
    patch: 0.11,
    ring: 0.062,
    lattice: "none",
    picture,
    notes: [
      { text: "Charleston", u: charleston[0] - 0.02, v: charleston[1] + 0.05, stops: [0, 3] },
      { text: "Orlando", u: orlando[0], v: orlando[1] + 0.05, stops: [1, 2] },
      { text: "Atlanta", u: atlanta[0], v: atlanta[1] - 0.1, stops: [4] },
      { text: "Wayne, PA", u: wayne[0] - 0.17, v: wayne[1], stops: [5] },
    ],
  };
}

const builders = { grid, initials, corral, map };

// active is the list of stops the chosen tip shows: [true, false, ...]. Left out, every stop is shown.
export function buildLayout(name, active) {
  return (builders[name] ?? grid)((index) => active?.[index] !== false);
}
