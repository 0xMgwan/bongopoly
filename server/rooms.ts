// Online rooms ("Chumba"). One room = one shared game, run on the server with the same engine the app uses.
// Clients poll GET /rooms/:id (~1s) — no websockets needed on Vercel, same approach as Ubongo's Vita duels.
//  - a 4-letter code to share on WhatsApp; the host adds bots and starts
//  - every seat holds a secret key (only its hash is stored); actions are checked against whose decision it is
//  - bots act on a timed tick; a person who runs out of time (or drops off) gets a cautious auto-move
import { Router, type NextFunction, type Request, type Response } from 'express'
import crypto from 'node:crypto'
import { sql, type Tx } from './db.js'
import { type Game, type Rules, newGame, log } from '../src/game/engine.js'
import { type Fx, type Op, actor, applyOp, autoTick, botDelay, botTick, newFx, thinkMs } from '../src/game/net.js'
import { PLAYER_COLORS, TOKENS, type TokenId } from '../src/game/tokens.js'

export class ApiError extends Error {
  constructor(public status: number, msg: string, public code?: string) { super(msg) }
}
const h = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next)

const MAX_SEATS = 8
const AWAY_MS = 25_000        // no poll for this long → the seat is "away"
const AWAY_GRACE = 6_000      // an away seat gets this long before auto-play
const IDLE_CLOSE = 24 * 3600_000
const BOT_NAMES = ['Mzee Juma', 'Mama Ntilie', 'Bi. Mwanaisha', 'Kaka Baraka', 'Dada Neema', 'Mjomba Salim', 'Shangazi Rehema', 'Bro Kelvin']

type Room = {
  id: string; code: string; status: 'lobby' | 'live' | 'over' | 'closed'; rules: Rules; game: Game | null; fx: (Fx & { ver: number }) | null
  ver: number; next_at: number; deadline: number; changed_at: number; created_at: number
}
type Seat = { room_id: string; seat: number; key_hash: string | null; name: string; token: TokenId; color: string; bot: boolean; host: boolean; gone: boolean; last_seen: number }

const hash = (k: string) => crypto.createHash('sha256').update(k).digest('hex')
const newKey = () => crypto.randomBytes(18).toString('base64url')
const roomCode = () => Array.from(crypto.randomBytes(4), b => 'ABCDEFGHJKLMNPRSTUVWXYZ'[b % 23]).join('')

function cleanName(v: unknown) {
  const n = String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 16)
  if (!n) throw new ApiError(400, 'Andika jina lako')
  return n
}
const isToken = (t: unknown): t is TokenId => TOKENS.some(x => x.id === t)
function cleanRules(r: any): Rules {
  const minutes = [0, 30, 60, 90].includes(Number(r?.minutes)) ? Number(r.minutes) : 0
  return { short: !!r?.short, lapFirst: r?.lapFirst !== false, minutes }
}
/** Keep the wanted token/colour if free, otherwise hand out the first free one. */
function freePiece(seats: Seat[], token: unknown, color: unknown) {
  const tokens = new Set(seats.map(s => s.token)), colors = new Set(seats.map(s => s.color))
  const t = isToken(token) && !tokens.has(token) ? token : TOKENS.find(x => !tokens.has(x.id))!.id
  const c = typeof color === 'string' && PLAYER_COLORS.includes(color) && !colors.has(color) ? color : PLAYER_COLORS.find(x => !colors.has(x))!
  return { token: t, color: c }
}

const seatsOf = (db: Tx | typeof sql, id: string) => db<Seat[]>`SELECT * FROM bp_seats WHERE room_id = ${id} ORDER BY seat`
async function lockRoom(tx: Tx, id: string) {
  const [r] = await tx<Room[]>`SELECT * FROM bp_rooms WHERE id = ${id} FOR UPDATE`
  if (!r || r.status === 'closed') throw new ApiError(404, 'Chumba hiki hakipo tena', 'no_room')
  return r
}
/** The caller's seat, from the x-seat-key header. */
async function mySeat(db: Tx | typeof sql, id: string, req: Request) {
  const key = String(req.get('x-seat-key') || '')
  if (!key) throw new ApiError(401, 'Huna kiti kwenye chumba hiki', 'no_seat')
  const [s] = await db<Seat[]>`SELECT * FROM bp_seats WHERE room_id = ${id} AND key_hash = ${hash(key)}`
  if (!s) throw new ApiError(401, 'Huna kiti kwenye chumba hiki', 'no_seat')
  return s
}

/** Save a changed game: bump the version, keep the effects for replay, and reset the clocks. */
async function saveGame(tx: Tx, r: Room, g: Game, fx: Fx, now = Date.now()) {
  const ver = r.ver + 1
  const walk = fx.moves.reduce((a, m) => a + m.path.length, 0) * 190 + (fx.rolled ? 700 : 0)
  const status = g.phase === 'over' ? 'over' : 'live'
  await tx`UPDATE bp_rooms SET game = ${tx.json(g as any)}, fx = ${tx.json({ ...fx, ver } as any)}, ver = ${ver}, status = ${status},
    next_at = ${now + botDelay(g, fx)}, deadline = ${now + walk + thinkMs(g)}, changed_at = ${now} WHERE id = ${r.id}`
  r.ver = ver; r.game = g; r.fx = { ...fx, ver }; r.status = status
}
const bump = (tx: Tx, id: string) => tx`UPDATE bp_rooms SET ver = ver + 1, changed_at = ${Date.now()} WHERE id = ${id}`

/** Is something waiting on the clock (a bot's move, or a person who ran out of time)? */
function due(r: Room, seats: Seat[], now: number): 'bot' | 'auto' | null {
  if (r.status !== 'live' || !r.game) return null
  const g = r.game
  const who = actor(g); if (who == null) return null
  if (g.players[who].bot) return now >= r.next_at ? 'bot' : null
  const s = seats.find(x => x.seat === who)
  const away = !s || now - s.last_seen > AWAY_MS
  const limit = away ? Math.min(r.deadline, Math.max(r.changed_at, (s?.last_seen ?? 0) + AWAY_MS) + AWAY_GRACE) : r.deadline
  return now >= limit ? 'auto' : null
}

/** Advance the clock by at most one decision. Cheap when nothing is due (no lock taken). */
async function tick(id: string) {
  const now = Date.now()
  const [r0] = await sql<Room[]>`SELECT * FROM bp_rooms WHERE id = ${id}`
  if (!r0 || r0.status !== 'live') return
  const seats0 = await seatsOf(sql, id)
  if (!due(r0, seats0, now)) return
  await sql.begin(async tx => {
    const r = await lockRoom(tx, id)
    const seats = await seatsOf(tx, id)
    const kind = due(r, seats, Date.now()); if (!kind) return
    const g = r.game!, fx = newFx()
    g.events = []
    if (kind === 'bot') botTick(g, fx); else autoTick(g, fx)
    await saveGame(tx, r, g, fx)
  })
}

function view(r: Room, seats: Seat[], me: Seat) {
  const now = Date.now()
  return {
    id: r.id, code: r.code, status: r.status, ver: r.ver, now, rules: r.rules,
    me: me.seat, host: me.host,
    seats: seats.map(s => ({ seat: s.seat, name: s.name, token: s.token, color: s.color, bot: s.bot, host: s.host, gone: s.gone, online: s.bot || now - s.last_seen < AWAY_MS })),
    game: r.game, fx: r.fx, deadline: r.status === 'live' ? r.deadline : null,
  }
}
async function viewFor(id: string, me: Seat) {
  const [r] = await sql<Room[]>`SELECT * FROM bp_rooms WHERE id = ${id}`
  if (!r) throw new ApiError(404, 'Chumba hiki hakipo tena', 'no_room')
  return view(r, await seatsOf(sql, id), me)
}

function startGame(seats: Seat[], rules: Rules): Game {
  const g = newGame({ rules, players: seats.map(s => ({ name: s.name, token: s.token, color: s.color, bot: s.bot || s.gone })) })
  g.events = []
  return g
}

// ---------------------------------------------------------------- routes
export const rooms = Router()

/** Create a room; the creator sits in seat 0 and is the host. */
rooms.post('/rooms', h(async (req, res) => {
  const now = Date.now()
  const name = cleanName(req.body?.name)
  const rules = cleanRules(req.body?.rules)
  const key = newKey()
  const id = 'room_' + crypto.randomBytes(8).toString('base64url')
  await sql`UPDATE bp_rooms SET status = 'closed' WHERE status <> 'closed' AND changed_at < ${now - IDLE_CLOSE}`
  let code = ''
  for (let k = 0; k < 6 && !code; k++) {
    const c = roomCode()
    const [taken] = await sql`SELECT 1 FROM bp_rooms WHERE code = ${c} AND status <> 'closed'`
    if (!taken) code = c
  }
  if (!code) throw new ApiError(503, 'Jaribu tena')
  const { token, color } = freePiece([], req.body?.token, req.body?.color)
  await sql.begin(async tx => {
    await tx`INSERT INTO bp_rooms (id, code, status, rules, changed_at, created_at) VALUES (${id}, ${code}, 'lobby', ${tx.json(rules as any)}, ${now}, ${now})`
    await tx`INSERT INTO bp_seats (room_id, seat, key_hash, name, token, color, host, last_seen) VALUES (${id}, 0, ${hash(key)}, ${name}, ${token}, ${color}, true, ${now})`
  })
  const [me] = await seatsOf(sql, id)
  res.json({ key, room: await viewFor(id, me) })
}))

/** Join by code while the room is still in the lobby. */
rooms.post('/rooms/join', h(async (req, res) => {
  const code = String(req.body?.code || '').toUpperCase().replace(/[^A-Z]/g, '')
  const name = cleanName(req.body?.name)
  const key = newKey()
  const { id, seat } = await sql.begin(async tx => {
    const [r] = await tx<Room[]>`SELECT * FROM bp_rooms WHERE code = ${code} AND status <> 'closed' FOR UPDATE`
    if (!r) throw new ApiError(404, 'Chumba hicho hakipo. Angalia msimbo.', 'no_room')
    if (r.status !== 'lobby') throw new ApiError(409, 'Mchezo kwenye chumba hiki umeshaanza', 'started')
    const seats = await seatsOf(tx, r.id)
    if (seats.length >= MAX_SEATS) throw new ApiError(409, `Chumba kimejaa (wachezaji ${MAX_SEATS})`, 'full')
    const { token, color } = freePiece(seats, req.body?.token, req.body?.color)
    const taken = new Set(seats.map(s => s.name.toLowerCase()))
    let nm = name; for (let k = 2; taken.has(nm.toLowerCase()); k++) nm = `${name.slice(0, 13)} ${k}`
    const seat = seats.length
    await tx`INSERT INTO bp_seats (room_id, seat, key_hash, name, token, color, last_seen) VALUES (${r.id}, ${seat}, ${hash(key)}, ${nm}, ${token}, ${color}, ${Date.now()})`
    await bump(tx, r.id)
    return { id: r.id, seat }
  })
  const [me] = await sql<Seat[]>`SELECT * FROM bp_seats WHERE room_id = ${id} AND seat = ${seat}`
  res.json({ key, room: await viewFor(id, me) })
}))

/** Poll. ?v= is the version the client has; if nothing changed, the answer is tiny. */
rooms.get('/rooms/:id', h(async (req, res) => {
  const id = req.params.id
  const me = await mySeat(sql, id, req)
  const now = Date.now()
  if (now - me.last_seen > 8000) { await sql`UPDATE bp_seats SET last_seen = ${now} WHERE room_id = ${id} AND seat = ${me.seat}`; me.last_seen = now }
  await tick(id)
  const [r] = await sql<Room[]>`SELECT * FROM bp_rooms WHERE id = ${id}`
  if (!r) throw new ApiError(404, 'Chumba hiki hakipo tena', 'no_room')
  const seats = await seatsOf(sql, id)
  if (Number(req.query.v) === r.ver) {
    return res.json({ same: true, ver: r.ver, now, deadline: r.status === 'live' ? r.deadline : null, online: seats.map(s => s.bot || now - s.last_seen < AWAY_MS), status: r.status })
  }
  res.json(view(r, seats, me))
}))

/** Lobby changes. Host: add a bot, remove a seat, change rules. Anyone: change their own name / piece. */
rooms.post('/rooms/:id/lobby', h(async (req, res) => {
  const id = req.params.id
  const op = String(req.body?.op || '')
  let me: Seat | null = null
  await sql.begin(async tx => {
    const r = await lockRoom(tx, id)
    me = await mySeat(tx, id, req)
    if (r.status !== 'lobby') throw new ApiError(409, 'Mchezo umeshaanza')
    const seats = await seatsOf(tx, id)
    if (op === 'me') {
      const others = seats.filter(s => s.seat !== me!.seat)
      const name = req.body?.name != null ? cleanName(req.body.name) : me.name
      if (others.some(s => s.name.toLowerCase() === name.toLowerCase())) throw new ApiError(409, 'Jina hilo limeshachukuliwa')
      const token = req.body?.token ?? me.token, color = req.body?.color ?? me.color
      if (!isToken(token) || others.some(s => s.token === token)) throw new ApiError(409, 'Tokeni hiyo imeshachukuliwa')
      if (!PLAYER_COLORS.includes(color) || others.some(s => s.color === color)) throw new ApiError(409, 'Rangi hiyo imeshachukuliwa')
      await tx`UPDATE bp_seats SET name = ${name}, token = ${token}, color = ${color} WHERE room_id = ${id} AND seat = ${me.seat}`
    } else {
      if (!me.host) throw new ApiError(403, 'Mwenye chumba pekee ndiye anaweza')
      if (op === 'addBot') {
        if (seats.length >= MAX_SEATS) throw new ApiError(409, 'Chumba kimejaa')
        const name = BOT_NAMES.find(n => !seats.some(s => s.name === n)) ?? `Kompyuta ${seats.length}`
        const { token, color } = freePiece(seats, null, null)
        await tx`INSERT INTO bp_seats (room_id, seat, name, token, color, bot, last_seen) VALUES (${id}, ${seats.length}, ${name}, ${token}, ${color}, true, ${Date.now()})`
      } else if (op === 'remove') {
        const seat = Number(req.body?.seat)
        const s = seats.find(x => x.seat === seat)
        if (!s || s.host) throw new ApiError(400, 'Huwezi kumtoa huyo')
        await tx`DELETE FROM bp_seats WHERE room_id = ${id} AND seat = ${seat}`
        await tx`UPDATE bp_seats SET seat = seat - 1 WHERE room_id = ${id} AND seat > ${seat}`
      } else if (op === 'rules') {
        await tx`UPDATE bp_rooms SET rules = ${tx.json(cleanRules(req.body?.rules) as any)} WHERE id = ${id}`
      } else throw new ApiError(400, 'Kitendo hakijulikani')
    }
    await bump(tx, id)
  })
  const [fresh] = await sql<Seat[]>`SELECT * FROM bp_seats WHERE room_id = ${id} AND key_hash = ${me!.key_hash}`
  res.json(await viewFor(id, fresh))
}))

/** Host starts the game (or a rematch with the same table once it's over). */
rooms.post('/rooms/:id/start', h(async (req, res) => {
  const id = req.params.id
  let me: Seat | null = null
  await sql.begin(async tx => {
    const r = await lockRoom(tx, id)
    me = await mySeat(tx, id, req)
    if (!me.host) throw new ApiError(403, 'Mwenye chumba pekee ndiye anaweza kuanzisha')
    if (r.status === 'live') return
    let seats = await seatsOf(tx, id)
    if (r.status === 'over') {
      // rematch: people who left stay out; close the gaps in seat numbers
      const keep = seats.filter(s => !s.gone)
      await tx`DELETE FROM bp_seats WHERE room_id = ${id} AND gone`
      for (const [k, s] of keep.entries()) if (s.seat !== k) await tx`UPDATE bp_seats SET seat = ${k} WHERE room_id = ${id} AND seat = ${s.seat}`
      seats = await seatsOf(tx, id)
    }
    if (seats.length < 2) throw new ApiError(409, 'Mnahitaji angalau wachezaji 2 — ongeza kompyuta au subiri rafiki')
    const g = startGame(seats, r.rules)
    await saveGame(tx, r, g, newFx())
  })
  const [fresh] = await sql<Seat[]>`SELECT * FROM bp_seats WHERE room_id = ${id} AND key_hash = ${me!.key_hash}`
  res.json(await viewFor(id, fresh))
}))

/** A game action from this seat. */
rooms.post('/rooms/:id/act', h(async (req, res) => {
  const id = req.params.id
  const op = req.body?.op as Op
  if (!op || typeof op.t !== 'string') throw new ApiError(400, 'Kitendo hakijulikani')
  let me: Seat | null = null
  let reply: Fx['reply'] | undefined
  await sql.begin(async tx => {
    const r = await lockRoom(tx, id)
    me = await mySeat(tx, id, req)
    if (r.status !== 'live' || !r.game) throw new ApiError(409, 'Mchezo haujaanza', 'not_live')
    if (me.gone) throw new ApiError(409, 'Umeshaondoka kwenye mchezo huu')
    const g = r.game, fx = newFx()
    g.events = []
    const err = applyOp(g, me.seat, op, fx)
    if (err) throw new ApiError(409, err, 'refused')
    reply = fx.reply
    await tx`UPDATE bp_seats SET last_seen = ${Date.now()} WHERE room_id = ${id} AND seat = ${me.seat}`
    await saveGame(tx, r, g, fx)
  })
  res.json({ ...(await viewFor(id, me!)), reply })
}))

/** Leave. In the lobby the seat is freed (the host leaving closes the room); mid-game a bot takes over. */
rooms.post('/rooms/:id/leave', h(async (req, res) => {
  const id = req.params.id
  await sql.begin(async tx => {
    const r = await lockRoom(tx, id)
    const me = await mySeat(tx, id, req)
    if (r.status === 'lobby') {
      if (me.host) await tx`UPDATE bp_rooms SET status = 'closed' WHERE id = ${id}`
      else {
        await tx`DELETE FROM bp_seats WHERE room_id = ${id} AND seat = ${me.seat}`
        await tx`UPDATE bp_seats SET seat = seat - 1 WHERE room_id = ${id} AND seat > ${me.seat}`
        await bump(tx, id)
      }
      return
    }
    await tx`UPDATE bp_seats SET gone = true, key_hash = NULL WHERE room_id = ${id} AND seat = ${me.seat}`
    if (me.host) {
      // hand the host role to the next person still at the table
      const [next] = await tx<Seat[]>`SELECT * FROM bp_seats WHERE room_id = ${id} AND NOT bot AND NOT gone ORDER BY seat LIMIT 1`
      await tx`UPDATE bp_seats SET host = false WHERE room_id = ${id} AND seat = ${me.seat}`
      if (next) await tx`UPDATE bp_seats SET host = true WHERE room_id = ${id} AND seat = ${next.seat}`
    }
    const left = await tx<Seat[]>`SELECT * FROM bp_seats WHERE room_id = ${id} AND NOT bot AND NOT gone`
    if (r.status === 'live' && r.game) {
      const g = r.game, fx = newFx()
      g.events = []
      const p = g.players[me.seat]
      if (p && !p.out) { p.bot = true; log(g, `${p.name} ameondoka — kompyuta itamchezea.`, 'info', p.id) }
      await saveGame(tx, r, g, fx)
    }
    if (!left.length) await tx`UPDATE bp_rooms SET status = 'closed' WHERE id = ${id}`
  })
  res.json({ ok: true })
}))
