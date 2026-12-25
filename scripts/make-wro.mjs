// Builds the WRO playfield files of the library:
//   WRO 2026 RoboMission Elementary "Robot Rockstars", Junior "Heritage Heroes", Senior "Mosaic Masters"
//   WRO 2027 Future Engineers "Smart Warehouse": Senior missions 1 and 2, Advanced missions 1 and 2
// Props are LEGO models (scripts/lego.mjs) or, for the Future Engineers 3D-printed parts, assemblies of solids. Each
// mission carries its scoring and its randomisation rules from the official game rules.
//   node scripts/make-wro.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Build, COLOR as C, hex } from './lego.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = (name, d) => fs.writeFileSync(path.join(root, 'missions', name), JSON.stringify(d));
const r1 = (n) => Math.round(n * 10) / 10;
// WRO mats are printed 1 px = 1 mm (2362 x 1143): pixel -> cm from the mat's bottom left corner.
const mm = (X, Y) => [r1(X / 10), r1((1143 - Y) / 10)];
const zone = (cx, cy, w, h) => ({ x: r1(cx - w / 2), y: r1(cy - h / 2), w: r1(w), h: r1(h) });
const AUTHOR = 'WRO (World Robot Olympiad) rules and mats; props built for EvoStudio';
const info = (name, about) => ({ name, group: 'WRO', author: AUTHOR, about });
const file = (nameInfo, mat, start, objects, mission) => ({ evostudioPlayfield: 1, exported: { app: 'EvoIDE', at: new Date().toISOString() }, info: nameInfo, mat, start, objects, mission });

let n = 0;
const id = () => `o${++n}`;
// An objective. `extra` adds zone, prop, any, touch, whole, not, z, if, needs, group, when ...
const obj = (type, name, points, extra) => ({ id: id(), type, name, points, when: 'end', whole: false, ...extra });
// A prop reaching an area: partly in (touch) and completely in (whole) add up to the rule's two score levels.
function reach(out, uidOrList, area, partly, whole, name, extra = {}) {
  const [prop, ...any] = [].concat(uidOrList);
  const base = { prop, ...(any.length ? { any } : {}), zone: area, ...extra };
  out.push(obj('prop', `${name} (partly in)`, partly, { ...base, touch: true }));
  out.push(obj('prop', `${name} (completely in)`, whole - partly, { ...base, whole: true }));
}

// ====================================================================================== Elementary
function elementary() {
  const props = [];
  const note = (uid, label, colour, body, x, y) => {
    const b = new Build().brick(0, 0, 0, 4, 6, C.white); // the same white base for every note: four 1x6 bricks
    body(b, colour);
    props.push(b.prop({ uid, name: `${label} note`, x, y, heading: 0, movable: true }));
  };
  // Each note has its own shape on that base (the official ones are five to eight bricks tall).
  const shapes = {
    red: (b, c) => { b.brick(0, 1, 3, 2, 4, c, 4); b.brick(2, 2, 3, 2, 2, c, 2); b.brick(0, 0, 15, 4, 4, c); b.brick(0, 2, 18, 4, 2, c); },
    green: (b, c) => { b.brick(0, 0, 3, 2, 6, c, 3); b.brick(2, 0, 3, 2, 2, c, 5); b.brick(0, 0, 12, 4, 2, c, 3); },
    blue: (b, c) => { b.brick(1, 2, 3, 2, 2, c, 3); b.brick(0, 1, 12, 4, 3, c, 2); b.brick(1, 3, 18, 2, 3, c, 2); },
    yellow: (b, c) => { b.brick(1, 1, 3, 2, 3, c, 6); b.brick(1, 1, 21, 3, 3, c, 2); },
    white: (b, c) => { b.brick(0, 0, 3, 2, 3, c, 3); b.brick(2, 1, 3, 2, 3, c, 2); b.brick(0, 0, 12, 4, 3, c, 2); b.brick(0, 3, 18, 2, 3, c, 3); },
    black: (b, c) => { b.brick(0, 1, 3, 2, 3, c, 2); b.brick(0, 1, 9, 4, 3, c, 2); b.brick(2, 0, 3, 2, 2, c, 1); },
  };
  const notePos = { red: [149.5, 105.9], green: [162.7, 105.9], black: [123.1, 105.9], white: [136.3, 105.9], yellow: [175.9, 105.9], blue: [189.1, 105.9] };
  const code = { red: C.red, green: C.green, blue: C.blue, yellow: C.yellow, white: C.white, black: C.black };
  for (const k of Object.keys(shapes)) note(`note-${k}`, k[0].toUpperCase() + k.slice(1), code[k], shapes[k], ...notePos[k]);
  // The four light-green squares at the top (centres px 1231, 1363, 1759, 1891): black, white, yellow and blue land on them.
  const squares = [[1231, 84], [1363, 84], [1759, 83], [1891, 83]].map(([X, Y]) => ({ x: mm(X, Y)[0], y: mm(X, Y)[1], heading: 0 }));
  // Clef, amplifier, speakers.
  { const b = new Build().brick(0, 0, 0, 4, 6, C.white); b.brick(1, 2, 3, 2, 2, C.blue, 3); b.brick(0, 1, 12, 4, 3, C.blue, 2); b.brick(1, 0, 18, 2, 3, C.blue, 3); b.brick(0, 3, 21, 3, 2, C.blue);
    props.push(b.prop({ uid: 'clef', name: 'Clef', x: 96.2, y: 56.1, heading: 0, movable: true })); }
  { const b = new Build(); b.brick(0, 0, 0, 10, 4, C.black, 7); b.brick(2, 0, 3, 6, 1, C.white, 3); b.brick(8, 0, 18, 2, 2, C.red);
    props.push(b.prop({ uid: 'amp', name: 'Amplifier', x: 5.9, y: 74.3, heading: 90, movable: true })); }
  for (const [uid, label, x, y] of [['spk1', 'Speaker 1', 40.8, 96.6], ['spk2', 'Speaker 2', 41.2, 56.4]]) {
    const b = new Build().brick(0, 0, 0, 4, 6, C.black, 2); b.brick(0, 0, 6, 4, 6, C.blue, 5); b.tile(1, 1, 21, 2, 4, C.black);
    props.push(b.prop({ uid, name: label, x, y, heading: 0, movable: true }));
  }
  // Microphone (stage), then the four instruments in the truck, left to right.
  { const b = new Build().plate(0, 0, 0, 4, 6, C.white); b.brick(1, 2, 1, 2, 2, C.white, 7); b.brick(0, 1, 22, 4, 4, C.black, 2);
    props.push(b.prop({ uid: 'mic', name: 'Microphone', x: 113.8, y: 9.3, heading: 0, movable: true })); }
  { const b = new Build(); b.brick(0, 0, 0, 4, 8, C.white, 5); b.brick(0, 2, 6, 4, 4, C.red); b.tile(0, 0, 15, 4, 8, C.white);
    props.push(b.prop({ uid: 'keys', name: 'Keyboard', x: 157.8, y: 9.3, heading: 0, movable: true })); }
  { const b = new Build(); for (const y of [0, 5]) { b.brick(0, y, 0, 4, 4, C.yellow, 3); b.brick(0, y, 9, 4, 4, C.white, 2); }
    props.push(b.prop({ uid: 'congas', name: 'Congas', x: 128.8, y: 9.3, heading: 90, movable: true })); }
  { const b = new Build().plate(0, 0, 0, 4, 8, C.white); b.brick(0, 2, 1, 4, 4, C.red, 5); b.brick(1, 3, 16, 2, 2, C.red, 2); b.brick(1, 3, 22, 2, 2, C.yellow, 3);
    props.push(b.prop({ uid: 'guitar', name: 'Guitar', x: 143.6, y: 9.3, heading: 0, movable: true })); }
  // Cables: 2 x 20 studs (16 cm) lying in the pink start bars.
  for (const [uid, label, y] of [['cable1', 'Cable 1', 105.5], ['cable2', 'Cable 2', 9.1]]) {
    const b = new Build().plate(0, 0, 0, 2, 20, C.red); b.tile(0, 3, 1, 2, 14, C.lgrey); b.brick(0, 0, 1, 2, 2, C.black); b.brick(0, 18, 1, 2, 2, C.black);
    props.push(b.prop({ uid, name: label, x: 63.4, y, heading: 90, movable: true }));
  }

  // ---- Scoring
  const ob = [];
  const targets = { white: [1858, 388], blue: [1690, 484], green: [1548, 548], red: [1382, 617], black: [1222, 650], yellow: [1065, 592] };
  for (const [k, [X, Y]] of Object.entries(targets)) { const [x, y] = mm(X, Y); reach(ob, `note-${k}`, zone(x, y, 8, 8), 10, 20, `${k[0].toUpperCase() + k.slice(1)} note in its area`, { group: 'Play the song: notes' }); }
  { const A = zone(7.8, 93.7, 11.6, 21.7), B = zone(7.7, 55.0, 11.6, 21.5);
    reach(ob, 'cable1', A, 5, 15, 'Cable 1 in a grey area', { group: 'Connect the amplifier with the speakers', any: ['cable2'] });
    reach(ob, 'cable2', B, 5, 15, 'Cable 2 in the other grey area', { group: 'Connect the amplifier with the speakers', any: ['cable1'] }); }
  reach(ob, 'mic', zone(26, 74.3, 8, 9.5), 10, 20, 'Microphone in the microphone area');
  for (const [uid, label] of [['mic', ''], ['keys', 'Keyboard'], ['congas', 'Congas'], ['guitar', 'Guitar']].slice(1)) ob.push(obj('prop', `${label} backstage`, 15, { prop: uid, zone: zone(20, 16, 38, 30), whole: true, group: 'Instruments backstage (best three count)' }));
  ob.push(obj('stay', 'Clef not moved or damaged', 10, { prop: 'clef' }));
  ob.push(obj('stay', 'Speaker 1 not moved or damaged', 10, { prop: 'spk1' }));
  ob.push(obj('stay', 'Speaker 2 not moved or damaged', 10, { prop: 'spk2' }));
  ob.push(obj('stay', 'Amplifier not moved or damaged', 10, { prop: 'amp' }));
  const mission = { hideZones: true, timeLimit: 120, groupMax: { 'Instruments backstage (best three count)': 45, 'Connect the amplifier with the speakers': 30, 'Play the song: notes': 120 }, objectives: ob,
    random: { groups: [{ id: 'notes', name: 'Notes on the four light-green squares', type: 'spots', props: ['note-black', 'note-white', 'note-yellow', 'note-blue'], spots: squares }] } };
  out('wro2026-elementary.mission.json', file(info('WRO 2026 Elementary: Robot Rockstars', 'RoboMission Elementary. Black, white, yellow and blue notes are drawn onto the four light-green squares; the red and green notes, the truck instruments, clef, speakers and amplifier stand as in the rules. Rules scoring (max 255); "upright" is not checked, and the positions of the clef, amplifier and speakers are read off the mat. Props are LEGO models whose size, colours and bricks follow the building instructions closely.'), 'wro2026-elementary', { x: 20, y: 57, heading: 90 }, props, mission));
}

// ====================================================================================== Junior
function junior() {
  const props = [];
  const rr = (X, Y) => mm(X, Y);
  // Visitors: a figure on a 4x4 plate.
  const vis = [['red', C.red, 313], ['green', C.green, 428], ['blue', C.blue, 544], ['black', C.black, 659]];
  for (const [k, col, X] of vis) {
    const b = new Build().plate(0, 0, 0, 4, 4, C.white); b.brick(1, 1, 1, 2, 2, C.lgrey, 1); b.brick(1, 1, 4, 2, 2, col, 2); b.plate(1, 1, 10, 2, 2, C.tan); b.brick(1, 1, 11, 2, 2, C.tan);
    props.push(b.prop({ uid: `vis-${k}`, name: `${k[0].toUpperCase() + k.slice(1)} visitor`, x: rr(X, 1066)[0], y: rr(X, 1066)[1], heading: 0, movable: true }));
  }
  // Towers.
  for (const [uid, label, X, Y] of [['red1', 'Red tower 1', 84, 210], ['red2', 'Red tower 2', 84, 357]]) {
    const b = new Build().plate(0, 0, 0, 6, 6, C.red); b.brick(1, 1, 1, 4, 4, C.red, 6); b.brick(0, 0, 19, 6, 6, C.red); b.brick(1, 1, 22, 4, 4, C.red);
    props.push(b.prop({ uid, name: label, x: rr(X, Y)[0], y: rr(X, Y)[1], heading: 0, movable: true }));
  }
  for (const [k, XB, YB, XT, YT] of [['1', 1802, 232, 231, 62], ['2', 1802, 910, 377, 62]]) {
    const base = new Build().plate(0, 0, 0, 6, 6, C.yellow); base.brick(1, 1, 1, 4, 4, C.yellow, 4);
    props.push(base.prop({ uid: `ybase${k}`, name: `Yellow tower base ${k}`, x: rr(XB, YB)[0], y: rr(XB, YB)[1], heading: 0, movable: true }));
    const top = new Build().brick(1, 1, 0, 4, 4, C.yellow, 2); top.brick(0, 0, 6, 6, 6, C.yellow); top.plate(1, 1, 9, 4, 4, C.yellow);
    props.push(top.prop({ uid: `ytop${k}`, name: `Yellow tower top ${k}`, x: rr(XT, YT)[0], y: rr(XT, YT)[1], heading: 0, movable: true }));
  }
  // Artefacts on the black squares (four of the five), exhibition spots in the museum.
  const art = [['red', C.red, 1009], ['green', C.green, 1141], ['black', C.black, 1273], ['blue', C.blue, 1405], ['yellow', C.yellow, 1537]];
  const forms = { red: (b, c) => { b.brick(0, 0, 0, 2, 2, c, 2); b.plate(0, 0, 6, 2, 2, c); }, green: (b, c) => { b.brick(0, 0, 0, 2, 3, c, 1); b.brick(0, 0, 3, 2, 1, c, 2); }, black: (b, c) => { b.brick(0, 0, 0, 3, 2, c, 2); }, blue: (b, c) => { b.brick(0, 0, 0, 2, 2, c, 1); b.brick(0, 0, 3, 1, 2, c, 2); }, yellow: (b, c) => { b.brick(0, 0, 0, 2, 2, c, 1); b.plate(0, 0, 3, 2, 2, c); b.brick(0, 0, 4, 1, 1, c, 1); } };
  for (const [k, col] of art) { const b = new Build(); forms[k](b, col); props.push(b.prop({ uid: `art-${k}`, name: `${k[0].toUpperCase() + k.slice(1)} artefact`, x: 107.5, y: 6.6, heading: 0, movable: true })); }
  const blackSquares = [1075, 1207, 1339, 1471].map((X) => ({ x: rr(X, 1077)[0], y: rr(X, 1077)[1], heading: 0 }));
  // Dirt: ten black particles in the cobblestone strip.
  const dirt = [];
  for (let i = 1; i <= 10; i++) { const b = new Build().brick(0, 0, 0, 1, 2, C.black); props.push(b.prop({ uid: `dirt${i}`, name: `Dirt particle ${i}`, x: 210, y: 50, heading: 0, movable: true })); dirt.push(`dirt${i}`); }
  // Barriers and parrot (bonus).
  { const b = new Build().brick(0, 0, 0, 2, 24, C.white, 2); props.push(b.prop({ uid: 'barrier-white', name: 'White barrier', x: 210.1, y: 108.4, heading: 90, movable: true })); }
  { const b = new Build().brick(0, 0, 0, 2, 20, C.red, 3); props.push(b.prop({ uid: 'barrier-red', name: 'Red barrier', x: 230.8, y: 56.9, heading: 0, movable: true })); }
  { const b = new Build().plate(0, 0, 0, 4, 4, C.lgrey); b.brick(1, 1, 1, 2, 2, C.green, 3); b.brick(1, 1, 10, 2, 2, C.red); b.brick(1, 0, 13, 2, 1, C.yellow);
    props.push(b.prop({ uid: 'parrot', name: 'Parrot', x: 210.5, y: 100.8, heading: 0, movable: true })); }

  const ob = [];
  const area = { green: [92.5, 0, 69.7, 18], red: [87.8, 96.3, 78.9, 18], black: [207.8, 78.3, 18.7, 9.8], blue: [207.8, 23.8, 18.7, 10] };
  for (const [k] of vis) { const [x, y, w, h] = area[k]; reach(ob, `vis-${k}`, { x, y, w, h }, 5, 10, `${k[0].toUpperCase() + k.slice(1)} visitor in its area`, { group: 'Show the visitors around' }); }
  const rt = [mm(1631, 403), mm(1631, 740)];
  for (const [i, [x, y]] of rt.entries()) reach(ob, ['red1', 'red2'], zone(x, y, 8, 8), 10, 15, `Red tower in red target ${i + 1}`, { group: 'Rebuild the red towers' });
  for (const k of ['1', '2']) {
    const [x, y] = k === '1' ? mm(1802, 232) : mm(1802, 910), z = zone(x, y, 8, 8), top = `ytop${k}`, base = `ybase${k}`;
    const t = obj('prop', `Yellow top ${k} on its base`, 0, { prop: top, target: base, group: 'Rebuild the yellow towers' });
    ob.push(t);
    ob.push(obj('prop', `Yellow tower ${k}: base partly in the target`, 15, { prop: base, zone: z, touch: true, needs: [t.id], group: 'Rebuild the yellow towers' }));
    ob.push(obj('prop', `Yellow tower ${k}: base completely in the target`, 10, { prop: base, zone: z, whole: true, needs: [t.id], group: 'Rebuild the yellow towers' }));
  }
  for (const [k, , X] of art) { const [x, y] = mm(X + 20, 67); reach(ob, `art-${k}`, zone(x, y, 7, 7), 5, 15, `${k[0].toUpperCase() + k.slice(1)} artefact on its exhibition spot`, { if: { prop: `art-${k}`, spot: -2 }, group: 'Artefacts in the museum' }); }
  const cob = { x: 192.5, y: 34.3, w: 43, h: 45 };
  for (const d of dirt) ob.push(obj('prop', 'Dirt particle off the cobblestone', 2, { prop: d, zone: cob, touch: true, not: true, group: 'Clear the cobblestone of dirt' }));
  for (const [uid, label] of [['barrier-white', 'White barrier'], ['barrier-red', 'Red barrier'], ['parrot', 'Parrot']]) ob.push(obj('stay', `${label} not moved or damaged`, 10, { prop: uid }));
  const mission = { hideZones: true, timeLimit: 120, groupMax: { 'Artefacts in the museum': 60 }, objectives: ob, random: { groups: [
    { id: 'art', name: 'Four artefacts on the black squares (one stays out)', type: 'spots', props: art.map(([k]) => `art-${k}`), spots: blackSquares },
    { id: 'dirt', name: 'Ten dirt particles on the cobblestone strip', type: 'area', props: dirt, area: { x: 193.5, y: 35, w: 34, h: 37 } },
  ] } };
  out('wro2026-junior.mission.json', file(info('WRO 2026 Junior: Heritage Heroes', 'RoboMission Junior. Four of the five artefacts are drawn onto the black squares and the ten dirt particles onto the cobblestone strip. Scoring follows the rules (max 230); "upright" is not checked. Barrier and parrot positions are read off the mat, props are LEGO-brick models.'), 'wro2026-junior', { x: 48, y: 57, heading: 90 }, props, mission));
}

// ====================================================================================== Senior
function senior() {
  const props = [];
  // Tools on the wooden pads at the bottom.
  { const b = new Build().plate(0, 0, 0, 4, 8, C.lgrey); b.brick(1, 6, 1, 2, 2, C.black); b.tile(0, 0, 1, 4, 5, C.dgrey); props.push(b.prop({ uid: 'trowel', name: 'Rectangular trowel', x: 88.9, y: 8.9, heading: 0, movable: true })); }
  { const b = new Build().plate(0, 0, 0, 6, 6, C.lgrey); b.brick(0, 0, 1, 6, 1, C.lgrey, 2); b.brick(0, 5, 1, 6, 1, C.lgrey, 2); b.brick(0, 1, 1, 1, 4, C.lgrey, 2); b.brick(5, 1, 1, 1, 4, C.lgrey, 2); props.push(b.prop({ uid: 'bowl', name: 'Cement bowl', x: 118.1, y: 8.3, heading: 0, movable: true })); }
  { const b = new Build().plate(0, 0, 0, 4, 6, C.lgrey); b.brick(1, 4, 1, 2, 2, C.black, 2); b.tile(0, 0, 1, 4, 4, C.dgrey); props.push(b.prop({ uid: 'mtrowel', name: 'Masonry trowel', x: 148.1, y: 8.9, heading: 0, movable: true })); }
  // 24 mosaic tiles (6 per colour) on the marker squares; 32 mm tiles.
  const cols = [['yellow', C.yellow, [653, 717]], ['blue', C.blue, [493, 557]], ['green', C.green, [333, 397]], ['white', C.white, [175, 238]]];
  const tiles = {};
  for (const [k, col, rows] of cols) {
    tiles[k] = [];
    let i = 0;
    for (const Y of rows) for (const X of [122, 186, 250]) { i++; const b = new Build().plate(0, 0, 0, 4, 4, col); const [x, y] = mm(X, Y); const uid = `tile-${k}${i}`; props.push(b.prop({ uid, name: `${k[0].toUpperCase() + k.slice(1)} mosaic tile ${i}`, x, y, heading: 0, movable: true })); tiles[k].push(uid); }
  }
  // The mosaic frame (3D-printed, 4 x 3 cells) and the pattern under it.
  const fx = 118.05, fy = 69.75, pitch = 4.6, cell = 3.4, frame = { kind: 'assembly', name: 'Mosaic frame', uid: 'frame', x: fx, y: fy, heading: 0, len: 16.5, wid: 21.5, height: 0.8, parts: [] };
  const wallH = 0.8, th = pitch - cell;
  for (let c = 0; c <= 4; c++) frame.parts.push({ t: 'box', fx: 0, fy: (c - 2) * pitch, z: 0, len: 12.6 + th, wid: th, h: wallH, color: '#111111' });
  for (let r = 0; r <= 3; r++) frame.parts.push({ t: 'box', fx: (r - 1.5) * pitch, fy: 0, z: 0, len: th, wid: 4 * pitch + th, h: wallH, color: '#111111' });
  props.push(frame);
  const cells = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const uid = `cell${r * 4 + c}`; cells.push(uid); props.push({ kind: 'box', name: `Pattern cell ${r * 4 + c + 1}`, uid, x: r1(fx + (c - 1.5) * pitch), y: r1(fy + (1 - r) * pitch), heading: 0, len: cell, wid: cell, height: 0.1, color: '#f2cd37', movable: false }); }
  // Cement elements: 10 of 1x6 bricks per colour at the right end.
  const cement = {};
  for (const [k, col] of [['yellow', C.yellow], ['green', C.green], ['blue', C.blue], ['white', C.white]]) {
    cement[k] = [];
    for (let i = 1; i <= 10; i++) { const b = new Build().brick(0, 0, 0, 1, 6, col); const uid = `cement-${k}${i}`; props.push(b.prop({ uid, name: `${k[0].toUpperCase() + k.slice(1)} cement element ${i}`, x: 223, y: 70, heading: 0, movable: true })); cement[k].push(uid); }
  }
  // Barriers: 2 red with blue balls, 2 black with red balls.
  const barrierSpots = [[70.9, 105.9], [69.2, 44.3], [164.5, 46.8], [165, 100]];
  barrierSpots.forEach(([x, y], i) => {
    const red = i < 2, b = new Build(); b.plate(0, 0, 0, 4, 6, red ? C.red : C.black); b.brick(1, 2, 1, 2, 2, red ? C.red : C.black, 3); b.brick(1, 2, 10, 2, 2, C.yellow); b.sphere(2, 3, 11, 1.6, red ? C.blue : C.red);
    props.push(b.prop({ uid: `barrier${i + 1}`, name: `${red ? 'Red' : 'Black'} barrier ${i + 1}`, x, y, heading: 0, movable: true }));
  });

  const ob = [];
  reach(ob, 'trowel', zone(60, 8.5, 22, 17), 5, 15, 'Rectangular trowel in the sponsor area');
  reach(ob, 'bowl', zone(168.7, 47.2, 18.5, 29.8), 5, 15, 'Cement bowl in the parking space');
  reach(ob, 'mtrowel', zone(18.6, 18.6, 27.2, 27), 5, 15, 'Masonry trowel in the start area');
  const palette = ['#f2cd37', '#0055bf', '#237841', '#f4f4f4'];
  cells.forEach((cellUid, ci) => {
    const [r, c] = [Math.floor(ci / 4), ci % 4], z = zone(fx + (c - 1.5) * pitch, fy + (1 - r) * pitch, cell + 0.4, cell + 0.4);
    cols.forEach(([k], q) => {
      const own = tiles[k], others = cols.filter(([o]) => o !== k).flatMap(([o]) => tiles[o]);
      ob.push(obj('prop', `Mosaic cell ${ci + 1}: right colour`, 10, { prop: own[0], any: own.slice(1), zone: z, whole: true, if: { prop: `mosaic:${ci}`, spot: q }, group: 'Mosaic tiles' }));
      ob.push(obj('prop', `Mosaic cell ${ci + 1}: wrong colour`, 5, { prop: others[0], any: others.slice(1), zone: z, whole: true, if: { prop: `mosaic:${ci}`, spot: q }, group: 'Mosaic tiles' }));
    });
  });
  const cz = { blue: zone(97.25, 69.65, 9.9, 46.7), yellow: zone(118, 51.3, 31.6, 10), green: zone(138.8, 69.65, 10, 46.7), white: zone(118, 87.9, 31.6, 10.2) };
  for (const k of Object.keys(cement)) for (const uid of cement[k]) ob.push(obj('prop', `Cement element in the ${k} area`, 1, { prop: uid, zone: cz[k], whole: true, group: 'Cement elements' }));
  for (let i = 1; i <= 4; i++) ob.push(obj('stay', `Barrier ${i} not moved or damaged`, 7, { prop: `barrier${i}` }));
  const area = (y0) => ({ x: 216.8, y: y0, w: 14, h: 21 });
  const mission = { hideZones: true, timeLimit: 120, groupMax: { 'Mosaic tiles': 120 }, objectives: ob, random: { groups: [
    { id: 'mosaic', name: 'Mosaic pattern', type: 'paint', props: cells, colours: palette },
    { id: 'cy', name: 'Yellow cement', type: 'area', props: cement.yellow, area: area(84.5), stack: true },
    { id: 'cg', name: 'Green cement', type: 'area', props: cement.green, area: area(59.5), stack: true },
    { id: 'cb', name: 'Blue cement', type: 'area', props: cement.blue, area: area(34.5), stack: true },
    { id: 'cw', name: 'White cement', type: 'area', props: cement.white, area: area(9.5), stack: true },
  ] } };
  out('wro2026-senior.mission.json', file(info('WRO 2026 Senior: Mosaic Masters', 'RoboMission Senior. The mosaic pattern (12 cells, four colours) and the 40 cement elements (stackable, inside their coloured storage areas) are drawn. Scoring follows the rules (max 233). The frame outline is approximate (4 x 3 cells), the fourth barrier\'s position is estimated, props are LEGO-brick models.'), 'wro2026-senior', { x: 18.6, y: 18.6, heading: 90 }, props, mission));
}

// ====================================================================================== Future Engineers 2027
function futureEngineers() {
  const RED = '#CE4A4A', BLACK = '#111111', GREEN = '#00D072', SILVER = '#E6E6E6', ORANGE = '#FFBD3B';
  const rowY = [61.8, 114.5, 166.7], unitX = [179.6, 148.2, 116.7]; // rack rows (bottom to top on the mat), units left to right = 1 2 3 from the right
  const unit = (n) => ({ x: unitX[(n - 1) % 3], y: rowY[Math.floor((n - 1) / 3)] });
  const LEVEL = [13.5, 22.5, 31.5];
  const rackRow = (i) => {
    const parts = [];
    for (let k = 0; k < 4; k++) parts.push({ t: 'box', fx: -47.25 + k * 31.5, fy: 0, z: 0, len: 1.5, wid: 12, h: 31.5, color: BLACK });
    for (const top of LEVEL) { parts.push({ t: 'box', fx: 0, fy: 0, z: top - 1, len: 96, wid: 12, h: 1, color: BLACK }); for (const s of [-1, 1]) parts.push({ t: 'box', fx: 0, fy: s * 5.9, z: top - 2.5, len: 96, wid: 0.3, h: 1.5, color: RED }); }
    return { kind: 'assembly', name: `Rack row ${i + 1}`, uid: `rack${i + 1}`, x: 148.1, y: rowY[i], heading: 90, len: 96, wid: 12, height: 31.5, parts };
  };
  const bench = { kind: 'assembly', name: 'Workbench', uid: 'bench', x: 7, y: 114.6, heading: 0, len: 72, wid: 12, height: 4.5, parts: [{ t: 'box', fx: 0, fy: 0, z: 0, len: 72, wid: 12, h: 4.5, color: BLACK }] };
  const boxParts = () => { const w = 0.4, h = 5, L = 10, W = 8; return [{ t: 'box', fx: 0, fy: 0, z: 0, len: L, wid: W, h: w, color: GREEN }, { t: 'box', fx: (L - w) / 2, fy: 0, z: 0, len: w, wid: W, h, color: GREEN }, { t: 'box', fx: -(L - w) / 2, fy: 0, z: 0, len: w, wid: W, h, color: GREEN }, { t: 'box', fx: 0, fy: (W - w) / 2, z: 0, len: L, wid: w, h, color: GREEN }, { t: 'box', fx: 0, fy: -(W - w) / 2, z: 0, len: L, wid: w, h, color: GREEN }]; };
  const box = (uid, name, x, y, z = 0, heading = 0) => ({ kind: 'assembly', name, uid, x, y, z, heading, len: 10, wid: 8, height: 5, parts: boxParts(), movable: true, mass: 0.063 });
  const cone = (uid, name, x, y) => ({ kind: 'assembly', name, uid, x, y, heading: 0, len: 8.5, wid: 8.5, height: 12, movable: true, mass: 0.1, parts: [{ t: 'box', fx: 0, fy: 0, z: 0, len: 8.5, wid: 8.5, h: 1, color: ORANGE }, { t: 'cone', fx: 0, fy: 0, z: 1, len: 7.5, wid: 7.5, h: 11, r2: 1.2, color: ORANGE }, { t: 'cyl', fx: 0, fy: 0, z: 4, len: 4.6, wid: 4.6, h: 0.8, color: '#ffffff' }, { t: 'cyl', fx: 0, fy: 0, z: 7, len: 3.2, wid: 3.2, h: 0.8, color: '#ffffff' }] });
  const product = (uid, name, kind) => ({ kind: 'assembly', name, uid, x: 60, y: 60, heading: 0, len: 4, wid: 4, height: 4, movable: true, mass: 0.02, parts: [kind === 'cyl' ? { t: 'cyl', fx: 0, fy: 0, z: 0, len: 4, wid: 4, h: 4, color: SILVER } : kind === 'pyr' ? { t: 'pyr', fx: 0, fy: 0, z: 0, len: 4, wid: 4, h: 4, color: SILVER } : { t: 'box', fx: 0, fy: 0, z: 0, len: 4, wid: 4, h: 4, color: SILVER }] });
  const dots = (n) => { const c = (n - 1) % 3, r = Math.floor((n - 1) / 3); return [{ t: 'box', fx: 0, fy: 0, z: 0, len: 8, wid: 12, h: 0.1, color: '#ffffff' }, { t: 'cyl', fx: (1 - r) * 2.2, fy: (c - 1) * 3.4, z: 0.1, len: 1.6, wid: 1.6, h: 0.05, color: '#111111' }]; };
  const card = (n, x, y) => ({ kind: 'assembly', name: `Dot card ${n}`, uid: `card-${n}`, x, y, heading: 0, len: 8, wid: 12, height: 0.15, parts: dots(n), movable: true });
  const base = () => [rackRow(0), rackRow(1), rackRow(2), bench];
  const unitSpots = (z) => Array.from({ length: 9 }, (_, i) => ({ ...unit(i + 1), heading: 0, z, name: `Rack unit ${i + 1}` }));
  const orderSpots = [[13.5, 21.4], [13.5, 37.9], [13.5, 53.6], [13.5, 176.2], [13.5, 191.5]].map(([x, y]) => ({ x, y, heading: 0, name: 'Order list area' }));
  const orderAreas = [[13.5, 21.4], [13.5, 37.9], [13.5, 53.6], [13.5, 176.2], [13.5, 191.5], [13.5, 207.8]];
  const starts = [{ x: 44.9, y: 14, heading: 0 }, { x: 44.9, y: 216.8, heading: 180 }];
  const aisleY = [36.8, 89.2, 140.7, 193.2];
  const stations = [zone(44.9, 14, 14, 16), zone(44.9, 216.8, 14, 16)];
  const workZone = { x: 0, y: 64.4, w: 45, h: 100.4 }, notStorage = { x: 0, y: 0, w: 100.4, h: 228.6 }, storage = { x: 100.4, y: 0, w: 135.8, h: 228.6 };
  const benchTop = zone(7, 114.6, 12, 72);

  // The rules' scoring table shared by Senior 1/2 and Advanced 1.
  const common = (ob, boxes, requested, startPts = 1) => {
    ob.push(obj('robot', 'Robot completely leaves charging station A', startPts, { zone: stations[0], not: true, touch: true, if: { prop: 'start', spot: 0 }, group: 'Leave the start' }));
    ob.push(obj('robot', 'Robot completely leaves charging station C', startPts, { zone: stations[1], not: true, touch: true, if: { prop: 'start', spot: 1 }, group: 'Leave the start' }));
    ob.push(obj('prop', 'A box completely in the Workbench Zone', 10, { prop: boxes[0], any: boxes.slice(1), zone: workZone, whole: true }));
    ob.push(obj('prop', 'A box completely outside the Storage Zone', 10, { prop: boxes[0], any: boxes.slice(1), zone: notStorage, whole: true }));
    for (const b of boxes) {
      const ifp = requested ? { if: { prop: `card-${b.split('-')[1]}`, spot: -2 } } : {};
      ob.push(obj('prop', `${b}: partly on the Workbench`, 5, { prop: b, zone: benchTop, touch: true, z: [4, 5], group: 'Boxes delivered', ...ifp }));
      ob.push(obj('prop', `${b}: completely on the Workbench`, 5, { prop: b, zone: benchTop, whole: true, z: [4, 5], group: 'Boxes delivered', ...ifp }));
      ob.push(obj('prop', `${b}: upright on the floor`, 2, { prop: b, zone: { x: 0, y: 0, w: 236.2, h: 228.6 }, whole: true, z: [0, 0.6], group: 'Boxes delivered', ...ifp }));
    }
    ob.push(obj('robot', 'Robot parked at charging station A', 10, { zone: stations[0], whole: true, group: 'Parked' }));
    ob.push(obj('robot', 'Robot parked at charging station C', 10, { zone: stations[1], whole: true, group: 'Parked' }));
  };
  const startGroup = { id: 'start', name: 'Starting charging station', type: 'start', starts };
  const info27 = (title, about) => info(title, about + ' Scoring follows the rules except the 50-point surprise rule and the "repair" halving; "box upright" is not checked, and the dot-card layout and cone squares are read off the mat.');

  // ---- Senior mission 1: rack clearance
  { const props = base(), boxes = [];
    for (let i = 1; i <= 5; i++) { boxes.push(`box-${i}`); props.push(box(`box-${i}`, `Box ${i}`, 60, 20 + i * 8)); }
    const ob = []; common(ob, boxes, false, 5);
    for (const b of boxes) ob.push(obj('moved', `${b} removed from its rack`, 3, { prop: b, group: 'Boxes removed from the racks' }));
    const mission = { hideZones: true, timeLimit: 120, groupMax: { Parked: 10, 'Leave the start': 5, 'Boxes delivered': 50 }, objectives: ob, random: { groups: [startGroup, { id: 'racks', name: 'Five of the nine rack units hold a box', type: 'spots', props: boxes, spots: unitSpots(22.5) }] } };
    out('wro2027-fe-senior-1-rack-clearance.mission.json', file(info27('WRO 2027 Future Engineers Senior 1: Rack Clearance', 'Five of the nine rack units are drawn and get a box on the middle level.'), 'wro2027-fe-smart-warehouse', { ...starts[0] }, props, mission)); }

  // ---- Order picking (Senior 2) and route replanning (Advanced 1) share the order list
  const orderPicking = (withCones) => {
    const props = base(), boxes = [], cards = [];
    for (let n = 1; n <= 9; n++) { const u = unit(n); props.push(box(`box-${n}`, `Box ${n} (rack unit ${n})`, u.x, u.y, 22.5)); boxes.push(`box-${n}`); }
    for (let n = 1; n <= 9; n++) { props.push(card(n, 60, 20 + n * 10)); cards.push(`card-${n}`); }
    const ob = []; common(ob, boxes, true);
    for (const b of boxes) { const k = b.split('-')[1];
      ob.push(obj('moved', `Requested box ${k} removed from its rack`, 3, { prop: b, if: { prop: `card-${k}`, spot: -2 }, group: 'Requested boxes removed' }));
      ob.push(obj('stay', `Unrequested box ${k} stays on its rack`, 1, { prop: b, if: { prop: `card-${k}`, spot: -1 }, group: 'Unrequested boxes stay' })); }
    const groups = [startGroup, { id: 'order', name: 'Five dot cards drawn into the order list areas 1 to 5', type: 'spots', props: cards, spots: orderSpots }];
    if (withCones) {
      const cones = [[103.9, 89.2], [191.3, 89.2], [103.9, 193.2], [191.3, 193.2]];
      cones.forEach(([x, y], i) => props.push(cone(`cone${i + 1}`, `Maintenance cone ${i + 1}`, x, y)));
      groups.push({ id: 'aisles', name: 'Blocked aisles (2 and 4, or 3 and 1)', type: 'sets', props: ['cone1', 'cone2', 'cone3', 'cone4'], sets: [
        { cone1: { x: 103.9, y: aisleY[1], heading: 0 }, cone2: { x: 191.3, y: aisleY[1], heading: 0 }, cone3: { x: 103.9, y: aisleY[3], heading: 0 }, cone4: { x: 191.3, y: aisleY[3], heading: 0 } },
        { cone1: { x: 103.9, y: aisleY[2], heading: 0 }, cone2: { x: 191.3, y: aisleY[2], heading: 0 }, cone3: { x: 103.9, y: aisleY[0], heading: 0 }, cone4: { x: 191.3, y: aisleY[0], heading: 0 } },
      ] });
    }
    return { props, mission: { timeLimit: 120, groupMax: { Parked: 10, 'Leave the start': 1, 'Boxes delivered': 50 }, objectives: ob, random: { groups } } };
  };
  { const { props, mission } = orderPicking(false);
    out('wro2027-fe-senior-2-order-picking.mission.json', file(info27('WRO 2027 Future Engineers Senior 2: Order Picking', 'Nine boxes, one on every rack unit; five of the nine dot cards are drawn into the order list areas and name the boxes to collect.'), 'wro2027-fe-smart-warehouse', { ...starts[0] }, props, mission)); }
  { const { props, mission } = orderPicking(true);
    out('wro2027-fe-advanced-1-route-replanning.mission.json', file(info27('WRO 2027 Future Engineers Advanced 1: Route Replanning', 'Order picking with two blocked aisles (four maintenance cones) and a drawn starting charging station.'), 'wro2027-fe-smart-warehouse', { ...starts[0] }, props, mission)); }

  // ---- Advanced 2: product classification
  { const props = base(), bboxes = [], prods = [['block', 'box'], ['block', 'box'], ['cyl', 'cyl'], ['cyl', 'cyl'], ['pyr', 'pyr'], ['pyr', 'pyr']];
    for (let k = 0; k < 4; k++) { props.push(box(`wb-${k + 1}`, `Workbench box ${k + 1}`, 7, r1(114.6 + (k - 1.5) * 16), 4.5, 90)); bboxes.push(`wb-${k + 1}`); }
    const products = prods.map(([type, shape], i) => { const uid = `prod-${type}${(i % 2) + 1}`; props.push(product(uid, `${type[0].toUpperCase() + type.slice(1)} product ${(i % 2) + 1}`, shape)); return { uid, type }; });
    const empties = ['empty1', 'empty2', 'empty3'];
    empties.forEach((e, i) => props.push(box(e, `Empty rack box ${i + 1}`, unit(i * 3 + 1).x, unit(i * 3 + 1).y, 22.5)));
    const sets = [];
    for (const a of [1, 2, 3]) for (const b of [4, 5, 6]) for (const c of [7, 8, 9]) sets.push(Object.fromEntries([a, b, c].map((u, i) => [empties[i], { ...unit(u), heading: 0, z: 22.5 }])));
    const spots = bboxes.map((b, k) => ({ x: 7, y: r1(114.6 + (k - 1.5) * 16), heading: 0, z: 4.9, name: `Workbench box ${k + 1}` }));
    const cones = [[103.9, 89.2], [191.3, 89.2], [103.9, 193.2], [191.3, 193.2]];
    cones.forEach(([x, y], i) => props.push(cone(`cone${i + 1}`, `Maintenance cone ${i + 1}`, x, y)));
    const rowRect = (r) => ({ x: 96, y: r1(rowY[r] - 6.5), w: 104, h: 13 });
    const ob = [];
    ob.push(obj('robot', 'Robot completely leaves charging station A', 1, { zone: stations[0], not: true, touch: true, if: { prop: 'start', spot: 0 }, group: 'Leave the start' }));
    ob.push(obj('robot', 'Robot completely leaves charging station C', 1, { zone: stations[1], not: true, touch: true, if: { prop: 'start', spot: 1 }, group: 'Leave the start' }));
    empties.forEach((e, i) => ob.push(obj('stay', `Empty box ${i + 1} stays on its rack`, 3, { prop: e })));
    ob.push(obj('prop', 'A product box completely outside the Workbench Zone', 10, { prop: bboxes[0], any: bboxes.slice(1), zone: workZone, touch: true, not: true }));
    ob.push(obj('prop', 'A product box completely inside the Storage Zone', 10, { prop: bboxes[0], any: bboxes.slice(1), zone: storage, whole: true }));
    const typeRow = { block: 0, cyl: 1, pyr: 2 };
    bboxes.forEach((b, k) => {
      for (const p of products) { const r = typeRow[p.type], ifp = { if: { prop: p.uid, spot: k } }, z = [22, 23.2];
        ob.push(obj('prop', `${b}: ${p.type} box partly on its rack row`, 10, { prop: b, zone: rowRect(r), touch: true, z, ...ifp, group: 'Boxes on the right rack row' }));
        ob.push(obj('prop', `${b}: ${p.type} box completely on its rack row`, 5, { prop: b, zone: rowRect(r), whole: true, z, ...ifp, group: 'Boxes on the right rack row' })); }
      ob.push(obj('prop', `${b}: upright on the floor`, 5, { prop: b, zone: { x: 0, y: 0, w: 236.2, h: 228.6 }, whole: true, z: [0, 0.6], group: 'Boxes on the right rack row' }));
    });
    ob.push(obj('robot', 'Robot parked at charging station A', 10, { zone: stations[0], whole: true, group: 'Parked' }));
    ob.push(obj('robot', 'Robot parked at charging station C', 10, { zone: stations[1], whole: true, group: 'Parked' }));
    const mission = { hideZones: true, timeLimit: 120, groupMax: { Parked: 10, 'Leave the start': 1, 'Boxes on the right rack row': 60 }, objectives: ob, random: { groups: [
      startGroup,
      { id: 'prod', name: 'Four of six products, one in each workbench box', type: 'spots', props: products.map((p) => p.uid), spots },
      { id: 'empty', name: 'One empty box per rack row', type: 'sets', props: empties, sets },
      { id: 'aisles', name: 'Blocked aisles (2 and 4, or 3 and 1)', type: 'sets', props: ['cone1', 'cone2', 'cone3', 'cone4'], sets: [
        { cone1: { x: 103.9, y: aisleY[1], heading: 0 }, cone2: { x: 191.3, y: aisleY[1], heading: 0 }, cone3: { x: 103.9, y: aisleY[3], heading: 0 }, cone4: { x: 191.3, y: aisleY[3], heading: 0 } },
        { cone1: { x: 103.9, y: aisleY[2], heading: 0 }, cone2: { x: 191.3, y: aisleY[2], heading: 0 }, cone3: { x: 103.9, y: aisleY[0], heading: 0 }, cone4: { x: 191.3, y: aisleY[0], heading: 0 } },
      ] },
    ] } };
    out('wro2027-fe-advanced-2-product-classification.mission.json', file(info27('WRO 2027 Future Engineers Advanced 2: Product Classification', 'Four boxes on the workbench each hold one of six products (drawn), three empty boxes sit on the racks (one per row), two aisles are blocked. Blocks go to rack units 1-3, cylinders to 4-6, pyramids to 7-9.'), 'wro2027-fe-smart-warehouse', { ...starts[0] }, props, mission)); }

  fs.writeFileSync(path.join(root, 'maps', 'wro2027-fe-smart-warehouse.map.json'), JSON.stringify({ evostudioMap: 1, id: 'wro2027-fe-smart-warehouse', name: 'WRO 2027 Future Engineers: Smart Warehouse', about: 'Future Engineers 2027 game mat (Senior and Advanced).', group: 'WRO', w: 236.2, h: 228.6, image: 'wro2027-fe-smart-warehouse.jpg', start: { ...starts[0] }, info: { name: 'WRO 2027 Future Engineers: Smart Warehouse', about: 'Future Engineers 2027 game mat.', author: 'WRO (World Robot Olympiad)' } }, null, 2) + '\n');
}

elementary(); junior(); senior(); futureEngineers();
console.log('done');
