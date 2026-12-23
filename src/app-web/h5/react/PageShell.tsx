/**
 * @file web/src/h5/react/PageShell.tsx — 整页外壳（header / demo-notice / main / 底部导航）
 * @module web/h5/react
 * @why 1:1 移植的最后一层：把参考稿 <body> 里那层 div.min-h-screen 连同 header、main、nav
 *      全部收进 React，五个 section 各自独立组件。到这里 markup.ts 整份退役，页面 DOM 全部由 React 渲染。
 * @deps ./IntakeSection ./ChartSection ./ReadingSection ./CompatSection ./TrendSection
 *      @/h5/{inline,install} 由 H5Page 在本组件提交之后调用（这些模块会在 React 渲染出的 DOM 上做装饰）
 * @used-by web/src/pages/H5Page.tsx（portal 到 document.body）
 *
 * 为什么 portal 到 body 而不是放到 #root 里：
 * 参考稿样式有 `body > div.min-h-screen`、`body.focus-five header` 这类「body 直接子元素」选择器，
 * 多套一层容器会让这些规则全部失配。
 *
 * 结构和 class/id 与参考稿逐字一致（来源 index.html <body> 内 div.min-h-screen 整块），不要手改，
 * 要改样式去 web/src/styles/h5.css。
 */
import { useEffect, useState } from 'react';
import { profilePillText } from '@/h5/facts'

import { ChartSection } from './ChartSection';
import { CompatSection } from './CompatSection';
import { PairEntryDialog } from './PairEntryDialog';
import { PrivacyFooter } from './PrivacyFooter';
import { SettingsButton } from './SettingsSheet';
import { hasEntered } from '@/lib/store';
import { IntakeSection } from './IntakeSection';
import { ReadingSection } from './ReadingSection';
import { TrendSection } from './TrendSection';

const PC_TABS = [
  ['sec-intake', '生辰排盘'], ['sec-chart', '命盘详情'], ['sec-reading', '专业解读'],
  ['sec-compat', '双人合盘'], ['sec-trend', '运势趋势'],
] as const;

export function PageShell() {
  const [pcTab, setPcTab] = useState<string>('');
  // 顶部 Tab 的选中态跟随底部隐藏导航（脚本切屏也会改它的 aria-selected）
  useEffect(() => {
    const sync = () => {
      const on = document.querySelector<HTMLElement>('.h5-star-nav .nav-link[aria-selected="true"]');
      if (on?.dataset.nav) setPcTab(on.dataset.nav);
    };
    sync();
    const links = document.querySelectorAll<HTMLElement>('.h5-star-nav .nav-link');
    const mo = new MutationObserver(sync);
    links.forEach((el) => mo.observe(el, { attributes: true, attributeFilter: ['aria-selected'] }));
    return () => mo.disconnect();
  }, []);
  const goTab = (id: string) => {
    setPcTab(id);
    document.querySelector<HTMLElement>(`.h5-star-nav .nav-link[data-nav="${id}"]`)?.click();
  };
  return (
<div className="min-h-screen flex flex-col max-w-md mx-auto bg-dark-background" data-stitch-vh="min-h-[884px]===min-h-screen">
      <header className="sticky top-0 z-20 bg-dark-surface-container-lowest border-b border-dark-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
      <div className="flex items-center gap-gutter-sm">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-dark-primary/70 bg-dark-surface-container-low text-dark-primary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <g className="animate-astrolabe">
              <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 2"></circle>
              <path d="M12 1.8V4.2M12 19.8V22.2M1.8 12H4.2M19.8 12H22.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"></path>
            </g>
            <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.3"></circle>
            <circle cx="12" cy="12" r="1.1" fill="currentColor"></circle>
          </svg>
        </span>
        <span className="font-headline text-headline-md text-dark-on-surface whitespace-nowrap" data-design-text-token="headline-md">玄知国学 <span className="brand-slash">/</span> 星历</span>
      </div>

      <nav className="pc-tabs" role="tablist" aria-label="PC 控制台">
        {PC_TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={pcTab === id} onClick={() => goTab(id)}>{label}</button>
        ))}
        <a className="pc-tab-link" role="tab" aria-selected={false} href="/LogicOraclyOrganizer/">官网</a>
      </nav>

      <div className="flex items-center gap-gutter-xs">
        <span id="header-profile-pill" className="font-mono text-mono-sm text-dark-primary px-gutter-sm py-gutter-xs rounded-sm bg-dark-surface-container-low border border-dark-outline-variant tabular-nums" data-design-text-token="mono-sm"><svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><circle cx="10" cy="10" r="9.2" fill="currentColor"/><circle cx="10" cy="7" r="3" fill="#182230"/><path d="M4.7 15.1a5.6 5.6 0 0 1 10.6 0 8.1 8.1 0 0 1-10.6 0" fill="#182230"/></svg>{profilePillText()}</span>
        <SettingsButton />
      </div>
    </header>
      {!hasEntered() && (
        <p className="h5-demo-notice">还没有填写生辰，下方是示例命盘。选个生肖先逛逛，填好生辰后生成你的命盘。</p>
      )}
      <main className="flex-1 px-gutter-md py-gutter-md pb-24 flex flex-col gap-gutter-lg">
        <IntakeSection />
        <ChartSection />
        <ReadingSection />
        <CompatSection />
        <TrendSection />
        <PrivacyFooter />
      </main>
      {/* PC 控制台：底部导航移除，改顶部 Tab（按钮保留供 Tab 驱动） */}
      <nav aria-label="H5 底部导航" role="tablist" className="h5-star-nav" style={{ display: 'none' }}>
      <button type="button" role="tab" aria-selected="true" data-nav="sec-intake" className="nav-link"><span>生辰排盘</span></button>
      <button type="button" role="tab" aria-selected="false" data-nav="sec-chart" className="nav-link"><span>命盘详情</span></button>
      <button type="button" role="tab" aria-selected="false" data-nav="sec-reading" className="nav-link"><span>专业解读</span></button>
      <button type="button" role="tab" aria-selected="false" data-nav="sec-compat" className="nav-link"><span>双人合盘</span></button>
      <button type="button" role="tab" aria-selected="false" data-nav="sec-trend" className="nav-link"><span>运势趋势</span></button>
    </nav>
      <PairEntryDialog />
    </div>
  );
}
