/**
 * @file web/src/lib/store.ts — 命主档案的本地存储与启动装配
 * @module web/lib
 * @why App 只有一份「我的档案」（含对方档案，用于双人合盘）。刷新、切后台、重开 App
 *      都得原样回来，所以存 localStorage；启动时先读出档案 → 算盘 → 灌进 chart.ts 的容器，
 *      之后所有界面模块读到的就是这份真数据。
 * @deps @/lib/bazi、@/h5/chart 的 applyChart
 * @used-by web/src/main.tsx 或 H5Page（启动第一拍）、IntakeSection（点开始排盘）、CompatSection
 */
import { computeChart, type BaziInput, type Chart } from '@/lib/bazi'
import { applyChart } from '@/h5/chart'

/** localStorage 键名。改结构就升版本号，旧的自动忽略 */
const STORAGE_KEY = 'xuanzhi.profile.v1'

/** 随机称谓用字：首启 / 兜底档案时现生成，代码里不再写死示例人物 */
const SURNAMES = ['林', '沈', '顾', '苏', '陆', '江', '许', '周', '陈', '叶', '宋', '程']
const GIVEN = ['致远', '清禾', '知微', '星野', '云舟', '景行', '时安', '晚宁', '疏影', '明澈', '听澜', '书白']

/** 随机生成一个中文称谓 */
export function randomName(): string {
  return SURNAMES[Math.floor(Math.random() * SURNAMES.length)] + GIVEN[Math.floor(Math.random() * GIVEN.length)]
}

/** 按当前时刻生成一份兜底档案（日期/时间取此刻，经度默认北京） */
function nowProfile(gender: BaziInput['gender']): BaziInput {
  const now = new Date()
  return {
    name: randomName(),
    gender,
    mode: 'solar',
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    hour: now.getHours(),
    minute: now.getMinutes(),
    isLeapMonth: false,
    longitude: 116.4,
    trueSolar: true,
    deductDst: true,
    zone: 'Asia/Shanghai',
    ziRule: 'late',
  }
}

/** 出厂默认档案（运行时生成，不是写死的示例人物） */
export const DEFAULT_SELF: BaziInput = nowProfile('male')

/** 默认的对方档案（合盘页首屏那个，同样运行时生成） */
export const DEFAULT_PARTNER: BaziInput = nowProfile('female')

/** 本机档案 */
export type Profile = {
  self: BaziInput
  partner: BaziInput
  /** 用户点过「开始排盘」没有：true 时启动直接进命盘屏，不再停在输入页 */
  entered?: boolean
}

/** 当前档案（内存里的一份，避免每次读 localStorage 再算） */
let profile: Profile | null = null
let selfChart: Chart | null = null
let partnerChart: Chart | null = null

/** 校验读回来的东西像不像一份档案，脏数据直接扔掉用默认值 */
function sanitize(value: unknown, fallback: BaziInput): BaziInput {
  if (!value || typeof value !== 'object') return fallback
  const raw = value as Partial<BaziInput>
  const clamp = (n: unknown, min: number, max: number, or: number) => {
    const num = Number(n)
    return Number.isFinite(num) && num >= min && num <= max ? Math.round(num) : or
  }
  const mode: BaziInput['mode'] = raw.mode === 'lunar' ? 'lunar' : 'solar'
  return {
    // 按码点截断，避免把 emoji 这类代理对切成半个字
    name: typeof raw.name === 'string' && raw.name.trim() ? Array.from(raw.name.trim()).slice(0, 12).join('') : fallback.name,
    gender: raw.gender === 'female' ? 'female' : 'male',
    mode,
    year: clamp(raw.year, 1901, 2099, fallback.year),
    month: clamp(raw.month, 1, 12, fallback.month),
    // 农历月最多 30 天，放 31 进来会直接抛错（排盘链路上层没捕获 → 白屏）
    day: clamp(raw.day, 1, mode === 'lunar' ? 30 : 31, fallback.day),
    hour: clamp(raw.hour, 0, 23, fallback.hour),
    minute: clamp(raw.minute, 0, 59, fallback.minute),
    isLeapMonth: Boolean(raw.isLeapMonth),
    // 经度夹在 ±180：脏档案写 9999 会让真太阳时偏移好几周
    longitude: Number.isFinite(Number(raw.longitude)) && Math.abs(Number(raw.longitude)) <= 180 ? Number(raw.longitude) : fallback.longitude,
    // 缺字段 / 老版本档案：沿用默认（默认是开），别静默把真太阳时关掉；
    // 只有明确写了 false 才认为是用户关的
    trueSolar: raw.trueSolar === undefined ? fallback.trueSolar : Boolean(raw.trueSolar),
    // 历史夏令时同理：缺省视为扣除
    deductDst: raw.deductDst === undefined ? (fallback.deductDst ?? true) : Boolean(raw.deductDst),
    // 时区缺省按经度推断：台北 121.56°E 记 Asia/Taipei，其余按大陆
    zone: raw.zone === 'Asia/Taipei' || raw.zone === 'Asia/Shanghai'
      ? raw.zone
      : Math.abs(Number(raw.longitude ?? fallback.longitude ?? 116.4) - 121.56) < 0.8 ? 'Asia/Taipei' : 'Asia/Shanghai',
    ziRule: raw.ziRule === 'early' ? 'early' : 'late',
  }
}

/**
 * 读本机档案，读不到（首启 / 数据坏 / 隐私模式）就给默认档案。
 *
 * @side-effects 读 localStorage
 */
export function loadProfile(): Profile {
  if (profile) return profile
  let stored: unknown = null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) stored = JSON.parse(raw)
  } catch (error) {
    console.warn('[store] 读取本地档案失败，用默认档案', error)
  }
  const source = (stored ?? {}) as Partial<Profile>
  profile = {
    self: sanitize(source.self, DEFAULT_SELF),
    partner: sanitize(source.partner, DEFAULT_PARTNER),
    entered: Boolean(source.entered),
  }
  return profile
}

/**
 * 写入档案并清掉算好的盘，下次读会重算。
 *
 * @side-effects 写 localStorage
 */
export function saveProfile(next: Partial<Profile>) {
  const current = loadProfile()
  profile = {
    self: next.self ?? current.self,
    partner: next.partner ?? current.partner,
    entered: next.entered ?? current.entered,
  }
  selfChart = null
  partnerChart = null
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
  } catch (error) {
    console.warn('[store] 保存本地档案失败（可能是隐私模式）', error)
  }
}

/**
 * 算盘并兜住异常。
 *
 * 组件是同步调这两个函数的（CompatSection 在渲染期就要盘），
 * 一旦 computeChart 抛错，React 整棵树会被打掉 —— 表现就是全站白屏、刷新也救不回来
 * （脏档案已经在 localStorage 里）。所以这里快照式兜底：算不出来就退回出厂档案，
 * 界面照常出图，只是数据退到示例。
 *
 * @param input 档案
 * @param fallback 出厂档案（兜底用）
 * @side-effects 无（纯读）
 */
function safeChart(input: BaziInput, fallback: BaziInput, label: string): Chart {
  try {
    return computeChart(input)
  } catch (error) {
    console.warn(`[store] ${label}排盘失败，退回默认档案`, error)
    return computeChart(fallback)
  }
}

/** 命主本人的盘（缓存一份，算一次就够） */
export function getSelfChart(): Chart {
  if (!selfChart) selfChart = safeChart(loadProfile().self, DEFAULT_SELF, '本人')
  return selfChart
}

/** 对方的盘 */
export function getPartnerChart(): Chart {
  if (!partnerChart) partnerChart = safeChart(loadProfile().partner, DEFAULT_PARTNER, '对方')
  return partnerChart
}

/** 用户是否已经排过盘（决定启动时进哪一屏） */
export const hasEntered = () => loadProfile().entered === true

/** 记下「已经点过开始排盘」 */
export function markEntered() {
  saveProfile({ entered: true })
}

/**
 * 启动装配：读档案 → 算盘 → 灌进 chart.ts 的容器，返回本人命盘。
 * 必须在参考稿脚本（installModules）之前调用，否则界面模块拿到的是空数据。
 *
 * @side-effects 写 chart.ts 的 natal / energy / cycles 等导出容器
 */
export function bootChart(): Chart {
  const chart = getSelfChart()
  applyChart(chart)
  return chart
}