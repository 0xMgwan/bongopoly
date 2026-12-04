import { motion } from 'framer-motion'
import { useGame } from '../store'
import { Die, Kanga, Logo, Skyline } from '../components/brand'
import { Icon, Piece } from '../components/icons'
import { TOKENS } from '../game/tokens'
import { tsh } from '../game/board'
import { netWorth } from '../game/engine'
import { InstallCard } from './Install'

export function Home() {
  const s = useGame()
  const g = !s.online && s.g && s.g.phase !== 'over' ? s.g : null
  const o = s.online
  const dark = s.settings.theme === 'usiku'
  return (
    <div className="app">
      <div className="screen">
        <div className="topbar">
          <div className="made"><small>A PRODUCT OF</small><b>TANZANIA</b><TzFlag /></div>
          <div className="grow" />
          <motion.button whileTap={{ scale: .85, rotate: 20 }} className="pill" style={{ width: 38, justifyContent: 'center', padding: 0 }} onClick={() => s.setSettings({ theme: dark ? 'chungwa' : 'usiku' })} aria-label="Badili mandhari">
            <Icon name={dark ? 'moon' : 'sun'} size={20} fill="#fdbe5f" />
          </motion.button>
        </div>

        <Kanga className="boxtop" band={16}>
          <div className="bt-in">
            <div className="bt-edition">SPECIAL EDITION <span>2024</span></div>
            <Logo size={64} sub={false} edition={null} />
            <motion.div className="bt-dice" animate={{ rotate: [0, -6, 4, 0] }} transition={{ duration: 3, repeat: Infinity }}>
              <span style={{ transform: 'rotate(-14deg)' }}><Die n={5} size={46} tint="#ffffff" /></span>
              <span style={{ transform: 'rotate(12deg)' }}><Die n={6} size={46} tint="#9fd3f2" /></span>
            </motion.div>
            <div className="bt-tag">Pambana na hali yako</div>
            <div className="bt-dar">DAR ES SALAAM</div>
            <div className="bt-badges"><span><Icon name="clock" size={14} fill="#fff" />Dk 20+</span><span>Miaka 8+</span><span><Icon name="users" size={14} fill="#fff" />Wachezaji 2–10</span></div>
            <div className="bt-sky"><Skyline color="#e3a144" dark="#8a5a22" height={96} /></div>
          </div>
        </Kanga>

        {o && (
          <motion.button className="resume card online" whileTap={{ scale: .98 }} onClick={() => s.go(s.g ? 'game' : 'lobby')}>
            <div className="row" style={{ gap: 6 }}>{o.seats.slice(0, 6).map(x => <Piece key={x.seat} id={x.token} color={x.color} size={28} />)}</div>
            <div className="grow" style={{ textAlign: 'left' }}>
              <b>Rudi chumbani {o.code}</b>
              <div className="mute">{o.status === 'lobby' ? 'Mnasubiri kuanza' : o.status === 'over' ? 'Mchezo umekwisha' : `Mchezo unaendelea · wachezaji ${o.seats.length}`}</div>
            </div>
            <Icon name="globe" size={26} fill="#9fd3f2" />
          </motion.button>
        )}

        {g && (
          <motion.button className="resume card" whileTap={{ scale: .98 }} onClick={() => s.go('game')}>
            <div className="row" style={{ gap: 6 }}>{g.players.filter(p => !p.out).slice(0, 6).map(p => <Piece key={p.id} id={p.token} color={p.color} size={28} />)}</div>
            <div className="grow" style={{ textAlign: 'left' }}>
              <b>Endelea na mchezo</b>
              <div className="mute">Raundi {g.round} · zamu ya {g.players[g.turn].name} · {tsh(netWorth(g, g.players.find(p => !p.bot)?.id ?? 0))}</div>
            </div>
            <Icon name="play" size={26} fill="#fdbe5f" />
          </motion.button>
        )}

        <div className="modes">
          <button className="mode m-bots" onClick={() => { s.set({ setupMode: 'bots' }); s.go('setup') }}>
            <div className="mode-ic"><Icon name="bot" size={34} fill="#9fd3f2" /></div>
            <h3>Cheza na Kompyuta</h3>
            <p>Wewe dhidi ya wachezaji wa kompyuta 1–9.</p>
          </button>
          <button className="mode m-friends" onClick={() => { s.set({ setupMode: 'friends' }); s.go('setup') }}>
            <div className="mode-ic"><Icon name="users" size={34} fill="#fdbe5f" /></div>
            <h3>Cheza na Marafiki</h3>
            <p>Simu moja, mpeane zamu — hadi wachezaji 10.</p>
          </button>
          <button className="mode m-online" onClick={() => (o ? s.go(s.g ? 'game' : 'lobby') : s.go('online'))}>
            <div className="mode-ic"><Icon name="globe" size={34} fill="#9be3b0" /></div>
            <div className="grow">
              <h3>Cheza Mtandaoni</h3>
              <p>Kila mtu kwenye simu yake — fungua chumba, tuma msimbo WhatsApp.</p>
            </div>
            <span className="chip gold">MPYA</span>
          </button>
        </div>

        <InstallCard />

        <button className="row-link card" onClick={() => s.go('rules')}>
          <Icon name="book" size={26} fill="#9fd3f2" />
          <div className="grow"><b>Kitabu Cha Kanuni</b><div className="mute">Kanuni, hati miliki, kadi, pesa na tokeni</div></div>
          <Icon name="next" size={20} />
        </button>

        <div className="h-sec"><h2>Tokeni za Mchezo</h2><span className="mute">10</span></div>
        <div className="tokens-row">
          {TOKENS.map((t, i) => (
            <div key={t.id} className="tok-card">
              <Piece id={t.id} color={['#e5452b', '#1d5fc4', '#1f9a3e', '#f5b800', '#e64ea3', '#8a4b26', '#3fb4e6', '#7b3fc4', '#f59a23', '#141414'][i]} size={46} />
              <b>{t.name}</b>
              {t.maalum && <small>Toleo Maalum</small>}
            </div>
          ))}
        </div>

        <div className="about card">
          <div className="kicker">A board game for Kiswahili</div>
          <p>Maisha ya mjini yana raha sana. Lakini sambamba na raha hizi, maisha haya huja na changamoto nyingi sana. Watu wengi hupitia changamoto kuliko raha, na wengine hupitia raha kuliko changamoto.</p>
          <p><b>Mwisho wa siku, kila mtu lazima apambane na hali yake! Je, maisha ya hapa mjini utayaweza?</b></p>
        </div>
        <div className="foot mute">BONGOPOLY · Bidhaa ya Tanzania · @bongopoly</div>
      </div>
    </div>
  )
}

const TzFlag = () => (
  <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden style={{ borderRadius: '50%', border: '2px solid #141414' }}>
    <clipPath id="tzc"><circle cx="13" cy="13" r="12" /></clipPath>
    <g clipPath="url(#tzc)"><rect width="26" height="26" fill="#1eb53a" /><path d="M26 0v26H0Z" fill="#00a3dd" /><path d="M-2 22 22-2l6 6L4 28Z" fill="#fcd116" /><path d="M-1 24 24-1l3 3L2 27Z" fill="#141414" /></g>
  </svg>
)
