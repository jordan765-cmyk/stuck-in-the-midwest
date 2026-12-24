// The map: one long road trip, west (small town) to east (the big city).
// Fully deterministic, so server and every client build the identical world.
import { MOBS } from './data.js';
export const HX = 336, HZ = 112, TOWN = { x: -296, z: 0 }, TOWN_R = 25, CITY_X = 225;
export function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), u = ss(0, 1, x - xi), v = ss(0, 1, z - zi);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const EDGE = [['meadow', -200], ['gloam', -90], ['cinder', 20], ['frost', 130], ['march', CITY_X], ['city', 1e9]]; // zone, where it ends
export function zoneAt(x, z) { if (Math.hypot(x - TOWN.x, z) < TOWN_R) return 'town'; for (const [k, e] of EDGE) if (x < e) return k; }
/** Soft weights for ground colour and mood. */
export function zoneMix(x, z) { const w = {}, q = x + (noise(x * 0.06, z * 0.06) - 0.5) * 16; let left = 1; for (const [k, e] of EDGE) { const v = k === 'city' ? 1 : 1 - ss(e - 10, e + 6, q); w[k] = left * v; left *= 1 - v; } return w; }
/** The interstate. */
export const hw = (x) => 6 * Math.sin(x * 0.035) * ss(TOWN.x + 24, TOWN.x + 55, x) * (1 - ss(190, 218, x));
export const STOPS = [{ id: 'boondock', name: 'Boondock', x: TOWN.x + 2, z: 9, r: TOWN_R, sub: 'Population: you' }, ...[['pines', 'Pine Tar Junction', -186], ['rust', 'Rusty Spoon Truck Stop', -76], ['plow', 'Snowplow Diner', 34], ['toll', 'Exit 13 Rest Area', 144]].map(([id, name, x]) => ({ id, name, x, z: hw(x) + 11, r: 15 })), { id: 'city', name: 'Grand Terminal', x: 244, z: 0, r: 22 }];
// Three arenas, three rules: side against side, everyone for themselves, clan against clan.
export const ARENAS = [{ id: 'main', name: 'The Main Event', rule: 'sides', sub: 'Farmers vs Big Business', x: 294, z: 0, r: 19 }, { id: 'pit', name: 'The Subway Pit', rule: 'all', sub: 'Everyone for themselves', x: 262, z: 66, r: 14 }, { id: 'court', name: 'Clan Court', rule: 'clans', sub: 'Clan vs clan', x: 262, z: -66, r: 14 }];
export const arenaAt = (x, z) => ARENAS.find((a) => Math.hypot(x - a.x, z - a.z) < a.r) || null;
/** a and b: {x, z, team, clan}. Players can only be hurt inside an arena. */
export function canFight(a, b) { const r = arenaAt(a.x, a.z); if (!r || r !== arenaAt(b.x, b.z)) return false; return r.rule === 'sides' ? a.team !== b.team : r.rule === 'clans' ? !!a.clan && !!b.clan && a.clan !== b.clan : true; }
export const safeAt = (x, z) => (x > CITY_X && !arenaAt(x, z)) || STOPS.some((s) => Math.hypot(x - (s.id === 'boondock' ? TOWN.x : s.x), z - (s.id === 'boondock' ? 0 : s.z)) < s.r);
export const START = { farm: STOPS[0], corp: STOPS[5] };
export const nearestStop = (x, z) => STOPS.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
export const THRONE = { x: ARENAS[0].x, z: 0, r: 8, name: 'The Porcelain Throne' };
const crew = (s, dx, dz) => [['smith', 'Big Linda', 'Forge', [0x5a4033, 0xd9a066], -7, 2], ['cook', 'Chef Gary', 'Cookfire', [0xd8d2c0, 0xb8412c], -2.5, 4], ['trader', 'Slick Rick', 'Trader', [0x6a4a8a, 0xe8c860], 3, 4], ['bus', 'Earl', 'Bus', [0x2f5d62, 0xffd21f], 8, 1]].map(([id, name, role, c, x, z]) => ({ id, name, role, c, x: s.x + x + dx, z: s.z + z + dz }));
export const NPCS = [
  { id: 'captain', name: 'Captain Dave', role: 'Gigs', x: TOWN.x + 7, z: 4, c: [0x2f5d62, 0xe5482d] }, { id: 'smith', name: 'Big Linda', role: 'Forge', x: TOWN.x - 12, z: 3, c: [0x5a4033, 0xd9a066] }, { id: 'cook', name: 'Chef Gary', role: 'Cookfire', x: TOWN.x - 6, z: -11, c: [0xd8d2c0, 0xb8412c] }, { id: 'trader', name: 'Slick Rick', role: 'Trader', x: TOWN.x + 11, z: -7, c: [0x6a4a8a, 0xe8c860] }, { id: 'bus', name: 'Earl', role: 'Bus', x: TOWN.x + 15, z: 3.5, c: [0x2f5d62, 0xffd21f] },
  { id: 'captain', name: 'Denise from HR', role: 'Gigs', x: 239, z: 8, c: [0x3f8fe0, 0xf5f1ea] },
  ...STOPS.slice(1, 5).flatMap((s) => crew(s, 0, -3)), ...crew(STOPS[5], -2, -14),
  { id: 'clerk', name: 'Barb', role: 'City Hall: clans', x: 247, z: 11, c: [0x7a2f5a, 0xf5f1ea] }, { id: 'realtor', name: 'Todd', role: 'Homes', x: 255, z: 9.5, c: [0x3a6a3a, 0xffd21f] },
];
export const LAKES = [{ x: -250, z: -62, r: 13, t: 1 }, { x: -146, z: 58, r: 13, t: 2 }, { x: -36, z: -62, r: 12, t: 3 }, { x: 74, z: 56, r: 14, t: 4 }, { x: 172, z: -64, r: 12, t: 5 }];
export const STREET = 27; // city block size
export function roadDist(x, z) {
  if (x > CITY_X - 4) { const m = (v) => Math.abs(((((v + STREET / 2) % STREET) + STREET) % STREET) - STREET / 2); return Math.min(m(z), m(x - 238)); }
  const r = Math.hypot(x - TOWN.x, z); let d = x > TOWN.x ? Math.abs(z - hw(x)) : 99; if (r < TOWN_R + 6) d = Math.min(d, Math.abs(z), Math.abs(x - TOWN.x), Math.max(0, r - 9)); return d;
}
export function height(x, z) {
  let flat = ss(TOWN_R, TOWN_R + 20, Math.hypot(x - TOWN.x, z)) * (1 - ss(CITY_X - 24, CITY_X - 4, x)); for (const s of STOPS) flat *= ss(s.r - 2, s.r + 12, Math.hypot(x - s.x, z - s.z));
  const hill = { meadow: 0.55, gloam: 1.2, cinder: 0.9, frost: 1.5, march: 0.8, city: 0 }, w = zoneMix(x, z); let k = 0; for (const q in w) k += w[q] * hill[q];
  let h = ((noise(x * 0.03, z * 0.03) - 0.5) * 7 + (noise(x * 0.09 + 9, z * 0.09) - 0.5) * 1.8) * flat * k; h *= 0.25 + 0.75 * ss(3, 14, roadDist(x, z));
  for (const l of LAKES) { const d = Math.hypot(x - l.x, z - l.z); h = h * ss(l.r - 1, l.r + 9, d) - 2.6 * (1 - ss(l.r - 5, l.r + 1.5, d)); }
  const e = Math.max(Math.abs(x) - HX, Math.abs(z) - HZ); return x > CITY_X + 10 ? h : h + ss(-8, 26, e) * (14 + noise(x * 0.08, z * 0.08) * 20) * (1 - ss(CITY_X - 15, CITY_X + 10, x));
}
export const HOUSES = [{ x: -16, z: -8, w: 7, d: 6 }, { x: -17, z: 12, w: 6, d: 7 }, { x: 17, z: 12, w: 7, d: 6 }, { x: 7, z: -17, w: 8, d: 6 }, { x: 8, z: 17, w: 6, d: 6 }, { x: -8, z: 18.5, w: 6, d: 5 }].map((h) => ({ ...h, x: h.x + TOWN.x }));
export const DINERS = STOPS.slice(1, 5).map((s) => ({ x: s.x, z: s.z + 9, r: 5.2 }));
export const LANDMARKS = [
  { id: 'mill', name: 'Windy Mill', x: -238, z: 46 }, { id: 'stones', name: 'The Leaning Stones', x: -176, z: -66 }, { id: 'barrow', name: 'The Big Lump', x: -120, z: -26 }, { id: 'hush', name: 'The Awkward Silence', x: -112, z: 84 },
  { id: 'vent', name: 'Mother Vent', x: -56, z: 48 }, { id: 'spine', name: 'Dragon Toothpick', x: 6, z: -84 }, { id: 'spire', name: 'The Cold Shoulder', x: 82, z: -36 }, { id: 'grave', name: 'Lost Sock Memorial', x: 42, z: 90 },
  { id: 'gallows', name: 'The Last Towel', x: 160, z: 36 }, { id: 'keep', name: 'Abandoned Gym', x: 198, z: -32 }, { id: 'cityhall', name: 'City Hall', x: 250, z: 19, r: 5.5 },
];
/** Towers for the six strongest clans. They grow with the clan. */
export const TOWERS = [[278, 30], [294, 38], [312, 30], [278, -30], [294, -38], [312, -30]].map(([x, z]) => ({ x, z, r: 4.6 }));
export const NODES = [], SPAWNS = [], CHEST_SPOTS = [], BLOCKS = [], TALL = [];

const cell = 8, grid = new Map(), key = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
function collide(x, z, r, tall) { const c = { x, z, r }; if (tall) TALL.push({ x, z, r, h: tall }); for (let i = Math.floor((x - r - 1) / cell); i <= Math.floor((x + r + 1) / cell); i++) for (let j = Math.floor((z - r - 1) / cell); j <= Math.floor((z + r + 1) / cell); j++) { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c); } }
/** Push a circle out of anything solid. Returns [x, z]. */
export function resolve(x, z, pad = 0.45) {
  for (let k = 0; k < 2; k++) for (const c of grid.get(key(x, z)) || []) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + pad; if (d < m) { const s = d || 1; x = c.x + ((d ? dx : 1) / s) * m; z = c.z + (dz / s) * m; } }
  return [Math.min(HX - 6, Math.max(6 - HX, x)), Math.min(HZ - 6, Math.max(6 - HZ, z))];
}
const R = mulberry(4177), far = (x, z, list, d) => list.every((o) => (o.x - x) ** 2 + (o.z - z) ** 2 > d * d), dry = (x, z, m) => LAKES.every((l) => Math.hypot(x - l.x, z - l.z) > l.r + m), rx = (m) => (R() * 2 - 1) * (HX - m), rz = (m) => (R() * 2 - 1) * (HZ - m), open = (x, z, m) => x < CITY_X - 4 && STOPS.every((s) => Math.hypot(x - s.x, z - s.z) > s.r + m + (s.id === 'boondock' ? 10 : 0));
for (const l of LAKES) collide(l.x, l.z, l.r); for (const h of HOUSES) collide(h.x, h.z, Math.max(h.w, h.d) * 0.56, 6.2); for (const d of DINERS) collide(d.x, d.z, d.r, 5); collide(TOWN.x, 0, 2.3);
for (let a = 0; a < 64; a++) { const t = (a / 64) * Math.PI * 2, x = Math.cos(t) * TOWN_R, z = Math.sin(t) * TOWN_R; if (Math.min(Math.abs(x), Math.abs(z)) > 4.5) collide(TOWN.x + x, z, 1.3); } // town wall, open at the four roads
for (const l of LANDMARKS) collide(l.x, l.z, l.r || 2.4, l.r ? 9 : 0); collide(THRONE.x, THRONE.z, 2); for (const t of TOWERS) collide(t.x, t.z, t.r, 60);
for (let i = 0; i < 4; i++) for (let j = -4; j < 4; j++) { const x = 238 + STREET / 2 + i * STREET, z = (j + 0.5) * STREET; if (x > HX - 3 || Math.abs(z) > HZ - 3) continue; for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { const X = x + dx, Z = z + dz; if (!far(X, Z, ARENAS, 25) && ARENAS.some((a) => Math.hypot(X - a.x, Z - a.z) < a.r + 6)) continue; if (Math.hypot(X - 247, Z) < 27 || !far(X, Z, TOWERS, 10)) continue; const h = 12 + R() * 34; BLOCKS.push({ x: X, z: Z, w: 9, h, c: Math.floor(R() * 6) }); collide(X, Z, 5, h); } }

const TZ = { meadow: 1, gloam: 2, cinder: 3, frost: 4, march: 5 }, bosses = Object.values(MOBS).filter((m) => m.at).map((m) => ({ x: m.at[0], z: m.at[1] }));
// North of the highway is the Farmers' route, south is Big Business: materials get better in the direction each side travels.
function scatter(kind, count, gap, r, pad) {
  const n = {}; count /= 2; for (let i = 0; i < count * 300; i++) { const x = rx(10), z = rz(10), zone = zoneAt(x, z), k = zone + (z < 0); if (!TZ[zone] || (n[k] || 0) >= count || !open(x, z, 5) || roadDist(x, z) < 6 || !dry(x, z, 3) || !far(x, z, LANDMARKS, 9) || !far(x, z, bosses, 15)) continue;
    if (kind === 'tree' && (R() > { meadow: 0.35, gloam: 1, cinder: 0.4, frost: 0.6, march: 0.4 }[zone] || noise(x * 0.06, z * 0.06) < 0.36)) continue; if (!far(x, z, NODES, gap)) continue; NODES.push({ id: NODES.length, kind, t: z < 0 ? TZ[zone] : 6 - TZ[zone], x, z, r, s: 0.85 + R() * 0.45, a: R() * 6.28 }); collide(x, z, pad); n[k] = (n[k] || 0) + 1; }
}
scatter('tree', 72, 4.2, 0.7, 0.55); scatter('rock', 20, 5, 1, 0.95);
for (const l of LAKES) for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28 + l.x; NODES.push({ id: NODES.length, kind: 'pool', t: i % 2 ? l.t : 6 - l.t, x: l.x + Math.cos(a) * (l.r - 1.4), z: l.z + Math.sin(a) * (l.r - 1.4), r: 1, s: 1, a }); }
// Monsters get tougher the further east you go inside each zone.
for (const [type, d] of Object.entries(MOBS)) { if (d.at) { SPAWNS.push({ type, x: d.at[0], z: d.at[1] }); continue; } const [lo, hi] = d.band; let n = 0, tries = 0; while (n < d.n && tries++ < 20000) { const x = lo + R() * (hi - lo), z = (d.side === 'farm' ? -1 : 1) * (8 + R() * (HZ - 22)); if (zoneAt(x, z) !== d.zone || !dry(x, z, 3) || !open(x, z, 6) || !far(x, z, SPAWNS, 7) || !far(x, z, bosses, 18) || roadDist(x, z) < 4) continue; const q = resolve(x, z); SPAWNS.push({ type, x: q[0], z: q[1] }); n++; } }
while (CHEST_SPOTS.length < 60) { const x = rx(14), z = rz(14); if (open(x, z, 6) && roadDist(x, z) > 6 && dry(x, z, 2) && far(x, z, NODES, 2.5) && far(x, z, CHEST_SPOTS, 14) && far(x, z, LANDMARKS, 4)) CHEST_SPOTS.push({ x, z }); }

// ---- finding a way around things (used by auto-walk) ------------------
const CS = 2, GN = HX, GM = HZ; let blocked = null; // cells across and down
const solid = (x, z) => { const [a, b] = resolve(x, z, 0.5); return Math.hypot(a - x, b - z) > 0.02; };
export function lineFree(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.6); for (let i = 1; i < n; i++) if (solid(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) return false; return true; }
/** Waypoints from a to b (A* on a 2 m grid, then straightened). Falls back to a straight line. */
export function findPath(ax, az, bx, bz, stop = 0) {
  const end = { x: bx, z: bz }; if (lineFree(ax, az, bx - ((bx - ax) * stop) / (Math.hypot(bx - ax, bz - az) || 1), bz - ((bz - az) * stop) / (Math.hypot(bx - ax, bz - az) || 1))) return [end];
  if (!blocked) { blocked = new Uint8Array(GN * GM); for (let j = 0; j < GM; j++) for (let i = 0; i < GN; i++) blocked[j * GN + i] = solid(i * CS - HX + 1, j * CS - HZ + 1) ? 1 : 0; }
  const cx = (v) => Math.min(GN - 1, Math.max(0, Math.floor((v + HX) / CS))), cz = (v) => Math.min(GM - 1, Math.max(0, Math.floor((v + HZ) / CS))), pos = (k) => ({ x: (k % GN) * CS - HX + 1, z: Math.floor(k / GN) * CS - HZ + 1 });
  const free = (x, z) => { const i = cx(x), j = cz(z); let b = -1, bd = 1e9; for (let r = 0; r < 9 && b < 0; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const a = i + u, c = j + v; if (a < 0 || c < 0 || a >= GN || c >= GM || blocked[c * GN + a]) continue; const p = pos(c * GN + a), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = c * GN + a; } } return b; };
  const s = free(ax, az), t = free(bx, bz); if (s < 0 || t < 0) return [end];
  const g = new Float32Array(GN * GM).fill(1e9), from = new Int32Array(GN * GM).fill(-1), heap = [], T = pos(t), h = (k) => { const p = pos(k); return Math.hypot(p.x - T.x, p.z - T.z) / CS; };
  const push = (f, k) => { let i = heap.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const o = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return o[1]; };
  g[s] = 0; push(h(s), s); while (heap.length) { const k = pop(); if (k === t) break; const i = k % GN, j = (k - i) / GN; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const a = i + u, b = j + v; if (a < 0 || b < 0 || a >= GN || b >= GM) continue; const n = b * GN + a; if (blocked[n] || (u && v && (blocked[j * GN + a] || blocked[b * GN + i]))) continue; const c = g[k] + (u && v ? 1.414 : 1); if (c < g[n] - 1e-4) { g[n] = c; from[n] = k; push(c + h(n), n); } } }
  if (from[t] < 0) return [end]; const raw = []; for (let k = t; k >= 0; k = from[k]) raw.push(pos(k)); raw.reverse(); if (Math.hypot(T.x - bx, T.z - bz) < 6) raw.push(end);
  const out = []; let c = { x: ax, z: az }, i = 0; while (i < raw.length) { let j = Math.min(raw.length - 1, i + 24); while (j > i && !lineFree(c.x, c.z, raw[j].x, raw[j].z)) j--; out.push(raw[j]); c = raw[j]; i = j + 1; } return out;
}
/** How far back the camera can sit before a house or the town wall gets in the way. */
export function camClear(x, y, z, dx, dy, dz, max) {
  const near = TALL.filter((t) => Math.hypot(t.x - x, t.z - z) < max + t.r + 2), town = Math.hypot(x - TOWN.x, z) < TOWN_R + max;
  for (let d = 1; d < max; d += 0.25) { const a = x + dx * d, b = y + dy * d, c = z + dz * d, q = a - TOWN.x; if (town && b < 3.8 && Math.abs(Math.hypot(q, c) - TOWN_R) < 0.9 && Math.min(Math.abs(q), Math.abs(c)) > 4.4) return Math.max(1.6, d - 0.6); for (const t of near) if (b < t.h && Math.hypot(a - t.x, c - t.z) < t.r * (t.h > 9 ? 1.15 : 1.1) + 0.2) return Math.max(1.6, d - 0.4); } return max;
}
