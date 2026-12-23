// @ts-nocheck
/**
 * @file web/src/h5/install.ts — 参考稿 src/h5.ts 的逐字搬运（入口函数化）
 * @module web/h5
 * @why h5.ts 是参考稿的行为总装：校准、四柱点选、大运流年、合盘切人、报告注入、自定义下拉。
 *      第一阶段原样执行，保证 DOM 与交互和参考页一致。
 * @deps ./calibration ./chart ./h5-orbit ./h5-report ./h5-compat ./h5-energy ./h5-select ./h5-star-nav
 * @used-by web/src/pages/H5Page.tsx（必须晚于 installInline()）
 */
import { chartKickerText, luckNote, solarLine as solarLineText } from './facts';
import { calibrate, lunarToSolar, solarToLunar, zonedClock } from './calibration';
import { branches, cycles, natal, yearGz } from './chart';
import { installOrbit } from './h5-orbit';
import { chartSeal, installRelationshipReport, installReport } from './h5-report';
import { installCompat } from './h5-compat';
import { installEnergy } from './h5-energy';
import { enhanceSelect } from './h5-select';
import { installStarNav } from './h5-star-nav';

export function installModules(): void {

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
// 建 DOM 的小工具：后面大运按钮、运势解读都用它
const text = (tag: string, content: string) => Object.assign(document.createElement(tag), { textContent: content })
// 生辰排盘（生辰录入 / 校准 / 造别 / 四柱反推）已 React 化：
// 逻辑见 web/src/h5/react/IntakeSection.tsx，这里不再 hold 这些 DOM 节点。

const chart = get('sec-chart')
const natalCard = get('chart-screen-natal')
const chartHead = chart.firstElementChild!
chartHead.classList.add('h5-chart-heading')
chartHead.querySelector(':scope > div > span')!.textContent = chartKickerText()
chartHead.append(chartSeal('heading'))
natalCard.prepend(chartSeal('matrix'))
// 参考稿把四柱详情面板（神煞 / 藏干 / 宫位象义）一直藏着，点四柱时数据已经写进去了却看不到。
// 这里是可交付的真实应用，直接展示：点哪一柱就显示哪一柱的详情。
const solarLine = get('chart-solar-line')
solarLine.parentElement!.classList.add('h5-matrix-meta')
solarLine.innerHTML = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="2.5" y="4.5" width="15" height="13" rx="2"/><path d="M6 2.5v5m8-5v5M2.5 9h15m-11 4h2m3 0h2"/></svg><span>${solarLineText()}</span>`
const pills = [...natalCard.querySelectorAll<HTMLButtonElement>('.pillar-btn')]
const group = pills[0].parentElement!
group.setAttribute('role', 'group')
group.setAttribute('aria-label', '选择四柱')
group.classList.add('h5-pillar-grid')

const elementsCard = get('chart-screen-elements')
installEnergy(elementsCard)
const sky = get('cosmic-chart')
const orbit = installOrbit(sky)

function keyboardTabs(tabs: HTMLButtonElement[], controlId: (button: HTMLButtonElement) => string, sharedPanel = false) {
  tabs.forEach((button, index) => {
    button.tabIndex = button.getAttribute('aria-selected') === 'true' ? 0 : -1
    button.id ||= `${controlId(button)}-tab${sharedPanel ? `-${index}` : ''}`
    const content = document.getElementById(controlId(button))
    button.setAttribute('aria-controls', controlId(button))
    const link = () => {
      if (!content) return
      content.setAttribute('role', 'tabpanel')
      content.setAttribute('aria-labelledby', button.id)
    }
    if (!sharedPanel || button.tabIndex === 0) link()
    button.addEventListener('click', () => {
      tabs.forEach(tab => { tab.tabIndex = tab === button ? 0 : -1 })
      if (sharedPanel) link()
    })
    button.addEventListener('keydown', event => {
      const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length
        : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1
      if (next < 0) return
      event.preventDefault()
      tabs[next].click()
      tabs[next].focus()
    })
  })
}
const chartTabs = [...chart.querySelectorAll<HTMLButtonElement>('.chart-tabs [role="tab"]')]
keyboardTabs(chartTabs, tab => tab.getAttribute('aria-controls')!)
keyboardTabs([...document.querySelectorAll<HTMLButtonElement>('#sec-trend .dim-tab')], () => 'trend-dim-panel', true)
const navTabs = [...document.querySelectorAll<HTMLButtonElement>('.h5-star-nav .nav-link')]
keyboardTabs(navTabs, tab => tab.dataset.nav!)
installStarNav(navTabs)
// #sec-intake 的键盘 tab 导航 / 印章装饰 / 「开始排盘」都在 IntakeSection.tsx 里。

const annualGrid = get('liunian-grid')
const strip = get('dayun-strip')
const dayunButtons = [...strip.querySelectorAll<HTMLButtonElement>('.dy-btn')]
const fortune = get('h5-transit-rules')
fortune.classList.add('h5-phase-reading')
fortune.setAttribute('aria-live', 'polite')
const note = get('transit-note')
const badge = note.nextElementSibling!
const fortuneSelection = chart.querySelector<HTMLElement>('.fortune-selection')!
fortuneSelection.hidden = true
const line = strip.querySelector<SVGSVGElement>('.fortune-line')!
// 曲线按真实大运步数画：列数变了，点位跟着重算，否则 8 步会和 6 列对不上
const cycleCount = Math.max(1, cycles.length)
strip.style.setProperty('--dy-count', String(cycleCount))
strip.classList.toggle('is-many', cycleCount > 6)
const stepX = 432 / cycleCount
const centerX = (i: number) => stepX * (i + 0.5)
const peakY = cycles.map(c => Math.max(20, Math.min(110, 104 - (c.score - 40) * 1.3)))
const path = peakY.reduce((d, y, i) => i === 0 ? `M${centerX(0)},${y}` :
  `${d} C${(centerX(i - 1) + centerX(i)) / 2},${peakY[i - 1]} ${(centerX(i - 1) + centerX(i)) / 2},${y} ${centerX(i)},${y}`, '')
line.setAttribute('viewBox', '0 0 432 132')
line.setAttribute('preserveAspectRatio', 'none')
line.innerHTML = `<defs><linearGradient id="h5-curve-fill" x2="0" y2="1"><stop stop-color="#ddae65" stop-opacity=".32"/><stop offset="1" stop-color="#ddae65" stop-opacity="0"/></linearGradient></defs>
  <path d="M0 29H432 M0 70H432 M0 111H432" stroke="#627388" stroke-opacity=".35" stroke-dasharray="3 5" fill="none" vector-effect="non-scaling-stroke"/>
  <path d="${path} L${centerX(cycleCount - 1)} 130 L${centerX(0)} 130 Z" fill="url(#h5-curve-fill)"/>
  <path d="${path}" fill="none" stroke="#f1cc88" stroke-width="2" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`
dayunButtons.forEach((button, i) => {
  const c = cycles[i]
  if (!c) { button.setAttribute('hidden', ''); return }
  button.removeAttribute('hidden')
  button.style.setProperty('--cy', String(peakY[i]))
  button.setAttribute('aria-label', `${c.gz}大运，${c.start}至${c.start + 9}年`)
  button.replaceChildren(text('span', String(c.start)), text('span', c.gz))
})
keyboardTabs(dayunButtons, () => annualGrid.id, true)

let focus: number | null = null
function renderTransit() {
  const cycle = Math.max(0, dayunButtons.findIndex(button => button.getAttribute('aria-selected') === 'true'))
  const period = cycles[cycle] ?? cycles[0]
  const activeYear = Number(annualGrid.querySelector('[aria-pressed="true"] span')?.textContent) || period.start
  note.textContent = `${activeYear} ${yearGz(activeYear)} · ${period.gz}运`
  badge.textContent = '所选流年'
  fortune.replaceChildren(text('h3', `${period.gz}大运 · ${period.ganGod}`), text('p', luckNote(cycle)))
}

pills.forEach((button, index) => {
  button.removeAttribute('role')
  button.removeAttribute('aria-selected')
  button.setAttribute('aria-pressed', 'false')
  button.addEventListener('click', () => {
    focus = focus === index ? null : index
    pills.forEach((p, i) => { p.removeAttribute('aria-selected'); p.setAttribute('aria-pressed', String(i === focus)) })
    orbit.select(focus === null ? null : natal[focus].gz[1])
  })
})
const initial = cycles.findIndex(c => new Date().getFullYear() >= c.start && new Date().getFullYear() < c.start + 10)
if (initial >= 0 && dayunButtons[initial].getAttribute('aria-selected') !== 'true') dayunButtons[initial].click()
dayunButtons.forEach(button => button.addEventListener('click', renderTransit))
annualGrid.addEventListener('click', e => {
  if ((e.target as HTMLElement).closest('.ln-btn')) renderTransit()
})
renderTransit()
const { tabs: pairTabs, views: pairViews } = installCompat(get('sec-compat'))
keyboardTabs(pairTabs, tab => tab.getAttribute('aria-controls')!)
pairViews.forEach(({ panel, conflict, trend }, index) =>
  installRelationshipReport(panel, conflict, trend, index === 0 ? 'relationship' : 'yuanfen-relationship'))
installReport([natalCard, sky, elementsCard, get('chart-screen-fortune'), get('sec-trend')])
// 只增强「有 id 的原生下拉」（H5Select 渲染的那些）。
// Radix/shadcn 的 Select 会在内部塞一个隐藏原生 select 做表单回填，它没有 id，
// 一起被增强就会在旁边多冒一个空触发器（文案回落成「选择选项」），把表单栅格撑坏。
document
  .querySelectorAll<HTMLSelectElement>('select:not([hidden])')
  .forEach(select => {
    if (!select.id) return
    enhanceSelect(select)
  })
const seg = window.location.pathname.split('/').filter(Boolean).pop()
const pcTab = ['intake', 'chart', 'reading', 'compat', 'trend'].includes(seg ?? '') ? `sec-${seg}` : 'sec-chart'
document.querySelector<HTMLButtonElement>(`[data-nav="${document.body.classList.contains('pc-console') ? pcTab : 'sec-intake'}"]`)!.click()
navTabs[0].closest('nav')!.classList.add('is-ready')

}
