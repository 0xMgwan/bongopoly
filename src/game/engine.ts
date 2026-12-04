// BONGOPOLY rules engine. Every function mutates a Game draft (the store wraps calls in immer's produce).
// Rules follow "Kitabu Cha Kanuni" (Special Edition booklet).
import {
  BAIL, BOARD, GHOROFA_IN_BANK, GO_SALARY, GROUPS, HOUSES_IN_BANK, JAIL, OWNABLE, START_CASH, STATIONS, STATION_RENT,
  UTILITIES, UTILITY_MULT, isOwnable, mortgageValue, tsh, unmortgageCost,
} from './board.js'
import { CARDS, CHANCE, CHEST, type Deck } from './cards.js'
import type { TokenId } from './tokens.js'

export type Rules = {
  short: boolean      // Kanuni za Mchezo Mfupi: 2 hati kila mmoja, nyumba 3 → ghorofa, mchezo unaisha mfilisi wa pili
  lapFirst: boolean   // "Kila mchezaji anatakiwa kuzunguka ubao mzima kwanza kabla ya kuanza kununua mali"
  minutes: number     // 0 = hakuna kikomo cha muda
}
export type Player = {
  id: number; name: string; token: TokenId; color: string; bot: boolean
  cash: number; pos: number; inJail: boolean; jailTurns: number; jailCards: Deck[]
  out: boolean; lapped: boolean; doubles: number
}
export type Owned = { owner: number | null; houses: number; mortgaged: boolean } // houses: 0–4 nyumba, 5 = ghorofa
export type Debt = { from: number; to: number | null; amount: number; reason: string }
export type Auction = { space: number; bid: number; leader: number | null; bidders: number[]; turn: number }
export type Offer = { props: number[]; cash: number; cards: number }
export type Trade = { from: number; to: number; give: Offer; get: Offer }
export type Phase = 'roll' | 'jail' | 'moving' | 'buy' | 'auction' | 'card' | 'debt' | 'end' | 'over'
export type LogKind = 'pay' | 'get' | 'jail' | 'buy' | 'card' | 'build' | 'info' | 'win' | 'dice' | 'out'
export type LogItem = { id: number; text: string; who?: number; kind: LogKind }
export type Ev =
  | { k: 'cash'; who: number; delta: number }
  | { k: 'jail'; who: number } | { k: 'free'; who: number }
  | { k: 'buy'; who: number; space: number } | { k: 'build'; who: number; space: number; level: number }
  | { k: 'card'; deck: Deck } | { k: 'doubles' } | { k: 'salary'; who: number }
  | { k: 'bankrupt'; who: number } | { k: 'win'; who: number } | { k: 'rent'; from: number; to: number; amount: number }
export type Effect = { rentMult?: number; utilityCard?: boolean; noSalary?: boolean } | null

export type Game = {
  v: 1; id: string; rules: Rules; players: Player[]; props: Record<number, Owned>
  turn: number; round: number; phase: Phase; dice: [number, number]; rolls: number; bonus: boolean
  decks: Record<Deck, string[]>; card: { id: string; deck: Deck } | null
  buy: number | null; auction: Auction | null; debts: Debt[]; trade: Trade | null; effect: Effect
  housesLeft: number; ghorofaLeft: number
  log: LogItem[]; seq: number; events: Ev[]; startedAt: number; endsAt: number | null
  winner: number | null; ranking: number[]; asked: Record<string, number>
}

export type Setup = { players: { name: string; token: TokenId; color: string; bot: boolean }[]; rules: Rules }

// ------------------------------------------------------------------ helpers
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
export const die = () => 1 + Math.floor(Math.random() * 6)
export const cur = (g: Game) => g.players[g.turn]
export const active = (g: Game) => g.players.filter(p => !p.out)
export const name = (g: Game, id: number | null) => id == null ? 'Benki' : g.players[id].name
export const maxHouses = (g: Game) => g.rules.short ? 3 : 4
export const nextLevel = (g: Game, h: number) => h >= maxHouses(g) ? 5 : h + 1
export const prevLevel = (g: Game, h: number) => h === 5 ? maxHouses(g) : h - 1

export function log(g: Game, text: string, kind: LogKind = 'info', who?: number) {
  g.log.push({ id: ++g.seq, text, kind, who })
  if (g.log.length > 120) g.log.splice(0, g.log.length - 120)
}
function money(g: Game, who: number, delta: number) {
  g.players[who].cash += delta
  if (delta) g.events.push({ k: 'cash', who, delta })
}

export const ownedBy = (g: Game, pid: number) => OWNABLE.filter(i => g.props[i].owner === pid)
export const ownsGroup = (g: Game, pid: number, i: number) => {
  const grp = BOARD[i].group; if (!grp) return false
  return GROUPS[grp].members.every(m => g.props[m].owner === pid)
}
export const groupHasBuildings = (g: Game, i: number) => {
  const grp = BOARD[i].group; if (!grp) return false
  return GROUPS[grp].members.some(m => g.props[m].houses > 0)
}
export const buildingCounts = (g: Game, pid: number) => {
  let houses = 0, ghorofa = 0
  for (const i of ownedBy(g, pid)) { const h = g.props[i].houses; if (h === 5) ghorofa++; else houses += h }
  return { houses, ghorofa }
}
/** Money a level is worth in house purchases (a ghorofa costs the houses before it plus one). */
const levelUnits = (g: Game, h: number) => h === 5 ? maxHouses(g) + 1 : h

export function netWorth(g: Game, pid: number) {
  const p = g.players[pid]; if (p.out) return 0
  let v = p.cash
  for (const i of ownedBy(g, pid)) {
    const s = BOARD[i], o = g.props[i]
    v += o.mortgaged ? (s.price ?? 0) - mortgageValue(i) : (s.price ?? 0)
    v += levelUnits(g, o.houses) * (s.house ?? 0)
  }
  return v
}
/** Cash a player could raise right now by selling every building and mortgaging everything. */
export function liquidValue(g: Game, pid: number) {
  let v = g.players[pid].cash
  for (const i of ownedBy(g, pid)) {
    const s = BOARD[i], o = g.props[i]
    v += levelUnits(g, o.houses) * Math.floor((s.house ?? 0) / 2)
    if (!o.mortgaged) v += mortgageValue(i)
  }
  return v
}

// ------------------------------------------------------------------ setup
export function newGame(setup: Setup): Game {
  const players: Player[] = setup.players.map((p, id) => ({
    id, name: p.name.trim() || `Mchezaji ${id + 1}`, token: p.token, color: p.color, bot: p.bot,
    cash: START_CASH, pos: 0, inJail: false, jailTurns: 0, jailCards: [], out: false, lapped: false, doubles: 0,
  }))
  const props: Record<number, Owned> = {}
  for (const i of OWNABLE) props[i] = { owner: null, houses: 0, mortgaged: false }
  const now = Date.now()
  const g: Game = {
    v: 1, id: Math.random().toString(36).slice(2, 10), rules: setup.rules, players, props,
    turn: 0, round: 1, phase: 'roll', dice: [1, 1], rolls: 0, bonus: false,
    decks: { chance: shuffle(CHANCE.map(c => c.id)), chest: shuffle(CHEST.map(c => c.id)) }, card: null,
    buy: null, auction: null, debts: [], trade: null, effect: null,
    housesLeft: HOUSES_IN_BANK, ghorofaLeft: GHOROFA_IN_BANK,
    log: [], seq: 0, events: [], startedAt: now, endsAt: setup.rules.minutes ? now + setup.rules.minutes * 60_000 : null,
    winner: null, ranking: [], asked: {},
  }
  log(g, `Mchezo umeanza! Kila mchezaji amepewa mtaji wa ${tsh(START_CASH)}.`)
  if (setup.rules.short) {
    // Kanuni ya kwanza: kila mchezaji anagawiwa hati miliki mbili na kuzilipia hapo hapo.
    const deck = shuffle(OWNABLE)
    for (let round = 0; round < 2; round++) for (const p of players) {
      const i = deck.pop()!; const price = BOARD[i].price!
      props[i].owner = p.id; p.cash -= price
      log(g, `${p.name} amegawiwa ${BOARD[i].name} na kulipa ${tsh(price)}.`, 'buy', p.id)
    }
    for (const p of players) p.lapped = true
  }
  if (!setup.rules.lapFirst) for (const p of players) p.lapped = true
  log(g, `${players[0].name} anaanza. Rusha kete!`)
  return g
}

// ------------------------------------------------------------------ payments
/** Pay someone (to = null → the bank). If the payer is short, the payment becomes a debt to settle. */
export function pay(g: Game, from: number, to: number | null, amount: number, reason: string) {
  if (amount <= 0) return
  const p = g.players[from]
  if (p.cash >= amount) {
    money(g, from, -amount)
    if (to != null) { money(g, to, amount); g.events.push({ k: 'rent', from, to, amount }) }
    log(g, `${p.name} amelipa ${to == null ? 'benki' : g.players[to].name} ${tsh(amount)} — ${reason}.`, 'pay', from)
  } else {
    g.debts.push({ from, to, amount, reason })
    log(g, `${p.name} anadaiwa ${tsh(amount)} (${reason}) lakini ana ${tsh(p.cash)} tu. Lazima apate hela!`, 'pay', from)
  }
}
function collect(g: Game, who: number, amount: number, reason: string) {
  money(g, who, amount)
  log(g, `${g.players[who].name} amepokea ${tsh(amount)} — ${reason}.`, 'get', who)
}

export function settleDebt(g: Game) {
  const d = g.debts[0]; if (!d) return
  const p = g.players[d.from]
  if (p.cash < d.amount) return
  g.debts.shift()
  money(g, d.from, -d.amount)
  if (d.to != null) { money(g, d.to, d.amount); g.events.push({ k: 'rent', from: d.from, to: d.to, amount: d.amount }) }
  log(g, `${p.name} amelipa deni la ${tsh(d.amount)} kwa ${name(g, d.to)}.`, 'pay', d.from)
  resume(g)
}

// ------------------------------------------------------------------ turn flow
export function startTurn(g: Game) {
  const p = cur(g)
  g.bonus = false; g.effect = null
  g.phase = p.inJail ? 'jail' : 'roll'
}

/** Roll the dice. Returns the number of steps to move, or null when the turn doesn't move. */
export function roll(g: Game, d1 = die(), d2 = die()): number | null {
  const p = cur(g)
  g.dice = [d1, d2]; g.rolls++
  const dbl = d1 === d2, total = d1 + d2
  log(g, `${p.name} amerusha ${d1} na ${d2}${dbl ? ' — nambari zinazofanana!' : ''}`, 'dice', p.id)
  if (g.phase === 'jail') {
    if (dbl) {
      p.inJail = false; p.jailTurns = 0; g.events.push({ k: 'free', who: p.id })
      log(g, `${p.name} ametoka SEGEREA kwa kupata nambari zinazofanana.`, 'jail', p.id)
    } else {
      p.jailTurns++
      if (p.jailTurns >= 3) {
        log(g, `${p.name} amekaa SEGEREA mizunguko mitatu — lazima alipe dhamana.`, 'jail', p.id)
        pay(g, p.id, null, BAIL, 'dhamana ya SEGEREA')
        p.inJail = false; p.jailTurns = 0; g.events.push({ k: 'free', who: p.id })
      } else {
        log(g, `${p.name} bado yupo SEGEREA (zamu ${p.jailTurns}/3).`, 'jail', p.id)
        g.phase = 'end'
        return null
      }
    }
    g.bonus = false
  } else if (dbl) {
    p.doubles++
    if (p.doubles >= 3) {
      log(g, `${p.name} amepata nambari zinazofanana mara 3 mfululizo — moja kwa moja SEGEREA!`, 'jail', p.id)
      sendToJail(g, p.id)
      g.phase = 'end'
      return null
    }
    g.bonus = true; g.events.push({ k: 'doubles' })
  } else g.bonus = false
  g.phase = 'moving'
  return total
}

/** Move the current player one space (dir 1 = forward). Collects salary when passing NENDA going forward. */
export function step(g: Game, dir: 1 | -1) {
  const p = cur(g)
  p.pos = (p.pos + dir + 40) % 40
  if (dir === 1 && p.pos === 0 && !g.effect?.noSalary) {
    collect(g, p.id, GO_SALARY, 'mshahara wa NENDA')
    g.events.push({ k: 'salary', who: p.id })
    if (!p.lapped) { p.lapped = true; log(g, `${p.name} amezunguka ubao mzima — sasa anaweza kununua mali.`, 'info', p.id) }
  }
}

export function sendToJail(g: Game, pid: number) {
  const p = g.players[pid]
  p.pos = JAIL; p.inJail = true; p.jailTurns = 0; p.doubles = 0
  if (pid === g.turn) g.bonus = false
  g.events.push({ k: 'jail', who: pid })
  log(g, `${p.name} amepelekwa SEGEREA!`, 'jail', pid)
}

export function rentFor(g: Game, i: number, diceTotal: number, effect: Effect): { amount: number; note: string } {
  const s = BOARD[i], o = g.props[i]
  if (o.owner == null || o.mortgaged) return { amount: 0, note: '' }
  if (s.kind === 'prop') {
    if (o.houses === 5) return { amount: s.rent![5], note: 'ghorofa' }
    if (o.houses > 0) return { amount: s.rent![o.houses], note: `nyumba ${o.houses}` }
    const full = ownsGroup(g, o.owner, i) && GROUPS[s.group!].members.every(m => !g.props[m].mortgaged)
    return { amount: s.rent![0] * (full ? 2 : 1), note: full ? 'kundi zima — kodi mara mbili' : 'kiwanja kitupu' }
  }
  if (s.kind === 'station') {
    const n = STATIONS.filter(x => g.props[x].owner === o.owner).length
    const mult = effect?.rentMult ?? 1
    return { amount: STATION_RENT[n - 1] * mult, note: `vituo ${n}${mult > 1 ? ', mara mbili' : ''}` }
  }
  const n = UTILITIES.filter(x => g.props[x].owner === o.owner).length
  if (effect?.utilityCard) return { amount: 10_000 * diceTotal, note: `10,000 × ${diceTotal}` }
  return { amount: UTILITY_MULT[n - 1] * diceTotal, note: `${UTILITY_MULT[n - 1].toLocaleString()} × ${diceTotal}` }
}

/** Resolve the space the current player is standing on. */
export function land(g: Game) {
  const p = cur(g), s = BOARD[p.pos]
  if (isOwnable(s)) {
    const o = g.props[s.i]
    if (o.owner == null) {
      if (!p.lapped) {
        log(g, `${s.name} haina mmiliki, lakini ${p.name} bado hajazunguka ubao mzima.`, 'info', p.id)
        return finish(g)
      }
      g.buy = s.i; g.phase = 'buy'
      return
    }
    if (o.owner === p.id) { log(g, `${p.name} amefika kwenye mali yake, ${s.name}.`, 'info', p.id); return finish(g) }
    if (o.mortgaged) { log(g, `${s.name} ipo rehani — hakuna kodi.`, 'info', p.id); return finish(g) }
    let total = g.dice[0] + g.dice[1]
    if (g.effect?.utilityCard) {
      const a = die(), b = die(); total = a + b; g.dice = [a, b]; g.rolls++
      log(g, `${p.name} amerusha kete kwa ajili ya kampuni: ${a} + ${b} = ${total}.`, 'dice', p.id)
    }
    const r = rentFor(g, s.i, total, g.effect)
    pay(g, p.id, o.owner, r.amount, `kodi ya ${s.name} (${r.note})`)
    return finish(g)
  }
  if (s.kind === 'tax') { pay(g, p.id, null, s.tax!, s.name); return finish(g) }
  if (s.kind === 'chance' || s.kind === 'chest') { draw(g, s.kind); return }
  if (s.kind === 'gotojail') { sendToJail(g, p.id); return finish(g) }
  if (s.kind === 'parking') log(g, `${p.name} anapumzika Zanzibar.`, 'info', p.id)
  if (s.kind === 'jail') log(g, `${p.name} anapita Njia ya Wageni.`, 'info', p.id)
  finish(g)
}

/** After a landing: settle debts first, then another roll after doubles, else the turn can end. */
export function finish(g: Game) {
  g.effect = null; g.buy = null
  resume(g)
}
function resume(g: Game) {
  checkOver(g)
  if (g.winner != null) { g.phase = 'over'; return }
  if (g.debts.length) { g.phase = 'debt'; return }
  if (g.auction) { g.phase = 'auction'; return }
  const p = cur(g)
  if (p.out) { g.phase = 'end'; return }
  g.phase = g.bonus && !p.inJail ? 'roll' : 'end'
}

export function endTurn(g: Game) {
  const p = cur(g)
  p.doubles = 0; g.bonus = false; g.effect = null
  if (g.endsAt && Date.now() >= g.endsAt) {
    log(g, 'Muda wa mchezo umekwisha! Thamani za mali zinahesabiwa…', 'win')
    return endByWorth(g)
  }
  let n = g.turn
  do { n = (n + 1) % g.players.length; if (n === 0) g.round++ } while (g.players[n].out)
  g.turn = n
  startTurn(g)
}

// ------------------------------------------------------------------ cards
function draw(g: Game, deck: Deck) {
  const id = g.decks[deck].shift()!
  const c = CARDS[id]
  if (c.action.t !== 'jailFree') g.decks[deck].push(id) // card goes back under the pile
  g.card = { id, deck }; g.phase = 'card'
  g.events.push({ k: 'card', deck })
  log(g, `${cur(g).name} ameokota kadi ya ${deck === 'chance' ? 'Bahati Nasibu' : 'Vituko vya Maisha'}.`, 'card', cur(g).id)
}

export type Move = { steps: number; dir: 1 | -1 }
/** Carry out the drawn card. Returns a move for the store to animate (then call land), or null. */
export function applyCard(g: Game, quizOk = false): Move | null {
  if (!g.card) return null
  const c = CARDS[g.card.id], a = c.action, p = cur(g)
  g.card = null
  const others = active(g).filter(o => o.id !== p.id)
  const fwdTo = (to: number): Move => ({ steps: (to - p.pos + 40) % 40 || 40, dir: 1 })
  const nextOf = (list: number[]) => list.find(x => x > p.pos) ?? list[0]
  switch (a.t) {
    case 'advance': g.phase = 'moving'; return fwdTo(a.to)
    case 'nearestStation': g.effect = { rentMult: a.double ? 2 : 1 }; g.phase = 'moving'; return fwdTo(nextOf(STATIONS))
    case 'nearestUtility': g.effect = { utilityCard: true }; g.phase = 'moving'; return fwdTo(nextOf(UTILITIES))
    case 'back': g.phase = 'moving'; return { steps: a.n, dir: -1 }
    case 'jailFree':
      p.jailCards.push(c.deck)
      log(g, `${p.name} amehifadhi kadi ya Msamaha wa Raisi.`, 'card', p.id)
      break
    case 'gotojail': sendToJail(g, p.id); break
    case 'money':
      if (a.amount > 0) collect(g, p.id, a.amount, 'kadi')
      else pay(g, p.id, null, -a.amount, 'kadi')
      break
    case 'payEach': for (const o of others) pay(g, p.id, o.id, a.amount, 'kadi ya Bahati Nasibu'); break
    case 'collectEach': for (const o of others) pay(g, o.id, p.id, a.amount, 'mchango wa harusi'); break
    case 'repairs': {
      const { houses, ghorofa } = buildingCounts(g, p.id)
      const total = houses * a.house + ghorofa * a.ghorofa
      if (total) pay(g, p.id, null, total, `nyumba ${houses}, ghorofa ${ghorofa}`)
      else log(g, `${p.name} hana majengo — hakuna cha kulipa.`, 'info', p.id)
      break
    }
    case 'payUtilityOwner': {
      const o = g.props[a.space]
      if (o.owner === p.id) log(g, `${p.name} ndiye mmiliki wa TANESCO — hakuna cha kulipa.`, 'info', p.id)
      else pay(g, p.id, o.owner != null && !o.mortgaged ? o.owner : null, a.amount, 'LUKU ya TANESCO')
      break
    }
    case 'quiz':
      if (quizOk) log(g, `${p.name} amejibu swali la Toleo Maalum kwa usahihi!`, 'get', p.id)
      else pay(g, p.id, null, a.fine, 'faini ya swali')
      break
  }
  finish(g)
  return null
}

// ------------------------------------------------------------------ buying & auctions
export function buy(g: Game) {
  const i = g.buy; if (i == null) return
  const p = cur(g), price = BOARD[i].price!
  if (p.cash < price) return
  money(g, p.id, -price)
  g.props[i].owner = p.id
  g.events.push({ k: 'buy', who: p.id, space: i })
  log(g, `${p.name} amenunua ${BOARD[i].name} kwa ${tsh(price)}.`, 'buy', p.id)
  finish(g)
}

/** Declined → the deed is auctioned; every active player may bid (booklet: "kila mchezaji anaruhusiwa kushiriki"). */
export function startAuction(g: Game) {
  const i = g.buy; if (i == null) return
  const bidders = active(g).filter(p => p.lapped).map(p => p.id)
  g.buy = null
  log(g, `${BOARD[i].name} inapigwa mnada!`, 'info')
  if (!bidders.length) { log(g, 'Hakuna anayeweza kushiriki mnada.', 'info'); return finish(g) }
  // start with the player after the one who declined
  const start = bidders.findIndex(id => id > g.turn)
  g.auction = { space: i, bid: 0, leader: null, bidders, turn: start < 0 ? 0 : start }
  g.phase = 'auction'
}
export const auctionBidder = (g: Game) => g.auction ? g.auction.bidders[g.auction.turn] : null

export function bid(g: Game, amount: number) {
  const a = g.auction; if (!a) return
  const who = a.bidders[a.turn]
  if (amount <= a.bid || g.players[who].cash < amount) return
  a.bid = amount; a.leader = who
  log(g, `${g.players[who].name} anatoa ${tsh(amount)}.`, 'info', who)
  advanceAuction(g)
}
export function passBid(g: Game) {
  const a = g.auction; if (!a) return
  const who = a.bidders[a.turn]
  log(g, `${g.players[who].name} amejitoa kwenye mnada.`, 'info', who)
  a.bidders.splice(a.turn, 1)
  if (a.turn >= a.bidders.length) a.turn = 0
  if (!a.bidders.length || (a.bidders.length === 1 && a.leader === a.bidders[0])) return closeAuction(g)
}
function advanceAuction(g: Game) {
  const a = g.auction!
  a.turn = (a.turn + 1) % a.bidders.length
  if (a.bidders.length === 1) closeAuction(g)
}
function closeAuction(g: Game) {
  const a = g.auction!
  g.auction = null
  if (a.leader != null) {
    money(g, a.leader, -a.bid)
    g.props[a.space].owner = a.leader
    g.events.push({ k: 'buy', who: a.leader, space: a.space })
    log(g, `Mnada umekwisha: ${g.players[a.leader].name} amenunua ${BOARD[a.space].name} kwa ${tsh(a.bid)}.`, 'buy', a.leader)
  } else log(g, `Hakuna aliyenunua ${BOARD[a.space].name} — inabaki benki.`, 'info')
  finish(g)
}

// ------------------------------------------------------------------ jail
export function payBail(g: Game) {
  const p = cur(g); if (!p.inJail || p.cash < BAIL) return
  money(g, p.id, -BAIL)
  p.inJail = false; p.jailTurns = 0; g.events.push({ k: 'free', who: p.id })
  log(g, `${p.name} amelipa dhamana ya ${tsh(BAIL)} na kutoka SEGEREA.`, 'jail', p.id)
  g.phase = 'roll'
}
export function useJailCard(g: Game) {
  const p = cur(g); if (!p.inJail || !p.jailCards.length) return
  const deck = p.jailCards.shift()!
  const id = (deck === 'chance' ? CHANCE : CHEST).find(c => c.action.t === 'jailFree')!.id
  g.decks[deck].push(id) // back under its pile
  p.inJail = false; p.jailTurns = 0; g.events.push({ k: 'free', who: p.id })
  log(g, `${p.name} ametumia Msamaha wa Raisi kutoka SEGEREA.`, 'jail', p.id)
  g.phase = 'roll'
}

// ------------------------------------------------------------------ building & mortgages
export function canBuild(g: Game, pid: number, i: number): string | null {
  const s = BOARD[i], o = g.props[i]
  if (s.kind !== 'prop') return 'Majengo yanajengwa kwenye viwanja tu'
  if (o.owner !== pid) return 'Si mali yako'
  if (!ownsGroup(g, pid, i)) return 'Miliki viwanja vyote vya rangi hii kwanza'
  const mem = GROUPS[s.group!].members
  if (mem.some(m => g.props[m].mortgaged)) return 'Kuna kiwanja kwenye rehani katika kundi hili'
  if (o.houses === 5) return 'Tayari kina ghorofa'
  const nxt = nextLevel(g, o.houses)
  if (mem.some(m => m !== i && g.props[m].houses < o.houses)) return 'Jenga kwa usawa — viwanja vingine kwanza'
  if (g.players[pid].cash < s.house!) return 'Hela haitoshi'
  if (nxt === 5 ? g.ghorofaLeft < 1 : g.housesLeft < 1) return nxt === 5 ? 'Maghorofa yameisha benki' : 'Nyumba zimeisha benki'
  return null
}
export function build(g: Game, pid: number, i: number) {
  if (canBuild(g, pid, i)) return
  const o = g.props[i], s = BOARD[i]
  const nxt = nextLevel(g, o.houses)
  money(g, pid, -s.house!)
  if (nxt === 5) { g.ghorofaLeft--; g.housesLeft += o.houses } else g.housesLeft--
  o.houses = nxt
  g.events.push({ k: 'build', who: pid, space: i, level: nxt })
  log(g, `${g.players[pid].name} amejenga ${nxt === 5 ? 'ghorofa' : 'nyumba'} ${s.name} (${tsh(s.house!)}).`, 'build', pid)
}
export function canSell(g: Game, pid: number, i: number): string | null {
  const s = BOARD[i], o = g.props[i]
  if (o.owner !== pid || o.houses === 0) return 'Hakuna jengo'
  if (GROUPS[s.group!].members.some(m => m !== i && g.props[m].houses > o.houses)) return 'Uza kwa usawa — viwanja vingine kwanza'
  return null
}
export function sellBuilding(g: Game, pid: number, i: number) {
  if (canSell(g, pid, i)) return
  const o = g.props[i], s = BOARD[i]
  const half = Math.floor(s.house! / 2)
  if (o.houses === 5) {
    const back = Math.min(maxHouses(g), g.housesLeft) // houses the bank can give back
    g.ghorofaLeft++; g.housesLeft -= back
    const dropped = maxHouses(g) + 1 - back
    money(g, pid, half * dropped)
    o.houses = back
    log(g, `${g.players[pid].name} ameuza ghorofa ${s.name} benki.`, 'build', pid)
  } else {
    o.houses--; g.housesLeft++
    money(g, pid, half)
    log(g, `${g.players[pid].name} ameuza nyumba ${s.name} benki kwa ${tsh(half)}.`, 'build', pid)
  }
}
export function canMortgage(g: Game, pid: number, i: number): string | null {
  const o = g.props[i]
  if (o.owner !== pid) return 'Si mali yako'
  if (o.mortgaged) return 'Tayari ipo rehani'
  if (groupHasBuildings(g, i)) return 'Uza majengo ya kundi hili kwanza'
  return null
}
export function mortgage(g: Game, pid: number, i: number) {
  if (canMortgage(g, pid, i)) return
  g.props[i].mortgaged = true
  money(g, pid, mortgageValue(i))
  log(g, `${g.players[pid].name} ameweka ${BOARD[i].name} rehani na kupata ${tsh(mortgageValue(i))}.`, 'get', pid)
}
export function unmortgage(g: Game, pid: number, i: number) {
  const o = g.props[i]
  if (o.owner !== pid || !o.mortgaged || g.players[pid].cash < unmortgageCost(i)) return
  o.mortgaged = false
  money(g, pid, -unmortgageCost(i))
  log(g, `${g.players[pid].name} ametoa ${BOARD[i].name} rehani kwa ${tsh(unmortgageCost(i))} (110%).`, 'pay', pid)
}

// ------------------------------------------------------------------ trading
export const tradeable = (g: Game, pid: number) => ownedBy(g, pid).filter(i => !groupHasBuildings(g, i))
export function tradeError(g: Game, t: Trade): string | null {
  const a = g.players[t.from], b = g.players[t.to]
  if (a.out || b.out) return 'Mchezaji ametoka'
  if (!t.give.props.length && !t.get.props.length && !t.give.cash && !t.get.cash && !t.give.cards && !t.get.cards) return 'Ofa tupu'
  if (t.give.props.some(i => g.props[i].owner !== a.id || groupHasBuildings(g, i))) return 'Mali hizi haziwezi kuuzwa'
  if (t.get.props.some(i => g.props[i].owner !== b.id || groupHasBuildings(g, i))) return 'Mali hizi haziwezi kuuzwa'
  if (t.give.cash > a.cash) return `${a.name} hana hela ya kutosha`
  if (t.get.cash > b.cash) return `${b.name} hana hela ya kutosha`
  if (t.give.cards > a.jailCards.length || t.get.cards > b.jailCards.length) return 'Kadi za msamaha hazitoshi'
  const fee = (list: number[]) => list.filter(i => g.props[i].mortgaged).reduce((s, i) => s + Math.round(mortgageValue(i) * 0.1), 0)
  if (a.cash - t.give.cash + t.get.cash < fee(t.get.props)) return `${a.name} hawezi kulipa 10% ya rehani`
  if (b.cash - t.get.cash + t.give.cash < fee(t.give.props)) return `${b.name} hawezi kulipa 10% ya rehani`
  return null
}
export function executeTrade(g: Game, t: Trade) {
  if (tradeError(g, t)) return
  const a = g.players[t.from], b = g.players[t.to]
  const move = (list: number[], to: Player) => {
    for (const i of list) {
      g.props[i].owner = to.id
      if (g.props[i].mortgaged) { // booklet: the buyer pays 10% of the mortgage to complete ownership
        const f = Math.round(mortgageValue(i) * 0.1)
        money(g, to.id, -f)
        log(g, `${to.name} amelipa benki ${tsh(f)} (10%) kwa ${BOARD[i].name} iliyo rehani.`, 'pay', to.id)
      }
    }
  }
  money(g, a.id, t.get.cash - t.give.cash); money(g, b.id, t.give.cash - t.get.cash)
  move(t.give.props, b); move(t.get.props, a)
  for (let k = 0; k < t.give.cards; k++) b.jailCards.push(a.jailCards.shift()!)
  for (let k = 0; k < t.get.cards; k++) a.jailCards.push(b.jailCards.shift()!)
  const desc = (o: Offer) => [...o.props.map(i => BOARD[i].name), o.cash ? tsh(o.cash) : '', o.cards ? `kadi ${o.cards} ya msamaha` : ''].filter(Boolean).join(', ') || 'hakuna kitu'
  log(g, `Biashara: ${a.name} ametoa ${desc(t.give)} kwa ${b.name} badala ya ${desc(t.get)}.`, 'buy', a.id)
}

// ------------------------------------------------------------------ bankruptcy & the end
export function bankrupt(g: Game, pid: number) {
  const p = g.players[pid]
  const d = g.debts.find(x => x.from === pid)
  const to = d ? d.to : null
  // sell every building to the bank at half price
  for (const i of ownedBy(g, pid)) {
    const o = g.props[i]
    if (o.houses) {
      const units = levelUnits(g, o.houses)
      p.cash += units * Math.floor(BOARD[i].house! / 2)
      if (o.houses === 5) g.ghorofaLeft++; else g.housesLeft += o.houses
      o.houses = 0
    }
  }
  if (to != null) {
    const c = g.players[to]
    if (p.cash > 0) money(g, to, p.cash)
    for (const i of ownedBy(g, pid)) {
      g.props[i].owner = to
      if (g.props[i].mortgaged) {
        const f = Math.round(mortgageValue(i) * 0.1)
        if (c.cash >= f) money(g, to, -f)
      }
    }
    c.jailCards.push(...p.jailCards)
    log(g, `${p.name} amefilisika! ${c.name} amechukua hela, hati miliki na kadi zake zote.`, 'out', pid)
  } else {
    for (const i of ownedBy(g, pid)) g.props[i] = { owner: null, houses: 0, mortgaged: false }
    for (const deck of p.jailCards) {
      const id = (deck === 'chance' ? CHANCE : CHEST).find(c => c.action.t === 'jailFree')!.id
      g.decks[deck].push(id)
    }
    log(g, `${p.name} amefilisiwa na benki! Mali zake zote zimerudi benki.`, 'out', pid)
  }
  p.cash = 0; p.jailCards = []; p.out = true; p.inJail = false
  g.events.push({ k: 'bankrupt', who: pid })
  g.ranking.unshift(pid)
  g.debts = g.debts.filter(x => x.from !== pid && x.to !== pid)
  if (g.auction) {
    const a = g.auction
    const idx = a.bidders.indexOf(pid)
    if (idx >= 0) { a.bidders.splice(idx, 1); if (a.turn >= a.bidders.length) a.turn = 0 }
    if (a.leader === pid) { a.leader = null; a.bid = 0 }
  }
  if (pid === g.turn) g.bonus = false
  resume(g)
}

function checkOver(g: Game) {
  if (g.winner != null) return
  const left = active(g)
  if (left.length <= 1) {
    g.winner = left[0]?.id ?? g.ranking[0]
    g.ranking = [g.winner, ...g.ranking.filter(x => x !== g.winner)]
    g.events.push({ k: 'win', who: g.winner })
    log(g, `${g.players[g.winner].name} ameshinda BONGOPOLY!`, 'win', g.winner)
    return
  }
  // Kanuni ya tatu: mchezo mfupi unaisha pale mchezaji wa pili anapofilisika.
  if (g.rules.short && g.players.length - left.length >= 2) {
    log(g, 'Mchezaji wa pili amefilisika — mchezo mfupi umekwisha! Thamani za mali zinahesabiwa…', 'win')
    endByWorth(g)
  }
}
export function endByWorth(g: Game) {
  const left = active(g).sort((a, b) => netWorth(g, b.id) - netWorth(g, a.id))
  g.winner = left[0].id
  g.ranking = [...left.map(p => p.id), ...g.ranking.filter(x => !left.some(p => p.id === x))]
  g.events.push({ k: 'win', who: g.winner })
  log(g, `${g.players[g.winner].name} ameshinda kwa thamani ya ${tsh(netWorth(g, g.winner))}!`, 'win', g.winner)
  g.phase = 'over'
}
export { JAIL }
