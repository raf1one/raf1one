// Run with Node 22+ to generate both versions of the contribution calendar.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const output = process.argv[2] ?? 'dist'
const response = await fetch('https://github.com/users/raf1one/contributions')
if (!response.ok) throw new Error(`GitHub calendar returned HTTP ${response.status}`)

// Use only public day cells. GitHub lays out the calendar one weekday per row.
const html = await response.text()
const days = new Map()
for (const [tag] of html.matchAll(/<td\b[^>]*>/gi)) {
  const date = tag.match(/data-date="(\d{4}-\d{2}-\d{2})"/)?.[1]
  const level = tag.match(/data-level="([0-4])"/)?.[1]
  if (date && level) days.set(date, Number(level))
}

const dates = [...days.keys()].sort()
const start = Date.parse(dates[0])
const offset = new Date(start).getUTCDay()
if (dates.length < 365 || dates.length > 371 ||
    dates.some((date, i) => Date.parse(date) !== start + i * 86400000)) {
  throw new Error('Incomplete GitHub calendar. Keeping the previous artwork.')
}

const palette = ['#302e51', '#14604d', '#20a268', '#43d985', '#a0fa85']
const active = [...days.values()].filter(Boolean).length
const weeks = Math.ceil((offset + dates.length) / 7)
const points = []
const tiles = []
const step = 7
const x0 = 14
const y0 = 25
const frame = 0.07
const duration = Number(((weeks * 7 + 40) * frame).toFixed(2))
const initialFrame = 75 // Start partway across the board, with the bubbles in view.
const delay = i => ((i - initialFrame) * frame).toFixed(2) + 's'

// Swim down one week and up the next. Each tile and the head share a clock.
for (let x = 0; x < weeks; x++) {
  for (let i = 0; i < 7; i++) {
    const y = x % 2 ? 6 - i : i
    const level = days.get(dates[x * 7 + y - offset])
    const px = x0 + step * x
    const py = y0 + step * y
    if (level) {
      tiles.push(`<use href="#tile" x="${px}" y="${py}" fill="${palette[level]}" style="animation-delay:${delay(points.length)}"/>`)
    }
    points.push([px, py])
  }
}

for (let i = 1; i <= 4; i++) points.push([points.at(-1)[0] + step, points.at(-1)[1]])
const track = points.map(([x, y], i) =>
  `${(100 * i * frame / duration).toFixed(3)}%{transform:translate(${x}px,${y}px)}`
).join('\n')
const bubbles = [2, 4, 6].map((lag, i) =>
  `<circle r="${1.7 - i * .4}" cx="2" cy="2" fill="#87ecff" opacity="${.9 - i * .2}" style="animation-delay:${delay(lag)}"/>`
).join('\n')

function render(animated) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="258" viewBox="0 0 480 86" role="img" aria-labelledby="title">
<title id="title">raf1one · ${active} active days · ${dates[0]} to ${dates.at(-1)}</title>
${animated ? `<style>
@media (prefers-reduced-motion: no-preference) {
  #swimmer {display:inline}
  #food use {animation: eat ${duration}s linear infinite}
  #swimmer > * {animation: travel ${duration}s ${delay(0)} steps(1) infinite}
  #jelly {animation: float 2.2s ease-in-out alternate infinite}
  #tentacles {animation: wiggle 1.1s steps(2) alternate infinite}
  .bubble {animation: rise 3s linear infinite}
  #eyes {animation: blink 5s steps(1) infinite}
  #heart {animation: love ${duration}s ${delay(0)} steps(3) infinite}
}
@keyframes eat {0%,12%{opacity:0} 17%,100%{opacity:1}}
@keyframes blink {96%{opacity:1} 97%,99%{opacity:0}}
@keyframes float {from{transform:translateY(2px)} to{transform:translateY(-3px)}}
@keyframes wiggle {to{transform:translateX(1px)}}
@keyframes rise {0%{opacity:0} 25%,70%{opacity:1} 100%{opacity:0;transform:translateY(-18px)}}
@keyframes love {0%,90%{opacity:0} 92%,98%{opacity:1;transform:translateY(-4px)} 100%{opacity:0}}
@keyframes travel {
${track}
92%,100%{visibility:hidden}
}
</style>` : ''}
<defs>
  <rect id="tile" width="5" height="5" rx=".8"/>
  <pattern id="grid" width="7" height="7" patternUnits="userSpaceOnUse" x="14" y="25">
    <use href="#tile" fill="${palette[0]}"/>
  </pattern>
</defs>
<rect width="480" height="86" fill="#151631"/>
<g font-family="monospace" font-size="8" font-weight="bold" letter-spacing="1">
  <text x="31" y="16" fill="#fff1d9">CONTRIBUTION TIDE</text>
  <text x="465" y="16" fill="#a0fa85" text-anchor="end">${active} ACTIVE DAYS</text>
</g>
<path fill="#a0fa85" d="M15 9h9v1h1v2h1v5h-3v-2h-7v2h-3v-5h1v-2h1z"/>
<path fill="#151631" d="M16 11h1v1h1v1h-1v1h-1v-1h-1v-1h1zM21 12h1v1h-1zM23 11h1v1h-1z"/>
<rect x="14" y="25" width="${weeks * step}" height="49" fill="url(#grid)"/>
<g id="food">
${tiles.join('\n')}
</g>
${animated ? `<g id="swimmer" display="none">
${bubbles}
<g>
  <path fill="#ff9ace" d="M-2 1h1v-2h2v-1h3v1h2v2h1v4h-9z"/>
  <path fill="#ffdef4" d="M0 0h2v1H0zM-1 5h2v2h-2zM2 5h1v3H2zM4 5h2v2H4z"/>
  <path fill="#30193f" d="M0 2h1v2H0zM4 2h1v2H4zM2 4h1v1H2z"/>
</g>
</g>` : ''}
<!-- Jellyfish and bubbles -->
<g fill="none" stroke="#7cdcfb" stroke-width="1">
  <circle class="bubble" cx="408" cy="58" r="2.5"/>
  <circle class="bubble" style="animation-delay:-1.6s" cx="413" cy="49" r="1.5"/>
  <circle class="bubble" style="animation-delay:-.9s" cx="462" cy="65" r="2"/>
  <circle class="bubble" style="animation-delay:-2.1s" cx="457" cy="49" r="1.5"/>
</g>
<path id="heart" fill="#ff778a" d="M449 30h2v-2h4v2h2v-2h4v2h2v4h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2z"/>
<g id="jelly">
  <g transform="translate(414 31) scale(2)" shape-rendering="crispEdges">
    <g id="tentacles">
      <path fill="#bb82ea" d="M4 11h2v3H5v2h1v2H4v-1H3v-4h1zM13 11h2v4h1v3h-2v-2h-1zM9 11h2v5h-1v3H8v-4h1z"/>
      <path fill="#ffabd9" d="M2 11h2v3H3v2H1v-3h1zM6 11h2v3H7v2h1v3H6v-2H5v-4h1zM11 11h2v5h-1v4h-2v-5h1zM15 11h2v2h1v3h-2v-2h-1z"/>
    </g>
    <path fill="#e762a4" d="M6 0h7v1h2v1h1v1h1v2h1v2h1v5h-1v1h-3v-1h-2v1h-3v-1H8v1H5v-1H3v1H1v-1H0V7h1V5h1V3h1V2h1V1h2z"/>
    <path fill="#ff95c5" d="M6 0h7v1h2v1h1v2h1v2h1v5h-3v-1h-2v1H9v-1H7v1H4v-1H2v1H0V7h1V5h1V3h1V2h1V1h2z"/>
    <path fill="#ffd5ea" d="M5 2h4v1H6v1H4V3h1zM3 5h1v1H3zM11 2h1v1h-1z"/>
    <path fill="#ff577e" d="M2 9h3v1H2zM14 9h3v1h-3z"/>
    <g id="eyes">
      <path fill="#32204f" d="M4 6h2v3H4zM13 6h2v3h-2z"/>
      <path fill="#fff4eb" d="M4 6h1v1H4zM13 6h1v1h-1z"/>
    </g>
    <path fill="#502150" d="M8 8h1v1h1V8h1v1h-1v1H9V9H8z"/>
  </g>
</g>
</svg>\n`
}

await mkdir(output, { recursive: true })
await writeFile(join(output, 'run.svg'), render(true))
await writeFile(join(output, 'still.svg'), render(false))
console.log(`${dates.length} days, ${active} active, through ${dates.at(-1)}`)
