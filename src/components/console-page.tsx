import { lazy, Suspense, useEffect, useState } from 'react';

// PC 控制台 = App web 组件整套 CV（src/app-web 与 App web/src 同源），仅客户端渲染
const App = lazy(async () => {
  const { bootChart } = await import('../app-web/lib/store');
  try { bootChart(); } catch { /* 示例数据兜底 */ }
  const m = await import('../app-web/app/App');
  return { default: m.App };
});

const TAB_SECTIONS: Record<string, string> = {
  intake: 'sec-intake',
  chart: 'sec-chart',
  reading: 'sec-reading',
  compat: 'sec-compat',
  trend: 'sec-trend',
};

function ConsoleLoading() {
  return (
    <div className="pc-loading" role="status" aria-live="polite">
      <span className="pc-loader" aria-hidden="true" />
      <strong>玄知国学</strong>
      <span>加载控制台…</span>
    </div>
  );
}

export function ConsoleRoute() {
  const seg = typeof window === 'undefined' ? '' : (window.location.pathname.split('/').filter(Boolean).pop() ?? '');
  const tab = ['intake', 'chart', 'reading', 'compat', 'trend'].includes(seg) ? seg : undefined;
  return <ConsolePage tab={tab} />;
}

export function ConsolePage({ tab }: { tab?: string }) {
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const targetNav = (tab && TAB_SECTIONS[tab]) || 'sec-chart';

  useEffect(() => {
    // App 的 PageShell 通过 createPortal 挂到 document.body，不在 .pc-console 容器内，
    // 所以 PC 专属样式必须用 body 上的类来命中。
    document.body.classList.add('pc-console');
    setMounted(true);
    let raf = 0;
    let frames = 0;
    let clicked = 0;
    // 脚本挂载后会先落到「生辰排盘」，等目标屏真正可见再撤掉 loading，避免中间闪一屏
    const boot = () => {
      frames += 1;
      const btn = document.querySelector<HTMLButtonElement>(`[data-nav="${targetNav}"]`);
      const panel = document.getElementById(targetNav);
      if (btn && panel) {
        const visible = !panel.hasAttribute('hidden') && getComputedStyle(panel).display !== 'none';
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
  }, [targetNav]);

  if (!mounted) return <ConsoleLoading />;
  return (
    <div className="pc-console">
      <Suspense fallback={<ConsoleLoading />}>
        <App />
      </Suspense>
      {!ready && <ConsoleLoading />}
    </div>
  );
}
