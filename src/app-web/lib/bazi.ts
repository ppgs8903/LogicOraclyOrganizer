/**
 * @file web/src/lib/bazi.ts — 真实排盘计算（唯一算命的入口）
 * @module web/lib
 * @why 之前四柱是写死的演示数据。这里把「出生信息 → 四柱/十神/藏干/纳音/长生/五行占比/
 *      身强弱/喜用神/大运/流年/星宿」一次算完，输出一个纯数据对象，界面层只负责显示。
 *      干支历、节气、农历转换、大运起运全部交给 lunar-typescript（见 ADR-001）；
 *      五行占比、身强弱、喜用神、吉凶打分是本文件里的通用规则，跟具体命主无关。
 * @deps lunar-typescript
 * @used-by web/src/lib/store.ts（启动与排盘时调用）、web/src/h5/chart.ts（applyChart）
 */
import { Lunar, LunarYear, Solar } from 'lunar-typescript'

/** 排盘输入：界面上填的全部内容 */
export type BaziInput = {
  /** 命主称谓，仅显示用 */
  name: string
  gender: 'male' | 'female'
  /** 公历 / 农历 */
  mode: 'solar' | 'lunar'
  year: number
  month: number
  day: number
  hour: number
  minute: number
  /** 农历闰月 */
  isLeapMonth?: boolean
  /** 出生地经度（东经为正）。给了就按真太阳时排盘 */
  longitude?: number
  /** 是否启用真太阳时校正 */
  trueSolar?: boolean
  /**
   * 是否扣除中国历史夏令时（1986–1991 年，每年 4 月中到 9 月中钟表拨快 1 小时）。
   * 缺省视为 true；只有记录本来就是标准时（UTC+8）才传 false。
   */
  deductDst?: boolean
  /**
   * 出生地时区：只有中国大陆在 1986–1991 实行夏令时，台北同期没有。
   * 缺省按经度推断（73–135°E 视为大陆）。
   */
  zone?: 'Asia/Shanghai' | 'Asia/Taipei'
  /**
   * 子时换日规则（只影响 23:00–23:59 出生的人）：
   * · 'late'：00:00 才算第二天，晚子时日柱仍算当天（多数排盘软件默认）
   * · 'early'：23:00 就算第二天
   */
  ziRule?: 'late' | 'early'
}

/** 一柱 */
export type Pillar = {
  key: 'year' | 'month' | 'day' | 'hour'
  /** 年柱 / 月柱 / 日柱 / 时柱 */
  name: string
  /** 干支两字，如 丁卯 */
  gz: string
  gan: string
  zhi: string
  /** 十神（日柱是「日主」） */
  god: string
  /** 藏干，逗号分隔 */
  hidden: string
  /** 纳音 */
  nayin: string
  /** 十二长生 */
  dishi: string
  /** 本柱地支上落的神煞 */
  shensha: string[]
  /** 藏干各自对应的十神，顺序与 hidden 一致 */
  hiddenGods: string[]
  /** 藏干的可读写法：乙木（偏印 · 主气）庚金（正财）… */
  hiddenText: string
}

/**
 * 十神：目标天干相对日主的关系。
 *
 * @param dayStem 日干
 * @param otherStem 要判的天干
 * @returns 比肩/劫财/食神/伤官/偏财/正财/七杀/正官/偏印/正印
 */
export function tenGod(dayStem: string, otherStem: string) {
  const day = stemElementIndex(dayStem)
  const other = stemElementIndex(otherStem)
  const samePolarity = '甲乙丙丁戊己庚辛壬癸'.indexOf(dayStem) % 2 === '甲乙丙丁戊己庚辛壬癸'.indexOf(otherStem) % 2
  if (other === day) return samePolarity ? '比肩' : '劫财'
  if (other === (day + 1) % 5) return samePolarity ? '食神' : '伤官'
  if (other === (day + 2) % 5) return samePolarity ? '偏财' : '正财'
  if (other === (day + 3) % 5) return samePolarity ? '七杀' : '正官'
  return samePolarity ? '偏印' : '正印'
}

/** 一步大运 */
export type LuckCycle = {
  gz: string
  /** 大运天干相对日主的十神 */
  ganGod: string
  startYear: number
  endYear: number
  startAge: number
  /** 这步运的顺逆打分（0-100，按干支五行与喜用神的关系算） */
  score: number
  /** 是否是当前所在的大运 */
  current: boolean
}

/** 一个流年 */
const STEMS = '甲乙丙丁戊己庚辛壬癸'
const BRANCHES = '子丑寅卯辰巳午未申酉戌亥'

/** 干支序号 → 天干（越界自动回到本轮） */
const stemAt = (index: number) => STEMS[((index % 10) + 10) % 10]
/** 干支序号 → 地支 */
const branchAt = (index: number) => BRANCHES[((index % 12) + 12) % 12]

/**
 * 胎元 / 命宫 / 身宫（三宫）与旬空。
 *
 * 口径（写死，换派别只改这里）：
 *  · 胎元：月柱天干进一位、地支进三位（戊申 → 己亥）
 *  · 命宫：节气月序 + 时辰序，≤14 取 14−和，>14 取 26−和，落到地支后用年干起五虎遁配天干
 *  · 身宫：节气月序 + 时辰序，超过 12 减去 12，同样用年干起五虎遁
 *
 * @param yearGan 年干（配命宫/身宫的天干用）
 * @param monthGan 月干
 * @param monthZhi 月支（节气月）
 * @param timeZhi 时支
 * @returns 三个宫位与旬空（旬空按日柱所在旬推）
 */
export function threePalaces(yearGan: string, monthGan: string, monthZhi: string, timeZhi: string, dayGz: string) {
  const taiyuan = `${stemAt(STEMS.indexOf(monthGan) + 1)}${branchAt(BRANCHES.indexOf(monthZhi) + 3)}`
  // 节气月序：寅月为 1
  const monthOrder = ((BRANCHES.indexOf(monthZhi) - 2) % 12 + 12) % 12 + 1
  const timeOrder = (BRANCHES.indexOf(timeZhi) + 1) || 12
  const sum = monthOrder + timeOrder
  const mingIndex = (sum <= 14 ? 14 - sum : 26 - sum) % 12
  const shenIndex = (sum - 1) % 12
  /** 年干起五虎遁：甲己之年丙作首，乙庚之岁戊为头，丙辛必定寻庚起，丁壬壬位顺行流，戊癸何方发，壬子是真途 */
  const tigerStart = [2, 4, 6, 8, 0][STEMS.indexOf(yearGan) % 5]
  const ganOfBranch = (branchIndex: number) => stemAt(tigerStart + ((branchIndex - 2 + 12) % 12))
  const minggong = `${ganOfBranch(mingIndex)}${BRANCHES[mingIndex]}`
  const shengong = `${ganOfBranch(shenIndex)}${BRANCHES[shenIndex]}`
  // 旬空：以日柱干支在六十甲子中的位置推所在旬，旬首后两支为空亡
  const dayIndex = (() => {
    const stem = STEMS.indexOf(dayGz[0] ?? '')
    const branch = BRANCHES.indexOf(dayGz[1] ?? '')
    for (let i = 0; i < 60; i += 1) if (i % 10 === stem && i % 12 === branch) return i
    return 0
  })()
  const xunStart = dayIndex - (dayIndex % 10)
  const kongwang = `${BRANCHES[(xunStart + 10) % 12]}${BRANCHES[(xunStart + 11) % 12]}`
  return { taiyuan, minggong, shengong, kongwang }
}

/**
 * 某公历年（立春后干支年）的十二个流月：流年干起五虎遁定寅月干，地支顺序寅→丑。
 * 流月干支只由流年决定（同一年所有人相同）；分数与十神才随命盘变化。
 *
 * @param year 公历年（决定流年干支）
 * @param dayStem 日主天干
 * @param favored 喜用神（算分数用）
 * @returns 十二个节气月，month 为节气月开始所在的公历月（寅月 2、子月 12、丑月 1）
 */
export function liuyueOfYear(year: number, dayStem: string, favored: { yong: string; joy: string; avoid: string }): LiuYue[] {
  const yearGan = stemAt(year - 1984)
  // 五虎遁：甲己丙作首、乙庚戊为头、丙辛庚起、丁壬壬位、戊癸甲寅
  const tigerStart = [2, 4, 6, 8, 0][STEMS.indexOf(yearGan) % 5]
  const monthIndex = (i: number) => ((i + 1) % 12) + 1
  return Array.from({ length: 12 }, (_, i) => {
    const branchIndex = (2 + i) % 12
    const ganIndex = (tigerStart + i) % 10
    const gz = `${STEMS[ganIndex]}${BRANCHES[branchIndex]}`
    return {
      month: monthIndex(i),
      gz,
      score: scoreOf(gz, favored),
      ganGod: tenGod(dayStem, STEMS[ganIndex]),
    }
  })
}

/** 一年里的十二个流月（节气月） */
export type LiuYue = {
  /** 公历月份 1-12（按节气月归位，取该节气月开始的那个公历月） */
  month: number
  gz: string
  score: number
  ganGod: string
}

export type LiuNian = { year: number; gz: string; age: number; score: number; ganGod: string }

/** 五行占比一项 */
export type ElementShare = { name: string; value: number }

/** 排盘结果 */
export type Chart = {
  input: BaziInput
  /** 实际用于排盘的时间（真太阳时校正之后） */
  /** 输入的钟表时间（YYYY-MM-DD HH:mm） */
  solarText: string
  /** 真太阳时校正后的公历时刻，未启用校正时与 solarText 相同 */
  trueSolarText: string
  lunarText: string
  /** 真太阳时相对钟表时间的偏移，分钟；0 表示没校正 */
  solarOffset: number
  /** 是否扣除了历史夏令时（1986–1991 中国夏令时，减 1 小时） */
  dstApplied: boolean
  pillars: Pillar[]
  dayMaster: { stem: string; element: string }
  energy: ElementShare[]
  /** 身强弱：ratio＝同类（印+比劫）能量占比；score＝得令/得地/得生得助 四因打分（0-94） */
  strength: { self: number; total: number; ratio: number; score: number; basis: { month: number; roots: number; support: number }; weak: boolean; label: string }
  /** 喜用神：basis 说明是扶抑取用还是调候取用 */
  favored: { yong: string; joy: string; avoid: string; reason: string; basis: '扶抑' | '调候'; climate?: string }
  /** 起运时间：X 岁 Y 个月 */
  qiyun: { years: number; months: number; days: number }
  cycles: LuckCycle[]
  currentCycle: number
  liunian: LiuNian[]
  /** 当年的十二流月（给合盘/趋势的月份曲线用） */
  liuyue: LiuYue[]
  /** 每一步大运下的十个流年（按 cycles 同序） */
  cycleYears: { year: number; gz: string }[][]
  /** 胎元 / 命宫 / 身宫 / 旬空 */
  palaces: { taiyuan: string; minggong: string; shengong: string; kongwang: string }
  xiu: { name: string; luck: string }
  computedAt: number
}

const ELEMENTS = ['木', '火', '土', '金', '水'] as const

/** 天干 → 五行序号 */
const stemElementIndex = (stem: string) => Math.floor('甲乙丙丁戊己庚辛壬癸'.indexOf(stem) / 2)

/** 五行序号 → 五行 */
const elementName = (index: number) => ELEMENTS[((index % 5) + 5) % 5]

/** 生：木→火→土→金→水→木 */
const generates = (index: number) => (index + 1) % 5

/** 克：木→土→水→火→金→木（相隔两位） */
const controls = (index: number) => (index + 2) % 5

/** 地支藏干权重：本气 / 中气 / 余气 */
const HIDDEN_WEIGHT: Record<number, number[]> = { 1: [1], 2: [0.7, 0.3], 3: [0.6, 0.3, 0.1] }

/**
 * 月令旺衰系数：当令者旺，令生者相，生令者休，克令者囚，令克者死。
 *
 * @param element 待判的五行
 * @param monthElement 月支的五行
 * @returns 系数（1.4 / 1.2 / 0.8 / 0.6 / 0.5）
 */
function seasonFactor(element: number, monthElement: number) {
  if (element === monthElement) return 1.4
  if (generates(monthElement) === element) return 1.2
  if (generates(element) === monthElement) return 0.8
  if (controls(element) === monthElement) return 0.6
  return 0.5
}

/**
 * 中国历史夏令时判定（1986–1991）。
 *
 * 口径借自同门项目 zhenyi-ziwei 的 chinaDST，并按 tzdata 精确到切换时刻：
 * 每年 4 月（1986 为 5/4）从 02:00 拨快 → 03:00；9 月从 02:00 拨回 01:00。
 * · 起始日 03:00 起算夏令时（02:00–02:59 是被跳过的空档）
 * · 结束日 02:00 前仍算夏令时
 * · 区间内整天算
 *
 * @param year 公历年
 * @param month 公历月 1–12
 * @param day 公历日
 * @param hour 钟表时（缺省 12，按日判断时用）
 * @returns 该钟表时刻是否处于夏令时（钟表比标准时快 1 小时）
 */
export function chinaDST(year: number, month: number, day: number, hour = 12): boolean {
  if (year < 1986 || year > 1991) return false
  const key = (mm: number, dd: number) => mm * 100 + dd
  // 某月从 from 日起的第一个星期日
  const firstSunday = (mm: number, from: number) => {
    for (let dd = from; dd < from + 7; dd += 1) {
      if (new Date(Date.UTC(year, mm - 1, dd)).getUTCDay() === 0) return dd
    }
    return from
  }
  const start = year === 1986 ? key(5, 4) : key(4, firstSunday(4, 11))
  const end = year === 1986 ? key(9, 14) : key(9, firstSunday(9, 11))
  const target = key(month, day)
  if (target < start || target > end) return false
  // 起始日：02:00 跳到 03:00，03:00 之后才是夏令时钟表
  if (target === start) return hour >= 3
  // 结束日：02:00 才拨回，之前仍是夏令时（01:00–01:59 为重复时段，按夏令时处理）
  if (target === end) return hour < 2
  return true
}

/** 把 Solar 平移若干分钟（按 UTC 计算，避免本机时区干扰） */
function shiftSolar(solar: Solar, minutes: number): Solar {
  const shifted = new Date(
    Date.UTC(solar.getYear(), solar.getMonth() - 1, solar.getDay(), solar.getHour(), solar.getMinute()) + Math.round(minutes) * 60000,
  )
  return Solar.fromYmdHms(
    shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, shifted.getUTCDate(),
    shifted.getUTCHours(), shifted.getUTCMinutes(), 0,
  )
}

/**
 * 均时差（真太阳时里的「真」那一半），单位分钟。
 * 用常见的近似公式，全年误差 ±30 秒级，排盘够用。
 */
function equationOfTime(year: number, month: number, day: number) {
  const start = Date.UTC(year, 0, 1)
  const now = Date.UTC(year, month - 1, day)
  const dayOfYear = Math.floor((now - start) / 86400000) + 1
  const b = (2 * Math.PI * (dayOfYear - 81)) / 364
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
}

/** 天乙贵人：按日干取地支 */
const NOBLE: Record<string, string[]> = {
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
  乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'],
  壬: ['巳', '卯'], 癸: ['巳', '卯'],
  辛: ['午', '寅'],
}

/** 文昌：按日干取地支 */
const WENCHANG: Record<string, string> = { 甲: '巳', 乙: '午', 丙: '申', 戊: '申', 丁: '酉', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' }

/** 三合局 → 驿马/华盖/桃花，按年支或日支查 */
const TRINE_GROUP: Record<string, 'shenzi' | 'yinwu' | 'haizhu' | 'siyou'> = {
  申: 'shenzi', 子: 'shenzi', 辰: 'shenzi',
  寅: 'yinwu', 午: 'yinwu', 戌: 'yinwu',
  亥: 'haizhu', 卯: 'haizhu', 未: 'haizhu',
  巳: 'siyou', 酉: 'siyou', 丑: 'siyou',
}
const GROUP_STARS: Record<string, { yima: string; huagai: string; taohua: string }> = {
  shenzi: { yima: '寅', huagai: '辰', taohua: '酉' },
  yinwu: { yima: '申', huagai: '戌', taohua: '卯' },
  haizhu: { yima: '巳', huagai: '未', taohua: '子' },
  siyou: { yima: '亥', huagai: '丑', taohua: '午' },
}

/** 金舆：按日干取地支（车马、贵重之物） */
const GOLD_CARRIAGE: Record<string, string> = { 甲: '辰', 乙: '巳', 丙: '未', 戊: '未', 丁: '申', 己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅' }

/** 天德：按月支取地支 */
const HEAVENLY_VIRTUE: Record<string, string> = {
  寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲', 申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚',
}

/** 孤辰寡宿：按年支所属四季组 */
const LONELY: Record<string, { gu: string; gua: string }> = {
  亥: { gu: '寅', gua: '戌' }, 子: { gu: '寅', gua: '戌' }, 丑: { gu: '寅', gua: '戌' },
  寅: { gu: '巳', gua: '丑' }, 卯: { gu: '巳', gua: '丑' }, 辰: { gu: '巳', gua: '丑' },
  巳: { gu: '申', gua: '辰' }, 午: { gu: '申', gua: '辰' }, 未: { gu: '申', gua: '辰' },
  申: { gu: '亥', gua: '未' }, 酉: { gu: '亥', gua: '未' }, 戌: { gu: '亥', gua: '未' },
}

/**
 * 一柱地支上的神煞（天乙贵人 / 文昌 / 驿马 / 华盖 / 桃花 / 孤辰 / 寡宿）。
 *
 * @param zhi 本柱地支
 * @param dayStem 日干（定贵人、文昌）
 * @param yearZhi 年支（定三合类星）
 * @returns 命中的神煞名，没有就是空数组
 */
function starsOf(zhi: string, dayStem: string, yearZhi: string, monthZhi: string) {
  const stars: string[] = []
  if ((NOBLE[dayStem] ?? []).includes(zhi)) stars.push('天乙贵人')
  if (WENCHANG[dayStem] === zhi) stars.push('文昌')
  if (GOLD_CARRIAGE[dayStem] === zhi) stars.push('金舆')
  const virtue = HEAVENLY_VIRTUE[monthZhi]
  if (virtue === zhi) stars.push('天德')
  const group = TRINE_GROUP[yearZhi]
  const byGroup = group ? GROUP_STARS[group] : undefined
  if (byGroup) {
    if (byGroup.yima === zhi) stars.push('驿马')
    if (byGroup.huagai === zhi) stars.push('华盖')
    if (byGroup.taohua === zhi) stars.push('桃花')
  }
  const lonely = LONELY[yearZhi]
  if (lonely) {
    if (lonely.gu === zhi) stars.push('孤辰')
    if (lonely.gua === zhi) stars.push('寡宿')
  }
  return stars
}

/**
 * 干支的吉凶打分（0-100）：拿它的五行和喜用神对照。
 * 用神 +20、喜神 +12、忌神 −15；天干算六成、地支算十成，所以地支影响更大。
 *
 * @param gz 干支两字
 * @param favored 喜用神
 * @returns 四舍五入到整数的分数，夹在 20-95
 */
function scoreOf(gz: string, favored: { yong: string; joy: string; avoid: string }) {
  const ganIndex = stemElementIndex(gz[0] ?? '')
  const zhiElement = ZHII_ELEMENT[gz[1] ?? ''] ?? 0
  const weighted = (elementIndex: number, weight: number) => {
    const name = elementName(elementIndex)
    if (name === favored.yong) return 20 * weight
    if (name === favored.joy) return 12 * weight
    if (name === favored.avoid) return -15 * weight
    return 0
  }
  return Math.max(20, Math.min(95, Math.round(55 + weighted(ganIndex, 0.6) + weighted(zhiElement, 1))))
}

/** 地支 → 本气藏干（算分维度十神用） */
const HIDDEN_MAIN: Record<string, string> = {
  子: '癸', 丑: '己', 寅: '甲', 卯: '乙', 辰: '戊', 巳: '丙',
  午: '丁', 未: '己', 申: '庚', 酉: '辛', 戌: '戊', 亥: '壬',
}

/** 运势四个分析维度：综合看喜用，事业看官杀与印，财运看财与食伤，情感按性别看财官与食伤 */
export type FortuneDim = '综合' | '事业' | '财运' | '情感'

/**
 * 某个干支在指定维度上的分析分（0-100，夹在 20-95）。
 * 口径：在喜用总分上按该维度常看的十神加减，属规则近似，不作吉凶断语。
 *
 * @param dayStem 日主天干
 * @param gz 要看的干支（流年 / 流月）
 * @param favored 喜用神
 * @param dim 维度
 * @param gender 性别（情感维度：男看财星、女看官杀）
 * @returns 20-95 的整数分
 */
export function dimScoreOf(dayStem: string, gz: string, favored: { yong: string; joy: string; avoid: string }, dim: FortuneDim, gender: 'male' | 'female' = 'male') {
  const base = scoreOf(gz, favored)
  if (dim === '综合') return base
  const ganGod = tenGod(dayStem, gz[0] ?? '')
  const zhiGod = tenGod(dayStem, HIDDEN_MAIN[gz[1] ?? ''] ?? '')
  const gods = [ganGod, zhiGod]
  const has = (names: string[]) => gods.some(god => names.includes(god))
  let delta = 0
  if (dim === '事业') {
    delta = has(['正官', '七杀', '正印', '偏印']) ? 10 : has(['比肩', '劫财']) ? 4 : -4
  } else if (dim === '财运') {
    delta = has(['正财', '偏财', '食神', '伤官']) ? 10 : has(['比肩', '劫财']) ? -6 : -2
  } else {
    const spouseStars = gender === 'male' ? ['正财', '偏财'] : ['正官', '七杀']
    const supportStars = gender === 'male' ? ['食神', '伤官'] : ['正印', '偏印']
    delta = has(spouseStars) ? 10 : has(supportStars) ? 4 : has(['伤官', '七杀']) ? -4 : 0
  }
  return Math.max(20, Math.min(95, base + delta))
}

/** 地支 → 五行序号 */
const ZHII_ELEMENT: Record<string, number> = {
  子: 4, 丑: 2, 寅: 0, 卯: 0, 辰: 2, 巳: 1, 午: 1, 未: 2, 申: 3, 酉: 3, 戌: 2, 亥: 4,
}

/** 时支 → 该时辰的起始小时（子时跨日，取 23 点那一段） */
const HOUR_OF_BRANCH: Record<string, number> = {
  子: 23, 丑: 1, 寅: 3, 卯: 5, 辰: 7, 巳: 9, 午: 11, 未: 13, 申: 15, 酉: 17, 戌: 19, 亥: 21,
}

/**
 * 四柱反推：给定四根柱子，反查 1901–2099 之间对应的出生时刻。
 *
 * @param pillars ['壬申','戊申','丁卯','丁未']（年月日时，顺序不可乱）
 * @param gender 性别（只影响排大运，不影响反查）
 * @returns 一份可直接 computeChart 的输入；查不到返回 null
 * @side-effects 无
 * @example
 *   reverseChart(['壬申','戊申','丁卯','丁未'], 'male')  // → { year:1992, month:8, day:19, hour:14, ... }
 *
 * 思路：年柱把候选年份筛到 ~4 个，再在候选年里逐日比对月/日/时柱，
 * 一天最多 365 次转换，全量也就一两千次，浏览器里几十毫秒量级。
 */
export function reverseChart(pillars: string[], gender: 'male' | 'female'): BaziInput | null {
  if (pillars.length !== 4 || pillars.some(item => item.length !== 2)) return null
  const [yearGz, monthGz, dayGz, timeGz] = pillars
  const hour = HOUR_OF_BRANCH[timeGz[1] ?? '']
  if (hour === undefined) return null

  // 年柱把候选年份筛到极少数：干支纪年 60 年一轮，同一组年柱在 1901–2099 里只有 3~4 个年份；
  // 立春前还沿用上一年年柱，所以把「该轮年份 + 次年」都算候选，避免整段 199 年逐日暴力扫（那样要十几秒）。
  const stems = '甲乙丙丁戊己庚辛壬癸'
  const branches = '子丑寅卯辰巳午未申酉戌亥'
  const candidates: number[] = []
  for (let year = 1901; year <= 2099; year += 1) {
    const advance = ((year - 1984) % 60 + 60) % 60
    const gz = stems[advance % 10] + branches[advance % 12]
    if (gz === yearGz) {
      candidates.push(year, year + 1)
    }
  }
  // 四柱每 60 年一轮，命中的候选年会有好几个；优先取离今年最近的那个
  const thisYear = new Date().getFullYear()
  candidates.sort((a, b) => Math.abs(a - thisYear) - Math.abs(b - thisYear))
  for (const year of candidates) {
    if (year < 1901 || year > 2099) continue

    for (let month = 1; month <= 12; month += 1) {
      const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
      for (let day = 1; day <= days; day += 1) {
        const lunar = Solar.fromYmdHms(year, month, day, hour, 30, 0).getLunar()
        const ec = lunar.getEightChar()
        if (ec.getYear() === yearGz && ec.getMonth() === monthGz && ec.getDay() === dayGz && ec.getTime() === timeGz) {
          return {
            name: '命主',
            gender,
            mode: 'solar',
            year,
            month,
            day,
            hour,
            minute: 30,
            isLeapMonth: false,
            longitude: 120,
            trueSolar: false,
            deductDst: false,
            ziRule: 'late',
          }
        }
      }
    }
  }
  return null
}

/**
 * 这一年到底有没有这个闰月。
 *
 * @param year 农历年
 * @param month 闰月号（1–12）
 * @returns 该年闰的就是这个月时为 true（例：2023 闰二月、2025 闰六月）
 * @side-effects 无
 */
export function hasLeapMonth(year: number, month: number): boolean {
  try {
    return LunarYear.fromYear(year).getLeapMonth() === month
  } catch {
    return false
  }
}

/**
 * 农历 → 公历，**非法日期自动收敛，绝不抛异常**。
 *
 * 「农历 31 号」本身不存在（农历月最多 30 天），闰月也不是每年都有
 * （例：2023/2024/2026 都没有闰六月）；直接丢给 lunar-typescript 会抛
 * `only 30 days in lunar year ...` / `wrong lunar year ... month -6`。
 * 排盘链路上层没有捕获，抛一次就是全站白屏（还记得得清 localStorage 才能救）。
 *
 * 收敛顺序：日 31→30→29→28；闰月不存在就退回平月；仍旧非法落到该月 1 日。
 *
 * @param input 原始输入（mode 必须是 lunar）
 * @returns 对应的公历时刻（可能被收敛过，调用方可对比 input.day 提示用户）
 * @side-effects 无
 */
export function lunarToSolarSafe(input: BaziInput): Solar {
  const monthVariants = input.isLeapMonth ? [-input.month, input.month] : [input.month]
  const lowestDay = Math.min(input.day, 28)
  for (let day = input.day; day >= lowestDay; day -= 1) {
    for (const month of monthVariants) {
      try {
        return Lunar.fromYmdHms(input.year, month, day, input.hour, input.minute, 0).getSolar()
      } catch {
        // 该组合非法，往后试
      }
    }
  }
  // 兜底：该年该月 1 日。宁可先把界面画出来，也不要白屏。
  return Lunar.fromYmdHms(input.year, input.month, 1, input.hour, input.minute, 0).getSolar()
}

/**
 * 按出生信息排一张命盘。
 *
 * @param input 排盘输入（含是否启用真太阳时与经度）
 * @returns 完整命盘数据；时间非法时按当天 12:00 兜底
 * @side-effects 无（纯计算）
 * @example
 *   const chart = computeChart({ name:'林致远', gender:'male', mode:'solar', year:1992, month:8, day:19, hour:14, minute:15 })
 *   // chart.pillars[2].gz === '丁卯'
 */
export function computeChart(input: BaziInput): Chart {
  // 1. 先把钟表时间统一成公历（农历输入走 Lunar → Solar，闰月用负月份）
  const clock = { ...input }
  let solar = input.mode === 'lunar'
    ? lunarToSolarSafe(clock)
    : Solar.fromYmdHms(input.year, input.month, input.day, input.hour, input.minute, 0)

  // 2. 历史夏令时：中国 1986–1991 年钟表拨快 1 小时，排盘前先扣回标准时
  //    口径与同门 zhenyi-ziwei 的 chinaDST 一致；只有用户关闭扣除、或出生地不在大陆才不扣
  const mainlandZone = input.zone !== 'Asia/Taipei'
    && (input.longitude === undefined || (input.longitude >= 73 && input.longitude <= 135))
  const dstApplied = input.deductDst !== false && mainlandZone && chinaDST(solar.getYear(), solar.getMonth(), solar.getDay(), solar.getHour())
  if (dstApplied) solar = shiftSolar(solar, -60)

  // 3. 真太阳时：经度差 + 均时差，加到标准时刻上（农历输入也走这里，不会算错日期）
  let solarOffset = 0
  if (input.trueSolar && typeof input.longitude === 'number') {
    solarOffset = (input.longitude - 120) * 4 + equationOfTime(solar.getYear(), solar.getMonth(), solar.getDay())
    solar = shiftSolar(solar, solarOffset)
  }

  const lunar = solar.getLunar()
  const ec = lunar.getEightChar()
  // 子时换日：sect 1 = 23:00 换日，sect 2 = 00:00 换日（lunar-typescript 的默认）
  ec.setSect(input.ziRule === 'early' ? 1 : 2)
  const trueSolarText = `${solar.getYear()}-${String(solar.getMonth()).padStart(2, '0')}-${String(solar.getDay()).padStart(2, '0')} ${String(solar.getHour()).padStart(2, '0')}:${String(solar.getMinute()).padStart(2, '0')}`

  // 3. 四柱
  const rawPillars = [
    { key: 'year' as const, name: '年柱', gz: ec.getYear(), god: ec.getYearShiShenGan(), hidden: ec.getYearHideGan(), hiddenGods: ec.getYearShiShenZhi(), nayin: ec.getYearNaYin(), dishi: ec.getYearDiShi() },
    { key: 'month' as const, name: '月柱', gz: ec.getMonth(), god: ec.getMonthShiShenGan(), hidden: ec.getMonthHideGan(), hiddenGods: ec.getMonthShiShenZhi(), nayin: ec.getMonthNaYin(), dishi: ec.getMonthDiShi() },
    { key: 'day' as const, name: '日柱', gz: ec.getDay(), god: '日主', hidden: ec.getDayHideGan(), hiddenGods: ec.getDayShiShenZhi(), nayin: ec.getDayNaYin(), dishi: ec.getDayDiShi() },
    { key: 'hour' as const, name: '时柱', gz: ec.getTime(), god: ec.getTimeShiShenGan(), hidden: ec.getTimeHideGan(), hiddenGods: ec.getTimeShiShenZhi(), nayin: ec.getTimeNaYin(), dishi: ec.getTimeDiShi() },
  ]
  const dayStem = ec.getDayGan()
  const yearZhi = ec.getYearZhi()
  const pillars: Pillar[] = rawPillars.map(pillar => ({
    key: pillar.key,
    name: pillar.name,
    gz: pillar.gz,
    gan: pillar.gz[0] ?? '',
    zhi: pillar.gz[1] ?? '',
    god: pillar.god,
    hidden: pillar.hidden.join(''),
    nayin: pillar.nayin,
    dishi: pillar.dishi,
    shensha: starsOf(pillar.gz[1] ?? '', dayStem, yearZhi, ec.getMonthZhi()),
    hiddenGods: pillar.hiddenGods,
    hiddenText: pillar.hidden
      .map((stem, i) => `${stem}${elementName(stemElementIndex(stem))}（${pillar.hiddenGods[i] ?? ''}${i === 0 ? ' · 主气' : ''}）`)
      .join(''),
  }))

  // 4. 五行占比：天干 1.0，地支按藏干权重摊，再乘月令旺衰
  const monthElement = ZHII_ELEMENT[ec.getMonthZhi()] ?? 0
  const scores = [0, 0, 0, 0, 0]
  for (const pillar of pillars) {
    scores[stemElementIndex(pillar.gan)] += 1
    const weights = HIDDEN_WEIGHT[pillar.hidden.length] ?? [1]
    ;[...pillar.hidden].forEach((stem, i) => {
      scores[stemElementIndex(stem)] += weights[i] ?? 0
    })
  }
  const adjusted = scores.map((value, index) => value * seasonFactor(index, monthElement))
  const total = adjusted.reduce((sum, value) => sum + value, 0) || 1
  const energy: ElementShare[] = adjusted.map((value, index) => ({
    name: elementName(index),
    value: Math.round((value / total) * 1000) / 10,
  }))

  // 5. 身强弱：古法四项「得令 / 得地 / 得生得助」打分（0-94）
  //    · 得令（最高 40）：月令本气与日主的关系 —— 同我 40、生我 35、我生 15、我克 10、克我 5
  //    · 得地（最高 36）：四支藏干给日主的根 —— 同五行每颗 8（上限 24），生我每颗 4（上限 12）
  //    · 得助（最高 18）：其余三干透出 —— 同五行每干 8、生我每干 6
  const dayElement = stemElementIndex(dayStem)
  const monthZhiElement = ZHII_ELEMENT[ec.getMonthZhi()] ?? 0
  const monthScore = monthZhiElement === dayElement
    ? 40
    : generates(monthZhiElement) === dayElement
      ? 35
      : generates(dayElement) === monthZhiElement
        ? 15
        : controls(dayElement) === monthZhiElement ? 10 : 5
  let rootSame = 0
  let rootSeal = 0
  for (const pillar of pillars) {
    for (const stem of pillar.hidden) {
      const index = stemElementIndex(stem)
      if (index === dayElement) rootSame += 8
      else if (generates(index) === dayElement) rootSeal += 4
    }
  }
  let support = 0
  for (const pillar of pillars) {
    if (pillar.gan === dayStem) continue
    const index = stemElementIndex(pillar.gan)
    if (index === dayElement) support += 8
    else if (generates(index) === dayElement) support += 6
  }
  const basisScores = { month: monthScore, roots: Math.min(24, rootSame) + Math.min(12, rootSeal), support: Math.min(18, support) }
  const strengthScore = basisScores.month + basisScores.roots + basisScores.support
  // 阈值按四因打分校准：<40 偏弱，>60 偏旺，其间为中和
  const weak = strengthScore < 40
  const strong = strengthScore > 60
  // 能量占比仍用于「同类占 X%」的展示
  const selfScore = adjusted[dayElement] + adjusted[(dayElement + 4) % 5]
  const ratio = selfScore / total

  // 6. 喜用神：先按扶抑取用（弱取印比、旺取官杀财、中和取食伤财），再看寒暖燥湿做调候
  // 生我=印(dayElement+4)、同我=比劫(dayElement)、我生=食伤(+1)、我克=财(+2)、克我=官杀(+3)
  let yongIndex = weak ? (dayElement + 4) % 5 : strong ? (dayElement + 3) % 5 : (dayElement + 1) % 5
  let joyIndex = weak ? dayElement : (dayElement + 2) % 5
  let avoidIndex = weak ? (dayElement + 3) % 5 : (dayElement + 4) % 5
  const monthBranchChar = ec.getMonthZhi()
  // 调候：冬月（亥子丑）寒气重先取火暖局，夏月（巳午未）火气燥先取水润局；调候为急时优先于扶抑
  const climateIndex = ['亥', '子', '丑'].includes(monthBranchChar) ? 1 : ['巳', '午', '未'].includes(monthBranchChar) ? 4 : null
  const climateName = climateIndex === null ? undefined : elementName(climateIndex)
  const climateOverridden = climateIndex !== null && yongIndex !== climateIndex
  let basis: '扶抑' | '调候' = '扶抑'
  if (climateIndex !== null && climateOverridden) {
    const oldYong = yongIndex
    yongIndex = climateIndex
    // 喜神取生用神的那一行（冬火喜木、夏水喜金）；原扶抑用神若正好相生也顺势带上
    joyIndex = (climateIndex + 4) % 5 === oldYong ? oldYong : (climateIndex + 4) % 5
    // 忌神取克调候用神的那一行（火忌水、水忌土）
    avoidIndex = (climateIndex + 3) % 5
    basis = '调候'
  }
  const favored = {
    yong: elementName(yongIndex),
    joy: elementName(joyIndex),
    avoid: elementName(avoidIndex),
    basis,
    climate: climateName,
    reason: basis === '调候'
      ? `生于${monthBranchChar}月，${['亥', '子', '丑'].includes(monthBranchChar) ? '冬气得寒' : '夏气得燥'}，天寒需暖、天燥需润，所以先补${elementName(yongIndex)}来${['亥', '子', '丑'].includes(monthBranchChar) ? '暖一暖' : '润一润'}，再配${elementName(joyIndex)}相助；日主${elementName(dayElement)}${weak ? '偏弱' : strong ? '偏旺' : '中和'}，调候优先于扶抑。`
      : weak
        ? '日主偏弱，靠印星生扶、比劫帮身更顺手，少再加重克泄。'
        : strong
          ? '日主偏旺，借官杀收束、财星耗用更合适，少再添印比。'
          : '日主中和，顺势让气流通、把事落到实处就好，不必大补。',
  }

  // 7. 大运 / 流年
  const now = new Date()
  const currentYear = now.getFullYear()
  const yun = ec.getYun(input.gender === 'male' ? 1 : 0)
  const daYun = yun.getDaYun(10)
  const cycles: LuckCycle[] = daYun
    .filter(item => item.getGanZhi() !== '')
    .slice(0, 8)
    .map(item => ({
      gz: item.getGanZhi(),
      ganGod: tenGod(dayStem, item.getGanZhi()[0] ?? ''),
      startYear: item.getStartYear(),
      endYear: item.getEndYear(),
      startAge: item.getStartAge(),
      score: scoreOf(item.getGanZhi(), favored),
      current: currentYear >= item.getStartYear() && currentYear <= item.getEndYear(),
    }))
  // 当前大运若在第 9 步之后（约 88 岁以上，被上面的 slice(0,8) 截掉）就找不到 current，
  // 这时按「起始年 <= 今年」的最后一段落位，不要傻回 0 把第一步点亮。
  const foundCycle = cycles.findIndex(item => item.current)
  const currentCycle = foundCycle >= 0
    ? foundCycle
    : Math.max(0, cycles.filter(item => item.startYear <= currentYear).length - 1)
  const liunian: LiuNian[] = (daYun.find(item => currentYear >= item.getStartYear() && currentYear <= item.getEndYear()) ?? daYun[daYun.length - 1])
    ?.getLiuNian(10)
    .map(item => ({ year: item.getYear(), gz: item.getGanZhi(), age: item.getAge(), score: scoreOf(item.getGanZhi(), favored), ganGod: tenGod(dayStem, item.getGanZhi()[0] ?? '') })) ?? []

  // 当年十二流月：统一走 liuyueOfYear（按流年干支五虎遁起寅月，库的 getLiuYue 与它同日同分）
  const liuyue: LiuYue[] = liuyueOfYear(currentYear, dayStem, favored)

  const cycleYears = daYun
    .filter(item => item.getGanZhi() !== '')
    .slice(0, 8)
    .map(item => item.getLiuNian(10).map(nian => ({ year: nian.getYear(), gz: nian.getGanZhi() })))

  return {
    input,
    solarText: `${clock.year}-${String(clock.month).padStart(2, '0')}-${String(clock.day).padStart(2, '0')} ${String(clock.hour).padStart(2, '0')}:${String(clock.minute).padStart(2, '0')}`,
    trueSolarText,
    lunarText: lunar.toString(),
    solarOffset: Math.round(solarOffset),
    dstApplied,
    pillars,
    dayMaster: { stem: dayStem, element: elementName(dayElement) },
    energy,
    strength: {
      self: selfScore,
      total,
      ratio,
      score: strengthScore,
      basis: basisScores,
      weak,
      label: weak ? '身偏弱' : strong ? '身偏旺' : '身中和',
    },
    favored,
    qiyun: { years: yun.getStartYear(), months: yun.getStartMonth(), days: yun.getStartDay() },
    cycles,
    currentCycle,
    liunian,
    liuyue,
    cycleYears,
    palaces: threePalaces(ec.getYearGan(), ec.getMonthGan(), ec.getMonthZhi(), ec.getTimeZhi(), ec.getDay()),
    xiu: { name: lunar.getXiu(), luck: lunar.getXiuLuck() },
    computedAt: Date.now(),
  }
}