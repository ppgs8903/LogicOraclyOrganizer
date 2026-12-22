/**
 * @file web/src/h5/facts.ts — 界面要显示的派生文案（唯一一处把命盘数据翻成人话的地方）
 * @module web/h5
 * @why 页头、四柱卡、合盘卡这些地方原来直接写死「林致远 · 丁火」「壬申 戊申 丁卯 丁未」。
 *      真实排盘接进来后，这些显示值必须跟着 chart.ts 的容器走，所以统一收在这里，
 *      组件只调用函数，不再出现写死的命主信息。
 * @deps @/h5/chart 的 natal / energy / favored / subject
 * @used-by ChartSection / PageShell / CompatSection / ReadingSection / h5-compat 等
 */
import { branchElement, cycles, energy, favored, liunian, liuyue, natal, palaces, stemElement, subject } from '@/h5/chart'
import { liuyueOfYear } from '@/lib/bazi'
import { evaluatePattern } from '@/lib/patterns'
import { hasEntered } from '@/lib/store'

const ELEMENT_CLASS = ['text-wuxing-wood', 'text-wuxing-fire', 'text-wuxing-earth', 'text-wuxing-metal', 'text-wuxing-water']

/** 天干 → 五行配色类（和设计 token 对齐） */
export const ganClass = (gan: string) => ELEMENT_CLASS[stemElement(gan)] ?? ELEMENT_CLASS[0]

/** 地支 → 五行配色类 */
export const zhiClass = (zhi: string) => ELEMENT_CLASS[branchElement(zhi)] ?? ELEMENT_CLASS[0]

/** 柱名 → data-pillar 的值（年柱 → year） */
export const pillarKey = (name: string) =>
  name.startsWith('年') ? 'year' : name.startsWith('月') ? 'month' : name.startsWith('时') ? 'hour' : 'day'

/** 「林致远 · 丁火」—— 页头那颗胶囊 */
export const profilePillText = () => (hasEntered() ? `${subject.name} · ${subject.dayMaster}` : '未填写生辰')

/** 「林致远 · 命盘」—— 命盘屏的眉标 */
export const chartKickerText = () => (hasEntered() ? `${subject.name} · 命盘` : '示例命盘 · 未填写生辰')

/** 乾 / 坤 */
export const genderLabel = () => (subject.gender === 'female' ? '坤' : '乾')

/** 日主 + 乾坤，如「丁火 · 乾」 */
export const dayMasterLine = () => `${subject.dayMaster} · ${genderLabel()}`

/** 四柱干支一行：壬申 戊申 丁卯 丁未 */
export const pillarLine = () => natal.map(pillar => pillar.gz).join(' ')

/** 喜忌一行：喜木火 · 忌金水 */
export const favoredLine = () => `喜${favored.yong}${favored.joy} · 慎用${favored.avoid}`

/** 「1992-08-19 14:15 · 116.40°E（真太阳时 13:58，-17 分）」—— 命盘卡的太阳行 */
export const solarLine = () => {
  const base = `${subject.solarText} · ${Number(subject.longitude ?? 120).toFixed(2)}°E`
  if (!subject.solarOffset) return base
  const offset = `${subject.solarOffset > 0 ? '+' : ''}${subject.solarOffset} 分`
  return `${base}（真太阳时 ${subject.trueSolarText?.split(' ')[1] ?? ''}，${offset}）`
}

/** 「6 岁 4 个月起运」 */
export const qiyunText = () => subject.qiyunText

/** 五行占比一行：木 7.9% · 火 19.8% … */
export const energyLine = () => energy.map(item => `${item.name} ${item.value}%`).join(' · ')

/** 十神 → 一句「主什么」 */
const TEN_GOD_SHORT: Record<string, string> = {
  正官: '主规矩与名分', 七杀: '主压力与竞争', 正印: '主庇护与学习', 偏印: '主偏才与独见',
  正财: '主实得与经营', 偏财: '主机会与流动', 食神: '主输出与福气', 伤官: '主才华与锋芒',
  比肩: '主自立与同辈', 劫财: '主争夺与合伙', 日主: '主自身',
}

/** 柱 → 宫位名 */
export const palaceName = (key: string) =>
  key === 'year' ? '祖上宫' : key === 'month' ? '父母宫' : key === 'hour' ? '子女宫' : '夫妻宫'

/** 四柱详情卡的标题：日柱 · 丁卯（夫妻宫） */
export const pillarTitle = (key: string) => {
  const pillar = natal.find(item => pillarKey(item.name) === key) ?? natal[2]
  return `${pillar.name} · ${pillar.gz}（${palaceName(key)}）`
}

/** 四柱详情卡的神煞标签：天乙贵人 · 文昌；没有就是「—」 */
export const pillarStars = (key: string) => {
  const pillar = natal.find(item => pillarKey(item.name) === key) ?? natal[2]
  return pillar.shensha?.length ? pillar.shensha.join(' · ') : '—'
}

/** 四柱详情卡的藏干：乙木（偏印 · 主气） */
export const pillarHiddenText = (key: string) => {
  const pillar = natal.find(item => pillarKey(item.name) === key) ?? natal[2]
  return pillar.hiddenText ?? pillar.hidden
}

/** 四柱详情卡的宫位象义：卯木在夫妻宫，偏印主偏才与独见 */
export const pillarPalaceText = (key: string) => {
  const pillar = natal.find(item => pillarKey(item.name) === key) ?? natal[2]
  // 日柱天干的十神写的是「日主」，讲地支时要落到日支藏干的主气十神
  const god = pillar.god === '日主' ? (pillar.hiddenGods?.[0] ?? pillar.god) : pillar.god
  return `${pillar.zhi}宫坐${god}，${TEN_GOD_SHORT[god] ?? '各有所主'}`
}

/** 五类十神能量占比（供格局判专旺/从格用）：从 energy 占比按日主关系归组 */
const relationShares = () => {
  const order = ['木', '火', '土', '金', '水']
  const dayIndex = Math.max(0, order.indexOf(subject.dayMaster.slice(-1)))
  const share = (offset: number) => {
    const name = order[((dayIndex + offset) % 5 + 5) % 5]
    return (energy.find(item => item.name === name)?.value ?? 0) / 100
  }
  return { bijie: share(0), shishang: share(1), cai: share(2), guansha: share(3), yin: share(4) }
}

/** 当前命盘的格局分析（月令取格 + 透干 + 三层结构，规则在 lib/patterns.ts） */
const currentPattern = () => evaluatePattern({
  dayStem: natal[2]?.gan ?? '',
  dayElement: subject.dayMaster.slice(-1),
  monthZhi: natal[1]?.zhi ?? '',
  monthHidden: [...(natal[1]?.hidden ?? '')],
  monthHiddenGods: natal[1]?.hiddenGods ?? [],
  pillars: natal.map(pillar => ({ gan: pillar.gan, zhi: pillar.zhi, god: pillar.god, hiddenGods: pillar.hiddenGods ?? [] })),
  strength: subject.strength.includes('弱') ? 'weak' : subject.strength.includes('旺') ? 'strong' : 'balanced',
  shares: relationShares(),
})

/** 月令主气 → 格局名（伤官佩印 / 正官格 …），由规则表判定 */
export const patternName = () => currentPattern().name

/** 格局判语：取格依据 + 加分 + 破格，再落到日主强弱与喜用 */
export const patternVerdict = () => {
  const result = currentPattern()
  const day = natal[2]
  // 用/喜的作用方向随身强弱变化，措辞一律推测口吻（不下断语）
  const adjust = subject.strength.includes('旺')
    ? `日常可以多借${favored.yong}、${favored.joy}把劲往正事上用，${favored.avoid}偏重的时候多留个心眼。`
    : subject.strength.includes('中和')
      ? `取${favored.yong}${favored.joy}让气流通，不必大补。`
      : `日常可以多借${favored.yong}、${favored.joy}来帮一把，${favored.avoid}偏重的时候多留个心眼。`
  return `${result.verdict}` +
    `你的日主是${subject.dayMaster}，整体${subject.strength}（帮你的印星与比劫约占 ${Math.round(Number(subject.strengthRatio ?? 0) * 100)}%），` +
    `${adjust}` +
    (day ? `日支${day.zhi}藏${day.hiddenGods?.[0] ?? day.god}，${TEN_GOD_SHORT[day.hiddenGods?.[0] ?? day.god] ?? '贴身而立'}。` : '')
}

/** 喜用一句：取木为用、火为喜 */
export const favoredSentence = () => `取${favored.yong}为用、${favored.joy}为喜`

/** 天干 → 五行字 */
export const stemElementName = (gan: string) => ['木', '火', '土', '金', '水'][stemElement(gan)] ?? ''

/** 地支 → 五行字 */
export const branchElementName = (zhi: string) => ['木', '火', '土', '金', '水'][branchElement(zhi)] ?? ''

/** 每柱一句批语（替代原来写死的 pillarNotes） */
export const pillarNote = (index: number) => {
  const pillar = natal[index] ?? natal[3]
  if (!pillar) return ''
  const ganPart = pillar.god === '日主'
    ? `${pillar.gan}${stemElementName(pillar.gan)}是日主本人`
    : `${pillar.gan}${stemElementName(pillar.gan)}是${pillar.god}（${TEN_GOD_TRAIT[pillar.god] ?? '自有取象'}）`
  const zhiPart = `坐${pillar.zhi}${branchElementName(pillar.zhi)}${pillar.dishi ? `，状态在「${pillar.dishi}」位` : ''}`
  const hiddenPart = pillar.hiddenGods?.length ? `，藏${pillar.hiddenGods.join('、')}` : ''
  const starPart = pillar.shensha?.length ? `，兼${pillar.shensha.join('、')}` : ''
  return `${ganPart}，${zhiPart}${hiddenPart}${starPart}。`
}

/** 一步大运的一句批语（按真实十神与打分生成） */
export const luckNote = (index: number) => {
  const item = cycles[index]
  if (!item) return ''
  const tone = item.score >= 78 ? '这十年是能借力的阶段，可以主动往前走' : item.score >= 62 ? '整体平顺，稳扎稳打就好' : item.score >= 48 ? '会有些牵制，适合先守住手上的、再找机会' : '节奏偏紧，适合收一收、先稳住基本盘'
  return `${item.gz}运（${item.start}-${item.end}），${item.ganGod}当值 —— ${TEN_GOD_SHORT[item.ganGod] ?? '各有所主'}；${tone}。`
}

/** 流年一句：某年干支 + 十神 + 打分 */
export const yearNote = (index: number) => {
  const item = liunian[index]
  if (!item) return ''
  return `${item.year} ${item.gz}：${item.ganGod}之年，${item.score >= 70 ? '可进' : item.score >= 55 ? '平稳' : '宜守'}（规则模型 ${item.score} 分，非预测）`
}

/** 当前所处的大运 */
export const currentCycle = () => cycles.find(item => item.current) ?? cycles[0]

/** 五行 → 视觉主题名（对应 CSS 的 is-wood / is-fire …） */
const THEME: Record<string, string> = { 木: 'wood', 火: 'fire', 土: 'earth', 金: 'metal', 水: 'water' }

/** 相对日主的六亲组：0 比劫 / 1 食伤 / 2 财星 / 3 官星 / 4 印星 */
const GROUP_NAME = ['比劫', '食伤', '财星', '官星', '印星']

/**
 * 五行卡要显示的全部内容（用神/喜神/忌神 + 这股气从哪来 + 对你的意义）。
 *
 * @returns 与 chart.ts 的 energy 同序（木火土金水）的五张卡
 * @example elementFacts()[0] // { theme:'wood', role:'用神', effect:'卯中藏木', reason:'…' }
 */
export const elementFacts = () => {
  const dayElementIndex = ['木', '火', '土', '金', '水'].indexOf(subject.dayMaster.slice(-1))
  const stemNames = ['木', '火', '土', '金', '水']
  return energy.map(item => {
    const index = stemNames.indexOf(item.name)
    const offset = (index - (dayElementIndex >= 0 ? dayElementIndex : 0) + 5) % 5
    const isYong = item.name === favored.yong
    const isJoy = item.name === favored.joy
    // 中和盘不谈忌神：bazi 那边对中和也给了个 avoid（印），但正文说的是「不必大补」，
    // 卡片上再打「忌神」标签会自相矛盾，所以中和盘不显示这枚标签
    const isAvoid = item.name === favored.avoid && !subject.strength.includes('中和')
    const role = isYong ? '用神' : isJoy ? '喜神' : isAvoid ? '慎用' : GROUP_NAME[offset]
    const stemHit = natal.find(pillar => pillar.gan && stemNames[stemElement(pillar.gan)] === item.name)
    const zhiHit = natal.find(pillar => pillar.zhi && stemNames[branchElement(pillar.zhi)] === item.name)
    const effect = stemHit
      ? `${stemHit.gan}${item.name}透干`
      : zhiHit
        ? `${zhiHit.zhi}中藏${item.name}`
        : `只藏在藏干里`
    // 只有用神/喜神才有这枚小标签；没有就不带这个字段，
    // 否则渲染层拿到「存在但为 undefined」的属性会打印出 undefined
    const tag = isYong ? '扶助日主' : isJoy ? '同气相助' : ''
    const reason = `占 ${item.value}%，${isYong ? '是这张盘最需要补的气：多往这一头找机会、找人。' : isJoy ? '能帮身助气，可以顺势再加一点。' : isAvoid ? '偏重时容易添乱，宜守不宜再添。' : '力量中性，看年份引动。'}`
    return { theme: THEME[item.name] ?? 'wood', role, effect, reason, ...(tag ? { tag } : {}) }
  })
}

/** 十神 → 一句性格取象（给专题页用） */
const TEN_GOD_TRAIT: Record<string, string> = {
  正官: '讲规矩、重分寸，做事愿意按步骤来', 七杀: '扛得住压力，遇硬仗反而来劲',
  正印: '学得进去，也愿意被人照拂', 偏印: '偏门学得快，脑子转得比手快',
  正财: '算得清账，愿意攒稳当的钱', 偏财: '机会嗅觉灵，来钱的路子多',
  食神: '有口福也有输出，做事不硬来', 伤官: '表达锋利，不吃旧规矩那一套',
  比肩: '靠自己，认兄弟', 劫财: '敢争敢抢，合伙要留心', 日主: '认自己那一套',
}

/** 五行 → 方位 / 色系 / 行业（用神喜神直接映射成参考建议） */
const ELEMENT_DIRECTION: Record<string, string> = { 木: '正东', 火: '正南', 土: '中宫 · 西南', 金: '正西', 水: '正北' }
const ELEMENT_COLOR: Record<string, string> = { 木: '青绿', 火: '赤红', 土: '土黄', 金: '白银', 水: '玄黑' }
const ELEMENT_INDUSTRY: Record<string, string> = { 木: '文创 · 教育', 火: '传媒 · 能源', 土: '地产 · 农业', 金: '金融 · 制造', 水: '贸易 · 物流' }

/** 胎元 / 命宫 / 身宫 / 旬空 */
export const palacesOf = () => palaces

/** 一股五行相对日主是「印/比劫/食伤/财/官」里的哪一组 */
export const groupOfElement = (name: string) => {
  const order = ['木', '火', '土', '金', '水']
  const dayIndex = order.indexOf(subject.dayMaster.slice(-1))
  const index = order.indexOf(name)
  if (dayIndex < 0 || index < 0) return ''
  return GROUP_NAME[(index - dayIndex + 5) % 5]
}

/** 出生月份一行：申月 · 帮身偏弱（原「得令」） */
export const monthLine = () => {
  const month = natal.find(item => pillarKey(item.name) === 'month') ?? natal[1]
  const level = subject.strength.includes('弱') ? '偏弱' : subject.strength.includes('旺') ? '偏旺' : '适中'
  return `${month?.zhi ?? ''}月 · 帮身${level}`
}

/** 地支里的根一行：日主在哪些地支有同气之根（原「得地」） */
export const rootLine = () => {
  const dayElement = subject.dayMaster.slice(-1)
  const roots = natal.filter(pillar => (pillar.hidden ?? '').split('').some(stem => branchElementName(stem) === dayElement))
  const level = roots.length >= 2 ? '根气足' : roots.length === 1 ? '有一点根' : '根气弱'
  return `${roots.map(pillar => pillar.zhi).join('、') || '地支无根'} · ${level}`
}

/** 天干上的帮手一行：比劫 / 印星落在哪几柱（原「得助」） */
export const supportLine = () => {
  const helpers = natal.filter(pillar => ['比肩', '劫财', '正印', '偏印'].includes(pillar.god)
    || (pillar.hiddenGods ?? []).some(god => ['比肩', '劫财', '正印', '偏印'].includes(god)))
  const level = helpers.length >= 3 ? '帮手多' : helpers.length === 2 ? '帮手中等' : helpers.length === 1 ? '帮手少' : '缺少帮手'
  return `${helpers.map(pillar => pillar.gz).join('、') || '—'} · ${level}`
}

/**
 * 第一用神那一格的说明文字。
 *
 * 身弱时用神取印（生我），是「补气」不是「通关」—— 通关指两股相克的气中间架桥，
 * 这里用印比的说法更准；groupOfElement 取不到时只写「用神」。
 */
export const yongGroup = () => {
  const group = groupOfElement(favored.yong)
  return group ? `${group}·生扶` : '用神'
}

/** 第二喜神那一格的说明文字（帮身之气） */
export const joyGroup = () => {
  const group = groupOfElement(favored.joy)
  return group ? `${group}·帮身` : '喜神'
}

/** 神煞胶囊：天乙贵人 · 卯 */
export const shenshaChips = () =>
  natal.flatMap(pillar => (pillar.shensha ?? []).map(star => `${star} · ${pillar.zhi}`)).slice(0, 5)

/** 利好方位（用神在前） */
export const luckyDirections = () => `${ELEMENT_DIRECTION[favored.yong] ?? ''} · ${ELEMENT_DIRECTION[favored.joy] ?? ''}`

/** 参考色系 */
export const luckyColors = () => `${ELEMENT_COLOR[favored.yong] ?? ''} · ${ELEMENT_COLOR[favored.joy] ?? ''}`

/** 契合行业 */
export const luckyIndustries = () => `${ELEMENT_INDUSTRY[favored.yong] ?? ''} · ${ELEMENT_INDUSTRY[favored.joy] ?? ''}`

/**
 * 五个专题（性格 / 事业 / 财运 / 婚姻 / 身心）的解读，全部按这张盘现算。
 *
 * @returns 以 topic 为键的解读对象，字段与参考稿的 readings 一致
 * @example topicReadings().career.summary
 *
 * 原则：只讲这张盘里真有的东西（日主、月令十神、日支、财官印数量、当前大运），
 * 不写「教科书定义」，也不编具体事件。
 */
export const topicReadings = () => {
  const monthPillar = natal[1]
  const dayPillar = natal[2]
  const hourPillar = natal[3]
  const monthGod = monthPillar?.god ?? ''
  const dayGod = dayPillar?.god ?? ''
  /** 日支自己的十神：日柱天干是「日主」，讲夫妻宫（日支）要取日支藏干主气 */
  const dayBranchGod = dayPillar?.hiddenGods?.[0] ?? dayGod
  const { strongest, weakest } = extremeElements()
  const dayElement = subject.dayMaster.slice(-1)
  const hasOfficer = natal.some(item => ['正官', '七杀'].includes(item.god) || (item.hiddenGods ?? []).some(god => god === '正官' || god === '七杀'))
  const hasWealth = natal.some(item => ['正财', '偏财'].includes(item.god) || (item.hiddenGods ?? []).some(god => god === '正财' || god === '偏财'))
  const hasSeal = natal.some(item => ['正印', '偏印'].includes(item.god) || (item.hiddenGods ?? []).some(god => god === '正印' || god === '偏印'))
  const wealthCount = natal.filter(item => ['正财', '偏财'].includes(item.god)).length
  const cycle = currentCycle()
  const weak = subject.strength.includes('弱')

  return {
    personality: {
      title: `${dayElement}气之人 · ${monthGod}当令`,
      basis: `${subject.dayMaster} · ${patternName()}`,
      summary: `你是${subject.dayMaster}日主，${TEN_GOD_TRAIT[dayGod] ?? '自有主张'}；月柱${monthPillar?.gz ?? ''}${monthGod}管外面的世界，` +
        `所以你在外面${TEN_GOD_TRAIT[monthGod] ?? '按自己的方式来'}。日支${dayPillar?.zhi ?? ''}是最近的自己，` +
        `两处合起来看，你${subject.strength.includes('弱') ? '力气不算足，靠人和事来托' : '底气够，敢先动'}。`,
      strength: `撑住你的是${favored.yong}${favored.joy}：${groupOfElement(favored.yong)}得力，有人有路。`,
      advice: `遇${favored.avoid}旺的年月先减事，力气留给${favored.yong}${favored.joy}。`,
    },
    career: {
      title: hasOfficer ? '有官有印 · 可担名分' : '靠手艺立身 · 少走官道',
      basis: `${monthGod}当令 · ${hasSeal ? '印星护身' : '印弱靠人'}`,
      summary: `月令${monthGod}${TEN_GOD_TRAIT[monthGod] ? `（${TEN_GOD_TRAIT[monthGod]}）` : ''}，` +
        `${hasOfficer ? '盘里有官杀，适合在有规则、有层级的地方往上走：大机构、专业岗、带团队都算。' : '盘里官杀不显，靠专业手艺和作品说话，比在体制内熬资历更快。'}` +
        `当前走${cycle?.gz ?? ''}运（${cycle?.start ?? ''}-${cycle?.end ?? ''}），${cycle?.ganGod ?? ''}当值，${(cycle?.score ?? 0) >= 62 ? '这十年是能借力的。' : '这十年宜守成、少折腾。'}`,
      strength: `${hasSeal ? '有印护着，遇坎有人替你说句话，贵人多在上级或长辈。' : '印星薄，靠自己做出来的成绩说话。'}`,
      advice: `把力用在${favored.yong}${favored.joy}：${ELEMENT_INDUSTRY[favored.yong] ?? ''}这条路更合你。`,
    },
    wealth: {
      title: wealthCount ? `财星${wealthCount}处 · ${weak ? '身弱要慢慢担' : '担得住财'}` : '财不露干 · 靠积累',
      basis: `${hasWealth ? '财星入局' : '财藏不透'} · ${subject.strength}`,
      summary: `你的财${hasWealth ? '在盘里是看得见的，来源不止一条' : '藏在支里，不明显但耐攒'}，` +
        `但${weak ? '身偏弱，财大反而压人——先把自己变强，钱才跟着来。' : '身有力，敢上量，也扛得住波动。'}`,
      strength: `${strongest.name}占 ${strongest.value}%，是盘里最旺的一股气，钱的事多从这头来。`,
      advice: `传统取象上，${favored.avoid}旺的年份宜保守；${favored.yong}${favored.joy}旺的时候相对适合规划投入（不构成投资建议）。`,
    },
    marriage: {
      title: `夫妻宫${dayPillar?.zhi ?? ''} · ${dayBranchGod}`,
      basis: `日支${dayPillar?.zhi ?? ''}${dayBranchGod} · ${dayPillar?.shensha?.join('、') || '无特别神煞'}`,
      summary: `日支是夫妻宫，坐${dayPillar?.zhi ?? ''}（藏${dayBranchGod}，${TEN_GOD_SHORT[dayBranchGod] ?? '自有取象'}），` +
        `${TEN_GOD_TRAIT[dayBranchGod] ?? ''}——这一面会带进亲密关系里。` +
        `${dayPillar?.shensha?.length ? `宫上还有${dayPillar.shensha.join('、')}，感情里容易遇到能帮你的人。` : ''}` +
        `时柱${hourPillar?.gz ?? ''}看后半段，${hourPillar?.god ?? ''}${TEN_GOD_SHORT[hourPillar?.god ?? ''] ? `（${TEN_GOD_SHORT[hourPillar?.god ?? '']}）` : ''}。`,
      strength: '你更在意能不能说得进去话，而不是形式上的热闹。',
      advice: '遇事直说需求，别让对方猜；情绪上来的当天不聊长期决定。',
    },
    health: {
      title: '身心节律 · 张弛有度',
      basis: `${strongest.name}旺 · ${weakest.name}薄（传统取象）`,
      summary: `这张盘${strongest.name}最旺（${strongest.value}%）、${weakest.name}最薄（${weakest.value}%），只是五行分布的取象，` +
        '不用来推断体质或疾病。能观察的是你的节奏：气偏一边时，人容易一直用一个方式使劲。',
      strength: '以可观察的作息记录为准，而不是用命盘推断健康。',
      advice: `每周留一段能改期的休息，按实际精力排任务；身体不适请及时找专业评估。`,
    },
  }
}

/** 六合 / 六冲（判流年与日支、月支的关系） */
const HE_PAIRS: [string, string][] = [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']]
const CHONG_PAIRS: [string, string][] = [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']]

/** 十神 → 流年的「利」与「忌」两句话 */
const YEAR_GAIN: Record<string, string> = {
  正官: '官星当值，责任与名分往上走，适合把事做成正式的一份。', 七杀: '杀星压来，硬仗能打出位置，但别硬扛到底。',
  正印: '印星护身，适合学习、签约、找靠山。', 偏印: '偏印当值，思路偏门好用，合同细节多看两遍。',
  正财: '传统取象上财星透出，正业回报相对稳，适合谈长期规划。', 偏财: '偏财当值，机会来得快，别把杠杆加上去。',
  食神: '食神畅气，输出顺畅、口福也好，适合发布作品。', 伤官: '伤官锋利，才华冒头，说话留三分余地。',
  比肩: '比肩帮身，团队能配合，合伙事项先说清分账。', 劫财: '传统取象上劫财当值，宜留意花销，大额支出缓三天。',
}
const YEAR_CARE: Record<string, string> = {
  正官: '官星压身，别把标准定到做不到的高度。', 七杀: '压力集中，作息先稳住。',
  正印: '容易依赖外援，自己那一步要跟上。', 偏印: '想得多做得少，先做一个小东西。',
  正财: '保守过头会错过窗口。', 偏财: '看不懂的机会先放一放。',
  食神: '舒服久了容易松劲。', 伤官: '话直伤人，尤其对上级。',
  比肩: '同辈竞争起摩擦，位置说清楚。', 劫财: '合伙与借贷都要白纸黑字。',
}

/**
 * 趋势屏的十年曲线：年份、干支、十神、利/忌，以及四个维度分数。
 *
 * @returns years（十个流年）与 scoresByDim（综合/事业/财运/情感四组分数）
 * @example trendSeries().scoresByDim.career.scores // [.., ..]
 *
 * 分数口径：以命盘给出的流年基础分为底，按当年十神与日支/月支的合冲做加减，
 * 四个维度各自一套权重，保证同一年在不同维度上不会完全一样。
 */
export const trendSeries = () => {
  const dayZhi = natal[2]?.zhi ?? ''
  const monthZhi = natal[1]?.zhi ?? ''
  const clamp = (value: number) => Math.max(30, Math.min(96, Math.round(value)))
  const relates = (pairs: [string, string][], zhi: string) =>
    pairs.some(([a, b]) => (a === zhi && (b === dayZhi || b === monthZhi)) || (b === zhi && (a === dayZhi || a === monthZhi)))

  const rows = liunian.map(item => {
    const zhi = item.gz[1] ?? ''
    const he = relates(HE_PAIRS, zhi)
    const chong = relates(CHONG_PAIRS, zhi)
    const god = item.ganGod
    const officer = god === '正官' || god === '七杀' || god === '正印' || god === '偏印'
    const output = god === '食神' || god === '伤官'
    const wealth = god === '正财' || god === '偏财'
    const peer = god === '比肩' || god === '劫财'
    return {
      yr: String(item.year),
      gz: item.gz,
      tenGod: god,
      gain: `${YEAR_GAIN[god] ?? `${god}当值，按本分做事就好。`}${he ? '（本年与日支/月支有合，走到人前更容易被接住。）' : ''}`,
      caution: `${YEAR_CARE[god] ?? '别把话说满。'}${chong ? '（本年与日支/月支相冲，变动多，决定晚三天再定。）' : ''}`,
      scores: {
        overall: clamp(item.score + (he ? 4 : 0) - (chong ? 5 : 0)),
        career: clamp(item.score + (officer ? 8 : output ? 4 : peer ? -3 : 0) + (he ? 3 : 0) - (chong ? 4 : 0)),
        wealth: clamp(item.score + (wealth ? 10 : output ? 6 : peer ? -6 : 0) - (chong ? 3 : 0)),
        relation: clamp(item.score + (he ? 9 : 0) - (chong ? 9 : 0) + (peer ? 2 : 0)),
      },
    }
  })

  const pick = (key: 'overall' | 'career' | 'wealth' | 'relation') => ({
    badge: (() => {
      const avg = rows.reduce((sum, row) => sum + row.scores[key], 0) / Math.max(1, rows.length)
      return avg >= 75 ? '本运上行' : avg >= 65 ? '平稳中进' : avg >= 55 ? '宜守成' : '宜低调'
    })(),
    scores: rows.map(row => row.scores[key]),
  })

  return {
    years: rows.map(({ yr, gz, tenGod, gain, caution }) => ({ yr, gz, tenGod, gain, caution })),
    scoresByDim: { overall: pick('overall'), career: pick('career'), wealth: pick('wealth'), relation: pick('relation') },
  }
}

/** 最旺 / 最薄的那两行 */
export const extremeElements = () => {
  const ranked = [...energy].sort((a, b) => b.value - a.value)
  return { strongest: ranked[0], weakest: ranked[ranked.length - 1] }
}

/** 十二月序（节气月，从寅月正月起） */
const MONTH_ORDER = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊']

/** 流月十神 → 当月一句取象（按月令当值十神论，不写死具体月份） */
const MONTH_GAIN: Record<string, string> = {
  正官: '官星当值，责任与名分上头，适合把事做成正式的一份。',
  七杀: '杀星压来，硬仗多，先稳住作息再出手。',
  正印: '印星护身，适合学习、签约、找靠山。',
  偏印: '偏印当值，思路偏门好用，合同细节多看两遍。',
  正财: '传统取象上财星透出，正业回报相对稳，适合谈长期规划。',
  偏财: '偏财当值，机会来得快，别把杠杆加上去。',
  食神: '食神畅气，输出顺畅，适合发布作品与谈合作。',
  伤官: '伤官锋利，才气冒头，说话留三分余地。',
  比肩: '比肩帮身，团队能配合，合伙事项先说清分账。',
  劫财: '传统取象上劫财当值，宜留意花销，大额支出缓三天。',
}

/** 一条流月（给运势屏的十二流月用） */
export type LiuYueRow = {
  /** 正月 / 二月 … 冬月 / 腊月 的单字序 */
  m: string
  /** 公历月份 1–12（节气月开始的那个公历月） */
  month: number
  gz: string
  score: number
  ganGod: string
  note: string
}

/**
 * 当年十二流月：直接取 bazi.computeChart 算出的 liuyue（干支按五虎遁排、分数按喜用神打分）。
 * 条数或内容随命盘变化，不再有写死的月份数组。
 *
 * @returns 十二个流月，顺序固定为正月（寅）→ 腊月（丑）
 * @example liuyueSeries()[0] // { m:'正', month:2, gz:'庚寅', score:78, ganGod:'正官', note:'正月庚寅 · …' }
 */
export const liuyueSeries = (year?: number): LiuYueRow[] => {
  const dayStem = natal[2]?.gan ?? ''
  // 传年份就按该年流年干支现算（趋势屏切换流年时流月跟着换年）；不传用当前年
  const rows = year && dayStem
    ? liuyueOfYear(year, dayStem, favored)
    : liuyue
  return rows.map((item, index) => {
    const m = MONTH_ORDER[index] ?? String(index + 1)
    const ganGod = item.ganGod || ''
    return {
      m,
      month: item.month,
      gz: item.gz,
      score: item.score,
      ganGod,
      note: `${m}月${item.gz} · ${ganGod}当值：${MONTH_GAIN[ganGod] ?? '按月令之气行事，先看时令再定进退。'}`,
    }
  })
}