// The 1200×630 link-preview card, drawn with the app's own brand pieces (box-top look).
import { createRoot } from 'react-dom/client'
import '../../src/styles.css'
import './og.css'
import { Banknote, CardBack, Deed, Die, Kanga, Skyline } from '../../src/components/brand'
import { Icon, Piece } from '../../src/components/icons'
import { PLAYER_COLORS, TOKENS } from '../../src/game/tokens'

function Card() {
  return (
    <Kanga className="og" band={26}>
      <div className="og-in">
        <div className="og-sky"><Skyline color="#e3a144" dark="#8a5a22" height={190} /></div>
        <div className="og-left">
          <div className="og-ed">SPECIAL EDITION <span>2024</span></div>
          <div className="og-word">BONGOPOLY<sup>®</sup></div>
          <div className="og-tag">Pambana na hali yako</div>
          <div className="og-dar">DAR ES SALAAM</div>
          <div className="og-badges">
            <span><Icon name="globe" size={22} fill="#c9575d" />Mtandaoni</span>
            <span><Icon name="users" size={22} fill="#c9575d" />Na marafiki</span>
            <span><Icon name="bot" size={22} fill="#c9575d" />Na kompyuta</span>
          </div>
        </div>
        <div className="og-deed"><Deed space={39} width={212} /></div>
        <div className="og-right">
          <div className="og-note"><Banknote value={500_000} width={250} /></div>
          <div className="og-back"><CardBack deck="chance" width={230} /></div>
          <div className="og-dice">
            <span style={{ transform: 'rotate(-14deg)' }}><Die n={5} size={78} tint="#ffffff" /></span>
            <span style={{ transform: 'rotate(12deg)' }}><Die n={6} size={78} tint="#9fd3f2" /></span>
          </div>
        </div>
        <div className="og-tokens">{TOKENS.slice(0, 6).map((t, i) => <Piece key={t.id} id={t.id} color={PLAYER_COLORS[i]} size={58} />)}</div>
      </div>
    </Kanga>
  )
}

createRoot(document.getElementById('root')!).render(<Card />)
// tell the screenshot script when fonts are in
document.fonts.ready.then(() => setTimeout(() => document.body.setAttribute('data-ready', '1'), 300))
