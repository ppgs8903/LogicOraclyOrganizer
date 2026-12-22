/**
 * @file web/src/h5/h5-pillar-impact.ts — 四柱详情卡里「对你意味着什么」这一行
 * @module web/h5
 * @why 四柱详情原来只有术语：日柱 · 丁卯（夫妻宫）/ 天乙贵人 · 文昌 / 乙木（偏印 · 主气）/
 *      木火相生，枭印贴身助旺 —— 全是定义，没一句说「这对我有什么用、我该干什么」。
 *      这里按当前柱的宫位 + 十神拼一行大白话：落在生活哪一块、容易怎样、可以怎么做。
 *      术语只做引子，主体是影响和动作；换柱时跟着变。
 * @deps 已有 DOM：#pillar-detail 里的 #pd-title（宫位）、#pd-hidden（藏干 · 十神）、#pd-impact（本模块写入）
 * @used-by web/src/pages/H5Page.tsx
 */

/** 宫位 → 管生活哪一块 */
const PALACE: Record<string, string> = {
  年: '年柱管长辈与出身的底子，很多事从家里给的起点就定下了',
  月: '月柱管父母和你立足的平台，事业环境、团队氛围都落在这',
  日: '日柱看你本人和亲密关系这一面，性格怎么想、和伴侣怎么处，都从这里看',
  时: '时柱管子女和后半程的落点，长期打算与晚年安排都看这一宫',
}

/** 十神 → 你容易走的路 + 具体可做的动作 */
const TEN_GOD: Record<string, { trait: string; todo: string }> = {
  正印: { trait: '吃学习和庇护这口饭，遇事先找靠山再自己扛', todo: '把该补的学历证照补上，把要借的力借到手，别硬撑' },
  偏印: { trait: '脑子转得快、偏门学得快，但容易想太多不肯落地', todo: '把想法做成一个能拿出来见人的小东西，先落地再谈对错' },
  食神: { trait: '靠输出吃饭，作品、内容、手艺是你的底气', todo: '固定节奏往外发东西，别等状态好了才动手' },
  伤官: { trait: '口才和才华外露，容易看不上规则而先顶上去', todo: '把反对意见写成方案再提，话留一半，事反而更容易成' },
  正官: { trait: '在名分和规矩里立身，位置坐正了才发挥得开', todo: '该争的位置正面去争，把职级和责任谈清楚' },
  七杀: { trait: '扛压是你的强项，但容易把自己逼到没退路', todo: '主动接有硬指标的事，同时留好退路，不要全押' },
  正财: { trait: '挣的是踏实钱，喜欢把账算得清', todo: '把现金和合同理清，能签的先签下来，别只算不做' },
  偏财: { trait: '机会财走得快，敢下注也容易漏财', todo: '给每笔投入设上限，赚到先落袋，别滚着投' },
  比肩: { trait: '靠同辈和朋友成事，也容易和人分利起摩擦', todo: '合伙前把规则写死、把分成说清，先小人后君子' },
  劫财: { trait: '竞争中冲得出去，但容易替人扛账', todo: '别替人担保、别借名头，钱和人情分开记' },
}

/** 取 #pillar-detail 里已经渲染好的文字 */
const textOf = (id: string) => document.getElementById(id)?.textContent?.trim() ?? ''

/** 生成「对你」这一行 */
function buildImpact() {
  const title = textOf('pd-title')      // 日柱 · 丁卯（夫妻宫）
  const hidden = textOf('pd-hidden')    // 乙木（偏印 · 主气）
  if (!title || !hidden) return { impact: '', action: '' }

  const palaceKey = title.match(/(年|月|日|时)柱/)?.[1] ?? ''
  const godKey = Object.keys(TEN_GOD).find(name => hidden.includes(name)) ?? ''
  const god = godKey ? TEN_GOD[godKey] : undefined

  const impact = [PALACE[palaceKey] ? `${PALACE[palaceKey]}。` : '', god ? `这一宫坐${godKey} —— ${god.trait}。` : '']
    .filter(Boolean)
    .join('')
  return { impact, action: god ? `可以这么做：${god.todo}。` : '' }
}

/**
 * 在四柱详情卡里补一行「对你意味着什么」。
 *
 * @side-effects 写 #pd-impact 的 textContent；监听 #pd-title / #pd-hidden 变化（换柱时重算，幂等）
 */
export function installPillarImpact() {
  const target = document.getElementById('pd-impact')
  const title = document.getElementById('pd-title')
  const hidden = document.getElementById('pd-hidden')
  if (!target || !title || !hidden) return

  const render = () => {
    const { impact, action } = buildImpact()
    if (!impact) return
    // 两个同级小标签：先讲「对你意味着什么」，再讲「可以这么做」—— 定义只占半句，重点落在行动
    const block = (label: string, body: string) => `<div class="flex flex-col gap-gutter-xs">
      <span class="font-label text-label-sm text-dark-primary">${label}</span>
      <p class="font-body text-body-md text-dark-on-surface">${body}</p>
    </div>`
    const markup = block('对你', impact) + (action ? block('可以这么做', action.replace(/^可以这么做：/, '')) : '')
    if (target.innerHTML !== markup) target.innerHTML = markup
  }
  render()

  const observer = new MutationObserver(render)
  observer.observe(title, { childList: true, characterData: true, subtree: true })
  observer.observe(hidden, { childList: true, characterData: true, subtree: true })
}