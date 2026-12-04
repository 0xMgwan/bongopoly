import { create } from 'zustand'
import { produce, setAutoFreeze } from 'immer'
import {
  Ev, Game, Move, Setup, Trade, applyCard, bankrupt, bid, build, buy, endTurn, executeTrade, land, mortgage,
  newGame, passBid, payBail, roll, sellBuilding, settleDebt, startAuction, step, unmortgage, useJailCard,
} from './game/engine'
import { actor, botStep } from './game/driver'
import { botAccepts } from './game/ai'
import type { Rules } from './game/engine'
import type { Op } from './game/net'
import type { TokenId } from './game/tokens'
import { haptic, setHaptics, setSound, sfx } from './lib/sound'
import { ApiError, RoomView, SeatView, rooms } from './lib/api'

setAutoFreeze(false)

export type Screen = 'home' | 'setup' | 'game' | 'rules' | 'online' | 'lobby'
export type ThemeId = 'chungwa' | 'samawati' | 'usiku'
export const THEMES: Record<ThemeId, { name: string; bg: string; paper: string; ink: string; soft: string; board: string; boardInk: string }> = {
  chungwa: { name: 'Toleo Maalum', bg: '#f6f1e6', paper: '#fffdf8', ink: '#141414', soft: '#e9e2d3', board: '#fdbe5f', boardInk: '#6b4b1f' },
  samawati: { name: 'Asili', bg: '#eef5fb', paper: '#ffffff', ink: '#12233f', soft: '#d9e7f3', board: '#cfe6f7', boardInk: '#244a73' },
  usiku: { name: 'Usiku', bg: '#111110', paper: '#1b1a18', ink: '#f6f1e6', soft: '#2a2825', board: '#3a2c14', boardInk: '#f0c27a' },
}
export type Settings = { sound: boolean; haptics: boolean; theme: ThemeId; speed: 'pole' | 'kawaida' | 'haraka' }
export type Pop = { id: number; who: number; delta: number }
export type Sheet = null | { k: 'deed'; space: number } | { k: 'manage' } | { k: 'trade'; to?: number } | { k: 'log' } | { k: 'player'; id: number } | { k: 'wallet'; id: number } | { k: 'menu' }

/** An online room this device sits in. `me` is our seat = our player id once the game starts. */
export type Online = {
  id: string; code: string; key: string; me: number; host: boolean; status: RoomView['status']; ver: number
  seats: SeatView[]; rules: Rules; deadline: number | null; skew: number
}
export type Profile = { name: string; token: TokenId; color: string }

type S = {
  screen: Screen
  setupMode: 'bots' | 'friends'
  g: Game | null
  settings: Settings
  busy: boolean            // a move is animating
  rolling: boolean         // dice tumbling
  pops: Pop[]
  confetti: number
  sheet: Sheet
  toast: { id: number; text: string } | null
  go: (s: Screen) => void
  set: (p: Partial<S>) => void
  setSettings: (p: Partial<Settings>) => void
  start: (setup: Setup) => void
  quit: () => void
  act: (fn: (d: Game) => void) => void
  roll: () => void
  card: (quizOk?: boolean) => void
  buy: () => void
  decline: () => void
  bid: (amount: number) => void
  pass: () => void
  bail: () => void
  jailCard: () => void
  endTurn: () => void
  settle: () => void
  goBankrupt: () => void
  build: (pid: number, i: number) => void
  sell: (pid: number, i: number) => void
  mortgage: (pid: number, i: number) => void
  unmortgage: (pid: number, i: number) => void
  propose: (t: Trade) => Promise<{ ok: boolean; why: string } | null>
  answerTrade: (ok: boolean) => void
  say: (text: string) => void
  // online
  online: Online | null
  joinCode: string | null
  profile: Profile
  setProfile: (p: Partial<Profile>) => void
  createRoom: (rules: Rules) => Promise<void>
  joinRoom: (code: string) => Promise<void>
  lobby: (body: Record<string, unknown>) => Promise<void>
  startRoom: () => Promise<void>
  leaveRoom: () => void
}

const SAVE = 'bongopoly:game:v1', PREFS = 'bongopoly:prefs:v1', ROOM = 'bongopoly:room:v1', PROFILE = 'bongopoly:profile:v1'
const load = <T,>(k: string): T | null => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null } catch { return null } }
const save = (k: string, v: unknown) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ } }

const defaults: Settings = { sound: true, haptics: true, theme: 'chungwa', speed: 'kawaida' }
const initialSettings = { ...defaults, ...(load<Settings>(PREFS) ?? {}) }
setSound(initialSettings.sound); setHaptics(initialSettings.haptics)
let saved = load<Game>(SAVE)
if (saved && saved.v !== 1) saved = null
if (saved?.phase === 'moving') saved = produce(saved, d => { land(d) }) // reloaded mid-move: resolve where the piece stands

const savedRoom = load<{ id: string; key: string }>(ROOM)
const urlCode = (() => {
  try {
    const u = new URL(location.href); const c = u.searchParams.get('chumba')
    if (c) { u.searchParams.delete('chumba'); history.replaceState(null, '', u.pathname + u.search + u.hash) }
    return c ? c.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) : null
  } catch { return null }
})()
const initialProfile: Profile = { name: '', token: 'askari', color: '#e5452b', ...(load<Profile>(PROFILE) ?? {}) }

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))
const DELAY = { pole: 1.6, kawaida: 1, haraka: 0.45 }
let popSeq = 0, botTimer: ReturnType<typeof setTimeout> | null = null
// online plumbing
let pollTimer: ReturnType<typeof setTimeout> | null = null, polling = false, inflight = false, rollStart = 0, playing = false
const queue: RoomView[] = []

export const useGame = create<S>((set, get) => {
  const speed = () => DELAY[get().settings.speed]

  /** Play sounds / haptics / floating money for the engine's events, then clear them. */
  function flush() {
    const g = get().g; if (!g || !g.events.length) return
    const evs: Ev[] = g.events
    set({ g: { ...g, events: [] } })
    const pops: Pop[] = []
    let cashIn = false, cashOut = false
    for (const e of evs) {
      switch (e.k) {
        case 'cash': pops.push({ id: ++popSeq, who: e.who, delta: e.delta }); if (e.delta > 0) cashIn = true; else cashOut = true; break
        case 'jail': sfx.jail(); break
        case 'free': sfx.free(); break
        case 'buy': sfx.stamp(); break
        case 'build': sfx.build(); break
        case 'card': sfx.card(); break
        case 'doubles': setTimeout(sfx.doubles, 380); break
        case 'salary': sfx.salary(); break
        case 'bankrupt': sfx.bankrupt(); break
        case 'win': sfx.win(); set({ confetti: get().confetti + 1 }); break
      }
    }
    if (!evs.some(e => e.k === 'salary' || e.k === 'buy' || e.k === 'build')) { if (cashOut) sfx.pay(); else if (cashIn) sfx.coin() }
    if (pops.length) {
      set({ pops: [...get().pops, ...pops] })
      setTimeout(() => set({ pops: get().pops.filter(p => !pops.includes(p)) }), 1600)
    }
  }

  function commit(fn: (d: Game) => void) {
    const g = get().g; if (!g) return
    let out: unknown
    const next = produce(g, d => { out = fn(d) })
    set({ g: next })
    flush()
    if (!get().online) save(SAVE, get().g)
    return out
  }

  async function animate(m: Move) {
    set({ busy: true })
    await sleep(620 * speed())                 // let the dice land first
    const per = Math.max(90, 190 * speed())
    for (let k = 0; k < m.steps; k++) {
      commit(d => step(d, m.dir))
      sfx.hop(k)
      await sleep(per)
    }
    await sleep(140)
    commit(d => land(d))
    set({ busy: false })
    schedule()
  }

  /** If a bot must act, act after a human-readable pause. */
  function schedule() {
    if (botTimer) { clearTimeout(botTimer); botTimer = null }
    const { g, busy } = get()
    if (!g || busy || g.phase === 'over' || get().screen !== 'game' || get().online) return
    const who = actor(g); if (who == null) return
    const p = g.players[who]
    if (!p.bot) return
    if (g.trade) return // a human must answer a bot's offer
    const wait = (g.phase === 'roll' || g.phase === 'jail' ? 900 : g.phase === 'card' ? 1500 : g.phase === 'end' ? 600 : 750) * speed()
    botTimer = setTimeout(() => {
      botTimer = null
      if (get().busy || get().g?.id !== g.id) return
      const before = get().g!
      if (before.phase === 'roll' || before.phase === 'jail') sfx.dice()
      const m = commit(d => botStep(d)) as Move | null
      const after = get().g!
      if (after.trade && !before.trade) sfx.turn()
      if (m) { setTimeout(sfx.diceLand, 450 * speed()); animate(m) }
      else {
        if (after.turn !== before.turn && !after.players[after.turn].bot) sfx.turn()
        schedule()
      }
    }, wait)
  }

  const human = (fn: (d: Game) => void) => { if (get().busy) return; commit(fn); schedule() }

  // ------------------------------------------------------------ online
  /** Send one action to the room; the answer is the new state (replayed like any other update). */
  async function send(op: Op) {
    const o = get().online; if (!o || inflight) return null
    inflight = true
    try {
      const v = await rooms.act(o.id, o.key, op)
      receive(v)
      return v.reply ?? null
    } catch (e: any) {
      rollStart = 0; set({ rolling: false })
      get().say(e?.message || 'Imeshindikana'); sfx.bad()
      if (e instanceof ApiError && (e.status === 401 || e.status === 404)) dropRoom()
      return null
    } finally { inflight = false }
  }

  function enter(key: string, v: RoomView, show = true) {
    save(ROOM, { id: v.id, key })
    if (botTimer) { clearTimeout(botTimer); botTimer = null }
    queue.length = 0
    set({
      online: { id: v.id, code: v.code, key, me: v.me, host: v.host, status: v.status, ver: v.ver, seats: v.seats, rules: v.rules, deadline: v.deadline, skew: v.now - Date.now() },
      g: v.game ? { ...v.game, events: [] } : null, busy: false, rolling: false, pops: [], sheet: null,
      ...(show ? { screen: v.game ? 'game' as const : 'lobby' as const } : {}),
    })
    startPolling()
  }

  function dropRoom(msg?: string) {
    stopPolling()
    queue.length = 0
    save(ROOM, null)
    const local = load<Game>(SAVE)
    set({ online: null, g: local && local.v === 1 ? local : null, busy: false, rolling: false, sheet: null, screen: 'home' })
    if (msg) get().say(msg)
  }

  function startPolling() {
    if (pollTimer) return
    const loop = async () => {
      const o = get().online
      if (!o) { pollTimer = null; return }
      pollTimer = setTimeout(loop, document.hidden ? 4000 : 1000)
      if (polling) return
      polling = true
      try {
        const r = await rooms.poll(o.id, o.key, o.ver)
        const cur = get().online
        if (!cur || cur.id !== o.id) return
        if ('same' in r) {
          set({ online: { ...cur, deadline: r.deadline, skew: r.now - Date.now(), seats: cur.seats.map((s, i) => ({ ...s, online: r.online[i] ?? s.online })) } })
        } else receive(r)
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 404)) dropRoom(e.message)
      } finally { polling = false }
    }
    pollTimer = setTimeout(loop, 0)
  }
  function stopPolling() { if (pollTimer) clearTimeout(pollTimer); pollTimer = null }

  /** A newer room state arrived (from a poll or as the answer to our action). */
  function receive(v: RoomView) {
    const o = get().online; if (!o || o.id !== v.id || v.ver < o.ver) return
    const meta = { code: v.code, me: v.me, host: v.host, status: v.status, seats: v.seats, rules: v.rules, deadline: v.deadline, skew: v.now - Date.now() }
    if (v.ver === o.ver) { set({ online: { ...o, ...meta } }); return }
    set({ online: { ...o, ...meta, ver: v.ver } })
    if (v.status === 'closed') return dropRoom('Chumba kimefungwa')
    if (!v.game) { queue.length = 0; set({ g: null, ...(get().screen === 'game' ? { screen: 'lobby' as const } : {}) }); return }
    queue.push(v)
    drain()
  }
  async function drain() {
    if (playing) return
    playing = true
    try {
      while (queue.length) {
        // fell far behind (tab was asleep): skip straight to the latest state
        const v = queue.length > 3 ? queue.splice(0).pop()! : queue.shift()!
        await play(v)
      }
    } finally { playing = false }
  }
  /** Replay one update: dice, then the token hopping square by square, then the new state with its sounds. */
  async function play(v: RoomView) {
    const next = v.game!, prev = get().g
    const fx = v.fx && v.fx.ver === v.ver ? v.fx : null
    const fresh = !prev || prev.id !== next.id
    const watching = get().screen === 'game' && !document.hidden
    if (!fresh && fx && (fx.rolled || fx.moves.length) && watching) {
      set({ busy: true })
      if (fx.rolled) {
        if (!rollStart) { sfx.dice(); set({ rolling: true }); rollStart = Date.now() }
        await sleep(Math.max(0, 560 - (Date.now() - rollStart)))
        rollStart = 0
        set({ rolling: false, g: { ...get().g!, dice: next.dice, rolls: next.rolls } })
        sfx.diceLand()
        if (fx.moves.length) await sleep(420)
      }
      for (const m of fx.moves) {
        for (let k = 1; k < m.path.length; k++) {
          const cur = get().g!
          set({ g: { ...cur, players: cur.players.map(p => p.id === m.who ? { ...p, pos: m.path[k], inJail: false } : p) } })
          sfx.hop(k - 1)
          await sleep(180)
        }
        await sleep(140)
      }
    }
    rollStart = 0
    set({ g: { ...next, events: fx?.events ?? [] }, busy: false, rolling: false })
    flush()
    const me = get().online?.me
    if (!fresh && prev && me != null && next.phase !== 'over' && actor(next) === me && (actor(prev) !== me || prev.phase !== next.phase)) sfx.turn()
    if (fresh && get().screen === 'lobby') set({ screen: 'game', sheet: null })
  }
  const on = () => !!get().online

  // pick up the room we were in before a reload
  if (savedRoom) setTimeout(async () => {
    try {
      const r = await rooms.poll(savedRoom.id, savedRoom.key, 0)
      if (!('same' in r) && r.status !== 'closed') enter(savedRoom.key, r)
      else save(ROOM, null)
    } catch (e) { if (e instanceof ApiError && e.status !== 0) save(ROOM, null) }
  }, 0)

  return {
    screen: urlCode ? 'online' : 'home', setupMode: 'bots',
    g: savedRoom ? null : saved,
    online: null, joinCode: urlCode, profile: initialProfile,
    settings: initialSettings,
    busy: false, rolling: false, pops: [], confetti: 0, sheet: null, toast: null,
    go: screen => { set({ screen, sheet: null }); if (screen === 'game') setTimeout(schedule, 300) },
    set: p => set(p),
    setSettings: p => {
      const s = { ...get().settings, ...p }
      set({ settings: s }); save(PREFS, s)
      setSound(s.sound); setHaptics(s.haptics)
      if (p.haptics) haptic('success', true)
    },
    start: setup => {
      if (get().online) get().leaveRoom()
      const g = newGame(setup)
      set({ g, screen: 'game', sheet: null, busy: false, pops: [] })
      save(SAVE, g)
      setTimeout(schedule, 500)
    },
    quit: () => { if (get().online) return get().leaveRoom(); if (botTimer) clearTimeout(botTimer); set({ g: null, screen: 'home', sheet: null, busy: false }); save(SAVE, null) },
    act: fn => human(fn),
    roll: () => {
      const g = get().g; if (!g || get().busy || get().rolling) return
      if (g.phase !== 'roll' && g.phase !== 'jail') return
      if (on()) { rollStart = Date.now(); sfx.dice(); set({ rolling: true }); send({ t: 'roll' }); return }
      sfx.dice()
      set({ rolling: true })
      setTimeout(() => {
        set({ rolling: false })
        sfx.diceLand()
        const m = commit(d => roll(d)) as number | null
        if (m) animate({ steps: m, dir: 1 }); else schedule()
      }, 520)
    },
    card: (quizOk = false) => {
      if (get().busy) return
      if (on()) { send({ t: 'card', ok: quizOk }); return }
      const m = commit(d => applyCard(d, quizOk)) as Move | null
      if (m) animate({ ...m }); else schedule()
    },
    buy: () => { if (on()) send({ t: 'buy' }); else human(buy) },
    decline: () => { sfx.gavel(); if (on()) send({ t: 'decline' }); else human(startAuction) },
    bid: amount => { sfx.gavel(); if (on()) send({ t: 'bid', amount }); else human(d => bid(d, amount)) },
    pass: () => { if (on()) send({ t: 'pass' }); else human(passBid) },
    bail: () => { if (on()) send({ t: 'bail' }); else human(payBail) },
    jailCard: () => { if (on()) send({ t: 'jailCard' }); else human(useJailCard) },
    endTurn: () => { set({ sheet: null }); if (on()) send({ t: 'endTurn' }); else human(endTurn) },
    settle: () => { if (on()) send({ t: 'settle' }); else human(settleDebt) },
    goBankrupt: () => {
      if (on()) { send({ t: 'bankrupt' }); return }
      const g = get().g; if (!g) return; const who = g.debts[0]?.from; if (who == null) return; human(d => bankrupt(d, who))
    },
    build: (pid, i) => { if (on()) send({ t: 'build', i }); else human(d => build(d, pid, i)) },
    sell: (pid, i) => { if (on()) send({ t: 'sell', i }); else human(d => sellBuilding(d, pid, i)) },
    mortgage: (pid, i) => { if (on()) send({ t: 'mortgage', i }); else human(d => mortgage(d, pid, i)) },
    unmortgage: (pid, i) => { if (on()) send({ t: 'unmortgage', i }); else human(d => unmortgage(d, pid, i)) },
    propose: async t => {
      const g = get().g; if (!g) return null
      if (on()) {
        const r = await send({ t: 'propose', trade: t })
        if (r) { if (r.ok) sfx.good(); else sfx.bad() }
        return r
      }
      const target = g.players[t.to]
      if (target.bot) {
        const r = botAccepts(g, t)
        if (r.ok) { commit(d => executeTrade(d, t)); sfx.good() } else sfx.bad()
        return r
      }
      // another person at the table: the offer waits for their answer
      commit(d => { d.trade = t })
      return null
    },
    answerTrade: ok => {
      if (on()) { send({ t: 'answer', ok }).then(() => ok ? sfx.good() : sfx.bad()); return }
      const g = get().g; if (!g?.trade) return
      const t = g.trade
      commit(d => {
        d.trade = null
        if (ok) executeTrade(d, t)
        else d.log.push({ id: ++d.seq, kind: 'info', who: t.to, text: `${d.players[t.to].name} amekataa ofa ya ${d.players[t.from].name}.` })
      })
      if (ok) sfx.good(); else sfx.bad()
      schedule()
    },
    say: text => set({ toast: { id: Date.now(), text } }),

    setProfile: p => { const profile = { ...get().profile, ...p }; set({ profile }); save(PROFILE, profile) },
    createRoom: async rules => {
      const { name, token, color } = get().profile
      const r = await rooms.create({ name, token, color, rules })
      enter(r.key, r.room)
    },
    joinRoom: async code => {
      const { name, token, color } = get().profile
      const r = await rooms.join({ code, name, token, color })
      set({ joinCode: null })
      enter(r.key, r.room)
    },
    lobby: async body => {
      const o = get().online; if (!o) return
      try { receive(await rooms.lobby(o.id, o.key, body)) } catch (e: any) { get().say(e?.message || 'Imeshindikana'); sfx.bad() }
    },
    startRoom: async () => {
      const o = get().online; if (!o) return
      try { receive(await rooms.start(o.id, o.key)) } catch (e: any) { get().say(e?.message || 'Imeshindikana'); sfx.bad() }
    },
    leaveRoom: () => {
      const o = get().online; if (!o) return
      rooms.leave(o.id, o.key).catch(() => {})
      dropRoom()
    },
  }
})

// keep bots moving if the tab was reloaded mid-game
export const resumeBots = () => setTimeout(() => useGame.getState().go(useGame.getState().screen), 0)

// dev-only handle for testing scenarios from the console
if (import.meta.env.DEV) (window as any).__bp = useGame
