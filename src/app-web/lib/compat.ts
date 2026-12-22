/**
 * @file web/src/lib/compat.ts — 双人合盘：把两张真命盘算成一组可展示的结论
 * @module web/lib
 * @why 合盘页原来展示的是写死的「互补 92%」「甲丁相生 · 亥卯合」「寅申冲 · 卯午破」。
 *      这些都是示例。这里按两张真实命盘算：五行互补度、日主关系、地支六合/相冲/相刑，
 *      页面只负责把结果摆出来。
 * @deps @/lib/bazi 的 Chart 类型
 * @used-by web/src/h5/react/CompatSection.tsx、web/src/h5/h5-compat.ts
 */
import type { Chart } from '@/lib/bazi'

/** 五行顺序固定，和能源卡的顺序一致 */
const ELEMENTS = ['木', '火', '土', '金', '水'] as const

/** 六合：子丑 / 寅亥 / 卯戌 / 辰酉 / 巳申 / 午未 */
const LIU_HE: [string, string][] = [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']]

/** 六冲：相差六位 */
const LIU_CHONG: [string, string][] = [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']]

/** 相刑（取常用的一组） */
const XIANG_XING: [string, string][] = [['子', '卯'], ['寅', '巳'], ['巳', '申'], ['申', '寅'], ['丑', '戌'], ['戌', '未'], ['未', '丑'], ['辰', '辰'], ['午', '午'], ['酉', '酉'], ['亥', '亥']]

/** 三合局，用来判「有没有合成一股气」 */
const SAN_HE: { label: string; branches: string[] }[] = [
  { label: '申子辰水局', branches: ['申', '子', '辰'] },
  { label: '亥卯未木局', branches: ['亥', '卯', '未'] },
  { label: '寅午戌火局', branches: ['寅', '午', '戌'] },
  { label: '巳酉丑金局', branches: ['巳', '酉', '丑'] },
]

/** 相生：木生火生土生金生水生木 */
const generates = (from: string, to: string) => ELEMENTS[(ELEMENTS.indexOf(from as (typeof ELEMENTS)[number]) + 1) % 5] === to

export type CompatElement = { name: string; a: number; b: number }

export type CompatResult = {
  /** 五行互补度 0-100 */
  score: number
  /** 双方每一样五行的占比，给对比条用 */
  elements: CompatElement[]
  /** 关系优势 */
  advantage: { tag: string; body: string }
  /** 潜在冲突（没有冲刑时给「未见硬冲」的实话） */
  conflict: { tag: string; body: string }
  /** 合盘的六合 / 三合 / 冲刑明细，报告模块可以逐条用 */
  matches: { he: string[]; sanHe: string[]; chong: string[]; xing: string[] }
}

/**
 * 算一对合盘。
 *
 * @param a 我方命盘
 * @param b 对方命盘
 * @returns 互补度、对比条数据、优势与冲突的成句文案
 * @example
 *   computeCompat(selfChart, partnerChart).score // 68
 *
 * 打分口径（写死但可解释，换成更细的算法只需改这里）：
 *  · 基础 50 分
 *  · 五行互补：每一行差的绝对值越小越好，互补度 = 100 - 平均差 × 2（最多 ±20 分）
 *  · 日主相生 +8，同一五行 +4，相克 -6
 *  · 每有一组地支六合 +4（上限 12），每有一组相冲 -3，相刑 -2
 */
export function computeCompat(a: Chart, b: Chart): CompatResult {
  const elements: CompatElement[] = ELEMENTS.map(name => ({
    name,
    a: a.energy.find(item => item.name === name)?.value ?? 0,
    b: b.energy.find(item => item.name === name)?.value ?? 0,
  }))

  const gap = elements.reduce((sum, item) => sum + Math.abs(item.a - item.b), 0) / elements.length
  let score = 50 + Math.round(Math.max(-20, 20 - gap))

  const selfElement = a.dayMaster.element
  const otherElement = b.dayMaster.element
  if (generates(selfElement, otherElement) || generates(otherElement, selfElement)) score += 8
  else if (selfElement === otherElement) score += 4
  else score -= 6

  const branchesA = a.pillars.map(pillar => pillar.zhi)
  const branchesB = b.pillars.map(pillar => pillar.zhi)
  const heRaw: string[] = []
  const chongRaw: string[] = []
  const xingRaw: string[] = []
  for (const x of branchesA) {
    for (const y of branchesB) {
      if (LIU_HE.some(([p, q]) => (p === x && q === y) || (p === y && q === x))) heRaw.push(`${x}${y}合`)
      if (LIU_CHONG.some(([p, q]) => (p === x && q === y) || (p === y && q === x))) chongRaw.push(`${x}${y}冲`)
      if (XIANG_XING.some(([p, q]) => (p === x && q === y) || (p === y && q === x))) xingRaw.push(`${x}${y}刑`)
    }
  }
  // 同一组干支会在多重配对里重复命中（例：命主两个申 × 对方一个巳 → 「申巳刑」两次），
  // 展示和打分都只算一次，否则标签会变成「申巳刑 · 申巳刑」、分数也会被重复扣。
  const unique = (list: string[]) => Array.from(new Set(list))
  const he = unique(heRaw)
  const chong = unique(chongRaw)
  const xing = unique(xingRaw)
  const allBranches = new Set([...branchesA, ...branchesB])
  const sanHe = SAN_HE.filter(item => item.branches.every(branch => allBranches.has(branch))).map(item => item.label)

  score += Math.min(12, he.length * 4) + sanHe.length * 3
  score -= chong.length * 3 + xing.length * 2
  score = Math.max(20, Math.min(98, score))

  // 优势：先说日主关系，再说有没有合局
  const relation = selfElement === otherElement
    ? `同为${selfElement}，气质相近`
    : generates(selfElement, otherElement)
      ? `${a.dayMaster.stem}${selfElement}生${b.dayMaster.stem}${otherElement}，你带他`
      : generates(otherElement, selfElement)
        ? `${b.dayMaster.stem}${otherElement}生${a.dayMaster.stem}${selfElement}，他带你`
        : `${selfElement}${otherElement}相制，容易互相拉扯`
  const advantageTag = he.length ? `${relation} · ${he[0]}` : sanHe.length ? `${relation} · ${sanHe[0]}` : relation
  const advantageBody =
    `${a.input.name}是${a.dayMaster.stem}${selfElement}（${a.strength.label}，喜${a.favored.yong}${a.favored.joy}），` +
    `${b.input.name}是${b.dayMaster.stem}${otherElement}（${b.strength.label}，喜${b.favored.yong}${b.favored.joy}）。` +
    (he.length || sanHe.length
      ? `地支见${[...he, ...sanHe].slice(0, 2).join('、')}，日常节奏与话题容易对上，磨合成本低。`
      : '地支之间没有明显的合局，讲究把话说透：说清各自要什么，比默契猜测更管用。')

  const conflictTag = chong.length || xing.length ? [...chong, ...xing].slice(0, 2).join(' · ') : '见不到硬冲'
  const conflictBody = chong.length || xing.length
    ? `地支见${[...chong, ...xing].slice(0, 3).join('、')}，冲突多出在节奏与边界上：` +
      '一个想快、一个要稳的时候，先把时间和责任分清楚，再谈共同计划。'
    : '两张盘之间没有直接的冲刑，谈不上硬碰硬；真正要留意的是一方太迁就、把话憋在心里。'

  return {
    score,
    elements,
    advantage: { tag: advantageTag, body: advantageBody },
    conflict: { tag: conflictTag, body: conflictBody },
    matches: { he, sanHe, chong, xing },
  }
}