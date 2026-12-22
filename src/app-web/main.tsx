/**
 * @file web/src/main.tsx — SPA 入口
 * @module web
 * @why 装上日志转发通道、兜住未捕获错误、挂载 React
 * @deps web/src/app/App, web/src/lib/log
 * @used-by web/index.html
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/app/App';
import { ErrorBoundary } from '@/components/error-boundary';
import { DEV_BUILD_MARKER, forwardToNative, installLogForwarding } from '@/lib/log';
import { bootChart } from '@/lib/store';

/**
 * 设备上跑的是内联 HTML，WebView 控制台看不见。
 * 日志转发统一走 @/lib/log（生产不转发 + 限流 + 原生回包期间静默），
 * 这里只负责装上通道、兜住未捕获错误。
 */
installLogForwarding();
// 刚点过「开始排盘」：在首屏绘制前先藏住各个面板，等 H5Page 切到命盘屏再显出来，避免先闪一下生辰排盘
try {
  if (window.sessionStorage.getItem('xuanzhi:land-after-reload') === '1') {
    document.documentElement.classList.add('h5-landing-pending');
  }
} catch {
  /* 隐私模式忽略 */
}
// 引用这个编译期标记，保证它不会被当成无用代码摇掉 —— 构建脚本靠它判断
// 这份产物到底是 dev 还是 production（见 scripts/build-web.mjs）。
if (DEV_BUILD_MARKER) forwardToNative('info', '[web] dev build: 日志转发已启用');

window.addEventListener('error', (event) => {
  const detail = event.error instanceof Error ? event.error.stack ?? '' : '';
  forwardToNative('error', event.message || 'window.onerror', detail);
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  const message = reason instanceof Error ? `${reason.name}: ${reason.message}` : String(reason);
  forwardToNative('error', `unhandledrejection: ${message}`, reason instanceof Error ? reason.stack ?? '' : '');
});

/**
 * 排盘要赶在 React 首次渲染之前：组件（四柱卡、页头、合盘）是同步读 chart.ts 的容器取数，
 * 晚一拍就会先画出示例数据再跳变。
 */
try {
  bootChart();
} catch (error) {
  forwardToNative('error', '排盘失败，退到示例数据', error instanceof Error ? error.stack ?? '' : String(error));
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* 兜底：任何渲染期异常都给个能自救的界面，不要白屏 */}
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
