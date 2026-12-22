/**
 * @file web/src/lib/patterns.ts — 八字格局分析（月令取格 + 透干 + 三层结构 + 特殊格局倾向）
 * @module web/lib
 * @why 原来的格局名是 facts.ts 里两三个 if 拼出来的（有印就配印），没有「哪条成立、哪条打折」的层次。
 *      参考同门项目 zhenyi-ziwei 的 analysis.js：每条格局写成规则表，
 *      逐条列「取格依据 / 可加分条件 / 容易起冲突的条件」，最后由这几层拼出分析文字。
 *      措辞一律用推测口吻（倾向 / 容易 / 值得留意），不下吉凶断语。
 * @deps 无（纯规则计算，输入来自 bazi 排盘结果）
 * @used-by web/src/h5/facts.ts（patternName / patternVerdict）
 */

/** 参与格局判定的一柱（只要十神信息） */
export type PatternPillar = {
  gan: string
  zhi: string
  /** 天干十神（日柱为「日主」） */
  god: string
  /** 藏干十神 */
  hiddenGods: string[]
}

/** 五行关系分组占比（来自五行能量占比，按日主关系归到五类十神） */
export type PatternShares = {
  /** 比劫（同我） */
  bijie: number
  /** 印（生我） */
  yin: number
  /** 食伤（我生） */
  shishang: number
  /** 财（我克） */
  cai: number
  /** 官杀（克我） */
  guansha: number
}

/** 格局判定输入 */
export type PatternInput = {
  dayStem: string
  /** 日主五行（木火土金水） */
  dayElement: string
  /** 月支 */
  monthZhi: string
  /** 月支藏干天干，[0] 是本气 */
  monthHidden: string[]
  /** 月支藏干十神，与 monthHidden 同序，[0] 是本气 */
  monthHiddenGods: string[]
  pillars: PatternPillar[]
  strength: 'weak' | 'strong' | 'balanced'
  /** 五类十神能量占比（0-1，可选；有值才判专旺/从格倾向） */
  shares?: PatternShares
}

/** 格局三层分析 */
export type PatternLayer = {
  /** 结构上是否基本顺（没有需要留意的冲突项） */
  formed: boolean
  /** 结构偏顺 / 有几处拉扯 */
  status: string
  /** 取格依据 */
  reasons: string[]
  /** 可加分条件 */
  bonus: string[]
  /** 需要留意的冲突项 */
  breaking: string[]
}

/** 一条格局的分析结果 */
export type PatternResult = {
  /** 格局名（伤官佩印 / 正官格 …） */
  name: string
  /** 取格所用的十神（透干取中气时可能不是本气） */
  basis: string
  layer: PatternLayer
  /** 一句可读分析（推测口吻） */
  verdict: string
  /** 给这张盘的一条可执行建议 */
  advice: string
}

/** 地支 → 五行（判化气/专旺时用） */
const ZHI_ELEMENT: Record<string, string> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
}

/** 天干五合 → 化神 */
const STEM_COMBINE: Record<string, [string, string]> = {
  甲: ['己', '土'], 己: ['甲', '土'],
  乙: ['庚', '金'], 庚: ['乙', '金'],
  丙: ['辛', '水'], 辛: ['丙', '水'],
  丁: ['壬', '木'], 壬: ['丁', '木'],
  戊: ['癸', '火'], 癸: ['戊', '火'],
}

/** 各格局对应的一条可执行建议（口语化，不下断语） */
const PATTERN_ADVICE: Record<string, string> = {
  正官格: '适合走流程、立名分的事：把职责和标准说清楚，遇事先找制度或前辈兜底。',
  七杀格: '硬仗可以接，但要给自己留退路：先定止损线和恢复节奏，别一口气扛到底。',
  正财格: '钱靠长期和制度做出来：记清账、定好分配，合伙先小人后君子。',
  偏财格: '机会来得快，别加杠杆：看得懂的先做小，看不懂的先放过。',
  食神格: '输出是你的抓手：把作品和节奏固定下来，别停在想法里。',
  伤官格: '先做出来再开口，说话留三分余地，锋芒用在事情上。',
  伤官佩印: '才华配上分寸：遇到冲突先沉淀再表达，找个靠谱的人帮你把关。',
  伤官生财: '把才华直接换成作品或收入，少在口舌上耗力气。',
  伤官驾杀: '敢冲也能担责，但要挑值得打的仗，别为面子硬扛。',
  正印格: '靠学习和靠山积累：找一个能长期带你的人或体系，把长期的事先铺开。',
  偏印格: '思路偏门好用：想法落成一个小作品，别只在脑子里转。',
  建禄格: '力气要用在有反馈的地方：定个能验收的目标，别跟同辈硬耗。',
  阳刃格: '冲劲最强的时候先想后果：给自己设一条刹车线。',
  月劫格: '靠自己的同时留一条协作的路：钱和功劳先说清。',
}

/** 专旺格名：依日主五行 */
const ZHUANWANG: Record<string, string> = { 木: '曲直格', 火: '炎上格', 土: '稼穑格', 金: '从革格', 水: '润下格' }

/** 统计整张盘里某个十神出现的次数（天干 + 藏干） */
function godCount(input: PatternInput) {
  const counts = new Map<string, number>()
  const bump = (god: string) => {
    if (!god || god === '日主') return
    counts.set(god, (counts.get(god) ?? 0) + 1)
  }
  for (const pillar of input.pillars) {
    bump(pillar.god)
    pillar.hiddenGods.forEach(bump)
  }
  return (names: string[]) => names.reduce((sum, name) => sum + (counts.get(name) ?? 0), 0)
}

/**
 * 取格：月令本气透干取本气；本气不透而中气/余气透干，则取透出的那一位（子平「有透取透」）。
 *
 * @returns 取格用的十神下标与十神名
 */
function pickMonthGod(input: PatternInput) {
  const others = input.pillars.filter(pillar => pillar.god !== '日主').map(pillar => pillar.gan)
  const stems = input.monthHidden ?? []
  const gods = input.monthHiddenGods ?? []
  const mainStem = stems[0]
  const mainRevealed = Boolean(mainStem && others.includes(mainStem))
  const revealedIndex = stems.findIndex((stem, i) => i > 0 && others.includes(stem))
  const index = !mainRevealed && revealedIndex > 0 ? revealedIndex : 0
  return { index, god: gods[index] || gods[0] || '本气', revealed: index === 0 ? mainRevealed : true }
}

/**
 * 按月令取格，再列「取格依据 / 可加分条件 / 需要留意的冲突项」。
 * 另判专旺、从格倾向（看五类十神能量占比），以及天干合化的可能性提示。
 *
 * 口径来源：子平法「月令取格」，成格看财官印食是否得用，冲突看冲克与混杂。
 * 全程只做结构与倾向分析，不下吉凶断语。
 *
 * @param input 命盘四柱十神与身强弱
 * @returns 格局名、三层分析与一句分析判语
 * @side-effects 无
 * @example
 *   evaluatePattern(input).name // '伤官佩印'
 */
export function evaluatePattern(input: PatternInput): PatternResult {
  const count = godCount(input)
  const has = (names: string[]) => count(names) > 0
  const monthGod = pickMonthGod(input).god
  const yangStem = '甲丙戊庚壬'.includes(input.dayStem)
  const strong = input.strength === 'strong'

  const reasons: string[] = []
  const bonus: string[] = []
  const breaking: string[] = []
  let name = `${monthGod}格`

  // ── 特殊格局倾向：同类（比劫+印）能量极旺/极弱时先看专旺与从格 ──
  const shares = input.shares
  const selfShare = shares ? shares.bijie + shares.yin : 0
  if (shares && selfShare >= 0.8) {
    name = `${ZHUANWANG[input.dayElement] ?? '专旺格'}倾向`
    reasons.push(`帮你的力量（印星与比劫）合计约占 ${Math.round(selfShare * 100)}%，气势几乎都聚在日主一行`)
    bonus.push('专旺成势的关键在顺其气势（泄之、生之），不宜逆着来')
    if (has(['正官', '七杀'])) breaking.push('官杀零星出现时，气势容易被打断')
    return finish(name, monthGod, reasons, bonus, breaking)
  }
  if (shares && selfShare > 0 && selfShare <= 0.15) {
    const groups: [string, number][] = [
      ['从杀倾向', shares.guansha],
      ['从财倾向', shares.cai],
      ['从儿倾向', shares.shishang],
    ]
    groups.sort((a, b) => b[1] - a[1])
    name = groups[0][1] - groups[1][1] < 0.05 ? '从势倾向' : groups[0][0]
    reasons.push(`帮你的力量（印星与比劫）合计仅约 ${Math.round(selfShare * 100)}%，日主无根无帮，气势几乎都倒向他行`)
    bonus.push('从格看的是顺势：所从那一行的力量越纯、越稳，结构越清')
    if (selfShare > 0.08) breaking.push('同类虽弱仍有余气，从势容易「从得不够干净」')
    return finish(name, monthGod, reasons, bonus, breaking)
  }

  // ── 常规月令取格 ──
  switch (monthGod) {
    case '正官':
      reasons.push(`生在${input.monthZhi}月，月令主气是正官——重规矩、担责任这一类能量当令`)
      if (has(['正财', '偏财'])) bonus.push('财星生官，财路可以托着名分')
      if (has(['正印', '偏印'])) bonus.push('印星护官，遇事容易有人兜底')
      if (strong) bonus.push('身强较能任官，担得起位置与责任')
      if (has(['伤官']) && !has(['正印', '偏印'])) breaking.push('若见伤官又无印制，锋芒容易顶撞规矩')
      if (has(['七杀'])) breaking.push('官杀并见时，权责容易分不清')
      break

    case '七杀':
      reasons.push(`生在${input.monthZhi}月，月令主气是七杀——压力与竞争这一类能量当令`)
      if (has(['食神'])) bonus.push('食神制杀，压力较能转成本事')
      if (has(['正印', '偏印'])) bonus.push('印星化杀，压力较能转成靠山')
      if (strong) bonus.push('身强较能扛杀，硬仗里立得住')
      if (!strong && count(['七杀']) >= 2) breaking.push('杀重身轻时，压力容易超出承受面')
      if (!has(['食神', '伤官']) && !has(['正印', '偏印'])) breaking.push('既无制也无化时，压力容易直落身上')
      break

    case '正财':
    case '偏财':
      reasons.push(`生在${input.monthZhi}月，月令主气是${monthGod}——经营与实得这一类能量当令`)
      if (has(['食神', '伤官'])) bonus.push('食伤生财，较能把本事换成实得')
      if (strong) bonus.push('身强较能任财，担得住量与波动')
      if (!strong) breaking.push('身偏弱而财偏重时，容易为钱耗神')
      if (count(['比肩', '劫财']) >= 2) breaking.push('比劫多时，合伙与借贷宜先把规则说清')
      break

    case '食神':
      reasons.push(`生在${input.monthZhi}月，月令主气是食神——输出与福气这一类能量当令`)
      if (has(['正财', '偏财'])) bonus.push('食神生财，作品较能变成收入')
      if (strong) bonus.push('身强食旺，力气较有地方使')
      if (has(['偏印'])) breaking.push('偏印同现时，想法容易被自己压回去')
      break

    case '伤官':
      reasons.push(`生在${input.monthZhi}月，月令主气是伤官——才华与锋芒这一类能量当令`)
      if (has(['正印', '偏印'])) {
        name = '伤官佩印'
        bonus.push('伤官佩印，才气较有分寸收得住')
      } else if (has(['正财', '偏财'])) {
        name = '伤官生财'
        bonus.push('伤官生财，锋芒较能往做事上使')
      } else if (has(['七杀'])) {
        name = '伤官驾杀'
        bonus.push('伤官驾杀，敢冲也较能担责')
      }
      if (has(['正官']) && !has(['正印', '偏印'])) breaking.push('伤官见官又无印制时，锋芒容易撞上规矩')
      break

    case '正印':
    case '偏印':
      reasons.push(`生在${input.monthZhi}月，月令主气是${monthGod}——庇护与学习这一类能量当令`)
      if (has(['正官', '七杀'])) bonus.push('官印相生，名分与靠山较能连成一路')
      if (input.strength === 'weak') bonus.push('身弱得印，较有人托着、学得进去')
      if (has(['正财', '偏财'])) breaking.push('财印并见时，现实开销容易压住长线积累')
      break

    case '比肩':
    case '劫财': {
      name = monthGod === '比肩' ? '建禄格' : yangStem ? '阳刃格' : '月劫格'
      reasons.push(`生在${input.monthZhi}月，月令主气是${monthGod}——同类当令，按例取${name}`)
      if (has(['正官', '七杀'])) bonus.push('有官杀制身，力气较有方向')
      if (has(['食神', '伤官'])) bonus.push('有食伤泄秀，才气较有出口')
      if (has(['正财', '偏财'])) bonus.push('有财星得用，力气较能换来实得')
      if (!has(['正官', '七杀', '食神', '伤官', '正财', '偏财'])) breaking.push('无制无泄无财时，力气容易没处使')
      break
    }

    default:
      reasons.push(`生在${input.monthZhi}月，月令主气是${monthGod}`)
  }

  // ── 天干合化可能性提示（日干与月干/时干相合，且化神正得月令） ──
  const monthElement = ZHI_ELEMENT[input.monthZhi] ?? ''
  for (const [label, gan] of [['月干', input.pillars[1]?.gan], ['时干', input.pillars[3]?.gan]] as [string, string | undefined][]) {
    const pair = gan ? STEM_COMBINE[input.dayStem] : undefined
    if (pair && gan === pair[0] && pair[1] === monthElement) {
      bonus.push(`日干与${label}${gan}相合、化神${pair[1]}又得月令，若合化成立则带化气格的味道`)
      break
    }
  }

  return finish(name, monthGod, reasons, bonus, breaking)
}

/** 把三层分析拼成推测口吻的分析判语 */
function finish(name: string, basis: string, reasons: string[], bonus: string[], breaking: string[]): PatternResult {
  const formed = breaking.length === 0
  const status = formed ? '结构偏顺' : '有几处拉扯'
  const layer: PatternLayer = { formed, status, reasons, bonus, breaking }
  const advice = PATTERN_ADVICE[name]
    ?? (name.startsWith('从') ? '顺着大势走更省力：看清哪条路阻力小，把力气用在一条线上。'
      : name.endsWith('倾向') ? '顺着气势走更省力：别硬拧，把资源集中到最擅长的一件事上。'
        : '按月令的主气找一条主线来做，别四处平均用力。')
  const layerText = [
    `判断依据：${reasons.join('；')}。`,
    bonus.length ? `加分项：${bonus.join('；')}。` : '',
    breaking.length ? `要留意：${breaking.join('；')}。` : '要留意：暂未见明显冲突。',
  ].filter(Boolean).join('')
  return {
    name,
    basis,
    layer,
    advice,
    verdict: `从出生月份看，这张盘倾向「${name}」（${status}，供参考）。${layerText}建议：${advice}`,
  }
}
