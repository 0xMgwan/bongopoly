// "Weka Bongopoly kwenye simu": step-by-step Add to Home Screen for iPhone (Safari's Share menu)
// and Android (Chrome's install prompt, or the ⋮ menu). Button names stay in English as phones show them.
import { useState } from 'react'
import { Icon } from '../components/icons'
import { Sheet } from '../components/ui'
import { inAppBrowser, installed, iosSafari, platform, useInstall, type Platform } from '../lib/install'
import { sfx } from '../lib/sound'
import { useGame } from '../store'

const Step = ({ n, children, demo }: { n: number; children: React.ReactNode; demo?: React.ReactNode }) => (
  <div className="ig-step">
    <b className="ig-n">{n}</b>
    <div className="grow">
      <div className="ig-txt">{children}</div>
      {demo && <div className="ig-demo">{demo}</div>}
    </div>
  </div>
)
const Btn = ({ children }: { children: React.ReactNode }) => <span className="ig-btn">{children}</span>

function IosSteps() {
  return <>
    {!iosSafari() && (
      <div className="ig-warn"><Icon name="info" size={18} />
        <span>{inAppBrowser()
          ? <>Upo ndani ya WhatsApp/Instagram. Gusa <b>•••</b> au <Icon name="iosShare" size={14} /> kisha chagua <b>Open in Safari</b> (Fungua kwenye Safari), halafu fuata hatua hizi.</>
          : <>Inafanya kazi vizuri zaidi kwenye <b>Safari</b>. Fungua bongopoly.vercel.app kwenye Safari, halafu fuata hatua hizi.</>}
        </span>
      </div>
    )}
    <Step n={1} demo={
      <div className="ig-bar">
        <span className="ig-url">bongopoly.vercel.app</span>
        <span className="ig-hit"><Icon name="iosShare" size={22} /></span>
        <span className="ig-or">au</span>
        <span className="ig-hit"><Icon name="dots" size={22} /></span>
      </div>
    }>
      Gusa kitufe cha <Btn><Icon name="iosShare" size={16} />Share</Btn> chini ya Safari. Kwenye iOS mpya kipo ndani ya menyu ya <Btn><Icon name="dots" size={16} /></Btn>.
    </Step>
    <Step n={2} demo={
      <div className="ig-menu">
        <span className="ig-row mute">Copy<Icon name="copy" size={18} /></span>
        <span className="ig-row on">Add to Home Screen<Icon name="addSquare" size={18} /></span>
        <span className="ig-row mute">Add Bookmark<Icon name="book" size={18} /></span>
      </div>
    }>
      Shuka chini kidogo, gusa <Btn><Icon name="addSquare" size={16} />Add to Home Screen</Btn> (Ongeza kwenye Skrini ya Mwanzo).
    </Step>
    <Step n={3} demo={
      <div className="ig-add">
        <span className="mute">Cancel</span><b>Add to Home Screen</b><span className="ig-hit txt">Add</span>
      </div>
    }>
      Hakikisha <b>Open as Web App</b> imewashwa (ikionekana), kisha gusa <Btn>Add</Btn> juu kulia.
    </Step>
    <Step n={4}>Tafuta aikoni ya kete <img src="/apple-touch-icon.png" alt="" className="ig-icon" /> kwenye skrini yako — gusa ucheze kama app, skrini nzima, bila upau wa Safari.</Step>
  </>
}

function AndroidSteps() {
  const { canPrompt, prompt } = useInstall()
  const say = useGame(s => s.say)
  return <>
    {canPrompt && (
      <button className="btn gold block ig-go" onClick={async () => { const ok = await prompt(); if (ok) { sfx.good(); say('Bongopoly imewekwa kwenye simu yako!') } }}>
        <Icon name="download" size={22} />Sakinisha sasa
      </button>
    )}
    {canPrompt && <p className="hint center">au kwa mkono:</p>}
    {inAppBrowser() && <div className="ig-warn"><Icon name="info" size={18} /><span>Upo ndani ya WhatsApp/Instagram. Gusa <b>⋮</b> kisha <b>Open in Chrome</b>, halafu fuata hatua hizi.</span></div>}
    <Step n={1} demo={<div className="ig-bar"><span className="ig-url">bongopoly.vercel.app</span><span className="ig-hit"><Icon name="dotsV" size={22} /></span></div>}>
      Kwenye Chrome, gusa menyu <Btn><Icon name="dotsV" size={16} /></Btn> juu kulia.
    </Step>
    <Step n={2} demo={
      <div className="ig-menu">
        <span className="ig-row mute">Share…<Icon name="share" size={18} /></span>
        <span className="ig-row on">Add to Home screen<Icon name="phone" size={18} /></span>
      </div>
    }>
      Gusa <Btn><Icon name="phone" size={16} />Add to Home screen</Btn> au <Btn><Icon name="download" size={16} />Install app</Btn>.
    </Step>
    <Step n={3}>Gusa <Btn>Install</Btn> / <Btn>Add</Btn>. Aikoni ya kete <img src="/icon-192.png" alt="" className="ig-icon" /> itaonekana kwenye skrini yako.</Step>
  </>
}

export function InstallGuide() {
  const [tab, setTab] = useState<Platform>(() => platform() === 'android' ? 'android' : 'ios')
  if (installed()) return <p className="hint center">Bongopoly tayari ipo kwenye skrini yako ya mwanzo. Furahia!</p>
  return (
    <div className="ig">
      <p className="hint">Weka Bongopoly kwenye skrini ya mwanzo ya simu yako ufungue kwa mguso mmoja, skrini nzima, kama app — bure, bila App Store wala Play Store.</p>
      <div className="seg ig-tabs">
        <button className={tab === 'ios' ? 'on' : ''} onClick={() => setTab('ios')}>iPhone / iPad</button>
        <button className={tab === 'android' ? 'on' : ''} onClick={() => setTab('android')}>Android</button>
      </div>
      {tab === 'ios' ? <IosSteps /> : <AndroidSteps />}
    </div>
  )
}

/** Home-screen card that opens the guide (hidden once installed, or if dismissed). */
export function InstallCard() {
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState(() => { try { return installed() || localStorage.getItem('bongopoly:install-hide') === '1' } catch { return false } })
  if (hidden) return null
  return <>
    <div className="row-link card install-card" role="button" tabIndex={0} onClick={() => setOpen(true)}>
      <img src="/apple-touch-icon.png" alt="" className="ic-icon" />
      <div className="grow"><b>Weka kwenye simu yako</b><div className="mute">Fungua Bongopoly kama app kutoka skrini ya mwanzo</div></div>
      <button className="icon-btn small" aria-label="Ficha" onClick={e => { e.stopPropagation(); setHidden(true); try { localStorage.setItem('bongopoly:install-hide', '1') } catch { /* */ } }}><Icon name="close" size={16} /></button>
    </div>
    <Sheet open={open} onClose={() => setOpen(false)} title="Weka kwenye simu"><InstallGuide /></Sheet>
  </>
}
