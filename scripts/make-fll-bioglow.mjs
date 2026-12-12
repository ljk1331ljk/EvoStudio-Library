// Writes missions/fll-bioglow-models.mission.json: the 15 mission models of FIRST LEGO League BIOGLOW (Founders
// Edition) on the fll-bioglow-founders map. Run `node scripts/make-fll-bioglow.mjs`, then build-index.mjs.
//
// The models are simplified stand-ins made of boxes and cylinders. Their places and turns come from FIRST's
// "Wireframe & Path Diagram" (20 cm grid); their sizes and heights are estimated from the pictures in the Field
// Setup Guide and the Robot Game Rulebook. Nothing on them turns or slides: a prop is either fixed to the mat or
// one loose piece (movable). Units: cm and degrees.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The mat lies 18.1 cm from the left wall, against the bottom wall. The diagram is drawn 0.8 % short in height.
const MAT_X = 18.1, TALL = 1.008;

// LDraw colours.
const BLACK = 0, GREEN = 2, RED = 4, YELLOW = 14, WHITE = 15, TAN = 19, ORANGE = 25, LIME = 27, BROWN = 70, GREY = 71, DARK = 72, PINK = 5, BLUE = 1;

// ---------------------------------------------------------------- Two part shapes: a cube and a cylinder, 20 LDU
// A face with its corners turned so that it looks outwards (the shapes stand around the origin).
const face = (pts) => {
  const [a, b, c] = pts, u = b.map((n, i) => n - a[i]), v = c.map((n, i) => n - a[i]);
  const out = a[0] * (u[1] * v[2] - u[2] * v[1]) + a[1] * (u[2] * v[0] - u[0] * v[2]) + a[2] * (u[0] * v[1] - u[1] * v[0]);
  return `${pts.length} 16 ${(out < 0 ? [...pts].reverse() : pts).flat().map((n) => +n.toFixed(3)).join(' ')}`;
};
const HEAD = '0 BFC CERTIFY CCW';
const cube = () => ['0 EvoIDE box', HEAD, ...[-10, 10].flatMap((s) => [0, 1, 2].map((k) => face([[-10, -10], [10, -10], [10, 10], [-10, 10]].map(([a, b]) => { const p = [a, b]; p.splice(k, 0, s); return p; }))))].join('\n');
const N = 16, ring = Array.from({ length: N }, (_, i) => [Math.cos((2 * Math.PI * i) / N), Math.sin((2 * Math.PI * i) / N)]);
const cylinder = () => ['0 EvoIDE cylinder', HEAD, ...ring.flatMap((a, i) => {
  const b = ring[(i + 1) % N], at = ([x, y], z) => [x * 10, y * 10, z];
  return [face([at(a, -10), at(b, -10), at(b, 10), at(a, 10)]), ...[-10, 10].map((z) => face([at(a, z), at(b, z), [0, 0, z]]))];
})].join('\n');
const SHAPES = zlib.gzipSync(JSON.stringify({ 'evo-box.dat': cube(), 'evo-cyl.dat': cylinder() }), { level: 9 }).toString('base64');

// ---------------------------------------------------------------- Pieces, in the prop's own frame:
// x to its right, y away from its front, z up. A piece is a unit cube or cylinder (-1..1) put through `axes`
// (its three half-size axes, as columns) and moved to `at`.
const rot = (v, deg) => { const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]]; }; // clockwise
// A box standing at height z: w wide (x), d deep (y), h high, turned clockwise.
const box = (color, x, y, z, w, d, h, turn = 0) => ({ part: 'evo-box.dat', color, at: [x, y, z + h / 2], axes: [rot([w / 2, 0, 0], turn), rot([0, d / 2, 0], turn), [0, 0, h / 2]] });
// An upright cylinder.
const cyl = (color, x, y, z, dia, h) => ({ part: 'evo-cyl.dat', color, at: [x, y, z + h / 2], axes: [[dia / 2, 0, 0], [0, dia / 2, 0], [0, 0, h / 2]] });
// A beam from point a to point b, t thick (flat: its width when that differs).
const beam = (color, a, b, t = 0.8, flat = t) => {
  const d = b.map((n, i) => n - a[i]), l = Math.hypot(...d), u = d.map((n) => n / l);
  const side = Math.hypot(u[0], u[1]) < 1e-6 ? [1, 0, 0] : [u[1] / Math.hypot(u[0], u[1]), -u[0] / Math.hypot(u[0], u[1]), 0];
  const up = [side[1] * u[2] - side[2] * u[1], side[2] * u[0] - side[0] * u[2], side[0] * u[1] - side[1] * u[0]];
  return { part: 'evo-box.dat', color, at: a.map((n, i) => (n + b[i]) / 2), axes: [side.map((n) => (n * flat) / 2), u.map((n) => (n * l) / 2), up.map((n) => (n * t) / 2)], long: 1 };
};
// Beams through a list of points (a tube, a vine, a loop).
const tube = (color, points, t = 0.6) => points.slice(1).map((p, i) => beam(color, points[i], p, t));
// An open frame in the x-z plane at depth y.
const frame = (color, x, y, z, w, h, t = 0.8) => [box(color, x - w / 2 + t / 2, y, z, t, t, h), box(color, x + w / 2 - t / 2, y, z, t, t, h), box(color, x, y, z, w - 2 * t, t, t), box(color, x, y, z + h - t, w - 2 * t, t, t)];

const r2 = (n) => +(+n.toFixed(2)), r4 = (n) => +(+n.toFixed(4)) || 0;
function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cross(h.at(-2), h.at(-1), q) <= 1e-6) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
// What the piece collides with: outlines seen from above with their heights, in the simulator's prop frame (forward,
// left). A leaning beam is cut into lengths, so the robot can pass under its high end.
function outlinesOf(pc) {
  const ends = pc.part === 'evo-cyl.dat' ? ring : [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const rise = Math.abs(pc.axes[1][2]) * 2, cuts = pc.long && rise > 1 ? Math.ceil(rise / 1.5) : 1, out = [];
  for (let k = 0; k < cuts; k++) {
    const pts = pc.long
      ? [-1 + (2 * k) / cuts, -1 + (2 * (k + 1)) / cuts].flatMap((v) => [-1, 1].flatMap((a) => [-1, 1].map((c) => [a, v, c])))
      : [-1, 1].flatMap((c) => ends.map(([a, b]) => [a, b, c]));
    const at = pts.map(([a, b, c]) => pc.at.map((n, i) => n + a * pc.axes[0][i] + b * pc.axes[1][i] + c * pc.axes[2][i]));
    const z = at.map((p) => p[2]);
    out.push({ p: hull(at.map(([x, y]) => [y, -x])).flat().map(r2), z: pc.thin ? [0, 0] : [r2(Math.max(0, Math.min(...z))), r2(Math.max(...z))] }); // thin: wheels roll over it
  }
  return out;
}
const SCALE = 25; // LDU per cm
const toLdu = ([x, y, z]) => [-x * SCALE, -z * SCALE, -y * SCALE];

// A prop at (gx, gy) on the diagram's grid (cm from the mat's bottom left corner), turned `heading` clockwise.
// Pieces are given around that point and re-centred, so the prop turns about its own middle when it is pushed.
function prop(uid, name, gx, gy, heading, pieces, movable = false) {
  pieces = pieces.flat(Infinity);
  const shape = pieces.flatMap(outlinesOf), xs = shape.flatMap((s) => s.p.filter((_, i) => i % 2)).map((n) => -n), ys = shape.flatMap((s) => s.p.filter((_, i) => i % 2 === 0));
  const mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, 0], off = rot(mid, heading);
  for (const pc of pieces) pc.at = pc.at.map((n, i) => n - mid[i]);
  const parts = pieces.map((pc, i) => {
    const cols = pc.axes.map((a) => toLdu(a).map((n) => n / 10));
    return { id: `p${i + 1}`, partId: pc.part, color: String(pc.color), transform: { position: toLdu(pc.at).map(r4), rotation: [0, 1, 2].flatMap((r) => cols.map((c) => r4(c[r]))) }, line: i + 1 };
  });
  return {
    kind: 'model', name, len: r2(Math.max(...ys) - Math.min(...ys)), wid: r2(Math.max(...xs) - Math.min(...xs)), height: Math.max(0.3, r2(Math.max(...shape.map((s) => s.z[1])))),
    shape: pieces.flatMap(outlinesOf), model: { axes: 2, key: `fll-bioglow:${uid}`, parts, embeddedGz: SHAPES, originMm: [0, 0, 0] },
    uid, x: r2(MAT_X + gx + off[0]), y: r2(gy * TALL + off[1]), heading, ...(movable ? { movable: true } : {}),
  };
}

// ---------------------------------------------------------------- The models
const objects = [];
const add = (...a) => objects.push(prop(...a));

// M01: the launch tower, the drone and the red push block lie along the bottom wall, joined by four rods.
add('m01-drone', 'M01 Drone Survey: launcher and drone', 88.6, 5.5, 0, [
  cyl(DARK, 26.3, 0, 0, 6.4, 1.6), box(GREEN, 26.3, 0, 1.6, 2, 2, 3), cyl(YELLOW, 26.3, 0, 4.6, 1.2, 1.6),
  box(RED, -26.2, 0, 0, 5, 3.4, 2.4),
  box(WHITE, 0, 0, 0, 2.4, 2.4, 1.2), [[0, 1.7], [0, -1.7], [1.7, 0], [-1.7, 0]].map(([x, y]) => cyl(BLACK, x, y, 0.6, 1.5, 0.8)),
  [-2.1, 2.1].flatMap((y) => [beam(BLACK, [-26, y, 1], [0, y, 1], 0.5), beam(BLACK, [0, y * 1.35, 1], [26.3, y * 1.35, 1], 0.5)]),
]);
add('m01-lidar', 'M01 Drone Survey: LiDAR map', 104.6, 23.3, -30, [
  box(GREY, 0, 2.6, 0, 9, 1.6, 2.4), box(GREY, -3.9, 0, 0, 1.2, 4.4, 2.4), box(GREY, 3.9, 0, 0, 1.2, 4.4, 2.4),
  box(DARK, 0, -1, 1, 6.4, 5, 1), box(GREEN, 0, -1, 2, 4.8, 3.2, 1), box(ORANGE, -5.6, 1.2, 1, 2.2, 0.6, 0.6),
]);
// M02: a stalk with two tube loops; the three seeds hang on it.
const loop = (s) => [[0, 0, 24], [s * 4, 0, 25], [s * 7.5, 0, 22.5], [s * 8.6, 0, 18.5], [s * 7, 0, 15], [s * 3, 0, 13.5]];
add('m02-stalk', 'M02 Exploding Seeds', 63.4, 53.4, 45, [
  frame(GREY, 0, 2.4, 0, 6.4, 1.6), box(GREY, 0, -2.4, 0, 6.4, 1.6, 1.6), box(GREY, 0, 2.4, 0, 6.4, 1.6, 1.6), box(DARK, -2.6, 0, 0, 1.2, 4, 1.6), box(DARK, 2.6, 0, 0, 1.2, 4, 1.6),
  box(LIME, 0, 0, 0, 0.8, 1.6, 12), box(LIME, 0, 0, 12, 4, 1, 6), box(YELLOW, 0, 0, 18, 1.2, 1.2, 6.4), [-1, 1].map((s) => tube(LIME, loop(s))),
  [[0, -1.4, 8], [-3.4, -0.4, 12.6], [3.4, -0.4, 12.6]].map(([x, y, z]) => cyl(BROWN, x, y, z, 2.4, 2.4)),
]);
// M03: the rock in its frame, with the two red levers up.
add('m03-rock', 'M03 Flip the Rock', 8, 65, 0, [
  box(LIME, 0, -2.2, 0.8, 12, 0.8, 1.6), box(LIME, 0, 2.6, 0, 8, 1.6, 1.6), [-5.6, 5.6].map((x) => [box(GREY, x, 0.4, 0, 1.6, 5.6, 1.6), box(BLACK, x, -2.8, 0, 1.2, 1.6, 2.4)]),
  box(DARK, 0, 0.2, 1.6, 9, 4.4, 2), box(GREY, 0, 0.2, 3.6, 6.4, 3.4, 1.4), box(GREEN, -2.4, -2.4, 2.4, 2, 0.8, 2.2), box(GREEN, 2.4, -2.4, 2.4, 2, 0.8, 2.2), cyl(BLUE, 0, 0.2, 5, 1.2, 1.2),
  [-6, 6].map((x) => [beam(RED, [x, -1.6, 2], [x, 1, 4.4]), box(RED, x, 1.2, 4, 0.8, 0.8, 7)]),
]);
// M04: the nest is three low pads; a leaf with a loop lies on each. The referee chooses which one is the katydid.
const PADS = [['left', 7.6, 96.9, -90], ['middle', 10.3, 102.5, -45], ['right', 15.9, 104.8, 0]];
add('m04-nest', 'M04 Lucky Leaves: nest', 0, 0, 0, PADS.map(([, x, y, turn]) => ({ ...box(GREY, x, y * TALL, 0, 4.2, 4.8, 0.3, turn), thin: true })));
const leaf = [box(GREEN, 0, 0.2, 0.32, 3.2, 3.6, 1.6), beam(GREEN, [0, -0.6, 2], [0, 5.4, 4.2], 0.6, 2), box(BLACK, 0, -1.2, 1.92, 1.6, 0.8, 1.4),
  tube(ORANGE, [[-1, -1.2, 3.2], [-1.7, -1.2, 6], [-1.2, -1.2, 8.4], [0, -1.2, 9.4], [1.2, -1.2, 8.4], [1.7, -1.2, 6], [1, -1.2, 3.2]], 0.4)];
PADS.forEach(([id, x, y, turn]) => add(`m04-${id}`, id === 'middle' ? 'M04 Lucky Leaves: katydid' : `M04 Lucky Leaves: ${id} leaf`, x, y, turn, structuredClone(leaf), true));
// M05: the root's frame against the back wall.
add('m05-roots', 'M05 Reaching Roots', 40.2, 107.6, 0, [
  [-1.4, 1.4].map((x) => [box(GREY, x, 2.8, 0, 0.8, 0.8, 8), box(GREY, x, -0.8, 0, 0.8, 0.8, 8), box(GREY, x, 1, 7.2, 0.8, 2.8, 0.8)]),
  box(BROWN, 0, -2.4, 0, 3.4, 2.4, 2.4), box(BROWN, 0, 1, 0, 0.8, 0.8, 13), beam(BROWN, [0, 1, 13], [0, -3.6, 10], 0.8, 2.4),
  beam(GREEN, [0, 1.4, 13.4], [0, -2.4, 14], 0.8, 2.4), beam(RED, [-3.2, -3.4, 9.6], [3.2, -3.4, 9.6]), beam(RED, [-3.2, -2, 6.4], [3.2, -2, 6.4]),
]);
// M06 and M07: the nest (open towards the ant) with four leaf fragments, and the mycelium beside it. The ant slides in.
const NEST = [152, 105.6], TURN = 45;
add('m06-nest', 'M06 Leafcutter Frenzy: nest', ...NEST, TURN, [
  [-2.8, 2.8].map((x) => box(TAN, x, 0, 0, 1.6, 9.2, 4.8)), box(TAN, 0, 4, 0, 4, 1.2, 4.8), box(TAN, 0, 0, 4.8, 7.2, 9.2, 1.4),
  [[-1.8, -1.5, GREEN], [-0.6, 0.6, ORANGE], [0.8, 1.6, YELLOW], [2, 3, WHITE]].map(([x, y, c]) => box(c, x, y, 6.2, 1.4, 0.4, 4.6)),
]);
add('m06-ant', 'M06 Leafcutter Frenzy: ant', 145.2, 96.1, TURN, [
  box(GREY, 0, 0, 0, 4.8, 3.6, 0.6), box(BLACK, 0, 0, 0.6, 2.8, 2.8, 2), box(RED, 0, 0, 2.6, 2, 2, 0.8), cyl(RED, 0, 0, 3.4, 1.8, 1.8), box(WHITE, -0.6, 4.8, 0.6, 0.8, 6, 1),
], true);
add('m07-mycelium', 'M07 Humongous Fungus', 159.3, 105.6, 0, [
  box(GREY, 0, 0, 0, 4.8, 3.4, 1.6), [-1.2, 1.2].map((x) => [box(GREY, x, 0.8, 1.6, 0.8, 0.8, 7), box(WHITE, x, 0.4, 8.6, 0.8, 1.8, 4), beam(WHITE, [x, 0, 11], [x * 2, -5, 6], 0.8)]),
  box(RED, 0, 0.4, 9.6, 0.8, 1.6, 2.4), beam(WHITE, [0, 0, 8.4], [0, -5.6, 4.4], 0.8), beam(RED, [-3.6, -5.8, 4.2], [3.6, -5.8, 4.2]),
]);
// M08 and M09: the big tree, its research platform in front, and the vine on its right.
add('m08-m09-tree', 'M08 Tangled and M09 Research Platform', 57.5, 105, 0, [
  box(BROWN, 0, 1.4, 0, 7, 5, 2), box(BROWN, 0, 1.4, 2, 5, 4.4, 18), [[-6, -2], [6, 3], [-5, 5.4], [5, -2.6]].map(([x, y]) => beam(BROWN, [x * 0.5, 1.4 + (y - 1.4) * 0.5, 0.6], [x, y, 0.6], 1.2)),
  beam(BROWN, [0, 1.4, 20], [-6, 1, 25], 1), beam(BROWN, [0, 1.4, 20], [6, 1, 25], 1), box(GREEN, -7, 1, 25, 8, 8, 1), box(LIME, 0, 1.4, 26, 8, 8, 1), box(GREEN, 7, 1, 25, 8, 8, 1),
  box(TAN, 0, -5.2, 8.4, 11, 7.2, 1), [-4, 4].map((x) => beam(GREY, [x * 0.6, -1.6, 2], [x * 1.2, -7.6, 8.2])), box(RED, 0, -3.4, 1.6, 4, 1.6, 1.6), beam(RED, [-7, -4.2, 3], [7, -4.2, 3]),
  beam(BROWN, [-2, 1.4, 17], [-6, -1, 19]), box(BROWN, -6, -1, 15.6, 1.6, 1.6, 3),
  tube(GREEN, [[2.6, 0, 18], [5, -1, 17], [4.4, -1.4, 13], [6.6, -1.6, 10], [5.4, -1.8, 7.4], [8.4, -2, 6.6], [8.4, -2, 1]], 0.8),
]);
// M10: both habitats are loose, so a robot that hits one moves it.
add('m10-snail', 'M10 Fragile Microhabitats: snail', 74.7, 103.6, 25, [
  box(GREY, 0, 0, 0, 3.2, 3.2, 1.6), cyl(DARK, 0, 0.6, 1.6, 2, 1), beam(BROWN, [0.6, 0, 1.6], [-4, 0, 9]), beam(LIME, [1.2, 0.8, 2], [-3.2, 0.8, 9.4]), cyl(YELLOW, -3.6, 0.2, 9.4, 3, 2.4),
], true);
add('m10-spider', 'M10 Fragile Microhabitats: spider', 106.8, 74.4, 45, [
  box(GREEN, 0, -4.4, 0, 3.2, 1.6, 2.4), box(GREEN, 0, -4.4, 2.4, 0.8, 0.8, 4), beam(BROWN, [0, -4.4, 6.4], [0, -3.2, 10.4]), beam(BROWN, [0, -3.2, 10.4], [0, 2.4, 9]),
  [-2.8, 0.4, 3.6].map((y) => box(WHITE, 0, y, 0, 0.8, 0.8, 9.6)), [0.8, 4.8, 8.8].map((z) => [box(WHITE, 0, -1.2, z - 0.8, 0.8, 2.4, 0.8), box(WHITE, 0, 2, z - 0.8, 0.8, 2.4, 0.8)]), box(BLACK, -0.8, 0.4, 5, 0.8, 1.6, 1.6),
], true);
// M11: the root window, closed: its cover leans on the front (south-east).
add('m11-window', 'M11 Window to the Past', 140.7, 58.6, 135, [
  box(BROWN, 0, -0.6, 0, 7.8, 6.4, 7.6), box(GREEN, 0, -0.6, 7.6, 8, 8, 0.8), beam(BROWN, [0, 4.2, 0.4], [0, 3.2, 8], 0.4, 7.8), beam(RED, [-4, 3.6, 8.2], [5.6, 3.6, 8.2]),
  cyl(GREEN, 0, -0.6, 8.4, 2, 2.6), cyl(GREEN, 0, -0.6, 11, 0.8, 3), cyl(ORANGE, 0, -0.6, 14, 2.6, 1.6), cyl(PINK, 2.2, -2.4, 8.4, 1, 4),
  tube(BROWN, [[3.6, -2, 8.4], [5.6, -2.6, 8.8], [7.4, -3.2, 9.4]], 0.4), box(TAN, 7.4, -3.2, 6, 1.4, 1.4, 3.2),
]);
// M12: the old tree, its cane lying to the north and the support tie on its south side, and the separate post.
add('m12-elder', 'M12 Forest Elder', 193.8, 74.8, 0, [
  cyl(GREEN, 0, 0, 0, 6.4, 0.8), cyl(TAN, 0, 0, 0.8, 2.4, 9), beam(TAN, [0, 0, 9.6], [-1, 2.4, 14], 1.8), beam(TAN, [-1, 2.4, 14], [0, 1, 18], 1.2),
  box(GREEN, -1.6, 4, 14, 5, 5, 0.8), box(GREEN, 0, 1, 18, 4, 4, 0.8), beam(GREEN, [0, 2, 1.6], [0, 5, 1.6], 1), beam(BROWN, [0, 5, 1.6], [0, 11, 1], 0.8), box(BROWN, 0, 11.6, 0.2, 2.4, 1.2, 0.8),
  tube(RED, [[0, -1.6, 1.6], [0, -4.4, 2.4], [0, -6, 5.2], [0, -5.6, 8.6], [0, -3.4, 11], [0, -1, 11.4]], 0.8), tube(BROWN, [[-1, 1, 3], [-3.4, 2.4, 6], [-4.2, 2.8, 8]], 0.4), box(TAN, -4.4, 2.8, 5, 1.4, 1.4, 3),
]);
add('m12-post', 'M12 Forest Elder: post', 193.8, 54, 0, [box(GREY, -0.4, -1.4, 0, 1.6, 2.6, 1.6), box(GREY, 0.2, 1, 0, 1.6, 2.4, 1.6), box(WHITE, 0, 1.6, 1.6, 0.8, 0.8, 2.6), box(RED, 0, 1.6, 4.2, 2.4, 0.8, 0.8)]);
// M13 to M15 go on any dock; here: farm, mine and city. Every one is 8.7 x 13.6 cm, its long side along the dock.
const dock = (top) => [box(DARK, -3.9, 0, 0, 0.8, 13.6, 1.6), box(DARK, 3.9, 0, 0, 0.8, 13.6, 1.6),
  [-6.4, 6.4].map((y) => frame(top, 0, y, 0, 8.6, 8)), [-6.4, 6.4].map((y) => [box(GREY, 2.6, y, 8, 1.6, 1.6, 0.8), box(YELLOW, 2.6, y, 8.8, 1.6, 1.6, 0.6)])];
add('m14-station', 'M14 Seeds of Renewal (farm dock)', 99.8, 61.9, 0, [
  dock(BLACK), [-3.9, 3.9].map((x) => [box(BROWN, x, 0, 5.6, 0.8, 12, 1), box(GREEN, x, 0, 2.4, 0.8, 10, 1.6)]), [-4, -2, 0, 2, 4].map((y) => box(BROWN, 0, y, 5.6, 7, 0.5, 0.5)),
]);
add('m13-platform', 'M13 Keystone Species (mine dock)', 188.5, 101.8, 45, [
  dock(BLACK), [-3.9, 3.9].map((x) => box(GREEN, x, 0, 5, 0.8, 12, 1)), box(GREY, 0, 0, 1.6, 6, 8, 0.8),
  [-3, 3].map((y) => [beam(BROWN, [3.4, y, 6], [2, y, 10], 0.8), cyl(GREEN, 2, y, 9.6, 3, 1.2)]),
]);
add('m15-building', 'M15 Biocentric Architecture (city dock)', 128, 9, 0, [
  dock(LIME), box(TAN, 0.4, 2, 0, 7.4, 8, 7.6), box(GREY, 0, -4, 0, 7, 4, 0.8), box(LIME, 0.4, 2.8, 7.6, 7.4, 6, 0.8), box(BLACK, 0, -2.4, 8, 6.4, 4.4, 0.6), box(RED, -3.4, 2, 8.4, 2.4, 5, 0.8),
  beam(RED, [4, -3, 7], [6.6, -3, 7]), beam(RED, [4, -1, 3], [6.6, -1, 3]),
]);

// ---------------------------------------------------------------- What the simulator can score
// The ant's middle is at (169.1, 102.7) when its front is flat against the nest; half a centimetre short still counts.
const antIn = { x: 168.6, y: 102.2, w: 5, h: 5 };
const mission = { timeLimit: 150, objectives: [
  { id: 'm06', type: 'prop', name: 'M06: ant touching the nest (4 leaf fragments, 10 each)', points: 40, when: 'end', whole: false, prop: 'm06-ant', zone: antIn },
  { id: 'm10-spider', type: 'stay', name: 'M10: spider habitat not moved', points: 10, when: 'end', whole: false, prop: 'm10-spider' },
  { id: 'm10-snail', type: 'stay', name: 'M10: snail habitat not moved', points: 10, when: 'end', whole: false, prop: 'm10-snail' },
] };
const info = { name: 'FLL BIOGLOW (simple, loads faster)', group: 'FLL', author: 'TribalStudioz',
  about: 'Loads and runs faster: choose this one on a tablet or a slower computer. All 15 mission models at their official places, as simplified shapes. The ant, the leaves and katydid, and the spider and snail habitats can be moved; the other models are solid and do not work yet. Scored: M06 and M10.' };
const data = { evostudioPlayfield: 1, exported: { app: 'EvoIDE', at: '2026-12-12T00:00:00.000Z' }, info, mat: 'fll-bioglow-founders', start: { x: 34, y: 16, heading: 0 }, objects, mission };
const file = path.join(root, 'missions', 'fll-bioglow-models.mission.json');
fs.writeFileSync(file, JSON.stringify(data));
console.log(`${path.relative(root, file)}: ${objects.length} props, ${objects.reduce((n, o) => n + o.model.parts.length, 0)} pieces, ${fs.statSync(file).size} bytes`);
