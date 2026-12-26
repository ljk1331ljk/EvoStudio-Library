// Builds the WRO 2026 RoboSports "Double Tennis" playfield file: the balls and the rule-based randomisation.
//   node scripts/make-robosports.mjs
// Rules (WRO 2026 RoboSports General Rules 5, 6.12, 9): per half four orange ping pong balls (one on each black line, at
// location A or B by coin toss) and one purple ball on the free location of a line drawn by two coin tosses; the other
// half is the rotational symmetry of the first; one more orange ball lies on the barrier in the middle.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const r1 = (n) => Math.round(n * 10) / 10;
const W = 236.2, H = 114.3, MID = W / 2;
// Mat pixels are mm: ball location columns x = 521 (B, near the start zones) and 671 (A, near the ramp) on the left half;
// the four lines at y = 220, 460, 783, 1023 px from the top.
const lineY = [220, 460, 783, 1023].map((Y) => r1((1143 - Y) / 10));
const colX = { A: 67.1, B: 52.1 };
const rot = ({ x, y }) => ({ x: r1(W - x), y: r1(H - y), heading: 0 });
const own = (line, loc) => ({ x: colX[loc], y: lineY[line], heading: 0 });
const other = (loc) => (loc === 'A' ? 'B' : 'A');

const ORANGE = '#ff7f0e', PURPLE = '#8e44ad';
const ball = (uid, name, color, x, y, extra = {}) => ({ kind: 'ball', name, uid, x, y, heading: 0, len: 4, wid: 4, height: 4, color, mass: 0.0027, movable: true, ...extra });
const objects = [];
const ownO = [1, 2, 3, 4].map((i) => `own-o${i}`), oppO = [1, 2, 3, 4].map((i) => `opp-o${i}`);
ownO.forEach((u, i) => objects.push(ball(u, `Orange ball ${i + 1} (your half)`, ORANGE, own(i, 'A').x, lineY[i])));
objects.push(ball('own-purple', 'Purple ball (your half)', PURPLE, colX.B, lineY[0]));
oppO.forEach((u, i) => objects.push(ball(u, `Orange ball ${i + 1} (opponent half)`, ORANGE, ...Object.values(rot(own(i, 'A'))).slice(0, 2))));
objects.push(ball('opp-purple', 'Purple ball (opponent half)', PURPLE, ...Object.values(rot(own(0, 'B'))).slice(0, 2)));
objects.push(ball('mid-orange', 'Orange ball on the barrier', ORANGE, MID, 57.2, { z: 5 }));

// The 64 layouts: orange A/B on each of the four lines (16) x the line of the purple ball (4).
const sets = [], names = [];
for (let m = 0; m < 16; m++) for (let pl = 0; pl < 4; pl++) {
  const locs = [0, 1, 2, 3].map((i) => ((m >> i) & 1 ? 'B' : 'A'));
  const set = {};
  locs.forEach((loc, i) => { set[ownO[i]] = own(i, loc); set[oppO[i]] = rot(own(i, loc)); });
  const pp = own(pl, other(locs[pl]));
  set['own-purple'] = pp; set['opp-purple'] = rot(pp);
  sets.push(set);
  names.push(`orange ${locs.join('')}, purple on line ${pl + 1}`);
}

const half = { own: { x: 0, y: 0, w: r1(MID), h: H }, opp: { x: r1(MID + 0.5), y: 0, w: r1(MID - 0.5), h: H } };
let n = 0;
const obj = (type, name, points, extra) => ({ id: `o${++n}`, type, name, points, when: 'end', whole: false, ...extra });
const objectives = [
  ...ownO.map((u, i) => obj('prop', `Orange ball ${i + 1} sent to the opponent's half`, 1, { prop: u, zone: half.opp, group: 'Orange balls sent over' })),
  obj('prop', 'Orange ball from the barrier lands on the opponent\'s half', 1, { prop: 'mid-orange', zone: half.opp, group: 'Orange balls sent over' }),
  obj('prop', 'Purple ball still on your half', 2, { prop: 'own-purple', zone: half.own, group: 'Purple ball kept home' }),
  obj('robot', 'Violation: robot touched the opponent\'s half (match lost)', -7, { zone: { x: half.opp.x, y: 0, w: half.opp.w, h: H }, touch: true, when: 'any', group: 'Violations' }),
  obj('robot', 'Violation: robot touched the red area of its ramp (match lost)', -7, { zone: { x: 113.1, y: 0, w: 5, h: 56.3 }, touch: true, when: 'any', group: 'Violations' }),
];
const mission = {
  hideZones: true, timeLimit: 120, groupMax: { 'Orange balls sent over': 5, 'Purple ball kept home': 2 }, objectives,
  random: { groups: [
    { id: 'start', name: 'Robot start zone (two zones on your half)', type: 'start', starts: [{ x: 10.1, y: 92.3, heading: 90, name: 'upper zone' }, { x: 10.1, y: 36.0, heading: 90, name: 'lower zone' }] },
    { id: 'balls', name: 'Ball layout by the coin tosses (orange A/B on four lines, purple line)', type: 'sets', props: [...ownO, 'own-purple', ...oppO, 'opp-purple'], names, sets },
  ] },
};
const file = {
  evostudioPlayfield: 1, exported: { app: 'EvoIDE', at: new Date().toISOString() },
  info: { name: 'WRO 2026 RoboSports: Double Tennis', group: 'WRO', author: 'WRO (World Robot Olympiad) rules and mat; props built for EvoStudio',
    about: 'Nine orange and two purple ping pong balls. Four orange balls sit on your half (location A or B on each black line), the purple ball on the free location of one line, mirrored on the opponent half by rotation, and one orange ball lies on the barrier. Orange counts +1 and purple -2 on a half; lowest wins. Practice score: send the five orange balls over, keep the purple ball home, and avoid the violations. The balls roll, bounce and fly off the ramps\' lip like real ping pong balls; the opponent robots and the 1 to 2 minute random match length are not simulated.' },
  mat: 'robosport-2026', start: { x: 10.1, y: 92.3, heading: 90 }, objects, mission,
};
fs.writeFileSync(path.join(root, 'missions', 'wro2026-robosports-double-tennis.mission.json'), JSON.stringify(file));
console.log('sets', sets.length, 'objects', objects.length, 'objectives', objectives.length);
