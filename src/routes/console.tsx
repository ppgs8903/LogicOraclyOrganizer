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

function ConsolePage() {
  const [tab, setTab] = useState<string>('sec-chart');
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // App 的 PageShell 通过 createPortal 挂到 document.body，不在 .pc-console 容器内，
    // 所以 PC 专属样式必须用 body 上的类来命中。
    document.body.classList.add('pc-console');
    setMounted(true);
    const id = setTimeout(() => document.querySelector<HTMLButtonElement>('[data-nav="sec-chart"]')?.click(), 600);
    return () => { clearTimeout(id); document.body.classList.remove('pc-console'); };
  }, []);
  if (!mounted) return <p style={{ padding: 40, color: '#a5b2c6' }}>加载控制台…</p>;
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
      <Suspense fallback={<p style={{ padding: 40, color: '#a5b2c6' }}>加载控制台…</p>}>
        <App />
      </Suspense>
    </div>
  );
}
