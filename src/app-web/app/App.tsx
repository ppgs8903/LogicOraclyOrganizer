/**
 * @file web/src/app/App.tsx — SPA 根组件
 * @module web/app
 * @why 装上桥的投递通道、订阅原生推送、握手
 * @deps web/src/bridge, web/src/stores
 * @used-by web/src/main.tsx
 */
import { useEffect } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { HashRouter, MemoryRouter } from 'react-router-dom';

import { AppRoutes } from '@/app/router';
import { bridge } from '@/bridge';
import { withBridgeDelivery } from '@/lib/log';
import { useAppStore } from '@/stores/app';
import '@/styles/app.css';
// 参考稿（H5）的全部自定义样式（已包含 h5-utilities 的全部工具类）：必须排在最后，才能覆盖工具类。
import '@/styles/h5.css';
// 运势/趋势板块：配色回退到老版本（深石墨 + 金），字号仍用新版。必须最后加载。
import '@/styles/h5-trend-legacy-colors.css';
// 二十八宿能量场与星宿解读（参考稿只有一行「第几宿」）。
import '@/styles/h5-mansion-energy.css';
// 全局背景（星夜山水底图 + 压暗层）。要盖掉 app.css 的纯色底，放最后。
import '@/styles/h5-bg.css';
// 交付版稳定性修补（底部导航高度钉死等）。必须最后加载，优先级最高。
import '@/styles/h5-fixes.css';
// 排盘表单里的 shadcn 下拉（年/月/日、时/分）：本项目不走实时 Tailwind 扫描，
// 组件样式写在这里，必须排在 h5-fixes 之后才能压住表单的通用输入框规则。
import '@/styles/h5-controls.css';
// 右上角设置 + 生肖空状态 + 背景压暗。最后加载，盖住前面的背景/顶栏规则。
import '@/styles/h5-settings-zodiac.css';
// 仪式感动效层（视差/流光/水墨显现/星尘），最后加载。
import '@/styles/h5-interactions.css';

/**
 * 容器里可能没有真实 origin（about:srcdoc、WebView 的 loadHTMLString 等），
 * 这时 react-router 内部 new URL() 会抛 Invalid URL 直接白屏。
 * 有 http(s) origin 用 HashRouter（保留 hash 深链/后退），否则退化成 MemoryRouter。
 */
const hasHttpOrigin = (() => {
  if (typeof window === 'undefined') return false;
  return window.location.protocol === 'http:' || window.location.protocol === 'https:';
})();

const Router = (hasHttpOrigin ? HashRouter : MemoryRouter) as ComponentType<{ children: ReactNode }>;

export function App() {
  const setBridgeStatus = useAppStore((s) => s.setBridgeStatus);
  const pushEvent = useAppStore((s) => s.pushEvent);

  // 禁止长按/拖拽（长按后滚动会把内容拖着走）
  useEffect(() => {
    const stopDrag = (e: Event) => {
      if (e.target instanceof HTMLImageElement) e.preventDefault();
    };
    document.addEventListener('dragstart', stopDrag, true);
    // 后台暂停常驻动画；键盘弹起时收起固定底栏，避免遮挡输入
    const onVisibility = () => document.documentElement.classList.toggle('h5-page-hidden', document.hidden);
    const onFocusIn = (e: Event) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        document.documentElement.classList.add('h5-keyboard-open');
      }
    };
    const onFocusOut = () => document.documentElement.classList.remove('h5-keyboard-open');
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('dragstart', stopDrag, true);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  // 仪式感交互：视差变量、星尘、卡片渐进显现、底栏棘轮震动、导航历史与滚动恢复
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    const onPointer = (e: PointerEvent) => {
      root.style.setProperty('--px', String((e.clientX / window.innerWidth - 0.5) * 2));
      root.style.setProperty('--py', String((e.clientY / window.innerHeight - 0.5) * 2));
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      root.style.setProperty('--px', String(Math.max(-1, Math.min(1, e.gamma / 28))));
      root.style.setProperty('--py', String(Math.max(-1, Math.min(1, (e.beta - 42) / 28))));
    };
    if (!reduced) {
      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('deviceorientation', onTilt);
    }

    // 星尘粒子（轻量 canvas，后台/减弱动态时停）
    let raf = 0;
    let canvas: HTMLCanvasElement | null = null;
    if (!reduced) {
      canvas = document.createElement('canvas');
      canvas.className = 'h5-stardust';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      const stars = Array.from({ length: 56 }, () => ({
        x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.5,
        s: 0.008 + Math.random() * 0.02, p: Math.random() * Math.PI * 2,
      }));
      const draw = (t: number) => {
        if (!ctx || !canvas) return;
        canvas.width = window.innerWidth; canvas.height = window.innerHeight;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const star of stars) {
          star.y -= star.s / 100; if (star.y < -0.02) star.y = 1.02;
          const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t / 1600 + star.p));
          ctx.beginPath();
          ctx.arc(star.x * canvas.width, star.y * canvas.height, star.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(232,213,168,${0.5 * twinkle})`;
          ctx.fill();
        }
        if (!document.hidden) raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !reduced) raf = requestAnimationFrame(draw);
      });
    }

    // 卡片渐进显现（脚本生成的 DOM 也能覆盖：MutationObserver 补挂）
    const io = reduced ? null : new IntersectionObserver(
      (entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io?.unobserve(en.target); } }),
      { threshold: 0.08 },
    );
    const watch = () => {
      if (!io) return;
      document.querySelectorAll('main article, main .h5-zodiac, main section > div').forEach((el) => {
        if (!el.classList.contains('h5-reveal')) { el.classList.add('h5-reveal'); io.observe(el); }
      });
    };
    watch();
    const mo = new MutationObserver(() => watch());
    mo.observe(document.body, { childList: true, subtree: true });

    // 导航：棘轮震动 + hash 历史 + 每屏滚动恢复
    const scrollBySection = new Map<string, number>();
    let currentSection = 'sec-intake';
    const isPcConsole = window.location.pathname.includes('/console');
    const pathForSection = (id: string) => `${import.meta.env.BASE_URL}console/${id.replace('sec-', '')}`;
    const onNavClick = (e: Event) => {
      const link = (e.target as HTMLElement).closest<HTMLElement>('.nav-link');
      if (!link?.dataset.nav) return;
      scrollBySection.set(currentSection, window.scrollY);
      currentSection = link.dataset.nav;
      void bridge.send('HAPTIC', { style: 'light' }).catch(() => undefined);
      try {
        window.history.pushState({ section: currentSection }, '', isPcConsole ? pathForSection(currentSection) : `#${currentSection}`);
      } catch { /* WebView 忽略 */ }
      const restore = scrollBySection.get(currentSection) ?? 0;
      window.setTimeout(() => window.scrollTo({ top: restore }), 60);
    };
    const onPop = () => {
      const id = isPcConsole
        ? `sec-${window.location.pathname.split('/').filter(Boolean).pop() ?? ''}`
        : window.location.hash.replace('#', '');
      const link = document.querySelector<HTMLElement>(`.nav-link[data-nav="${id}"]`);
      if (link && id !== currentSection) link.click();
    };
    document.addEventListener('click', onNavClick, true);
    window.addEventListener('popstate', onPop);

    return () => {
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('deviceorientation', onTilt);
      document.removeEventListener('click', onNavClick, true);
      window.removeEventListener('popstate', onPop);
      cancelAnimationFrame(raf);
      canvas?.remove();
      io?.disconnect();
      mo.disconnect();
    };
  }, []);

  useEffect(() => {
    setBridgeStatus(bridge.available ? 'ready' : 'unavailable');
    // 投递期间静默日志（withBridgeDelivery 会计数）：
    // 回包引起的重渲染不应该反过来产生新的日志转发，否则是无限回声。
    window.__NATIVE_BRIDGE_DELIVER__ = (raw: string) => withBridgeDelivery(() => bridge.handle(raw));
    // 只有真正的推送才更新 store；*_RESULT 已在 bridge.handle 里被丢弃，
    // 这里再挡一次是为了让意图显式：回包不是事件。
    const off = bridge.subscribe((message) => {
      if (message.type.endsWith('_RESULT')) return;
      pushEvent(message.type);
    });

    bridge.emit('APP_READY', { route: window.location.hash || '#/' });

    return () => {
      off();
      delete window.__NATIVE_BRIDGE_DELIVER__;
    };
  }, [pushEvent, setBridgeStatus]);

  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}
