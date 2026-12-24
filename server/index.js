import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize, sep } from 'node:path'; import { fileURLToPath } from 'node:url';
import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto'; import { promisify } from 'node:util';
import { WebSocketServer } from 'ws'; import { World, newSave, badName, checkLook } from '../public/shared/sim.js'; import { SERVER } from '../public/shared/data.js'; import { openStore } from './store.js';

const kdf = promisify(scrypt), ROOT = fileURLToPath(new URL('../public', import.meta.url));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const sha = (t) => createHash('sha256').update(t).digest('hex');
const hash = async (p, salt = randomBytes(16).toString('hex')) => salt + ':' + (await kdf(p, salt, 32)).toString('hex');
const check = async (p, h) => timingSafeEqual(Buffer.from((await hash(p, h.split(':')[0])).split(':')[1], 'hex'), Buffer.from(h.split(':')[1], 'hex'));
const DUMMY = await hash('nobody');

export async function start({ port = process.env.PORT || 3000, store: opt, trustProxy = process.env.TRUST_PROXY === '1', max = +process.env.MAX_PLAYERS || SERVER.max } = {}) {
  if (process.env.RENDER && !process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set. Without it every character would be lost on restart, so the server will not start.');
  const store = await openStore(opt), accounts = new Map(), names = new Map(), mails = new Map(), live = new Map();
  for (const r of await store.all()) { accounts.set(r.id, r); names.set(r.name.toLowerCase(), r.id); if (r.email) mails.set(r.email, r.id); }
  const dirty = new Set(), world = new World({ clock: () => performance.now(), turf: (await store.world()).turf, touch: (id) => dirty.add(id), log: (kind, d) => { console.log(kind, JSON.stringify(d)); store.report({ ...d, at: new Date().toISOString() }).catch((e) => console.error('report', e.message)); } });
  for (const r of accounts.values()) world.boards.set(r.id, r.data); world.boards.rebuild();

  const server = http.createServer(async (q, a) => {
    try {
      const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
      if (path === '/health') { a.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); return a.end(JSON.stringify({ ok: true, game: 'svh', name: SERVER.name, max, online: live.size, players: accounts.size })); }
      if (path === '/api/board' || path === '/api/profile' || path === '/api/war' || path === '/api/clans') { // the login screen reads these before anyone signs in
        const u = new URL(q.url, 'http://x').searchParams, b = world.boards, o = path === '/api/board' ? b.page(u.get('id') || 'totalxp', '', u.get('cls') || '', u.get('team') || '', Math.max(0, Math.min(1e6, u.get('off') | 0))) : path === '/api/profile' ? b.profile(u.get('id')) : path === '/api/war' ? { ...b.war(), turf: world.turf } : { all: b.clans().slice(0, 50), mine: null };
        a.writeHead(o ? 200 : 404, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'max-age=3' }); return a.end(JSON.stringify(o));
      }
      const f = normalize(join(ROOT, path.endsWith('/') ? path + 'index.html' : path)); if (!f.startsWith(ROOT + sep)) throw 0;
      const b = await readFile(f); a.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': path.startsWith('/vendor/') ? 'public, max-age=604800' : 'no-cache', 'x-content-type-options': 'nosniff' }); a.end(b);
    } catch { a.writeHead(404); a.end('Not found'); }
  });

  // Password guessing and mass sign-ups are limited per address.
  const tries = new Map(); setInterval(() => tries.clear(), 10 * 60e3).unref();
  const limited = (k, max) => { const n = (tries.get(k) || 0) + 1; tries.set(k, n); return n > max; };
  const making = new Set(), drop = (id) => { live.delete(id); world.leave(id); if (accounts.has(id)) dirty.add(id); };

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
  wss.on('connection', (ws, req) => {
    const ip = (trustProxy && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress; let acc = null, p = null, busy = false, tokens = 60, last = Date.now(); ws.alive = true;
    const send = (m) => { if (ws.readyState !== 1) return; if (ws.bufferedAmount > 1e6) return ws.terminate(); ws.send(JSON.stringify(m)); if (m.t === 'kick') { p = null; ws.close(4001); } };
    const fail = (m) => send({ t: 'autherr', m });
    // One world, limited seats. When it is full, someone who has been idle for ten minutes gives up theirs.
    const full = (id) => { if (live.has(id) || live.size < max) return false; const z = [...world.players.values()].filter((q) => world.time - q.lastAct > 600).sort((a, b) => a.lastAct - b.lastAct)[0]; if (z) { z.send({ t: 'kick', why: 'You were idle and the server filled up. Hop back in any time.' }); drop(z.id); return false; } send({ t: 'autherr', full: true, m: `${SERVER.name} is full (${max} of ${max}). Try again in a minute.` }); return true; };
    const enter = async (r, token) => {
      if (full(r.id)) return;
      if (ws.readyState !== 1) return; acc = r; live.get(r.id)?.close(4001); live.set(r.id, ws); if (!token) { token = randomBytes(24).toString('hex'); r.tokens = [...r.tokens, sha(token)].slice(-5); await store.tokens(r.id, r.tokens); }
      if (ws.readyState !== 1) return; send({ t: 'auth', id: r.id, token: r.id + '.' + token, name: r.name }); p = world.join(r.id, r.data, send);
    };
    const auth = async (m) => {
      if (m.mode === 'token') { const [id, t] = String(m.token).split('.'), r = accounts.get(id); if (!r || !t || !r.tokens.includes(sha(t))) return send({ t: 'autherr', m: 'Please sign in again.', stale: true }); return enter(r, t); }
      if (typeof m.name !== 'string' || typeof m.pass !== 'string' || m.pass.length > 100) return fail('Enter your username and password.'); const key = m.name.trim().toLowerCase();
      if (limited('a' + ip, 40)) return fail('Too many tries. Wait ten minutes.');
      if (m.mode === 'login') { if (limited('n' + key, 15)) return fail('Too many tries. Wait ten minutes.'); const r = accounts.get(names.get(key) || mails.get(key)); /* username or email */ if (!(await check(m.pass, r?.pass || DUMMY)) || !r) return fail('That login and password do not match.'); return enter(r); }
      if (m.mode === 'register') {
        const name = m.name.trim(), bad = badName(name); if (bad) return fail(bad); if (m.pass.length < 6) return fail('Use at least 6 characters for the password.'); if (!checkLook(m)) return fail('Pick a side, a character and a fighting style.');
        const email = String(m.email || '').trim().toLowerCase(); if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail('Enter a real email address.');
        if (names.has(key) || making.has(key)) return fail('That username is taken.'); if (limited('r' + ip, 10)) return fail('Too many new characters. Wait ten minutes.'); if (mails.has(email) || making.has(email)) return fail('That email already has an account. Try signing in.');
        if (full('')) return; making.add(key); making.add(email); try { const r = { id: randomUUID().slice(0, 13).replace('-', ''), name, email, pass: await hash(m.pass), tokens: [], data: newSave({ ...m, name }) }; await store.create(r); accounts.set(r.id, r); names.set(key, r.id); mails.set(email, r.id); await enter(r); } finally { making.delete(key); making.delete(email); }
      }
    };
    ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {});
    ws.on('message', async (raw) => {
      const now = Date.now(); tokens = Math.min(60, tokens + ((now - last) / 1000) * 35); last = now; if (--tokens < 0) return; let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
      if (m.t === 'ping') return send({ t: 'pong', n: m.n });
      if (p) {
        if (m.t === 'delete') { if (busy) return; busy = true; try { if (limited('d' + acc.id, 8) || typeof m.pass !== 'string' || m.pass.length > 100 || !(await check(m.pass, acc.pass))) return send({ t: 'note', m: 'Wrong password. Nothing was deleted.' }); const id = acc.id; world.unclan(id); world.leave(id); p = null; accounts.delete(id); names.delete(acc.name.toLowerCase()); if (acc.email) mails.delete(acc.email); dirty.delete(id); world.boards.remove(id); await store.remove(id); send({ t: 'deleted' }); ws.close(); } catch (e) { console.error('delete', e); } finally { busy = false; } return; }
        try { world.handle(p, m); } catch (e) { console.error('handle', m.t, e); } return;
      }
      if (m.t === 'auth' && !busy && !acc) { busy = true; try { await auth(m); } catch (e) { console.error('auth', e); fail('Something went wrong. Try again.'); } finally { busy = false; } }
    });
    ws.on('close', () => { if (acc && live.get(acc.id) === ws) drop(acc.id); });
  });

  let due = performance.now(); const clock = setInterval(() => { let n = 0; while (performance.now() >= due && n++ < 5) { due += 100; try { world.tick(); } catch (e) { console.error('tick', e); } } if (n >= 5) due = performance.now(); }, 20);
  const beat = setInterval(() => { for (const c of wss.clients) { if (!c.alive) { c.terminate(); continue; } c.alive = false; c.ping(); } }, 25e3);
  let saving = Promise.resolve();
  const save = () => (saving = saving.then(async () => { for (const q of world.players.values()) { world.stow(q); dirty.add(q.id); } if (world.turfDirty) { world.turfDirty = false; await store.saveWorld({ turf: world.turf }).catch((e) => { world.turfDirty = true; console.error('save failed, will retry', e.message); }); } const ids = [...dirty].filter((i) => accounts.has(i)); dirty.clear(); if (!ids.length) return; try { await store.save(ids.map((id) => ({ id, data: accounts.get(id).data }))); } catch (e) { ids.forEach((i) => dirty.add(i)); console.error('save failed, will retry', e.message); } }));
  const saver = setInterval(save, 20e3);
  await new Promise((r) => server.listen(port, r)); console.log(`Stuck In the Midwest on http://localhost:${server.address().port} (${store.kind} storage, ${accounts.size} characters)`);
  return { world, port: server.address().port, stop: async () => { clearInterval(clock); clearInterval(beat); clearInterval(saver); await save(); for (const c of wss.clients) c.terminate(); server.close(); await store.close(); } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const s = await start(); for (const k of ['SIGTERM', 'SIGINT']) process.on(k, async () => { await s.stop(); process.exit(0); }); }
