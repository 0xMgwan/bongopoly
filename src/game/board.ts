// BONGOPOLY Special Edition — Dar es Salaam board.
// Positions, names, prices and colour groups follow the printed board (NENDA top-right, play goes clockwise).
// Rents follow the printed title deeds (e.g. Kivukoni: 25k / 50k / 100k / 200k).

export type Group = 'kahawia' | 'samawati' | 'waridi' | 'machungwa' | 'nyekundu' | 'njano' | 'kijani' | 'buluu'
export type SpaceKind = 'go' | 'prop' | 'station' | 'utility' | 'tax' | 'chance' | 'chest' | 'jail' | 'parking' | 'gotojail'

export type Space = {
  i: number
  kind: SpaceKind
  name: string
  short: string          // label on the small board tile
  price?: number
  group?: Group
  rent?: number[]        // [kiwanja kitupu, nyumba 1, 2, 3, 4, ghorofa]
  house?: number         // price of one nyumba (and of the ghorofa)
  tax?: number
  sub?: string           // small caption (e.g. "Kituo cha Mwendokasi")
}

export const GROUPS: Record<Group, { name: string; color: string; ink: string; members: number[] }> = {
  kahawia: { name: 'Kahawia', color: '#8a4b26', ink: '#fff', members: [1, 3] },
  samawati: { name: 'Samawati', color: '#3fb4e6', ink: '#141414', members: [6, 8, 9] },
  waridi: { name: 'Waridi', color: '#e64ea3', ink: '#fff', members: [11, 13, 14] },
  machungwa: { name: 'Machungwa', color: '#f59a23', ink: '#141414', members: [16, 18, 19] },
  nyekundu: { name: 'Nyekundu', color: '#d8282b', ink: '#fff', members: [21, 23, 24] },
  njano: { name: 'Njano', color: '#f3d82b', ink: '#141414', members: [26, 27, 29] },
  kijani: { name: 'Kijani', color: '#1f9a3e', ink: '#fff', members: [31, 32, 34] },
  buluu: { name: 'Buluu', color: '#1d5fc4', ink: '#fff', members: [37, 39] },
}

const p = (i: number, name: string, short: string, group: Group, price: number, rent: number[], house: number): Space =>
  ({ i, kind: 'prop', name, short, group, price, rent: rent.map(r => r * 1000), house })
const st = (i: number, name: string): Space =>
  ({ i, kind: 'station', name, short: name, price: 200_000, sub: 'Kituo cha Mwendokasi' })

export const BOARD: Space[] = [
  { i: 0, kind: 'go', name: 'NENDA', short: 'NENDA', sub: 'Chukua mshahara wa 200,000tsh kila ukivuka hapa' },
  p(1, 'Buza', 'BUZA', 'kahawia', 60_000, [2, 10, 30, 90, 160, 250], 50_000),
  { i: 2, kind: 'chest', name: 'Vituko vya Maisha', short: 'VITUKO VYA MAISHA' },
  p(3, 'Mbagala Rangi Tatu', 'MBAGALA RANGI TATU', 'kahawia', 60_000, [4, 20, 60, 180, 320, 450], 50_000),
  { i: 4, kind: 'tax', name: 'Kodi ya Mapato', short: 'KODI YA MAPATO', tax: 200_000 },
  st(5, 'Mbezi Kimara'),
  p(6, 'Kimara', 'KIMARA', 'samawati', 100_000, [6, 30, 90, 270, 400, 550], 50_000),
  { i: 7, kind: 'chance', name: 'Bahati Nasibu', short: 'BAHATI NASIBU' },
  p(8, 'Manzese', 'MANZESE', 'samawati', 100_000, [6, 30, 90, 270, 400, 550], 50_000),
  p(9, 'Magomeni', 'MAGOMENI', 'samawati', 120_000, [8, 40, 100, 300, 450, 600], 50_000),
  { i: 10, kind: 'jail', name: 'Segerea', short: 'SEGEREA', sub: 'Njia ya Wageni' },
  p(11, 'Kigamboni', 'KIGAMBONI', 'waridi', 140_000, [10, 50, 150, 450, 625, 750], 100_000),
  { i: 12, kind: 'utility', name: 'TANESCO', short: 'TANESCO', price: 150_000, sub: 'Kampuni ya Umeme' },
  p(13, 'Mwananyamala', 'MWANA-NYAMALA', 'waridi', 140_000, [10, 50, 150, 450, 625, 750], 100_000),
  p(14, 'Kawe', 'KAWE', 'waridi', 160_000, [12, 60, 180, 500, 700, 900], 100_000),
  st(15, 'Morocco'),
  p(16, 'Kinondoni Studio', 'KINONDONI STUDIO', 'machungwa', 180_000, [14, 70, 200, 550, 750, 950], 100_000),
  { i: 17, kind: 'chest', name: 'Vituko vya Maisha', short: 'VITUKO VYA MAISHA' },
  p(18, 'Kinondoni Biafra', 'KINONDONI BIAFRA', 'machungwa', 180_000, [14, 70, 200, 550, 750, 950], 100_000),
  p(19, 'Kinondoni Ada Estate', 'KINONDONI ADA ESTATE', 'machungwa', 200_000, [16, 80, 220, 600, 800, 1000], 100_000),
  { i: 20, kind: 'parking', name: 'Mapumziko Zanzibar', short: 'MAPUMZIKO ZANZIBAR' },
  p(21, 'Mbezi Beach Afrikana', 'MBEZI BEACH AFRIKANA', 'nyekundu', 220_000, [18, 90, 250, 700, 875, 1050], 150_000),
  { i: 22, kind: 'chance', name: 'Bahati Nasibu', short: 'BAHATI NASIBU' },
  p(23, 'Mbezi Beach kwa Zena', 'MBEZI BEACH KWA ZENA', 'nyekundu', 220_000, [18, 90, 250, 700, 875, 1050], 150_000),
  p(24, 'Mbezi Beach Rainbow', 'MBEZI BEACH RAINBOW', 'nyekundu', 240_000, [20, 100, 300, 750, 925, 1100], 150_000),
  st(25, 'Gerezani'),
  p(26, 'Mikocheni kwa Nyerere', 'MIKOCHENI KWA NYERERE', 'njano', 260_000, [22, 110, 330, 800, 975, 1150], 150_000),
  p(27, 'Mikocheni kwa Warioba', 'MIKOCHENI KWA WARIOBA', 'njano', 260_000, [22, 110, 330, 800, 975, 1150], 150_000),
  { i: 28, kind: 'utility', name: 'DAWASA', short: 'DAWASA', price: 150_000, sub: 'Kampuni ya Maji' },
  p(29, 'Mikocheni kwa Mawaziri', 'MIKOCHENI KWA MAWAZIRI', 'njano', 280_000, [24, 120, 360, 850, 1025, 1200], 150_000),
  { i: 30, kind: 'gotojail', name: 'Nenda Segerea', short: 'NENDA SEGEREA' },
  p(31, 'Msasani', 'MSASANI', 'kijani', 300_000, [26, 130, 390, 900, 1100, 1275], 200_000),
  p(32, 'Upanga', 'UPANGA', 'kijani', 300_000, [26, 130, 390, 900, 1100, 1275], 200_000),
  { i: 33, kind: 'chest', name: 'Vituko vya Maisha', short: 'VITUKO VYA MAISHA' },
  p(34, 'Kisutu', 'KISUTU', 'kijani', 320_000, [28, 150, 450, 1000, 1200, 1400], 200_000),
  st(35, 'Kivukoni'),
  { i: 36, kind: 'chance', name: 'Bahati Nasibu', short: 'BAHATI NASIBU' },
  p(37, 'Oyster Bay', 'OYSTER BAY', 'buluu', 350_000, [35, 175, 500, 1100, 1300, 1500], 200_000),
  { i: 38, kind: 'tax', name: 'Kodi Kabambe', short: 'KODI KABAMBE', tax: 100_000 },
  p(39, 'Masaki', 'MASAKI', 'buluu', 400_000, [50, 200, 600, 1400, 1700, 2000], 200_000),
]

export const STATIONS = [5, 15, 25, 35]
export const UTILITIES = [12, 28]
export const JAIL = 10
export const GO_SALARY = 200_000
export const BAIL = 50_000
export const START_CASH = 1_500_000
export const STATION_RENT = [25_000, 50_000, 100_000, 200_000]
export const UTILITY_MULT = [4_000, 10_000]
export const HOUSES_IN_BANK = 32
export const GHOROFA_IN_BANK = 12

export const isOwnable = (s: Space) => s.kind === 'prop' || s.kind === 'station' || s.kind === 'utility'
export const OWNABLE = BOARD.filter(isOwnable).map(s => s.i)
export const mortgageValue = (i: number) => Math.round((BOARD[i].price ?? 0) / 2)
export const unmortgageCost = (i: number) => Math.round(mortgageValue(i) * 1.1)

/** Grid cell (row, col) of each space on an 11×11 board. NENDA is the top-right corner; play runs clockwise. */
export function cellOf(i: number): { r: number; c: number; side: 'top' | 'right' | 'bottom' | 'left' | 'corner' } {
  if (i === 0) return { r: 0, c: 10, side: 'corner' }
  if (i < 10) return { r: i, c: 10, side: 'right' }
  if (i === 10) return { r: 10, c: 10, side: 'corner' }
  if (i < 20) return { r: 10, c: 10 - (i - 10), side: 'bottom' }
  if (i === 20) return { r: 10, c: 0, side: 'corner' }
  if (i < 30) return { r: 10 - (i - 20), c: 0, side: 'left' }
  if (i === 30) return { r: 0, c: 0, side: 'corner' }
  return { r: 0, c: i - 30, side: 'top' }
}

export const tsh = (n: number) => `${Math.round(n).toLocaleString('en-US')}tsh`
export const tshShort = (n: number) => n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(2)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`
