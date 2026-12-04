// Renders the link-preview card (og.html → scripts/og/card.tsx) to public/og.jpg with headless Chrome.
// Run while `npm run dev` is up:  node scripts/make-og.mjs   (CHROME=/path/to/chrome to override)
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const url = process.env.OG_URL || 'http://localhost:5190/og.html'
const png = path.resolve('public/og.tmp.png'), out = path.resolve('public/og.jpg')
const profile = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'bp-og-'))
execFileSync(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${profile}`,
  '--window-size=1200,630', '--force-device-scale-factor=1', '--virtual-time-budget=8000',
  `--screenshot=${png}`, url,
], { stdio: 'ignore' })
fs.rmSync(profile, { recursive: true, force: true })
// WhatsApp skips preview images over ~300 KB, so ship a JPEG
execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '55', png, '--out', out], { stdio: 'ignore' })
fs.rmSync(png)
console.log('og.jpg', fs.statSync(out).size, 'bytes')
