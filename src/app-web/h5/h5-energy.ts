// @ts-nocheck
import { branchElement, elements, energy, favored, natal, stemElement, subject } from './chart'
import { elementFacts } from './facts'

const shades = [
  ['#a6e875', '#4eae41', '#9cdb79'],
  ['#ffc4a0', '#ef5548', '#f4978e'],
  ['#fff0ba', '#d8a249', '#e8c681'],
  ['#fbfdff', '#b5c9da', '#e6eef9'],
  ['#a7e4ff', '#228fe9', '#80caff'],
] as const

const wood = (id: string) => `<svg viewBox="0 0 152 152" aria-hidden="true">
  <defs><clipPath id="${id}-wood-clip"><circle cx="91" cy="66" r="64"/></clipPath></defs>
  <circle cx="91" cy="66" r="64" fill="none" stroke="currentColor" stroke-width="1.8"/>
  <g clip-path="url(#${id}-wood-clip)" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">
    <path d="M58 142c-8-25 7-46 19-64 13-20 10-47 7-69m-13 141c-8-28 17-48 22-69 6-22-3-38 1-63m2 131c-13-28 7-52 16-76 8-24 3-47-3-70m5 147c-13-18-5-32 4-50 9-19 18-44 12-76m0 130c-13-13-6-32 1-48 8-17 16-26 20-47"/>
    <ellipse cx="105" cy="32" rx="8" ry="22"/><ellipse cx="105" cy="33" rx="3.5" ry="13"/><ellipse cx="108" cy="124" rx="5" ry="13"/>
    <path d="M52 128c17-22 20-41 14-61l-3-13m6 42c7-7 15-10 22-11M66 84c-10-10-16-13-26-15m26 2c7-6 12-12 13-21"/>
    <path d="M63 57c-10-4-15-14-13-23 11 4 16 12 13 23ZM45 73c-11 4-19-1-24-9 12-4 21-1 24 9Zm29-9c-5-10-.5-18 7-24 5 11 1 19-7 24Zm-4 33c5-12 15-17 25-16-4 11-13 17-25 16Z" fill="currentColor" fill-opacity=".22"/>
  </g></svg>`

const fire = (id: string) => `<svg viewBox="0 0 152 152" aria-hidden="true">
  <defs><radialGradient id="${id}-fire-sun"><stop stop-color="#ae652b" stop-opacity=".14"/><stop offset="1" stop-color="#ffb578" stop-opacity=".82"/></radialGradient></defs>
  <g transform="translate(93 50)" fill="currentColor" fill-opacity=".46" stroke="currentColor" stroke-width=".6">
    ${Array.from({ length: 13 }, (_, i) => `<path transform="rotate(${(i * 360 / 13).toFixed(2)})" d="M-7-34c-5-12 8-18 9-28 7 10-1 18 5 28Z"/>`).join('')}
    <circle r="30" fill="url(#${id}-fire-sun)" stroke-width="1.7"/>
  </g>
  <g fill="none" stroke="currentColor" stroke-width="1.1" opacity=".56"><path d="M151 112c-21 3-34 19-62 11-21-6-36-35-52-40C19 77 15 55 27 40 40 23 38 10 32 0m120 126c-27 1-37 15-66 9s-36-26-57-35C10 91 7 71 9 61m143 79c-33-8-48 17-77 3-21-10-24-23-52-33"/></g>
</svg>`

const earth = () => `<svg viewBox="0 0 152 152" aria-hidden="true">
  <g stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" fill="none">
    <circle cx="90" cy="69" r="58"/><circle cx="109" cy="42" r="15" stroke-dasharray="1 3"/>
    <path d="M34 93 68 51l15 22 22-16 34 38-17 19-26 11-26-2-25-13Z" fill="currentColor" fill-opacity=".17"/>
    <path d="m47 93 21-42 2 25 13-3 11 18 11-34 6 23 12 1 16 14M40 105q20-12 39-6t57 2M45 111q20-10 38-4t46 1m-76 10q17-8 36-3t31-1m-56 10q15-6 27-3"/>
    <path d="M40 80h12m-9-5h12m63-13h13m-17-5h12" opacity=".55"/>
  </g></svg>`

const metal = () => `<svg viewBox="0 0 152 152" aria-hidden="true">
  <g stroke="currentColor" stroke-width="1.25" fill="none" stroke-linejoin="round">
    <circle cx="91" cy="67" r="58"/><circle cx="91" cy="67" r="51" stroke-dasharray="1 4"/>
    <path d="m91 18 18 14 17 30-12 29-23 19-27-18-10-29 15-30Z" fill="currentColor" fill-opacity=".19"/>
    <path d="m91 18 10 28 25 16-28 14-7 34-10-34-27-13 26-18Zm-22 15 11 12 21 1 8-14m5 59L98 76H81L64 92m16-47 1 31m20-30-3 30"/>
    <path d="m126 29 3 8 8 3-8 3-3 8-3-8-8-3 8-3Zm-82 65 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="currentColor"/>
  </g></svg>`

const water = (id: string) => `<svg viewBox="0 0 152 152" aria-hidden="true">
  <defs><clipPath id="${id}-water-clip"><circle cx="90" cy="69" r="58"/></clipPath></defs>
  <circle cx="90" cy="69" r="58" fill="none" stroke="currentColor" stroke-width="1.3"/>
  <g clip-path="url(#${id}-water-clip)" stroke="currentColor" stroke-width="1.35" fill="none" stroke-linecap="round">
    <path d="M27 91q30 10 56-23 19-24 40-10 9 6 5 15-4-9-14-8-12 1-11 11 3 17 48 7v48H27Z" fill="currentColor" fill-opacity=".23"/>
    <path d="M26 100q28 11 52-12 13-13 20-18-6 22 21 23 20 2 32-3M25 108q21 12 47-2 22-12 39-7 17 6 40-1m-127 17q26 13 51-1t48-6q12 3 29-4m-128 19q27 10 56-2t47-6l24-5"/>
    <path d="M100 24a14 14 0 1 0 17 20 13 13 0 0 1-17-20Z" fill="currentColor" fill-opacity=".25"/><circle cx="129" cy="41" r="2"/><circle cx="71" cy="54" r="2"/>
  </g></svg>`

/** 「宜」徽章：用神/喜神标记，不下吉凶断语 */
const badge = `<svg viewBox="0 0 26 26" aria-hidden="true"><path d="m13 1 4 3 5 .8 1 5 2 3.2-2 3.7-1 4.5-5 1L13 25 9 22.2l-5-1L3 17l-2-4 2-3.2 1-5L9 4Z" fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.05"/><text x="13" y="17" text-anchor="middle" fill="currentColor" font-family="serif" font-size="13">宜</text></svg>`

/** 五行 → 手绘装饰画（卡片左侧那幅线稿） */
const ART: Record<string, (id: string) => string> = { wood, fire, earth, metal, water }

/**
 * 五张五行卡的文案：用神/喜神/忌神 + 这股气从哪来 + 对你的意义。
 * 全部由 facts.elementFacts() 按真实命盘算，换一个人的盘内容就跟着变。
 */
const cards = () => elementFacts()

export function elementCards(context: 'energy' | 'report') {
  const list = cards()
  // 「吉」徽章与高亮跟着真实用神/喜神走（原来按数组前两位写死成木火）
  const isFavored = (card: (typeof list)[number]) => card.role === '用神' || card.role === '喜神'
  return `<section class="h5-yong h5-yong--${context}" aria-label="五行卡片">${list.map((card, i) => `
    <div class="h5-energy-card is-${card.theme}${isFavored(card) ? ' is-favored' : ''}">
      <div class="h5-energy-ornament">${(ART[card.theme] ?? wood)(`h5-${context}`)}</div>
      <div class="h5-energy-role">${card.role}${isFavored(card) ? badge : ''}</div>
      <strong class="h5-energy-character">${energy[i].name}</strong>
      <div class="h5-energy-effect">${card.effect}${card.tag ? ` <span>${card.tag}</span>` : ''}</div>
      ${context === 'report' ? `<p class="h5-energy-reason">${card.reason}</p>` : ''}
    </div>`).join('')}
  </section>`
}

const polar = (percent: number, radius: number) => {
  const a = (percent / 100) * Math.PI * 2 - Math.PI / 2
  return `${(80 + radius * Math.cos(a)).toFixed(2)} ${(80 + radius * Math.sin(a)).toFixed(2)}`
}

function wheel() {
  let offset = 0
  const segments = energy.map(({ value }, i) => {
    const start = offset + .4
    offset += value
    const end = offset - .4
    const sector = `M${polar(start, 71)} A71 71 0 0 1 ${polar(end, 71)} L${polar(end, 55)} A55 55 0 0 0 ${polar(start, 55)}Z`
    return `<path d="${sector}" fill="url(#energy-sector-${i})" stroke="${shades[i][0]}" stroke-width=".65" stroke-linejoin="round" filter="url(#energy-glow)"/>`
  }).join('')
  return `<svg class="h5-energy-wheel" viewBox="0 0 160 160" aria-hidden="true">
    <defs>
      <filter id="energy-glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3" result="glow"/><feComponentTransfer in="glow"><feFuncA type="linear" slope=".65"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <radialGradient id="energy-inner"><stop stop-color="#222b36"/><stop offset="1" stop-color="#17232f"/></radialGradient>
      ${shades.map(([highlight, base], i) => `<linearGradient id="energy-sector-${i}" x2="0" y2="1"><stop stop-color="${highlight}"/><stop offset="1" stop-color="${base}"/></linearGradient>`).join('')}
    </defs>
    <circle cx="80" cy="80" r="55" fill="url(#energy-inner)" stroke="#a68a5c" stroke-width=".6"/>
    ${segments}
    <g fill="none" stroke="#b39a69"><circle cx="80" cy="80" r="46" stroke-width=".8" opacity=".6"/><circle cx="80" cy="80" r="42" stroke-width=".65" stroke-dasharray="2 3" opacity=".8"/></g>
    ${[[80, 38, '木'], [122, 80, '土'], [38, 80, '金'], [80, 122, '☯']].map(([x, y, text]) =>
      `<g><circle cx="${x}" cy="${y}" r="7" fill="#283237" stroke="#aa915e" stroke-width=".65"/><text x="${x}" y="${y}" dy=".35em" text-anchor="middle" fill="#ddc28c" font-size="${text === '☯' ? '11' : '8.4'}">${text}</text></g>`).join('')}
    <text x="80" y="79" text-anchor="middle" fill="#f7d28b" font-size="24" font-weight="700">${subject.dayMaster}</text>
    <text x="80" y="100" text-anchor="middle" fill="#ced8e3" font-size="15">日主</text>
  </svg>`
}

/** 五行 → 这一路管什么（一句本义） */
const SENSE: Record<string, string> = { 木: '生发与计划', 火: '显扬与表达', 土: '承载与稳住', 金: '决断与收束', 水: '蓄势与智谋' }

/** 五行 → 补它的具体动作 */
const ACTION: Record<string, string> = {
  木: '立年度计划、找师门和贵人多走动、把长期的事先铺开',
  火: '把成果说出去、多见人、争取曝光和当面谈的机会',
  土: '把节奏稳住、把基础和流程打实',
  金: '执行、清算、把该切的切干净',
  水: '蓄力、观察、先不摊牌',
}

/** 五行 → 加重它容易犯的毛病 */
const RISK: Record<string, string> = {
  木: '铺得太散、想得多做得少',
  火: '急着出风头、话赶在前面',
  土: '求稳过头、错过窗口',
  金: '硬碰硬、把路走窄',
  水: '想太多、拖着不定',
}

/**
 * 喜用分析：日主 + 月令 + 最旺/最薄 + 喜用 两列数据，
 * 再给「对你」「可以这么做」两段 —— 讲影响和动作，不复述术语。
 */
function analysisBlock() {
  const dayStem = natal[2]?.gz[0] ?? ''
  const dayElement = dayStem ? elements[stemElement(dayStem)] : ''
  const monthBranch = natal[1]?.gz[1] ?? ''
  const monthElement = monthBranch ? elements[branchElement(monthBranch)] : ''
  const ranked = [...energy].sort((a, b) => b.value - a.value)
  const strongest = ranked[0] ?? { name: '', value: 0 }
  const weakest = ranked[ranked.length - 1] ?? { name: '', value: 0 }
  const yong = favored.yong || energy[0]?.name || ''
  const joy = favored.joy || energy[1]?.name || ''
  const avoid = favored.avoid
  const dayValue = energy.find(item => item.name === dayElement)?.value ?? 0
  const weak = subject.strength.includes('弱')
  const strong = subject.strength.includes('旺')
  const selfPct = (Number(subject.strengthRatio || 0) * 100).toFixed(0)

  const cell = (label: string, value: string) =>
    `<div class="flex flex-col gap-gutter-xs"><span class="font-label text-label-sm text-dark-on-surface-variant">${label}</span><span class="font-body text-body-md text-dark-on-surface">${value}</span></div>`
  const block = (label: string, body: string) =>
    `<div class="flex flex-col gap-gutter-xs"><span class="font-label text-label-sm text-dark-primary">${label}</span><p class="font-body text-body-md text-dark-on-surface">${body}</p></div>`

  // 按真实身强弱分支（不再写死「身偏弱」），措辞用推测口吻
  const climateNote = favored.basis === '调候' ? `此盘生于${monthBranch}月，按调候为先取${yong}为用。` : ''
  const verdict = weak
    ? `${climateNote}生于${monthBranch}月（${monthElement}当令），帮你的力量（印星与比劫）占 ${selfPct}%，日主${dayElement}占 ${dayValue.toFixed(1)}% —— 整体倾向${subject.strength}：底气可能不算足，较适合借人和事来托。${strongest.name}最旺（${strongest.value.toFixed(1)}%），${weakest.name}最薄（${weakest.value.toFixed(1)}%），所缺的或正是${SENSE[weakest.name] ?? ''}。`
    : strong
      ? `${climateNote}生于${monthBranch}月（${monthElement}当令），帮你的力量（印星与比劫）占 ${selfPct}%，日主${dayElement}占 ${dayValue.toFixed(1)}%，${strongest.name}又最重（${strongest.value.toFixed(1)}%）—— 整体倾向${subject.strength}：底气较足、主见偏强，劲头需要找地方使。${weakest.name}最薄（${weakest.value.toFixed(1)}%），${SENSE[weakest.name] ?? ''}这一头相对欠账，容易一根筋往前冲。`
      : `${climateNote}生于${monthBranch}月（${monthElement}当令），帮你的力量（印星与比劫）占 ${selfPct}%，日主${dayElement}占 ${dayValue.toFixed(1)}% —— 整体倾向${subject.strength}：不偏不倚，关键或在让气流动起来。${strongest.name}略重（${strongest.value.toFixed(1)}%），${weakest.name}略薄（${weakest.value.toFixed(1)}%）。`
  // 中和盘不谈忌神（与 elementFacts 的口径一致）；最旺那行若是喜用神，也别劝「别加」
  const balanced = subject.strength.includes('中和')
  const caution = balanced
    ? `中和盘不必大补，顺着${yong}${joy}的节奏走、让气流通就好。`
    : strongest.name === yong || strongest.name === joy
      ? `最旺的${strongest.name}正是用喜，不必刻意压；${avoid}偏重的时候多留意（${RISK[avoid] ?? '偏了反倒添堵'}）。`
      : `${strongest.name}已经偏旺，可以少再加一些——${RISK[strongest.name] ?? '越用力越偏'}，用力过猛盘容易紧。`

  return `<section id="h5-energy-analysis" class="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs" aria-label="喜用分析">
    <div class="flex items-center justify-between gap-gutter-sm">
      <span class="font-title text-title-md text-dark-on-surface">喜用分析</span>
      <span class="font-label text-label-sm px-gutter-xs py-gutter-xs rounded-sm bg-dark-surface-container border border-dark-outline-variant text-dark-primary shrink-0 whitespace-nowrap">用神 ${yong} · 喜神 ${joy}</span>
    </div>
    <div class="grid grid-cols-2 gap-gutter-xs pt-gutter-xs border-t border-dark-outline-variant">
      ${cell('日主与出生月', `${dayElement} ${dayValue.toFixed(1)}%<br>生于${monthBranch}月 · ${monthElement}当令`)}
      ${cell('气的偏重', `最旺 ${strongest.name} ${strongest.value.toFixed(1)}%<br>最薄 ${weakest.name} ${weakest.value.toFixed(1)}%`)}
    </div>
    <div class="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-dark-outline-variant">
      ${block('对你', verdict)}
      ${block('可以这么做', `补${yong}（用神）：${ACTION[yong] ?? ''}。<br>补${joy}（喜神）：${ACTION[joy] ?? ''}。<br>${caution}`)}
    </div>
  </section>`
}

export function installEnergy(mount: HTMLElement) {
  mount.classList.add('h5-energy')
  mount.innerHTML = `<h3>五行能量 · 喜用神</h3>
    ${elementCards('energy')}
    <section class="h5-energy-breakdown" aria-label="本命能量分布">
      <h4>本命能量分布</h4>
      <div class="h5-energy-layout">
        <div class="h5-energy-ring" role="img" aria-label="五行分布环，日主为${subject.dayMaster}">${wheel()}</div>
        <ul class="h5-energy-list">${energy.map(({name, value}, i) => {
          const [highlight, base, ink] = shades[i]
          return `<li style="--phase:${ink};--phase-start:${highlight};--phase-end:${base}"><b>${name}</b><span class="h5-energy-track" aria-hidden="true"><i style="width:${value}%"></i></span><span>${value.toFixed(1)}%</span></li>`
        }).join('')}</ul>
      </div>
      <p>你的盘：${[...energy].sort((a, b) => b.value - a.value)[0]?.name ?? ''}最旺，${subject.dayMaster}${subject.strength}，取${favored.yong}为用、${favored.joy}为喜。</p>
    </section>
    ${analysisBlock()}`
}
