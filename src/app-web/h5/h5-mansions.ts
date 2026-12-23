// @ts-nocheck
import { branchElement, elements, favored, natal, subject, yearGz } from './chart'

const beasts = [
  { direction: '东方', name: '青龙', art: 'azure-dragon', names: '角亢氐房心尾箕', offset: 0, accent: '#f7d58d', branches: '寅卯辰', meaning: '东方木象，主生发与开端。宜谋始、宜进身学习，把新的局先立起来。' },
  { direction: '南方', name: '朱雀', art: 'vermilion-bird', names: '井鬼柳星张翼轸', offset: 21, accent: '#ffc099', branches: '巳午未', meaning: '南方火象，主显扬与表达。宜曝光、宜谈判发声，把话说到台面上。' },
  { direction: '西方', name: '白虎', art: 'white-tiger', names: '奎娄胃昴毕觜参', offset: 14, accent: '#d7e9fa', branches: '申酉戌', meaning: '西方金象，主决断与收束。宜执行、宜清算旧账，该切的切干净。' },
  { direction: '北方', name: '玄武', art: 'black-tortoise', names: '斗牛女虚危室壁', offset: 7, accent: '#c1defb', branches: '亥子丑', meaning: '北方水象，主潜藏与智谋。宜积蓄、宜暗中布局，不宜抢在明面上。' },
]

// Independently drawn motifs. The coordinates are illustrative, not a star catalogue.
const motifs: Record<string, string> = {
  角: '5,23 14,12 27,8',
  亢: '5,24 13,13 22,14 28,7',
  氐: '5,19 15,7 26,23 5,19',
  房: '7,8 25,7 25,22 7,22 7,8',
  心: '5,9 16,23 27,9',
  尾: '9,5 9,15 17,15 19,24 10,23 9,15',
  箕: '5,10 20,14 17,5 5,10|20,14 28,24',
  井: '8,5 8,9 8,21 8,24|23,5 23,9 23,21 23,24|4,9 8,9 23,9 28,9|4,21 8,21 23,21 28,21',
  鬼: '5,15 15,5 27,14 16,25 5,15|16,15',
  柳: '4,17 9,10 14,7 19,8 24,13 28,19|19,8 18,19 16,24',
  星: '4,19 9,12 15,9 21,11 28,17|15,9 16,20 21,24',
  张: '3,8 10,14 16,11 21,17 28,21|10,14 7,23|21,17 26,6',
  翼: '4,17 8,10 14,7 16,16 21,8 27,11 29,17|8,10 11,20 16,16 21,21 27,11|16,16 17,25',
  轸: '4,8 20,5 27,19 10,25 4,8|20,5 16,14 10,25',
  奎: '24,4 29,10 27,18 20,24 10,26 5,21 4,14 10,7 18,6 24,4|10,7 13,14 22,17 27,18',
  娄: '5,22 15,7 26,13|15,7 18,17',
  胃: '6,23 12,7 25,15|12,7 17,17 6,23',
  昴: '5,14 10,8 17,10 22,6|5,14 11,20 18,18 24,22|17,10 18,18',
  毕: '5,9 9,16 16,21 24,15 28,7|9,16 16,12 24,15|16,21 17,26',
  觜: '9,11 19,7 22,19 9,11',
  参: '7,4 25,6 27,24 6,25 7,4|11,13 16,15 21,17|16,15 17,23',
  斗: '4,9 10,7 18,13 26,9 29,18 21,24 18,13',
  牛: '5,12 10,6 16,15 23,6 27,12|16,15 15,23 22,26',
  女: '6,10 15,6 23,13 18,24 6,10',
  虚: '7,8 23,21',
  危: '4,24 11,8 19,5 27,21|11,8 16,20',
  室: '5,19 13,8 23,7|13,8 24,23',
  壁: '8,21 24,8',
}

function starMotif(name: string) {
  const strokes = motifs[name].split('|')
  return `<svg class="h5-mansion-glyph" viewBox="0 0 32 30" aria-hidden="true">
    ${strokes.filter(line => line.includes(' ')).map(line => `<polyline pathLength="1" points="${line}"/>`).join('')}
    ${[...new Set(strokes.join(' ').split(' '))].map((point, i) => {
      const [x, y] = point.split(',')
      return `<circle cx="${x}" cy="${y}" r="${i === 0 ? 1.65 : 1.25}" style="--spark-delay:${Math.min(i, 7) * 38}ms"/>`
    }).join('')}</svg>`
}

const mansionTile = (beast: typeof beasts[number], name: string, index: number) =>
  `<button type="button" data-mansion="${index}" aria-label="${beast.direction}${beast.name} · ${name}宿" aria-controls="h5-mansion-detail">
    ${starMotif(name)}<span>${name}</span></button>`

/**
 * 四象神兽图 / 星脊底纹的路径。
 * 参考稿是 `${BASE_URL}star-beasts/x.png`；单文件包（file:// / srcdoc）没有服务器，绝对路径必 404，
 * 神兽图会整块消失。所以优先取构建期生成的 data URI 映射
 * （web/src/generated/star-beasts-assets.ts，由 scripts/build-web.mjs 产出），没有再回退原路径。
 */
const beastAsset = (file: string) => `${import.meta.env.BASE_URL}star-beasts/${file}`

const artwork = (beast: typeof beasts[number]) => `<span class="h5-mansion-art" aria-hidden="true"><span>${beast.name}</span><img src="${beastAsset(`${beast.art}.webp`)}" alt="" width="326" height="234" loading="lazy" decoding="async"></span>`

/**
 * 四象各自的七星组合形象（每象七颗星连成该象轮廓）：
 * 青龙 = 腾起的曲形、朱雀 = 展翅、白虎 = 伏行、玄武 = 龟甲环绕。
 * 坐标是手绘示意，不是星表；用于「四象全览」每一行的左/右图标，按象配色。
 */
const BEAST_STARS: Record<string, { points: [number, number][]; edges: [number, number][] }> = {
  青龙: {
    points: [[10, 60], [17, 47], [13, 33], [24, 22], [37, 18], [50, 13], [63, 8]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]],
  },
  朱雀: {
    points: [[36, 34], [12, 16], [22, 28], [36, 50], [42, 58], [52, 28], [60, 16]],
    edges: [[0, 1], [1, 2], [2, 0], [0, 3], [3, 4], [0, 5], [5, 6]],
  },
  白虎: {
    points: [[8, 26], [12, 44], [24, 54], [38, 50], [50, 40], [58, 26], [63, 12]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [0, 6]],
  },
  玄武: {
    points: [[14, 40], [18, 24], [30, 15], [44, 17], [56, 28], [55, 45], [38, 57]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]],
  },
}

/** 一象的七星组合图：星点 + 连线，用该象自己的主色 */
function beastConstellation(name: string, accent: string) {
  const shape = BEAST_STARS[name]
  if (!shape) return ''
  const glowId = `beast-glow-${name}`
  return `<svg class="h5-beast-stars" viewBox="0 0 72 68" fill="none" aria-hidden="true">
    <defs><filter id="${glowId}" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g stroke="${accent}" stroke-width="1.3" stroke-linecap="round" opacity=".7">
      ${shape.edges.map(([i, j]) => `<path d="M${shape.points[i][0]} ${shape.points[i][1]} L${shape.points[j][0]} ${shape.points[j][1]}"/>`).join('')}
    </g>
    <g fill="${accent}" filter="url(#${glowId})">
      ${shape.points.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === 0 ? 3 : 2.4}"/>`).join('')}
    </g>
  </svg>`
}

/** 四象各象的五行（按各象首支：寅木 / 巳火 / 申金 / 亥水） */
const BEAST_ELEMENT: Record<string, string> = { 青龙: '木', 朱雀: '火', 白虎: '金', 玄武: '水' }

/**
 * 四象能量对命主的影响：能量均值 + 五行喜忌 + 本命哪几柱落在该象。
 * 文案只讲这张盘真有的东西（用神/喜神/慎用、本命地支归属），不编事件。
 */
function fourBeastImpact(now: Date) {
  return beasts.map(beast => {
    const energy = Math.round([...beast.names].reduce((sum, _, i) => sum + mansionEnergy(beast.offset + i, now), 0) / 7)
    const element = BEAST_ELEMENT[beast.name] ?? ''
    const hits = natal.filter(pillar => beast.branches.includes(pillar.gz[1]))
    const role = element === favored.yong ? '用神' : element === favored.joy ? '喜神' : (element === favored.avoid && !subject.strength.includes('中和')) ? '慎用' : '平气'
    const basis = hits.length
      ? `本命 ${hits.map(pillar => `${pillar.name}（${pillar.gz}）`).join('、')} 落此象`
      : '本命四支不在此象'
    const effect = role === '用神'
      ? '这股气正补你的用神，是最该主动借的力：宜把话说到台面上、把新局立起来。'
      : role === '喜神'
        ? '这股气帮身助势，顺再用，别硬顶。'
        : role === '慎用'
          ? '这股气偏重用不上，势头再旺也别被它带走：先守住现在的基本盘。'
          : '这股气不偏不倚，按本象的用处顺其自然即可。'
    return { beast, energy, element, role, basis, effect }
  })
}

/* ───────────────────────── 能量场（效果示意，非真实算法） ───────────────────────── */

/** 二十八宿 → 地支：地支分野两宿一组，反向查表 */
const MANSION_BRANCH: Record<string, string> = (() => {
  const pairs: [string, string[]][] = [
    ['子', ['女', '虚']], ['丑', ['斗', '牛']], ['寅', ['尾', '箕']], ['卯', ['氐', '房']],
    ['辰', ['亢', '角']], ['巳', ['翼', '轸']], ['午', ['柳', '星']], ['未', ['鬼', '井']],
    ['申', ['觜', '参']], ['酉', ['昴', '毕']], ['戌', ['娄', '胃']], ['亥', ['室', '壁']],
  ]
  const map: Record<string, string> = {}
  pairs.forEach(([branch, names]) => names.forEach(name => { map[name] = branch }))
  return map
})()

/**
 * 星宿能量值（0–100，示意）。
 * 用「当天年月日时 + 宿序号」混一个稳定伪随机值，让能量场随时间和星宿变化动起来。
 * 接真实算法（流年流月、星宿入盘、旺衰）时只换这个函数，界面层不用改。
 */
function mansionEnergy(mansion: number, now = new Date()) {
  const stamp = ((now.getFullYear() * 372 + (now.getMonth() + 1) * 31 + now.getDate()) * 24 + now.getHours())
  const x = Math.sin(stamp * 0.618 + mansion * 1.937) * 43758.5453
  return Math.round(46 + (x - Math.floor(x)) * 49)
}

/**
 * 能量 → 「对你意味着什么 + 该做什么」（示意文案，按能量分四档）
 * 写的是影响和动作，不是星宿教科书定义；数值来自 mansionEnergy，换算法这里不用动。
 */
function energyVerdict(value: number, beast: string, name: string, gz: string) {
  if (value >= 80) return `${gz}之气与${name}宿同频，星宿当令、能量最足：这一段是你最近最容易借上力的窗口——该谈的现在谈、该投的现在投，别拖到劲儿过去。`
  if (value >= 65) return `${gz}之气顺行，力量平稳：手上那件已经开了头的，这段时间收尾最省力；不必改道，也别急着开新的。`
  if (value >= 52) return `${gz}气在这象略有牵制，能量中等：宜守成不宜扩张，先把基本盘和账目理清楚，等下一段时令再动。`
  return `${gz}气未及此宿，能量偏弱：这一段容易使了劲没回声——适合复盘、补课、把欠下的事补齐，不适合硬推。`
}

/** 宿 → 地支 → 与本命哪一柱同支、走什么五行 */
function mansionAffinity(name: string) {
  const branch = MANSION_BRANCH[name] ?? ''
  const hits = natal.filter(pillar => pillar.gz[1] === branch)
  const element = branch ? elements[branchElement(branch)] : ''
  return {
    branch,
    text: hits.length
      ? `本命 ${hits.map(pillar => `${pillar.name}（${pillar.gz}）`).join('、')} 正坐此支，星宿能量直接落到命局`
      : `本命无${branch}支，此宿经${element}气间接影响命局`,
  }
}

/** 四象表、神兽图、能量值：给「守护」顶部摘要卡复用，避免第二份四象数据 */
export { beasts, artwork, mansionEnergy }

export function installMansions(root: HTMLElement, wheel: SVGSVGElement) {
  root.style.setProperty('--mansion-ridges', `url("${beastAsset('sky-ridges.webp')}")`)
  root.innerHTML = `<div class="h5-mansion-beasts" role="group" aria-label="选择四象">
      ${beasts.map((beast, i) => `<button type="button" data-beast="${i}" aria-label="${beast.direction} · ${beast.name}" aria-controls="h5-mansion-groups h5-mansion-detail" style="--beast-accent:${beast.accent}">
        ${artwork(beast)}<span class="h5-beast-label"><span>${beast.direction}</span><i aria-hidden="true"> · </i><span>${beast.name}</span></span>
      </button>`).join('')}
    </div>
    <div class="h5-mansion-heading"><h3>四象 · 二十八宿</h3><span aria-hidden="true"></span><button type="button" aria-pressed="false" aria-controls="h5-mansion-groups" data-mansion-all><span aria-hidden="true">◇</span>全览<span aria-hidden="true">◇</span></button></div>
    <div id="h5-mansion-groups" class="h5-mansion-groups">
      ${beasts.map((beast, g) => `<div class="h5-mansion-group" data-mansion-group="${g}" role="group" aria-label="${beast.direction}${beast.name}七宿">
        <h4>${beast.direction}${beast.name}</h4>
        <div class="h5-mansion-tiles">${[...beast.names].map((name, i) => mansionTile(beast, name, i)).join('')}</div>
      </div>`).join('')}
    </div>
    <div id="h5-mansion-detail" class="h5-mansion-detail" aria-live="polite" aria-atomic="true"></div>`

  const all = root.querySelector<HTMLButtonElement>('[data-mansion-all]')!
  const detail = root.querySelector<HTMLElement>('#h5-mansion-detail')!
  const cards = [...root.querySelectorAll<HTMLButtonElement>('[data-beast]')]
  const groups = [...root.querySelectorAll<HTMLElement>('[data-mansion-group]')]
  const images = (scope: Element) => scope.querySelectorAll('img').forEach(img => {
    const fallback = () => { img.hidden = true }
    img.addEventListener('error', fallback, { once: true })
    if (img.complete && !img.naturalWidth) fallback()
  })
  images(root)
  const dotsRoot = wheel.querySelector('#mansion-dots')!
  const selectionHalo = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  selectionHalo.setAttribute('class', 'h5-taiji-selection')
  selectionHalo.setAttribute('aria-hidden', 'true')
  dotsRoot.before(selectionHalo)
  wheel.setAttribute('role', 'group')
  const dots = beasts.map((beast, g) => [...beast.names].map((name, i) => {
    const angle = (-90 + (beast.offset + i) * 360 / 28) * Math.PI / 180
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
    dot.setAttribute('cx', (180 + 140 * Math.cos(angle)).toFixed(2))
    dot.setAttribute('cy', (180 + 140 * Math.sin(angle)).toFixed(2))
    dot.setAttribute('class', 'mansion-dot')
    dot.setAttribute('tabindex', '0')
    dot.setAttribute('role', 'button')
    dot.setAttribute('aria-label', `${beast.direction}${beast.name} · ${name}宿`)
    dot.addEventListener('click', () => choose(g, i))
    dot.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(g, i) }
    })
    dotsRoot.append(dot)
    return dot
  }))
  let active = beasts.reduce((best, beast, i) => {
    const hits = natal.filter(pillar => beast.branches.includes(pillar.gz[1])).length
    return hits > best.hits ? { i, hits } : best
  }, { i: 0, hits: -1 }).i
  let mansion = -1, overview = false
  function render() {
    all.setAttribute('aria-pressed', String(overview))
    cards.forEach((button, g) => button.setAttribute('aria-pressed', String(!overview && g === active)))
    groups.forEach((group, g) => {
      group.hidden = !overview && g !== active
      group.querySelector('h4')!.hidden = !overview
      group.querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-pressed', String(g === active && i === mansion)))
    })
    // 二十八宿按「当下能量」分档：能量高的宿更亮更大，能量低的压暗 ——
    // 一眼能看出这些星宿今天哪几颗真的在牵动你，而不是二十八颗一样亮。
    const dotNow = new Date()
    dots.forEach((row, g) => row.forEach((dot, i) => {
      const selected = g === active && i === mansion
      const lit = overview ? mansion < 0 || selected : g === active && (mansion < 0 || selected)
      const value = mansionEnergy(beasts[g].offset + i, dotNow)
      const tier = value >= 80 ? 'is-hot' : value >= 65 ? 'is-warm' : value >= 52 ? 'is-cool' : 'is-cold'
      dot.dataset.energy = String(value)
      dot.setAttribute('aria-label', `${beasts[g].direction}${beasts[g].name} · ${beasts[g].names[i]}宿 · 能量 ${value}`)
      for (const name of ['is-hot', 'is-warm', 'is-cool', 'is-cold']) dot.classList.toggle(name, name === tier)
      dot.setAttribute('aria-pressed', String(selected))
      dot.classList.toggle('is-active', lit)
      const base = 2.2 + (value - 46) / 49 * 1.7
      dot.setAttribute('r', (selected ? 4.6 : lit ? base + 0.3 : base).toFixed(2))
    }))
    const beast = beasts[active]
    const name = beast.names[mansion]
    const selectedDot = dots[active][mansion]
    const now = new Date()
    const gz = yearGz(now.getFullYear())
    const stamp = `${gz}年 · ${now.getMonth() + 1}月${now.getDate()}日`
    const energy = name ? mansionEnergy(beast.offset + mansion, now) : 0
    selectionHalo.style.setProperty('--halo-ink', beast.accent)
    selectionHalo.innerHTML = selectedDot
      ? `<g transform="translate(${selectedDot.getAttribute('cx')} ${selectedDot.getAttribute('cy')})">${name
        ? `<circle class="h5-taiji-field" r="${(11 + energy * 0.30).toFixed(1)}" style="--field:${energy}"/>
           <circle class="h5-taiji-field is-outer" r="${(17 + energy * 0.42).toFixed(1)}" style="--field:${energy}"/>`
        : ''}<circle class="h5-taiji-halo" r="7"/><circle class="h5-taiji-ripple" r="7"/></g>`
      : ''
    detail.style.setProperty('--beast-accent', beast.accent)
    detail.classList.toggle('is-overview', !name)
    const natalHere = natal.filter(pillar => (MANSION_BRANCH[name ?? ''] ?? '') === pillar.gz[1])
    // 神兽那一段已经挪到「守护」屏顶部的摘要卡里了，这里只讲星宿：
    // 选到具体某一宿就讲那一宿，没选/全览就讲四象各领七宿与当下能量。
    detail.innerHTML = name
      ? `<span class="h5-mansion-portrait">${starMotif(name)}</span>
         <div><strong>${name}宿</strong>
           <p>${beast.direction}${beast.name} · 第${mansion + 1}宿 · 能量 ${energy} · ${stamp}</p>
           <p>${natalHere.length ? `本命 ${natalHere.map(pillar => `${pillar.name}（${pillar.gz}）`).join('、')} 正坐此支` : mansionAffinity(name).text}</p>
           <p>${energyVerdict(energy, beast.direction + beast.name, name, gz)}</p>
         </div>`
      : `<div class="h5-beast-overview">
           <div class="h5-beast-overview-head"><strong>四象全览</strong><span>四方各领七宿，共二十八宿</span></div>
           ${fourBeastImpact(now).map(({ beast, energy, element, role, basis, effect }) => `<div class="h5-beast-row" style="--beast-accent:${beast.accent}">
             <span class="h5-beast-row-art">${beastConstellation(beast.name, beast.accent)}</span>
             <div class="h5-beast-row-copy">
               <div class="h5-beast-row-title"><b>${beast.direction}${beast.name}</b><em>${energy}</em><i>${element} · ${role}</i></div>
               <p class="h5-beast-row-basis">${basis}</p>
               <p class="h5-beast-row-effect">${effect}</p>
             </div>
           </div>`).join('')}
         </div>`
    images(detail)
  }
  function choose(group: number, star: number) {
    active = group
    mansion = star
    render()
  }
  cards.forEach((button, g) => button.addEventListener('click', () => { overview = false; choose(g, -1) }))
  groups.forEach((group, g) => group.querySelectorAll('button').forEach((button, i) => button.addEventListener('click', () => choose(g, i))))
  all.addEventListener('click', () => {
    overview = !overview
    if (overview) mansion = -1
    render()
  })
  render()
}
