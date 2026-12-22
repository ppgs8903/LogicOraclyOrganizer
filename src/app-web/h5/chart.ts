// @ts-nocheck
/**
 * @file web/src/h5/chart.ts — 命盘的「共享数据容器」
 * @module web/h5
 * @why 五屏的几十个模块都从这里读 natal / energy / cycles。真排盘接进来时不能改这些读取方，
 *      所以这里的导出是「容器」：默认值是出厂示例，启动时 applyChart() 把真实命盘灌进来，
 *      数组原地替换（in place），ES module 的活绑定天然让所有读取方看到新值。
 *      真正的算法在 @/lib/bazi.ts，本文件只负责装与查。
 * @deps @/lib/bazi 的 Chart 类型（只在类型层）
 * @used-by 几乎所有 h5 模块：h5-orbit / h5-mansions / h5-energy / h5.ts / report / compat / trend
 */
export const stems = '甲乙丙丁戊己庚辛壬癸'
export const branches = '子丑寅卯辰巳午未申酉戌亥'
export const elements = ['木', '火', '土', '金', '水']
export const colors = ['#83d9b2', '#f19681', '#e7bf7e', '#d3d9e5', '#82bbeb']
export const stemElement = (s: string) => Math.floor(stems.indexOf(s) / 2)
export const branchElement = (s: string) => [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4][branches.indexOf(s)]

/** 一柱的形状（applyChart 会把真实排盘结果填进来） */
export type NatalPillar = {
  name: string
  gz: string
  gan: string
  zhi: string
  god: string
  hidden: string
  hiddenGods: string[]
  hiddenText: string
  nayin: string
  dishi: string
  shensha: string[]
}

/** 四柱：空占位，bootChart() → applyChart() 在首帧渲染前灌入真实排盘 */
export const natal: NatalPillar[] = []

/** 一步大运的形状，applyChart 后填真实值 */
export type CycleItem = { gz: string; ganGod: string; start: number; end: number; startAge: number; score: number; current: boolean }

/** 大运：空占位，applyChart 后是真实起运与打分 */
export const cycles: CycleItem[] = []

/** 流年的形状，applyChart 后填真实值 */
export type LiuNianItem = { year: number; gz: string; age: number; score: number; ganGod: string }

/** 流年：当前大运下的十年 */
export const liunian: LiuNianItem[] = []

/** 流月的形状，applyChart 后填真实值 */
export type LiuYueItem = { month: number; gz: string; score: number; ganGod: string }

/** 当年的十二流月（节气月，index 0 = 寅月/正月），applyChart 后填真实值 */
export const liuyue: LiuYueItem[] = []

/** 每一步大运下的十个流年（与 cycles 同序），applyChart 后填真实值 */
export const cycleYears: { year: number; gz: string }[][] = []

/** 胎元 / 命宫 / 身宫 / 旬空，applyChart 后填真实值 */
export const palaces = { taiyuan: '', minggong: '', shengong: '', kongwang: '' }
export const yearGz = (year: number) => stems[((year - 1984) % 10 + 10) % 10] + branches[((year - 1984) % 12 + 12) % 12]

/** 五行占比：空占位，applyChart 后是真实占比 */
export const energy = elements.map((name, i) => ({ name, color: colors[i], value: 0 }))

/** 喜用神：空占位，applyChart 后是真实喜用 */
export const favored = { yong: '', joy: '', avoid: '', reason: '', basis: '扶抑' as '扶抑' | '调候', climate: '' }

/** 命主：空占位，applyChart 后是真实值 */
export const subject = {
  name: '',
  gender: 'male',
  dayMaster: '',
  strength: '',
  lunarText: '',
  solarText: '',
  trueSolarText: '',
  solarOffset: 0,
  xiu: '',
  /** 起运：X 岁 Y 个月 */
  qiyunText: '',
  /** 同类占比，给「身强弱」的百分比用 */
  strengthRatio: 0,
  /** 得令/得地/得助 四因总分（0-94），越高中气越足 */
  strengthScore: 0,
  /** 出生地经度，页头/太阳行显示用 */
  longitude: 116.4,
}

/**
 * 把一份排好的命盘灌进上面这些容器（原地替换，保持引用不变）。
 *
 * @param chart @/lib/bazi 的 computeChart 结果
 * @side-effects 改本模块导出的数组与对象；已渲染的 DOM 不会自动更新，需要在渲染前调用
 */
export function applyChart(chart) {
  natal.splice(0, natal.length, ...chart.pillars.map(pillar => ({
    name: pillar.name,
    gz: pillar.gz,
    gan: pillar.gan,
    zhi: pillar.zhi,
    god: pillar.god,
    hidden: pillar.hidden,
    hiddenGods: pillar.hiddenGods,
    hiddenText: pillar.hiddenText,
    nayin: pillar.nayin,
    dishi: pillar.dishi,
    shensha: pillar.shensha,
  })))
  cycles.splice(0, cycles.length, ...chart.cycles.map(item => ({
    gz: item.gz, ganGod: item.ganGod, start: item.startYear, end: item.endYear, startAge: item.startAge, score: item.score, current: item.current,
  })))
  Object.assign(palaces, chart.palaces)
  cycleYears.splice(0, cycleYears.length, ...chart.cycleYears)
  liunian.splice(0, liunian.length, ...chart.liunian.map(item => ({ year: item.year, gz: item.gz, age: item.age, score: item.score, ganGod: item.ganGod })))
  liuyue.splice(0, liuyue.length, ...(chart.liuyue ?? []).map(item => ({ month: item.month, gz: item.gz, score: item.score, ganGod: item.ganGod })))
  energy.splice(0, energy.length, ...chart.energy.map((item, i) => ({ name: item.name, color: colors[i], value: item.value })))
  Object.assign(favored, chart.favored)
  Object.assign(subject, {
    name: chart.input.name,
    gender: chart.input.gender,
    dayMaster: `${chart.dayMaster.stem}${chart.dayMaster.element}`,
    strength: chart.strength.label,
    lunarText: chart.lunarText,
    solarText: chart.solarText,
    trueSolarText: chart.trueSolarText,
    solarOffset: chart.solarOffset,
    xiu: chart.xiu.name,
    qiyunText: `${chart.qiyun.years} 岁${chart.qiyun.months ? ` ${chart.qiyun.months} 个月` : ''}起运`,
    strengthRatio: chart.strength.ratio,
    strengthScore: chart.strength.score ?? 0,
    longitude: chart.input.longitude ?? 120,
  })
}

type Patterns = [string, string?][]
const patterns: Record<string, Patterns> = {
  六合: [['子丑', '土'], ['寅亥', '木'], ['卯戌', '火'], ['辰酉', '金'], ['巳申', '水'], ['午未', '土']],
  三合: [['申子辰', '水'], ['亥卯未', '木'], ['寅午戌', '火'], ['巳酉丑', '金']],
  三会: [['寅卯辰', '木'], ['巳午未', '火'], ['申酉戌', '金'], ['亥子丑', '水']],
  天干五合: [['甲己', '土'], ['乙庚', '金'], ['丙辛', '水'], ['丁壬', '木'], ['戊癸', '火']],
  冲: ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'].map(p => [p]),
  刑: ['子卯', '寅巳', '巳申', '申寅', '丑戌', '戌未', '未丑', '辰辰', '午午', '酉酉', '亥亥'].map(p => [p]),
  害: ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'].map(p => [p]),
  破: ['子酉', '丑辰', '寅亥', '卯午', '巳申', '未戌'].map(p => [p]),
}
export const dictionary = [
  ['合局结构', '六合、三合、半合（生地／墓库）、三会、天干五合、天合地合'],
  ['地支作用', '冲、刑、害（穿）、破'],
  ['时序结构', '伏吟、反吟、岁运并临、干同支冲、干冲支同'],
  ['墓库动作', '入墓、冲墓、开库、刑墓'],
  ['合的修饰', '争合、妒合、合绊、遥合、隔合、贪合忘克、合化'],
  ['生克与位置', '天干冲克、生、克、泄、耗、比劫、贴身、隔支、拱夹'],
]
const isPair = (p: string, a: string, b: string) => p === a + b || p === b + a
const match = (key: string, a: string, b: string) => patterns[key].find(([p]) => isPair(p, a, b))
export type School = 'strict' | 'broad'
type Point = { name: string; gz: string }
export type Relation = {
  id: string; members: number[]; symbol: string; tone: string; note: string; modifiers: string[];
  relation: { kind: string; pattern: string; target?: string }; effective: { active: boolean; status: string }; weight: number;
}
const symbols: Record<string, [string, string]> = {
  六合: ['合', '#ecc780'], 三合: ['合', '#ecc780'], 半合: ['合', '#ecc780'], 三会: ['会', '#ecc780'],
  天干五合: ['合', '#ecc780'], 天合地合: ['合', '#ecc780'],
  冲: ['冲', '#f18e8e'], 刑: ['刑', '#bf9cef'], 害: ['害', '#e5a683'], 破: ['破', '#87b9ee'],
  伏吟: ['伏', '#a8c0ef'], 反吟: ['反', '#f18e8e'], 岁运并临: ['并', '#a8c0ef'],
  入墓: ['墓', '#c6ae8c'], 冲墓: ['墓', '#c6ae8c'], 开库: ['库', '#c6ae8c'], 刑墓: ['墓', '#c6ae8c'],
}
const generate = (a: number, b: number) => (a + 1) % 5 === b
const control = (a: number, b: number) => (a + 2) % 5 === b

export function evaluate(points: Point[], school: School): Relation[] {
  const result: Relation[] = []
  const month = branchElement(points[1].gz[1])
  const add = (kind: string, members: number[], pattern: string, target?: string, variant?: string) => {
    const group = members.map(i => points[i])
    const [symbol, tone] = symbols[kind] ?? (kind.startsWith('干') ? symbols.冲 : ['克', '#95bce3'])
    const [i, j] = members
    const gap = j === undefined ? 0 : j - i
    const modifiers = gap === 0 ? ['同柱'] : gap === 1 ? ['贴身'] : gap === 2 ? ['隔支'] : ['遥隔']
    if (members.length === 3 && members[2] - i === 2) modifiers.push('拱夹位')
    const [a, b] = group.map(p => stemElement(p.gz[0]))
    if (b !== undefined) modifiers.push(a === b ? '比劫' : generate(a, b) ? '生' : generate(b, a) ? '泄' : control(a, b) ? '克' : '耗')
    if (variant) modifiers.push(variant)
    const weight = Math.max(.45, (j >= 4 || gap < 2 ? 1 : gap === 2 ? .8 : .65) + (modifiers.includes('生') ? .15 : modifiers.includes('泄') || modifiers.includes('耗') ? -.15 : 0))
    let active = true, status = '已生效', note = '结构匹配，按当前规则计入。'
    if (target) {
      const phase = elements.indexOf(target)
      const stemPair = kind === '天干五合'
      const distant = gap > 1 && j < 4 && members.length === 2
      const opposed = group.some(p => points.some(other => match('冲', p.gz[1], other.gz[1])))
      const rooted = points.some(p => stemElement(p.gz[0]) === phase)
      const rivals = stemPair && points.filter(p => p.gz[0] === group[0].gz[0] || p.gz[0] === group[1].gz[0]).length > 2
      if (distant) modifiers.push(gap === 2 ? '隔合' : '遥合')
      if (rivals) modifiers.push('争合', '妒合')
      if (stemPair && (control(a, b) || control(b, a))) modifiers.push('贪合忘克')
      const seasonal = month === phase || generate(month, phase)
      const checked = control(month, phase) && !group.some(p => generate(stemElement(p.gz[0]), phase))
      active = kind !== '半合' && !opposed && (school === 'broad' ? rooted || seasonal : rooted && seasonal && !checked && !distant && !rivals)
      status = active ? `已化${target}` : '未成化'
      note = active ? `通过当前流派的${target}气条件校验。` : kind === '半合'
        ? '只见半合结构，不按完整合局论化。'
        : opposed ? '参与地支见冲，当前规则不判成化。' : `当前流派的${target}气、位置或争合条件未全部满足。`
      if (active) modifiers.push('合化')
      else if (stemPair) modifiers.push('合绊')
    }
    if (kind === '开库' || kind === '入墓' || kind === '天干冲克') {
      active = school === 'broad'
      status = active ? '已生效' : '条件未足'
      note = active ? '宽式规则启用此项条件。' : '严式规则只记录关系，不直接判定生效。'
    }
    result.push({ id: `${kind}-${members.join('-')}-${pattern}`, members, symbol, tone, note, modifiers, weight,
      relation: { kind, pattern, target }, effective: { active, status } })
  }
  points.forEach((p, i) => points.slice(i + 1).forEach((q, offset) => {
    const j = i + offset + 1, ix = [i, j], [a, b] = p.gz, [c, d] = q.gz
    const branchPair = b + d, stemPair = a + c, pair = `${p.gz} · ${q.gz}`
    const stemJoin = match('天干五合', a, c), branchJoin = match('六合', b, d), clash = match('冲', b, d)
    const stemClash = ['甲庚', '乙辛', '丙壬', '丁癸'].some(k => isPair(k, a, c))
    if (stemJoin) add('天干五合', ix, stemPair, stemJoin[1])
    if (branchJoin) add('六合', ix, branchPair, branchJoin[1])
    if (stemJoin && branchJoin) {
      add('天合地合', ix, pair, branchJoin[1])
      const joint = result[result.length - 1]
      if (!result[result.length - 2].effective.active || !result[result.length - 3].effective.active) {
        joint.effective = { active: false, status: '条件未足' }
        joint.note = '天干与地支两项合化条件需同时成立。'
        joint.modifiers = joint.modifiers.filter(m => m !== '合化')
      }
    }
    for (const key of ['冲', '刑', '害', '破']) if (match(key, b, d)) add(key, ix, branchPair)
    if (p.gz === q.gz) add(i === 4 && j === 5 ? '岁运并临' : '伏吟', ix, pair)
    if (clash && stemClash) add('反吟', ix, pair)
    if (clash && a === c) add('干同支冲', ix, pair)
    if (stemClash && b === d) add('干冲支同', ix, pair)
    if (stemClash || (['戊', '己'].some(k => stemPair.includes(k)) && (control(stemElement(a), stemElement(c)) || control(stemElement(c), stemElement(a))))) {
      add('天干冲克', ix, stemPair)
      if (stemClash) {
        const edge = result[result.length - 1]
        edge.effective = { active: true, status: '已生效' }
        edge.note = '匹配传统四组天干冲。'
      }
    }
    for (const [pattern, target] of patterns.三合) {
      if (isPair(pattern.slice(0, 2), b, d)) add('半合', ix, branchPair, target, '生地半合')
      if (isPair(pattern.slice(1), b, d)) add('半合', ix, branchPair, target, '墓库半合')
    }
    if (clash && '辰戌丑未'.includes(b) && '辰戌丑未'.includes(d)) {
      add('冲墓', ix, branchPair)
      add('开库', ix, branchPair)
    }
    if (match('刑', b, d) && '辰戌丑未'.includes(b) && '辰戌丑未'.includes(d)) add('刑墓', ix, branchPair)
  }))
  points.forEach((p, i) => {
    const entry = { 未: '木', 戌: '火', 丑: '金', 辰: '水' }[p.gz[1]]
    if (entry === elements[stemElement(p.gz[0])]) add('入墓', [i], p.gz)
    points.slice(i + 1).forEach((q, k) => points.slice(i + k + 2).forEach((r, l) => {
      const j = i + k + 1, h = j + l + 1
      const values = [p.gz[1], q.gz[1], r.gz[1]]
      for (const key of ['三合', '三会']) for (const [pattern, target] of patterns[key]) {
        if ([...pattern].every(b => values.includes(b))) add(key, [i, j, h], pattern, target)
      }
    }))
  })
  if (school === 'strict') {
    const transformed = result.filter(edge => edge.relation.kind === '天干五合' && edge.effective.active && edge.modifiers.includes('贪合忘克'))
    for (const edge of result) {
      if (edge.relation.kind === '天干冲克' && edge.effective.active && transformed.some(join => join.members.some(i => edge.members.includes(i)))) {
        edge.effective = { active: false, status: '合化抵消' }
        edge.note = '一方已合化，严式规则按贪合忘克不计入此冲克。'
        edge.modifiers.push('贪合忘克')
      }
    }
  }
  const priority = ['三合', '三会', '天合地合', '岁运并临', '六合', '天干五合', '冲', '刑', '害', '破', '伏吟', '反吟', '冲墓', '开库', '刑墓', '入墓', '干同支冲', '干冲支同', '半合', '天干冲克']
  return result.sort((a, b) => priority.indexOf(a.relation.kind) - priority.indexOf(b.relation.kind))
}

const stages = '长生 沐浴 冠带 临官 帝旺 衰 病 死 墓 绝 胎 养'.split(' ')
/**
 * 四柱外围维度（旬空 / 十二长生 / 神煞 …）。每次调用都按当前 natal 现算，
 * 避免模块加载时按示例盘算死、applyChart 之后对不上真实命盘。
 */
export function peripheral() {
  const dayIndex = Array.from({ length: 60 }, (_, i) => i).find(i => yearGz(1984 + i) === natal[2]?.gz) ?? 0
  const voidStart = (Math.floor(dayIndex / 10) * 10 + 10) % 12
  // 日干起长生：阳干顺行、阴干逆行（子=0 起数）
  const dayStem = natal[2]?.gan ?? '甲'
  const yang = '甲丙戊庚壬'.includes(dayStem)
  const startBranch = { 甲: '亥', 丙: '寅', 戊: '寅', 庚: '巳', 壬: '申', 乙: '午', 丁: '酉', 己: '酉', 辛: '子', 癸: '卯' }[dayStem] ?? '亥'
  return [
    { name: '旬空', value: `${branches[voidStart]}、${branches[(voidStart + 1) % 12]}`, detail: '以日柱所属甲旬计算，不参与核心判定。' },
    { name: '十二长生', value: natal.map(p => {
      const offset = branches.indexOf(p.gz[1]) - branches.indexOf(startBranch)
      return stages[((yang ? offset : -offset) % 12 + 12) % 12]
    }).join(' · '), detail: '按日干长生位顺逆推，依年月日至时柱排列。' },
    { name: '神煞 / 拱夹', value: '独立维表', detail: '原型只列维度入口，未启用神煞与拱夹判定。' },
    { name: '暗合扩展', value: '未启用', detail: '预留派别扩展，当前不纳入核心作用计数。' },
  ]
}
