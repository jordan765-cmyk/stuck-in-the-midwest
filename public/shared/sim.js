// The game itself. The online server runs this, and solo practice runs the very same code in the browser.
// Clients only ever *ask* (move here, cast that); everything that counts is decided here.
import * as D from './data.js';
import { NODES, SPAWNS, CHEST_SPOTS, LANDMARKS, THRONE, NPCS, STOPS, START, ARENAS, zoneAt, arenaAt, canFight, safeAt, nearestStop, resolve, mulberry } from './world.js';
import { storyTask, styleTask, gigTask, tasks, isDone, locked, makeGigs } from './quests.js';
import { Boards, BOARD, BOARDS } from './boards.js';

const TICK = 0.1, SEE = 62;
const r2 = (v) => Math.round(v * 100) / 100;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);

const BAD = ['fuck', 'shit', 'cunt', 'nigg', 'fagg', 'retard', 'rape', 'kike', 'spic', 'whore', 'slut', 'porn', 'nazi', 'hitler', 'dick', 'cock', 'pussy', 'bitch', 'penis', 'vagina'];
const leet = (s) => s.toLowerCase().replace(/[013457@$!]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' })[c]);
export const isRude = (s) => { const t = leet(s).replace(/[^a-z]/g, ''); return BAD.some((b) => t.includes(b)); };
const clean = (s) => s.replace(/https?:\/\/\S+|www\.\S+/gi, '[link]').split(' ').map((w) => (isRude(w) ? '*'.repeat(w.length) : w)).join(' ');
export function badName(n) {
  if (typeof n !== 'string' || !/^[A-Za-z][A-Za-z0-9 _-]{1,12}[A-Za-z0-9]$/.test(n) || /  /.test(n)) return 'Names are 3 to 14 letters or numbers, starting with a letter.';
  return isRude(n) ? 'Pick a different name.' : null;
}

export function newSave({ name, cls, look, team }) {
  return { v: 2, name, cls, look, team, xp: 0, skills: { wood: 0, mine: 0, fish: 0, smith: 0, cook: 0 }, gold: 25, mats: { m1: 3 }, gear: [], eq: { weapon: { id: 1, s: 'weapon', t: 1, r: 0, u: 0 }, armor: null, charm: null }, nextGear: 2,
    story: { i: 0, have: [] }, style: { n: 0, have: [], g: 0 }, gig: null, gigs: [], gigL: 0, stats: {}, at: {}, rating: 1000, seen: {}, blocked: [], day: 0, streak: 0, eat: true, x: START[team].x + 1, z: START[team].z + 3, clan: null, invites: [], home: 0, victims: [] };
}
export const busFare = (a, b) => 10 + Math.round(Math.abs(a - b) / 6);
export const checkLook = (m) => own(D.CLASSES, m.cls) && own(D.CHARS, m.look) && own(D.TEAMS, m.team) && [undefined, m.team].includes(D.CHARS[m.look].side);

export class World {
  constructor({ seed = Date.now(), now = () => Date.now(), log = () => {}, touch = () => {}, clock, turf } = {}) {
    this.rand = mulberry(seed); this.now = now; this.log = log; this.touch = touch; this.clock = clock || (() => this.time * 1000); this.turf = { ...D.TURF0, ...turf }; this.time = 0; this.tickN = 0;
    this.players = new Map(); this.boards = new Boards(); this.fx = []; this.slams = [];
    this.nodes = NODES.map(() => ({ up: true, left: 0, back: 0 }));
    this.mobs = new Map(); SPAWNS.forEach((s, i) => { const d = D.MOBS[s.type]; const m = { id: 'm' + i, type: s.type, d, hx: s.x, hz: s.z, max: D.mobHp(d) }; this.freshMob(m); this.mobs.set(m.id, m); });
    this.chests = new Map(); this.chestN = 0; for (let i = 0; i < 12; i++) this.spawnChest();
    this.throne = { team: '', p: 0, push: '' };
    this.crownAt = {};
    this.boards.onCrown = (b, row, old) => {
      const last = this.crownAt[b.id]; if (last && this.time - last < 180) return; this.crownAt[b.id] = this.time;
      const n = this.boards.all.get(row.id), o = this.boards.all.get(old); if (!n || !o) return;
      this.all({ t: 'crown', board: b.id, name: n.name, team: n.team, id: row.id, old, oldName: o.name });
    };
  }
  roll(a, b) { return a + this.rand() * (b - a); }
  pick(a) { return a[Math.floor(this.rand() * a.length)]; }
  freshMob(m) { Object.assign(m, { hurtBy: null, x: m.hx, z: m.hz, ry: this.roll(0, 6.28), hp: m.max, dead: 0, tgt: null, by: new Map(), hitCd: 0, stun: 0, root: 0, slow: 0, first: 0, slam: 6, wx: m.hx, wz: m.hz, wait: this.roll(1, 6), home: false, swing: 0 }); }
  spawnChest() {
    const used = new Set([...this.chests.values()].map((c) => c.spot)), free = CHEST_SPOTS.map((_, i) => i).filter((i) => !used.has(i)); if (!free.length) return;
    const spot = this.pick(free), id = 'c' + this.chestN++, s = CHEST_SPOTS[spot]; this.chests.set(id, { id, spot, x: s.x, z: s.z });
  }

  // ---- players -------------------------------------------------------
  join(id, save, send, bot = false) {
    const old = this.players.get(id); if (old) { old.send({ t: 'kick', why: 'You signed in somewhere else.' }); this.leave(id); }
    const [x, z] = resolve(save.x, save.z);
    const p = { id, s: save, send, bot, x, z, ry: 0, hp: 1, en: 100, cd: [0, 0, 0, 0], next: -1e9, combo: 0, chain: 0, fumble: false, stun: 0, root: 0, slow: 0, haste: 0, guard: 0, shield: 0, shieldT: 0, dead: 0, combat: 0, tgt: null, eatCd: 0, out: [], known: new Map(), dirty: true, budget: 3, lastAct: this.time, sess: 0, streak: 0, pstreak: 0, gath: null, chatT: -9, emT: -9, jumpT: -9 };
    p.lvl = D.levelOf(save.xp); p.hp = this.maxHp(p);
    const today = Math.floor(this.now() / 864e5);
    if (save.day !== today) { save.streak = save.day === today - 1 ? save.streak + 1 : 1; save.day = today; this.add(p, 'days', 1); this.best(p, 'dayStreak', save.streak); }
    this.players.set(id, p); this.boards.set(id, save);
    send({ t: 'welcome', id, x, z, down: this.nodes.flatMap((n, i) => (n.up ? [] : [i])), time: this.time });
    if (!bot) this.all({ t: 'note', m: `${save.name} joined the ${D.TEAMS[save.team].name}.` });
    return p;
  }
  leave(id) { const p = this.players.get(id); if (!p) return; this.stow(p); this.players.delete(id); for (const m of this.mobs.values()) m.by.delete(id); }
  stow(p) { const h = nearestStop(p.x, p.z); p.s.x = r2(p.dead ? h.x : p.x); p.s.z = r2(p.dead ? h.z : p.z); }
  all(m) { for (const p of this.players.values()) p.send(m); }
  near(o, m, r = SEE) { for (const p of this.players.values()) if (!p.bot && dist(p, o) < r) p.out.push(m); }
  say(p, m, k = '') { p.send({ t: 'note', m, k }); }
  add(p, k, n) { p.s.stats[k] = (p.s.stats[k] || 0) + n; p.s.at[k] = Math.floor(this.now() / 1000); }
  best(p, k, v, low) { const c = p.s.stats[k]; if (c === undefined || (low ? v < c : v > c)) { p.s.stats[k] = v; p.s.at[k] = Math.floor(this.now() / 1000); return true; } }
  war(p, n) { this.add(p, 'war', n); if (p.s.clan) p.s.clan.pts = (p.s.clan.pts || 0) + n; }
  maxHp(p) { return Math.round((100 + p.lvl * 20 + D.gearPower(p.s.eq.armor) * 1.5) * D.CLASSES[p.s.cls].hp); }
  atk(p) { return (12 + p.lvl * 2.6 + D.gearPower(p.s.eq.weapon)) * D.CLASSES[p.s.cls].dmg; }
  def(p) { return p.lvl + D.gearPower(p.s.eq.armor); }
  crit(p) { return 0.07 + D.gearPower(p.s.eq.charm) * 0.009; }
  speed(p) { return p.dead || p.stun > 0 || p.root > 0 ? 0 : D.SPEED * (p.haste > 0 ? 1.5 : 1) * (p.slow > 0 ? 0.55 : 1); }

  gold(p, n, src = 'earned') { if (n > 0) { p.s.gold += n; this.add(p, src, n); if (src !== 'earned') this.add(p, 'earned', n); } else { p.s.gold += n; this.add(p, 'spent', -n); } p.dirty = true; }
  mat(p, m, n) { const v = (p.s.mats[m] || 0) + n; if (v < 0) return false; if (v) p.s.mats[m] = v; else delete p.s.mats[m]; p.dirty = true; return true; }
  xp(p, n) {
    p.s.xp += Math.round(n * (1 + (p.s.home || 0) * 0.02)); p.s.at.x_combat = Math.floor(this.now() / 1000); const l = D.levelOf(p.s.xp); p.dirty = true;
    if (l > p.lvl) { const t = storyTask(p.s), wait = t && locked(t, p.lvl); p.lvl = l; if (wait && !locked(t, l)) { p.send({ t: 'ping', from: t.from, m: t.msg }); this.recheck(p); } p.hp = this.maxHp(p); p.en = 100; this.near(p, { t: 'fx', k: 'level', id: p.id }); this.say(p, `Level ${l}!`, 'level'); }
  }
  skill(p, k, n) { const a = D.skillLevelOf(p.s.skills[k]); p.s.skills[k] += n; p.s.at['x_' + k] = Math.floor(this.now() / 1000); const b = D.skillLevelOf(p.s.skills[k]); p.dirty = true; if (b > a) { this.near(p, { t: 'fx', k: 'level', id: p.id }); this.say(p, `${D.SKILLS[k].name} is now level ${b}.`, 'level'); } }
  gear(p, s, t, minR = 0, luck = 0) {
    let r = 0; const w = D.RARITY.map((x, i) => (i < minR ? 0 : x.w * (i > 1 ? 1 + luck : 1))); let q = this.rand() * w.reduce((a, b) => a + b, 0);
    for (r = 0; r < 4; r++) { q -= w[r]; if (q < 0) break; }
    const g = { id: p.s.nextGear++, s, t, r, u: 0 };
    if (r === 4) { this.add(p, 'legends', 1); this.all({ t: 'note', m: `${p.s.name} found a Legendary: ${D.gearName(g, p.s.cls)}!`, k: 'epic' }); }
    if (p.s.gear.length >= D.bagCap(p.s)) { this.gold(p, D.gearValue(g)); this.say(p, `Bag full. Sold ${D.gearName(g, p.s.cls)} for ${D.gearValue(g)} gold.`); }
    else { p.s.gear.push(g); p.send({ t: 'loot', g }); }
    p.dirty = true; return g;
  }

  // ---- combat --------------------------------------------------------
  target(id) { return this.mobs.get(id) || this.players.get(id); }
  hostile(p, o) {
    if (!o || o.dead || o === p) return false; if (o.d) return !o.home;
    return canFight({ x: p.x, z: p.z, team: p.s.team, clan: p.s.clan?.id }, { x: o.x, z: o.z, team: o.s.team, clan: o.s.clan?.id });
  }
  /** hold = the button is being held or auto-attack is on: hits land, but never on the beat. */
  cast(p, i, hold) {
    const a = D.CLASSES[p.s.cls].ab[i]; if (!a || p.dead || p.stun > 0 || p.cd[i] > 0.05) return 'wait';
    const beat = D.judge(this.clock() - p.next, p.fumble || hold); if (beat === 'early') { if (hold) return 'wait'; p.fumble = true; p.combo = p.chain = 0; return 'early'; }
    if (p.en < (a.cost || 0)) return 'energy';
    const size = (o) => (o.d ? o.d.size * 0.6 : 0.4);
    let o = this.target(p.tgt);
    if (!a.buff && !a.self) { if (!this.hostile(p, o)) return 'target'; if (dist(p, o) > a.range + size(o) + 0.8) return 'range'; }
    const q = hold ? 'late' : beat; p.combo = D.nextCombo(p.combo, q); p.fumble = false; p.next = this.clock() + D.swingMs(p.combo); if (q === 'perfect') { p.chain++; this.add(p, 'perfects', 1); this.best(p, 'chain', p.chain); } else p.chain = 0;
    if (!p.bot) p.out.push({ t: 'beat', q, c: p.combo, n: p.chain }); const flow = 1 + p.combo * D.BEAT.dmg;
    p.cd[i] = a.cd; p.en = Math.min(100, p.en - (a.cost || 0) + (a.gain || 0)); p.gath = null; this.add(p, 'casts', 1); p.lastAct = this.time;
    if (o && !a.buff && !a.self) p.ry = Math.atan2(o.x - p.x, o.z - p.z);
    this.near(p, { t: 'fx', k: 'cast', id: p.id, i, c: p.s.cls, o: a.buff || a.self ? null : o.id });
    if (a.buff) {
      if (a.heal) { const h = Math.min(this.maxHp(p) - p.hp, Math.round(this.maxHp(p) * a.heal)); p.hp += h; this.add(p, 'healed', h); if (h) this.near(p, { t: 'dmg', id: p.id, n: h, k: 'heal' }); }
      if (a.guard) p.guard = a.guard; if (a.haste) { p.haste = a.haste; p.slow = p.root = 0; } if (a.shield) { p.shield = Math.round(this.maxHp(p) * a.shield); p.shieldT = 8; }
      return null;
    }
    const c = a.self ? p : o, hit = a.aoe ? [...this.mobs.values(), ...this.players.values()].filter((e) => this.hostile(p, e) && Math.hypot(e.x - c.x, e.z - c.z) < a.aoe + size(e)) : [o];
    if (a.aoe && hit.length >= 3) this.prog(p, 'multi'); if (hit.length && !a.aoe && dist(p, o) >= 10) this.prog(p, 'far');
    for (const e of hit) {
      const crit = this.rand() < (e.d ? this.crit(p) : 0.08), k = a.mul * flow * this.roll(0.9, 1.1) * (crit ? (e.d ? 1.8 : 1.4) : 1), n = this.atk(p) * k;
      if (crit) this.prog(p, 'crit'); if (a.stun) this.prog(p, 'stun'); if (a.root) this.prog(p, 'root'); if (a.slow) this.prog(p, 'slow');
      const boss = e.d?.boss; if (a.stun) e.stun = Math.max(e.stun, a.stun * (boss ? 0.3 : 1)); if (a.root) e.root = Math.max(e.root, a.root * (boss ? 0.4 : 1)); if (a.slow) e.slow = Math.max(e.slow, a.slow);
      if (e.d) this.hitMob(p, e, n, crit); else this.hitPlayer(p, e, this.maxHp(e) * D.PVP_HIT * k * D.pvpEdge(D.totalLvl(p.s), D.totalLvl(e.s)) * D.CLASSES[p.s.cls].dmg / D.CLASSES[e.s.cls].hp, crit);
    }
    return null;
  }
  hitMob(p, m, n, crit) {
    n = Math.max(1, Math.round(n)); const real = Math.min(n, m.hp);
    m.hp -= real; m.by.set(p.id, (m.by.get(p.id) || 0) + real); if (!m.first) m.first = this.time; p.combat = 6;
    this.add(p, 'damage', real); this.best(p, 'bigHit', n); if (crit) this.add(p, 'crits', 1);
    this.near(m, { t: 'dmg', id: m.id, n, k: crit ? 'crit' : '', by: p.id });
    if (!m.tgt || (m.by.get(p.id) > (m.by.get(m.tgt) || 0) * 1.2)) m.tgt = p.id;
    if (m.hp <= 0) this.killMob(m);
  }
  killMob(m) {
    m.dead = m.d.boss ? 150 : this.roll(16, 24); m.hp = 0; m.tgt = null; const secs = Math.max(0.1, r2(this.time - m.first));
    for (const [id, n] of m.by) {
      const p = this.players.get(id); if (!p || dist(p, m) > 70 || n < m.max * (m.d.boss ? 0.02 : 0.1)) continue;
      const s = p.s, d = m.d, grey = p.lvl > d.lvl + 12;
      this.add(p, 'kills', 1); this.add(p, 'k_' + m.type, 1); p.streak++; this.best(p, 'killStreak', p.streak); if (d.lvl >= p.lvl + 3) this.add(p, 'above', 1);
      this.war(p, d.boss ? D.WAR.boss : D.WAR.kill); this.push(p, d);
      const share = m.by.size > 1 ? Math.min(1, 0.45 + n / m.max) : 1;
      this.xp(p, D.mobXp(d) * share * (grey ? 0.15 : 1) * (D.holder(this.turf[d.zone]) === s.team ? 1 + D.TURF_XP : 1)); this.gold(p, Math.max(1, Math.round((2 + d.lvl * 1.5) * this.roll(0.7, 1.4) * (d.boss ? 12 : 1) * (grey ? 0.4 : 1))));
      const t = D.tierFor(d.lvl);
      if (d.boss) { this.add(p, 'bosses', 1); this.best(p, 'fast_' + m.type, secs, true); this.gear(p, this.pick(Object.keys(D.SLOTS)), t, 1, 2); }
      else if (this.rand() < 0.13) this.gear(p, this.pick(Object.keys(D.SLOTS)), t);
      this.prog(p, 'kill', m.type); this.prog(p, 'streak', '', p.streak, true); if (!m.hurtBy?.has(id)) this.prog(p, 'clean');
    }
    if (m.d.boss) { const names = [...m.by.keys()].map((i) => this.players.get(i)?.s.name).filter(Boolean); if (names.length) this.all({ t: 'note', k: 'epic', m: `${m.d.name} was beaten by ${names.slice(0, 4).join(', ')} in ${secs.toFixed(1)}s.` }); }
    this.near(m, { t: 'fx', k: 'die', id: m.id });
  }
  /** Every monster beaten nudges that stretch of road toward your side. */
  push(p, d) {
    const z = d.zone, was = D.holder(this.turf[z]), n = D.turfPush(d); this.add(p, 'turf', n); const v = (this.turf[z] = Math.max(-100, Math.min(100, this.turf[z] + (p.s.team === 'farm' ? n : -n)))), now = D.holder(v);
    if (now !== was && now === p.s.team) { this.war(p, D.WAR.turf); this.all({ t: 'note', k: 'epic', m: `${p.s.name} finished it off: ${D.TEAMS[now].name} now ${now === 'corp' ? 'owns' : 'hold'} ${D.ZONES[z].name}!` }); } this.turfDirty = true;
  }
  hurt(p, n, by) { // everything that damages a player goes through here
    if (p.dead) return 0; if (by?.d) (by.hurtBy ||= new Set()).add(p.id); if (!by?.s) n *= 100 / (100 + this.def(p)); if (p.guard > 0) n *= 0.6; n = Math.max(1, Math.round(n)); p.combat = 6; p.gath = null;
    if (p.shield > 0) { const a = Math.min(p.shield, n); p.shield -= a; n -= a; if (!n) { this.near(p, { t: 'dmg', id: p.id, n: a, k: 'soak' }); return 0; } }
    const real = Math.min(n, p.hp); p.hp -= real; this.add(p, 'soaked', real); this.prog(p, 'soak', '', real); this.near(p, { t: 'dmg', id: p.id, n, k: 'hurt' });
    if (p.hp <= 0) this.die(p, by); return real;
  }
  hitPlayer(p, o, n, crit) {
    p.combat = 6; if (!o.bot) o.lastAct = Math.max(o.lastAct, this.time - 50);
    const real = this.hurt(o, n, p); this.add(p, 'pdmg', real); if (crit) this.add(p, 'crits', 1);
  }
  die(p, by) {
    const s = p.s; p.dead = 5; p.hp = 0; this.add(p, 'deaths', 1); p.streak = 0; p.tgt = null; let line = `${s.name} was flattened`;
    for (const m of this.mobs.values()) { if (m.tgt === p.id) m.tgt = null; m.by.delete(p.id); }
    if (by?.s) {
      const k = by.s, now = this.now() / 1000; k.victims = k.victims.filter((v) => now - v[1] < 1800);
      const again = k.victims.filter((v) => v[0] === p.id).length, fair = again < 2 && D.totalLvl(s) >= D.totalLvl(k) - 20;
      line = `${k.name} beat ${s.name}`; this.add(p, 'pdeaths', 1);
      if (fair) {
        k.victims.push([p.id, now]); this.add(by, 'pk', 1); this.war(by, D.WAR.pk); by.pstreak++; this.best(by, 'pkStreak', by.pstreak);
        const seen = (k.beat ||= {}); if (!seen[p.id]) { seen[p.id] = 1; this.add(by, 'victims', 1); }
        if (p.pstreak >= 3) { this.add(by, 'ended', 1); line += ` and ended a streak of ${p.pstreak}`; }
        const e = 1 / (1 + 10 ** ((s.rating - k.rating) / 400)), d = 28 * (1 - e); k.rating += d; s.rating = Math.max(100, s.rating - d); this.best(by, 'peak', Math.round(k.rating));
        k.at.rating = s.at.rating = Math.floor(now);
        const g = Math.floor(s.gold * 0.1); if (g > 0) { s.gold -= g; this.gold(by, g, 'plunder'); this.best(by, 'bigPlunder', g); }
        this.prog(by, 'pk'); this.xp(by, 30 + p.lvl * 12);
      } else this.say(by, 'That one did not count. Fight someone new or closer to your level.');
      this.all({ t: 'feed', a: k.name, at: k.team, b: s.name, bt: s.team });
    } else if (by?.d) line += ` by ${by.d.name}`;
    p.pstreak = 0; p.dirty = true; p.send({ t: 'dead', m: line + '.', secs: 5 }); this.near(p, { t: 'fx', k: 'die', id: p.id });
  }

  // ---- quests (see quests.js) ----------------------------------------
  /** Something happened that a quest might care about. */
  prog(p, k, w, n = 1, set = false) {
    if (p.bot) return;
    for (const t of tasks(p.s, p.lvl)) { if (locked(t, p.lvl)) continue; const was = isDone(t); let hit = false;
      t.goals.forEach((g, i) => { if (g.k !== k || (g.w && g.w !== w) || (t.have[i] || 0) >= g.n) return; if (t.type === 'style' && !p.s.style.g) p.s.style.g = g.n; for (let j = 0; j < i; j++) t.have[j] ||= 0; t.have[i] = Math.min(g.n, set ? n : (t.have[i] || 0) + n); hit = true; });
      if (hit) { p.dirty = true; if (!was && isDone(t)) p.send({ t: 'ping', from: t.from, m: t.type === 'gig' ? 'Job done. Get paid on your phone.' : t.done }); } }
  }
  /** Landmarks you already found count as soon as a chapter asks for them. */
  recheck(p) { const t = storyTask(p.s); if (t && !locked(t, p.lvl)) for (const g of t.goals) if (g.k === 'visit' && p.s.seen[g.w]) this.prog(p, 'visit', g.w); else if (g.k === 'home' && p.s.home) this.prog(p, 'home'); }

  // ---- requests from clients ----------------------------------------
  handle(p, m) {
    if (!m || typeof m !== 'object') return; const f = typeof m.t === 'string' && Object.hasOwn(this.on, m.t) && this.on[m.t]; if (f) f.call(this, p, m);
  }
  at(p, npc) { const n = NPCS.filter((q) => q.id === npc).reduce((a, b) => (dist(p, b) < dist(p, a) ? b : a)); if (dist(p, n) < 6.5) return true; this.say(p, `Walk over to ${n.name} first.`); return false; }
  on = {
    mv(p, m) {
      if (p.dead || ![m.x, m.z, m.r].every(Number.isFinite)) return;
      const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz), v = this.speed(p);
      const [x, z] = resolve(m.x, m.z, 0.3);
      // Movement budget: you can only go as far as your speed allows, with a little room for lag.
      if (d > p.budget || (v === 0 && d > 0.6) || Math.hypot(x - m.x, z - m.z) > 0.6) { p.send({ t: 'pos', x: p.x, z: p.z }); return; }
      p.budget -= d; p.x = x; p.z = z; p.ry = m.r % 6.2832; if (d > 0.05) { p.lastAct = this.time; this.add(p, 'walked', d); if (p.gath && d > 0.4) p.gath = null; }
    },
    tgt(p, m) { p.tgt = typeof m.id === 'string' && this.target(m.id) ? m.id : null; },
    cast(p, m) { const i = int(m.i, 0, 3); if (i === null) return; if (typeof m.id === 'string') p.tgt = m.id; const e = this.cast(p, i, m.h === 1 || m.h === true); if (e === 'early') p.send({ t: 'early' }); else if (e && e !== 'wait') p.send({ t: 'no', why: e, i }); },
    jump(p) { if (this.time - p.jumpT < 0.7 || p.dead) return; p.jumpT = this.time; this.add(p, 'jumps', 1); this.near(p, { t: 'fx', k: 'jump', id: p.id }); },
    emote(p, m) { if (!D.EMOTES.includes(m.e) || this.time - p.emT < 2 || p.dead) return; p.emT = this.time; this.add(p, 'emotes', 1); this.prog(p, 'emote', m.e); this.near(p, { t: 'fx', k: 'emote', id: p.id, e: m.e }); },
    chat(p, m) {
      if (typeof m.m !== 'string') return; const s = clean(m.m.replace(/[\p{C}]/gu, '').trim().slice(0, 140)); if (!s || this.time - p.chatT < 1.2) return; p.chatT = this.time; p.lastAct = this.time;
      this.add(p, 'chats', 1); const to = m.to === 'side' || (m.to === 'clan' && p.s.clan) ? m.to : 'all'; for (const q of this.players.values()) if (!q.s.blocked.includes(p.id) && (to === 'all' || (to === 'side' ? q.s.team === p.s.team : q.s.clan?.id === p.s.clan.id))) q.send({ t: 'chat', id: p.id, n: p.s.name, tm: p.s.team, m: s, to });
    },
    block(p, m) { if (typeof m.id !== 'string' || m.id === p.id || !this.boards.all.has(m.id)) return; const b = p.s.blocked, i = b.indexOf(m.id); if (i < 0) { if (b.length < 200) b.push(m.id); } else b.splice(i, 1); this.say(p, i < 0 ? 'Blocked. You will not see their chat.' : 'Unblocked.'); p.dirty = true; },
    report(p, m) { const s = this.boards.all.get(m.id); if (!s || this.time - (p.repT ?? -99) < 10) return; p.repT = this.time; this.log('report', { by: p.id, about: m.id, name: s.name, why: String(m.why || '').slice(0, 200) }); this.say(p, 'Report sent. Thank you.'); },
    gather(p, m) {
      const i = int(m.id, 0, NODES.length - 1); if (i === null || p.dead) return; const n = NODES[i], k = D.NODE_KIND[n.kind]; if (Math.hypot(p.x - n.x, p.z - n.z) > n.r + 4) return;
      if (!this.nodes[i].up) return this.say(p, 'Nothing left there. Give it a moment.');
      if (D.skillLevelOf(p.s.skills[k.skill]) < D.TIER_SKILL[n.t - 1]) return this.say(p, `Needs ${D.SKILLS[k.skill].name} level ${D.TIER_SKILL[n.t - 1]}.`);
      p.gath = { i, t: 1.4 }; p.ry = Math.atan2(n.x - p.x, n.z - p.z); p.lastAct = this.time;
    },
    chest(p, m) {
      const c = this.chests.get(m.id); if (!c || p.dead || dist(p, c) > 4) return; this.chests.delete(c.id); this.add(p, 'chests', 1); this.prog(p, 'chest'); this.war(p, D.WAR.chest); this.gold(p, Math.round((15 + p.lvl * 9) * this.roll(0.7, 1.6)));
      if (this.rand() < 0.45) this.gear(p, this.pick(Object.keys(D.SLOTS)), D.tierFor(p.lvl), this.rand() < 0.3 ? 1 : 0, 1);
      this.near(c, { t: 'fx', k: 'chest', x: c.x, z: c.z }); this.spawnChest(); p.lastAct = this.time;
    },
    equip(p, m) {
      const i = p.s.gear.findIndex((g) => g.id === m.id); if (i < 0) return; const g = p.s.gear[i]; if (p.lvl < D.TIER_LEVEL[g.t - 1]) return this.say(p, `Needs level ${D.TIER_LEVEL[g.t - 1]}.`);
      const f = p.hp / this.maxHp(p), old = p.s.eq[g.s]; p.s.gear.splice(i, 1); if (old) p.s.gear.push(old); p.s.eq[g.s] = g; p.hp = Math.max(1, Math.round(this.maxHp(p) * f)); p.dirty = true;
    },
    sell(p, m) {
      if (!this.at(p, 'trader')) return;
      if (typeof m.mat === 'string' && own(p.s.mats, m.mat)) { const n = p.s.mats[m.mat]; this.mat(p, m.mat, -n); this.add(p, 'sold', n); this.gold(p, n * D.matValue(m.mat)); return; }
      const ids = Array.isArray(m.ids) ? m.ids.slice(0, 100) : []; let t = 0; p.s.gear = p.s.gear.filter((g) => { if (!ids.includes(g.id)) return true; t += D.gearValue(g); this.add(p, 'sold', 1); return false; }); if (t) this.gold(p, t);
    },
    buy(p, m) { const t = int(m.tier, 1, 5), n = int(m.n, 1, 10); if (!t || !n || !this.at(p, 'trader')) return; const c = D.matValue('m' + t) * 3 * n; if (p.s.gold < c) return this.say(p, 'Not enough gold.'); this.gold(p, -c); this.mat(p, 'm' + t, n); },
    craft(p, m) {
      const t = int(m.tier, 1, 5); if (!t || !own(D.SLOTS, m.slot) || !this.at(p, 'smith')) return; const l = D.skillLevelOf(p.s.skills.smith); if (l < D.TIER_SKILL[t - 1]) return this.say(p, `Needs Smithing level ${D.TIER_SKILL[t - 1]}.`);
      if (p.s.gear.length >= D.bagCap(p.s)) return this.say(p, 'Your bag is full.'); const c = D.craftCost(m.slot, t); for (const k in c) if ((p.s.mats[k] || 0) < c[k]) return this.say(p, `Needs ${c[k]} ${D.matName(k)}.`);
      for (const k in c) this.mat(p, k, -c[k]); this.add(p, 'crafted', 1); this.prog(p, 'craft'); this.skill(p, 'smith', D.TIER_XP[t - 1] * 6); this.gear(p, m.slot, t, 0, l / 20); p.lastAct = this.time;
    },
    up(p, m) {
      if (!own(D.SLOTS, m.slot) || !this.at(p, 'smith')) return; const g = p.s.eq[m.slot]; if (!g || g.u >= D.MAX_UPGRADE) return; const c = D.upgradeCost(g), k = 'o' + g.t;
      if (p.s.gold < c.gold || (p.s.mats[k] || 0) < c.ore) return this.say(p, `Needs ${c.gold} gold and ${c.ore} ${D.matName(k)}.`); this.gold(p, -c.gold); this.mat(p, k, -c.ore); g.u++; this.best(p, 'bestUp', g.u); this.skill(p, 'smith', D.TIER_XP[g.t - 1] * 3); this.near(p, { t: 'fx', k: 'level', id: p.id });
    },
    cook(p, m) {
      const t = int(m.tier, 1, 5); if (!t || !this.at(p, 'cook')) return; if (D.skillLevelOf(p.s.skills.cook) < D.TIER_SKILL[t - 1]) return this.say(p, `Needs Cooking level ${D.TIER_SKILL[t - 1]}.`);
      const n = Math.min(p.s.mats['f' + t] || 0, 10); if (!n) return this.say(p, 'No fish to cook.'); this.mat(p, 'f' + t, -n); this.mat(p, 'm' + t, n); this.add(p, 'cooked', n); this.prog(p, 'cook', '', n); this.skill(p, 'cook', D.TIER_XP[t - 1] * n); p.lastAct = this.time;
    },
    eat(p, m) { const t = int(m.tier, 1, 5); if (t) this.eat(p, t); },
    set(p, m) { if (typeof m.eat === 'boolean') { p.s.eat = m.eat; p.dirty = true; } },
    gigs(p) { if (!p.s.gigs.length || p.s.gigL !== p.lvl) { p.s.gigs = makeGigs(p.s, p.lvl, this.rand); p.s.gigL = p.lvl; } p.send({ t: 'gigs', o: p.s.gigs }); },
    take(p, m) { const i = int(m.i, 0, 5); if (i === null || p.s.gig || !p.s.gigs[i]) return; p.s.gig = p.s.gigs[i]; p.s.gigs = []; p.dirty = true; },
    drop(p) { p.s.gig = null; p.dirty = true; },
    claim(p, m) { // paid in gold, or in gear with a little less gold
      const s = p.s, t = m.k === 'story' ? storyTask(s) : m.k === 'style' ? styleTask(s, p.lvl) : m.k === 'gig' ? gigTask(s) : null; if (!t || locked(t, p.lvl) || !isDone(t)) return;
      if (t.type === 'story') { s.story = { i: s.story.i + 1, have: [] }; this.add(p, 'chapters', 1); } else if (t.type === 'style') { s.style = { n: s.style.n + 1, have: [], g: 0 }; this.add(p, 'styles', 1); } else s.gig = null;
      this.add(p, 'quests', 1); this.war(p, D.WAR.quest); const gear = m.gear === true && t.type !== 'gig'; this.gold(p, Math.round(t.gold * (gear ? 0.4 : 1))); if (gear) this.gear(p, this.pick(Object.keys(D.SLOTS)), D.tierFor(p.lvl), t.type === 'story' ? 2 : 1, 1); this.xp(p, t.xp); p.dirty = true;
      const n = storyTask(s); if (t.type === 'story' && n && !locked(n, p.lvl)) { p.send({ t: 'ping', from: n.from, m: n.msg }); this.recheck(p); }
    },
    board(p, m) { if (!own(BOARD, m.id)) return; const r = this.boards.page(m.id, p.id, own(D.CLASSES, m.cls) ? m.cls : '', own(D.TEAMS, m.team) ? m.team : '', int(m.off, 0, 1e6) || 0); for (const w of r.rows) w.on = this.players.has(w.id); p.send({ t: 'board', ...r }); },
    profile(p, m) { const r = this.boards.profile(typeof m.id === 'string' ? m.id : p.id); if (r) p.send({ t: 'profile', ...r, on: this.players.has(r.id), blocked: p.s.blocked.includes(r.id) }); },
    // The bus goes to any stop you have already reached on foot. With a home in the city, a ride home is free from anywhere.
    bus(p, m) {
      const home = m.to === 'home', s = STOPS.find((q) => q.id === (home ? 'city' : m.to)); if (!s || p.dead) return; if (home ? !p.s.home : !p.s.seen['s_' + s.id]) return; if (p.combat > 0) return this.say(p, 'Not while you are fighting.'); if (!home && !this.at(p, 'bus')) return;
      const c = home ? 0 : busFare(p.x, s.x); if (p.s.gold < c) return this.say(p, 'Not enough gold for a ticket.'); if (c) this.gold(p, -c); p.x = s.x; p.z = s.z; p.gath = p.tgt = null; p.lastAct = this.time; this.add(p, 'rides', 1); p.send({ t: 'pos', x: p.x, z: p.z });
    },
    home(p) { const h = D.HOMES[p.s.home]; if (!h || !this.at(p, 'realtor')) return; if (p.lvl < h.lvl) return this.say(p, `Needs level ${h.lvl}.`); if (p.s.gold < h.cost) return this.say(p, 'Not enough gold.'); this.gold(p, -h.cost); p.s.home++; p.s.at.home = Math.floor(this.now() / 1000); this.prog(p, 'home'); this.all({ t: 'note', k: 'epic', m: `${p.s.name} moved into: ${h.name}.` }); },
    // ---- clans: each member's save holds their membership
    clannew(p, m) {
      if (p.s.clan || !this.at(p, 'clerk')) return; const name = String(m.name || '').trim(), tag = String(m.tag || '').trim().toUpperCase(); if (!/^[A-Za-z0-9][A-Za-z0-9 '-]{1,18}[A-Za-z0-9]$/.test(name) || !/^[A-Z0-9]{2,4}$/.test(tag) || isRude(name) || isRude(tag)) return this.say(p, 'Clan names are 3 to 20 letters. Tags are 2 to 4 letters or numbers.');
      if (this.boards.clans().some((c) => c.tag === tag || c.name.toLowerCase() === name.toLowerCase())) return this.say(p, 'That clan name or tag is taken.'); if (p.s.gold < D.CLAN_COST) return this.say(p, `Starting a clan costs ${D.CLAN_COST} gold.`);
      this.gold(p, -D.CLAN_COST); p.s.clan = { id: tag + '-' + Math.floor(this.now() / 1000).toString(36), name, tag, boss: true, pts: 0, since: this.now() }; p.s.invites = []; this.all({ t: 'note', k: 'epic', m: `${p.s.name} founded the clan ${name} [${tag}].` }); this.on.clan.call(this, p);
    },
    claninv(p, m) { const c = p.s.clan; if (!c) return; const e = [...this.boards.all].find(([, s]) => s.name.toLowerCase() === String(m.name || '').trim().toLowerCase()); if (!e) return this.say(p, 'Nobody by that name.'); const [id, s] = e; if (s.clan) return this.say(p, `${s.name} is already in a clan.`); if (this.members(c.id).length >= D.CLAN_MAX) return this.say(p, 'Your clan is full.'); if (s.blocked.includes(p.id) || s.invites.some((i) => i.id === c.id)) return this.say(p, 'Invite sent.'); s.invites = [...s.invites, { id: c.id, name: c.name, tag: c.tag, by: p.s.name }].slice(-5); this.changed(id); this.players.get(id)?.send({ t: 'ping', from: c.name, m: `${p.s.name} invited you to join. Open Clan to answer.` }); this.say(p, 'Invite sent.'); },
    clanjoin(p, m) { const i = p.s.invites.find((q) => q.id === m.id); if (!i || p.s.clan) return; const l = this.members(i.id); p.s.invites = p.s.invites.filter((q) => q !== i); p.dirty = true; if (!l.length || l.length >= D.CLAN_MAX) return this.say(p, 'That clan is full or gone.'); p.s.clan = { id: i.id, name: l[0][1].clan.name, tag: l[0][1].clan.tag, boss: false, pts: 0, since: this.now() }; for (const [id] of l) this.players.get(id)?.send({ t: 'note', k: 'level', m: `${p.s.name} joined your clan.` }); this.on.clan.call(this, p); },
    clanno(p, m) { p.s.invites = p.s.invites.filter((q) => q.id !== m.id); p.dirty = true; },
    clanleave(p) { this.unclan(p.id); this.on.clan.call(this, p); },
    clankick(p, m) { if (!p.s.clan?.boss || m.id === p.id || this.boards.all.get(m.id)?.clan?.id !== p.s.clan.id) return; this.unclan(m.id); this.players.get(m.id)?.send({ t: 'note', m: 'You were removed from your clan.' }); this.on.clan.call(this, p); },
    clan(p) { const c = p.s.clan; p.send({ t: 'clan', all: this.boards.clans().slice(0, 50), mine: c ? this.members(c.id).map(([id, s]) => ({ id, name: s.name, team: s.team, look: s.look, lvl: D.levelOf(s.xp), pts: s.clan.pts || 0, boss: !!s.clan.boss, on: this.players.has(id) })).sort((a, b) => b.pts - a.pts) : null }); },
    war(p) { p.send({ t: 'war', ...this.boards.war(), turf: this.turf }); },
  };
  members(cid) { return [...this.boards.all].filter(([, s]) => s.clan?.id === cid); }
  changed(id) { const q = this.players.get(id); if (q) q.dirty = true; else this.touch(id); }
  /** Leave a clan; if the leader goes, the longest-serving member takes over. */
  unclan(id) { const s = this.boards.all.get(id), c = s?.clan; if (!c) return; s.clan = null; this.changed(id); if (c.boss) { const n = this.members(c.id).sort((a, b) => a[1].clan.since - b[1].clan.since)[0]; if (n) { n[1].clan.boss = true; this.changed(n[0]); } } }
  eat(p, t) {
    const max = this.maxHp(p); if (p.dead || p.eatCd > 0 || p.hp >= max || !this.mat(p, 'm' + t, -1)) return false; const h = Math.min(max - p.hp, D.mealHeal(t)); p.hp += h; p.eatCd = 10;
    this.add(p, 'eaten', 1); this.add(p, 'healed', h); this.near(p, { t: 'dmg', id: p.id, n: h, k: 'heal' }); return true;
  }

  // ---- the clock -----------------------------------------------------
  tick() {
    const dt = TICK; this.time += dt; this.tickN++;
    for (const p of this.players.values()) this.tickPlayer(p, dt);
    for (const m of this.mobs.values()) this.tickMob(m, dt);
    for (let i = this.slams.length; i--;) if ((this.slams[i].t -= dt) <= 0) this.land(this.slams.splice(i, 1)[0]);
    this.nodes.forEach((n, i) => { if (!n.up && this.time > n.back) { n.up = true; this.all({ t: 'node', i, up: 1 }); } });
    if (this.tickN % 10 === 0) this.tickThrone();
    if (this.tickN % 2 === 0) this.boards.step(2);
    for (const p of this.players.values()) if (!p.bot) this.snapshot(p);
  }
  tickPlayer(p, dt) {
    const s = p.s; for (const k of ['stun', 'root', 'slow', 'haste', 'guard', 'combat', 'eatCd', 'shieldT']) if (p[k] > 0) p[k] -= dt; for (let i = 0; i < 4; i++) if (p.cd[i] > 0) p.cd[i] -= dt; if (p.shieldT <= 0) p.shield = 0;
    p.budget = Math.min(this.speed(p) * 1.3 + 0.8, p.budget + this.speed(p) * dt * 1.12);
    if (p.dead) { p.dead -= dt; if (p.dead <= 0) { p.dead = 0; const h = nearestStop(p.x, p.z); p.x = h.x + this.roll(-1.5, 1.5); p.z = h.z; p.hp = this.maxHp(p); p.en = 100; p.combat = 0; p.send({ t: 'pos', x: p.x, z: p.z }); p.send({ t: 'alive' }); } return; }
    p.en = Math.min(100, p.en + 7 * dt); const max = this.maxHp(p); if (p.combat <= 0 && p.hp < max) p.hp = Math.min(max, p.hp + max * 0.05 * dt);
    if (s.eat && p.hp < max * 0.4 && p.eatCd <= 0) for (let t = 5; t; t--) if (s.mats['m' + t] && this.eat(p, t)) break;
    if (p.bot) this.tickBot(p, dt);
    const active = this.time - p.lastAct < 60;
    if (this.tickN % 10 === 0) {
      if (active) { p.sess++; this.add(p, 'played', 1); this.best(p, 'session', p.sess); if (p.combat > 0) this.add(p, 'fighting', 1); if (arenaAt(p.x, p.z)) this.add(p, 'inMarch', 1); const st = nearestStop(p.x, p.z); if (!s.seen['s_' + st.id] && dist(p, st) < st.r) { s.seen['s_' + st.id] = 1; p.dirty = true; if (st !== START[s.team]) this.say(p, `${st.name} is now on your bus map.`, 'level'); } }
      for (const l of LANDMARKS) if (!s.seen[l.id] && dist(p, l) < 9) { s.seen[l.id] = 1; this.add(p, 'landmarks', 1); this.prog(p, 'visit', l.id); this.xp(p, 40 + p.lvl * 20); this.say(p, `Found ${l.name}.`, 'level'); }
    }
    if (p.gath && (p.gath.t -= dt) <= 0) {
      const { i } = p.gath, n = NODES[i], st = this.nodes[i], k = D.NODE_KIND[n.kind]; if (!st.up) { p.gath = null; return; }
      const l = D.skillLevelOf(s.skills[k.skill]); p.gath.t = Math.max(0.8, 1.7 - l * 0.016); p.lastAct = this.time;
      if (this.rand() < 0.62 + l * 0.008) {
        this.mat(p, k.mat + n.t, 1); this.skill(p, k.skill, D.TIER_XP[n.t - 1]); this.add(p, { wood: 'logs', mine: 'ore', fish: 'fishes' }[k.skill], 1); this.prog(p, 'gather', k.mat + n.t); p.out.push({ t: 'got', m: k.mat + n.t });
        if (n.kind !== 'pool' && this.rand() < 0.2) { st.up = false; st.back = this.time + this.roll(18, 35); p.gath = null; this.all({ t: 'node', i, up: 0 }); }
      }
    }
  }
  tickThrone() {
    const T = this.throne, on = [...this.players.values()].filter((p) => !p.dead && dist(p, THRONE) < THRONE.r), a = on.filter((p) => p.s.team === 'farm').length, b = on.length - a, w = a > b ? 'farm' : b > a ? 'corp' : '';
    if (w && w !== T.team) { if (T.push !== w) { T.push = w; T.p = 0; } T.p += 10 + 4 * Math.abs(a - b); if (T.p >= 100) { T.team = w; T.p = 0; T.push = ''; this.all({ t: 'note', k: 'epic', m: `The ${D.TEAMS[w].name} have taken the Porcelain Throne!` }); } } else if (!w) T.p = Math.max(0, T.p - 5);
    if (T.team) for (const p of on) if (p.s.team === T.team && this.time - p.lastAct < 60) { this.add(p, 'throne', 1); this.prog(p, 'throne'); if (this.tickN % 50 === 0) this.war(p, D.WAR.throne); }
  }
  tickMob(m, dt) {
    const d = m.d; if (m.dead > 0) { m.dead -= dt; if (m.dead <= 0) this.freshMob(m); return; }
    for (const k of ['stun', 'root', 'slow', 'hitCd', 'swing']) if (m[k] > 0) m[k] -= dt;
    let near = 1e9, foe = 1e9, close = null; for (const p of this.players.values()) { if (p.dead) continue; const q = dist(p, m); if (q < near) near = q; if (q < foe && p.s.team === d.side) { foe = q; close = p; } }
    if (near > 75 && !m.tgt) return; if (m.stun > 0) return;
    const v = (d.fast || 1) * 5.2 * (m.slow > 0 ? 0.5 : 1);
    const go = (x, z, sp) => { const dx = x - m.x, dz = z - m.z, q = Math.hypot(dx, dz); if (q < 0.1) return true; m.ry = Math.atan2(dx, dz); if (m.root > 0) return false; const s = Math.min(q, sp * dt), ox = m.x, oz = m.z; [m.x, m.z] = resolve(m.x + (dx / q) * s, m.z + (dz / q) * s, 0.4); if (Math.hypot(m.x - ox, m.z - oz) < s * 0.3) [m.x, m.z] = resolve(m.x + (dz / q) * s, m.z - (dx / q) * s, 0.4); return q < 0.5; };
    const reset = () => { m.tgt = null; m.home = true; m.hurtBy = null; m.by.clear(); m.first = 0; };
    if (m.home) { m.hp = Math.min(m.max, m.hp + m.max * dt * 0.4); if (go(m.hx, m.hz, 9) || Math.hypot(m.x - m.hx, m.z - m.hz) < 1.5) { m.home = false; m.hp = m.max; } return; }
    let t = m.tgt && this.players.get(m.tgt);
    if (!t && d.aggro && close && foe < d.aggro && close.lvl < d.lvl + 12 && !safeAt(close.x, close.z)) { m.tgt = close.id; t = close; }
    if (!t || t.dead) { if (m.tgt || m.by.size) return reset(); if ((m.wait -= dt) < 0) { if (go(m.wx, m.wz, 1.6) || m.wait < -6) { m.wait = this.roll(2, 8); const a = this.roll(0, 6.28); m.wx = m.hx + Math.cos(a) * 5; m.wz = m.hz + Math.sin(a) * 5; } } return; }
    if (Math.hypot(m.x - m.hx, m.z - m.hz) > (d.boss ? 30 : 26) || safeAt(t.x, t.z)) return reset();
    const reach = 1.5 + d.size * 0.8, q = dist(m, t); t.combat = Math.max(t.combat, 2);
    if (d.boss && (m.slam -= dt) <= 0) { m.slam = this.roll(6.5, 9); m.stun = 1.5; const s = { x: r2(t.x), z: r2(t.z), r: 3.4 + d.size * 0.6, t: 1.5, m, in: null }; s.in = [...this.players.values()].filter((p) => !p.dead && dist(p, s) < s.r).map((p) => p.id); this.slams.push(s); this.near(m, { t: 'fx', k: 'slam', x: s.x, z: s.z, r: s.r, s: 1.5 }); return; }
    if (q > reach) go(t.x, t.z, v); else { m.ry = Math.atan2(t.x - m.x, t.z - m.z); if (m.hitCd <= 0) { m.hitCd = 1.8; m.swing = 0.3; this.near(m, { t: 'fx', k: 'swing', id: m.id }); this.hurt(t, D.mobDmg(d) * this.roll(0.85, 1.15), m); } }
  }
  land(s) { this.near(s, { t: 'fx', k: 'boom', x: s.x, z: s.z, r: s.r }); for (const p of this.players.values()) { if (p.dead) continue; if (dist(p, s) < s.r) this.hurt(p, D.mobDmg(s.m.d) * 2.4, s.m); else if (s.in.includes(p.id) && !p.bot) { this.add(p, 'dodges', 1); p.out.push({ t: 'dmg', id: p.id, n: 0, k: 'dodge' }); } } }

  // ---- what each client is told -------------------------------------
  snapshot(p) {
    const seen = new Set(), up = []; const put = (id, a) => { seen.add(id); const k = JSON.stringify(a); if (p.known.get(id) !== k) { p.known.set(id, k); up.push(a); } };
    for (const q of this.players.values()) if (q !== p && Math.abs(q.x - p.x) < SEE && Math.abs(q.z - p.z) < SEE) put(q.id, this.pubPlayer(q));
    for (const m of this.mobs.values()) if ((!m.dead || m.dead > (m.d.boss ? 146 : 13)) && Math.abs(m.x - p.x) < SEE && Math.abs(m.z - p.z) < SEE) put(m.id, ['m', m.id, m.type, r2(m.x), r2(m.z), r2(m.ry), Math.ceil(m.hp), m.max, (m.dead ? 1 : 0) | (m.stun > 0 ? 2 : 0) | (m.root > 0 ? 4 : 0) | (m.tgt === p.id ? 8 : 0)]);
    for (const c of this.chests.values()) if (Math.abs(c.x - p.x) < SEE && Math.abs(c.z - p.z) < SEE) put(c.id, ['c', c.id, c.x, c.z]);
    const gone = []; for (const id of p.known.keys()) if (!seen.has(id)) { gone.push(id); p.known.delete(id); }
    const q = this.pubPlayer(p), T = this.throne;
    const me = { hp: Math.ceil(p.hp), max: this.maxHp(p), en: Math.round(p.en), cd: p.cd.map((c) => Math.max(0, r2(c))), sp: r2(this.speed(p)), f: q[7], sh: p.shield, g: p.gath ? p.gath.i : -1, eat: Math.max(0, Math.round(p.eatCd)), th: [T.team, T.push, Math.round(T.p)], on: this.players.size, cb: p.combo, tf: D.ROAD.map((z) => Math.round(this.turf[z])) };
    const o = { t: 's', me, up }; if (gone.length) o.gone = gone; if (p.out.length) { o.ev = p.out; p.out = []; }
    if (p.dirty) { p.dirty = false; const s = p.s; o.my = { clan: s.clan, invites: s.invites, home: s.home, name: s.name, cls: s.cls, look: s.look, team: s.team, xp: s.xp, lvl: p.lvl, skills: s.skills, gold: s.gold, mats: s.mats, gear: s.gear, eq: s.eq, story: s.story, style: s.style, gig: s.gig, eat: s.eat, seen: s.seen, atk: Math.round(this.atk(p)), def: Math.round(this.def(p)), crit: Math.round(this.crit(p) * 100), max: this.maxHp(p) }; }
    p.send(o);
  }
  pubPlayer(q) {
    const f = (q.dead ? 1 : 0) | (q.stun > 0 ? 2 : 0) | (q.root > 0 ? 4 : 0) | (q.shield > 0 ? 16 : 0) | (q.guard > 0 ? 32 : 0) | (q.haste > 0 ? 64 : 0) | (q.gath ? 128 : 0) | (q.bot ? 256 : 0) | (q.slow > 0 ? 512 : 0), s = q.s;
    return ['p', q.id, r2(q.x), r2(q.z), r2(q.ry), Math.ceil(q.hp), this.maxHp(q), f, q.lvl, s.name, s.cls, s.look, s.team, s.eq.weapon?.t || 0, s.crowns || 0, q.pstreak, s.clan?.tag || '', D.totalLvl(s)];
  }

  // ---- practice bots (solo only) -------------------------------------
  addBot(i, name, team, look, cls, lvl) {
    const s = newSave({ name, cls, look, team }), k = lvl / 10, R = (a) => Math.round(a * this.roll(0.4, 1.5)); s.xp = D.xpAt(lvl); s.gold = R(120 * lvl); s.rating = Math.round(1000 + this.roll(-120, 160) + lvl * 5);
    let t = 1; for (let q = 1; q < 5; q++) if (lvl >= D.TIER_LEVEL[q]) t = q + 1; for (const c of Object.keys(D.SLOTS)) s.eq[c] = { id: s.nextGear++, s: c, t, r: Math.floor(this.rand() * 3), u: Math.floor(this.rand() * 4) };
    for (const q in s.skills) s.skills[q] = D.skillXpAt(1 + Math.floor(this.rand() * lvl)); const kills = R(130 * k);
    Object.assign(s.stats, { played: R(9000 * k), session: R(2400), days: 1 + Math.floor(k * 4 * this.rand()), kills, bosses: R(3 * k), killStreak: R(30), bigHit: R(60 + lvl * 13), damage: kills * 300, crits: R(kills), chests: R(8 * k), quests: R(9 * k), pk: lvl > 79 ? R(6 * k) : 0, pdeaths: R(5 * k), pkStreak: 1 + Math.floor(3 * this.rand()), victims: 1 + Math.floor(4 * this.rand()), war: kills + R(200 * k), walked: R(20000 * k), jumps: R(140), deaths: R(8 * k), casts: kills * 5, earned: s.gold * 2, logs: R(60 * k), ore: R(50 * k), fishes: R(40 * k), eaten: R(20 * k), emotes: R(14), throne: lvl > 79 ? R(700) : 0, turf: R(kills / 3), perfects: R(kills * 2), chain: 3 + Math.floor(this.rand() * 14) }); for (const [m, d] of Object.entries(D.MOBS)) if (!d.boss && d.side === team && d.lvl <= lvl + 2) s.stats['k_' + m] = R(kills / 8);
    for (const [m, d] of Object.entries(D.MOBS)) if (d.boss && d.side === team && d.lvl < lvl) { s.stats['fast_' + m] = r2(this.roll(50, 140)); s.stats['k_' + m] = R(2); }
    const near = SPAWNS.filter((q) => !D.MOBS[q.type].boss && D.MOBS[q.type].side === team).sort((a, b) => Math.abs(D.MOBS[a.type].lvl - lvl) - Math.abs(D.MOBS[b.type].lvl - lvl)).slice(0, 8), h = lvl >= 90 ? { x: ARENAS[0].x + this.roll(-13, 7), z: this.roll(-12, 12) } : this.pick(near); s.x = h.x + 5; s.z = h.z; if (lvl >= 70) { s.home = lvl >= 90 ? 2 : 1; s.clan = team === 'farm' ? { id: 'b1', name: 'Corn Fed', tag: 'CORN', boss: name === 'Dusty Boots', pts: R(900), since: 1 } : { id: 'b2', name: 'Synergy Partners', tag: 'LLC', boss: name === 'Chad Merger', pts: R(900), since: 1 }; }
    const p = this.join('bot' + i, s, () => {}, true); p.home = [s.x, s.z]; p.arena = lvl >= 90; return p;
  }
  tickBot(p, dt) {
    p.lastAct = this.time; p.think = (p.think || 0) - dt; if (p.stun > 0) return; let o = this.target(p.tgt);
    if (p.think <= 0) {
      p.think = this.roll(0.8, 1.6);
      if (!this.hostile(p, o) || dist(p, o) > 40) { o = null; let b = 36; for (const q of this.players.values()) if (this.hostile(p, q) && q.lvl >= p.lvl - 6 && dist(p, q) < 18) { o = q; b = 0; } if (!o) for (const m of this.mobs.values()) { if (m.dead || m.d.boss || m.home || m.d.side !== p.s.team || m.d.lvl > p.lvl + 5 || (m.by.size && !m.by.has(p.id))) continue; const q = dist(p, m) + Math.abs(m.d.lvl - p.lvl) * 2; if (q < b) { b = q; o = m; } } p.tgt = o?.id || null; }
      if (this.rand() < 0.03) this.on.jump.call(this, p); if (this.rand() < 0.008) this.on.emote.call(this, p, { e: this.pick(D.EMOTES) });
    }
    const go = (x, z, stop) => { const dx = x - p.x, dz = z - p.z, q = Math.hypot(dx, dz); if (q < stop) return true; const s = Math.min(q, this.speed(p) * 0.92 * dt); p.ry = Math.atan2(dx, dz); const a = (p.side > 0 ? 1.2 : 0), c = Math.cos(a), n = Math.sin(a), ux = (dx * c - dz * n) / q, uz = (dx * n + dz * c) / q, ox = p.x, oz = p.z; [p.x, p.z] = resolve(p.x + ux * s, p.z + uz * s); this.add(p, 'walked', s); p.side = Math.max(0, (p.side || 0) - dt); if (s && Math.hypot(p.x - ox, p.z - oz) < s * 0.5) p.side = 1.2; return false; };
    if (!o) { const h = p.home; p.wander ||= [...h]; if (go(p.wander[0], p.wander[1], 2)) { const w = p.arena ? 9 : 16; p.wander = [h[0] + this.roll(-w, w), h[1] + this.roll(-w, w)]; } return; }
    const ab = D.CLASSES[p.s.cls].ab; if (go(o.x, o.z, ab[0].range * 0.85)) { if (p.hp < this.maxHp(p) * 0.45 && p.cd[3] <= 0) this.cast(p, 3); else if (this.clock() >= p.next && this.rand() < 0.3 + p.lvl * 0.004) { const i = p.cd[1] <= 0 && p.en > 40 ? 1 : p.cd[2] <= 0 && p.en > 60 ? 2 : 0; this.cast(p, i); } }
  }
  addBots() {
    const n = ['Gus Tractorson', 'Kyle Synergy', 'Mothball', 'Brenda', 'Hay Bale Dale', 'Paige Turner', 'Barn Dor', 'Rich Quick', 'Corn Chip', 'Velcro Val', 'Moo Moo Lou', 'Bill Ableson', 'Dusty Boots', 'Chad Merger'], cls = Object.keys(D.CLASSES), lv = [2, 4, 7, 9, 14, 18, 25, 31, 44, 52, 66, 74, 92, 97];
    n.forEach((name, i) => { const team = i % 2 ? 'corp' : 'farm', look = Object.keys(D.CHARS).filter((k) => [undefined, team].includes(D.CHARS[k].side)); this.addBot(i, name, team, look[(i * 3 + 1) % look.length], cls[i % 3], lv[i]); }); this.boards.rebuild();
  }
}
export { BOARDS };
