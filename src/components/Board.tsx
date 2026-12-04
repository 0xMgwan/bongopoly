import { motion } from 'framer-motion'
import { memo } from 'react'
import { BOARD, GROUPS, Space, cellOf, tshShort } from '../game/board'
import type { Game } from '../game/engine'
import { useGame } from '../store'
import { DicePair, KANGA_H, KANGA_V, Logo, Skyline } from './brand'
import { Icon, Piece } from './icons'

// Board geometry in "units": corners are 1.55 units, the 9 inner squares 1 unit each.
const C = 1.55, TOTAL = 9 + 2 * C
const start = (k: number) => (k === 0 ? 0 : k === 10 ? C + 9 : C + k - 1)
const width = (k: number) => (k === 0 || k === 10 ? C : 1)
const pct = (u: number) => `${(u / TOTAL) * 100}%`

function spotFor(i: number, k: number, n: number, jailed: boolean) {
  const { r, c } = cellOf(i)
  let cx = start(c) + width(c) / 2, cy = start(r) + width(r) / 2
  if (i === 10) {
    // Segerea: prisoners behind the bars (inner square), visitors on Njia ya Wageni (outer L)
    if (jailed) { cx = start(10) + 0.62; cy = start(10) + 0.6 } else { const along = (k % 4) * 0.36; return { x: start(10) + 1.32, y: start(10) + 0.25 + along } }
  }
  const per = n > 4 ? 3 : 2
  const col = k % per, row = Math.floor(k / per), rows = Math.ceil(n / per)
  const step = n > 4 ? 0.3 : 0.36
  const dx = n === 1 ? 0 : (col - (Math.min(n, per) - 1) / 2) * step
  const dy = n === 1 ? 0 : (row - (rows - 1) / 2) * step
  return { x: cx + dx, y: cy + dy }
}

const Tile = memo(function Tile({ s, owner, houses, mortgaged, here, onTap }: { s: Space; owner: string | null; houses: number; mortgaged: boolean; here: boolean; onTap: (i: number) => void }) {
  const { r, c, side } = cellOf(s.i)
  const grp = s.group ? GROUPS[s.group] : null
  const style: React.CSSProperties = { gridRow: r + 1, gridColumn: c + 1 }
  const words = s.short.split(' ')
  const label = <div className="t-name">{words.map((w, k) => <span key={k}>{w}</span>)}</div>
  let body: JSX.Element
  if (side === 'corner') body = <Corner i={s.i} />
  else if (s.kind === 'prop') body = <>
    <div className="t-strip" style={{ background: grp!.color, ['--kp' as any]: side === 'left' || side === 'right' ? KANGA_V : KANGA_H }}>
      {houses === 5 ? <i className="t-hotel" /> : Array.from({ length: houses }, (_, k) => <i key={k} className="t-house" />)}
    </div>
    <div className="t-body">{label}<div className="t-price">{tshShort(s.price!)}</div></div>
  </>
  else if (s.kind === 'station') body = <div className="t-body station"><small>Kituo</small>{label}<Icon name="bus" size={16} fill="#fffdf8" /><div className="t-price">{tshShort(s.price!)}</div></div>
  else if (s.kind === 'utility') body = <div className="t-body"><small>{s.i === 12 ? 'Umeme' : 'Maji'}</small>{label}<Icon name={s.i === 12 ? 'plug' : 'drop'} size={15} fill="#f5b800" /><div className="t-price">{tshShort(s.price!)}</div></div>
  else if (s.kind === 'tax') body = <div className="t-body">{label}<Icon name={s.i === 4 ? 'notes' : 'coins'} size={15} /><div className="t-price">LIPA {tshShort(s.tax!)}</div></div>
  else if (s.kind === 'chance') body = <div className="t-body chance"><small>Cheza</small><div className="t-name"><span>BAHATI</span><span>NASIBU</span></div><Icon name="question" size={14} fill="#fdbe5f" /></div>
  else body = <div className="t-body"><div className="t-name"><span>VITUKO</span><span>VYA</span><span>MAISHA</span></div><Icon name="hands" size={15} fill="#fdbe5f" /></div>
  return (
    <button className={`tile ${side === 'corner' ? 'cnr' : side} k-${s.kind}${mortgaged ? ' mort' : ''}${here ? ' here' : ''}`} style={style} onClick={() => onTap(s.i)} aria-label={s.name}>
      {body}
      {owner && <i className="t-owner" style={{ background: owner }} />}
      {mortgaged && <i className="t-mort">REHANI</i>}
    </button>
  )
})

function Corner({ i }: { i: number }) {
  if (i === 0) return <div className="corner go"><small>Chukua mshahara wa 200,000tsh kila ukivuka hapa</small><b>NENDA</b><svg viewBox="0 0 24 24" className="go-arrow"><path d="M12 3v17M6 14l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
  if (i === 10) return <div className="corner jail"><div className="bars"><b>SEGEREA</b></div><span className="visit-r">NJIA YA WAGENI</span></div>
  if (i === 20) return <div className="corner park"><svg viewBox="0 0 60 60" className="island"><circle cx="30" cy="30" r="27" fill="#9fd3f2" stroke="#141414" strokeWidth="2.5" /><path d="M5 38c10-4 40-4 50 0v4a27 27 0 0 1-50 0Z" fill="#45a6de" /><path d="M14 40c6-6 22-6 30 0Z" fill="#141414" /><path d="M28 40c0-8 1-13 4-18M32 22c-4-4-9-4-12-1 4-1 8 0 12 1Zm0 0c2-5 8-6 11-3-4 0-7 1-11 3Zm0 0c-1-4 0-7 4-9-1 3-2 6-4 9Z" stroke="#141414" strokeWidth="2" fill="#141414" /></svg><b>MAPUMZIKO ZANZIBAR</b></div>
  return <div className="corner gojail"><b>NENDA</b><b>SEGEREA</b><svg viewBox="0 0 24 24" className="gj-arrow"><path d="M4 4l15 15M19 9v10H9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
}

export function Board({ g }: { g: Game }) {
  const rolling = useGame(s => s.rolling)
  const setSheet = (space: number) => {
    const s = BOARD[space]
    if (s.price) useGame.getState().set({ sheet: { k: 'deed', space } })
    else useGame.getState().say(s.kind === 'tax' ? `${s.name}: lipa benki ${s.tax!.toLocaleString()}tsh` : s.kind === 'chance' || s.kind === 'chest' ? `${s.name}: okota kadi` : s.kind === 'jail' ? 'Segerea — ukitua kwa kete unapita Njia ya Wageni tu' : s.kind === 'gotojail' ? 'Nenda Segerea moja kwa moja!' : s.kind === 'parking' ? 'Mapumziko Zanzibar — pumzika' : 'NENDA — chukua mshahara wa 200,000tsh')
  }
  const p = g.players[g.turn]
  // group pieces per space so they share the square neatly
  const at = new Map<string, number[]>()
  for (const pl of g.players) if (!pl.out) { const key = pl.pos === 10 && pl.inJail ? 'jail' : String(pl.pos); at.set(key, [...(at.get(key) ?? []), pl.id]) }
  const last = [...g.log].reverse().find(l => l.kind !== 'dice') ?? g.log[g.log.length - 1]
  return (
    <div className="board">
      <div className="board-grid">
        {BOARD.map(s => {
          const o = g.props[s.i]
          return <Tile key={s.i} s={s} owner={o?.owner != null ? g.players[o.owner].color : null} houses={o?.houses ?? 0} mortgaged={!!o?.mortgaged} here={p.pos === s.i && !p.out} onTap={setSheet} />
        })}
        <div className="center">
          <div className="center-kanga" style={{ ['--kh' as any]: KANGA_H, ['--kv' as any]: KANGA_V }} />
          <div className="slot slot-chance"><span>BAHATI NASIBU</span></div>
          <div className="slot slot-chest"><span>VITUKO VYA MAISHA</span></div>
          <div className="center-logo"><Logo size={30} sub={false} edition={null} /><div className="c-dar">DAR ES SALAAM</div></div>
          <div className="center-sky"><Skyline height={60} vehicles={false} color="var(--board-ink-soft)" dark="var(--board-ink)" /></div>
          <div className="center-mid">
            <DicePair dice={g.dice} rolling={rolling} rollKey={g.rolls} size={40} />
            {last && <motion.div key={last.id} className="center-log" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{last.text}</motion.div>}
          </div>
          <div className="center-tag">Pambana na hali yako</div>
        </div>
      </div>
      {g.players.map(pl => {
        if (pl.out) return null
        const key = pl.pos === 10 && pl.inJail ? 'jail' : String(pl.pos)
        const list = at.get(key) ?? [pl.id]
        const k = list.indexOf(pl.id)
        const { x, y } = spotFor(pl.pos, k, list.length, pl.inJail)
        const turn = pl.id === g.turn
        return (
          <motion.div key={pl.id} className={`token${turn ? ' turn' : ''}`} initial={false} animate={{ left: pct(x), top: pct(y) }} transition={{ type: 'spring', stiffness: 520, damping: 30 }} style={{ zIndex: turn ? 6 : 5 }}>
            <motion.div key={pl.pos} initial={{ y: 0 }} animate={{ y: [0, -9, 0], scale: [1, 1.12, 1] }} transition={{ duration: .2 }}>
              <Piece id={pl.token} color={pl.color} size={22} />
            </motion.div>
          </motion.div>
        )
      })}
    </div>
  )
}
