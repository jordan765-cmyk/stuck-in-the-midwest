import test from 'node:test'; import assert from 'node:assert/strict';
import { World, newSave, badName, isRude, checkLook } from '../public/shared/sim.js'; import { MOBS, CLASSES, xpAt } from '../public/shared/data.js'; import { BOARDS } from '../public/shared/boards.js'; import { SPAWNS, resolve } from '../public/shared/world.js';
const mk = (w, id, o = {}) => { const box = []; const p = w.join(id, newSave({ name: id, cls: 'bruiser', look: 'emoguy', team: 'farm', ...o }), (m) => box.push(m)); p.box = box; return p; };
const run = (w, s) => { for (let i = 0; i < s * 10; i++) w.tick(); };

test('a new player can kill the first monster, gets credit, and tops boards', () => {
  const w = new World({ seed: 1 }), p = mk(w, 'Ann'); const m = [...w.mobs.values()].find((m) => m.type === 'mudling'); p.x = m.x + 1; p.z = m.z;
  for (let i = 0; i < 300 && !m.dead; i++) { w.handle(p, { t: 'cast', i: 0, id: m.id }); w.tick(); }
  assert.ok(m.dead); assert.equal(p.s.stats.kills, 1); assert.equal(p.s.story.have[0], 1); assert.ok(p.s.xp > 0);
  w.boards.rebuild(); assert.equal(w.boards.profile('Ann').boards.find((b) => b[0] === 'kills')[1], 1); assert.ok(p.s.renown > 0);
});
test('speed hacks and walking through walls are refused', () => {
  const w = new World({ seed: 1 }), p = mk(w, 'Ann'); const x = p.x; w.handle(p, { t: 'mv', x: x + 60, z: p.z, r: 0 }); assert.equal(p.x, x); assert.ok(p.box.some((m) => m.t === 'pos'));
  w.handle(p, { t: 'mv', x: NaN, z: 0, r: 0 }); assert.equal(p.x, x); w.handle(p, { t: 'mv', x: -296, z: 0, r: 0 }); assert.notEqual(p.x, -296);
  let far = 0; for (let i = 0; i < 100; i++) { const z0 = p.z; w.handle(p, { t: 'mv', x: p.x, z: p.z + 1.2, r: 0 }); far += Math.abs(p.z - z0); w.tick(); } assert.ok(far <= 7 * 10 * 1.12 + 10, 'moved ' + far);
});
test('pvp: only the other side, only in the zone, and farming stops counting', () => {
  const w = new World({ seed: 2 }), a = mk(w, 'Ann'), b = mk(w, 'Bob', { team: 'corp' }), c = mk(w, 'Cat'); for (const m of w.mobs.values()) m.dead = 9999;
  const fight = (t, x, z) => { a.x = x; a.z = z; t.x = x + 1; t.z = z; t.hp = 5; a.cd = [0, 0, 0, 0]; a.next = -1e9; w.handle(a, { t: 'cast', i: 0, id: t.id }); };
  fight(b, -280, 0); assert.ok(!b.dead); fight(b, 250, 0); assert.ok(!b.dead, 'city streets are safe'); fight(c, 288, 5); assert.ok(!c.dead, 'team mates are safe');
  b.s.gold = 1000; fight(b, 288, 5); assert.ok(b.dead); assert.equal(a.s.stats.pk, 1); assert.equal(b.s.gold, 900); assert.equal(a.s.stats.plunder, 100); assert.ok(a.s.rating > 1000 && b.s.rating < 1000);
  for (let i = 0; i < 4; i++) { run(w, 6); fight(b, 288, 5); } assert.equal(a.s.stats.pk, 2); assert.equal(b.s.stats.pdeaths, 5);
});
test('idle time is not playtime', () => { const w = new World({ seed: 3 }), p = mk(w, 'Ann'); run(w, 200); assert.ok(p.s.stats.played <= 61); });
test('ties go to whoever got there first; low boards rank low', () => {
  const w = new World({ seed: 4 }), a = mk(w, 'Ann'), b = mk(w, 'Bob'); a.s.stats.jumps = b.s.stats.jumps = 5; a.s.at.jumps = 200; b.s.at.jumps = 100; a.s.stats.fast_drake = 30; b.s.stats.fast_drake = 40; w.boards.rebuild();
  assert.equal(w.boards.page('jumps', 'Ann').rows[0].id, 'Bob'); assert.equal(w.boards.page('fast_drake', 'Bob').rows[0].id, 'Ann');
});
test('taking first place is announced', () => { const w = new World({ seed: 5 }), a = mk(w, 'Ann'), b = mk(w, 'Bob'); a.s.stats.jumps = 5; b.s.stats.jumps = 2; w.boards.rebuild(); b.s.stats.jumps = 9; run(w, 20); assert.ok(a.box.some((m) => m.t === 'crown' && m.board === 'jumps' && m.name === 'Bob')); });
test('bosses can be beaten and their slams dodged', () => {
  const w = new World({ seed: 6 }), p = mk(w, 'Ann'); p.s.xp = 7e5; p.lvl = 55; p.s.eq.weapon = { id: 9, s: 'weapon', t: 2, r: 1, u: 0 }; p.s.eq.armor = { id: 8, s: 'armor', t: 2, r: 1, u: 0 }; p.hp = w.maxHp(p); const m = [...w.mobs.values()].find((m) => m.type === 'antlerjaw'); p.x = m.x + 2; p.z = m.z;
  for (let i = 0; i < 3000 && !m.dead; i++) { const s = w.slams[0]; if (s) { p.x = s.x + s.r + 1; } else { p.x = m.x + 2; p.z = m.z; } for (const k of [3, 1, 2, 0]) w.handle(p, { t: 'cast', i: k, id: m.id }); w.tick(); }
  assert.equal(p.s.stats.bosses, 1); assert.ok(p.s.stats.fast_antlerjaw > 5); assert.ok(p.s.stats.dodges > 0); assert.ok(p.s.gear.length);
});
test('junk messages never throw', () => {
  const w = new World({ seed: 7 }), p = mk(w, 'Ann'); const junk = [null, 1, 'x', [], {}, { id: '__proto__' }, -1, 1e99, true, NaN];
  for (const t of [...Object.keys(w.on), 'constructor', '__proto__', 'zzz']) for (const a of junk) for (const b of junk) w.handle(p, { t, id: a, i: a, tier: b, slot: a, mat: b, ids: a, n: b, x: a, z: b, r: a, m: a, e: b, cls: a, team: b, off: b, eat: a });
  p.x = -285; p.z = -5; for (const a of junk) w.handle(p, { t: 'sell', mat: a, ids: [a] }); run(w, 5); assert.ok(p.s.gold >= 0);
});
test('names and chat are filtered', () => { assert.ok(badName('a')); assert.ok(badName('<b>x</b>')); assert.ok(badName('5h1t')); assert.equal(badName('Moist Kevin'), null); assert.ok(isRude('f u c k')); });
test('20 minutes of bots: no crash, no NaN, everyone still in bounds', () => {
  const w = new World({ seed: 8 }); w.addBots(); mk(w, 'Ann'); const k0 = [...w.players.values()].reduce((a, p) => a + (p.s.stats.kills || 0), 0); run(w, 1200);
  for (const p of w.players.values()) { assert.ok(!/null|NaN/.test(JSON.stringify([p.s.stats, p.s.at, p.x, p.z, p.hp, p.s.xp, p.s.rating]))); assert.ok(Math.abs(p.x) < 336); }
  const k1 = [...w.players.values()].reduce((a, p) => a + (p.s.stats.kills || 0), 0); console.log('   bot kills in 20 min:', k1 - k0); assert.ok(k1 - k0 > 200);
});
test('balance: every class can solo same-level monsters', () => {
  for (const cls of Object.keys(CLASSES)) for (const [type, d] of Object.entries(MOBS)) { if (d.boss) continue; const w = new World({ seed: 9 }); const p = w.addBot(0, 'B', d.side, 'emoguy', cls, d.lvl); for (const m of w.mobs.values()) if (m.type !== type) m.dead = 9999; const m = [...w.mobs.values()].find((m) => m.type === type); p.x = m.x + 4; p.z = m.z; p.tgt = m.id; let t = 0; while (!m.dead && !p.dead && t < 1200) { w.tick(); t++; } assert.ok(m.dead, `${cls} lost to ${type}`); assert.ok(t > 4 && t < 500, `${cls} v ${type} took ${t / 10}s`); }
});
test('auto-walk finds a way from town to every bounty target', async () => {
  const { findPath } = await import('../public/shared/world.js'); let worst = 0;
  for (const s of SPAWNS.filter((_, i) => i % 7 === 0)) { const t0 = performance.now(); let x = -294, z = 9, i = 0, n = 0; const p = findPath(x, z, s.x, s.z); worst = Math.max(worst, performance.now() - t0); while (i < p.length && n++ < 12000) { const dx = p[i].x - x, dz = p[i].z - z, d = Math.hypot(dx, dz); if (d < 0.7) { i++; continue; } [x, z] = resolve(x + (dx / d) * 0.12, z + (dz / d) * 0.12); } assert.ok(Math.hypot(x - s.x, z - s.z) < 2.5, `stuck on the way to ${s.type}`); }
  console.log('   slowest path ms:', worst.toFixed(1));
});
test('every character story can be finished and pays out; style challenges and gigs too', async () => {
  const Q = await import('../public/shared/quests.js'), { CHARS } = await import('../public/shared/data.js'), W = await import('../public/shared/world.js');
  for (const look of Object.keys(CHARS)) for (const team of ['farm', 'corp']) { if (CHARS[look].side && CHARS[look].side !== team) continue;
    const w = new World({ seed: 11 }), p = mk(w, 'Ann', { look, team }); assert.equal(Q.storyOf(p.s).ch.length, 9); w.handle(p, { t: 'claim', k: 'story' }); assert.equal(p.s.story.i, 0, 'no free claims');
    for (let c = 0; c < 9; c++) { const t = Q.storyTask(p.s); if (Q.locked(t, p.lvl)) { const l = p.lvl; w.prog(p, t.goals[0].k, t.goals[0].w, 99); assert.ok(!p.s.story.have.length, `locked at ${l}`); while (p.lvl < t.lvl) w.xp(p, 20000); } for (const g of t.goals) { assert.ok(Q.goalText(g)); if (g.k === 'kill') { assert.ok(SPAWNS.some((s) => s.type === g.w)); assert.equal(MOBS[g.w].side, team); assert.ok(MOBS[g.w].lvl <= t.lvl + 11, `${look} ${team} ${c}`); } if (g.k === 'visit') assert.ok(W.LANDMARKS.some((l) => l.id === g.w)); w.prog(p, g.k, g.w, g.n); } const xp = p.s.xp; w.handle(p, { t: 'claim', k: 'story', gear: c % 2 === 0 }); assert.ok(p.s.xp > xp); assert.equal(p.s.story.i, c + 1); }
    assert.equal(Q.storyTask(p.s), null); assert.equal(p.s.stats.chapters, 9); assert.equal(p.s.gear.length, 5);
  }
  const w = new World({ seed: 12 }), p = mk(w, 'Bo'); w.handle(p, { t: 'gigs' }); w.handle(p, { t: 'take', i: 0 }); const g = p.s.gig.goals[0]; w.prog(p, g.k, g.w, g.n); w.handle(p, { t: 'claim', k: 'gig' }); assert.equal(p.s.gig, null); assert.equal(p.s.stats.quests, 1);
});
test('style challenges count from real fighting', () => {
  for (const [cls, k] of [['bruiser', 0], ['slinger', 1], ['hexer', 0]]) { const w = new World({ seed: 13 }), p = mk(w, 'Ann', { cls }); p.s.style.n = k; const m = [...w.mobs.values()].find((m) => m.type === 'golem'); for (let i = 0; i < 1200 && !p.s.style.have[0]; i++) { p.hp = 100; p.dead = 0; p.x = m.x + 2; p.z = m.z; w.handle(p, { t: 'cast', i: 1, id: m.id }); w.handle(p, { t: 'cast', i: 0, id: m.id }); w.tick(); } assert.ok(p.s.style.have[0] >= 1, cls); }
});
test('clans: found, invite, join, fight by clan, leader leaves', () => {
  const touched = [], w = new World({ seed: 14, touch: (id) => touched.push(id) }), a = mk(w, 'Ann'), b = mk(w, 'Bob'), c = mk(w, 'Cat', { team: 'corp' }); a.s.gold = 5000; w.handle(a, { t: 'clannew', name: 'Corn Kings', tag: 'corn' }); assert.equal(a.s.clan, null, 'only at City Hall'); a.x = 247; a.z = 9; w.handle(a, { t: 'clannew', name: 'Corn Kings', tag: 'corn' }); assert.equal(a.s.clan.tag, 'CORN'); assert.equal(a.s.gold, 4000);
  w.handle(b, { t: 'clanjoin', id: a.s.clan.id }); assert.equal(b.s.clan, null, 'needs an invite'); w.handle(a, { t: 'claninv', name: 'bob' }); w.handle(b, { t: 'clanjoin', id: a.s.clan.id }); assert.equal(b.s.clan.tag, 'CORN'); w.war(b, 600); assert.equal(w.boards.clans()[0].n, 2); assert.equal(w.boards.clans()[0].lvl, 3);
  const at = (p, x, z) => { p.x = x; p.z = z; }; at(a, 262, -66); at(b, 263, -66); at(c, 262, -65); assert.ok(!w.hostile(a, b)); assert.ok(!w.hostile(a, c), 'no clan, no clan fight'); at(a, 262, 66); at(b, 263, 66); assert.ok(w.hostile(a, b), 'pit is everyone');
  w.leave('Bob'); w.handle(a, { t: 'clanleave' }); assert.ok(w.boards.all.get('Bob').clan.boss, 'next in line leads'); assert.ok(touched.includes('Bob'), 'offline change is saved');
});
test('bus and homes', () => { const w = new World({ seed: 15 }), p = mk(w, 'Ann'); p.s.gold = 9000; p.x = -281; p.z = 3; w.handle(p, { t: 'bus', to: 'city' }); assert.ok(p.x < 0, 'not discovered yet'); p.s.seen.s_city = 1; w.handle(p, { t: 'bus', to: 'city' }); assert.equal(p.x, 244); p.x = 255; p.z = 8; w.handle(p, { t: 'home' }); assert.equal(p.s.home, 1); w.handle(p, { t: 'home' }); assert.equal(p.s.home, 1, 'level gate'); p.x = 0; w.handle(p, { t: 'bus', to: 'home' }); assert.equal(p.x, 244); });
test('rhythm: on the beat chains and speeds up, mashing and holding do not', () => {
  let now = 0; const go = (gap, hold) => { const w = new World({ seed: 16, clock: () => now }), p = mk(w, 'Ann'), m = [...w.mobs.values()].find((m) => m.type === 'golem'); let hits = 0, dmg = 0; m.max = m.hp = 1e9; const end = now + 20000; let nextTick = now, press = now; while (now < end) { if (now >= press) { p.hp = 999; p.dead = 0; p.x = m.x + 2; p.z = m.z; const h = m.hp, was = p.next; w.handle(p, { t: 'cast', i: 0, id: m.id, h: hold ? 1 : 0 }); if (p.next !== was) hits++; dmg += h - m.hp; press = gap === 'beat' ? p.next + 40 : now + gap; } if (now >= nextTick) { w.tick(); nextTick += 100; } now += 10; } return { hits, dmg, combo: p.combo, chain: p.s.stats.chain || 0 }; };
  const beat = go('beat'), mash = go(90), hold = go(50, true); console.log('   rhythm', JSON.stringify({ beat, mash, hold })); assert.equal(beat.combo, 5); assert.ok(beat.chain > 20); assert.equal(mash.combo, 0); assert.equal(hold.combo, 0); assert.equal(hold.chain, 0); assert.ok(beat.dmg > mash.dmg * 1.4, `${beat.dmg} v ${mash.dmg}`); assert.ok(beat.dmg > hold.dmg * 1.4);
});
test('player fights go by total XP level and rhythm, not gear', () => {
  let now = 0; const duel = (xa, xb, ga, gb, gear) => { let wins = 0; for (let k = 0; k < 20; k++) { const w = new World({ seed: 100 + k, clock: () => now }), a = mk(w, 'Ann'), b = mk(w, 'Bob', { team: 'corp' }); for (const m of w.mobs.values()) m.dead = 9999; a.s.xp = xpAt(xa); b.s.xp = xpAt(xb); a.lvl = xa; b.lvl = xb; if (gear) b.s.eq.weapon = { id: 5, s: 'weapon', t: 5, r: 4, u: 10 }; a.hp = w.maxHp(a); b.hp = w.maxHp(b); a.x = 288; b.x = 289; a.z = b.z = 6; let t = now, pa = now, pb = now; for (let i = 0; i < 20000 && !a.dead && !b.dead; i++) { for (const [p, o, g] of (i % 2 ? [[a, b, ga], [b, a, gb]] : [[b, a, gb], [a, b, ga]])) if (now >= (p === a ? pa : pb)) { w.handle(p, { t: 'cast', i: 0, id: o.id }); const n = p.next + g; if (p === a) pa = n; else pb = n; } if (now >= t) { w.tick(); t += 100; } now += 10; } if (b.dead) wins++; } return wins; };
  const same = duel(50, 50, 250, 250, true); assert.ok(same > 3 && same < 17, `even fight ${same}/20, gear ignored`); assert.ok(duel(70, 50, 250, 250) >= 16, 'higher level has the edge'); assert.ok(duel(50, 60, 30, 400) >= 16, 'better rhythm beats ten levels');
});
test('each side has its own start, monsters only hunt their own route, and turf changes hands', () => {
  const w = new World({ seed: 17 }), a = mk(w, 'Ann'), b = mk(w, 'Bob', { team: 'corp' }); assert.ok(a.x < -280 && b.x > 230); const m = [...w.mobs.values()].find((m) => m.type === 'fork'); a.x = m.x + 3; a.z = m.z; for (let i = 0; i < 50; i++) { a.x = m.x + 3; a.z = m.z; w.tick(); } assert.equal(m.tgt, null, 'Business monsters leave Farmers alone'); b.x = m.x + 3; b.z = m.z; w.tick(); assert.equal(m.tgt, 'Bob');
  w.turf.meadow = -4.9; const n = b.s.stats.war || 0; w.push(b, m.d); assert.ok(b.s.stats.war >= n + 20); assert.ok(a.box.some((q) => q.t === 'note' && /owns The Cornfields/.test(q.m)));
  assert.equal(checkLook({ cls: 'bruiser', look: 'farmerjoe', team: 'corp' }), false); assert.equal(checkLook({ cls: 'bruiser', look: 'granny', team: 'corp' }), true);
});
