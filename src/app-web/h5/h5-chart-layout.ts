/**
 * @file web/src/h5/h5-chart-layout.ts — 「守护」屏的层级整理（纯 DOM 重排，不改内容）
 * @module web/h5
 * @why 参考稿这张大卡顶上只有一个混装 header：「太极星盘 · 东方星象」+「✦ 星轨流转 · 四象二十八宿」
 *      + 「意象展示」标签，三样东西挤在一起，而它下面紧跟的却是守护摘要卡 —— 标题说太极星盘，
 *      内容先给守护神兽，再看星轨盘，两个大盘之间也没有任何分隔。整卡 1500px 滑下来层级是断的。
 *      这里把混装 header 拆成两条小标题，各自贴到所属的块上方；报告入口从卡底提到摘要卡下面。
 * @deps 必须在 installGuardian() 之后跑（摘要卡要已经在 #cosmic-chart 里）
 * @used-by web/src/pages/H5Page.tsx
 *
 * 只做三件事，不动任何文案与卡片内容：
 *   1. 拆 header →「星轨流转 · 四象二十八宿」贴到星轨卡上方、「太极星盘 · 东方星象」贴到太极盘上方
 *      （「意象展示」小标签跟着太极星盘那条走）
 *   2. 「查看完整命盘报告」从卡底移到守护摘要卡下方
 *   3. 卡内统一 16px 间距（CSS 见 h5-fixes.css）
 */
export function installChartLayout() {
  const card = document.getElementById('cosmic-chart')
  if (!card || card.dataset.h5Layout === 'done') return

  const heading = card.querySelector<HTMLElement>('.cosmic-heading')
  const celestial = card.querySelector<HTMLElement>('.h5-celestial')
  const taiji = card.querySelector<HTMLElement>('.h5-taiji-panel')
  const guardian = card.querySelector<HTMLElement>('#h5-guardian')
  const report = card.querySelector<HTMLElement>('.h5-report-link')
  if (!celestial || !taiji) return

  /**
   * 用参考稿自己那套 header 结构做一条小标题，不新增样式。
   * 注意 h5.css 里 `#sec-chart .cosmic-heading-copy > span:first-child{display:none}`、
   * `> span:nth-child(2)` 才是那条金色药丸标签，所以第一个 span 留空、文字放第二个，
   * 出来的样子跟原来那条「✦ 星轨流转 · 四象二十八宿」完全一致。
   */
  const makeHeading = (label: string, chip?: Element | null) => {
    const row = document.createElement('div')
    row.className = 'cosmic-heading'
    row.dataset.h5Layout = 'heading'
    const copy = document.createElement('div')
    copy.className = 'cosmic-heading-copy'
    const hidden = document.createElement('span')
    hidden.textContent = label
    const shown = document.createElement('span')
    shown.textContent = `✦ ${label}`
    copy.append(hidden, shown)
    row.append(copy)
    if (chip) row.append(chip)
    return row
  }

  const chip = heading?.querySelector('.cosmic-status') ?? null
  celestial.before(makeHeading('星轨流转 · 四象二十八宿'))
  taiji.before(makeHeading('太极星盘 · 东方星象', chip))
  heading?.remove()

  // 报告入口原来在 1500px 的卡底，要滑一屏半才看得到
  if (guardian && report) guardian.after(report)

  card.dataset.h5Layout = 'done'
}