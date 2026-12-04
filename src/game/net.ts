// Online play: the server owns the Game and runs it with these pure helpers (no DOM, no DB).
// Clients send an Op; the server checks it is that seat's decision, applies it, and stores
// an Fx (moves + events) so every screen can replay dice, hops, sounds and money pops.
import { botAccepts, botRaise, type BotOp } from './ai.js'
import { actor, botStep, runOp } from './driver.js'
import {
  type Ev, type Game, type Move, type Trade, applyCard, auctionBidder, bankrupt, bid, build, buy, endTurn, executeTrade,
  land, log, mortgage, passBid, payBail, roll, sellBuilding, settleDebt, startAuction, step, tradeError, unmortgage, useJailCard,
} from './engine.js'

export type Op =
  | { t: 'roll' } | { t: 'card'; ok?: boolean } | { t: 'buy' } | { t: 'decline' }
  | { t: 'bid'; amount: number } | { t: 'pass' } | { t: 'bail' } | { t: 'jailCard' } | { t: 'endTurn' }
  | { t: 'settle' } | { t: 'bankrupt' }
  | { t: 'build' | 'sell' | 'mortgage' | 'unmortgage'; i: number }
  | { t: 'propose'; trade: Trade } | { t: 'answer'; ok: boolean }

export type Hop = { who: number; path: number[] }
export type Fx = { events: Ev[]; moves: Hop[]; rolled: boolean; reply?: { from: number; ok: boolean; why: string } }

export const newFx = (): Fx => ({ events: [], moves: [], rolled: false })

/** Walk a move square by square (salary on NENDA happens inside step), then resolve the landing. */
export function runMove(g: Game, m: Move, fx: Fx) {
  const who = g.turn, path = [g.players[who].pos]
  for (let k = 0; k < m.steps; k++) { step(g, m.dir); path.push(g.players[who].pos) }
  fx.moves.push({ who, path })
  land(g)
}

/** Move any events the engine raised into fx. */
const drain = (g: Game, fx: Fx) => { fx.events.push(...g.events); g.events = [] }

const turnPhases = ['roll', 'jail', 'end']

/** Apply one seat's action. Returns an error message (Swahili) or null when it was applied. */
export function applyOp(g: Game, seat: number, op: Op, fx: Fx): string | null {
  if (g.phase === 'over') return 'Mchezo umekwisha'
  const me = g.players[seat]
  if (!me || me.out) return 'Umeshatoka kwenye mchezo'
  const who = actor(g)
  const mine = who === seat
  const myTurn = g.turn === seat
  const err = (() => {
    switch (op.t) {
      case 'roll': {
        if (!mine || (g.phase !== 'roll' && g.phase !== 'jail')) return 'Si zamu yako kurusha'
        fx.rolled = true
        const n = roll(g)
        if (n) runMove(g, { steps: n, dir: 1 }, fx)
        return null
      }
      case 'card': {
        if (!mine || g.phase !== 'card') return 'Hakuna kadi yako'
        const m = applyCard(g, !!op.ok)
        if (m) runMove(g, m, fx)
        return null
      }
      case 'buy': if (!mine || g.phase !== 'buy') return 'Si wakati wa kununua'; buy(g); return null
      case 'decline': if (!mine || g.phase !== 'buy') return 'Si wakati wa kununua'; startAuction(g); return null
      case 'bid': {
        if (g.phase !== 'auction' || auctionBidder(g) !== seat) return 'Si zamu yako kwenye mnada'
        const a = g.auction!
        const amount = Math.floor(Number(op.amount))
        if (!(amount > a.bid) || amount > me.cash) return 'Dau si sahihi'
        bid(g, amount); return null
      }
      case 'pass': if (g.phase !== 'auction' || auctionBidder(g) !== seat) return 'Si zamu yako kwenye mnada'; passBid(g); return null
      case 'bail': if (!mine || g.phase !== 'jail') return 'Hauko SEGEREA'; payBail(g); return null
      case 'jailCard': if (!mine || g.phase !== 'jail') return 'Hauko SEGEREA'; useJailCard(g); return null
      case 'endTurn': if (!mine || g.phase !== 'end') return 'Huwezi kumaliza zamu sasa'; endTurn(g); return null
      case 'settle': if (g.phase !== 'debt' || g.debts[0]?.from !== seat) return 'Huna deni'; settleDebt(g); return null
      case 'bankrupt': if (g.phase !== 'debt' || g.debts[0]?.from !== seat) return 'Huna deni'; bankrupt(g, seat); return null
      case 'build': case 'unmortgage': {
        const ok = (myTurn && !g.trade && (turnPhases.includes(g.phase) || g.phase === 'buy'))
        if (!ok) return 'Jenga au toa rehani wakati wa zamu yako'
        if (op.t === 'build') build(g, seat, op.i); else unmortgage(g, seat, op.i)
        return null
      }
      case 'sell': case 'mortgage': {
        const debtor = g.phase === 'debt' && g.debts[0]?.from === seat
        if (!debtor && !(myTurn && !g.trade && (turnPhases.includes(g.phase) || g.phase === 'buy'))) return 'Subiri zamu yako'
        if (op.t === 'sell') sellBuilding(g, seat, op.i); else mortgage(g, seat, op.i)
        return null
      }
      case 'propose': {
        const t = op.trade
        if (!t || t.from !== seat || !myTurn || !mine || g.trade || !turnPhases.includes(g.phase)) return 'Huwezi kutuma ofa sasa'
        const e = tradeError(g, t); if (e) return e
        const target = g.players[t.to]
        if (!target || target.out) return 'Mchezaji huyo hayupo'
        if (target.bot) {
          const r = botAccepts(g, t)
          fx.reply = { from: t.to, ok: r.ok, why: r.why }
          if (r.ok) executeTrade(g, t)
          else log(g, `${target.name} amekataa ofa ya ${me.name}.`, 'info', t.to)
        } else {
          g.trade = t
          log(g, `${me.name} amempa ${target.name} ofa ya biashara.`, 'info', seat)
        }
        return null
      }
      case 'answer': {
        const t = g.trade
        if (!t || t.to !== seat) return 'Hakuna ofa kwako'
        g.trade = null
        if (op.ok && !tradeError(g, t)) executeTrade(g, t)
        else log(g, `${me.name} amekataa ofa ya ${g.players[t.from].name}.`, 'info', seat)
        return null
      }
    }
    return 'Kitendo hakijulikani'
  })()
  drain(g, fx)
  return err
}

/** One bot decision (with its move, if any). */
export function botTick(g: Game, fx: Fx) {
  const before = g.phase
  if (before === 'roll' || before === 'jail') fx.rolled = true
  const m = botStep(g)
  if (m) runMove(g, m, fx)
  drain(g, fx)
}

/**
 * Play the most cautious move for a human who ran out of time (or dropped off):
 * roll, skip buying, pass auctions, take the card's fine, raise money only to pay debts, end the turn.
 */
export function autoTick(g: Game, fx: Fx) {
  const pid = actor(g); if (pid == null) return
  const p = g.players[pid]
  log(g, `${p.name} amechelewa — mfumo umemchezea.`, 'info', pid)
  if (g.trade) { const t = g.trade; g.trade = null; log(g, `Ofa ya ${g.players[t.from].name} imekataliwa (muda umekwisha).`, 'info', pid) }
  else switch (g.phase) {
    case 'roll': case 'jail': { fx.rolled = true; const n = roll(g); if (n) runMove(g, { steps: n, dir: 1 }, fx); break }
    case 'card': { const m = applyCard(g, false); if (m) runMove(g, m, fx); break }
    case 'buy': startAuction(g); break
    case 'auction': passBid(g); break
    case 'debt': {
      const d = g.debts[0]
      if (p.cash >= d.amount) { settleDebt(g); break }
      const op: BotOp = botRaise(g, pid)
      if (op) runOp(g, pid, op); else bankrupt(g, pid)
      break
    }
    case 'end': endTurn(g); break
  }
  drain(g, fx)
}

/** How long a person gets for the decision in front of them. */
export function thinkMs(g: Game) {
  if (g.trade) return 45_000
  switch (g.phase) {
    case 'auction': return 25_000
    case 'debt': return 120_000
    case 'card': return 50_000
    default: return 60_000
  }
}

/** Pause before a bot acts, so people can follow (longer after a walk across the board). */
export function botDelay(g: Game, fx: Fx | null) {
  const walk = fx ? fx.moves.reduce((a, m) => a + m.path.length, 0) * 190 + (fx.rolled ? 700 : 0) : 0
  const base = g.phase === 'card' ? 2600 : g.phase === 'auction' ? 1000 : g.phase === 'end' ? 900 : 1300
  return walk + base
}

export { actor }
