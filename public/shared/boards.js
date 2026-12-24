// All-time leaderboards. Every board is one row here; add a row and it exists everywhere:
// on the server, in renown scoring, in profiles and in the UI.
import { MOBS, BOSSES, SKILLS, levelOf, skillLevelOf, gearPower, clanLevel, totalXp, totalLvl } from './data.js';

export const CATS = { renown: 'Main', time: 'Time', monsters: 'Monsters', pvp: 'Player kills', skills: 'Skills', wealth: 'Quests and wealth', little: 'Little things' };
const st = (k) => (s) => s.stats[k] || 0;
const totalLevel = (s) => levelOf(s.xp) + Object.keys(SKILLS).reduce((a, k) => a + skillLevelOf(s.skills[k]), 0);
const B = (cat, id, name, fmt = 'n', o = {}) => ({ id, cat, name, fmt, val: st(id), w: 1, ...o });

export const BOARDS = [
  { id: 'totalxp', cat: 'renown', name: 'Total XP', fmt: 'xp', w: 5, val: totalXp, lvl: totalLvl, note: 'Everything you have ever earned: combat plus all five skills. This is the big one.' },
  { id: 'renown', cat: 'renown', name: 'Renown', fmt: 'n', w: 0, val: (s) => s.renown || 0, note: 'Points for your rank on every other board. First place pays the most.' },
  { id: 'crowns', cat: 'renown', name: 'Crowns held', fmt: 'n', w: 0, val: (s) => s.crowns || 0, note: 'How many boards you lead right now.' },
  B('renown', 'war', 'War points', 'n', { w: 3, note: 'What you have earned for your side: player kills, bosses, quests, the Throne.' }),
  { id: 'total', cat: 'renown', name: 'Total level', fmt: 'n', w: 3, val: totalLevel, tie: totalXp, note: 'Combat level plus all five skills. Ties go to total experience.' },
  { id: 'gearscore', cat: 'renown', name: 'Gear score', fmt: 'n', w: 2, val: (s) => Math.round(['weapon', 'armor', 'charm'].reduce((a, k) => a + gearPower(s.eq[k]) * (k === 'charm' ? 4 : 1), 0) * 10) },

  B('renown', 'turf', 'Turf taken', 'n', { w: 3, val: (s) => Math.floor(s.stats.turf || 0), note: 'How far you have pushed the map toward your side, one monster at a time.' }),

  B('time', 'played', 'Time played', 'time', { w: 2, note: 'Only counts while you are active. Standing idle for a minute stops the clock.' }),
  B('time', 'session', 'Longest session', 'time'),
  B('time', 'days', 'Days played', 'n', { note: 'Different calendar days you logged in.' }),
  B('time', 'dayStreak', 'Longest daily streak', 'days'),
  B('time', 'fighting', 'Time in combat', 'time'),
  B('time', 'inMarch', 'Time in the arenas', 'time', { w: 2 }),

  B('monsters', 'kills', 'Monsters slain', 'n', { w: 3 }),
  B('monsters', 'bosses', 'Bosses slain', 'n', { w: 3 }),
  B('monsters', 'killStreak', 'Most kills without dying', 'n', { w: 2 }),
  B('monsters', 'bigHit', 'Biggest single hit', 'n', { w: 2 }),
  B('monsters', 'damage', 'Damage dealt', 'n', { w: 2 }),
  B('monsters', 'crits', 'Critical hits'),
  B('monsters', 'above', 'Kills above your level', 'n', { note: 'Monsters at least three levels higher than you.' }),
  B('monsters', 'perfects', 'Perfectly timed attacks', 'n', { w: 2 }), B('monsters', 'chain', 'Longest perfect chain', 'n', { w: 3, note: 'Attacks in a row, each pressed right on the beat.' }),
  B('monsters', 'dodges', 'Boss slams dodged'),
  B('monsters', 'soaked', 'Damage taken'),
  ...BOSSES.map((b) => B('monsters', 'fast_' + b, 'Fastest ' + MOBS[b].name, 'secs', { low: true, w: 2, note: 'First hit to last breath. Lower is better.' })),
  ...Object.keys(MOBS).map((m) => B('monsters', 'k_' + m, MOBS[m].name + (MOBS[m].boss ? ' kills' : ' slain'), 'n', { w: 0.5 })),

  B('pvp', 'pk', 'Player kills', 'n', { w: 4, note: 'Repeat kills on the same player stop counting after two in 30 minutes.' }),
  { id: 'rating', cat: 'pvp', name: 'Duel rating', fmt: 'n', w: 4, val: (s) => (s.stats.pk || s.stats.pdeaths ? Math.round(s.rating) : 0), note: 'Beating stronger players is worth more. Losing costs you.' },
  B('pvp', 'peak', 'Highest rating ever', 'n', { w: 2 }),
  B('pvp', 'pkStreak', 'Best player kill streak', 'n', { w: 3 }),
  B('pvp', 'victims', 'Different players beaten', 'n', { w: 2 }),
  { id: 'kd', cat: 'pvp', name: 'Kill to death ratio', fmt: 'ratio', w: 2, val: (s) => ((s.stats.pk || 0) >= 10 ? Math.round(((s.stats.pk || 0) / Math.max(1, s.stats.pdeaths || 0)) * 100) / 100 : 0), note: 'Needs 10 player kills to qualify.' },
  B('pvp', 'throne', 'Time on the Porcelain Throne', 'time', { w: 3, note: 'Seconds spent holding the Throne for your side.' }),
  B('pvp', 'pdmg', 'Damage to players'),
  B('pvp', 'ended', 'Streaks ended', 'n', { note: 'Killing a player on a streak of three or more.' }),
  B('pvp', 'plunder', 'Gold taken from players', 'gold', { w: 2 }),
  B('pvp', 'bigPlunder', 'Biggest single plunder', 'gold'),

  ...Object.keys(SKILLS).map((k) => ({ id: 'x_' + k, cat: 'skills', name: SKILLS[k].name, fmt: 'xp', w: 2, val: (s) => s.skills[k], lvl: (s) => skillLevelOf(s.skills[k]) })),
  { id: 'x_combat', cat: 'skills', name: 'Combat', fmt: 'xp', w: 2, val: (s) => s.xp, lvl: (s) => levelOf(s.xp) },
  B('skills', 'logs', 'Logs chopped'), B('skills', 'ore', 'Ore mined'), B('skills', 'fishes', 'Fish caught'),
  B('skills', 'crafted', 'Gear forged'), B('skills', 'cooked', 'Meals cooked'),
  B('skills', 'legends', 'Legendary items found', 'n', { w: 2 }), B('skills', 'bestUp', 'Highest upgrade', 'plus'),

  { id: 'gold', cat: 'wealth', name: 'Richest right now', fmt: 'gold', w: 2, val: (s) => s.gold },
  B('wealth', 'earned', 'Gold earned', 'gold', { w: 2 }), B('wealth', 'spent', 'Gold spent', 'gold'),
  { id: 'home', cat: 'wealth', name: 'Best address', fmt: 'home', w: 2, val: (s) => s.home || 0, note: 'The fanciest home in the Big City.' }, B('wealth', 'sold', 'Items sold'), B('wealth', 'chests', 'Chests opened', 'n', { w: 2 }), B('wealth', 'quests', 'Quests finished', 'n', { w: 2 }), B('wealth', 'chapters', 'Story chapters', 'n', { w: 2 }), B('wealth', 'styles', 'Style challenges', 'n', { w: 2 }),

  B('little', 'walked', 'Distance travelled', 'dist'), B('little', 'jumps', 'Jumps'), B('little', 'eaten', 'Meals eaten'),
  B('little', 'landmarks', 'Landmarks found', 'n', { w: 2 }), B('little', 'casts', 'Abilities used'), B('little', 'healed', 'Health restored'),
  B('little', 'emotes', 'Emotes used', 'n', { w: 0.5 }), B('little', 'chats', 'Things said', 'n', { w: 0.5 }), B('little', 'deaths', 'Most deaths', 'n', { w: 0, note: 'Fame of a kind. Worth no renown.' }),
];
export const BOARD = Object.fromEntries(BOARDS.map((b) => [b.id, b]));

/** Keeps every board ranked. Work is spread out: `step` re-sorts a couple of boards at a time. */
export class Boards {
  constructor() { this.all = new Map(); this.rank = {}; this.i = 0; this.ready = false; this.onCrown = null; for (const b of BOARDS) this.rank[b.id] = { rows: [], pos: new Map() }; }
  set(id, save) { this.all.set(id, save); }
  remove(id) { this.all.delete(id); for (const b of BOARDS) this.sort(b); }
  sort(b) {
    const rows = [];
    for (const [id, s] of this.all) { const v = b.val(s); if (v > 0) rows.push({ id, v, e: b.tie ? -b.tie(s) : s.at?.[b.id] || 0 }); }
    rows.sort((p, q) => (b.low ? p.v - q.v : q.v - p.v) || p.e - q.e || (p.id < q.id ? -1 : 1)); // ties: whoever got there first
    const old = this.rank[b.id].rows[0]?.id, pos = new Map(); rows.forEach((r, i) => pos.set(r.id, i + 1));
    this.rank[b.id] = { rows, pos };
    if (this.ready && old && rows[0] && rows[0].id !== old && b.w >= 1) this.onCrown?.(b, rows[0], old);
  }
  score() {
    for (const [id, s] of this.all) {
      let r = 0, c = 0;
      for (const b of BOARDS) { if (!b.w) continue; const p = this.rank[b.id].pos.get(id); if (!p) continue; r += (b.w * 100) / Math.sqrt(p); if (p === 1) c++; }
      s.renown = Math.round(r); s.crowns = c;
    }
  }
  step(n = 2) { while (n--) { this.sort(BOARDS[this.i]); this.i = (this.i + 1) % BOARDS.length; if (!this.i) { this.score(); } } }
  rebuild() { this.ready = false; for (const b of BOARDS) this.sort(b); this.score(); this.sort(BOARD.renown); this.sort(BOARD.crowns); this.ready = true; }
  row(b, r, i) { const s = this.all.get(r.id); return { rank: i + 1, id: r.id, name: s.name, cls: s.cls, team: s.team, look: s.look, tag: s.clan?.tag || '', v: r.v, lvl: b.lvl ? b.lvl(s) : levelOf(s.xp) }; }
  page(bid, me, cls, team, off = 0, size = 50) {
    const b = Object.hasOwn(BOARD, bid) && BOARD[bid]; if (!b) return null;
    let rows = this.rank[bid].rows.filter((r) => this.all.has(r.id));
    if (cls) rows = rows.filter((r) => this.all.get(r.id).cls === cls);
    if (team) rows = rows.filter((r) => this.all.get(r.id).team === team);
    const i = rows.findIndex((r) => r.id === me);
    return { id: bid, cls: cls || '', team: team || '', off, total: rows.length, rows: rows.slice(off, off + size).map((r, k) => this.row(b, r, off + k)), me: i < 0 ? null : this.row(b, rows[i], i), next: i > 0 ? this.row(b, rows[i - 1], i - 1) : null, prev: i >= 0 && rows[i + 1] ? this.row(b, rows[i + 1], i + 1) : null };
  }
  /** Side against side, summed over every player who ever joined. */
  war() {
    const keys = ['war', 'turf', 'pk', 'throne', 'bosses', 'kills', 'quests', 'chests', 'played', 'earned', 'walked', 'crafted', 'deaths'], t = { farm: { n: 0 }, corp: { n: 0 } };
    for (const k of keys) t.farm[k] = t.corp[k] = 0;
    for (const s of this.all.values()) { const o = t[s.team]; if (!o) continue; o.n++; for (const k of keys) o[k] += s.stats[k] || 0; }
    return { keys, ...t };
  }
  /** Clans live in their members' saves, so this is just a count. */
  clans() { const m = new Map(); for (const s of this.all.values()) { if (!s.clan) continue; let c = m.get(s.clan.id); if (!c) m.set(s.clan.id, (c = { id: s.clan.id, name: s.clan.name, tag: s.clan.tag, n: 0, xp: 0, pts: 0, pk: 0, lead: '', team: { farm: 0, corp: 0 } })); c.n++; c.xp += totalXp(s); c.pts += s.clan.pts || 0; c.pk += s.stats.pk || 0; c.team[s.team]++; if (s.clan.boss) c.lead = s.name; } return [...m.values()].map((c) => ({ ...c, lvl: clanLevel(c.pts) })).sort((a, b) => b.xp - a.xp); }
  /** One player on every board, with the leader and the player just ahead. */
  profile(pid) {
    const s = this.all.get(pid); if (!s) return null;
    return { id: pid, name: s.name, cls: s.cls, team: s.team, look: s.look, tag: s.clan?.tag || '', home: s.home || 0, tl: totalLvl(s), xp: totalXp(s), lvl: levelOf(s.xp), renown: s.renown || 0, crowns: s.crowns || 0, boards: BOARDS.map((b) => {
      const { rows, pos } = this.rank[b.id], p = pos.get(pid) || 0, top = rows[0] && this.all.get(rows[0].id), nx = p > 1 ? rows[p - 2] : null;
      return [b.id, p, rows.length, p ? rows[p - 1].v : 0, top ? top.name : '', rows[0]?.v || 0, nx ? this.all.get(nx.id)?.name || '' : '', nx ? nx.v : 0];
    }) };
  }
}
export function fmt(v, f) {
  if (f === 'time') { const h = Math.floor(v / 3600), m = Math.floor((v % 3600) / 60); return h ? `${h.toLocaleString('en-US')}h ${m}m` : m ? `${m}m ${Math.floor(v % 60)}s` : `${Math.floor(v)}s`; }
  if (f === 'secs') return v >= 60 ? `${Math.floor(v / 60)}m ${(v % 60).toFixed(1)}s` : v.toFixed(1) + 's';
  if (f === 'dist') return v >= 1000 ? (v / 1000).toFixed(1) + ' km' : Math.round(v) + ' m';
  if (f === 'ratio') return v.toFixed(2);
  if (f === 'home') return 'Tier ' + v;
  if (f === 'plus') return '+' + v;
  if (f === 'days') return v + (v === 1 ? ' day' : ' days');
  return Math.floor(v).toLocaleString('en-US') + (f === 'gold' ? ' g' : f === 'xp' ? ' xp' : '');
}
