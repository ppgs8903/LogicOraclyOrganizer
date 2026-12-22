/**
 * @file web/src/h5/h5-chart-glance.ts — 命盘详情「四柱」屏的速览条
 * @module web/h5
 * @why 参考稿的四柱屏只有一张四柱卡，信息偏少。这里补一条四格速览（日主 / 五行最旺 / 现行大运 / 喜用神），
 *      数值全部从已经渲染好的模块里取（chart.ts 的 energy、能量卡、大运按钮），不新造命理结论，
 *      改数据源时这里自动跟着变。
 * @deps 必须在 installEnergy / 大运面板都渲染完之后调用（H5Page 的 installModules 之后）
 * @used-by web/src/pages/H5Page.tsx
 */
import { energy, favored, subject } from '@/h5/chart'

/** 日主：直接读命盘容器（丁 → 丁火），不再从 DOM 按钮文字反推 */
export function readDayMaster() {
  return subject.dayMaster || ''
}

/** 五行占比最高的一项：金 27.1% */
export function readStrongest() {
  const top = [...energy].sort((a, b) => b.value - a.value)[0]
  return top ? `${top.name} ${top.value.toFixed(1)}%` : ''
}

/** 现行大运：大运盘里当前选中的那一档，区间取到下一档开始的前一年 */
function readCurrentCycle() {
  const buttons = [...document.querySelectorAll<HTMLElement>('#chart-screen-fortune .dy-btn')]
  const index = buttons.findIndex(button => button.getAttribute('aria-selected') === 'true')
  if (index < 0) return ''
  // 每个大运按钮是「起始年 / 干支」两行，别用 innerText 拼，会粘成 "2018辛亥"
  const spans = buttons[index].querySelectorAll('span')
  const start = spans[0]?.textContent?.trim() ?? ''
  const gz = spans[1]?.textContent?.trim() ?? ''
  const end = (buttons[index + 1]?.querySelector('span')?.textContent ?? '').trim()
  if (!start || !gz) return ''
  return `${gz} · ${start}${end ? `–${Number(end) - 1}` : ''}`
}

/** 喜用神：直接读命盘容器里的 favored（用神 / 喜神），不再从卡片 DOM 反推 */
export function readFavored() {
  return [favored.yong ? `用神 ${favored.yong}` : '', favored.joy ? `喜神 ${favored.joy}` : '']
    .filter(Boolean)
    .join(' · ')
}

/**
 * 在四柱卡里插入速览条（幂等：重复调用不会叠加）。
 *
 * @side-effects 改 #chart-screen-natal 的 DOM：在 #pillar-detail 之前插入一个 section
 */
export function installChartGlance() {
  const card = document.getElementById('chart-screen-natal')
  if (!card || card.querySelector('#h5-chart-glance')) return

  const items = [
    { label: '日主', value: readDayMaster() },
    { label: '五行最旺', value: readStrongest() },
    { label: '现行大运', value: readCurrentCycle() },
    { label: '喜用神', value: readFavored() },
  ].filter(item => item.value)

  if (!items.length) return

  const glance = document.createElement('section')
  glance.id = 'h5-chart-glance'
  glance.className = 'grid grid-cols-2 gap-gutter-sm rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm'
  glance.setAttribute('aria-label', '命盘速览')
  glance.innerHTML = items.map(({ label, value }) => `
    <div class="flex flex-col gap-gutter-xs">
      <span class="font-label text-label-sm text-dark-on-surface-variant">${label}</span>
      <strong class="font-body text-body-md text-dark-on-surface font-normal">${value}</strong>
    </div>`).join('')

  const detail = document.getElementById('pillar-detail')
  if (detail?.parentElement === card) card.insertBefore(glance, detail)
  else card.append(glance)
}