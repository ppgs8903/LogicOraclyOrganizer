/**
 * @file web/src/h5/react/CompatSection.tsx — 双人合盘（sec-compat）React 版
 * @module web/h5/react
 * @why 1:1 移植：markup 收进 React（class/id 一字未动），行为仍由参考稿模块负责
 *      （两个月份浮层选择、八字合盘 / 双人星历·缘分合参 双视图切换）。
 * @deps 行为模块见 web/src/h5/{inline,install,h5-compat}.ts
 * @used-by web/src/h5/react/PageShell.tsx
 * 来源：参考稿 index.html 中 <section id="sec-compat"> 原样转换
 */
import { useState } from 'react'

import { computeCompat } from '@/lib/compat'
import { getPartnerChart, getSelfChart, hasEntered, loadProfile, saveProfile } from '@/lib/store'

import { favoredLine, genderLabel, pillarLine } from '@/h5/facts'

/** 五行 → 配色工具类（字面量写全，Tailwind 才扫得到） */
const WUXING_TEXT: Record<string, string> = { 木: 'text-wuxing-wood', 火: 'text-wuxing-fire', 土: 'text-wuxing-earth', 金: 'text-wuxing-metal', 水: 'text-wuxing-water' }
const WUXING_BAR: Record<string, string> = { 木: 'bg-wuxing-wood', 火: 'bg-wuxing-fire', 土: 'bg-wuxing-earth', 金: 'bg-wuxing-metal', 水: 'bg-wuxing-water' }
const WUXING_BAR_SOFT: Record<string, string> = { 木: 'bg-wuxing-wood/45', 火: 'bg-wuxing-fire/45', 土: 'bg-wuxing-earth/45', 金: 'bg-wuxing-metal/45', 水: 'bg-wuxing-water/45' }

export function CompatSection() {
  const selfChart = getSelfChart()
  const partnerChart = getPartnerChart()
  const pair = computeCompat(selfChart, partnerChart)
  const entered = hasEntered()
  const partnerName = entered ? loadProfile().partner.name : '示例对象'
  const [formError, setFormError] = useState('')

  /** 对方资料改成当前这份档案（改完重载，让所有合盘模块按新数据重建） */
  const applyPartner = () => {
    const nameInput = document.getElementById('p2-input-name') as HTMLInputElement | null
    const dateInput = document.getElementById('p2-input-date') as HTMLInputElement | null
    const name = nameInput?.value.trim() || '对方'
    const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec((dateInput?.value || '').trim())
    if (!match) {
      setFormError('请先选对方的出生日期。')
      return
    }
    const stored = loadProfile().partner
    saveProfile({
      partner: {
        ...stored,
        name,
        year: Number(match[1]),
        month: Number(match[2]),
        day: Number(match[3]),
        longitude: stored.longitude ?? 116.4,
        trueSolar: stored.trueSolar ?? true,
      },
    })
    window.setTimeout(() => window.location.reload(), 90)
  }

  return (
    <>
<section id="sec-compat" hidden className="view-panel flex flex-col gap-gutter-sm">
        <div className="flex items-end justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-mono-sm text-dark-primary tracking-widest" data-design-text-token="mono-sm">缘分合参</span>
            <h2 className="font-headline text-headline-md text-dark-on-surface" data-design-text-token="headline-md">双人八字合盘</h2>
          </div>
          <span id="compat-score-pill" className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container border border-dark-primary text-dark-primary tabular-nums shrink-0 whitespace-nowrap" data-design-text-token="mono-sm">{pair.advantage.tag.split(' · ')[0]} · {pair.score}分</span>
        </div>

        <div data-component-id="card-couple-compare" data-component-type="card" data-component-variant="outlined" className="rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <div role="tablist" aria-label="合盘关系类型" className="grid grid-cols-3 p-gutter-xs rounded bg-dark-surface-container-low border border-dark-outline-variant gap-gutter-xs">
            <button type="button" role="tab" aria-selected="true" data-rel="lover" className="rel-tab py-gutter-xs rounded-sm bg-dark-primary text-dark-on-primary text-center transition-colors duration-state-change">
              <span className="font-label text-label-sm" data-design-text-token="label-sm">恋人夫妻</span>
            </button>
            <button type="button" role="tab" aria-selected="false" data-rel="partner" className="rel-tab py-gutter-xs rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface text-center transition-colors duration-state-change">
              <span className="font-label text-label-sm" data-design-text-token="label-sm">商业合伙</span>
            </button>
            <button type="button" role="tab" aria-selected="false" data-rel="friend" className="rel-tab py-gutter-xs rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface text-center transition-colors duration-state-change">
              <span className="font-label text-label-sm" data-design-text-token="label-sm">挚友知己</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-gutter-xs">
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-xs">
                <span id="p1-compat-name" className="font-title text-title-md text-dark-on-surface" data-design-text-token="title-md">{entered ? selfChart.input.name : '示例命主'}</span>
                <span className="font-label text-label-sm text-wuxing-fire" data-design-text-token="label-sm">{selfChart.dayMaster.stem}{selfChart.dayMaster.element} · {genderLabel()}</span>
              </div>
              <span className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums" data-design-text-token="mono-sm">{pillarLine()}</span>
              <span className="font-label text-label-sm text-dark-primary" data-design-text-token="label-sm">{favoredLine()}</span>
            </div>

            <div className="rounded-sm bg-dark-surface-container border border-dark-primary p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-xs">
                <span id="p2-name" className="font-title text-title-md text-dark-on-surface" data-design-text-token="title-md">{partnerName}</span>
                <span id="p2-daymaster" className="font-label text-label-sm text-wuxing-wood" data-design-text-token="label-sm">{partnerChart.dayMaster.stem}{partnerChart.dayMaster.element} · {partnerChart.input.gender === 'female' ? '坤' : '乾'}</span>
              </div>
              <span id="p2-pillars" className="font-mono text-mono-sm text-dark-on-surface-variant tabular-nums" data-design-text-token="mono-sm">{partnerChart.pillars.map(item => item.gz).join(' ')}</span>
              <span id="p2-favorable" className="font-label text-label-sm text-dark-primary" data-design-text-token="label-sm">喜{partnerChart.favored.yong}{partnerChart.favored.joy} · 忌{partnerChart.favored.avoid}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-gutter-xs pt-gutter-xs border-t border-dark-outline-variant">
            <span className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">切换合盘对象</span>
            <div className="flex items-center gap-gutter-xs">
              {/* 合盘对象就是档案里的那一位，名字随档案走 */}
              <button type="button" data-partner="self" className="partner-btn px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container border border-dark-primary font-label text-label-sm text-dark-primary">{partnerName}</button>
              <button type="button" id="btn-toggle-p2" aria-label="编辑对方资料" title="编辑对方资料" className="px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container-low border border-dark-outline-variant font-label text-label-sm text-dark-on-surface">✎</button>
            </div>
          </div>

          <div id="p2-custom-form" hidden className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
            <div className="grid grid-cols-12 gap-gutter-xs">
              <input id="p2-input-name" type="text" placeholder="对方称谓" defaultValue={partnerChart.input.name} className="col-span-5 rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant px-gutter-xs py-gutter-xs font-body text-body-md text-dark-on-surface focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none" />
              <input id="p2-input-date" type="date" defaultValue={`${partnerChart.input.year}-${String(partnerChart.input.month).padStart(2, '0')}-${String(partnerChart.input.day).padStart(2, '0')}`} className="col-span-7 rounded-sm bg-dark-surface-container-lowest border border-dark-outline-variant px-gutter-xs py-gutter-xs font-mono text-mono-sm text-dark-on-surface tabular-nums focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none" />
            </div>
            {formError && <p className="h5-form-error" role="alert">{formError}</p>}
            <button id="btn-apply-p2" type="button" onClick={applyPartner} className="w-full py-gutter-xs rounded-sm bg-dark-primary text-dark-on-primary font-label text-label-md">生成双人合盘</button>
          </div>

          <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-dark-outline-variant">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-title text-title-md text-dark-on-surface" data-design-text-token="title-md">双方五行互补</span>
              <span id="synergy-pct" className="font-mono text-mono-md text-wuxing-wood tabular-nums" data-design-text-token="mono-md">互补 {pair.score}%</span>
            </div>
            {pair.elements.map((item) => (
              <div key={item.name} className="flex items-center gap-gutter-xs">
                <span className={`font-label text-label-sm w-6 ${WUXING_TEXT[item.name]}`} data-design-text-token="label-sm">{item.name}</span>
                <div className="flex-1 h-2 rounded-full bg-dark-surface-container-low overflow-hidden flex">
                  <div className={`h-full ${WUXING_BAR[item.name]}`} style={{ width: `${item.a}%` }}></div>
                  <div className={`h-full ${WUXING_BAR_SOFT[item.name]}`} style={{ width: `${item.b}%` }}></div>
                </div>
                <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums w-20 text-right whitespace-nowrap" data-design-text-token="mono-sm">{item.a}% / {item.b}%</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-gutter-xs pt-gutter-xs border-t border-dark-outline-variant">
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-sm text-wuxing-wood" data-design-text-token="label-sm">关系优势 · 性格互补</span>
                <span id="ins-adv-tag" className="font-label text-label-sm text-dark-primary" data-design-text-token="label-sm">{pair.advantage.tag}</span>
              </div>
              <p id="ins-adv-body" className="font-body text-body-md text-dark-on-surface text-pretty" data-design-text-token="body-md">
                {pair.advantage.body}
              </p>
            </div>
            <div className="rounded-sm bg-dark-surface-container-low border border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-sm text-wuxing-fire" data-design-text-token="label-sm">潜在冲突</span>
                <span id="ins-con-tag" className="font-label text-label-sm text-dark-on-surface-variant" data-design-text-token="label-sm">{pair.conflict.tag}</span>
              </div>
              <p id="ins-con-body" className="font-body text-body-md text-dark-on-surface text-pretty" data-design-text-token="body-md">
                {pair.conflict.body}
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
