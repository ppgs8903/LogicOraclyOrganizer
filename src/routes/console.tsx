import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useState } from 'react';

// PC 控制台 = App web 组件整套 CV（src/app-web 与 App web/src 同源），仅客户端渲染
const App = lazy(async () => {
  const { bootChart } = await import('../app-web/lib/store');
  try { bootChart(); } catch { /* 示例数据兜底 */ }
  const m = await import('../app-web/app/App');
  return { default: m.App };
});

export const Route = createFileRoute('/console')({
  component: ConsolePage,
});

const TABS = [
  ['sec-intake', '生辰排盘'], ['sec-chart', '命盘详情'], ['sec-reading', '专业解读'],
  ['sec-compat', '双人合盘'], ['sec-trend', '运势趋势'],
] as const;

function ConsoleLoading() {
  return (
    <div className="pc-loading" role="status" aria-live="polite">
      <span className="pc-loader" aria-hidden="true" />
      <strong>玄知国学</strong>
      <span>加载控制台…</span>
    </div>
  );
}

function ConsolePage() {
  const [tab, setTab] = useState<string>('sec-chart');
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // App 的 PageShell 通过 createPortal 挂到 document.body，不在 .pc-console 容器内，
    // 所以 PC 专属样式必须用 body 上的类来命中。
    document.body.classList.add('pc-console');
    setMounted(true);
    let raf = 0;
    let frames = 0;
    let clicked = 0;
    // 脚本挂载后会先落到「生辰排盘」，等命盘屏真正可见再撤掉 loading，避免中间闪一屏
    const boot = () => {
      frames += 1;
      const btn = document.querySelector<HTMLButtonElement>('[data-nav="sec-chart"]');
      const chart = document.getElementById('sec-chart');
      if (btn && chart) {
        const visible = !chart.hasAttribute('hidden') && getComputedStyle(chart).display !== 'none';
        if (visible) { setReady(true); return; }
        if (!clicked || frames - clicked > 12) { btn.click(); clicked = frames; }
      }
      if (frames > 600) { setReady(true); return; }
      raf = requestAnimationFrame(boot);
    };
    raf = requestAnimationFrame(boot);
    return () => {
      cancelAnimationFrame(raf);
      document.body.classList.remove('pc-console');
    };
  }, []);

  if (!mounted) return <ConsoleLoading />;
  return (
    <div className="pc-console">
      <div className="pc-tabs" role="tablist" aria-label="PC 控制台">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => {
            setTab(id);
            document.querySelector<HTMLButtonElement>(`[data-nav="${id}"]`)?.click();
          }}>{label}</button>
        ))}
        <a href="/LogicOraclyOrganizer/" style={{ alignSelf: 'center', color: 'var(--muted)' }}>返回官网</a>
      </div>
      <Suspense fallback={<ConsoleLoading />}>
        <App />
      </Suspense>
      {!ready && <ConsoleLoading />}
    </div>
  );
}
