// @ts-nocheck
import { branches, natal } from './chart'
import { installMansions } from './h5-mansions'

const motifs = [
  [11, 3, '#f48078', -36], [9, 1, '#f48078', 36], [8, 11, '#ac8cff', -22],
  [2, 7, '#ac8cff', -28], [9, 5, '#72b2ee', 22], [1, 5, '#76d6a7', -24],
  [0, 4, '#e9bd76', 19], [7, 3, '#e9bd76', 28], [6, 10, '#d49e60', 22], [8, 4, '#d49e60', -27],
] as const
const rings = [204, 182, 176, 169, 145, 112, 82, 73, 59]
const parts = [...branches]
const point = (i: number, radius: number) => {
  const a = (i / 12) * Math.PI * 2 - Math.PI / 2
  return [220 + Math.cos(a) * radius, 220 + Math.sin(a) * radius].map(n => Number(n.toFixed(2)))
}
const label = (i: number, r: number, content: string, cls: string) => {
  const [x, y] = point(i, r)
  return `<text class="${cls}" x="${x}" y="${y}" dy=".34em">${content}</text>`
}

export function installOrbit(sky: HTMLElement) {
  const frame = document.createElement('section')
  frame.className = 'h5-celestial'
  frame.setAttribute('aria-label', '本命星盘')
  const counts = Object.fromEntries(parts.map(b => [b, natal.filter(p => p.gz[1] === b).length]))
  // 实际入盘的地支（去重），支数与注记跟着本命四柱走，不再写死 3 支 / 卯未申
  const present = parts.filter(b => counts[b])
  const presentText = present.join('、')
  const stars = Array.from({ length: 147 }, (_, i) => {
    const x = Math.abs((Math.sin(i * 74.77 + 2) * 48621.9) % 1) * 440
    const y = Math.abs((Math.cos(i * 39.13 + 6) * 56219.2) % 1) * 440
    return i % 12 === 0
      ? `<path class="h5-spark" style="--delay:${i % 5 * .27}s" d="M${x - 3} ${y}h6m-3 -3v6" stroke="#ffe5ac" opacity=".74"/>`
      : `<circle cx="${x}" cy="${y}" r="${.35 + i % 5 * .13}" fill="${i % 6 ? '#a5becb' : '#ffe1a3'}" opacity="${.25 + i % 5 * .12}"/>`
  }).join('')
  const ticks = Array.from({ length: 96 }, (_, i) => {
    const [x, y] = point(i / 8, i % 8 ? 174 : 171), [xx, yy] = point(i / 8, i % 8 ? 178 : 185)
    return `<path d="M${x} ${y}L${xx} ${yy}"/>`
  }).join('')
  const trails = motifs.map(([a, b, color, bend], i) => {
    const [x, y] = point(a, 145), [xx, yy] = point(b, 145)
    const d = `M${x} ${y} Q${(x + xx) / 2 + bend} ${(y + yy) / 2 - bend} ${xx} ${yy}`
    return `<g style="--trail:${color};--delay:${i * .13}s"><path class="h5-trail" d="${d}" stroke="${color}"/><path class="h5-trail-flare" d="${d}" stroke="${color}" pathLength="100"/></g>`
  }).join('')
  frame.innerHTML = `<svg viewBox="0 0 440 440" class="h5-orbit-svg" role="img" aria-label="十二地支星盘，${presentText}为本命地支">
    <defs>
      <radialGradient id="h5-orbit-sky"><stop stop-color="#193b59"/><stop offset=".65" stop-color="#0d2642"/><stop offset="1" stop-color="#07172b"/></radialGradient>
      <radialGradient id="h5-orbit-medal"><stop stop-color="#263a4c"/><stop offset=".75" stop-color="#172736"/><stop offset="1" stop-color="#101a27"/></radialGradient>
      <radialGradient id="h5-orbit-active"><stop stop-color="#665137"/><stop offset=".8" stop-color="#342d26"/><stop offset="1" stop-color="#443622"/></radialGradient>
      <linearGradient id="h5-orbit-metal" x2="1" y2="1"><stop stop-color="#745839"/><stop offset=".38" stop-color="#ffe5aa"/><stop offset=".72" stop-color="#b58953"/><stop offset="1" stop-color="#624d36"/></linearGradient>
      <filter id="h5-orbit-glow" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="3.2" result="glow"/><feMerge><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <rect width="440" height="440" fill="url(#h5-orbit-sky)"/>
    <g aria-hidden="true">${stars}</g>
    <g fill="none" stroke="url(#h5-orbit-metal)">
      ${rings.map((r, i) => `<circle cx="220" cy="220" r="${r}" stroke-width="${[.8,.9,1,1,1.8,.7,1.1,.8,.85][i]}" opacity="${[.35,.68,.43,.43,.94,.26,.86,.46,.84][i]}" ${i === 2 || i === 5 ? 'stroke-dasharray="1.8 4"' : ''}/>`).join('')}
      <g opacity=".65">${ticks}</g>
      ${parts.map((_, i) => {
        const [x, y] = point(i, 84), [xx, yy] = point(i, 204)
        return `<line x1="${x}" y1="${y}" x2="${xx}" y2="${yy}" opacity=".2"/>`
      }).join('')}
    </g>
    <circle class="h5-orbit-sweep" cx="220" cy="220" r="145" pathLength="100" fill="none" stroke="#ffe1a1" stroke-width="2" stroke-dasharray="6 1.8 1 91.2" stroke-linecap="round" filter="url(#h5-orbit-glow)"/>
    <g fill="none" aria-hidden="true">${trails}</g>
    <circle cx="220" cy="220" r="80" fill="#15232e" stroke="url(#h5-orbit-metal)" stroke-width="2"/>
    <circle cx="220" cy="220" r="73" fill="none" stroke="#cfa96c" stroke-opacity=".66" stroke-dasharray="1 3"/>
    ${[...'☰☱☲☳☴☵☶☷'].map((b, i) => label(i * 1.5, 68, b, 'h5-orbit-trigram')).join('')}
    <circle cx="220" cy="220" r="52" fill="url(#h5-orbit-active)" stroke="url(#h5-orbit-metal)" stroke-width="1.5" filter="url(#h5-orbit-glow)"/>
    <circle cx="220" cy="220" r="46" fill="none" stroke="#ad8750" opacity=".56"/>
    <path d="M220 185l2.2 5 5 2.2-5 2.2-2.2 5-2.2-5-5-2.2 5-2.2Z" fill="#ffe4a4" filter="url(#h5-orbit-glow)"/>
    <text class="h5-orbit-title" x="220" y="226">本命</text><path d="M200 233h40" stroke="#cda469" opacity=".55"/>
    <text class="h5-orbit-subtitle" x="220" y="253">${present.length} 支入盘</text>
    ${parts.map((b, i) => {
      const [x, y] = point(i, 145)
      const active = Boolean(counts[b])
      return `<g class="h5-orbit-node${active ? ' is-present' : ''}" data-branch="${b}" transform="translate(${x} ${y})">
        <circle class="h5-orbit-node-halo" r="26" fill="none" stroke="#ffd891"/>
        <circle r="22" fill="url(#${active ? 'h5-orbit-active' : 'h5-orbit-medal'})" stroke="${active ? '#f5cb84' : '#698095'}" stroke-width="1.4"/>
        <circle r="18.5" fill="none" stroke="${active ? '#ad8b57' : '#496173'}"/>
        <text dy=".34em">${b}</text>
        ${counts[b] > 1 ? '<rect x="11" y="-26" width="25" height="17" rx="8" fill="#e8c482"/><text class="h5-orbit-multiple" x="23.5" y="-13.7">×2</text>' : ''}
      </g>`
    }).join('')}
  </svg><div class="h5-orbit-controls" role="group" aria-label="高亮本命地支"></div>
  <p class="h5-orbit-note" aria-live="polite">星轨意象 · ${presentText}</p>`
  const oldVisual = sky.querySelector('.cosmic-visual')!
  const explorer = sky.querySelector<HTMLElement>('.h5-mansions')!
  const panel = document.createElement('section')
  panel.className = 'h5-taiji-panel'
  const title = document.createElement('h3')
  title.id = 'h5-taiji-title'
  title.textContent = '太极星盘'
  panel.setAttribute('aria-labelledby', title.id)
  oldVisual.before(frame, explorer, panel)
  panel.append(title, oldVisual)
  const wheel = oldVisual.querySelector<SVGSVGElement>('svg')!
  const effects = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  effects.setAttribute('class', 'h5-taiji-effects')
  effects.setAttribute('aria-hidden', 'true')
  effects.innerHTML = `<circle class="h5-taiji-tail" cx="180" cy="180" r="143.5" pathLength="100"/>
    <circle class="h5-taiji-head" cx="180" cy="180" r="143.5" pathLength="100"/>`
  wheel.querySelector('#mansion-dots')!.before(effects)

  const heading = sky.querySelector('.cosmic-heading-copy > span:nth-child(2)')
  if (heading) {
    heading.classList.add('h5-orbit-label')
    const mark = document.createElement('span')
    mark.className = 'h5-orbit-label-star'
    mark.textContent = '✦'
    mark.setAttribute('aria-hidden', 'true')
    heading.prepend(mark)
  }
  const motionPanels = [frame, oldVisual, ...(heading ? [heading] : [])]
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.target.classList.toggle('is-sky-visible', entry.intersectionRatio >= .15))
    }, { threshold: .15 })
    motionPanels.forEach(element => observer.observe(element))
  } else {
    motionPanels.forEach(element => element.classList.add('is-sky-visible'))
  }
  installMansions(explorer, wheel)
  const buttons = frame.querySelector('.h5-orbit-controls')!
  const note = frame.querySelector('.h5-orbit-note')!
  let selected: string | null = null
  const select = (value: string | null) => {
    selected = value
    frame.querySelectorAll('[data-branch]').forEach(g => g.classList.toggle('is-selected', g.getAttribute('data-branch') === value))
    buttons.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.orbitBranch === value)))
    const pillars = natal.filter(p => p.gz[1] === value).map(p => p.name + ' ' + p.gz).join(' · ')
    note.textContent = value ? `${value} · ${pillars}` : `星轨意象 · ${presentText}`
  }
  for (const branch of parts.filter(b => counts[b])) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.orbitBranch = branch
    button.textContent = `${branch}${counts[branch] > 1 ? ' ×2' : ''}`
    button.setAttribute('aria-label', `高亮${branch}支`)
    button.setAttribute('aria-pressed', 'false')
    button.addEventListener('click', () => select(selected === branch ? null : branch))
    buttons.append(button)
  }
  return { select }
}
