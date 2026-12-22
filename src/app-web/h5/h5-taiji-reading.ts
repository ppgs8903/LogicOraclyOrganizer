/**
 * @file web/src/h5/h5-taiji-reading.ts — 「太极星盘」下面的能量影响解读
 * @module web/h5
 * @why 星盘那块原来只有图形和卦位宿名，没有一句话说明「这张盘的气对我有什么用、我该怎么应对」。
 *      这里按已算好的五行占比 + 喜用神拼三段：盘面分布（气偏在哪）、星盘怎么看（亮度怎么读）、
 *      该做什么（补什么、避什么）。定义只留一句，重点落在「对你」和「怎么做」。
 * @deps @/h5/chart 的 energy；@/h5/h5-chart-glance 的日主 / 喜用神读数（同一份来源，不另算）
 * @used-by web/src/pages/H5Page.tsx（星盘与亮度分级都装好之后）
 */
import { energy } from '@/h5/chart'
import { readDayMaster, readFavored } from '@/h5/h5-chart-glance'

/** 五行 → 这一路的气是什么（一句本义，不铺陈） */
const ELEMENT_SENSE: Record<string, string> = {
  木: '生发与计划',
  火: '显扬与表达',
  土: '承载与稳住',
  金: '决断与收束',
  水: '蓄势与智谋',
}

/** 五行 → 补它该做的具体动作 */
const ELEMENT_ACTION: Record<string, string> = {
  木: '学习、立新计划、把长期的事先铺开',
  火: '把成果说出去、争取曝光、当面谈',
  土: '把节奏稳住、把基础和流程打实',
  金: '执行、清算、把该切的切干净',
  水: '蓄力、观察、先不摊牌',
}

/** 五行 → 加重它容易犯的毛病（用作「忌」的话术） */
const ELEMENT_RISK: Record<string, string> = {
  木: '想得多做得少、摊子铺太散',
  火: '急着出风头、话赶在前面',
  土: '求稳过头、错过窗口',
  金: '硬碰硬、把关系切得太净',
  水: '想太多、拖着不定',
}

/** 取文字里的五行字（「用神 木」→ 木；「丁火」→ 火） */
const pickElement = (text: string) => text.match(/[木火土金水]/)?.[0] ?? ''

/**
 * 在太极星盘下面补一块「能量影响」解读。
 *
 * @side-effects 改 #cosmic-chart 的 DOM：在 .h5-taiji-panel 之后插一个 section（幂等）
 */
export function installTaijiReading() {
  const panel = document.querySelector<HTMLElement>('.h5-taiji-panel')
  if (!panel || document.getElementById('h5-taiji-reading')) return

  const ranked = [...energy].sort((a, b) => b.value - a.value)
  const strongest = ranked[0]
  const weakest = ranked[ranked.length - 1]
  if (!strongest || !weakest) return

  const dayMaster = readDayMaster()
  const favored = readFavored()
  const favoredElements = [...new Set([...favored].filter(char => /[木火土金水]/.test(char)))]
  const dayElement = pickElement(dayMaster)
  const sense = (name: string) => ELEMENT_SENSE[name] ?? ''
  const actions = favoredElements.map(name => ELEMENT_ACTION[name]).filter(Boolean)
  /** 最旺那一路若不在喜用里，就是「忌」的方向 */
  const avoid = favoredElements.includes(strongest.name) ? '' : strongest.name

  /** 卡片里的一格「小标签 + 值」，和四柱详情的两列同款 */
  const cell = (label: string, value: string) => `
    <div class="flex flex-col gap-gutter-xs">
      <span class="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">${label}</span>
      <span class="font-body text-body-md text-dark-on-surface" data-design-text-token="body-md">${value}</span>
    </div>`

  /** 段首小标签 + 一段话（「对你 / 可以这么做」），和四柱详情卡底部同款 */
  const block = (label: string, body: string) => `
    <div class="flex flex-col gap-gutter-xs">
      <span class="font-label text-label-sm text-dark-primary" data-design-text-token="label-sm">${label}</span>
      <p class="font-body text-body-md text-dark-on-surface" data-design-text-token="body-md">${body}</p>
    </div>`

  const section = document.createElement('section')
  section.id = 'h5-taiji-reading'
  // 版式照抄四柱详情卡：标题 + 右上角描边宽胶囊 + 两列数据 + 分隔线 + 两组「对你 / 可以这么做」
  section.className = 'rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs'
  section.setAttribute('aria-label', '星盘能量影响')
  section.innerHTML = `
    <div class="flex items-center justify-between gap-gutter-sm">
      <span class="font-title text-title-md text-dark-on-surface" data-design-text-token="title-md">能量影响</span>
      ${favored ? `<span class="font-label text-label-sm px-gutter-xs py-gutter-xs rounded-sm bg-dark-surface-container border border-dark-outline-variant text-dark-primary shrink-0 whitespace-nowrap" data-design-text-token="label-sm">${favored}</span>` : ''}
    </div>
    <div class="grid grid-cols-2 gap-gutter-xs pt-gutter-xs border-t border-dark-outline-variant">
      ${cell('最旺一路', `${strongest.name} ${strongest.value.toFixed(1)}% · ${sense(strongest.name)}`)}
      ${cell('最薄一路', `${weakest.name} ${weakest.value.toFixed(1)}% · ${sense(weakest.name)}`)}
    </div>
    <div class="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-dark-outline-variant">
      ${block('对你', `${strongest.name}气最重：${strongest.name === dayElement ? '你本命就是这一路，脾气和判断容易全跟着它走' : '你的主见和判断容易被它带着走'}，${avoid ? `硬撑、较劲的时候最多` : '顺着它做事最省力'}；${weakest.name}这一路最薄，缺的就是${sense(weakest.name)}。盘上球越大越亮代表气越重，外圈星宿越亮代表当下牵动越强——先看亮的几颗，那是你最近最容易受影响的地方。`)}
      ${block('可以这么做', `${dayMaster ? `日主 ${dayMaster}` : '本命'}${favoredElements.length ? `，取${favoredElements.join('、')}补位：${actions.join('；')}。` : '，顺着盘上最旺的那一路走，别跟它较劲。'}${avoid ? `别再把时间堆在${avoid}上（${ELEMENT_RISK[avoid] ?? '越钻越偏'}），越用力盘越紧。` : ''}`)}
    </div>`

  panel.insertAdjacentElement('afterend', section)
}