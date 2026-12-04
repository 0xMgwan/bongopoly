// Postgres (Neon on Vercel; PGlite over a local socket in dev — see scripts/dev.mjs). Same setup as Ubongo.
import postgres from 'postgres'

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
if (!url) throw new Error('DATABASE_URL is not set')

const local = /localhost|127\.0\.0\.1/.test(url)
export const sql = postgres(url, {
  max: local ? 1 : process.env.VERCEL ? 3 : 5, // PGlite serves one connection at a time
  idle_timeout: 20,
  prepare: false, // works through Neon's pgbouncer pooler
  ssl: local ? false : 'require',
  types: { bigint: { to: 20, from: [20], parse: (x: string) => Number(x), serialize: (x: number) => String(x) } as any },
  onnotice: () => {},
}) as unknown as postgres.Sql<any>
export type Tx = postgres.TransactionSql<any>

const SCHEMA = `
CREATE TABLE IF NOT EXISTS bp_rooms (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  status TEXT NOT NULL,            -- lobby | live | over | closed
  rules JSONB NOT NULL,
  game JSONB,
  fx JSONB,
  ver INT NOT NULL DEFAULT 1,
  next_at BIGINT NOT NULL DEFAULT 0,   -- when a bot may act next
  deadline BIGINT NOT NULL DEFAULT 0,  -- when a person's decision times out
  changed_at BIGINT NOT NULL,
  created_at BIGINT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS bp_rooms_code ON bp_rooms(code) WHERE status <> 'closed';

CREATE TABLE IF NOT EXISTS bp_seats (
  room_id TEXT NOT NULL REFERENCES bp_rooms(id) ON DELETE CASCADE,
  seat INT NOT NULL,
  key_hash TEXT,                   -- NULL for bots
  name TEXT NOT NULL,
  token TEXT NOT NULL,
  color TEXT NOT NULL,
  bot BOOLEAN NOT NULL DEFAULT false,
  host BOOLEAN NOT NULL DEFAULT false,
  gone BOOLEAN NOT NULL DEFAULT false,  -- left mid-game; a bot plays for them
  last_seen BIGINT NOT NULL,
  PRIMARY KEY (room_id, seat)
);
CREATE INDEX IF NOT EXISTS bp_seats_key ON bp_seats(key_hash);
`

let ready: Promise<void> | null = null
/** Create tables once per process (cold start). Idempotent. */
export function ensureSchema() {
  ready ??= sql.unsafe(SCHEMA).then(() => undefined).catch(e => { ready = null; throw e })
  return ready
}
