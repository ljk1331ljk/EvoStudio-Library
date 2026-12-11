// Writes evostudio.json: the list of every robot, playfield, mission and map in this library, which EvoStudio reads
// to show what the library has. Run it after adding or changing files: `node scripts/build-index.mjs`
// (the GitHub workflow in .github/workflows runs it on every push). Needs only Node 18 or later.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXT = { robot: /\.robot\.json$/i, mission: /\.mission\.json$/i, playfield: /\.playfield\.json$/i, map: /\.map\.json$/i };
const LEVELS = ['Easy', 'Medium', 'Hard'];
const kindOf = (p) => Object.keys(EXT).find((k) => EXT[k].test(p));
const title = (p) => path.basename(p).replace(/\.(robot|mission|playfield|map)\.json$/i, '').replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(full); else yield full;
  }
}

const file = path.join(root, 'evostudio.json');
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
const items = [], problems = [];
for (const full of walk(root)) {
  const rel = path.relative(root, full).split(path.sep).join('/'), kind = kindOf(rel);
  if (!kind) continue;
  const bytes = fs.readFileSync(full);
  let d;
  try { d = JSON.parse(bytes.toString('utf8')); } catch { problems.push(`${rel}: not valid JSON`); continue; }
  const info = d.info || {};
  const ok = kind === 'robot' ? d.functional && d.simulation : kind === 'map' ? d.evostudioMap === 1 : d.evostudioPlayfield === 1 && Array.isArray(d.objects) && (kind !== 'mission' || d.mission?.objectives?.length);
  if (!ok) { problems.push(`${rel}: not an EvoStudio ${kind} file`); continue; }
  items.push({
    path: rel, kind, name: s(info.name, 80) || s(d.name, 80) || s(d.map?.name, 80) || title(rel),
    ...(s(info.about, 400) ? { about: s(info.about, 400) } : {}),
    ...(LEVELS.includes(info.level) ? { level: info.level } : {}),
    ...(s(info.group ?? d.group, 40) ? { group: s(info.group ?? d.group, 40) } : {}),
    ...(s(info.hw, 20) ? { hw: s(info.hw, 20) } : {}),
    ...(typeof d.mat === 'string' && !d.map ? { mat: d.mat } : {}),
    version: crypto.createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'), // git's blob id
    size: bytes.length,
  });
}
items.sort((a, b) => a.path.localeCompare(b.path));
// groups: the order of the headers items are listed under (kept from the old evostudio.json; edit it there).
const groups = Array.isArray(old.groups) ? old.groups.filter((g) => typeof g === 'string' && g.trim()) : [];
const index = { evostudioLibrary: 1, name: old.name || path.basename(root), about: old.about || '', author: old.author || '', ...(groups.length ? { groups } : {}), items };
fs.writeFileSync(file, JSON.stringify(index, null, 2) + '\n');
console.log(`evostudio.json: ${items.length} items`);
for (const p of problems) console.warn(`skipped ${p}`);
