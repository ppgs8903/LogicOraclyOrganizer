/**
 * @file web/src/h5/react/ReadingSection.tsx — 专业解读（sec-reading）React 版
 * @module web/h5/react
 * @why 1:1 移植：markup 收进 React（class/id 一字未动），行为仍由参考稿模块负责
 *      （h5-report.ts 会把这一段里的卡片搬走去拼完整报告，是脚本副作用，暂保持原样）。
 * @deps 行为模块见 web/src/h5/{inline,install,h5-report}.ts
 * @used-by web/src/h5/react/PageShell.tsx
 * 来源：参考稿 index.html 中 <section id="sec-reading"> 原样转换
 */
import { favored } from '@/h5/chart'
import { AdSlot } from './AdSlot'
import {
  joyGroup,
  luckyColors,
  luckyDirections,
  luckyIndustries,
  monthLine,
  patternVerdict,
  palacesOf,
  rootLine,
  shenshaChips,
  supportLine,
  topicReadings,
  yongGroup,
} from '@/h5/facts'

export function ReadingSection() {
  /** 专题首屏 = 性格（切 tab 后由内联脚本接管） */
  const topics = topicReadings()
  const topic = (key: keyof typeof topics) => topics[key]
  const topicTitle = (key: keyof typeof topics) => topics[key].title
  return (
    <>
<section id="sec-reading" hidden className="view-panel flex flex-col gap-gutter-sm">
        <div className="flex items-end justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm text-dark-primary tracking-widest" data-design-text-token="mono-sm">八字报告 · 专业解读</span>
            <h2 className="font-headline text-headline-md text-dark-on-surface" data-design-text-token="headline-md">命格总论与详批</h2>
          </div>
        </div>

        
        <div data-component-id="card-pattern-verdict" data-component-type="card" data-component-variant="outlined" className="rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <div className="grid grid-cols-3 gap-gutter-xs">
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xs flex flex-col gap-gutter-xs text-center">
              <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">出生月份</span>
              <span className="font-title text-title-md text-wuxing-metal" data-design-text-token="title-md">{monthLine()}</span>
            </div>
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xs flex flex-col gap-gutter-xs text-center">
              <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">地支里的根</span>
              <span className="font-title text-title-md text-wuxing-wood" data-design-text-token="title-md">{rootLine()}</span>
            </div>
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xs flex flex-col gap-gutter-xs text-center">
              <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">天干上的帮手</span>
              <span className="font-title text-title-md text-wuxing-fire" data-design-text-token="title-md">{supportLine()}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-gutter-xs">
            <div className="rounded-sm bg-dark-surface-container border border-dark-primary p-gutter-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">第一用神</span>
              <span className="font-title text-title-md text-wuxing-wood" data-design-text-token="title-md">{favored.yong}（{yongGroup()}）</span>
            </div>
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">第二喜神</span>
              <span className="font-title text-title-md text-wuxing-fire" data-design-text-token="title-md">{favored.joy}（{joyGroup()}）</span>
            </div>
          </div>

          <p className="font-body text-body-md text-dark-on-surface text-pretty" data-design-text-token="body-md">
            {patternVerdict()}
          </p>

          
          <div className="grid grid-cols-3 gap-gutter-xs pt-gutter-xs border-t border-dark-outline-variant">
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xs flex flex-col items-center gap-gutter-xs text-center">
              <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">胎元</span>
              <span className="font-title text-title-md text-wuxing-water" data-design-text-token="title-md">{palacesOf().taiyuan}</span>
            </div>
            <div className="rounded-sm bg-dark-surface-container border border-dark-primary p-gutter-xs flex flex-col items-center gap-gutter-xs text-center">
              <span className="font-label text-label-sm text-dark-primary" data-design-text-token="label-sm">命宫</span>
              <span className="font-title text-title-md text-wuxing-wood" data-design-text-token="title-md">{palacesOf().minggong}</span>
            </div>
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xs flex flex-col items-center gap-gutter-xs text-center">
              <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">身宫</span>
              <span className="font-title text-title-md text-wuxing-earth" data-design-text-token="title-md">{palacesOf().shengong}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-gutter-xs">
            {/* 神煞：从四柱上真实命中的神煞里取，第一枚高亮 */}
            {shenshaChips().map((chip: string, index: number) => (
              <span key={`${chip}-${index}`} className={`font-label text-label-sm px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container-low border ${index === 0 ? 'border-dark-primary text-dark-primary' : 'border-dark-outline-variant text-dark-on-surface'}`} data-design-text-token="label-sm">{chip}</span>
            ))}
          </div>
        </div>

        
        <div data-component-id="card-domain-readings" data-component-type="card" data-component-variant="outlined" className="rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <div role="tablist" aria-label="命理解读维度" className="grid grid-cols-5 p-gutter-xs rounded bg-dark-surface-container-low border border-dark-outline-variant gap-gutter-xs">
            <button type="button" role="tab" aria-selected="true" data-topic="personality" className="topic-tab py-gutter-xs rounded-sm bg-dark-primary text-dark-on-primary text-center transition-colors duration-state-change">
              <span className="font-label text-label-sm" data-design-text-token="label-sm">性格</span>
            </button>
            <button type="button" role="tab" aria-selected="false" data-topic="career" className="topic-tab py-gutter-xs rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface text-center transition-colors duration-state-change">
              <span className="font-label text-label-sm" data-design-text-token="label-sm">事业</span>
            </button>
            <button type="button" role="tab" aria-selected="false" data-topic="wealth" className="topic-tab py-gutter-xs rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface text-center transition-colors duration-state-change">
              <span className="font-label text-label-sm" data-design-text-token="label-sm">财运</span>
            </button>
            <button type="button" role="tab" aria-selected="false" data-topic="marriage" className="topic-tab py-gutter-xs rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface text-center transition-colors duration-state-change">
              <span className="font-label text-label-sm" data-design-text-token="label-sm">情感</span>
            </button>
            <button type="button" role="tab" aria-selected="false" data-topic="health" className="topic-tab py-gutter-xs rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface text-center transition-colors duration-state-change">
              <span className="font-label text-label-sm" data-design-text-token="label-sm">身心</span>
            </button>
          </div>

          <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
            <div className="h5-topic-heading">
              <h5 id="topic-title" className="font-title" data-design-text-token="title-md">{topicTitle('personality')}</h5>
              <span id="topic-basis" className="font-label" data-design-text-token="label-sm">{topic('personality').basis}</span>
            </div>

            <p id="topic-summary" className="font-body text-body-md text-dark-on-surface text-pretty" data-design-text-token="body-md">
              {topic('personality').summary}
            </p>

            <div className="h5-topic-details grid grid-cols-1 gap-gutter-xs">
              <div className="flex items-start gap-gutter-xs">
                <span className="font-label text-label-sm text-wuxing-wood shrink-0" data-design-text-token="label-sm">格局优势</span>
                <span id="topic-strength" className="font-body text-body-md text-dark-on-surface-variant" data-design-text-token="body-md">{topic('personality').strength}</span>
              </div>
              <div className="flex items-start gap-gutter-xs">
                <span className="font-label text-label-sm text-wuxing-fire shrink-0" data-design-text-token="label-sm">调候建言</span>
                <span id="topic-advice" className="font-body text-body-md text-dark-on-surface-variant" data-design-text-token="body-md">{topic('personality').advice}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-gutter-xs">
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xs flex flex-col items-center gap-gutter-xs text-center">
              <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">参考方位</span>
              <span className="font-label text-label-lg text-wuxing-wood" data-design-text-token="label-lg">{luckyDirections()}</span>
            </div>
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xs flex flex-col items-center gap-gutter-xs text-center">
              <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">配色参考</span>
              <span className="font-label text-label-lg text-wuxing-fire" data-design-text-token="label-lg">{luckyColors()}</span>
            </div>
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xs flex flex-col items-center gap-gutter-xs text-center">
              <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">契合行业</span>
              <span className="font-label text-label-lg text-dark-primary" data-design-text-token="label-lg">{luckyIndustries()}</span>
            </div>
          </div>
        </div>
        <AdSlot slot="reading-native" format="native" />
      </section>
    </>
  );
}
