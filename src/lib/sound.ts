// Synthesized sound + haptics (same kit as Ubongo, extended for the board game). No audio files needed.
let ctx: AudioContext | null = null
let enabled = true
let haptics = true
export function setSound(on: boolean) { enabled = on }
export function setHaptics(on: boolean) { haptics = on }

function ac() {
  if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
function tone(freq: number, dur = 0.08, type: OscillatorType = 'sine', vol = 0.12, delay = 0, slide = 0) {
  if (!enabled) return
  try {
    const c = ac(); const t = c.currentTime + delay
    const o = c.createOscillator(); const g = c.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t)
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02)
  } catch { /* ignore */ }
}
function noise(dur = 0.06, vol = 0.08, delay = 0, hp = 1200) {
  if (!enabled) return
  try {
    const c = ac(); const t = c.currentTime + delay
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate)
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
    const src = c.createBufferSource(); src.buffer = buf
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp
    const g = c.createGain(); g.gain.value = vol
    src.connect(f).connect(g).connect(c.destination); src.start(t)
  } catch { /* ignore */ }
}

// ---------------------------------------------------------------- haptics
// Android: navigator.vibrate. iPhone Safari has no vibrate API, but iOS 18+ plays a real Taptic tick
// when a native switch toggles — so we flip a hidden <input type="checkbox" switch> (one tick per call).
const isIOS = typeof navigator !== 'undefined' && (/iphone|ipad|ipod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))
const canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && !isIOS
let iosSwitch: HTMLLabelElement | null = null
function iosTick() {
  if (!iosSwitch) {
    const label = document.createElement('label')
    label.setAttribute('aria-hidden', 'true')
    label.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none'
    const input = document.createElement('input')
    input.type = 'checkbox'; input.setAttribute('switch', ''); input.tabIndex = -1
    label.appendChild(input); document.body.appendChild(label)
    iosSwitch = label
  }
  iosSwitch.click()
}
let last = 0
export type Haptic = 'select' | 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'dice' | 'cash' | 'jail' | 'build' | 'bankrupt' | 'win'
const PATTERN: Record<Haptic, number | number[]> = {
  select: 5, light: 8, medium: 14, heavy: 26,
  success: [10, 40, 16], error: [30, 40, 30],
  dice: [6, 30, 6, 30, 8, 40, 12],          // rattle in the hand
  cash: [8, 25, 8],                          // notes counted out
  jail: [60, 50, 60, 50, 90],                // cell door slams
  build: [18, 40, 18],                       // hammer
  bankrupt: [120, 60, 80, 60, 200],
  win: [20, 50, 20, 50, 20, 50, 80],
}
// iPhone can only tick once per call; patterns become a short burst of ticks
const IOS_TICKS: Partial<Record<Haptic, number[]>> = { dice: [0, 70, 140], success: [0, 90], error: [0, 80, 160], jail: [0, 110, 220], build: [0, 90], bankrupt: [0, 120, 240, 360], win: [0, 90, 180, 270], cash: [0, 60] }
export function haptic(kind: Haptic = 'light', force = false) {
  if (!haptics) return
  const now = performance.now()
  if (!force && now - last < 35) return // one buzz per tap, even if a button also calls sfx
  last = now
  try {
    if (canVibrate) navigator.vibrate(PATTERN[kind])
    else if (isIOS) for (const d of IOS_TICKS[kind] ?? [0]) d ? setTimeout(iosTick, d) : iosTick()
  } catch { /* blocked before the first interaction — fine */ }
}

/** One light tap for every button in the app (primary buttons feel a little firmer). */
export function installHaptics() {
  const SEL = 'button, a[href], [role="button"], label, select, input[type="checkbox"], input[type="range"], .chip, .pill'
  const pick = (e: Event) => {
    const el = (e.target as Element | null)?.closest?.(SEL) as HTMLElement | null
    if (!el || el === iosSwitch || el.closest('[aria-hidden="true"]') || (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return null
    return el.matches('.btn.gold, .btn.red, .btn.ink, .btn.green, .btn.blue') ? 'medium' : 'light'
  }
  document.addEventListener('pointerdown', e => { if (!isIOS) { const k = pick(e); if (k) haptic(k) } }, { capture: true, passive: true })
  document.addEventListener('click', e => { if (isIOS) { const k = pick(e); if (k) haptic(k) } }, { capture: true, passive: true })
}

export const sfx = {
  tap: () => tone(620, 0.05, 'triangle', 0.07),
  hop: (i = 0) => { tone(500 + (i % 2) * 90, 0.05, 'triangle', 0.06); haptic('select', true) },
  dice: () => { for (let i = 0; i < 6; i++) noise(0.035, 0.09, i * 0.06, 1800 + i * 200); haptic('dice', true) },
  diceLand: () => { noise(0.05, 0.12, 0, 900); tone(180, 0.06, 'square', 0.04); haptic('medium', true) },
  doubles: () => { [659, 784, 988].forEach((f, i) => tone(f, 0.12, 'triangle', 0.08, i * 0.05)); haptic('success', true) },
  coin: () => { tone(988, 0.07, 'square', 0.05); tone(1319, 0.18, 'square', 0.05, 0.07); haptic('cash', true) },
  salary: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.12, 'square', 0.045, i * 0.06)); haptic('success', true) },
  pay: () => { noise(0.08, 0.06, 0, 2500); tone(420, 0.12, 'triangle', 0.06, 0.02, 0.7); haptic('medium', true) },
  stamp: () => { noise(0.05, 0.14, 0, 400); tone(140, 0.12, 'square', 0.06); haptic('success', true) },
  build: () => { [0, 0.14].forEach(d => { noise(0.04, 0.14, d, 600); tone(220, 0.05, 'square', 0.05, d) }); haptic('build', true) },
  card: () => { noise(0.12, 0.05, 0, 3000); tone(700, 0.1, 'sine', 0.05, 0.05, 1.5); haptic('select', true) },
  jail: () => { tone(110, 0.3, 'sawtooth', 0.07, 0, 0.7); noise(0.1, 0.15, 0.05, 300); haptic('jail', true) },
  free: () => { [523, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.08, i * 0.07)); haptic('success', true) },
  gavel: () => { noise(0.04, 0.16, 0, 500); tone(160, 0.08, 'square', 0.06); haptic('heavy', true) },
  good: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.16, 'sine', 0.1, i * 0.06)); haptic('success', true) },
  bad: () => { tone(180, 0.18, 'sawtooth', 0.06, 0, 0.6); haptic('error', true) },
  bankrupt: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.06, i * 0.16)); haptic('bankrupt', true) },
  win: () => { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, i * 0.09)); haptic('win', true) },
  turn: () => { tone(880, 0.08, 'sine', 0.06); tone(1175, 0.12, 'sine', 0.06, 0.08); haptic('light', true) },
}
