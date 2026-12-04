// Headless check of the online layer: bots, timed-out people (autoTick) and random actions from the wrong seats.
import { newGame, netWorth } from '../src/game/engine.js'
import { actor, applyOp, autoTick, botTick, newFx, type Op } from '../src/game/net.js'
import { OWNABLE } from '../src/game/board.js'

let done = 0, stuck = 0, refused = 0, applied = 0
for (let n = 0; n < 300; n++) {
  const players = Array.from({ length: 2 + (n % 5) }, (_, i) => ({ name: 'P' + i, token: 'askari' as const, color: '#000', bot: i % 2 === 1 }))
  const g = newGame({ players, rules: { short: n % 3 === 0, lapFirst: n % 2 === 0, minutes: 0 } })
  let k = 0
  for (; k < 6000 && g.phase !== 'over'; k++) {
    const who = actor(g); if (who == null) break
    const fx = newFx()
    // a random seat throws a random action at the server — must never corrupt the game
    const seat = Math.floor(Math.random() * g.players.length)
    const ops: Op[] = [{ t: 'roll' }, { t: 'buy' }, { t: 'endTurn' }, { t: 'bid', amount: 999_999_999 }, { t: 'pass' }, { t: 'settle' }, { t: 'card', ok: true },
      { t: 'build', i: OWNABLE[k % OWNABLE.length] }, { t: 'mortgage', i: OWNABLE[k % OWNABLE.length] }, { t: 'answer', ok: true }]
    const err = applyOp(g, seat, ops[Math.floor(Math.random() * ops.length)], fx)
    if (err) refused++; else applied++
    if ((g.phase as string) === 'over') break
    const w = actor(g); if (w == null) break
    if (g.players[w].bot) botTick(g, newFx()); else autoTick(g, newFx())
    for (const p of g.players) if (p.cash < 0 && !g.debts.some(d => d.from === p.id)) throw new Error(`negative cash without a debt in game ${n}`)
  }
  if (g.phase === 'over') done++; else { stuck++; console.log('stuck', n, g.phase, g.round, g.players.map(p => netWorth(g, p.id))) }
}
console.log({ done, stuck, refused, applied })
