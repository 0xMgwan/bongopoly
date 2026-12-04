// "Add to Home Screen": which phone/browser we're on, whether we're already installed,
// and Android Chrome's one-tap install prompt (iOS has none — the guide shows the Share-menu steps instead).
import { useEffect, useState } from 'react'

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let deferred: PromptEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(f => f())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e as PromptEvent; emit() })
  window.addEventListener('appinstalled', () => { deferred = null; emit() })
}

export type Platform = 'ios' | 'android' | 'desktop'
export function platform(): Platform {
  const ua = navigator.userAgent
  // iPadOS reports itself as a Mac; touch points give it away
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Android/.test(ua)) return 'android'
  return 'desktop'
}
/** Opened from the home screen already? */
export const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
/** In-app browsers (WhatsApp, Instagram, Facebook…) can't add to the home screen. */
export function inAppBrowser() {
  const ua = navigator.userAgent
  return /FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|musical_ly|WhatsApp/i.test(ua)
}
/** Safari on iOS? (Chrome/Firefox/Edge on iOS name themselves CriOS/FxiOS/EdgiOS.) */
export const iosSafari = () => platform() === 'ios' && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent) && !inAppBrowser()

export function useInstall() {
  const [, force] = useState(0)
  useEffect(() => { const f = () => force(x => x + 1); listeners.add(f); return () => { listeners.delete(f) } }, [])
  return {
    canPrompt: !!deferred,
    prompt: async () => {
      if (!deferred) return false
      const e = deferred; deferred = null; emit()
      await e.prompt()
      return (await e.userChoice).outcome === 'accepted'
    },
  }
}
