// Cheza Mtandaoni: open a room or join one with a 4-letter code, then wait in the lobby.
import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { useGame } from '../store'
import { PLAYER_COLORS, TOKENS, type TokenId } from '../game/tokens'
import { Icon, Piece } from '../components/icons'
import { Seg, Sheet, Toggle } from '../components/ui'
import { sfx } from '../lib/sound'

function PiecePicker({ open, onClose, token, color, taken, onPick }: {
  open: boolean; onClose: () => void; token: TokenId; color: string
  taken: { tokens: Set<string>; colors: Set<string> }; onPick: (p: { token?: TokenId; color?: string }) => void
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Chagua tokeni">
      <div className="tok-grid">
        {TOKENS.map(t => {
          const used = taken.tokens.has(t.id)
          return (
            <button key={t.id} className={`tok-opt${token === t.id ? ' on' : ''}`} disabled={used} onClick={() => onPick({ token: t.id })}>
              <Piece id={t.id} color={color} size={48} />
              <b>{t.name}</b>
              {used && <small>Imechukuliwa</small>}
            </button>
          )
        })}
      </div>
      <div className="menu-lbl">Rangi</div>
      <div className="colors">
        {PLAYER_COLORS.map(c => <button key={c} disabled={taken.colors.has(c)} className={`color${color === c ? ' on' : ''}`} style={{ background: c }} onClick={() => onPick({ color: c })} aria-label={c} />)}
      </div>
      <p className="hint">{TOKENS.find(t => t.id === token)!.desc}</p>
      <button className="btn gold block" onClick={onClose}>Sawa</button>
    </Sheet>
  )
}

export function OnlineScreen() {
  const s = useGame()
  const [tab, setTab] = useState<'join' | 'create'>(s.joinCode ? 'join' : 'create')
  const [code, setCode] = useState(s.joinCode ?? '')
  const [short, setShort] = useState(false)
  const [lapFirst, setLapFirst] = useState(true)
  const [minutes, setMinutes] = useState<'0' | '30' | '60' | '90'>('60')
  const [pick, setPick] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const p = s.profile
  const okName = p.name.trim().length > 0
  const go = async () => {
    if (!okName) { setErr('Andika jina lako kwanza'); return }
    setBusy(true); setErr(null)
    try {
      if (tab === 'create') await s.createRoom({ short, lapFirst: lapFirst && !short, minutes: Number(minutes) })
      else await s.joinRoom(code)
      sfx.good()
    } catch (e: any) { setErr(e?.message || 'Imeshindikana'); sfx.bad() }
    setBusy(false)
  }
  return (
    <div className="app">
      <div className="g-head">
        <button className="icon-btn" onClick={() => { s.set({ joinCode: null }); s.go('home') }} aria-label="Rudi"><Icon name="back" size={22} /></button>
        <div className="grow"><div className="g-title">Cheza Mtandaoni</div><div className="g-sub">Kila mtu kwenye simu yake</div></div>
      </div>
      <div className="screen">
        <div className="card me-card">
          <button onClick={() => setPick(true)} aria-label="Chagua tokeni" className="tok-pick"><Piece id={p.token} color={p.color} size={52} /></button>
          <div className="grow">
            <small className="mute">Jina lako</small>
            <input className="field" value={p.name} maxLength={16} onChange={e => s.setProfile({ name: e.target.value })} placeholder="mf. Baraka" autoComplete="nickname" />
            <span className="tok-name mute">{TOKENS.find(t => t.id === p.token)!.name} · gusa tokeni kubadili</span>
          </div>
        </div>

        <div className="tabs-wrap"><Seg value={tab} onChange={v => { setTab(v); setErr(null) }} options={[{ id: 'create', label: 'Fungua chumba' }, { id: 'join', label: 'Ingia kwa msimbo' }]} /></div>

        <AnimatePresence mode="wait">
          {tab === 'join' ? (
            <motion.div key="join" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <p className="hint">Andika msimbo wa herufi 4 aliokutumia rafiki yako.</p>
              <input className="field code-field" value={code} maxLength={4} inputMode="text" autoCapitalize="characters" placeholder="ABCD"
                onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} onKeyDown={e => { if (e.key === 'Enter' && code.length === 4) go() }} />
            </motion.div>
          ) : (
            <motion.div key="create" className="card rules-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <Toggle on={short} onChange={setShort} label={<><b>Mchezo Mfupi</b><small>Hati 2 kila mmoja mwanzoni · nyumba 3 kisha ghorofa · unaisha mfilisi wa pili akipatikana</small></>} />
              <Toggle on={lapFirst && !short} onChange={setLapFirst} label={<><b>Zunguka ubao kwanza</b><small>Hakuna kununua kabla ya kuvuka NENDA mara moja</small></>} />
              <div className="menu-lbl"><Icon name="clock" size={18} fill="#fdbe5f" />Kikomo cha muda</div>
              <Seg value={minutes} onChange={setMinutes} options={[{ id: '0', label: 'Hakuna' }, { id: '30', label: 'Dk 30' }, { id: '60', label: 'Saa 1' }, { id: '90', label: 'Dk 90' }]} />
              <small className="mute">Mtandaoni tunashauri kikomo cha muda. Kila zamu ina sekunde 60; asiyecheza kwa wakati, mfumo unamchezea.</small>
            </motion.div>
          )}
        </AnimatePresence>
        {err && <div className="err-line"><Icon name="info" size={16} />{err}</div>}
        <div style={{ height: 90 }} />
      </div>
      <div className="setup-go">
        <button className="btn gold block" disabled={busy || !okName || (tab === 'join' && code.length !== 4)} onClick={go}>
          <Icon name={tab === 'create' ? 'globe' : 'next'} size={22} fill="#fff" />{busy ? 'Subiri…' : tab === 'create' ? 'Fungua chumba' : 'Ingia chumbani'}
        </button>
      </div>
      <PiecePicker open={pick} onClose={() => setPick(false)} token={p.token} color={p.color} taken={{ tokens: new Set(), colors: new Set() }} onPick={x => s.setProfile(x)} />
    </div>
  )
}

export function Lobby() {
  const s = useGame()
  const o = s.online
  const [pick, setPick] = useState(false)
  if (!o) return null
  const me = o.seats.find(x => x.seat === o.me)
  const link = `${location.origin}/?chumba=${o.code}`
  const msg = `Twende tucheze BONGOPOLY! Ingia chumbani kwa msimbo ${o.code}: ${link}`
  const share = async () => {
    try { if (navigator.share) { await navigator.share({ title: 'BONGOPOLY', text: msg }); return } } catch { return }
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank')
  }
  const copy = async () => { try { await navigator.clipboard.writeText(link); s.say('Kiungo kimenakiliwa') } catch { s.say(link) } }
  const others = o.seats.filter(x => x.seat !== o.me)
  const r = o.rules
  return (
    <div className="app">
      <div className="g-head">
        <button className="icon-btn" onClick={() => { if (confirm(o.host ? 'Ukiondoka, chumba kitafungwa kwa wote. Endelea?' : 'Ondoka chumbani?')) s.leaveRoom() }} aria-label="Ondoka"><Icon name="back" size={22} /></button>
        <div className="grow"><div className="g-title">Chumba</div><div className="g-sub">Subiri wachezaji wajiunge</div></div>
      </div>
      <div className="screen">
        <div className="card room-code">
          <small>Msimbo wa chumba</small>
          <div className="rc-letters">{o.code.split('').map((c, k) => <motion.b key={k} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: k * .06 }}>{c}</motion.b>)}</div>
          <div className="ap-row">
            <button className="btn green grow" onClick={share}><Icon name="share" size={18} fill="#fff" />Tuma WhatsApp</button>
            <button className="btn grow" onClick={copy}><Icon name="copy" size={18} fill="#fdbe5f" />Nakili kiungo</button>
          </div>
        </div>

        <div className="h-sec"><h2>Wachezaji</h2><span className="mute">{o.seats.length}/8</span></div>
        <div className="setup-list">
          <AnimatePresence initial={false}>
            {o.seats.map(x => (
              <motion.div key={`${x.seat}-${x.name}`} className="setup-row card" layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}>
                <button className="tok-pick" disabled={x.seat !== o.me} onClick={() => setPick(true)} aria-label="Tokeni"><Piece id={x.token} color={x.color} size={44} /></button>
                <div className="grow">
                  <b className="lb-name">{x.name}</b>
                  <div className="row" style={{ gap: 6, marginTop: 4 }}>
                    {x.seat === o.me && <span className="chip gold">Wewe</span>}
                    {x.host && <span className="chip"><Icon name="crown" size={12} fill="#f5b800" />Mwenye chumba</span>}
                    {x.bot ? <span className="chip"><Icon name="bot" size={12} />Kompyuta</span> : <span className={`chip${x.online ? ' green' : ''}`}><i className={`dot${x.online ? ' on' : ''}`} />{x.online ? 'Yupo' : 'Hayupo'}</span>}
                  </div>
                </div>
                {o.host && !x.host && <button className="icon-btn small" onClick={() => s.lobby({ op: 'remove', seat: x.seat })} aria-label="Ondoa"><Icon name="close" size={16} /></button>}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        {o.host && o.seats.length < 8 && <button className="btn block dashed" onClick={() => s.lobby({ op: 'addBot' })}><Icon name="bot" size={18} />Ongeza kompyuta</button>}
        {!others.some(x => !x.bot) && <p className="hint center">Tuma msimbo kwa marafiki — watajitokeza hapa wakiingia.</p>}

        <div className="h-sec"><h2>Kanuni</h2></div>
        <div className="card rules-card">
          {o.host ? <>
            <Toggle on={r.short} onChange={v => s.lobby({ op: 'rules', rules: { ...r, short: v } })} label={<><b>Mchezo Mfupi</b><small>Hati 2 kila mmoja · nyumba 3 kisha ghorofa</small></>} />
            <Toggle on={r.lapFirst && !r.short} onChange={v => s.lobby({ op: 'rules', rules: { ...r, lapFirst: v } })} label={<><b>Zunguka ubao kwanza</b><small>Hakuna kununua kabla ya kuvuka NENDA</small></>} />
            <div className="menu-lbl"><Icon name="clock" size={18} fill="#fdbe5f" />Kikomo cha muda</div>
            <Seg value={String(r.minutes) as '0'} onChange={v => s.lobby({ op: 'rules', rules: { ...r, minutes: Number(v) } })} options={[{ id: '0', label: 'Hakuna' }, { id: '30', label: 'Dk 30' }, { id: '60', label: 'Saa 1' }, { id: '90', label: 'Dk 90' }]} />
          </> : <div className="rules-sum">
            <span className="chip">{r.short ? 'Mchezo Mfupi' : 'Mchezo kamili'}</span>
            {r.lapFirst && !r.short && <span className="chip">Zunguka ubao kwanza</span>}
            <span className="chip"><Icon name="clock" size={12} />{r.minutes ? `Dk ${r.minutes}` : 'Bila kikomo'}</span>
          </div>}
        </div>
        <div style={{ height: 90 }} />
      </div>
      <div className="setup-go">
        {o.host
          ? <button className="btn gold block" disabled={o.seats.length < 2} onClick={s.startRoom}><Icon name="dice" size={22} fill="#fff" />{o.seats.length < 2 ? 'Mnahitaji wachezaji 2+' : 'Anza mchezo'}</button>
          : <div className="ap-msg thinking card"><span>Subiri <b>{o.seats.find(x => x.host)?.name}</b> aanzishe mchezo<i className="dots"><b>.</b><b>.</b><b>.</b></i></span></div>}
      </div>
      {me && <PiecePicker open={pick} onClose={() => setPick(false)} token={me.token} color={me.color}
        taken={{ tokens: new Set(others.map(x => x.token)), colors: new Set(others.map(x => x.color)) }}
        onPick={x => { s.lobby({ op: 'me', ...x }); s.setProfile(x) }} />}
    </div>
  )
}
