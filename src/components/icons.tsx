// Bongopoly icon set — thick ink strokes with a flat colour fill (the Ubongo "paper & ink" style). No emoji.
import type { CSSProperties } from 'react'
import type { TokenId } from '../game/tokens'

type P = { size?: number; className?: string; style?: CSSProperties; fill?: string }
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

const paths = {
  back: () => <path d="M14.5 5 7.5 12l7 7" {...S} strokeWidth={2.6} />,
  next: () => <path d="M9.5 5l7 7-7 7" {...S} strokeWidth={2.6} />,
  close: () => <path d="M6 6l12 12M18 6 6 18" {...S} strokeWidth={2.6} />,
  check: () => <path d="m5 12.5 4.5 4.5L19 7" {...S} strokeWidth={2.8} />,
  plus: () => <path d="M12 5v14M5 12h14" {...S} strokeWidth={2.8} />,
  minus: () => <path d="M5 12h14" {...S} strokeWidth={2.8} />,
  play: (f: string) => <path d="M7 4.5v15l12-7.5Z" {...S} fill={f} />,
  home: (f: string) => <><path d="M3.5 11 12 4l8.5 7" {...S} /><path d="M5.5 9.5V20h13V9.5" {...S} fill={f} /><path d="M10 20v-5.5h4V20" {...S} /></>,
  house: (f: string) => <><path d="M4 11.5 12 5l8 6.5V20H4Z" {...S} fill={f} /><path d="M10 20v-5h4v5" {...S} /></>,
  ghorofa: (f: string) => <><path d="M6 3.5h12V21H6Z" {...S} fill={f} /><path d="M9 7h2M13 7h2M9 10.5h2M13 10.5h2M9 14h2M13 14h2M10.5 21v-3.5h3V21" {...S} strokeWidth={1.8} /></>,
  users: (f: string) => <><circle cx="9" cy="8.5" r="3.5" {...S} fill={f} /><path d="M2.5 19.5a6.5 6.5 0 0 1 13 0M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14a6.5 6.5 0 0 1 3.5 5.5" {...S} /></>,
  user: (f: string) => <><circle cx="12" cy="8.5" r="4" {...S} fill={f} /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" {...S} /></>,
  bot: (f: string) => <><rect x="4.5" y="7.5" width="15" height="12" rx="3.5" {...S} fill={f} /><path d="M12 7.5V4.5M9.5 12.5v1.5M14.5 12.5v1.5M9.5 16.5h5M2.5 12v3M21.5 12v3" {...S} /><circle cx="12" cy="3.6" r="1.2" fill="currentColor" /></>,
  handshake: (f: string) => <><path d="M2.5 8.5 6 6l4 1.5 3-1.5 4.5 1 4 2.5-4 6.5-2 1-6-5" {...S} fill={f} /><path d="M2.5 8.5 7 15l3 2.5 2 1M10 12l2.5 2.5M12.5 10.5l3 3" {...S} /></>,
  list: () => <path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" {...S} strokeWidth={2.6} />,
  sound: (f: string) => <><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" {...S} fill={f} /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" {...S} /></>,
  mute: (f: string) => <><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" {...S} fill={f} /><path d="m16 9.5 5 5M21 9.5l-5 5" {...S} /></>,
  vibrate: (f: string) => <><rect x="7.5" y="3.5" width="9" height="17" rx="2.5" {...S} fill={f} /><path d="M4 8.5v7M2 10.5v3M20 8.5v7M22 10.5v3" {...S} /></>,
  gear: (f: string) => <><circle cx="12" cy="12" r="3.2" {...S} fill={f} /><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3 5.5 5.5" {...S} /></>,
  book: (f: string) => <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z" {...S} fill={f} /><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M8.5 7.5h7M8.5 11h5" {...S} /></>,
  dice: (f: string) => <><rect x="3.5" y="3.5" width="17" height="17" rx="4" {...S} fill={f} /><circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" /><circle cx="15.5" cy="15.5" r="1.4" fill="currentColor" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /></>,
  lock: (f: string) => <><rect x="5" y="10.5" width="14" height="10" rx="2.5" {...S} fill={f} /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2" {...S} /></>,
  bars: (f: string) => <><rect x="3.5" y="3.5" width="17" height="17" rx="2" {...S} fill={f} /><path d="M8 3.5v17M12 3.5v17M16 3.5v17M3.5 12h17" {...S} /></>,
  key: (f: string) => <><circle cx="8" cy="15" r="4.5" {...S} fill={f} /><path d="m11.2 11.8 8.3-8.3M16.5 6.5l2.5 2.5M14 9l2 2" {...S} /></>,
  cash: (f: string) => <><rect x="2.5" y="6" width="19" height="12" rx="2" {...S} fill={f} /><circle cx="12" cy="12" r="2.8" {...S} /><path d="M6 9.5v5M18 9.5v5" {...S} /></>,
  wallet: (f: string) => <><path d="M3.5 7.5h15a2 2 0 0 1 2 2V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19Z" {...S} fill={f} /><path d="M3.5 7.5 15 3.5l1.5 4M16 13.5h.01" {...S} strokeWidth={2.6} /></>,
  gavel: (f: string) => <><path d="m13.5 4 6.5 6.5-3 3L10.5 7Z" {...S} fill={f} /><path d="m12.5 11.5-8 8M4 21h8" {...S} /></>,
  flag: (f: string) => <><path d="M5 21V4M5 4h11l-2 4 2 4H5" {...S} fill={f} /></>,
  info: (f: string) => <><circle cx="12" cy="12" r="9" {...S} fill={f} /><path d="M12 11v5.5M12 7.5h.01" {...S} strokeWidth={2.6} /></>,
  sun: (f: string) => <><circle cx="12" cy="12" r="4.5" {...S} fill={f} /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" {...S} /></>,
  moon: (f: string) => <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" {...S} fill={f} />,
  trophy: (f: string) => <><path d="M7 4h10v5a5 5 0 0 1-10 0Z" {...S} fill={f} /><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v3M8 20h8l-1-3H9Z" {...S} /></>,
  crown: (f: string) => <><path d="M4 8l4 4 4-7 4 7 4-4-2 10H6Z" {...S} fill={f} /><path d="M6 21h12" {...S} /></>,
  bus: (f: string) => <><rect x="2.5" y="5.5" width="19" height="11" rx="2.5" {...S} fill={f} /><path d="M2.5 10.5h19M7 5.5v5M12 5.5v5M17 5.5v5" {...S} strokeWidth={1.8} /><circle cx="7" cy="17.5" r="1.8" {...S} fill="#fff" /><circle cx="17" cy="17.5" r="1.8" {...S} fill="#fff" /></>,
  plug: (f: string) => <><circle cx="12" cy="12" r="9" {...S} fill={f} /><path d="M9.5 7v3M14.5 7v3M8 10h8v2a4 4 0 0 1-8 0ZM12 16v3" {...S} /></>,
  drop: () => <path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11Z" {...S} fill="#45a6de" />,
  coins: () => <><ellipse cx="12" cy="17" rx="6" ry="2.2" {...S} fill="#f5b800" /><path d="M6 17v-3M18 17v-3" {...S} /><ellipse cx="12" cy="14" rx="6" ry="2.2" {...S} fill="#f5b800" /><path d="M6 14v-3M18 14v-3" {...S} /><ellipse cx="12" cy="11" rx="6" ry="2.2" {...S} fill="#ffcf33" /></>,
  notes: () => <><rect x="3" y="8" width="15" height="9" rx="1.5" transform="rotate(-10 10 12)" {...S} fill="#9fd08a" /><rect x="6" y="9" width="15" height="9" rx="1.5" {...S} fill="#b9e3a7" /><circle cx="13.5" cy="13.5" r="2" {...S} /></>,
  question: (f: string) => <><circle cx="12" cy="12" r="9" {...S} fill={f} /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" {...S} strokeWidth={2.4} /></>,
  hands: (f: string) => <><circle cx="12" cy="8" r="3" {...S} fill={f} /><path d="M7 21v-6.5a5 5 0 0 1 10 0V21M7 14.5 3.5 9 2.5 5M17 14.5 20.5 9l1-4" {...S} /></>,
  arrow: () => <path d="M5 12h14M13 6l6 6-6 6" {...S} strokeWidth={2.6} />,
  iosShare: () => <><path d="M8.5 9.5H7a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 17 9.5h-1.5" {...S} /><path d="M12 14V3.5M8.5 7 12 3.5 15.5 7" {...S} /></>,
  addSquare: (f: string) => <><rect x="4" y="4" width="16" height="16" rx="4" {...S} fill={f} /><path d="M12 8.5v7M8.5 12h7" {...S} /></>,
  dots: () => <><circle cx="6" cy="12" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><circle cx="18" cy="12" r="1.6" fill="currentColor" /></>,
  dotsV: () => <><circle cx="12" cy="6" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><circle cx="12" cy="18" r="1.6" fill="currentColor" /></>,
  phone: (f: string) => <><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" {...S} fill={f} /><path d="M10.5 18.5h3" {...S} /></>,
  download: () => <><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" {...S} /></>,
  globe: (f: string) => <><circle cx="12" cy="12" r="8.5" {...S} fill={f} /><path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5S9.4 5.9 12 3.5Z" {...S} /></>,
  share: (f: string) => <><circle cx="17.5" cy="5.5" r="2.6" {...S} fill={f} /><circle cx="6.5" cy="12" r="2.6" {...S} fill={f} /><circle cx="17.5" cy="18.5" r="2.6" {...S} fill={f} /><path d="m8.8 10.7 6.4-3.9M8.8 13.3l6.4 3.9" {...S} /></>,
  copy: (f: string) => <><rect x="8.5" y="8.5" width="11" height="11" rx="2" {...S} fill={f} /><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" {...S} /></>,
  refresh: () => <><path d="M19.5 12A7.5 7.5 0 1 1 17 6.4" {...S} /><path d="M19.5 4v4h-4" {...S} /></>,
  stamp: (f: string) => <><path d="M9 3.5h6v6l2.5 3h-11L9 9.5Z" {...S} fill={f} /><path d="M5 15.5h14v3H5ZM5 21h14" {...S} /></>,
  clock: (f: string) => <><circle cx="12" cy="13" r="7.5" {...S} fill={f} /><path d="M12 9.5V13l2.5 1.8M10 3h4" {...S} /></>,
  eye: (f: string) => <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" {...S} fill={f} /><circle cx="12" cy="12" r="3" {...S} /></>,
  speed: (f: string) => <><path d="M3.5 17a8.5 8.5 0 1 1 17 0" {...S} fill={f} /><path d="m12 17 4-5.5" {...S} strokeWidth={2.6} /></>,
}
export type IconName = keyof typeof paths

export function Icon({ name, size = 22, className, style, fill = 'none' }: P & { name: IconName }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      {paths[name](fill)}
    </svg>
  )
}

// ---------------------------------------------------------------- the 10 game pieces
const T = { ...S, strokeWidth: 1.9 }
const TOKEN_ART: Record<TokenId, (c: string) => JSX.Element> = {
  askari: c => <><path d="M6 21.5h12v-3H6Z" {...T} fill={c} /><circle cx="12.5" cy="5" r="1.8" {...T} fill={c} /><path d="M12.5 7v5.5l-2.5 6M12.5 12.5l2.5 6M12.5 8.5l3 2.5M12.5 8.5 9 10" {...T} /><path d="M9 10 4 6.5" {...T} strokeWidth={1.4} /><path d="M10.6 3.6h3.8" {...T} /></>,
  mwenge: c => <><path d="M12 2.5c2.5 2.5 2.8 5 1 7h-2c-1.8-2-1.5-4.5 1-7Z" {...T} fill="#f5b800" /><path d="M8 9.5h8l-1.5 3h-5Z" {...T} fill={c} /><path d="M10.5 12.5 11 21h2l.5-8.5" {...T} fill={c} /><path d="M9 21.5h6" {...T} /></>,
  mnazi: c => <><path d="M12.5 21.5c-.5-5 0-9 .5-12" {...T} /><path d="M13 9.5C11 6 7 5 4 7c3 0 6 1 9 2.5ZM13 9.5c2-3.5 6-4.5 9-2.5-3 0-6 1-9 2.5ZM13 9.5c-1-3-1-5.5 1-7.5.8 2.5.5 5-1 7.5ZM13 9.5c-3 0-6 2-7 5 2.5-2 4.5-3.5 7-5ZM13 9.5c3 0 5.5 2 6.5 5-2.5-2-4-3.5-6.5-5Z" {...T} fill={c} /><path d="M8.5 21.5h8" {...T} /></>,
  mkokoteni: c => <><path d="M3 9.5h12v6H3Z" {...T} fill={c} /><path d="M15 12.5h6.5M15 10l6.5-.5" {...T} /><circle cx="8" cy="18" r="2.6" {...T} fill="#fff" /><path d="M8 15.5v5M5.5 18h5" {...T} strokeWidth={1.2} /></>,
  daladala: c => <><path d="M2.5 16.5V8.5a2 2 0 0 1 2-2h12l4.5 4.5v5.5Z" {...T} fill={c} /><path d="M5 9h3v3H5ZM9.5 9h3v3h-3ZM14 9h2.5l2.5 3H14Z" {...T} fill="#fff" strokeWidth={1.4} /><circle cx="7" cy="17.5" r="1.9" {...T} fill="#fff" /><circle cx="16.5" cy="17.5" r="1.9" {...T} fill="#fff" /></>,
  bodaboda: c => <><circle cx="5.5" cy="16.5" r="3.2" {...T} fill="#fff" /><circle cx="18.5" cy="16.5" r="3.2" {...T} fill="#fff" /><path d="M5.5 16.5 9 11h6l3.5 5.5M15 11l-1.5-4h2.5" {...T} /><path d="M8.5 11h7l-1.5 3.5h-4.5Z" {...T} fill={c} /></>,
  mtumbwi: c => <><path d="M2 13.5h20c-1.5 3.5-5 5-10 5s-8.5-1.5-10-5Z" {...T} fill={c} /><path d="m15 4.5-4 13M9 19.5l2-2" {...T} /><path d="M14 4l2 .8-1 2.5" {...T} fill={c} /></>,
  bajaji: c => <><path d="M4 16V9.5A5.5 5.5 0 0 1 9.5 4h4A6.5 6.5 0 0 1 20 10.5V16Z" {...T} fill={c} /><path d="M9 7h5v4.5H6.5V9.5A2.5 2.5 0 0 1 9 7Z" {...T} fill="#fff" strokeWidth={1.4} /><circle cx="7" cy="17.5" r="2" {...T} fill="#fff" /><circle cx="17" cy="17.5" r="2" {...T} fill="#fff" /></>,
  baiskeli: c => <><circle cx="6" cy="15.5" r="3.6" {...T} fill="#fff" /><circle cx="18" cy="15.5" r="3.6" {...T} fill="#fff" /><path d="M6 15.5 9.5 9h6.5L18 15.5M9.5 9 12 15.5h-6M16 9l-1-3h2.5M12 15.5 16 9M8.5 7h3" {...T} /><circle cx="12" cy="15.5" r="1.2" {...T} fill={c} strokeWidth={1.2} /></>,
  kikapu: c => <><path d="M3.5 10.5h17l-2 10h-13Z" {...T} fill={c} /><path d="M7 10.5a5 5 0 0 1 10 0" {...T} /><path d="M5 14h14M5.8 17.5h12.4M9 10.5l.5 10M15 10.5l-.5 10M12 10.5v10" {...T} strokeWidth={1.2} /></>,
}
export function TokenArt({ id, size = 24, color = '#fffdf8' }: { id: TokenId; size?: number; color?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>{TOKEN_ART[id](color)}</svg>
}
/** A round player piece: token art on a coloured disc. */
const isDark = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 70 }
export function Piece({ id, color, size = 28, ring = true }: { id: TokenId; color: string; size?: number; ring?: boolean }) {
  const dark = isDark(color)
  return (
    <span className="piece" style={{ width: size, height: size, background: color, color: dark ? '#fffdf8' : '#141414', borderWidth: ring ? Math.max(1.5, size / 16) : 0 }}>
      <TokenArt id={id} size={size * 0.74} color={dark ? 'rgba(255,255,255,.18)' : '#fffdf8'} />
    </span>
  )
}
