import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { BAIL, BOARD, GROUPS, OWNABLE, mortgageValue, tsh, tshShort, unmortgageCost } from '../game/board'
import { CARDS } from '../game/cards'
import {
  Game, Offer, Trade, canBuild, canMortgage, canSell, liquidValue, netWorth, ownedBy, rentFor, tradeError, tradeable,
} from '../game/engine'
import { actor } from '../game/driver'
import { useGame } from '../store'
import { Board } from '../components/Board'
import { Banknote, CardBack, CardFront, Deed, notesFor } from '../components/brand'
import { Icon, Piece } from '../components/icons'
import { Confetti, Dialog, Rolling, Seg, Sheet, Toast, Toggle } from '../components/ui'

/** Is this player's decision made on this screen? Online: only our own seat. Pass-and-play: every person. */
export function useCtl() {
  const me = useGame(s => s.online?.me ?? null)
  return (g: Game, pid: number | null | undefined) => pid != null && (me != null ? pid === me : !g.players[pid].bot)
}

export function GameScreen() {
  const g = useGame(s => s.g)!
  const confetti = useGame(s => s.confetti)
  const set = useGame(s => s.set)
  const who = actor(g)
  const remaining = useCountdown(g.endsAt)
  const code = useGame(s => s.online?.code)
  return (
    <div className="app game">
      <div className="g-head">
        <button className="icon-btn" onClick={() => set({ sheet: { k: 'menu' } })} aria-label="Menyu"><Icon name="gear" size={22} /></button>
        <div className="grow">
          <div className="g-title">BONGOPOLY</div>
          <div className="g-sub">Raundi {g.round}{g.rules.short ? ' · Mchezo Mfupi' : ''}{remaining ? ` · ${remaining}` : ''}</div>
        </div>
        {code && <span className="room-chip"><Icon name="globe" size={14} fill="#9fd3f2" />{code}</span>}
        <button className="icon-btn" onClick={() => set({ sheet: { k: 'log' } })} aria-label="Matukio"><Icon name="list" size={22} /></button>
      </div>
      <div className="g-layout">
        <div className="g-board"><Board g={g} /></div>
        <aside className="g-side">
          <Players g={g} who={who} />
          <ActionPanel g={g} who={who} />
          <div className="side-log"><LogList g={g} limit={40} /></div>
        </aside>
      </div>
      <Decisions g={g} who={who} />
      <Sheets g={g} />
      <Confetti fire={confetti} />
      <Toast />
    </div>
  )
}

function useCountdown(endsAt: number | null) {
  const [, tick] = useState(0)
  useEffect(() => { if (!endsAt) return; const iv = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(iv) }, [endsAt])
  if (!endsAt) return ''
  const left = Math.max(0, endsAt - Date.now())
  const m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60
  return left ? `${m}:${String(s).padStart(2, '0')}` : 'Muda umekwisha'
}

// ---------------------------------------------------------------- players
function Players({ g, who }: { g: Game; who: number | null }) {
  const pops = useGame(s => s.pops)
  const set = useGame(s => s.set)
  const online = useGame(s => s.online)
  return (
    <div className="players">
      {g.players.map(p => (
        <button key={p.id} className={`pchip${p.id === g.turn ? ' turn' : ''}${p.out ? ' out' : ''}${who === p.id && p.id !== g.turn ? ' acting' : ''}`} onClick={() => set({ sheet: { k: 'player', id: p.id } })}>
          <Piece id={p.token} color={p.color} size={30} />
          <div className="pc-txt">
            <div className="pc-name">{p.name}{p.bot && <Icon name="bot" size={13} />}{online?.me === p.id && <em className="pc-me">WEWE</em>}{online && !p.bot && online.seats[p.id] && !online.seats[p.id].online && <i className="pc-away" title="Hayupo mtandaoni" />}</div>
            <div className="pc-cash">{p.out ? 'AMEFILISIKA' : <><Rolling value={p.cash} /><small>tsh</small></>}</div>
          </div>
          {p.inJail && !p.out && <span className="pc-badge"><Icon name="bars" size={13} fill="#c9ccd0" /></span>}
          {p.jailCards.length > 0 && <span className="pc-badge key"><Icon name="key" size={12} fill="#f5b800" /></span>}
          <AnimatePresence>
            {pops.filter(x => x.who === p.id).map(x => (
              <motion.span key={x.id} className={`pop ${x.delta > 0 ? 'in' : 'outp'}`} initial={{ y: 6, opacity: 0, scale: .7 }} animate={{ y: -22, opacity: 1, scale: 1 }} exit={{ y: -40, opacity: 0 }} transition={{ duration: .45 }}>
                {x.delta > 0 ? '+' : '−'}{tshShort(Math.abs(x.delta))}
              </motion.span>
            ))}
          </AnimatePresence>
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- the action panel under the board
function ActionPanel({ g, who }: { g: Game; who: number | null }) {
  const s = useGame()
  const ctl = useCtl()
  const p = g.players[g.turn]
  const actorP = who != null ? g.players[who] : null
  const canManage = ctl(g, p.id) && !g.trade && (g.phase === 'roll' || g.phase === 'jail' || g.phase === 'end') && !s.busy
  const extras = canManage && (
    <div className="ap-row">
      <button className="btn small" onClick={() => s.set({ sheet: { k: 'manage' } })}><Icon name="house" size={18} fill="#9be3b0" />Mali zangu</button>
      <button className="btn small" onClick={() => s.set({ sheet: { k: 'trade' } })}><Icon name="handshake" size={18} fill="#fdbe5f" />Biashara</button>
      <button className="btn small" onClick={() => s.set({ sheet: { k: 'wallet', id: p.id } })}><Icon name="wallet" size={18} fill="#b9e3a7" /></button>
    </div>
  )
  let main: JSX.Element
  if (g.phase === 'over') main = <div className="ap-msg"><Icon name="trophy" size={22} fill="#f5b800" /><b>{g.players[g.winner!].name}</b> ameshinda!</div>
  else if (s.busy || g.phase === 'moving') main = <div className="ap-msg"><Piece id={p.token} color={p.color} size={26} /><span><b>{p.name}</b> anatembea…</span></div>
  else if (actorP && !ctl(g, actorP.id)) main = <div className="ap-msg thinking"><Piece id={actorP.token} color={actorP.color} size={26} /><span><b>{actorP.name}</b> {g.trade ? 'anafikiria ofa ya biashara' : g.phase === 'auction' ? 'anafikiria mnada' : g.phase === 'debt' ? 'anatafuta hela' : g.phase === 'card' ? 'anasoma kadi' : g.phase === 'buy' ? 'anaamua kununua' : 'anacheza'}<i className="dots"><b>.</b><b>.</b><b>.</b></i></span>{!actorP.bot && <TurnClock />}</div>
  else if (g.trade) main = <div className="ap-msg"><Icon name="handshake" size={22} fill="#fdbe5f" /><span><b>{actorP?.name}</b>, jibu ofa ya biashara</span><TurnClock /></div>
  else if (g.phase === 'roll') main = (
    <button className="btn gold block roll nudge" onClick={s.roll} disabled={s.rolling}>
      <Icon name="dice" size={24} fill="#fff" />{g.bonus ? 'Rusha tena!' : 'Rusha kete'}
    </button>
  )
  else if (g.phase === 'jail') main = (
    <div className="ap-jail">
      <div className="ap-msg"><Icon name="bars" size={22} fill="#c9ccd0" /><span><b>{p.name}</b> yupo SEGEREA · zamu {p.jailTurns + 1}/3</span></div>
      <button className="btn gold block" onClick={s.roll} disabled={s.rolling}><Icon name="dice" size={22} fill="#fff" />Rusha — tafuta zinazofanana</button>
      <div className="ap-row">
        <button className="btn small" disabled={p.cash < BAIL} onClick={s.bail}><Icon name="cash" size={18} fill="#b9e3a7" />Lipa dhamana {tshShort(BAIL)}</button>
        {p.jailCards.length > 0 && <button className="btn small" onClick={s.jailCard}><Icon name="key" size={18} fill="#f5b800" />Msamaha wa Raisi</button>}
      </div>
    </div>
  )
  else if (g.phase === 'end') main = (
    <button className="btn ink block" onClick={s.endTurn}><Icon name="next" size={22} />Maliza zamu</button>
  )
  else main = <div className="ap-msg"><b>{actorP?.name}</b>, uamuzi wako…<TurnClock /></div>
  return (
    <div className="ap card">
      <div className="ap-who">
        <Piece id={p.token} color={p.color} size={20} />
        <span>Zamu ya <b>{p.name}</b></span>
        <span className="grow" />
        <span className="ap-space">{BOARD[p.pos].name}</span>
      </div>
      {main}
      {extras}
    </div>
  )
}

// ---------------------------------------------------------------- blocking decisions
function Decisions({ g, who }: { g: Game; who: number | null }) {
  const s = useGame()
  const ctl = useCtl()
  const human = ctl(g, who)
  const free = !s.sheet && !s.busy
  const showAuction = g.phase === 'auction' && g.auction && free && g.auction.bidders.some(id => ctl(g, id))
  return (
    <>
      <Dialog open={free && g.phase === 'buy' && human && !g.trade}><BuyDialog g={g} /></Dialog>
      <Dialog open={!!showAuction && !g.trade}>{g.auction && <AuctionDialog g={g} />}</Dialog>
      <Dialog open={free && g.phase === 'card' && !!g.card && !g.trade} className="bare"><CardDialog g={g} human={ctl(g, g.turn)} /></Dialog>
      <Dialog open={free && g.phase === 'debt' && human && !g.trade}><DebtDialog g={g} /></Dialog>
      <Dialog open={free && !!g.trade && human}>{g.trade && <TradeOffer g={g} t={g.trade} />}</Dialog>
      <Dialog open={g.phase === 'over' && !s.sheet}><Winner g={g} /></Dialog>
    </>
  )
}

function BuyDialog({ g }: { g: Game }) {
  const s = useGame(); const i = g.buy!; const p = g.players[g.turn]; const price = BOARD[i].price!
  return (
    <div className="decide">
      <div className="kicker">Mali haina mmiliki</div>
      <Deed space={i} width={250} />
      <div className="decide-cash">Una <b>{tsh(p.cash)}</b>{p.cash < price && ' — hela haitoshi'}</div>
      <div className="ap-row">
        <button className="btn green grow" disabled={p.cash < price} onClick={s.buy}><Icon name="stamp" size={20} fill="#fff" />Nunua {tshShort(price)}</button>
        <button className="btn grow" onClick={s.decline}><Icon name="gavel" size={20} fill="#fdbe5f" />Mnada</button>
      </div>
      {p.cash < price && <p className="hint">Unaweza kuweka mali rehani au kuuza nyumba kupata hela, au uiache ipigwe mnada.</p>}
      {p.cash < price && <button className="btn small block" onClick={() => s.set({ sheet: { k: 'manage' } })}><Icon name="house" size={18} />Simamia mali zangu</button>}
    </div>
  )
}

function AuctionDialog({ g }: { g: Game }) {
  const s = useGame(); const a = g.auction!
  const ctl = useCtl()
  const bidder = g.players[a.bidders[a.turn]]
  const min = a.bid + 1000
  const steps = [10_000, 50_000, 100_000]
  return (
    <div className="decide">
      <div className="kicker"><Icon name="gavel" size={14} />Mnada</div>
      <div className="auc-name" style={{ borderColor: BOARD[a.space].group ? GROUPS[BOARD[a.space].group!].color : 'var(--ink)' }}>{BOARD[a.space].name}<small>Bei ya benki {tsh(BOARD[a.space].price!)}</small></div>
      <div className="auc-bid">
        <small>Dau la juu</small>
        <motion.b key={a.bid} initial={{ scale: 1.3 }} animate={{ scale: 1 }}>{a.bid ? tsh(a.bid) : '—'}</motion.b>
        {a.leader != null && <span className="chip" style={{ background: g.players[a.leader].color, color: '#fff' }}>{g.players[a.leader].name}</span>}
      </div>
      <div className="auc-bidders">{a.bidders.map((id, k) => <span key={id} className={`auc-b${k === a.turn ? ' on' : ''}`}><Piece id={g.players[id].token} color={g.players[id].color} size={22} />{g.players[id].name}</span>)}</div>
      {!ctl(g, bidder.id) ? <div className="ap-msg thinking"><span><b>{bidder.name}</b> anafikiria<i className="dots"><b>.</b><b>.</b><b>.</b></i></span>{!bidder.bot && <TurnClock />}</div> : <>
        <div className="ap-msg"><span>Zamu ya <b>{bidder.name}</b> · una {tsh(bidder.cash)}</span></div>
        <div className="ap-row">
          {steps.map(st => { const v = Math.max(min, a.bid + st); return <button key={st} className="btn small grow" disabled={bidder.cash < v} onClick={() => s.bid(v)}>+{tshShort(st)}</button> })}
        </div>
        <div className="ap-row">
          <button className="btn grow" onClick={s.pass}>Jitoe</button>
        </div>
      </>}
    </div>
  )
}

function CardDialog({ g, human }: { g: Game; human: boolean }) {
  const s = useGame()
  const online = useGame(x => !!x.online)
  const [flipped, setFlipped] = useState(false)
  const [reveal, setReveal] = useState(false)
  const [t, setT] = useState(30)
  const c = g.card ? CARDS[g.card.id] : null
  useEffect(() => { setFlipped(false); setReveal(false); setT(30); const k = setTimeout(() => setFlipped(true), 450); return () => clearTimeout(k) }, [g.card?.id, g.rolls])
  const quiz = c?.action.t === 'quiz'
  useEffect(() => { if (!quiz || !flipped || reveal || !human) return; const iv = setInterval(() => setT(x => { if (x <= 1) { clearInterval(iv); setReveal(true); return 0 } return x - 1 }), 1000); return () => clearInterval(iv) }, [quiz, flipped, reveal, human])
  if (!c) return null
  const w = Math.min(320, window.innerWidth - 56)
  return (
    <div className="card-dialog">
      <div className="flip" style={{ width: w, height: w * 0.61 }}>
        <motion.div className="flip-in" animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: .55, ease: [.3, 1.3, .5, 1] }}>
          <div className="face"><CardBack deck={c.deck} width={w} /></div>
          <div className="face backface"><CardFront id={c.id} width={w} /></div>
        </motion.div>
      </div>
      {human && flipped && (quiz ? (
        <div className="quiz">
          {!reveal ? <>
            <div className="quiz-timer"><Icon name="clock" size={18} fill="#fdbe5f" /><b>{t}s</b> — {online ? 'fikiria jibu lako, kisha uwe mkweli!' : 'jibu kwa sauti mbele ya wenzako!'}</div>
            <button className="btn block" onClick={() => setReveal(true)}><Icon name="eye" size={18} />Onyesha jibu</button>
          </> : <>
            <div className="quiz-ans"><small>Jibu</small>{c.action.t === 'quiz' && c.action.answer}</div>
            <div className="ap-row">
              <button className="btn green grow" onClick={() => s.card(true)}><Icon name="check" size={18} />Nimepata</button>
              <button className="btn red grow" onClick={() => s.card(false)}>Lipa faini {c.action.t === 'quiz' ? tshShort(c.action.fine) : ''}</button>
            </div>
          </>}
        </div>
      ) : <button className="btn gold block" onClick={() => s.card()}><Icon name="check" size={20} />Sawa</button>)}
      {!human && <div className="ap-msg thinking"><span><b>{g.players[g.turn].name}</b> anasoma kadi<i className="dots"><b>.</b><b>.</b><b>.</b></i></span></div>}
    </div>
  )
}

function DebtDialog({ g }: { g: Game }) {
  const s = useGame(); const d = g.debts[0]; const p = g.players[d.from]
  const can = liquidValue(g, d.from)
  return (
    <div className="decide">
      <div className="kicker red">Deni</div>
      <h3 className="decide-h">{p.name}, unadaiwa {tsh(d.amount)}</h3>
      <p className="hint">{d.reason} — kwa {d.to == null ? 'benki' : g.players[d.to].name}. Una {tsh(p.cash)} mkononi.</p>
      {p.cash >= d.amount ? <button className="btn green block" onClick={s.settle}><Icon name="cash" size={20} fill="#fff" />Lipa {tsh(d.amount)}</button> : <>
        <p className="hint">Weka mali rehani au uza nyumba ili kupata hela. Thamani unayoweza kupata: <b>{tsh(can)}</b>.</p>
        <button className="btn gold block" onClick={() => s.set({ sheet: { k: 'manage' } })}><Icon name="house" size={20} />Simamia mali</button>
      </>}
      <button className="btn red small block" style={{ marginTop: 10 }} onClick={() => { if (can < d.amount || confirm('Una uhakika unataka kufilisika?')) s.goBankrupt() }}><Icon name="flag" size={18} fill="#fff" />Filisika</button>
    </div>
  )
}

function offerList(g: Game, o: Offer) {
  return [...o.props.map(i => BOARD[i].name + (g.props[i].mortgaged ? ' (rehani)' : '')), o.cash ? tsh(o.cash) : '', o.cards ? `Msamaha wa Raisi ×${o.cards}` : ''].filter(Boolean)
}
function TradeOffer({ g, t }: { g: Game; t: Trade }) {
  const s = useGame(); const from = g.players[t.from], to = g.players[t.to]
  return (
    <div className="decide">
      <div className="kicker"><Icon name="handshake" size={14} />Ofa ya biashara</div>
      <h3 className="decide-h">{from.name} → {to.name}</h3>
      <div className="trade-cols">
        <div><small>{from.name} anatoa</small>{offerList(g, t.give).map(x => <div key={x} className="tline">{x}</div>)}{!offerList(g, t.give).length && <div className="tline mute">Hakuna</div>}</div>
        <div><small>{from.name} anaomba</small>{offerList(g, t.get).map(x => <div key={x} className="tline">{x}</div>)}{!offerList(g, t.get).length && <div className="tline mute">Hakuna</div>}</div>
      </div>
      <div className="ap-row">
        <button className="btn green grow" onClick={() => s.answerTrade(true)}><Icon name="check" size={18} />Kubali</button>
        <button className="btn red grow" onClick={() => s.answerTrade(false)}><Icon name="close" size={18} />Kataa</button>
      </div>
    </div>
  )
}

function Winner({ g }: { g: Game }) {
  const s = useGame()
  const o = s.online
  const w = g.players[g.winner!]
  const order = g.ranking.length ? g.ranking : g.players.map(p => p.id)
  return (
    <div className="decide winner">
      <Icon name="crown" size={44} fill="#f5b800" />
      <Piece id={w.token} color={w.color} size={64} />
      <h3 className="decide-h big">{w.name} ameshinda!</h3>
      <p className="hint">Amepambana na hali yake na kubaki imara jijini Dar es Salaam.</p>
      <div className="rank">{order.map((id, k) => { const p = g.players[id]; return <div key={id} className="rank-row"><b>{k + 1}</b><Piece id={p.token} color={p.color} size={24} /><span className="grow">{p.name}</span><span>{p.out ? 'amefilisika' : tsh(netWorth(g, id))}</span></div> })}</div>
      {o ? <>
        <div className="ap-row">
          {o.host ? <button className="btn gold grow" onClick={s.startRoom}><Icon name="refresh" size={18} />Cheza tena</button> : <div className="ap-msg grow"><span>Subiri {o.seats.find(x => x.host)?.name ?? 'mwenye chumba'} aanzishe mchezo mpya…</span></div>}
        </div>
        <button className="btn block" style={{ marginTop: 8 }} onClick={s.leaveRoom}><Icon name="home" size={18} />Ondoka chumbani</button>
      </> : <div className="ap-row">
        <button className="btn gold grow" onClick={() => s.start({ rules: g.rules, players: g.players.map(p => ({ name: p.name, token: p.token, color: p.color, bot: p.bot })) })}><Icon name="refresh" size={18} />Cheza tena</button>
        <button className="btn grow" onClick={s.quit}><Icon name="home" size={18} />Nyumbani</button>
      </div>}
    </div>
  )
}

// ---------------------------------------------------------------- sheets
function Sheets({ g }: { g: Game }) {
  const sheet = useGame(s => s.sheet), set = useGame(s => s.set)
  const close = () => set({ sheet: null })
  return (
    <>
      <Sheet open={sheet?.k === 'deed'} onClose={close}>{sheet?.k === 'deed' && <DeedSheet g={g} i={sheet.space} />}</Sheet>
      <Sheet open={sheet?.k === 'manage'} onClose={close} title="Mali zangu">{sheet?.k === 'manage' && <Manage g={g} />}</Sheet>
      <Sheet open={sheet?.k === 'trade'} onClose={close} title="Biashara">{sheet?.k === 'trade' && <TradeBuilder g={g} />}</Sheet>
      <Sheet open={sheet?.k === 'log'} onClose={close} title="Matukio"><LogList g={g} /></Sheet>
      <Sheet open={sheet?.k === 'player'} onClose={close}>{sheet?.k === 'player' && <PlayerSheet g={g} id={sheet.id} />}</Sheet>
      <Sheet open={sheet?.k === 'wallet'} onClose={close} title="Pochi">{sheet?.k === 'wallet' && <Wallet g={g} id={sheet.id} />}</Sheet>
      <Sheet open={sheet?.k === 'menu'} onClose={close} title="Menyu"><Menu /></Sheet>
    </>
  )
}

function DeedSheet({ g, i }: { g: Game; i: number }) {
  const o = g.props[i]
  const owner = o.owner != null ? g.players[o.owner] : null
  const r = owner && !o.mortgaged ? rentFor(g, i, 7, null) : null
  return (
    <div className="center-col">
      <Deed space={i} owner={owner} mortgaged={o.mortgaged} houses={o.houses} width={Math.min(300, window.innerWidth - 60)} />
      {r && <p className="hint">Kodi kwa sasa: <b>{BOARD[i].kind === 'utility' ? `${r.note.split('×')[0].trim()} × kete` : tsh(r.amount)}</b>{BOARD[i].kind !== 'utility' && ` (${r.note})`}</p>}
    </div>
  )
}

function useManager(g: Game) {
  const me = useGame(s => s.online?.me)
  if (me != null) return me
  if (g.phase === 'debt' && g.debts[0]) return g.debts[0].from
  return g.turn
}
function Manage({ g }: { g: Game }) {
  const s = useGame()
  const pid = useManager(g)
  const p = g.players[pid]
  const mine = ownedBy(g, pid)
  const debt = g.phase === 'debt' ? g.debts[0] : null
  const groups = useMemo(() => {
    const out: { key: string; color: string; name: string; list: number[] }[] = []
    for (const [k, gr] of Object.entries(GROUPS)) { const list = gr.members.filter(i => mine.includes(i)); if (list.length) out.push({ key: k, color: gr.color, name: gr.name, list }) }
    const st = mine.filter(i => BOARD[i].kind === 'station'); if (st.length) out.push({ key: 'st', color: '#6b5536', name: 'Vituo vya Mwendokasi', list: st })
    const ut = mine.filter(i => BOARD[i].kind === 'utility'); if (ut.length) out.push({ key: 'ut', color: '#45a6de', name: 'Makampuni', list: ut })
    return out
  }, [mine.join(',')])
  const tryDo = (reason: string | null, fn: () => void) => reason ? s.say(reason) : fn()
  return (
    <div>
      <div className="mg-top">
        <Piece id={p.token} color={p.color} size={34} />
        <div className="grow"><b>{p.name}</b><div className="mute">Hela: {tsh(p.cash)} · Nyumba benki: {g.housesLeft} · Maghorofa: {g.ghorofaLeft}</div></div>
      </div>
      {debt && <div className="mg-debt">Deni: <b>{tsh(debt.amount)}</b>{p.cash >= debt.amount ? <button className="btn green small" onClick={() => { s.set({ sheet: null }); s.settle() }}>Lipa sasa</button> : <span> — bado {tsh(debt.amount - p.cash)}</span>}</div>}
      {!mine.length && <p className="hint">Bado huna mali. Tua kwenye kiwanja kisicho na mmiliki ili ukinunue.</p>}
      {groups.map(gr => {
        const full = gr.key !== 'st' && gr.key !== 'ut' && GROUPS[gr.key as keyof typeof GROUPS].members.every(m => g.props[m].owner === pid)
        return (
          <div key={gr.key} className="mg-group">
            <div className="mg-gh"><i style={{ background: gr.color }} />{gr.name}{full && <span className="chip green">Kundi zima</span>}</div>
            {gr.list.map(i => {
              const o = g.props[i], sp = BOARD[i]
              return (
                <div key={i} className={`mg-row${o.mortgaged ? ' mort' : ''}`}>
                  <button className="mg-name" onClick={() => s.set({ sheet: { k: 'deed', space: i } })}>
                    <b>{sp.name}</b>
                    <span className="mg-h">{o.houses === 5 ? <Icon name="ghorofa" size={16} fill="#e5452b" /> : Array.from({ length: o.houses }, (_, k) => <Icon key={k} name="house" size={14} fill="#1f9a3e" />)}{o.mortgaged && <em>REHANI</em>}</span>
                  </button>
                  {sp.kind === 'prop' && <>
                    <button className="mini" title="Jenga" onClick={() => tryDo(canBuild(g, pid, i), () => s.build(pid, i))} disabled={!!debt}><Icon name="plus" size={14} />{tshShort(sp.house!)}</button>
                    <button className="mini" title="Uza jengo" onClick={() => tryDo(canSell(g, pid, i), () => s.sell(pid, i))}><Icon name="minus" size={14} />{tshShort(sp.house! / 2)}</button>
                  </>}
                  {o.mortgaged
                    ? <button className="mini" onClick={() => tryDo(p.cash < unmortgageCost(i) ? 'Hela haitoshi kutoa rehani' : null, () => s.unmortgage(pid, i))} disabled={!!debt}>Toa {tshShort(unmortgageCost(i))}</button>
                    : <button className="mini" onClick={() => tryDo(canMortgage(g, pid, i), () => s.mortgage(pid, i))}>Rehani +{tshShort(mortgageValue(i))}</button>}
                </div>
              )
            })}
          </div>
        )
      })}
      <p className="hint">Jenga kwa usawa: kila kiwanja cha kundi kiwe na idadi sawa ya nyumba kabla ya kuongeza. Nyumba {g.rules.short ? '3' : '4'} + moja = ghorofa. Benki inanunua majengo kwa nusu bei.</p>
    </div>
  )
}

function TradeBuilder({ g }: { g: Game }) {
  const s = useGame()
  const me = g.players[s.online ? s.online.me : g.turn]
  const [sending, setSending] = useState(false)
  const others = g.players.filter(p => !p.out && p.id !== me.id)
  const [to, setTo] = useState(others[0]?.id ?? -1)
  const [give, setGive] = useState<Offer>({ props: [], cash: 0, cards: 0 })
  const [get, setGet] = useState<Offer>({ props: [], cash: 0, cards: 0 })
  const [reply, setReply] = useState<string | null>(null)
  if (to < 0) return <p className="hint">Hakuna mchezaji wa kufanya naye biashara.</p>
  const them = g.players[to]
  const t: Trade = { from: me.id, to, give, get }
  const err = tradeError(g, t)
  const toggle = (o: Offer, setO: (x: Offer) => void, i: number) => setO({ ...o, props: o.props.includes(i) ? o.props.filter(x => x !== i) : [...o.props, i] })
  const cashCtl = (o: Offer, setO: (x: Offer) => void, max: number) => (
    <div className="cash-ctl">
      <button className="mini" onClick={() => setO({ ...o, cash: Math.max(0, o.cash - 10_000) })}><Icon name="minus" size={14} /></button>
      <b>{tsh(o.cash)}</b>
      <button className="mini" onClick={() => setO({ ...o, cash: Math.min(max, o.cash + 10_000) })}><Icon name="plus" size={14} /></button>
      <button className="mini" onClick={() => setO({ ...o, cash: Math.min(max, o.cash + 100_000) })}>+100k</button>
    </div>
  )
  const side = (pl: typeof me, o: Offer, setO: (x: Offer) => void, label: string) => (
    <div className="tside">
      <small>{label}</small>
      {tradeable(g, pl.id).map(i => (
        <button key={i} className={`tprop${o.props.includes(i) ? ' on' : ''}`} onClick={() => toggle(o, setO, i)}>
          <i style={{ background: BOARD[i].group ? GROUPS[BOARD[i].group!].color : BOARD[i].kind === 'station' ? '#6b5536' : '#45a6de' }} />
          <span>{BOARD[i].name}{g.props[i].mortgaged && ' (R)'}</span>
          {o.props.includes(i) && <Icon name="check" size={14} />}
        </button>
      ))}
      {!tradeable(g, pl.id).length && <div className="tline mute">Hakuna mali ya kuuza</div>}
      {cashCtl(o, setO, pl.cash)}
      {pl.jailCards.length > 0 && <button className={`tprop${o.cards ? ' on' : ''}`} onClick={() => setO({ ...o, cards: o.cards ? 0 : 1 })}><Icon name="key" size={14} fill="#f5b800" /><span>Msamaha wa Raisi</span></button>}
    </div>
  )
  return (
    <div>
      <div className="trade-to">
        {others.map(p => <button key={p.id} className={`pchip small${p.id === to ? ' turn' : ''}`} onClick={() => { setTo(p.id); setGet({ props: [], cash: 0, cards: 0 }); setReply(null) }}><Piece id={p.token} color={p.color} size={24} /><span className="pc-name">{p.name}{p.bot && <Icon name="bot" size={12} />}</span></button>)}
      </div>
      <div className="trade-grid">
        {side(me, give, setGive, `${me.name} anatoa`)}
        {side(them, get, setGet, `${them.name} anatoa`)}
      </div>
      {reply && <div className="reply">{them.name}: “{reply}”</div>}
      <button className="btn gold block" disabled={!!err || sending} onClick={async () => {
        setSending(true)
        const r = await s.propose(t)
        setSending(false)
        if (r) { setReply(r.why); if (r.ok) { setGive({ props: [], cash: 0, cards: 0 }); setGet({ props: [], cash: 0, cards: 0 }) } }
        else if (!them.bot) s.set({ sheet: null })
      }}><Icon name="handshake" size={20} />{them.bot || s.online ? 'Tuma ofa' : `Mpe ${them.name} simu`}</button>
      {err && <p className="hint center">{err}</p>}
      <p className="hint">Mali zenye majengo haziwezi kuuzwa — uza majengo benki kwanza. Ukipokea mali iliyo rehani, unalipa benki 10% ya rehani hapo hapo.</p>
    </div>
  )
}

function PlayerSheet({ g, id }: { g: Game; id: number }) {
  const p = g.players[id]; const s = useGame()
  const mine = ownedBy(g, id)
  return (
    <div>
      <div className="mg-top">
        <Piece id={p.token} color={p.color} size={44} />
        <div className="grow"><h2 className="ps-name">{p.name}</h2><div className="mute">{p.bot ? 'Kompyuta' : 'Mchezaji'} · {BOARD[p.pos].name}{p.inJail ? ' (ndani)' : ''}</div></div>
        <button className="btn small" onClick={() => s.set({ sheet: { k: 'wallet', id } })}><Icon name="wallet" size={18} fill="#b9e3a7" />Pochi</button>
      </div>
      <div className="stats">
        <div><small>Hela</small><b>{tsh(p.cash)}</b></div>
        <div><small>Thamani</small><b>{tsh(netWorth(g, id))}</b></div>
        <div><small>Mali</small><b>{mine.length}</b></div>
      </div>
      {p.jailCards.length > 0 && <div className="tline"><Icon name="key" size={14} fill="#f5b800" /> Msamaha wa Raisi ×{p.jailCards.length}</div>}
      <div className="deed-grid">
        {mine.map(i => (
          <button key={i} className="mini-deed" onClick={() => s.set({ sheet: { k: 'deed', space: i } })}>
            <i style={{ background: BOARD[i].group ? GROUPS[BOARD[i].group!].color : BOARD[i].kind === 'station' ? '#6b5536' : '#45a6de' }} />
            <b>{BOARD[i].name}</b>
            <span>{g.props[i].mortgaged ? 'REHANI' : g.props[i].houses === 5 ? 'Ghorofa' : g.props[i].houses ? `Nyumba ${g.props[i].houses}` : tshShort(BOARD[i].price!)}</span>
          </button>
        ))}
      </div>
      {!mine.length && <p className="hint">Hana mali bado.</p>}
    </div>
  )
}

function Wallet({ g, id }: { g: Game; id: number }) {
  const p = g.players[id]
  const notes = notesFor(p.cash)
  const w = Math.min(240, window.innerWidth - 120)
  return (
    <div>
      <div className="wallet-total"><Piece id={p.token} color={p.color} size={30} /><b>{tsh(p.cash)}</b></div>
      <div className="note-stacks">
        {notes.map(([d, c]) => (
          <div key={d} className="note-stack">
            <div className="ns-pile" style={{ height: w / 2 + Math.min(c, 6) * 4 }}>
              {Array.from({ length: Math.min(c, 6) }, (_, k) => <Banknote key={k} value={d} width={w} style={{ position: 'absolute', top: k * 4, left: k * 3, transform: `rotate(${(k % 2 ? 1 : -1) * k * .8}deg)` }} />)}
            </div>
            <span className="ns-count">× {c}</span>
          </div>
        ))}
        {!notes.length && <p className="hint">Pochi tupu!</p>}
      </div>
    </div>
  )
}

/** Seconds left for the person whose decision it is (online only). */
function TurnClock() {
  const o = useGame(s => s.online)
  const [, tick] = useState(0)
  useEffect(() => { if (!o?.deadline) return; const iv = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(iv) }, [o?.deadline])
  if (!o?.deadline) return null
  const left = Math.max(0, Math.ceil((o.deadline - (Date.now() + o.skew)) / 1000))
  return <span className={`turn-clock${left <= 10 ? ' low' : ''}`}><Icon name="clock" size={13} />{left}s</span>
}

export function LogList({ g, limit = 200 }: { g: Game; limit?: number }) {
  const items = g.log.slice(-limit).reverse()
  return (
    <div className="log">
      {items.map(l => (
        <div key={l.id} className={`log-row k-${l.kind}`}>
          {l.who != null ? <Piece id={g.players[l.who].token} color={g.players[l.who].color} size={18} /> : <i className="log-dot" />}
          <span>{l.text}</span>
        </div>
      ))}
    </div>
  )
}

function Menu() {
  const s = useGame()
  return (
    <div className="menu">
      <Toggle on={s.settings.sound} onChange={v => s.setSettings({ sound: v })} label="Sauti" icon={<Icon name={s.settings.sound ? 'sound' : 'mute'} size={20} fill="#fdbe5f" />} />
      <Toggle on={s.settings.haptics} onChange={v => s.setSettings({ haptics: v })} label="Mtetemo (haptics)" icon={<Icon name="vibrate" size={20} fill="#9fd3f2" />} />
      {!s.online && <>
        <div className="menu-lbl"><Icon name="speed" size={18} fill="#fdbe5f" />Kasi ya kompyuta</div>
        <Seg value={s.settings.speed} onChange={v => s.setSettings({ speed: v })} options={[{ id: 'pole', label: 'Pole pole' }, { id: 'kawaida', label: 'Kawaida' }, { id: 'haraka', label: 'Haraka' }]} />
      </>}
      <div className="menu-lbl"><Icon name="sun" size={18} fill="#fdbe5f" />Mandhari ya ubao</div>
      <Seg value={s.settings.theme} onChange={v => s.setSettings({ theme: v })} options={[{ id: 'chungwa', label: 'Chungwa' }, { id: 'samawati', label: 'Samawati' }, { id: 'usiku', label: 'Usiku' }]} />
      <div className="ap-row" style={{ marginTop: 16 }}>
        <button className="btn grow" onClick={() => { s.set({ sheet: null }); s.go('rules') }}><Icon name="book" size={18} fill="#9fd3f2" />Kanuni</button>
        <button className="btn grow" onClick={() => { s.set({ sheet: null }); s.go('home') }}><Icon name="home" size={18} />Nyumbani</button>
      </div>
      {s.online
        ? <button className="btn red block" style={{ marginTop: 10 }} onClick={() => { if (confirm('Ondoka chumbani? Kompyuta itachukua nafasi yako na hutaweza kurudi.')) s.leaveRoom() }}><Icon name="flag" size={18} fill="#fff" />Ondoka chumbani</button>
        : <button className="btn red block" style={{ marginTop: 10 }} onClick={() => { if (confirm('Acha mchezo huu? Hautaweza kuendelea nao.')) s.quit() }}><Icon name="flag" size={18} fill="#fff" />Acha mchezo</button>}
    </div>
  )
}
export { OWNABLE }
