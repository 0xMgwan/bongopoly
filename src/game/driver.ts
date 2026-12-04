// Who has to act right now, and one bot decision at a time. Used by the UI store (with animation and delays)
// and by scripts/sim.ts (instant, for testing thousands of games).
import { BOARD, tsh } from './board.js'
import { botAccepts, botBid, botBuy, botImprove, botJail, botProposal, botQuiz, botRaise, type BotOp } from './ai.js'
import {
  type Game, type Move, applyCard, auctionBidder, bankrupt, bid, build, buy, cur, endTurn, executeTrade, log, mortgage,
  passBid, payBail, roll, sellBuilding, settleDebt, startAuction, unmortgage, useJailCard,
} from './engine.js'

/** The player whose decision the game is waiting for. */
export function actor(g: Game): number | null {
  if (g.phase === 'over') return null
  if (g.trade) return g.trade.to
  if (g.phase === 'debt') return g.debts[0]?.from ?? null
  if (g.phase === 'auction') return auctionBidder(g)
  return g.turn
}

export function runOp(g: Game, pid: number, op: NonNullable<BotOp>) {
  if (op.op === 'build') build(g, pid, op.i)
  else if (op.op === 'sell') sellBuilding(g, pid, op.i)
  else if (op.op === 'mortgage') mortgage(g, pid, op.i)
  else unmortgage(g, pid, op.i)
}

function improve(g: Game, pid: number) {
  for (let k = 0; k < 30; k++) { const op = botImprove(g, pid); if (!op) break; runOp(g, pid, op) }
}

/** Bot-to-bot trades are settled at once; an offer to a human waits in g.trade for their answer. */
function maybePropose(g: Game, pid: number) {
  if (Math.random() > 0.25) return
  const t = botProposal(g, pid); if (!t) return
  const key = `${pid}-${t.get.props[0]}`
  if (g.asked[key] && g.round - g.asked[key] < 4) return
  g.asked[key] = g.round
  const target = g.players[t.to]
  if (target.bot) {
    const r = botAccepts(g, t)
    log(g, `${g.players[pid].name} amemwomba ${target.name} ${BOARD[t.get.props[0]].name} kwa ${tsh(t.give.cash)} — ${r.ok ? 'amekubali' : 'amekataa'}.`, 'info', pid)
    if (r.ok) executeTrade(g, t)
  } else g.trade = t
}

/** Perform one decision for the bot that must act. Returns a move to animate (then call land), or null. */
export function botStep(g: Game): Move | null {
  const pid = actor(g); if (pid == null) return null
  const p = g.players[pid]
  if (g.trade) { // a bot answering a human's offer is handled by the store; nothing here
    return null
  }
  switch (g.phase) {
    case 'jail': {
      const d = botJail(g, pid)
      if (d === 'card') useJailCard(g); else if (d === 'pay') payBail(g)
      if ((g.phase as string) === 'roll') return botStep(g)
      const n = roll(g); return n ? { steps: n, dir: 1 } : null
    }
    case 'roll': {
      improve(g, pid); maybePropose(g, pid)
      if (g.trade) return null
      const n = roll(g); return n ? { steps: n, dir: 1 } : null
    }
    case 'buy': if (botBuy(g, pid, g.buy!)) buy(g); else startAuction(g); return null
    case 'auction': { const b = botBid(g, pid); if (b) bid(g, b); else passBid(g); return null }
    case 'card': return applyCard(g, botQuiz())
    case 'debt': {
      const d = g.debts[0]
      if (p.cash >= d.amount) { settleDebt(g); return null }
      const op = botRaise(g, pid)
      if (op) runOp(g, pid, op); else bankrupt(g, pid)
      return null
    }
    case 'end': improve(g, pid); endTurn(g); return null
  }
  return null
}

export { cur }
