// Where accounts live. DATABASE_URL set -> Postgres. Otherwise -> a local file (fine for testing on your own computer).
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';

export async function openStore({ url = process.env.DATABASE_URL, dir = process.env.DATA_DIR || 'data' } = {}) { return url ? PgStore.open(url) : new FileStore(dir); }

class FileStore {
  kind = 'file';
  constructor(dir) { mkdirSync(dir, { recursive: true }); this.dir = dir; this.f = join(dir, 'players.json'); this.rows = new Map(existsSync(this.f) ? JSON.parse(readFileSync(this.f, 'utf8')).map((r) => [r.id, r]) : []); }
  async all() { return [...this.rows.values()].map((r) => ({ ...r, data: structuredClone(r.data) })); }
  async create(r) { this.rows.set(r.id, structuredClone(r)); this.flush(); }
  async save(list) { for (const { id, data } of list) { const r = this.rows.get(id); if (r) r.data = structuredClone(data); } this.flush(); }
  async remove(id) { this.rows.delete(id); this.flush(); }
  async report(r) { appendFileSync(join(this.dir, 'reports.jsonl'), JSON.stringify(r) + '\n'); }
  flush() { writeFileSync(this.f + '.tmp', JSON.stringify([...this.rows.values()])); renameSync(this.f + '.tmp', this.f); }
  // World state that belongs to nobody: who holds each stretch of road.
  async world() { const f = join(this.dir, 'world.json'); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}; }
  async saveWorld(d) { writeFileSync(join(this.dir, 'world.json'), JSON.stringify(d)); }
  async close() { this.flush(); }
}

class PgStore {
  kind = 'postgres';
  static async open(url) {
    const { default: pg } = await import('pg'); const s = new PgStore();
    s.db = new pg.Pool({ connectionString: url, max: 5, ...(process.env.PG_CA ? { ssl: { ca: process.env.PG_CA } } : /\.supabase\.(com|co)[:/]/.test(url) && !/[?&]ssl/.test(url) ? { ssl: { rejectUnauthorized: false } } : {}) }); // Supabase signs with its own CA: encrypt always, and set PG_CA to verify it too
    s.db.on('error', (e) => console.error('database', e.message));
    // Row level security with no policies: only this server (the table owner) can touch these tables, even on Supabase.
    await s.db.query(`create table if not exists svh_players (id text primary key, name text not null, pass text not null, tokens jsonb not null default '[]', data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
      create unique index if not exists svh_players_name on svh_players (lower(name));
      create table if not exists svh_reports (id bigint generated always as identity primary key, data jsonb not null, created_at timestamptz not null default now());
      alter table svh_players add column if not exists email text; create unique index if not exists svh_players_email on svh_players (lower(email));
      create table if not exists svh_world (id int primary key, data jsonb not null); alter table svh_world enable row level security;
      alter table svh_players enable row level security; alter table svh_reports enable row level security;`);
    return s;
  }
  async all() { return (await this.db.query('select id, name, email, pass, tokens, data from svh_players')).rows; }
  async create(r) { await this.db.query('insert into svh_players (id, name, email, pass, tokens, data) values ($1,$2,$3,$4,$5,$6)', [r.id, r.name, r.email, r.pass, JSON.stringify(r.tokens), JSON.stringify(r.data)]); }
  async save(list) { if (list.length) await this.db.query('update svh_players p set data = v.data, updated_at = now() from (select unnest($1::text[]) id, unnest($2::jsonb[]) data) v where p.id = v.id', [list.map((r) => r.id), list.map((r) => JSON.stringify(r.data))]); }
  async tokens(id, t) { await this.db.query('update svh_players set tokens = $2 where id = $1', [id, JSON.stringify(t)]); }
  async remove(id) { await this.db.query('delete from svh_players where id = $1', [id]); }
  async report(r) { await this.db.query('insert into svh_reports (data) values ($1)', [JSON.stringify(r)]); }
  async world() { return (await this.db.query('select data from svh_world where id = 1')).rows[0]?.data || {}; }
  async saveWorld(d) { await this.db.query('insert into svh_world (id, data) values (1, $1) on conflict (id) do update set data = $1', [JSON.stringify(d)]); }
  async close() { await this.db.end(); }
}
FileStore.prototype.tokens = async function (id, t) { const r = this.rows.get(id); if (r) { r.tokens = t; this.flush(); } };
