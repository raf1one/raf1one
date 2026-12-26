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
const initialFrame = 75 // Start partway across the board, with the tail in view.
const delay = i => ((i - initialFrame) * frame).toFixed(2) + 's'

// Slither down one week and up the next. Each tile and the head share a clock.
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
const tail = ['#168271', '#19ad83', '#3ad896', '#70f695', '#beff92']
const snake = tail.map((color, i) =>
  `<use href="#tile" fill="${color}" style="animation-delay:${delay(tail.length - i)}"/>`
).join('\n')

function render(animated) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="258" viewBox="0 0 480 86" role="img" aria-labelledby="title">
<title id="title">raf1one · ${active} active days · ${dates[0]} to ${dates.at(-1)}</title>
${animated ? `<style>
@media (prefers-reduced-motion: no-preference) {
  #snake {display:inline}
  #food use {animation: eat ${duration}s linear infinite}
  #snake > * {animation: travel ${duration}s ${delay(0)} steps(1) infinite}
  #cat {animation: hop ${duration}s ${delay(0)} steps(2) infinite}
  #eyes {animation: blink 5s steps(1) infinite}
  #heart {animation: love ${duration}s ${delay(0)} steps(3) infinite}
}
@keyframes eat {0%,12%{opacity:0} 17%,100%{opacity:1}}
@keyframes blink {96%{opacity:1} 97%,99%{opacity:0}}
@keyframes hop {90%,95%,100%{transform:translateY(0)} 92%,97%{transform:translateY(-4px)}}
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
  <text x="31" y="16" fill="#fff1d9">CONTRIBUTION RUN</text>
  <text x="465" y="16" fill="#a0fa85" text-anchor="end">${active} ACTIVE DAYS</text>
</g>
<path fill="#a0fa85" d="M15 9h9v1h1v2h1v5h-3v-2h-7v2h-3v-5h1v-2h1z"/>
<path fill="#151631" d="M16 11h1v1h1v1h-1v1h-1v-1h-1v-1h1zM21 12h1v1h-1zM23 11h1v1h-1z"/>
<rect x="14" y="25" width="${weeks * step}" height="49" fill="url(#grid)"/>
<g id="food">
${tiles.join('\n')}
</g>
${animated ? `<g id="snake" display="none">
${snake}
<g>
  <rect x="-1" y="-1" width="7" height="7" fill="#fff5c4" rx="1"/>
  <path fill="#151631" d="M0 1h2v2H0zM4 1h2v2H4z"/>
</g>
</g>` : ''}
<!-- Station cat -->
<path fill="#302e51" d="M404 72h59v2h-59z"/>
<path id="heart" fill="#ff778a" d="M414 34h2v-2h4v2h2v-2h4v2h2v4h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2z"/>
<g id="cat">
  <g transform="translate(414 40) scale(2)" shape-rendering="crispEdges">
    <path fill="#ff9959" d="M2 1h2v1h1v1h1v1h5V3h1V2h1V1h2v12h2v-3h1V8h2v5h-1v2h-4v1H2v-2H1v-2H0V8h1V6h1z"/>
    <path fill="#ffc67d" d="M3 3h1v1h1v1H3zM13 3h1v2h-2V4h1zM2 6h2v1H2zM18 8h2v2h-2z"/>
    <path fill="#c8584b" d="M6 4h1v2H6zM8 4h1v3H8zM10 4h1v2h-1zM13 11h2v1h-2zM13 13h2v1h-2z"/>
    <path fill="#fff1d6" d="M5 10h5v1h1v3h-1v2H4v-2H3v-3h2zM11 15h2v1h-2z"/>
    <path fill="#342343" id="eyes" d="M3 8h2v2H3zM10 8h2v2h-2z"/>
    <path fill="#342343" d="M7 10h1v1H7zM6 11h1v1H6zM8 11h1v1H8zM6 14h1v2H6z"/>
  </g>
</g>
</svg>\n`
}

await mkdir(output, { recursive: true })
await writeFile(join(output, 'run.svg'), render(true))
await writeFile(join(output, 'still.svg'), render(false))
console.log(`${dates.length} days, ${active} active, through ${dates.at(-1)}`)
