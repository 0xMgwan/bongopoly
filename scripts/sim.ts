// Plays many all-bot games instantly and checks invariants. Run: npm run sim [games]
import { produce, setAutoFreeze } from 'immer'
import { OWNABLE, HOUSES_IN_BANK, GHOROFA_IN_BANK } from '../src/game/board'
import { Game, land, newGame, step } from '../src/game/engine'
import { actor, botStep } from '../src/game/driver'
import { TOKENS, PLAYER_COLORS } from '../src/game/tokens'

setAutoFreeze(false)
declare const process: { argv: string[] }
const N = Number(process.argv[2] ?? 300)
let rounds = 0, wins: Record<string, number> = {}, longest = 0, timeouts = 0, phases: Record<string, number> = {}

function check(g: Game, where: string) {
  for (const p of g.players) if (!p.out && p.cash < 0) throw new Error(`${where}: ${p.name} cash ${p.cash}`)
  let h = 0, gh = 0
  for (const i of OWNABLE) { const o = g.props[i]; if (o.houses === 5) gh++; else h += o.houses
    if (o.owner != null && g.players[o.owner].out) throw new Error(`${where}: out player owns ${i}`)
    if (o.mortgaged && o.houses) throw new Error(`${where}: mortgaged with houses ${i}`) }
  if (h + g.housesLeft !== HOUSES_IN_BANK || gh + g.ghorofaLeft !== GHOROFA_IN_BANK) throw new Error(`${where}: building supply ${h}+${g.housesLeft} ${gh}+${g.ghorofaLeft}`)
}

for (let n = 0; n < N; n++) {
  const count = 2 + (n % 5)
  const short = n % 3 === 0
  let g = newGame({ rules: { short, lapFirst: n % 2 === 0, minutes: 0 }, players: Array.from({ length: count }, (_, i) => ({ name: `Bot${i}`, token: TOKENS[i].id, color: PLAYER_COLORS[i], bot: true })) })
  let k = 0
  while (g.phase !== 'over' && k < 40_000) {
    k++
    phases[g.phase] = (phases[g.phase] ?? 0) + 1
    if (g.trade) { g = produce(g, d => { d.trade = null }); continue }
    let mv: ReturnType<typeof botStep> = null
    g = produce(g, d => { mv = botStep(d) })
    if (mv) {
      const m = mv as { steps: number; dir: 1 | -1 }
      g = produce(g, d => { for (let s = 0; s < m.steps; s++) step(d, m.dir); land(d) })
    }
    g = produce(g, d => { d.events = [] })
    check(g, `game ${n} step ${k} phase ${g.phase}`)
    if (actor(g) == null && g.phase !== 'over') throw new Error(`no actor in phase ${g.phase}`)
  }
  if (g.phase !== 'over') { timeouts++; continue }
  rounds += g.round; longest = Math.max(longest, g.round)
  wins[`p${g.winner}`] = (wins[`p${g.winner}`] ?? 0) + 1
}
console.log({ games: N, avgRounds: +(rounds / (N - timeouts)).toFixed(1), longest, timeouts, wins })
