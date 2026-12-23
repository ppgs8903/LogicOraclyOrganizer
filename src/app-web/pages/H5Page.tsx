/**
 * @file web/src/pages/H5Page.tsx — 参考稿 H5 页面宿主（整页已由 React 渲染）
 * @module web/pages
 * @why 1:1 移植收尾：页面 DOM 全部由 React 渲染（PageShell + 五个 section 组件），
 *      参考稿（/Users/alextao/Desktop/klbb/code/index.html）的行为模块逐字搬过来，
 *      在 React 提交之后接管页面做装饰与交互。markup.ts 已退役。
 * @deps @/h5/inline, @/h5/install, @/h5/react/PageShell, @/styles/h5.css
 * @used-by web/src/app/router.tsx
 *
 * 启动顺序（不能反）：
 *   1. 首帧不渲染，先把 body/html 上的类名补齐
 *   2. 渲染 PageShell 到 document.body（参考稿样式依赖 `body > div.min-h-screen` 这类选择器，
 *      所以必须 portal 到 body，不能塞进 #root 再套一层容器）
 *   3. React 提交完成后才跑参考稿脚本：它们要在「结构已经存在」的前提下重排命盘五屏、
 *      生成太极星盘 / 能量环等 SVG，早一拍就会拿到 null
 *
 * 注意：脚本跑完之后不能再 setState 触发整页重渲染 —— 那些脚本会移动/改写 React 拥有的节点，
 * 再来一次 reconcile 会把它们的成果抹掉。所以 mounted 只翻一次。
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { installInline } from '@/h5/inline'
import { installModules } from '@/h5/install';
import { installMonthBarClicks } from '@/h5/h5-trend-months';
import { installChartGlance } from '@/h5/h5-chart-glance';
import { installGuardian } from '@/h5/h5-guardian';
import { installChartLayout } from '@/h5/h5-chart-layout';
import { installPairNames } from '@/h5/h5-pair-names';
import { installPillarImpact } from '@/h5/h5-pillar-impact';
import { installTaijiEnergy } from '@/h5/h5-taiji-energy';
import { installTaijiReading } from '@/h5/h5-taiji-reading';
import { PageShell } from '@/h5/react/PageShell';

/** 参考稿 <body> 上的类名，脚本/CSS 按它做颜色与前缀判断，照抄一份。 */
const BODY_CLASSES = ['bg-dark-background', 'text-dark-on-background', 'font-body', 'antialiased'];

/**
 * 全局只装一次：StrictMode 会双跑 effect，路由来回切也会重挂。
 * 重复安装会绑两遍监听、生成两套 SVG（id 重复）。
 */
let scriptsRan = false;

/**
 * 参考稿这些行为脚本是一次性「接管 + 装饰」DOM 的（重排五屏、生成上千个 SVG 节点、挪动卡片），
 * 热更新重放它们会重复装饰甚至互相打架，所以本模块一旦被 HMR 更新就整页刷新 ——
 * 这样开发时看到的永远是「React 渲染 + 脚本跑完」的完整页面，不会停在半成品状态。
 */
if (import.meta.hot) {
  import.meta.hot.accept(() => {
    window.location.reload();
  });
}

export function H5Page() {
  const [mounted, setMounted] = useState(false);

  // 第一拍：补齐 body/html 类名，然后放行渲染
  useEffect(() => {
    document.body.classList.add(...BODY_CLASSES);
    // 参考稿是 <html class="dark">，Tailwind 的暗色 token 靠它生效。
    document.documentElement.classList.add('dark');
    setMounted(true);
  }, []);

  // 第二拍：React 提交之后，让参考稿脚本接管（顺序不能换：内联脚本先建结构，总装逻辑再装饰）
  useEffect(() => {
    if (!mounted || scriptsRan) return;
    scriptsRan = true;
    installInline();
    installModules();
    // 参考稿把流月柱子做成了纯装饰，这里补一层点击通道（必须在内联脚本生成柱子之后）
    installMonthBarClicks();
    // 命盘详情「四柱」屏补一条速览条（数值取自能量卡/大运盘，必须在它们渲染完之后）
    installChartGlance();
    // 「守护」屏顶部：主守护神兽 + 守护星宿摘要（按四柱地支推）
    installGuardian();
    // 「守护」屏层级整理：拆开头部的混装标题、报告入口上提（必须在摘要卡插入之后）
    installChartLayout();
    // 「双人合盘」两个人名旁挂编辑入口（合盘对象切换会重绘，模块内自带观察器重挂）
    installPairNames();
    // 「守护」屏太极星盘：五行球按占比分级亮度，然后在盘下补一块能量影响解读
    installTaijiEnergy();
    installTaijiReading();
    // 四柱详情卡补一行「对你意味着什么、可以怎么做」
    installPillarImpact();
    // 保险丝：参考稿脚本靠「点一下底部导航」来显示第一屏，万一某段脚本中途抛错，
    // 会出现「只有底部导航、内容全空」的假死页面。这里兜一下：没有任何一屏可见就手动点第一屏。
    const ids = ['sec-intake', 'sec-chart', 'sec-reading', 'sec-compat', 'sec-trend'];
    const anyVisible = ids.some((id) => {
      const el = document.getElementById(id);
      return el ? !el.hasAttribute('hidden') && getComputedStyle(el).display !== 'none' : false;
    });
    const seg = window.location.pathname.split('/').filter(Boolean).pop();
    const pcTab = ['intake', 'chart', 'reading', 'compat', 'trend'].includes(seg ?? '') ? `sec-${seg}` : 'sec-chart';
    if (!anyVisible) document.querySelector<HTMLElement>(`[data-nav="${document.body.classList.contains('pc-console') ? pcTab : 'sec-intake'}"]`)?.click();
    // 刚点过「开始排盘」：这次重载后落到命盘详情屏；普通打开仍停在生辰排盘
    try {
      if (window.sessionStorage.getItem('xuanzhi:land-after-reload') === '1') {
        window.sessionStorage.removeItem('xuanzhi:land-after-reload');
        document.querySelector<HTMLElement>(`[data-nav="${document.body.classList.contains('pc-console') ? pcTab : 'sec-chart'}"]`)?.click();
        requestAnimationFrame(() => document.documentElement.classList.remove('h5-landing-pending'));
      } else {
        document.documentElement.classList.remove('h5-landing-pending');
      }
    } catch {
      /* 隐私模式忽略 */
    }
  }, [mounted]);

  if (!mounted) return null;
  return createPortal(<PageShell />, document.body);
}