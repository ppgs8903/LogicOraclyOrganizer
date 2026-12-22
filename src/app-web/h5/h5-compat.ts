// @ts-nocheck
import { liuyueOfYear, dimScoreOf, type FortuneDim } from '@/lib/bazi'
import { matchCity } from '@/lib/cities'
import { computeCompat } from '@/lib/compat'
import { getPartnerChart, getSelfChart, loadProfile, saveProfile } from '@/lib/store'

import { COMPAT_ASSETS } from '../generated/compat-assets'
import { describeBirth, type PairBirth } from './h5-pair-entry'
import { openPairEntryDialog } from '@/h5/react/PairEntryDialog'

const modes = [
  { label: '恋人夫妻', focus: '默契与陪伴', score: 0 },
  { label: '商业合伙', focus: '执行与分工', score: -4 },
  { label: '挚友知己', focus: '共鸣与边界', score: 3 },
]
const dimensions = ['综合', '事业', '财运', '情感']
/**
 * 头像路径。参考稿原本是 `${BASE_URL}compat/x.webp`；单文件包（file:// / srcdoc）没有服务器，
 * 绝对路径必然 404，头像会掉成姓氏首字。所以优先取构建期生成的 data URI 映射
 * （web/src/generated/compat-assets.ts，由 scripts/build-web.mjs 产出），没有再回退到原路径。
 */
const asset = (file: string) =>
  (COMPAT_ASSETS as Record<string, string>)[file] ?? `${import.meta.env.BASE_URL}compat/${file}.webp`

/** 五行配色（合盘页的五行条用） */
const phases = [
  ['木', '#77c6a7'], ['火', '#ec987e'], ['土', '#ddba7b'], ['金', '#e4e6e9'], ['水', '#82b9da'],
] as const

// 合盘用的两份数据都来自真实档案（我 + 对方），不再写死示例人物
const selfChart = getSelfChart()
const partnerChart = getPartnerChart()
const pair = computeCompat(selfChart, partnerChart)

const people = [{
  name: partnerChart.input.name,
  image: '',
  dm: `${partnerChart.dayMaster.stem}${partnerChart.dayMaster.element} · ${partnerChart.input.gender === 'female' ? '坤' : '乾'}`,
  pillars: partnerChart.pillars.map(item => item.gz).join(' '),
  favor: `喜${partnerChart.favored.yong}${partnerChart.favored.joy} · 慎用${partnerChart.favored.avoid}`,
  mix: partnerChart.energy.map(item => Math.round(item.value)),
  score: pair.score,
  synergy: pair.score,
  verdict: pair.advantage.tag.split(' · ')[0],
  tags: [pair.advantage.tag, pair.conflict.tag],
  balance: modes.map((mode, index) => `${pair.advantage.tag}｜${mode.focus}：${index === 0 ? '彼此托底，遇事先说人再说事。' : '把分工和节奏先约定清楚。'}`),
  positive: modes.map(mode => `${pair.advantage.body}（${mode.focus}这一面尤其明显。）`),
  tension: modes.map(() => pair.conflict.tag),
  advice: modes.map(() => pair.conflict.body),
}]

/** 十二个月：按公历月排好的流月（真实流月干支 + 十神，分数按维度现算） */
const currentYear = new Date().getFullYear()
const monthsByGregorian = (chart: typeof selfChart) => {
  const rows = liuyueOfYear(currentYear, chart.dayMaster.stem, chart.favored)
  const ordered = Array.from({ length: 12 }, () => rows[0])
  rows.forEach(row => { ordered[row.month - 1] = row })
  return ordered
}
const monthsA = monthsByGregorian(selfChart)
const monthsB = monthsByGregorian(partnerChart)
/** 某张盘在某个维度上的十二个月分析分 */
const seriesOf = (chart: typeof selfChart, months: typeof monthsA, dim: FortuneDim) =>
  months.map(row => row ? dimScoreOf(chart.dayMaster.stem, row.gz, chart.favored, dim, chart.input.gender) : 50)
/** 十二月平均（柱高用） */
const bars = monthsA.map((row, i) => Math.round((
  (row ? dimScoreOf(selfChart.dayMaster.stem, row.gz, selfChart.favored, '综合', selfChart.input.gender) : 50) +
  (monthsB[i] ? dimScoreOf(partnerChart.dayMaster.stem, monthsB[i].gz, partnerChart.favored, '综合', partnerChart.input.gender) : 50)
) / 2 * 0.6))

/** 我方五行占比 */
const natalShares = selfChart.energy.map(item => Math.round(item.value))

const classicLoop = 'M80 62C62 39 39 39 39 62s23 23 41 0 41-23 41 0-23 23-41 0Z'
const classicArt = `<svg viewBox="0 0 160 125" aria-hidden="true">
  <defs><linearGradient id="pair-link" x2="1" y2=".18"><stop stop-color="#dba768"/><stop offset=".48" stop-color="#ffe4a4"/><stop offset="1" stop-color="#78ccb9"/></linearGradient>
  <filter id="pair-soft" x="-60%" y="-80%" width="220%" height="260%"><feGaussianBlur stdDeviation="3" result="glow"/><feMerge><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <g stroke="#b69b70" fill="none" opacity=".38"><circle cx="80" cy="62" r="51"/><circle cx="80" cy="62" r="45"/><circle cx="80" cy="62" r="36" stroke-dasharray="2 4"/><path d="M80 11v102M29 62h102M44 26l72 72m0-72L44 98M80 25l37 37-37 37-37-37Z"/><circle cx="80" cy="11" r="4" fill="#b69b70"/><circle cx="113.5" cy="24" r="5"/><circle cx="45" cy="100" r="5"/></g>
  <g stroke="#eac588" fill="none" opacity=".78"><path d="M32 63H10m118 0h22"/><path d="m17 59-7 4 7 4m126-8 7 4-7 4"/></g>
  <g fill="none" stroke="url(#pair-link)" filter="url(#pair-soft)"><path opacity=".46" stroke-width="7" d="${classicLoop}"/><path stroke-width="2.2" d="${classicLoop}"/><path class="h5-pair-sweep" pathLength="100" stroke="#fff0ba" stroke-width="2" d="${classicLoop}"/></g>
  <g fill="#eac588"><circle cx="26" cy="36" r="1.3"/><circle cx="135" cy="88" r="1.4"/><circle cx="115" cy="106" r="1"/></g>
</svg>`

const infinity = 'M80 92C59 67 35 61 28 82C18 110 43 129 80 92C117 55 142 74 132 102C125 123 101 117 80 92Z'
const pairArt = `<svg viewBox="0 0 160 218" aria-hidden="true">
  <defs>
    <linearGradient id="pair-link" x1="0%" x2="100%" y1="0%" y2="0%"><stop stop-color="#e8a755"/><stop offset=".48" stop-color="#fff0b6"/><stop offset="1" stop-color="#79caca"/></linearGradient>
    <linearGradient id="pair-axis" x2="0" y2="1"><stop stop-color="#be9b61" stop-opacity="0"/><stop offset=".25" stop-color="#be9b61"/><stop offset=".78" stop-color="#be9b61"/><stop offset="1" stop-color="#be9b61" stop-opacity="0"/></linearGradient>
    <filter id="pair-soft" x="-70%" y="-90%" width="240%" height="280%"><feGaussianBlur stdDeviation="4.5"/></filter>
  </defs>
  <g fill="none" stroke="#b69b70" stroke-width=".65">
    <circle cx="80" cy="92" r="69" opacity=".26"/><circle cx="80" cy="92" r="63" opacity=".7"/><circle cx="80" cy="92" r="55" opacity=".35"/><circle cx="80" cy="92" r="49" stroke-dasharray="1 4" opacity=".7"/>
    <path d="M3 92h154M33 45l94 94m0-94-94 94M80 43l43 49-43 49-43-49Z" opacity=".23"/>
    <path d="M80 0v218" stroke="url(#pair-axis)" opacity=".66"/>
  </g>
  <g fill="#d0aa70">${[[11,92,2], [149,92,2], [80,22,4], [80,29,2.5], [80,43,1.5], [80,141,2], [80,155,3], [80,164,3.5], [80,180,3.8], [80,193,1.8], [80,202,1.4], [12,56,1.2], [116,34,1.1], [144,126,1.2]].map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity="${x === 80 ? '.62' : '.8'}"/>`).join('')}</g>
  <g fill="none" stroke="url(#pair-link)">
    <path d="${infinity}" stroke-width="14" opacity=".76" filter="url(#pair-soft)"/>
    <path d="${infinity}" stroke-width="8" opacity=".34"/><path d="${infinity}" stroke-width="3.5" opacity=".84"/>
    <path d="${infinity}" transform="translate(2.4 0)" stroke-width=".9" opacity=".8"/><path d="${infinity}" transform="translate(-2.4 0)" stroke-width=".9" opacity=".65"/>
    <path d="${infinity}" class="h5-pair-sweep" pathLength="100" stroke="#fff2ca" stroke-width="2"/>
  </g>
</svg>`

/**
 * 档案名是用户自由输入，会拼进 innerHTML：不转义时名字带 `<script` 会把后面的结构吃掉，
 * 导致 installPairView 找不到按钮直接抛错（整站进错误页）。所有插值统一走这里。
 */
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch] ?? ch))

const pairPillars = (pillars: string) => pillars.split(' ').map(value => `<span>${value}</span>`).join(' ')

const curve = (points: number[][]) => points.reduce((d, [x, y], i) => {
  if (i === 0) return `M${x},${y}`
  const [px, py] = points[i - 1], mx = (px + x) / 2
  return `${d} C${mx},${py} ${mx},${y} ${x},${y}`
}, '')

const peoplePicker = `<div class="h5-pair-switch h5-pair-people" role="group" aria-labelledby="pair-picker-label">
  ${people.map(({ name }, i) => `<button type="button" data-pair-person="${i}"><span>${escapeHtml(name)}</span></button>`).join('')}
  <button type="button" id="btn-toggle-p2" class="h5-pair-edit" aria-haspopup="dialog" aria-expanded="false" aria-label="编辑对方资料" title="编辑对方资料"><span aria-hidden="true">✎</span></button>
</div>`

function installPairView(root: HTMLElement, classic: boolean) {
  // Prefix IDs and their references in the second view so both instances stay mounted.
  const key = (id: string) => classic ? id : `yuanfen-${id}`
  const namespace = (html: string) => html
    .replace(/\b(id|for|aria-controls|aria-labelledby)="([\w-]+)"/g, (_, attr, id) => `${attr}="${key(id)}"`)
    .replace(/url\(#([\w-]+)\)/g, (_, id) => `url(#${key(id)})`)
  root.innerHTML = namespace(`
    <div class="h5-pair-heading"><h2>${classic ? '双人合盘与运势趋势' : '缘分合参'}</h2><div class="h5-pair-rule" aria-hidden="true">✦</div></div>
    <section class="h5-pair-score" aria-label="合盘评分">
      <div class="h5-pair-result"><i aria-hidden="true">✦</i><strong id="compat-score-pill" role="status"></strong><i aria-hidden="true">✦</i></div>
      <div class="h5-pair-switch" role="group" aria-label="合盘关系类型">
        ${modes.map(({ label }, i) => `<button type="button" data-pair-mode="${i}"><span>${label}</span></button>`).join('')}
      </div>
    </section>
    <section class="h5-pair-profiles" aria-label="双方命盘">
      <div class="h5-pair-person">
        <div class="h5-pair-avatar"><span aria-hidden="true">${escapeHtml(Array.from(selfChart.input.name.trim())[0] || '命')}</span></div>
        <strong>${escapeHtml(selfChart.input.name)}</strong><span class="h5-pair-token">${selfChart.dayMaster.stem}${selfChart.dayMaster.element} · ${selfChart.input.gender === 'female' ? '坤' : '乾'}</span><b class="h5-pair-pillars">${pairPillars(selfChart.pillars.map(item => item.gz).join(' '))}</b><span>喜${selfChart.favored.yong}${selfChart.favored.joy} · 慎用${selfChart.favored.avoid}</span>
      </div>
      <div class="h5-pair-middle">${classic ? classicArt : pairArt}</div>
      <div class="h5-pair-person h5-pair-avatar-b">
        <div class="h5-pair-avatar"><span id="h5-pair-fallback" aria-hidden="true"></span><img id="h5-pair-image" alt="" width="90" height="90"></div>
        <strong id="p2-name"></strong><span id="p2-daymaster" class="h5-pair-token"></span><b class="h5-pair-pillars" id="p2-pillars"></b><span id="p2-favorable"></span>
      </div>
    </section>
    <div class="h5-pair-picker">
      <div class="h5-pair-picker-label" id="pair-picker-label">切换合盘对象</div>
      ${peoplePicker}
    </div>
    <p class="h5-pair-card h5-pair-custom-note" hidden>已应用自定义资料。</p>
    <section class="h5-pair-card h5-pair-elements" aria-labelledby="pair-elements-title">
      <div class="h5-pair-card-title"><h3 id="pair-elements-title">双方五行互补</h3><span id="synergy-pct"></span></div>
      ${classic ? `<div class="h5-pair-element-list">
        ${phases.map(([phase, color], i) => `<div class="h5-pair-element" style="--phase-color:${color}">
          <b>${phase}</b><span>${natalShares[i]}%</span><span class="h5-pair-track" aria-hidden="true"><i style="--share:${natalShares[i]}%"></i></span>
          <span class="h5-pair-track" aria-hidden="true"><i id="pair-bar-${i}"></i></span><span id="pair-value-${i}"></span>
        </div>`).join('')}</div>
        <div class="h5-pair-compare-legend"><span>${escapeHtml(selfChart.input.name)}</span><span id="pair-compare-name"></span></div>` : `<div class="h5-pair-element-layout">
        <div>
          <ul class="h5-pair-element-list" aria-label="双方五行占比">
            ${phases.map(([phase, color], i) => `<li class="h5-pair-element" style="--phase-color:${color}">
              <b>${phase}</b><span class="h5-pair-track" aria-hidden="true"><i style="--share:${natalShares[i]}%"></i></span>
              <span class="h5-pair-track" aria-hidden="true"><i id="pair-bar-${i}"></i></span><span id="pair-value-${i}"></span>
            </li>`).join('')}
          </ul>
          <p class="h5-pair-scale">占比 · 满格 40%</p>
          <div class="h5-pair-compare-legend"><span>${escapeHtml(selfChart.input.name)}</span><span>${escapeHtml(partnerChart.input.name)}</span></div>
        </div>
        <div class="h5-pair-balance"><span aria-hidden="true">✦</span><strong>五行互补</strong><p id="pair-balance-note"></p></div>
      </div>`}
    </section>
    <div class="h5-pair-insights">
      <section class="h5-pair-card"><h3><i aria-hidden="true">✦</i><span id="pair-adv-title">关系优势 · 性格互补</span></h3><span class="h5-pair-tag" id="ins-adv-tag"></span><p id="ins-adv-body"></p></section>
      <section class="h5-pair-card h5-pair-tension"><h3><i aria-hidden="true">!</i>潜在冲突</h3><span class="h5-pair-tag" id="ins-con-tag"></span><p id="ins-con-body"></p></section>
    </div>
    <section id="compat-trend" class="h5-pair-card h5-pair-trend">
      <div class="h5-pair-card-title"><h3>运势走势</h3><span>近十二月</span></div>
      <div class="h5-pair-switch" role="group" aria-label="趋势维度">${dimensions.map((d, i) => `<button type="button" data-pair-dim="${i}"><span>${d}</span></button>`).join('')}</div>
      <svg id="h5-pair-chart" class="h5-pair-chart" viewBox="0 0 400 154" aria-hidden="true"></svg>
      <div class="h5-pair-chart-detail">
        <select id="h5-pair-month" data-select-compact aria-label="查看月份">${bars.map((_, i) => `<option value="${i}">${i + 1}月</option>`).join('')}</select>
        <div id="h5-pair-month-note" aria-live="polite"></div>
      </div>
    </section>`)

  const get = <T extends Element = HTMLElement>(id: string) => root.querySelector<T>(`#${key(id)}`)!
  let person = 0, mode = 0, dim = 0, month = new Date().getMonth()
  let custom: PairBirth | undefined
  // 关键控件缺失时不要直接抛错：宁可少一个编辑按钮，也不要把整页打成错误页
  const toggle = root.querySelector<HTMLButtonElement>(`#${key('btn-toggle-p2')}`)
  toggle?.setAttribute('aria-controls', 'pair-entry-dialog')
  const note = root.querySelector<HTMLElement>('.h5-pair-custom-note')!
  const image = get<HTMLImageElement>('h5-pair-image')
  const monthControl = get<HTMLSelectElement>('h5-pair-month')
  monthControl.value = String(month)
  root.querySelectorAll('img').forEach(img => {
    img.addEventListener('error', () => { img.hidden = true })
    img.addEventListener('load', () => { img.hidden = false })
    if (img.getAttribute('src') && img.complete && !img.naturalWidth) img.hidden = true
  })

  function renderChart() {
    // 两条线是真实流月按当前维度算出来的分析分（不再用固定曲线 + 维度偏移造假差异）
    const dimName = dimensions[dim] as FortuneDim
    const a = seriesOf(selfChart, monthsA, dimName)
    const b = seriesOf(partnerChart, monthsB, dimName)
    const points = (values: number[]) => values.map((v, i) => [20 + i * (360 / 11), 131 - v * 1.25])
    const aPts = points(a), bPts = points(b)
    const [x] = aPts[month]
    const svg = get<SVGSVGElement>('h5-pair-chart')
    svg.innerHTML = namespace(`<defs><linearGradient id="pair-graph-fill" x2="0" y2="1"><stop stop-color="#e6bd73" stop-opacity=".3"/><stop offset="1" stop-color="#e6bd73" stop-opacity="0"/></linearGradient>
      <linearGradient id="pair-graph-bars" x2="0" y2="1"><stop stop-color="#e7c37f"/><stop offset="1" stop-color="#508f9d"/></linearGradient></defs>
      <path d="M4 18H396 M4 43H396 M4 68H396 M4 93H396 M4 128H396" stroke="#526071" stroke-opacity=".55" fill="none"/>
      <path d="${curve(bPts)} L380 128H20Z" fill="url(#pair-graph-fill)"/>
      ${bars.map((v, i) => `<rect x="${aPts[i][0] - 6}" y="${128 - (v + dim * 2) * .5}" width="12" height="${(v + dim * 2) * .5}" rx="2" fill="url(#pair-graph-bars)" opacity="${i === month ? 1 : .75}"/>`).join('')}
      <path d="M${x} 15V129" stroke="#efd29c" stroke-opacity=".45" stroke-dasharray="3 4"/>
      ${[[aPts, '#7dc8e1'], [bPts, '#f1ca83']].map(([p, tint]) => `<path d="${curve(p as number[][])}" fill="none" stroke="${tint}" stroke-width="1.7" vector-effect="non-scaling-stroke"/>${(p as number[][]).map(([px, py], i) => `<circle cx="${px}" cy="${py}" r="${i === month ? 4.6 : 3}" fill="${tint}" ${i === month ? 'stroke="#fff2c3" stroke-width="1.25"' : ''}/>`).join('')}`).join('')}
      ${bars.map((_, i) => `<text x="${aPts[i][0]}" y="147" text-anchor="middle" font-size="13" fill="${i === month ? '#f1ca83' : '#b9c6d5'}">${i + 1}月</text>`).join('')}`)
    get('h5-pair-month-note').textContent = `${selfChart.input.name} ${a[month]} · ${partnerChart.input.name} ${b[month]}`
    root.querySelectorAll<HTMLButtonElement>('[data-pair-dim]').forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === dim)))
  }
  function render() {
    const p = people[person]
    const name = custom?.name || p.name
    get('p2-name').textContent = name
    get('p2-daymaster').textContent = custom ? '自定义对象' : p.dm
    if (custom) get('p2-pillars').textContent = describeBirth(custom)
    else get('p2-pillars').innerHTML = pairPillars(p.pillars)
    get('p2-favorable').textContent = custom ? custom.place || '出生地未填写' : p.favor
    get('h5-pair-fallback').textContent = Array.from(name)[0]
    const src = !custom && p.image ? asset(p.image) : ''
    if (src) {
      if (src !== image.getAttribute('src')) image.src = src
    } else {
      image.hidden = true
      image.removeAttribute('src')
    }
    note.hidden = !custom
    root.querySelectorAll<HTMLElement>('.h5-pair-elements, .h5-pair-insights, .h5-pair-trend, .h5-pair-advice')
      .forEach(section => { section.hidden = Boolean(custom) })
    get('compat-score-pill').textContent = custom ? '自定义资料 · 未评分' : `${p.verdict} · ${p.score + modes[mode].score}分`
    root.querySelectorAll<HTMLButtonElement>('[data-pair-mode]').forEach((b, i) => b.setAttribute('aria-pressed', String(i === mode)))
    root.querySelectorAll<HTMLButtonElement>('[data-pair-person]').forEach((b, i) => b.setAttribute('aria-pressed', String(!custom && i === person)))
    toggle?.toggleAttribute('data-customized', Boolean(custom))
    // 始终是「编辑」入口：图标用铅笔，不改文案长度（和改人名的 ✎ 一致）
    const toggleIcon = toggle?.querySelector('span'); if (toggleIcon) toggleIcon.textContent = '✎'
    toggle?.setAttribute('aria-label', custom ? '编辑对方资料' : '填写对方资料')
    if (toggle) toggle.title = custom ? '编辑对方资料' : '填写对方资料'
    const orbit = root.querySelector<HTMLElement>('.h5-pair-middle')!
    orbit.classList.remove('is-connecting')
    void orbit.offsetWidth
    orbit.classList.add('is-connecting')
    if (custom) return
    get('synergy-pct').textContent = `互补 ${p.synergy}%`
    if (classic) get('pair-compare-name').textContent = name
    else get('pair-balance-note').textContent = p.balance[mode]
    get('pair-adv-title').textContent = mode === 0 ? '关系优势 · 性格互补' : `关系优势 · ${modes[mode].focus}`
    get('ins-adv-tag').textContent = p.tags[0]
    get('ins-con-tag').textContent = p.tags[1]
    get('ins-adv-body').textContent = p.positive[mode]
    // 冲突正文只放正文：标签（申巳刑）已经在上面那枚 tag 里，别再重复一遍
    get('ins-con-body').textContent = p.advice[mode]
    const values = p.mix
    values.forEach((value, i) => {
      get(`pair-bar-${i}`).style.setProperty('--share', `${value}%`)
      get(`pair-value-${i}`).textContent = `${value}%`
    })
    renderChart()
  }
  root.querySelectorAll<HTMLButtonElement>('[data-pair-mode]').forEach((btn, i) => btn.addEventListener('click', () => { mode = i; render() }))
  root.querySelectorAll<HTMLButtonElement>('[data-pair-person]').forEach((btn, i) => btn.addEventListener('click', () => { person = i; custom = undefined; render() }))
  root.querySelectorAll<HTMLButtonElement>('[data-pair-dim]').forEach((btn, i) => btn.addEventListener('click', () => { dim = i; renderChart() }))
  monthControl.addEventListener('change', () => { month = Number(monthControl.value); renderChart() })
  toggle?.addEventListener('click', () => {
    const partnerInfo = loadProfile().partner
    const pad2 = (n: number) => String(n).padStart(2, '0')
    const currentEntry: PairBirth = {
      name: partnerInfo.name,
      gender: partnerInfo.gender === 'female' ? '女' : '男',
      calendar: partnerInfo.mode === 'lunar' ? '农历' : '公历',
      date: `${partnerInfo.year}-${pad2(partnerInfo.month)}-${pad2(partnerInfo.day)}`,
      leap: Boolean(partnerInfo.isLeapMonth),
      time: `${pad2(partnerInfo.hour)}:${pad2(partnerInfo.minute)}`,
      place: '',
    }
    openPairEntryDialog(currentEntry, entry => {
    // 录入的对方资料直接落成档案 → 重载后按真盘重算合盘（而不是只显示「未评分」）
    const birthDate = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(entry.date.trim())
    const clock = /^(\d{1,2}):(\d{1,2})$/.exec(entry.time.trim())
    if (birthDate) {
      const matched = matchCity(entry.place)
      const previous = loadProfile().partner
      saveProfile({
        partner: {
          name: entry.name.trim() || '对方',
          gender: entry.gender === '女' ? 'female' : 'male',
          mode: entry.calendar === '农历' ? 'lunar' : 'solar',
          year: Number(birthDate[1]),
          month: Number(birthDate[2]),
          day: Number(birthDate[3]),
          hour: clock ? Number(clock[1]) : 12,
          minute: clock ? Number(clock[2]) : 0,
          isLeapMonth: Boolean(entry.leap),
          longitude: matched ? Number(matched.value) : previous.longitude ?? 116.4,
          trueSolar: previous.trueSolar ?? true,
          deductDst: previous.deductDst ?? true,
          zone: matched?.zone === 'Asia/Taipei' ? 'Asia/Taipei' : previous.zone ?? 'Asia/Shanghai',
          ziRule: previous.ziRule ?? 'late',
        },
      })
      window.setTimeout(() => window.location.reload(), 90)
      return
    }
  })
  })
  render()
  return { panel: root, conflict: get('ins-con-body'), trend: get('compat-trend') }
}

export function installCompat(root: HTMLElement) {
  root.classList.add('h5-compat')
  root.innerHTML = `<div class="h5-pair-view-tabs" role="tablist" aria-label="双人合盘页面">
    <button type="button" role="tab" aria-controls="pair-view-classic" aria-selected="true">八字合盘</button>
    <button type="button" role="tab" aria-controls="pair-view-yuanfen" aria-selected="false">缘分合参</button>
  </div>
  <div id="pair-view-classic" class="h5-pair-view is-classic"></div>
  <div id="pair-view-yuanfen" class="h5-pair-view is-yuanfen" hidden></div>`
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('.h5-pair-view-tabs [role="tab"]')]
  const views = tabs.map((tab, index) => installPairView(root.querySelector<HTMLElement>(`#${tab.getAttribute('aria-controls')}`)!, index === 0))
  tabs.forEach((tab, index) => tab.addEventListener('click', () => {
    tabs.forEach((other, i) => { other.setAttribute('aria-selected', String(index === i)); views[i].panel.hidden = index !== i })
  }))
  return { tabs, views }
}
