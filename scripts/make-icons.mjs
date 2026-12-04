// Renders the PNG home-screen icons from the dice mark in public/icon.svg, with headless Chrome.
// iOS needs a PNG apple-touch-icon (it ignores SVG); Android/Chrome want 192 + 512 (+ a maskable one).
//   node scripts/make-icons.mjs        (CHROME=/path/to/chrome to override)
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
// full-bleed square (the OS rounds the corners); `scale` shrinks the dice for Android's maskable safe zone
const mark = (scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">
  <rect width="64" height="64" fill="#fdbe5f"/>
  <g transform="translate(32 33) scale(${scale * 1.12}) translate(-32 -32)">
    <g stroke="#141414" stroke-width="2.5" stroke-linejoin="round">
      <rect x="11" y="19" width="26" height="26" rx="6" transform="rotate(-12 24 32)" fill="#141414"/>
      <rect x="31" y="25" width="26" height="26" rx="6" transform="rotate(10 44 38)" fill="#141414"/>
      <rect x="9" y="17" width="26" height="26" rx="6" transform="rotate(-12 22 30)" fill="#fff"/>
    </g>
    <g fill="#141414"><circle cx="14.5" cy="23.5" r="2.6"/><circle cx="20" cy="29" r="2.6"/><circle cx="25.5" cy="34.5" r="2.6"/></g>
    <rect x="29" y="23" width="26" height="26" rx="6" transform="rotate(10 42 36)" fill="#9fd3f2" stroke="#141414" stroke-width="2.5" stroke-linejoin="round"/>
    <g fill="#141414"><circle cx="36" cy="30" r="2.6"/><circle cx="48" cy="32" r="2.6"/><circle cx="35" cy="42" r="2.6"/><circle cx="47" cy="44" r="2.6"/></g>
  </g>
</svg>`
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-icons-'))
function render(name, size, scale) {
  const html = path.join(dir, `${name}.html`)
  fs.writeFileSync(html, `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;overflow:hidden">${mark(scale)}</body></html>`)
  const out = path.resolve('public', name)
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${path.join(dir, 'profile')}`,
    `--window-size=${size},${size}`, '--force-device-scale-factor=1', `--screenshot=${out}`, `file://${html}`], { stdio: 'ignore' })
  console.log(name, fs.statSync(out).size, 'bytes')
}
render('apple-touch-icon.png', 180, 1)
render('icon-192.png', 192, 1)
render('icon-512.png', 512, 1)
render('icon-maskable-512.png', 512, 0.78)
fs.rmSync(dir, { recursive: true, force: true })
