/**
 * @file web/src/h5/h5-taiji-energy.ts — 太极星盘：五行球按占比做亮度分级
 * @module web/h5
 * @why 参考稿里五颗五行球（木火土金水）一律等亮、等大，看不出哪一路当旺、哪一路偏薄。
 *      这里按 chart.ts 的五行占比给每颗球分档：占比高的更亮更大、偏低的压暗缩小，
 *      让星盘一眼能读出「这张盘的气偏在哪」。数值全部来自 energy，改数据源自动跟着变。
 * @deps @/h5/chart 的 energy
 * @used-by web/src/pages/H5Page.tsx（星盘插好之后；也可重复调，幂等）
 */
import { energy } from '@/h5/chart'

/** 占比 → 视觉档：≥24 最旺 / 20-24 偏高 / 16-20 中等 / <16 偏薄 */
const tierOf = (value: number) => (value >= 24 ? 'is-max' : value >= 20 ? 'is-high' : value >= 16 ? 'is-mid' : 'is-low')

/** 档位 → 透明度 + 半径 + 描边粗细（半径只差 4px，不会顶到盘上的连线） */
const TIER_STYLE = {
  'is-max': { opacity: 1, radius: 21, stroke: 2.6, glow: true },
  'is-high': { opacity: 0.86, radius: 19.5, stroke: 2, glow: true },
  'is-mid': { opacity: 0.66, radius: 17.5, stroke: 1.6, glow: false },
  'is-low': { opacity: 0.44, radius: 15, stroke: 1.3, glow: false },
} as const

/**
 * 给太极星盘上的五颗五行球按占比分级。
 *
 * @side-effects 改 .h5-taiji-panel 内 svg 的 g.element-nodes：球与字的 opacity / r / stroke-width（幂等）
 */
export function installTaijiEnergy() {
  const group = document.querySelector<SVGGElement>('.h5-taiji-panel .cosmic-visual svg g.element-nodes')
  if (!group || group.dataset.graded === '1') return
  const circles = [...group.querySelectorAll('circle')]
  const labels = [...group.querySelectorAll('text')]
  if (circles.length < 5 || labels.length < 5) return

  // 顺序与参考稿一致：木、火、土、金、水（energy 的数组顺序同）
  energy.slice(0, 5).forEach((item, i) => {
    const tier = tierOf(item.value)
    const style = TIER_STYLE[tier]
    const circle = circles[i]
    const text = labels[i]
    if (!circle || !text) return
    circle.style.opacity = String(style.opacity)
    circle.setAttribute('r', String(style.radius))
    circle.setAttribute('stroke-width', String(style.stroke))
    // 光晕只给旺的一两路，弱的走哑光，亮度差才看得出来
    if (style.glow) circle.setAttribute('filter', 'url(#sky-glow)')
    else circle.removeAttribute('filter')
    circle.classList.add('is-graded', tier)
    text.style.opacity = String(Math.min(1, style.opacity + 0.3))
    text.classList.add('is-graded', tier)
    circle.setAttribute('data-energy', String(item.value))
  })
  // 外圈光晕也跟着放大/收缩：原本五颗光晕一样大，只靠透明度差不够看
  const halos = [...document.querySelectorAll<SVGCircleElement>('.h5-taiji-panel .sky-halo circle[data-sky-halo]')]
  halos.forEach(halo => {
    const name = halo.dataset.skyHalo ?? ''
    const item = energy.find(entry => entry.name === name)
    if (!item) return
    halo.setAttribute('r', String(Number((28 + item.value * 0.62).toFixed(1))))
  })
  group.dataset.graded = '1'
}