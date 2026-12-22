/**
 * @file web/src/h5/h5-guardian.ts — 「守护」屏顶部：主守护神兽 + 守护星宿（含神兽图与七宿）
 * @module web/h5
 * @why 二十八宿原来只能一宿一宿点着看，看不出「我这一盘归哪一象、哪几宿」。这里把神兽那块
 *      （图 / 七宿 · 能量均值 / 本命归象 / 象义）跟守护星宿、同盘星宿合成一张卡，放在守护屏最上面；
 *      下面「四象 · 二十八宿」模块保持原样，负责点选查看每一宿。结论全部从 chart.ts 的 natal 推。
 * @deps @/h5/chart 的 natal；@/h5/h5-mansions 的四象表 / 神兽图 / 能量值（同一份数据，不另抄一份）
 * @used-by web/src/pages/H5Page.tsx（installModules 之后、installChartLayout 之前）
 *
 * 版式：跟「五行生克与喜用」「大运与流年盘」同款卡片 —— 标题行 + 金徽章 + 键值 + 说明，
 * 只用仓库已有的 Tailwind 工具类，不另写样式。
 */
import { natal } from '@/h5/chart'
import { artwork, beasts, mansionEnergy } from '@/h5/h5-mansions'

/**
 * 地支分野：一个地支对应两宿（二十八宿按十二地支两两切分）。
 * 申→觜参、卯→氐房、未→鬼井 …，用于把本命地支折成具体星宿。
 */
const BRANCH_MANSIONS: Record<string, string[]> = {
  子: ['女', '虚'], 丑: ['斗', '牛'], 寅: ['尾', '箕'], 卯: ['氐', '房'],
  辰: ['亢', '角'], 巳: ['翼', '轸'], 午: ['柳', '星'], 未: ['鬼', '井'],
  申: ['觜', '参'], 酉: ['昴', '毕'], 戌: ['娄', '胃'], 亥: ['室', '壁'],
}

/** 一格键值：字号/颜色跟四柱详情面板同一套 token */
const cell = (label: string, value: string) => `
  <div class="flex flex-col gap-gutter-xs">
    <span class="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">${label}</span>
    <span class="font-body text-body-md text-dark-on-surface" data-design-text-token="body-md">${value}</span>
  </div>`

/** 本命四支 → 各象计数 */
const countByBeast = (branches: string[]) =>
  beasts.map(beast => ({
    ...beast,
    count: branches.filter(branch => beast.branches.includes(branch)).length,
  }))

/**
 * 在「守护」屏顶部插入「守护神兽 + 守护星宿」卡。
 *
 * 主守护神兽 = 本命地支落在该象最多的一象（同数时取日支所属的象，
 * 因为日柱是命主本身）。卡片内容：神兽图 / 七宿 · 能量均值 / 本命归象 / 象义 /
 * 守护星宿 / 同盘星宿。
 *
 * @side-effects 改 #cosmic-chart 的 DOM：插一个 section 到卡最前面（幂等）
 */
export function installGuardian() {
  const card = document.getElementById('cosmic-chart')
  if (!card || card.querySelector('#h5-guardian')) return

  const pillars = natal.map(entry => entry.gz)
  const branches = pillars.map(gz => gz.slice(1))
  const dayBranch = pillars[2]?.slice(1) ?? ''

  const tally = countByBeast(branches)
  const ranked = [...tally].sort((a, b) =>
    b.count - a.count || Number(b.branches.includes(dayBranch)) - Number(a.branches.includes(dayBranch)))
  const main = ranked[0]
  if (!main || main.count === 0) return

  // 七宿能量均值：跟星宿详情同一个函数，时间变了数值跟着动
  const now = new Date()
  const beastEnergy = Math.round(
    [...main.names].reduce((sum, _, i) => sum + mansionEnergy(main.offset + i, now), 0) / 7)

  const natalHere = natal.filter(pillar => main.branches.includes(pillar.gz[1]))
  const mainMansions = [...new Set(branches
    .filter(branch => main.branches.includes(branch))
    .flatMap(branch => BRANCH_MANSIONS[branch] ?? []))]
  const others = branches
    .filter(branch => !main.branches.includes(branch))
    .map(branch => `${(BRANCH_MANSIONS[branch] ?? []).map(name => `${name}宿`).join(' · ')}（${branch}）`)

  const section = document.createElement('section')
  section.id = 'h5-guardian'
  section.className = 'rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm'
  section.setAttribute('aria-label', '守护神兽与守护星宿')
  section.innerHTML = `
    <div class="flex items-center justify-between gap-gutter-sm">
      <span class="font-title text-title-md text-dark-on-surface" data-design-text-token="title-md">守护神兽 · 四象分野</span>
      <span class="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container border border-dark-primary text-dark-primary shrink-0 whitespace-nowrap" data-design-text-token="label-sm">${main.direction}${main.name}</span>
    </div>
    <div class="flex items-center gap-gutter-sm">
      ${artwork(main)}
      <div class="flex flex-col gap-gutter-xs min-w-0">
        <span class="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">七宿 · ${main.names} · 能量均值 ${beastEnergy}</span>
        ${cell('本命归象', natalHere.length
          ? `${natalHere.map(pillar => `${pillar.name}（${pillar.gz}）`).join('、')} 归此象`
          : `本命四支不在本象，以${main.branches}之气间接影响`)}
      </div>
    </div>
    <div class="flex flex-col gap-gutter-xs">
      <span class="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">象义</span>
      <p class="font-body text-body-md text-dark-on-surface" data-design-text-token="body-md">${main.meaning}</p>
    </div>
    ${cell('守护星宿', mainMansions.map(name => `${name}宿`).join(' · '))}
    ${others.length ? `<p class="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">同盘星宿 · ${others.join(' · ')}</p>` : ''}`

  const heading = card.querySelector('.cosmic-heading')
  if (heading?.parentElement === card) heading.insertAdjacentElement('afterend', section)
  else card.prepend(section)
}