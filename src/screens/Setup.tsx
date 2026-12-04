import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useGame } from '../store'
import { PLAYER_COLORS, TOKENS, TokenId } from '../game/tokens'
import { START_CASH, tsh } from '../game/board'
import { Banknote } from '../components/brand'
import { Icon, Piece } from '../components/icons'
import { Seg, Sheet, Toggle } from '../components/ui'
import { sfx } from '../lib/sound'

type Row = { name: string; token: TokenId; color: string; bot: boolean }
const BOT_NAMES = ['Mzee Juma', 'Mama Ntilie', 'Bi. Mwanaisha', 'Kaka Baraka', 'Dada Neema', 'Mjomba Salim', 'Shangazi Rehema', 'Bro Kelvin', 'Fundi Hamisi']
const SETUP_KEY = 'bongopoly:setup:v1'

function defaults(mode: 'bots' | 'friends'): Row[] {
  if (mode === 'bots') return [
    { name: 'Mimi', token: 'askari', color: PLAYER_COLORS[0], bot: false },
    { name: BOT_NAMES[0], token: 'daladala', color: PLAYER_COLORS[1], bot: true },
    { name: BOT_NAMES[1], token: 'kikapu', color: PLAYER_COLORS[2], bot: true },
    { name: BOT_NAMES[2], token: 'bajaji', color: PLAYER_COLORS[3], bot: true },
  ]
  return [
    { name: 'Mchezaji 1', token: 'askari', color: PLAYER_COLORS[0], bot: false },
    { name: 'Mchezaji 2', token: 'mwenge', color: PLAYER_COLORS[1], bot: false },
    { name: 'Mchezaji 3', token: 'mnazi', color: PLAYER_COLORS[2], bot: false },
  ]
}

export function Setup() {
  const s = useGame()
  const mode = s.setupMode
  const [rows, setRows] = useState<Row[]>(() => {
    try { const v = JSON.parse(localStorage.getItem(`${SETUP_KEY}:${mode}`) || 'null'); if (Array.isArray(v) && v.length >= 2) return v } catch { /* */ }
    return defaults(mode)
  })
  const [short, setShort] = useState(false)
  const [lapFirst, setLapFirst] = useState(true)
  const [minutes, setMinutes] = useState<'0' | '30' | '60' | '90'>('0')
  const [pick, setPick] = useState<number | null>(null)
  useEffect(() => { try { localStorage.setItem(`${SETUP_KEY}:${mode}`, JSON.stringify(rows)) } catch { /* */ } }, [rows])

  const used = new Set(rows.map(r => r.token))
  const freeToken = () => TOKENS.find(t => !used.has(t.id))!.id
  const freeColor = () => PLAYER_COLORS.find(c => !rows.some(r => r.color === c))!
  const add = () => {
    if (rows.length >= 10) return
    const bot = mode === 'bots'
    const name = bot ? BOT_NAMES.find(n => !rows.some(r => r.name === n)) ?? `Kompyuta ${rows.length}` : `Mchezaji ${rows.length + 1}`
    setRows([...rows, { name, token: freeToken(), color: freeColor(), bot }]); sfx.tap()
  }
  const upd = (i: number, p: Partial<Row>) => setRows(rows.map((r, k) => k === i ? { ...r, ...p } : r))
  const del = (i: number) => rows.length > 2 && setRows(rows.filter((_, k) => k !== i))
  const humans = rows.filter(r => !r.bot).length
  const ok = rows.length >= 2 && humans >= 1 && rows.every(r => r.name.trim())

  return (
    <div className="app">
      <div className="g-head">
        <button className="icon-btn" onClick={() => s.go('home')} aria-label="Rudi"><Icon name="back" size={22} /></button>
        <div className="grow"><div className="g-title">{mode === 'bots' ? 'Na Kompyuta' : 'Na Marafiki'}</div><div className="g-sub">Maandalizi ya mchezo</div></div>
      </div>
      <div className="screen">
        <div className="h-sec"><h2>Wachezaji</h2><span className="mute">{rows.length}/10</span></div>
        <div className="setup-list">
          <AnimatePresence initial={false}>
            {rows.map((r, i) => (
              <motion.div key={i} className="setup-row card" layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}>
                <button onClick={() => setPick(i)} aria-label="Chagua tokeni" className="tok-pick"><Piece id={r.token} color={r.color} size={44} /></button>
                <div className="grow">
                  <input className="field" value={r.name} maxLength={16} onChange={e => upd(i, { name: e.target.value })} placeholder="Jina" />
                  <div className="row" style={{ gap: 6, marginTop: 6 }}>
                    <button className={`chip${r.bot ? '' : ' gold'}`} onClick={() => upd(i, { bot: false })}><Icon name="user" size={13} />Mtu</button>
                    <button className={`chip${r.bot ? ' gold' : ''}`} onClick={() => upd(i, { bot: true })}><Icon name="bot" size={13} />Kompyuta</button>
                    <span className="tok-name mute">{TOKENS.find(t => t.id === r.token)!.name}</span>
                  </div>
                </div>
                {rows.length > 2 && <button className="icon-btn small" onClick={() => del(i)} aria-label="Ondoa"><Icon name="close" size={16} /></button>}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        {rows.length < 10 && <button className="btn block dashed" onClick={add}><Icon name="plus" size={18} />Ongeza {mode === 'bots' ? 'kompyuta' : 'mchezaji'}</button>}

        <div className="h-sec"><h2>Kanuni</h2></div>
        <div className="card rules-card">
          <Toggle on={short} onChange={setShort} label={<><b>Mchezo Mfupi</b><small>Hati 2 kila mmoja mwanzoni · nyumba 3 kisha ghorofa · unaisha mfilisi wa pili akipatikana</small></>} />
          <Toggle on={lapFirst && !short} onChange={v => setLapFirst(v)} label={<><b>Zunguka ubao kwanza</b><small>Mchezaji hawezi kununua mali kabla ya kuvuka NENDA mara moja</small></>} />
          <div className="menu-lbl"><Icon name="clock" size={18} fill="#fdbe5f" />Kikomo cha muda</div>
          <Seg value={minutes} onChange={setMinutes} options={[{ id: '0', label: 'Hakuna' }, { id: '30', label: 'Dk 30' }, { id: '60', label: 'Saa 1' }, { id: '90', label: 'Dk 90' }]} />
          <small className="mute">Muda ukiisha, mwenye thamani kubwa ya mali ndiye mshindi.</small>
        </div>

        <div className="h-sec"><h2>Mtaji wa kuanzia</h2><b>{tsh(START_CASH)}</b></div>
        <div className="mtaji">
          {([[500_000, 2], [100_000, 4], [50_000, 1], [20_000, 1], [10_000, 2], [5_000, 1], [1_000, 5]] as const).map(([d, c]) => (
            <div key={d} className="mt-note"><Banknote value={d} width={104} /><span>× {c}</span></div>
          ))}
        </div>
        <div style={{ height: 90 }} />
      </div>
      <div className="setup-go">
        <button className="btn gold block" disabled={!ok} onClick={() => s.start({ players: rows, rules: { short, lapFirst: lapFirst && !short, minutes: Number(minutes) } })}>
          <Icon name="dice" size={22} fill="#fff" />Anza mchezo
        </button>
      </div>

      <Sheet open={pick != null} onClose={() => setPick(null)} title="Chagua tokeni">
        {pick != null && <>
          <div className="tok-grid">
            {TOKENS.map(t => {
              const taken = rows.some((r, k) => k !== pick && r.token === t.id)
              return (
                <button key={t.id} className={`tok-opt${rows[pick].token === t.id ? ' on' : ''}`} disabled={taken} onClick={() => upd(pick, { token: t.id })}>
                  <Piece id={t.id} color={rows[pick].color} size={48} />
                  <b>{t.name}</b>
                  {taken && <small>Imechukuliwa</small>}
                </button>
              )
            })}
          </div>
          <div className="menu-lbl">Rangi</div>
          <div className="colors">
            {PLAYER_COLORS.map(c => { const taken = rows.some((r, k) => k !== pick && r.color === c); return <button key={c} disabled={taken} className={`color${rows[pick].color === c ? ' on' : ''}`} style={{ background: c }} onClick={() => upd(pick, { color: c })} aria-label={c} /> })}
          </div>
          <p className="hint">{TOKENS.find(t => t.id === rows[pick].token)!.desc}</p>
          <button className="btn gold block" onClick={() => setPick(null)}>Sawa</button>
        </>}
      </Sheet>
    </div>
  )
}
