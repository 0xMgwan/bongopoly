import { AnimatePresence, motion, useSpring, useTransform } from 'framer-motion'
import { ReactNode, useEffect, useRef } from 'react'
import { useGame } from '../store'
import { Icon } from './icons'

export const spring = { type: 'spring', stiffness: 420, damping: 32 } as const

export function Rolling({ value }: { value: number }) {
  const sp = useSpring(value, { stiffness: 120, damping: 20 })
  const txt = useTransform(sp, v => Math.round(v).toLocaleString('en-US'))
  useEffect(() => { sp.set(value) }, [value])
  return <motion.span>{txt}</motion.span>
}

export function Sheet({ open, onClose, children, title }: { open: boolean; onClose?: () => void; children: ReactNode; title?: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div className="sheet" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={spring} onClick={e => e.stopPropagation()}>
            <div className="grab" />
            {title && <div className="sheet-head"><h2>{title}</h2>{onClose && <button className="icon-btn" onClick={onClose} aria-label="Funga"><Icon name="close" size={20} /></button>}</div>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
export function Dialog({ open, children, onClose, className = '' }: { open: boolean; children: ReactNode; onClose?: () => void; className?: string }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="scrim center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div className={`dialog ${className}`} initial={{ scale: .85, rotate: -2, opacity: 0, y: 20 }} animate={{ scale: 1, rotate: 0, opacity: 1, y: 0 }} exit={{ scale: .9, opacity: 0 }} transition={spring} onClick={e => e.stopPropagation()}>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Toast() {
  const toast = useGame(s => s.toast)
  const set = useGame(s => s.set)
  useEffect(() => { if (toast) { const t = setTimeout(() => set({ toast: null }), 2600); return () => clearTimeout(t) } }, [toast?.id])
  return (
    <AnimatePresence>
      {toast && (
        <motion.div key={toast.id} className="toast" initial={{ y: -40, x: '-50%', opacity: 0, rotate: -3 }} animate={{ y: 0, x: '-50%', opacity: 1, rotate: 0 }} exit={{ y: -30, x: '-50%', opacity: 0 }} transition={spring}>
          <Icon name="info" size={18} fill="#fdbe5f" /><span>{toast.text}</span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Confetti({ fire }: { fire: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!fire || !ref.current) return
    const cv = ref.current, ctx = cv.getContext('2d')!
    const dpr = window.devicePixelRatio || 1
    cv.width = cv.offsetWidth * dpr; cv.height = cv.offsetHeight * dpr
    const colors = ['#fdbe5f', '#45a6de', '#e5452b', '#1f9a3e', '#e64ea3', '#fffdf8', '#5b1a14']
    const P = Array.from({ length: 160 }, () => ({
      x: cv.width / 2 + (Math.random() - .5) * 80 * dpr, y: cv.height * .45,
      vx: (Math.random() - .5) * 20 * dpr, vy: (-Math.random() * 17 - 6) * dpr,
      w: (Math.random() * 6 + 6) * dpr, h: (Math.random() * 4 + 4) * dpr, rot: Math.random() * 6, vr: (Math.random() - .5) * .4,
      c: colors[Math.floor(Math.random() * colors.length)],
    }))
    let raf = 0, t = 0
    const loop = () => {
      t++; ctx.clearRect(0, 0, cv.width, cv.height)
      for (const p of P) {
        p.vy += .45 * dpr; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.max(0, 1 - t / 180)
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
        ctx.lineWidth = 1.5 * dpr; ctx.strokeStyle = '#141414'; ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h)
        ctx.restore()
      }
      if (t < 190) raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [fire])
  return <canvas ref={ref} className="confetti" style={{ width: '100%', height: '100%' }} />
}

export function Toggle({ on, onChange, label, icon }: { on: boolean; onChange: (v: boolean) => void; label: ReactNode; icon?: ReactNode }) {
  return (
    <button className={`toggle${on ? ' on' : ''}`} onClick={() => onChange(!on)} role="switch" aria-checked={on}>
      {icon}<span className="grow">{label}</span><i><b /></i>
    </button>
  )
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map(o => (
        <button key={o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>
          {value === o.id && <motion.div layoutId={`seg-${options.map(x => x.id).join('')}`} className="seg-bg" transition={spring} />}
          {o.label}
        </button>
      ))}
    </div>
  )
}
