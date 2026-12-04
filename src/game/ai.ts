// Kompyuta — simple but sensible bot players.
import { BOARD, GROUPS, OWNABLE, STATIONS, UTILITIES, mortgageValue, unmortgageCost } from './board.js'
import {
  type Game, type Trade, active, canBuild, canMortgage, canSell, groupHasBuildings, ownedBy, ownsGroup, tradeError, tradeable,
} from './engine.js'

const opponentsBuilt = (g: Game, pid: number) => OWNABLE.some(i => g.props[i].owner != null && g.props[i].owner !== pid && g.props[i].houses > 0)
export const reserve = (g: Game, pid: number) => opponentsBuilt(g, pid) ? 260_000 : 120_000

/** How much a deed is worth to a player (price plus a premium for completing / blocking sets). */
export function worthTo(g: Game, pid: number, i: number) {
  const s = BOARD[i], price = s.price ?? 0
  let mult = 1
  const members = s.group ? GROUPS[s.group].members : s.kind === 'station' ? STATIONS : UTILITIES
  const mine = members.filter(m => m !== i && g.props[m].owner === pid).length
  const theirs = new Map<number, number>()
  for (const m of members) { const o = g.props[m].owner; if (m !== i && o != null && o !== pid) theirs.set(o, (theirs.get(o) ?? 0) + 1) }
  if (mine === members.length - 1) mult += s.kind === 'prop' ? 0.9 : 0.35
  else if (mine > 0) mult += 0.3
  for (const n of theirs.values()) if (n === members.length - 1) mult += 0.35 // blocking someone else's set
  if (s.kind === 'utility') mult -= 0.15
  return Math.round(price * mult)
}

export function botBuy(g: Game, pid: number, i: number) {
  const p = g.players[pid], price = BOARD[i].price!
  if (p.cash < price) return false
  const left = p.cash - price
  return left >= reserve(g, pid) || (worthTo(g, pid, i) > price * 1.5 && left >= 40_000)
}

export function botBidLimit(g: Game, pid: number, i: number) {
  const p = g.players[pid]
  return Math.max(0, Math.min(p.cash - reserve(g, pid) * 0.6, worthTo(g, pid, i) * (0.85 + Math.random() * 0.3)))
}
export function botBid(g: Game, pid: number): number | null {
  const a = g.auction!; const limit = botBidLimit(g, pid, a.space)
  const step = a.bid < 100_000 ? 10_000 : 20_000
  const next = a.bid + step
  if (a.leader === pid || next > limit || next > g.players[pid].cash) return null
  return next
}

export function botJail(g: Game, pid: number): 'card' | 'pay' | 'roll' {
  const p = g.players[pid]
  if (p.jailTurns >= 2 && p.jailCards.length) return 'card'
  const unowned = OWNABLE.filter(i => g.props[i].owner == null).length
  // early in the game it pays to get out and buy; late, Segerea is a safe place to wait
  if (unowned > 8) { if (p.jailCards.length) return 'card'; if (p.cash > 300_000) return 'pay' }
  return 'roll'
}

export type BotOp = { op: 'build' | 'unmortgage' | 'sell' | 'mortgage'; i: number } | null

/** One improvement step during the bot's own turn (call repeatedly until null). */
export function botImprove(g: Game, pid: number): BotOp {
  const p = g.players[pid], keep = reserve(g, pid)
  // unmortgage what completes a set first
  for (const i of ownedBy(g, pid)) {
    if (g.props[i].mortgaged && p.cash - unmortgageCost(i) > keep * 1.6 && (BOARD[i].group ? ownsGroup(g, pid, i) : true)) return { op: 'unmortgage', i }
  }
  // build evenly on the most valuable complete set
  const sets = Object.values(GROUPS).filter(gr => gr.members.every(m => g.props[m].owner === pid)).reverse()
  for (const gr of sets) {
    const order = [...gr.members].sort((a, b) => g.props[a].houses - g.props[b].houses)
    for (const i of order) {
      if (canBuild(g, pid, i)) continue
      if (p.cash - BOARD[i].house! >= keep) return { op: 'build', i }
    }
  }
  return null
}

/** One step to raise cash when in debt; null → can't raise more (go bankrupt). */
export function botRaise(g: Game, pid: number): BotOp {
  const mine = ownedBy(g, pid)
  // mortgage loose deeds (not part of a full set) first, cheapest first
  const loose = mine.filter(i => !canMortgage(g, pid, i) && !(BOARD[i].group && ownsGroup(g, pid, i))).sort((a, b) => mortgageValue(a) - mortgageValue(b))
  if (loose.length) return { op: 'mortgage', i: loose[0] }
  const sellable = mine.filter(i => !canSell(g, pid, i)).sort((a, b) => g.props[b].houses - g.props[a].houses)
  if (sellable.length) return { op: 'sell', i: sellable[0] }
  const rest = mine.filter(i => !canMortgage(g, pid, i))
  if (rest.length) return { op: 'mortgage', i: rest[0] }
  return null
}

const offerValue = (g: Game, pid: number, props: number[], cash: number, cards: number, receiving: boolean) =>
  cash + cards * 50_000 + props.reduce((s, i) => {
    const v = receiving ? worthTo(g, pid, i) : valueOfLosing(g, pid, i)
    return s + (g.props[i].mortgaged ? v - mortgageValue(i) * 1.1 : v)
  }, 0)
/** What giving a deed away costs a player — more if it breaks their set or hands someone else a set. */
function valueOfLosing(g: Game, pid: number, i: number) {
  const s = BOARD[i]; let v = s.price ?? 0
  if (s.group && ownsGroup(g, pid, i)) v *= 2
  return v
}
function givesSet(g: Game, receiver: number, props: number[]) {
  return props.some(i => {
    const s = BOARD[i]; if (!s.group) return false
    return GROUPS[s.group].members.every(m => m === i || props.includes(m) || g.props[m].owner === receiver)
  })
}

/** Bot decides on a trade offered to it (t.to is the bot). */
export function botAccepts(g: Game, t: Trade): { ok: boolean; why: string } {
  if (tradeError(g, t)) return { ok: false, why: 'Ofa hii haiwezekani.' }
  const me = t.to
  const gain = offerValue(g, me, t.give.props, t.give.cash, t.give.cards, true)
  const loss = offerValue(g, me, t.get.props, t.get.cash, t.get.cards, false)
  let need = 1.1
  if (givesSet(g, t.from, t.get.props)) need = 1.6 // handing over a full set must be worth a lot
  if (g.players[me].cash - t.get.cash + t.give.cash < 50_000) return { ok: false, why: 'Nitabaki bila hela.' }
  if (gain >= loss * need) return { ok: true, why: 'Dili! Tumekubaliana.' }
  return { ok: false, why: gain >= loss ? 'Ongeza kidogo zaidi.' : 'Hapana, hii hainilipi.' }
}

/** Occasionally a bot asks for the one deed it needs to complete a set. */
export function botProposal(g: Game, pid: number): Trade | null {
  const p = g.players[pid]
  for (const gr of Object.values(GROUPS)) {
    const missing = gr.members.filter(m => g.props[m].owner !== pid)
    if (missing.length !== 1 || gr.members.length - missing.length < 1) continue
    const i = missing[0], owner = g.props[i].owner
    if (owner == null || owner === pid || g.players[owner].out || groupHasBuildings(g, i)) continue
    // don't ask for a deed that completes the owner's own set
    if (BOARD[i].group && ownsGroup(g, owner, i)) continue
    const price = Math.round((BOARD[i].price! * (1.4 + Math.random() * 0.4)) / 10_000) * 10_000
    if (p.cash - price < reserve(g, pid)) continue
    const t: Trade = { from: pid, to: owner, give: { props: [], cash: price, cards: 0 }, get: { props: [i], cash: 0, cards: 0 } }
    if (!tradeError(g, t)) return t
  }
  return null
}

export const botQuiz = () => Math.random() < 0.6
export { active, tradeable }
