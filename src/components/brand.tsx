// Bongopoly brand pieces, redrawn from the printed box, board, deeds, cards and money.
import { motion } from 'framer-motion'
import { CSSProperties, ReactNode, useEffect, useState } from 'react'
import { BOARD, GROUPS, STATION_RENT, mortgageValue, tsh, unmortgageCost } from '../game/board'
import { CARDS, DECK_NAME, Deck } from '../game/cards'
import { Icon } from './icons'

// ---------------------------------------------------------------- kanga triangle border
const MAROON = '#5b1a14', MUSTARD = '#e9b44c', SLATE = '#8da2b5', RUST = '#a8432c'
function kangaTile(vertical = false) {
  const tri = (x: number, down: boolean, c: string) => down
    ? `<path d="M${x - 2.6} 3.2 L${x + 2.6} 3.2 L${x} 7.4Z" fill="none" stroke="${c}" stroke-width="1.3" stroke-linejoin="round"/>`
    : `<path d="M${x - 2.6} 11 L${x + 2.6} 11 L${x} 6.8Z" fill="none" stroke="${c}" stroke-width="1.3" stroke-linejoin="round"/>`
  const body = `<path d="M0 1.2 L6 12.8 L12 1.2 L18 12.8 L24 1.2 L30 12.8 L36 1.2 L42 12.8 L48 1.2" fill="none" stroke="${MAROON}" stroke-width="1.6" stroke-linejoin="round"/>`
    + tri(6, true, MUSTARD) + tri(12, false, RUST) + tri(18, true, SLATE) + tri(24, false, MUSTARD) + tri(30, true, RUST) + tri(36, false, SLATE) + tri(42, true, MUSTARD)
  const svg = vertical
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="48" viewBox="0 0 14 48"><g transform="translate(14 0) rotate(90)">${body}</g></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="14" viewBox="0 0 48 14">${body}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
export const KANGA_H = kangaTile(false), KANGA_V = kangaTile(true)
/** A frame with the box's hand-drawn triangle border on all four sides. */
export function Kanga({ children, className = '', style, band = 14 }: { children?: ReactNode; className?: string; style?: CSSProperties; band?: number }) {
  return (
    <div className={`kanga ${className}`} style={{ ...style, ['--kb' as any]: `${band}px`, ['--kh' as any]: KANGA_H, ['--kv' as any]: KANGA_V }}>
      {children}
    </div>
  )
}
/** The little squiggle divider from the deeds and booklet. */
export const Squiggle = ({ width = 180, color = '#9a9a9a' }: { width?: number; color?: string }) => (
  <svg width={width} height="8" viewBox={`0 0 ${width} 8`} aria-hidden style={{ display: 'block', margin: '0 auto' }}>
    <path d={Array.from({ length: Math.floor(width / 8) }, (_, i) => `${i ? 'L' : 'M'}${i * 8} ${i % 2 ? 1 : 7}`).join(' ')} fill="none" stroke={color} strokeWidth="1.4" />
  </svg>
)

// ---------------------------------------------------------------- logo + skyline
export function Logo({ size = 64, sub = true, edition = 'SPECIAL EDITION' }: { size?: number; sub?: boolean; edition?: string | null }) {
  return (
    <div className="logo" style={{ ['--ls' as any]: `${size}px` }}>
      {edition && <div className="logo-ed">{edition}</div>}
      <div className="logo-word">BONGOPOLY<sup>®</sup></div>
      {sub && <div className="logo-sub">Pambana na hali yako</div>}
    </div>
  )
}

/** Dar es Salaam skyline: Askari monument, towers, cathedral, palms, Uhuru torch, the Kigamboni bridge — and the city's wheels. */
export function Skyline({ color = '#d98f2a', dark = '#6b4b1f', height = 110, vehicles = true }: { color?: string; dark?: string; height?: number; vehicles?: boolean }) {
  return (
    <svg viewBox="0 0 400 120" width="100%" height={height} preserveAspectRatio="xMidYMax meet" aria-hidden className="skyline">
      <g fill={color}>
        <rect x="40" y="58" width="38" height="62" /><rect x="84" y="40" width="30" height="80" />
        <path d="M120 120V30l14-10 14 10v90Z" /><rect x="152" y="18" width="26" height="102" rx="2" /><rect x="182" y="10" width="26" height="110" rx="2" />
        <rect x="212" y="46" width="30" height="74" /><rect x="246" y="30" width="22" height="90" /><rect x="272" y="56" width="34" height="64" />
        <path d="M100 120V88l10-22 10 22v32Z" />
        {/* Kigamboni bridge */}
        <path d="M336 120V46h5v74Z" /><path d="M338 48 300 104M338 48 312 104M338 48 324 104M338 48 352 104M338 48 364 104M338 48 376 104" stroke={color} strokeWidth="1.5" fill="none" />
        <rect x="290" y="102" width="110" height="4" />
      </g>
      <g fill={color} opacity=".55">{[50, 58, 66, 92, 100, 158, 166, 188, 196, 218, 228, 252, 280, 290].map((x, i) => <rect key={i} x={x} y={50 + (i % 4) * 14} width="4" height="40" />)}</g>
      <g fill={dark}>
        {/* Askari monument */}
        <rect x="6" y="74" width="34" height="46" />
        <path d="M22 74l-3-12 2-10-4-3 2-6h3l1-4 3 1-1 3 3 3-1 10 4 6-2 2-3-5-1 9 2 6Z" />
        <path d="M17 52 4 46" stroke={dark} strokeWidth="1.6" />
        {/* palms */}
        <path d="M70 120c0-14 2-24 6-34M76 86c-6-6-14-6-18-2 6-1 11 0 18 2Zm0 0c4-8 12-10 18-6-6 0-11 2-18 6Zm0 0c-2-6 0-12 6-14-2 5-3 9-6 14Zm0 0c-8 2-12 8-12 13 4-6 8-9 12-13Z" stroke={dark} strokeWidth="2" />
        <path d="M258 120c0-12 2-20 5-28M263 92c-5-5-12-5-15-2 5-1 9 0 15 2Zm0 0c3-7 10-8 15-5-5 0-9 2-15 5Zm0 0c-6 2-10 6-10 11 3-5 6-8 10-11Z" stroke={dark} strokeWidth="2" />
        {/* Uhuru torch */}
        <path d="M386 120V70h6v50Z" /><path d="M383 70h12l-2-6h-8Z" /><path d="M389 64c-3-4-2-8 0-11 2 3 3 7 0 11Z" fill="#f5b800" />
      </g>
      {vehicles && <g fill={dark}>
        <rect x="70" y="100" width="64" height="16" rx="3" /><circle cx="82" cy="117" r="4" /><circle cx="122" cy="117" r="4" />
        <rect x="150" y="104" width="40" height="12" rx="3" /><circle cx="158" cy="117" r="3.5" /><circle cx="182" cy="117" r="3.5" />
        <path d="M206 116V104a8 8 0 0 1 8-8h8a10 10 0 0 1 10 10v10Z" /><circle cx="212" cy="117" r="3.5" /><circle cx="228" cy="117" r="3.5" />
        <circle cx="246" cy="115" r="5" fill="none" stroke={dark} strokeWidth="2.5" /><circle cx="268" cy="115" r="5" fill="none" stroke={dark} strokeWidth="2.5" /><path d="M246 115l8-9h8l6 9M254 106l2-5" stroke={dark} strokeWidth="2.5" fill="none" />
      </g>}
    </svg>
  )
}

// ---------------------------------------------------------------- dice
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
}
export function Die({ n, size = 44, tint = '#fff' }: { n: number; size?: number; tint?: string }) {
  if (!PIPS[n]) n = 1
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label={`kete ${n}`}>
      <rect x="5" y="5" width="90" height="90" rx="20" fill={tint} stroke="#141414" strokeWidth="6" />
      <path d="M14 78c8 8 20 10 36 10s28-2 36-10" fill="none" stroke="#141414" strokeOpacity=".12" strokeWidth="6" strokeLinecap="round" />
      {PIPS[n].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="9" fill="#141414" />)}
    </svg>
  )
}
export function DicePair({ dice, rolling, rollKey, size = 46 }: { dice: [number, number]; rolling: boolean; rollKey: number; size?: number }) {
  const [faces, setFaces] = useState<[number, number]>(dice)
  useEffect(() => {
    if (!rolling) return
    const iv = setInterval(() => setFaces([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]), 80)
    return () => clearInterval(iv)
  }, [rolling])
  const shown = rolling ? faces : dice
  return (
    <div className="dice">
      {[0, 1].map(k => (
        <motion.div key={`${k}-${rollKey}-${rolling}`} initial={{ rotate: k ? 200 : -220, y: -30, scale: .6 }} animate={rolling ? { rotate: [0, 90, 200, 300, 360], y: [0, -14, 0, -8, 0] } : { rotate: k ? 8 : -10, y: 0, scale: 1 }}
          transition={rolling ? { duration: .5, repeat: Infinity, ease: 'linear' } : { type: 'spring', stiffness: 260, damping: 14 }}>
          <Die n={shown[k]} size={size} tint={k ? '#9fd3f2' : '#ffffff'} />
        </motion.div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- money
export const DENOMS = [500_000, 100_000, 50_000, 20_000, 10_000, 5_000, 1_000, 500] as const
const NOTE: Record<number, { bg: string; band: string; ink: string; edge: string; words: string }> = {
  500: { bg: '#d4ecdc', band: '#bfe0cb', ink: '#1d5b36', edge: '#3c8a5a', words: 'Shilingi Mia Tano' },
  1000: { bg: '#c6e3f5', band: '#acd5ee', ink: '#1d3f6e', edge: '#2f6fb2', words: 'Shilingi Elfu Moja' },
  5000: { bg: '#e2d9ef', band: '#d0c3e6', ink: '#3b2a66', edge: '#7a5bb5', words: 'Shilingi Elfu Tano' },
  10000: { bg: '#f8d3d0', band: '#f2b9b5', ink: '#9b1d1d', edge: '#e0454a', words: 'Shilingi Elfu Kumi' },
  20000: { bg: '#f4b497', band: '#ea9a77', ink: '#5a2a14', edge: '#a94e28', words: 'Shilingi Elfu Ishirini' },
  50000: { bg: '#89a6cc', band: '#7593bd', ink: '#1f2d44', edge: '#b9cae2', words: 'Shilingi Elfu Hamsini' },
  100000: { bg: '#f3cf92', band: '#e8bb73', ink: '#6b3f12', edge: '#b07a3a', words: 'Shilingi Laki Moja' },
  500000: { bg: '#dcdee1', band: '#c9ccd0', ink: '#2a2a2a', edge: '#8f9398', words: 'Shilingi Laki Tano' },
}
/** A note of the "Benki Kuu ya Bongopoly". */
export function Banknote({ value, width = 220, style }: { value: number; width?: number; style?: CSSProperties }) {
  const n = NOTE[value]; const v = value.toLocaleString('en-US')
  const zig = Array.from({ length: 12 }, (_, i) => `${i % 2 ? 7 : 1},${i * 10}`).join(' ')
  return (
    <svg viewBox="0 0 220 110" width={width} height={width / 2} style={style} className="note" aria-label={`${v} shilingi`}>
      <rect x="1" y="1" width="218" height="108" rx="6" fill={n.bg} stroke={n.edge} strokeWidth="2" />
      <rect x="60" y="1" width="40" height="108" fill={n.band} /><rect x="118" y="1" width="14" height="108" fill={n.band} />
      <g fill="none" stroke={n.ink} strokeOpacity=".16" strokeWidth="1">
        {[0, 1, 2, 3, 4].map(k => <path key={k} d={`M12 ${20 + k * 16}c14-10 26 8 40-2s22-14 30 0`} />)}
        <ellipse cx="38" cy="58" rx="22" ry="30" /><ellipse cx="38" cy="58" rx="14" ry="20" />
      </g>
      <g fill="none" stroke={n.edge} strokeWidth="2.2"><polyline points={zig} transform="translate(2 0)" /><polyline points={zig} transform="translate(210 0)" /></g>
      <g fill={n.edge} opacity=".8">{[0, 1, 2, 3, 4].map(k => <rect key={k} x="182" y={14 + k * 18} width="5" height="10" />)}</g>
      <text x="110" y="20" textAnchor="middle" fontFamily="Londrina Solid, sans-serif" fontWeight="900" fontSize="11" fill={n.ink} letterSpacing=".5">BENKI KUU YA BONGOPOLY</text>
      <text x="26" y="20" fontFamily="Archivo, sans-serif" fontWeight="900" fontSize="10" fill={n.ink} fillOpacity=".55">{v}</text>
      <text x="105" y="70" textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight="900" fontStretch="80%" fontSize={value >= 100_000 ? 30 : 34} fill={n.ink}>{v}</text>
      <text x="105" y="86" textAnchor="middle" fontFamily="Patrick Hand, cursive" fontSize="10" fill={n.ink}>{n.words}</text>
      <text x="196" y="101" textAnchor="end" fontFamily="Archivo, sans-serif" fontWeight="900" fontSize="10" fill={n.ink} fillOpacity=".55">{v}</text>
    </svg>
  )
}
/** Fewest notes that make up an amount (how the bank would hand it over). */
export function notesFor(amount: number) {
  const out: [number, number][] = []
  let left = Math.max(0, Math.round(amount))
  for (const d of DENOMS) { const c = Math.floor(left / d); if (c) { out.push([d, c]); left -= c * d } }
  return out
}

// ---------------------------------------------------------------- title deed (Hati Miliki)
export function Deed({ space, owner, mortgaged, houses = 0, width = 260 }: { space: number; owner?: { name: string; color: string } | null; mortgaged?: boolean; houses?: number; width?: number }) {
  const s = BOARD[space]
  const grp = s.group ? GROUPS[s.group] : null
  const row = (a: ReactNode, b: ReactNode, on = false) => <div className={`d-row${on ? ' on' : ''}`}><span>{a}</span><b>{b}</b></div>
  return (
    <Kanga className="deed" style={{ width }} band={12}>
      <div className="deed-in">
        {grp ? (
          <div className="deed-band" style={{ background: grp.color, color: grp.ink }}>
            <small>Hati Miliki Ya</small>
            <strong>{s.name}</strong>
          </div>
        ) : (
          <div className="deed-head">
            <div className="deed-icon">{s.kind === 'station' ? <Icon name="bus" size={64} fill="#141414" /> : s.i === 12 ? <Icon name="plug" size={56} fill="#f5b800" /> : <Icon name="drop" size={56} />}</div>
            <small>Hati Miliki Ya</small>
            <em>{s.sub}</em>
            <strong>{s.name}</strong>
          </div>
        )}
        <Squiggle width={190} />
        <div className="deed-rows">
          {s.kind === 'prop' && <>
            {row('KODI YA KIWANJA', tsh(s.rent![0]), houses === 0)}
            {row('Ukimiliki kundi zima', tsh(s.rent![0] * 2))}
            {[1, 2, 3, 4].map(h => <div key={h}>{row(`Na nyumba ${h}`, tsh(s.rent![h]), houses === h)}</div>)}
            {row('Na GHOROFA', tsh(s.rent![5]), houses === 5)}
            <div className="d-sep" />
            {row('Bei ya nyumba', tsh(s.house!))}
            {row('Bei ya ghorofa', `${tsh(s.house!)} + nyumba`)}
          </>}
          {s.kind === 'station' && <>
            {row('KODI YA KITUO', tsh(STATION_RENT[0]))}
            <div className="d-note">Kodi ya kituo iwapo mmiliki ana miliki…</div>
            {row('Vituo viwili 2', tsh(STATION_RENT[1]))}
            {row('Vituo vitatu 3', tsh(STATION_RENT[2]))}
            {row('Vituo vinne 4', tsh(STATION_RENT[3]))}
          </>}
          {s.kind === 'utility' && <>
            <div className="d-note">Ukimiliki kampuni moja, kodi ni mara <b>4,000</b> ya nambari za kete.</div>
            <div className="d-note">Ukimiliki kampuni zote mbili (TANESCO na DAWASA), kodi ni mara <b>10,000</b> ya nambari za kete.</div>
          </>}
          <div className="d-sep" />
          {row('Rehani', tsh(mortgageValue(space)))}
          {row('Kutoa rehani (110%)', tsh(unmortgageCost(space)))}
        </div>
        <div className="deed-foot">
          <span className="chip">Bei {tsh(s.price!)}</span>
          {owner ? <span className="chip" style={{ background: owner.color, color: '#fff' }}>{owner.name}</span> : <span className="chip">Benki</span>}
        </div>
        {mortgaged && <div className="stamp deed-stamp">REHANI</div>}
      </div>
    </Kanga>
  )
}

// ---------------------------------------------------------------- Bahati Nasibu / Vituko vya Maisha cards
export function CardBack({ deck, width = 300 }: { deck: Deck; width?: number }) {
  return (
    <div className={`gcard back ${deck}`} style={{ width }}>
      <Kanga className="gcard-frame" band={12}>
        <div className="gcard-title">{deck === 'chest' ? <Icon name="hands" size={36} fill="#fdbe5f" /> : <Icon name="question" size={34} fill="#fdbe5f" />}<span>{DECK_NAME[deck]}</span></div>
      </Kanga>
    </div>
  )
}
export function CardFront({ id, width = 300 }: { id: string; width?: number }) {
  const c = CARDS[id]
  return (
    <div className={`gcard front ${c.deck}${c.special ? ' special' : ''}`} style={{ width }}>
      <Kanga className="gcard-frame" band={12}>
        <div className="gcard-body">
          {c.special ? <div className="se">SPECIAL EDITION</div> : <div className="deck-tag">{DECK_NAME[c.deck]}</div>}
          <p>{c.text}</p>
          <Squiggle width={170} color="#b5b0a6" />
        </div>
      </Kanga>
    </div>
  )
}
