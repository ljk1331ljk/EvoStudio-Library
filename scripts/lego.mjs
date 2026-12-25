// A small LEGO brick builder for the library's generated props. A Build collects bricks on a stud grid and
// turns them into an EvoStudio model prop: one LDraw composite (standard part numbers, the app fetches the part
// files) plus the collision outline. Units: x and y in studs (8 mm), z in plates (3.2 mm).
//   const b = new Build(); b.brick(0, 0, 0, 4, 6, 15); b.plate(...); b.tile(...); b.sphere(...)
//   b.prop({ uid, name, x, y, heading, movable })   // x, y: where the middle of the footprint stands (cm)
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const STUD = 0.8, PLATE = 0.32, BRICK = 3; // cm, cm, plates
export const COLOR = { black: 0, blue: 1, green: 2, red: 4, brown: 6, lgrey: 71, dgrey: 72, white: 15, yellow: 14, orange: 25, lime: 10, tan: 19, lavender: 31, pink: 5, dblue: 272, dgreen: 288 };
const HEX = { 0: '#1b2a34', 1: '#0055bf', 2: '#237841', 4: '#c91a09', 5: '#fc97ac', 6: '#582a12', 10: '#bbe90b', 14: '#f2cd37', 15: '#f4f4f4', 19: '#e4cd9e', 25: '#fe8a18', 31: '#a06eb9', 71: '#a0a5a9', 72: '#6c6e68', 272: '#0b3b74', 288: '#184632' };

// [long, short] -> part number
const PARTS = {
  brick: { '1x1': 3005, '2x1': 3004, '3x1': 3622, '4x1': 3010, '6x1': 3009, '8x1': 3008, '2x2': 3003, '3x2': 3002, '4x2': 3001, '6x2': 2456, '8x2': 3007 },
  plate: { '1x1': 3024, '2x1': 3023, '3x1': 3623, '4x1': 3710, '6x1': 3666, '8x1': 3460, '2x2': 3022, '3x2': 3021, '4x2': 3020, '6x2': 3795, '8x2': 3034, '4x4': 3031, '6x4': 3032, '8x4': 3035, '6x6': 3958, '8x8': 41539 },
  tile: { '1x1': '3070b', '2x1': '3069b', '3x1': 63864, '4x1': 2431, '6x1': 6636, '8x1': 4162, '2x2': '3068b' },
};
const HEIGHT = { brick: 3, plate: 1, tile: 1 }; // in plates
const r2 = (n) => Math.round(n * 100) / 100 || 0;

export class Build {
  constructor() { this.items = []; this.extra = []; }
  // A rectangle nx x ny (studs along x and y) of one kind, split into real parts where no single part exists.
  put(kind, x, y, z, nx, ny, color) {
    const [a, b] = nx >= ny ? [nx, ny] : [ny, nx], part = PARTS[kind][`${a}x${b}`];
    if (part) { this.items.push({ kind, x, y, z, nx, ny, color, part, turn: ny > nx }); return this; }
    const cut = (n) => Math.max(1, Math.floor(n / 2));
    if (nx >= ny) { const l = Math.min(cut(nx), nx - 1) || 1; this.put(kind, x, y, z, l, ny, color); this.put(kind, x + l, y, z, nx - l, ny, color); }
    else { const l = Math.min(cut(ny), ny - 1) || 1; this.put(kind, x, y, z, nx, l, color); this.put(kind, x, y + l, z, nx, ny - l, color); }
    return this;
  }
  brick(x, y, z, nx, ny, color, layers = 1) { for (let i = 0; i < layers; i++) this.put('brick', x, y, z + i * BRICK, nx, ny, color); return this; }
  plate(x, y, z, nx, ny, color) { return this.put('plate', x, y, z, nx, ny, color); }
  tile(x, y, z, nx, ny, color) { return this.put('tile', x, y, z, nx, ny, color); }
  // A ball (the barriers' red and blue balls): centre in studs, radius in cm, bottom at z plates.
  sphere(x, y, z, radius, color) { this.extra.push({ x, y, z, radius, color }); return this; }
  get height() { return r2(Math.max(0, ...this.items.map((i) => (i.z + HEIGHT[i.kind]) * PLATE), ...this.extra.map((e) => e.z * PLATE + 2 * e.radius))); }

  // The collision outline: stud columns with the same runs of heights joined into rectangles.
  outline() {
    const cols = new Map();
    const add = (x, y, lo, hi) => { const k = `${x},${y}`; (cols.get(k) || cols.set(k, []).get(k)).push([lo, hi]); };
    for (const i of this.items) for (let u = 0; u < i.nx; u++) for (let v = 0; v < i.ny; v++) add(i.x + u, i.y + v, i.z * PLATE, (i.z + HEIGHT[i.kind]) * PLATE);
    for (const e of this.extra) { const n = Math.max(1, Math.ceil(e.radius / STUD)); for (let u = -n; u < n; u++) for (let v = -n; v < n; v++) if (Math.hypot((u + 0.5) * STUD, (v + 0.5) * STUD) <= e.radius) add(Math.floor(e.x) + u, Math.floor(e.y) + v, e.z * PLATE, e.z * PLATE + 2 * e.radius); }
    const layers = new Map();
    for (const [k, runs] of cols) {
      runs.sort((a, b) => a[0] - b[0]);
      const m = []; for (const r of runs) { const l = m.at(-1); if (l && r[0] <= l[1] + 1e-6) l[1] = Math.max(l[1], r[1]); else m.push([...r]); }
      for (const [lo, hi] of m) { const q = `${r2(lo)},${r2(hi)}`; (layers.get(q) || layers.set(q, new Set()).get(q)).add(k); }
    }
    const boxes = [];
    for (const [q, set] of layers) {
      const z = q.split(',').map(Number), left = new Set(set);
      for (const k of [...set].sort((a, b) => { const [x, y] = a.split(',').map(Number), [u, v] = b.split(',').map(Number); return y - v || x - u; })) {
        if (!left.has(k)) continue;
        const [x, y] = k.split(',').map(Number); let w = 1, h = 1;
        while (left.has(`${x + w},${y}`)) w++;
        for (let ok = true; ok;) { for (let i = 0; i < w && ok; i++) ok = left.has(`${x + i},${y + h}`); if (ok) h++; }
        for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) left.delete(`${x + i},${y + j}`);
        boxes.push({ box: [x * STUD, y * STUD, (x + w) * STUD, (y + h) * STUD], z });
      }
    }
    return boxes;
  }

  // The prop. x, y: where the middle of the footprint (cm); movable props can be pushed and carried.
  prop({ uid, name, x, y, heading = 0, movable = false, mass }) {
    const boxes = this.outline();
    const lo = [Math.min(...boxes.map((b) => b.box[0])), Math.min(...boxes.map((b) => b.box[1]))], hi = [Math.max(...boxes.map((b) => b.box[2])), Math.max(...boxes.map((b) => b.box[3]))];
    const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
    // model frame (cm, x right, y forward, z up) -> LDraw (-x, -z, -y) x 25 (LDU per cm)
    const ldu = (mx, my, mz) => [-(mx - c[0]) * 25, -mz * 25, -(my - c[1]) * 25].map((n) => +n.toFixed(2));
    const lines = [];
    for (const i of this.items) {
      const h = HEIGHT[i.kind] * 8, top = (i.z * 8 + h) / 25; // the origin of a brick is on its top face
      const p = ldu((i.x + i.nx / 2) * STUD, (i.y + i.ny / 2) * STUD, top);
      lines.push(`1 ${i.color} ${p.join(' ')} ${i.turn ? '0 0 1 0 1 0 -1 0 0' : '1 0 0 0 1 0 0 0 1'} ${i.part}.dat`);
    }
    for (const e of this.extra) {
      const p = ldu(e.x * STUD, e.y * STUD, e.z * PLATE + e.radius), s = e.radius * 25;
      lines.push(`1 ${e.color} ${p.join(' ')} ${s} 0 0 0 ${s} 0 0 0 ${s} 4-4sphe.dat`);
    }
    const text = ['0 ' + name, '0 BFC CERTIFY CCW', ...lines].join('\n');
    const sha = crypto.createHash('sha1').update(text).digest('hex').slice(0, 8), id = `wro-${uid}-${sha}.dat`;
    const shape = boxes.map(({ box: [x0, y0, x1, y1], z }) => ({ p: [[y0, -x1], [y1, -x1], [y1, -x0], [y0, -x0]].map(([f, l]) => [f - c[1], l + c[0]]).flat().map(r2), z }));
    const size = (i) => r2(hi[i] - lo[i]);
    return {
      kind: 'model', name, uid, x: r2(x), y: r2(y), heading, len: size(1), wid: size(0), height: this.height, ...(movable ? { movable: true } : {}), ...(mass ? { mass } : {}), shape,
      model: { axes: 2, key: `${uid}-${sha}`, parts: [{ id: 'p1', partId: id, color: '16', transform: { position: [0, 0, 0], rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1] }, line: 1 }], embeddedGz: zlib.gzipSync(JSON.stringify({ [id]: text }), { level: 9 }).toString('base64'), originMm: [0, 0, 0] },
    };
  }
}
export const hex = (code) => HEX[code] || '#888';
