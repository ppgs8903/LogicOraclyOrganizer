/**
 * @file web/src/h5/react/TrendSection.tsx — 运势趋势（sec-trend）React 版
 * @module web/h5/react
 * @why 1:1 移植：markup 收进 React（class/id 一字未动），行为仍由参考稿内联脚本负责
 *      （趋势曲线、维度切换、流年点选、流月点选）。
 *      同步记录（参考稿 code (4)）：整卡重构为 h5-trend-* 结构（网格线 / 指引线 / 刻度组，
 *      SVG viewBox 320×152），流月改 h5-trend-month-column。
 * @deps 行为模块见 web/src/h5/{inline,install}.ts
 * @used-by web/src/h5/react/PageShell.tsx
 */
import { AdSlot } from './AdSlot'

export function TrendSection() {
  return (
    <section id="sec-trend" hidden className="view-panel flex flex-col gap-gutter-sm">
            <div className="h5-trend-heading flex items-end justify-between gap-gutter-sm">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-mono-sm text-dark-primary tracking-widest" data-design-text-token="mono-sm">岁运星历 · 十年流年走势</span>
                <h2 className="font-headline text-headline-md text-dark-on-surface" data-design-text-token="headline-md">运势曲线与流月</h2>
              </div>
              <span id="trend-peak-badge" className="font-label rounded-sm bg-dark-surface-container border border-dark-primary text-dark-primary" data-design-text-token="label-sm">本运上行</span>
            </div>

            <div data-component-id="card-trend-chart" data-component-type="card" data-component-variant="outlined" className="rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <div role="tablist" aria-label="运势维度" className="grid grid-cols-4 p-gutter-xs rounded bg-dark-surface-container-low border border-dark-outline-variant gap-gutter-xs">
                <button type="button" role="tab" aria-selected="true" data-dim="overall" className="dim-tab py-gutter-xs rounded-sm bg-dark-primary text-dark-on-primary text-center transition-colors duration-state-change">
                  <span className="font-label text-label-sm" data-design-text-token="label-sm">综合</span>
                </button>
                <button type="button" role="tab" aria-selected="false" data-dim="career" className="dim-tab py-gutter-xs rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface text-center transition-colors duration-state-change">
                  <span className="font-label text-label-sm" data-design-text-token="label-sm">事业</span>
                </button>
                <button type="button" role="tab" aria-selected="false" data-dim="wealth" className="dim-tab py-gutter-xs rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface text-center transition-colors duration-state-change">
                  <span className="font-label text-label-sm" data-design-text-token="label-sm">财运</span>
                </button>
                <button type="button" role="tab" aria-selected="false" data-dim="relation" className="dim-tab py-gutter-xs rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface text-center transition-colors duration-state-change">
                  <span className="font-label text-label-sm" data-design-text-token="label-sm">情感</span>
                </button>
              </div>

              <div id="trend-dim-panel" className="h5-trend-annual" tabIndex={0}>
                <div className="h5-trend-summary" aria-live="polite">
                  <div>
                    <span id="selected-year-title" className="font-title text-title-md text-dark-on-surface" data-design-text-token="title-md">2026 丙午年</span>
                    <span id="selected-year-gz" className="font-label text-dark-on-surface-variant" data-design-text-token="label-sm">劫财 · 天河水</span>
                  </div>
                  <span id="selected-year-score" className="font-mono text-dark-primary tabular-nums" data-design-text-token="mono-md">78 分 · 规则模型</span>
                </div>
                <div className="h5-trend-plot">
                  <svg id="trend-svg" viewBox="0 0 320 152" role="img" aria-label="2018至2027十年流年运势曲线">
                    <path className="h5-trend-gridline" d="M18 24H302 M18 70H302 M18 116H302"></path>
                    <path id="trend-guide" className="h5-trend-guide"></path>
                    <path id="trend-area" className="fill-dark-primary/15"></path>
                    <path id="trend-line" fill="none" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"></path>
                    <g id="trend-dots"></g>
                    <g id="trend-ticks" className="h5-trend-ticks" aria-hidden="true"></g>
                  </svg>
                </div>
                <div id="trend-axis" className="h5-trend-years" role="group" aria-label="选择流年"></div>
                <div className="h5-trend-note">
                  <span className="font-label text-wuxing-wood" data-design-text-token="label-sm">顺势点</span>
                  <span id="ln-gain" className="font-body" data-design-text-token="body-md">午火助身得力，贵人协作与贵气提升，利主动拓展。</span>
                </div>
              </div>

              {/* 12-Month Liu Yue Bars */}
              <div className="h5-trend-monthly">
                <div className="h5-trend-month-heading">
                  <h3 className="font-title text-title-md text-dark-on-surface" data-design-text-token="title-md">十二流月强弱</h3>
                  <select id="trend-month-picker" data-select-compact aria-label="选择流月"></select>
                </div>
                <div id="liuyue-bars" className="h5-trend-plot h5-trend-month-bars" role="img"></div>
                <div className="h5-trend-summary" aria-live="polite">
                  <span id="ly-selected-tag" className="font-label" data-design-text-token="label-sm">冬月 · 庚子</span>
                  <span id="ly-score" className="font-mono text-dark-primary tabular-nums" data-design-text-token="mono-sm">72分</span>
                </div>
                {/* 流月备注：由 inline.ts 的 renderMonths() 按真实流月写进来 */}
                <p id="ly-note" className="h5-trend-ly-note font-body text-body-sm text-dark-on-surface-variant" data-design-text-token="body-sm" aria-live="polite"></p>
              </div>
            </div>
            <AdSlot slot="trend-banner" />
          </section>
  );
}
