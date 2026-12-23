// @ts-nocheck
import { cycles, energy, favored, natal, subject } from './chart'
import {
  chartKickerText,
  favoredLine,
  favoredSentence,
  luckNote,
  patternName,
  patternVerdict,
  pillarNote,
  qiyunText,
} from './facts'
import { elementCards } from './h5-energy'

// 大运与四柱的批语都由 facts.ts 按真实命盘生成（原来这里是写死的示例文案）

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string) => {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (className) node.className = className
  return node
}
const subsection = (number: string, title: string) => {
  const section = el('section', undefined, 'h5-report-section')
  const head = el('h4')
  head.append(el('span', number), document.createTextNode(title), el('i', undefined, 'h5-chapter-rule'))
  section.append(head)
  return section
}

function wireTopics(card: HTMLElement) {
  const controls = card.querySelector<HTMLElement>('[role="tablist"]')!
  const panel = controls.nextElementSibling as HTMLElement
  panel.id = 'h5-topic-panel'
  panel.setAttribute('role', 'tabpanel')
  panel.tabIndex = 0
  const tabs = [...controls.querySelectorAll<HTMLButtonElement>('button')]
  const update = () => {
    tabs.forEach(tab => {
      const selected = tab.getAttribute('aria-selected') === 'true'
      tab.tabIndex = selected ? 0 : -1
      if (selected) panel.setAttribute('aria-labelledby', tab.id)
    })
  }
  tabs.forEach((tab, i) => {
    tab.id = `reading-topic-${tab.dataset.topic}`
    tab.setAttribute('aria-controls', panel.id)
    tab.addEventListener('click', update)
    tab.addEventListener('keydown', e => {
      const next = e.key === 'ArrowRight' ? (i + 1) % tabs.length
        : e.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length
          : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1
      if (next < 0) return
      e.preventDefault()
      tabs[next].click()
      tabs[next].focus()
    })
  })
  update()
}

export function chartSeal(kind: 'report' | 'matrix' | 'heading' | 'intake') {
  const art = el('div', undefined, `h5-chart-seal is-${kind}`)
  art.setAttribute('aria-hidden', 'true')
  art.innerHTML = `<svg viewBox="0 0 220 220" fill="none">
    <defs><radialGradient id="h5-${kind}-aura"><stop stop-color="#f7c26d" stop-opacity=".48"/><stop offset=".49" stop-color="#bd8243" stop-opacity=".24"/><stop offset="1" stop-color="#bd8243" stop-opacity="0"/></radialGradient>
    <linearGradient id="h5-${kind}-gold" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="#f9dba2"/><stop offset="1" stop-color="#a77843"/></linearGradient></defs>
    <circle cx="110" cy="110" r="108" fill="url(#h5-${kind}-aura)"/>
    <g transform="translate(110 110)" stroke="url(#h5-${kind}-gold)">
      <g opacity=".28"><circle r="103"/><circle r="93"/><circle r="79"/><path d="M-108 0H108M0-108V108M-75-75 75 75M75-75-75 75"/></g>
      <circle r="74" stroke-dasharray="1 4" opacity=".65"/><circle r="66" opacity=".65"/><circle r="61" stroke-width="1.5"/><circle r="53" opacity=".5"/>
      <path d="M0-64 64 0 0 64-64 0ZM-39-39H39V39H-39Z" opacity=".5"/>
      <circle r="43" stroke-width="1.5"/><circle r="35" fill="#3b2d22"/>
      ${Array.from({ length: 48 }, (_, i) => `<path transform="rotate(${i * 7.5})" d="M0-83v${i % 4 === 0 ? 11 : 4}" opacity="${i % 4 === 0 ? '.54' : '.25'}"/>`).join('')}
    </g>
    <g fill="#fce1a6">${[[162, 62, 11], [185, 130, 4], [43, 145, 5], [29, 109, 3], [110, 27, 8], [110, 193, 7], [27, 110, 7], [194, 110, 7]].map(([x, y, size]) =>
      `<path transform="translate(${x} ${y}) scale(${size / 10})" d="M0-10Q1-1 10 0 1 1 0 10-1 1-10 0-1-1 0-10Z"/>`).join('')}</g>
    <text x="110" y="126" text-anchor="middle" fill="#ffe3ac" font-size="46" font-weight="650" font-family="Noto Serif SC, Songti SC, serif">${kind === 'report' ? (natal[2]?.gan || subject.dayMaster.trim().charAt(0) || '·') : '·'}</text>
  </svg>`
  return art
}

/**
 * 生成「进阶建议」区块。
 *
 * 参考稿原本把内容蒙一层遮罩（.h5-veil）+ 一个「揭开遮罩预览」按钮，点开才露出正文，
 * 属于演示用交互。这是要交付的真实应用，遮罩与按钮已移除：内容直接可读，
 * 同时补上 .h5-revealed —— 样式表里 `.h5-advice:not(.h5-revealed) .h5-advice-content`
 * 会给未揭示状态加 blur(6px)/opacity .34，不清掉就会糊成一片。
 *
 * @param mount 挂载点
 * @param id 区块前缀，生成 `${id}-options` / `${id}-advice`
 * @param title 小标题
 * @param _copy 原遮罩上的说明文案，遮罩移除后不再使用（保留参数避免改调用方）
 * @param legacy 由旧卡片迁移过来的内容节点
 * @returns 内容容器
 */
function addVeil(mount: HTMLElement, id: string, title: string, _copy: string, legacy: HTMLElement[]) {
  const section = el('section', undefined, 'h5-advice h5-revealed')
  section.id = `${id}-options`
  const content = el('div', undefined, 'h5-advice-content')
  content.id = `${id}-advice`
  const heading = el('h3', title)
  heading.tabIndex = -1
  content.append(heading, ...legacy)
  section.append(content)
  mount.append(section)
  return content
}

export function installReport(links: HTMLElement[]) {
  const reading = document.getElementById('sec-reading')!
  const report = el('article', undefined, 'h5-full-report')
  report.id = 'h5-full-report'
  const hero = el('div', undefined, 'h5-read-hero')
  const lead = el('div')
  const title = el('h3', patternName())
  title.tabIndex = -1
  lead.append(el('span', chartKickerText(), 'h5-report-tag'), title, el('p', `${subject.strength} · ${favoredSentence()}`))
  const stamps = el('div', undefined, 'h5-read-stamps')
  natal.forEach(p => {
    const stamp = el('div')
    stamp.append(el('span', p.name), el('strong', p.gz))
    stamps.append(stamp)
  })
  hero.append(lead, chartSeal('report'), stamps)
  const readSummary = el('div', undefined, 'h5-read-summary')
  const topEnergy = [...energy].sort((a, b) => b.value - a.value)[0] ?? energy[0]
  ;[
    ['日主', subject.dayMaster],
    ['喜用', favoredLine()],
    ['起运', qiyunText()],
    ['五行最旺', `${topEnergy.name} ${topEnergy.value}%`],
  ].forEach(([label, value]) => {
    const cell = el('div')
    cell.append(el('span', label), el('strong', value))
    readSummary.append(cell)
  })
  report.append(hero, readSummary)

  const pattern = subsection('01', '四柱格局')
  const verdict = el('p')
  verdict.append(el('strong', patternName()), `：${patternVerdict()}`)
  pattern.append(verdict)
  const pillars = el('dl', undefined, 'h5-report-pillars')
  natal.forEach((p, i) => {
    const cell = el('div')
    cell.append(el('dt', `${p.name} · ${p.gz}`), el('dd', pillarNote(i)))
    pillars.append(cell)
  })
  pattern.append(pillars)
  const legacyPattern = reading.querySelector<HTMLElement>('[data-component-id="card-pattern-verdict"]')!
  const appendix = el('details', undefined, 'h5-read-appendix')
  const summary = el('summary', '胎元 · 命宫 · 身宫与神煞')
  appendix.append(summary, ...Array.from(legacyPattern.children).slice(3))
  pattern.append(appendix)
  legacyPattern.hidden = true

  const favor = subsection('02', '喜用神')
  favor.insertAdjacentHTML('beforeend', elementCards('report'))
  favor.append(el('p', `${favoredSentence()}。${favored.reason}喜用以月令、通根与透干为依据，不以五行占比直接判断。`, 'h5-read-basis'))

  const topics = subsection('03', '专题详批')
  const topicCard = reading.querySelector<HTMLElement>('[data-component-id="card-domain-readings"]')!
  const topicAdvice = document.getElementById('topic-advice')!.parentElement!
  const directions = topicCard.lastElementChild as HTMLElement
  const legacy = directions.textContent?.includes('配色参考') ? [topicAdvice, directions] : [topicAdvice]
  topics.append(topicCard)
  wireTopics(topicCard)

  const fortune = subsection('04', '大运分段解读')
  const list = el('ol', undefined, 'h5-report-phases')
  const year = new Date().getFullYear()
  cycles.forEach((cycle, i) => {
    const row = el('li')
    const period = el('div', undefined, 'h5-read-period')
    period.append(el('span', `${cycle.start}–${cycle.start + 9}`))
    if (year >= cycle.start && year < cycle.start + 10) {
      row.setAttribute('aria-current', 'time')
      period.append(el('span', '当前大运', 'h5-read-current'))
    }
    row.append(period, el('strong', `${cycle.gz} · ${cycle.ganGod}`), el('p', luckNote(i)))
    list.append(row)
  })
  fortune.append(list)
  const jump = el('nav', undefined, 'h5-read-jump')
  jump.setAttribute('aria-label', '命格详批目录')
  jump.setAttribute('role', 'tablist')
  const stops: { section: HTMLElement; link: HTMLAnchorElement }[] = []
  const setCurrent = (active: HTMLAnchorElement) => stops.forEach(({ link }) => {
    if (link === active) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
    link.setAttribute('aria-selected', String(link === active))
  })
  const addJump = (label: string, section: HTMLElement, focus: HTMLElement) => {
    focus.tabIndex = -1
    const link = el('a', label)
    link.setAttribute('role', 'tab')
    link.tabIndex = 0
    link.addEventListener('click', e => {
      e.preventDefault()
      stops.forEach(({ section: target, link: targetLink }) => {
        target.hidden = targetLink !== link
      })
      section.hidden = false
      setCurrent(link)
      report.scrollIntoView({ block: 'start', behavior: 'instant' })
      focus.focus({ preventScroll: true })
    })
    stops.push({ section, link })
    jump.append(link)
  }
  const chapters = [
    ['格局', 'pattern', pattern], ['喜用', 'favor', favor],
    ['专题', 'topics', topics], ['大运', 'fortune', fortune],
  ] as const
  chapters.forEach(([label, id, section]) => {
    section.id = `h5-read-${id}`
    addJump(label, section, section.querySelector<HTMLElement>('h4')!)
  })
  report.append(jump, pattern, favor, topics, fortune)
  reading.firstElementChild!.after(report)

  links.forEach(mount => {
    const button = el('button', '查看完整命盘报告 →', 'h5-report-link')
    button.type = 'button'
    button.addEventListener('click', () => {
      document.querySelector<HTMLButtonElement>('[data-nav="sec-reading"]')!.click()
      reading.scrollIntoView({ block: 'start', behavior: 'instant' })
      title.focus({ preventScroll: true })
    })
    mount.append(button)
  })

  const analysis = addVeil(report, 'analysis', '顺势而为与日常调整', '专题建言、日常取舍和行动清单。', legacy)
  addJump('建议', analysis.parentElement!, analysis.parentElement!)
  analysis.append(el('p', '把命理当作参考：为重要决定列出两种备选方案，事前约定止损条件，事后复盘。以可控行动改善处境，不把方位、色系当作结果保证。'))
  stops.forEach(({ section, link }, i) => {
    section.hidden = i !== 0
    link.setAttribute('aria-selected', String(i === 0))
    link.tabIndex = i === 0 ? 0 : -1
  })
  setCurrent(stops[0].link)
}

export function installRelationshipReport(compat: HTMLElement, conBody: HTMLElement, trend: HTMLElement, id: string) {
  const inserted = el('p', undefined, 'h5-compat-summary')
  conBody.before(inserted)
  const update = () => { inserted.textContent = (conBody.textContent ?? '').trim().split(/[；。]/)[0] + '。' }
  update()
  new MutationObserver(update).observe(conBody, { childList: true, characterData: true, subtree: true })
  const relationship = addVeil(compat, id, '关系相处建议', '从关系摩擦点延伸到沟通、分工与边界。', [conBody])
  relationship.parentElement!.classList.add('h5-pair-advice')
  relationship.append(el('p', '先用一句话确认对方的顾虑，再讨论分工与时间表；如果当下情绪高涨，约好恢复讨论的时间，不在冲突中决定金钱或长期承诺。'))
  compat.append(trend)
}
