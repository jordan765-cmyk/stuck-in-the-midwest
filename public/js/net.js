import { World, newSave } from '../shared/sim.js';
const KEY = 'svh.solo.v2', TOK = 'svh.token';
export const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode */ } } };
export const base = () => (window.GAME_SERVER || location.origin).replace(/\/$/, '');
export async function probe() { try { const c = new AbortController(); setTimeout(() => c.abort(), 6000); const r = await fetch(base() + '/health', { signal: c.signal }); const j = await r.json(); return j.game === 'svh' ? j : null; } catch { return null; } }
export const token = () => ls.get(TOK); export const setToken = (t) => ls.set(TOK, t);

/** Online: a socket to the game server. */
export class Online {
  constructor(on) { this.on = on; this.shut = false; }
  open(first) { return new Promise((ok, no) => { const ws = (this.ws = new WebSocket(base().replace(/^http/, 'ws') + '/ws')); let up = false; ws.onopen = () => { up = true; this.send(first); ok(); }; ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'auth') setToken(m.token); this.on(m); }; ws.onclose = (e) => { if (!up) no(new Error('offline')); else if (!this.shut) this.on({ t: 'closed', code: e.code }); }; }); }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  close() { this.shut = true; this.ws?.close(); }
}
/** Solo practice: the same World class, running right here, filled with bots. */
export class Solo {
  constructor(on) { this.on = on; }
  static saved() { try { const s = JSON.parse(ls.get(KEY)); return s?.v === 2 ? s : null; } catch { return null; } }
  /** The same bots every time, so the practice leaderboards hold still. */
  static world() { let seed = +ls.get('svh.seed'); if (!seed) ls.set('svh.seed', (seed = 1 + Math.floor(Math.random() * 1e9))); const w = new World({ seed, clock: () => performance.now() }); w.addBots(); return w; }
  open(o) { this.w = Solo.world(); this.s = (!o?.fresh && Solo.saved()) || newSave(o); this.p = this.w.join('you', this.s, (m) => this.on(JSON.parse(JSON.stringify(m)))); this.w.boards.rebuild(); this.due = performance.now(); this.iv = setInterval(() => { let n = 0; while (performance.now() >= this.due && n++ < 5) { this.due += 100; this.w.tick(); } if (n >= 5) this.due = performance.now(); }, 25); this.sv = setInterval(() => this.save(), 4000); this.h = () => this.save(); addEventListener('pagehide', this.h); }
  save() { this.w.stow(this.p); ls.set(KEY, JSON.stringify(this.s)); }
  send(m) { if (m.t === 'delete') { this.close(); ls.set(KEY, null); this.on({ t: 'deleted' }); } else this.w.handle(this.p, JSON.parse(JSON.stringify(m))); }
  close() { clearInterval(this.iv); clearInterval(this.sv); removeEventListener('pagehide', this.h); this.save(); }
}
/** Leaderboards for people who have not signed in yet: from the server, or from the practice bots. */
let guestW; export async function guest(m, online) {
  if (online) { const q = m.t === 'board' ? `board?id=${m.id}&cls=${m.cls || ''}&team=${m.team || ''}&off=${m.off || 0}` : m.t === 'profile' ? `profile?id=${encodeURIComponent(m.id || '')}` : m.t === 'war' ? 'war' : m.t === 'clan' ? 'clans' : ''; if (!q) return null; try { const r = await fetch(base() + '/api/' + q); return r.ok ? { t: m.t, ...(await r.json()) } : null; } catch { return null; } }
  if (!guestW) { guestW = Solo.world(); const s = Solo.saved(); if (s) guestW.boards.set('you', s); guestW.boards.rebuild(); } const b = guestW.boards, o = m.t === 'board' ? b.page(m.id, Solo.saved() ? 'you' : '', m.cls, m.team, m.off || 0) : m.t === 'profile' ? b.profile(m.id || 'you') : m.t === 'war' ? { ...b.war(), turf: guestW.turf } : m.t === 'clan' ? { all: b.clans(), mine: null } : null; return o && { t: m.t, ...o };
}
export const forgetGuest = () => { guestW = null; };
