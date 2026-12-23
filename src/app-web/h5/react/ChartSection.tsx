/**
 * @file web/src/h5/react/ChartSection.tsx — 命盘详情（sec-chart）React 版
 * @module web/h5/react
 * @why 1:1 移植：把 sec-chart 的静态 markup 收进 React（属性/类名逐字保留），运行时行为仍由
 *      参考稿逐字搬过来的模块负责 —— 它们会把四张卡片重组成四屏结构，生成太极星盘、能量环等 SVG。
 *      同步记录（参考稿 code (4)）：二十八宿从 .star-explorer 换成挂载点 <div class="h5-mansions">，
 *      内容由 h5-mansions.ts 运行时填充。
 * @deps 行为模块在 web/src/h5/inline.ts + install.ts，由 H5Page 在本组件挂载之后调用
 * @used-by web/src/h5/react/PageShell.tsx
 *
 * markup 来源：参考稿 index.html 的 <section id="sec-chart"> 原样转换，不要手改。
 */
import { cycles, energy, favored, natal, subject } from '@/h5/chart'
import {
  currentCycle,
  favoredLine,
  ganClass,
  pillarHiddenText,
  pillarKey,
  pillarLine,
  pillarPalaceText,
  pillarStars,
  pillarTitle,
  qiyunText,
  solarLine,
  zhiClass,
} from '@/h5/facts'

const hiddenChips = (text: string) =>
  [...text.matchAll(/([甲乙丙丁戊己庚辛壬癸][木火土金水])（([^）]+)）/g)].map(match => ({ stem: match[1], god: match[2] }))

export function ChartSection() {
  const topEnergy = [...energy].sort((a, b) => b.value - a.value)[0] ?? energy[0]
  return (
    <section id="sec-chart" hidden className="view-panel flex flex-col gap-gutter-sm">
            <div className="flex items-end justify-between gap-gutter-sm chart-head">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-mono-sm text-dark-primary tracking-widest" data-design-text-token="mono-sm">YOUR CHART　·　四柱命盘</span>
                <h2 className="font-headline text-headline-md text-dark-on-surface" data-design-text-token="headline-md">命盘详情</h2>
              </div>
              <div className="chart-stats" aria-label="命盘摘要">
                <div className="chart-stat"><span>日主</span><strong>{subject.dayMaster}</strong></div>
                <div className="chart-stat"><span>五行最旺</span><strong>{topEnergy.name} {topEnergy.value}%</strong></div>
                <div className="chart-stat"><span>起运</span><strong>{qiyunText()}</strong></div>
              </div>
            </div>

            <aside className="chart-side" aria-label="命盘导航">
              <div className="chart-side-tabs" />
              <div className="chart-side-summary">
                <span className="chart-side-label">命盘摘要</span>
                <div className="chart-side-row"><span>四柱</span><b>{pillarLine()}</b></div>
                <div className="chart-side-row"><span>喜用</span><b>{favoredLine()}</b></div>
                <div className="chart-side-row"><span>当前大运</span><b>{currentCycle().gz} · {currentCycle().ganGod}</b></div>
              </div>
              <button
                type="button"
                className="chart-side-report"
                onClick={() => {
                  document.querySelector<HTMLButtonElement>('[data-nav="sec-reading"]')?.click();
                  document.getElementById('sec-reading')?.scrollIntoView({ block: 'start' });
                }}
              >查看完整命盘报告 →</button>
            </aside>

            {/* 2.1 Interactive Four Pillars Matrix + Inspector */}
            <div data-component-id="card-natal-matrix" data-component-type="card" data-component-variant="outlined" className="rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-xs border-b border-dark-outline-variant pb-gutter-xs">
                <span id="chart-solar-line" className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums" data-design-text-token="mono-sm">{solarLine()}</span>
                <span className="font-label text-label-sm text-dark-primary" data-design-text-token="label-sm">点选四柱 · 聚焦地支</span>
              </div>

              <div className="grid grid-cols-4 gap-gutter-xs pillar-grid" role="tablist" aria-label="四柱选择">
                {/* 四柱由 chart.ts 的容器渲染：真实排盘结果，不再写死 */}
                {natal.map((pillar) => {
                  const key = pillarKey(pillar.name)
                  const isDay = key === 'day'
                  const chips = hiddenChips(pillar.hiddenText ?? pillar.hidden)
                  return (
                    <button key={key} type="button" role="tab" aria-selected={isDay} data-pillar={key} className={`pillar-btn rounded-sm ${isDay ? 'bg-dark-surface-container border border-dark-primary' : 'bg-dark-surface-container-low border border-dark-outline-variant'} p-gutter-xs flex flex-col items-center gap-gutter-xs text-center transition-colors duration-state-change`}>
                      <span className="pillar-top">
                        <span className={`font-label text-label-sm ${isDay ? 'text-dark-primary' : 'text-dark-on-surface-variant'}`} data-design-text-token="label-sm">{pillar.name}</span>
                        <span className={`font-label text-label-sm ${isDay ? 'px-gutter-xs rounded-sm bg-dark-primary/15 text-dark-primary' : 'text-dark-on-surface-variant'}`} data-design-text-token="label-sm">{pillar.god}</span>
                      </span>
                      <span className="pillar-chars">
                        <span className={`font-headline text-headline-md ${ganClass(pillar.gan ?? pillar.gz[0])}`} data-design-text-token="headline-md">{pillar.gan ?? pillar.gz[0]}</span>
                        <span className={`font-headline text-headline-md ${zhiClass(pillar.zhi ?? pillar.gz[1])}`} data-design-text-token="headline-md">{pillar.zhi ?? pillar.gz[1]}</span>
                      </span>
                      {chips.length > 0 && (
                        <span className="pillar-hidden">
                          {chips.map(chip => <i key={chip.stem}>{chip.stem}<em>{chip.god}</em></i>)}
                        </span>
                      )}
                      <span className="pillar-foot">{pillar.nayin}{pillar.dishi ? ` · ${pillar.dishi}` : ''}</span>
                    </button>
                  )
                })}
              </div>

              {/* 五行占比速览（替代原来重复的三行速览卡） */}
              <div id="natal-energy-mini" className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-title text-title-md text-dark-on-surface" data-design-text-token="title-md">五行占比</span>
                  <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">用{favored.yong} · 喜{favored.joy}</span>
                </div>
                <div className="natal-energy-bars">
                  {energy.map(item => (
                    <div key={item.name} className="natal-energy-row">
                      <span style={{ color: item.color }}>{item.name}</span>
                      <span className="natal-energy-track"><i style={{ width: `${item.value}%`, background: item.color }} /></span>
                      <b>{item.value}%</b>
                    </div>
                  ))}
                </div>
                <div className="natal-energy-tags">
                  <span>日主 <b>{subject.dayMaster}</b></span>
                  <span>用神 <b>{favored.yong}</b></span>
                  <span>喜神 <b>{favored.joy}</b></span>
                </div>
              </div>

              {/* Pillar Detail Panel */}
              <div id="pillar-detail" className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span id="pd-title" className="font-title text-title-md text-dark-on-surface" data-design-text-token="title-md">{pillarTitle('day')}</span>
                  <span id="pd-shensha" className="font-label text-label-sm px-gutter-xs py-gutter-xs rounded-sm bg-dark-surface-container border border-dark-outline-variant text-dark-primary" data-design-text-token="label-sm">{pillarStars('day')}</span>
                </div>
                <div className="grid grid-cols-2 gap-gutter-xs pt-gutter-xs border-t border-dark-outline-variant">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">地支藏干与十神</span>
                    <span id="pd-hidden" className="font-body text-body-md text-dark-on-surface" data-design-text-token="body-md">{pillarHiddenText('day')}</span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">宫位象义</span>
                    <span id="pd-palace" className="font-body text-body-md text-dark-on-surface" data-design-text-token="body-md">{pillarPalaceText('day')}</span>
                  </div>
                </div>
                {/* 「对你」这一行由 h5-pillar-impact.ts 按当前柱的十神与宫位填，讲影响和做法，不讲术语定义 */}
                <div id="pd-impact" className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-dark-outline-variant"></div>
              </div>
            </div>

            {/* 2.2 北斗·星宿·八卦：分层呈现天象与五行气机 */}
            <article id="cosmic-chart" className="cosmic-card rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="cosmic-heading">
                <div className="cosmic-heading-copy">
                  <span className="font-title text-title-md text-dark-on-surface">太极星盘 · 东方星象</span>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">八卦定方 · 四象列宿 · 阴阳五行</span>
                </div>
                <span className="cosmic-status font-label text-label-sm text-dark-primary px-gutter-sm py-gutter-xs rounded-sm border border-dark-primary/40 bg-dark-surface-container">意象展示</span>
              </div>

              <div className="cosmic-visual rounded-sm border border-dark-outline-variant bg-[#11131b] overflow-hidden">
                <svg viewBox="0 0 360 360" role="img" aria-label="太极星盘意象图：八卦、二十八宿和五行关系，非实时天象" className="w-full h-auto block celestial-wheel"><defs>
    <radialGradient id="wheel-bg"><stop stop-color="#1d3c4b" stop-opacity=".9" /><stop offset=".65" stop-color="#0e2331" stop-opacity=".55" /><stop offset="1" stop-color="#0a1623" stop-opacity="0" /></radialGradient>
    <radialGradient id="yin-gold"><stop stop-color="#fff1c0" /><stop offset="1" stop-color="#c49b50" /></radialGradient>
    <filter id="wheel-gold-glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3.4" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    <filter id="node-glow" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
    <circle cx="180" cy="180" r="177" fill="url(#wheel-bg)" />
    <g fill="none" stroke="#e4bd6d" pointer-events="none"><circle cx="180" cy="180" r="169" stroke-width="1" stroke-opacity="0.32" /><circle cx="180" cy="180" r="163" stroke-width="1.2" stroke-opacity="0.8" /><circle cx="180" cy="180" r="158" stroke-width="0.7" stroke-opacity="0.55" /><circle cx="180" cy="180" r="142" stroke-width="1.1" stroke-opacity="0.7" /><circle cx="180" cy="180" r="137" stroke-width="0.6" stroke-opacity="0.7" /><circle cx="180" cy="180" r="119" stroke-width="1.1" stroke-opacity="0.78" /><circle cx="180" cy="180" r="115" stroke-width="0.5" stroke-opacity="0.5" /><circle cx="180" cy="180" r="105" stroke-width="0.7" stroke-opacity="0.22" /><line x1="180.00" y1="37.00" x2="180.00" y2="18.00" stroke-opacity=".55" stroke-width=".75" /><line x1="281.12" y1="78.88" x2="294.55" y2="65.45" stroke-opacity=".55" stroke-width=".75" /><line x1="323.00" y1="180.00" x2="342.00" y2="180.00" stroke-opacity=".55" stroke-width=".75" /><line x1="281.12" y1="281.12" x2="294.55" y2="294.55" stroke-opacity=".55" stroke-width=".75" /><line x1="180.00" y1="323.00" x2="180.00" y2="342.00" stroke-opacity=".55" stroke-width=".75" /><line x1="78.88" y1="281.12" x2="65.45" y2="294.55" stroke-opacity=".55" stroke-width=".75" /><line x1="37.00" y1="180.00" x2="18.00" y2="180.00" stroke-opacity=".55" stroke-width=".75" /><line x1="78.88" y1="78.88" x2="65.45" y2="65.45" stroke-opacity=".55" stroke-width=".75" /><line x1="180.00" y1="60.00" x2="180.00" y2="44.00" stroke-opacity=".30" stroke-width=".6" /><line x1="206.70" y1="63.01" x2="210.26" y2="47.41" stroke-opacity=".30" stroke-width=".6" /><line x1="232.07" y1="71.88" x2="239.01" y2="57.47" stroke-opacity=".30" stroke-width=".6" /><line x1="254.82" y1="86.18" x2="264.79" y2="73.67" stroke-opacity=".30" stroke-width=".6" /><line x1="273.82" y1="105.18" x2="286.33" y2="95.21" stroke-opacity=".30" stroke-width=".6" /><line x1="288.12" y1="127.93" x2="302.53" y2="120.99" stroke-opacity=".30" stroke-width=".6" /><line x1="296.99" y1="153.30" x2="312.59" y2="149.74" stroke-opacity=".30" stroke-width=".6" /><line x1="300.00" y1="180.00" x2="316.00" y2="180.00" stroke-opacity=".30" stroke-width=".6" /><line x1="296.99" y1="206.70" x2="312.59" y2="210.26" stroke-opacity=".30" stroke-width=".6" /><line x1="288.12" y1="232.07" x2="302.53" y2="239.01" stroke-opacity=".30" stroke-width=".6" /><line x1="273.82" y1="254.82" x2="286.33" y2="264.79" stroke-opacity=".30" stroke-width=".6" /><line x1="254.82" y1="273.82" x2="264.79" y2="286.33" stroke-opacity=".30" stroke-width=".6" /><line x1="232.07" y1="288.12" x2="239.01" y2="302.53" stroke-opacity=".30" stroke-width=".6" /><line x1="206.70" y1="296.99" x2="210.26" y2="312.59" stroke-opacity=".30" stroke-width=".6" /><line x1="180.00" y1="300.00" x2="180.00" y2="316.00" stroke-opacity=".30" stroke-width=".6" /><line x1="153.30" y1="296.99" x2="149.74" y2="312.59" stroke-opacity=".30" stroke-width=".6" /><line x1="127.93" y1="288.12" x2="120.99" y2="302.53" stroke-opacity=".30" stroke-width=".6" /><line x1="105.18" y1="273.82" x2="95.21" y2="286.33" stroke-opacity=".30" stroke-width=".6" /><line x1="86.18" y1="254.82" x2="73.67" y2="264.79" stroke-opacity=".30" stroke-width=".6" /><line x1="71.88" y1="232.07" x2="57.47" y2="239.01" stroke-opacity=".30" stroke-width=".6" /><line x1="63.01" y1="206.70" x2="47.41" y2="210.26" stroke-opacity=".30" stroke-width=".6" /><line x1="60.00" y1="180.00" x2="44.00" y2="180.00" stroke-opacity=".30" stroke-width=".6" /><line x1="63.01" y1="153.30" x2="47.41" y2="149.74" stroke-opacity=".30" stroke-width=".6" /><line x1="71.88" y1="127.93" x2="57.47" y2="120.99" stroke-opacity=".30" stroke-width=".6" /><line x1="86.18" y1="105.18" x2="73.67" y2="95.21" stroke-opacity=".30" stroke-width=".6" /><line x1="105.18" y1="86.18" x2="95.21" y2="73.67" stroke-opacity=".30" stroke-width=".6" /><line x1="127.93" y1="71.88" x2="120.99" y2="57.47" stroke-opacity=".30" stroke-width=".6" /><line x1="153.30" y1="63.01" x2="149.74" y2="47.41" stroke-opacity=".30" stroke-width=".6" /></g><g fill="#e9ca88" font-family="serif" text-anchor="middle" dominant-baseline="central" pointer-events="none"><text x="180.00" y="28.00" font-size="12" fill-opacity=".95">离</text><text x="287.48" y="72.52" font-size="12" fill-opacity=".95">坤</text><text x="332.00" y="180.00" font-size="12" fill-opacity=".95">兑</text><text x="287.48" y="287.48" font-size="12" fill-opacity=".95">乾</text><text x="180.00" y="332.00" font-size="12" fill-opacity=".95">坎</text><text x="72.52" y="287.48" font-size="12" fill-opacity=".95">艮</text><text x="28.00" y="180.00" font-size="12" fill-opacity=".95">震</text><text x="72.52" y="72.52" font-size="12" fill-opacity=".95">巽</text><text x="180.00" y="52.00" font-size="8.5" fill-opacity=".86">角</text><text x="208.48" y="55.21" font-size="8.5" fill-opacity=".86">亢</text><text x="235.54" y="64.68" font-size="8.5" fill-opacity=".86">氐</text><text x="259.81" y="79.93" font-size="8.5" fill-opacity=".86">房</text><text x="280.07" y="100.19" font-size="8.5" fill-opacity=".86">心</text><text x="295.32" y="124.46" font-size="8.5" fill-opacity=".86">尾</text><text x="304.79" y="151.52" font-size="8.5" fill-opacity=".86">箕</text><text x="308.00" y="180.00" font-size="8.5" fill-opacity=".86">斗</text><text x="304.79" y="208.48" font-size="8.5" fill-opacity=".86">牛</text><text x="295.32" y="235.54" font-size="8.5" fill-opacity=".86">女</text><text x="280.07" y="259.81" font-size="8.5" fill-opacity=".86">虚</text><text x="259.81" y="280.07" font-size="8.5" fill-opacity=".86">危</text><text x="235.54" y="295.32" font-size="8.5" fill-opacity=".86">室</text><text x="208.48" y="304.79" font-size="8.5" fill-opacity=".86">壁</text><text x="180.00" y="308.00" font-size="8.5" fill-opacity=".86">奎</text><text x="151.52" y="304.79" font-size="8.5" fill-opacity=".86">娄</text><text x="124.46" y="295.32" font-size="8.5" fill-opacity=".86">胃</text><text x="100.19" y="280.07" font-size="8.5" fill-opacity=".86">昴</text><text x="79.93" y="259.81" font-size="8.5" fill-opacity=".86">毕</text><text x="64.68" y="235.54" font-size="8.5" fill-opacity=".86">觜</text><text x="55.21" y="208.48" font-size="8.5" fill-opacity=".86">参</text><text x="52.00" y="180.00" font-size="8.5" fill-opacity=".86">井</text><text x="55.21" y="151.52" font-size="8.5" fill-opacity=".86">鬼</text><text x="64.68" y="124.46" font-size="8.5" fill-opacity=".86">柳</text><text x="79.93" y="100.19" font-size="8.5" fill-opacity=".86">星</text><text x="100.19" y="79.93" font-size="8.5" fill-opacity=".86">张</text><text x="124.46" y="64.68" font-size="8.5" fill-opacity=".86">翼</text><text x="151.52" y="55.21" font-size="8.5" fill-opacity=".86">轸</text></g><g id="mansion-dots"></g>
    <g fill="none" stroke="#ebc777" stroke-opacity=".75" stroke-width="1.2" filter="url(#wheel-gold-glow)" pointer-events="none"><path d="M180 105 L224 241 L109 157 L251 157 L136 241 Z" /><path d="M180 105 L251 157 L224 241 L136 241 L109 157 Z" stroke-opacity=".28" /></g>
    <g aria-hidden="true" fill="none" stroke="#9ccce0" stroke-opacity=".45" stroke-width=".6"><path d="M81 112l10-7 8 9 12 4M266 87l12 6 7 14M76 252l9-10 8 7 3 14M275 256l11-7 7-12" /></g>
    <g className="element-nodes" font-family="serif" font-size="15" text-anchor="middle" dominant-baseline="central"><circle cx="180" cy="105" r="16" fill="#28604e" stroke="#a8f2cb" stroke-width="1.5" filter="url(#node-glow)" /><text x="180" y="106" fill="#a8f2cb" style={{ pointerEvents: 'auto' }}>木</text><circle cx="251" cy="157" r="16" fill="#743a38" stroke="#ffb1a4" stroke-width="1.5" filter="url(#node-glow)" /><text x="251" y="158" fill="#ffb1a4" style={{ pointerEvents: 'auto' }}>火</text><circle cx="224" cy="241" r="16" fill="#72592c" stroke="#ffdc8b" stroke-width="1.5" filter="url(#node-glow)" /><text x="224" y="242" fill="#ffdc8b" style={{ pointerEvents: 'auto' }}>土</text><circle cx="136" cy="241" r="16" fill="#435d65" stroke="#d9f1f6" stroke-width="1.5" filter="url(#node-glow)" /><text x="136" y="242" fill="#d9f1f6" style={{ pointerEvents: 'auto' }}>金</text><circle cx="109" cy="157" r="16" fill="#285976" stroke="#a8ddff" stroke-width="1.5" filter="url(#node-glow)" /><text x="109" y="158" fill="#a8ddff" style={{ pointerEvents: 'auto' }}>水</text></g><g className="taiji-mark" pointer-events="none" filter="url(#wheel-gold-glow)"><circle cx="180" cy="180" r="24" fill="url(#yin-gold)" /><path d="M180 156 A24 24 0 0 0 180 204 A12 12 0 0 1 180 180 A12 12 0 0 0 180 156 Z" fill="#111f2a" /><circle cx="180" cy="168" r="3.6" fill="#eed19a" /><circle cx="180" cy="192" r="3.6" fill="#142330" /><circle cx="180" cy="180" r="24" fill="none" stroke="#f4d998" stroke-width=".8" /></g></svg>
              </div>

              <div className="h5-mansions"></div>
            </article>

            {/* 2.3 Wu Xing Pentagon + Energy Bars */}
            <div data-component-id="card-wuxing-viz" data-component-type="card" data-component-variant="outlined" className="rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-title text-title-md text-dark-on-surface" data-design-text-token="title-md">五行生克与喜用</span>
                <span className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container border border-dark-primary text-dark-primary shrink-0 whitespace-nowrap" data-design-text-token="label-sm">喜木火 · 忌金水</span>
              </div>

              <div className="grid grid-cols-12 gap-gutter-sm items-center">
                <div className="col-span-5 flex items-center justify-center rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xs">
                  <svg viewBox="0 0 140 140" className="w-full max-w-[132px] h-auto" role="img" aria-label="五行生克关系图">
                    <polygon points="70,18 119,54 100,112 40,112 21,54" fill="none" stroke="currentColor" className="text-dark-outline-variant" stroke-width="1"></polygon>
                    <polygon points="70,18 100,112 21,54 119,54 40,112" fill="none" stroke="currentColor" className="text-dark-outline-variant" stroke-width="0.75" stroke-dasharray="2 2"></polygon>
                    <circle cx="70" cy="18" r="11" className="fill-dark-surface-container stroke-wuxing-wood" stroke-width="1.5"></circle>
                    <text x="70" y="22" text-anchor="middle" className="fill-wuxing-wood font-label text-label-sm">木</text>
                    <circle cx="119" cy="54" r="11" className="fill-dark-surface-container stroke-wuxing-fire" stroke-width="1.5"></circle>
                    <text x="119" y="58" text-anchor="middle" className="fill-wuxing-fire font-label text-label-sm">火</text>
                    <circle cx="100" cy="112" r="11" className="fill-dark-surface-container stroke-wuxing-earth" stroke-width="1.5"></circle>
                    <text x="100" y="116" text-anchor="middle" className="fill-wuxing-earth font-label text-label-sm">土</text>
                    <circle cx="40" cy="112" r="11" className="fill-dark-surface-container stroke-wuxing-metal" stroke-width="1.5"></circle>
                    <text x="40" y="116" text-anchor="middle" className="fill-wuxing-metal font-label text-label-sm">金</text>
                    <circle cx="21" cy="54" r="11" className="fill-dark-surface-container stroke-wuxing-water" stroke-width="1.5"></circle>
                    <text x="21" y="58" text-anchor="middle" className="fill-wuxing-water font-label text-label-sm">水</text>
                  </svg>
                </div>

                <div className="col-span-7 flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-xs">
                    <span className="font-label text-label-sm text-wuxing-wood w-6" data-design-text-token="label-sm">木</span>
                    <div className="flex-1 h-2 rounded-full bg-dark-surface-container-low overflow-hidden">
                      <div className="h-full bg-wuxing-wood rounded-full" style={{ width: '18%' }}></div>
                    </div>
                    <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums w-9 text-right" data-design-text-token="mono-sm">18%</span>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    <span className="font-label text-label-sm text-wuxing-fire w-6" data-design-text-token="label-sm">火</span>
                    <div className="flex-1 h-2 rounded-full bg-dark-surface-container-low overflow-hidden">
                      <div className="h-full bg-wuxing-fire rounded-full" style={{ width: '28%' }}></div>
                    </div>
                    <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums w-9 text-right" data-design-text-token="mono-sm">28%</span>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    <span className="font-label text-label-sm text-wuxing-earth w-6" data-design-text-token="label-sm">土</span>
                    <div className="flex-1 h-2 rounded-full bg-dark-surface-container-low overflow-hidden">
                      <div className="h-full bg-wuxing-earth rounded-full" style={{ width: '24%' }}></div>
                    </div>
                    <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums w-9 text-right" data-design-text-token="mono-sm">24%</span>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    <span className="font-label text-label-sm text-wuxing-metal w-6" data-design-text-token="label-sm">金</span>
                    <div className="flex-1 h-2 rounded-full bg-dark-surface-container-low overflow-hidden">
                      <div className="h-full bg-wuxing-metal rounded-full" style={{ width: '16%' }}></div>
                    </div>
                    <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums w-9 text-right" data-design-text-token="mono-sm">16%</span>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    <span className="font-label text-label-sm text-wuxing-water w-6" data-design-text-token="label-sm">水</span>
                    <div className="flex-1 h-2 rounded-full bg-dark-surface-container-low overflow-hidden">
                      <div className="h-full bg-wuxing-water rounded-full" style={{ width: '14%' }}></div>
                    </div>
                    <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums w-9 text-right" data-design-text-token="mono-sm">14%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2.3 Interactive Da Yun & Liu Nian Timeline + 原局刑冲合害 */}
            <div data-component-id="card-dayun-timeline" data-component-type="card" data-component-variant="outlined" className="rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-title text-title-md text-dark-on-surface" data-design-text-token="title-md">大运与流年盘</span>
                <span id="dayun-range-label" className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums" data-design-text-token="mono-sm">2018–2027</span>
              </div>

              <div id="dayun-strip" className="flex items-stretch gap-gutter-xs overflow-x-auto no-scrollbar pb-gutter-xs" role="tablist" aria-label="大运选择">
                {/* 大运按钮由真实起运渲染（cycles 来自 lunar-typescript 的起运计算） */}
                {cycles.map((cycle, index) => (
                  <button key={`${cycle.gz}-${index}`} type="button" role="tab" aria-selected={cycle.current} data-dy={index} className={`dy-btn shrink-0 min-w-[68px] rounded-sm ${cycle.current ? 'bg-dark-surface-container border border-dark-primary' : 'bg-dark-surface-container-low border border-dark-outline-variant'} px-gutter-sm py-gutter-xs flex flex-col items-center gap-gutter-xs`}>
                    <span className={`font-mono text-mono-sm tabular-nums ${cycle.current ? 'text-dark-primary' : 'text-dark-on-surface-variant'}`} data-design-text-token="mono-sm">{cycle.startAge}岁</span>
                    <span className={`font-headline text-headline-md ${cycle.current ? 'text-dark-primary' : 'text-dark-on-surface'}`} data-design-text-token="headline-md">{cycle.gz}</span>
                    <span className={`font-label text-label-sm ${cycle.current ? 'text-dark-primary' : 'text-dark-on-surface-variant'}`} data-design-text-token="label-sm">{cycle.ganGod}</span>
                  </button>
                ))}
              </div>

              <div id="liunian-grid" className="grid grid-cols-5 gap-gutter-xs"></div>

              <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant px-gutter-sm py-gutter-xs flex items-center justify-between gap-gutter-sm">
                <span id="transit-note" className="font-body text-body-md text-dark-on-surface" data-design-text-token="body-md">{currentCycle().gz}大运</span>
                <span className="font-label text-label-sm text-dark-primary shrink-0" data-design-text-token="label-sm">所选流年</span>
              </div>

              <div id="h5-transit-rules" className="h5-module"></div>
            </div>
          </section>
  );
}
