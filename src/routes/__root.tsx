import { HeadContent, Link, Outlet, Scripts, createRootRoute, useLocation } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import '@fontsource/jetbrains-mono/400.css';
import 'lxgw-wenkai-webfont/lxgwwenkai-regular.css';
import 'lxgw-wenkai-webfont/lxgwwenkai-bold.css';
import '../styles.css';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: '玄知国学｜八字排盘 · 真太阳时校准' },
      { name: 'description', content: '玄知国学：八字排盘、真太阳时校准、大运流年、双人合盘，全部本地计算，不收集数据。' },
      { property: 'og:title', content: '玄知国学' },
      { property: 'og:image', content: 'https://ppgs8903.github.io/LogicOraclyOrganizer/assets/og-cover.jpg' },
    ],
    links: [{ rel: 'icon', href: '/LogicOraclyOrganizer/assets/icon.png' }],
  }),
  component: RootComponent,
});

function RootComponent() {
  const isHome = useLocation({ select: (l) => l.pathname === '/' || l.pathname.endsWith('/LogicOraclyOrganizer/') });
  if (isHome) return (<RootDocument><Outlet /></RootDocument>);
  return (
    <RootDocument>
      <header className="site-header">
        <Link to="/" className="brand"><i>玄</i>玄知 / 国学</Link>
        <nav>
          <Link to="/">首页</Link>
          <a href="/LogicOraclyOrganizer/console.html">PC 控制台</a>
          <Link to="/daily">今日运势</Link>
          <Link to="/draw">每日一签</Link>
          <Link to="/blog">命理博客</Link>
          <Link to="/faq">常见问题</Link>
          <a href="https://apps.apple.com/app/id6796499456">iOS 下载</a>
        </nav>
      </header>
      <Outlet />
      <footer className="site-footer">
        <div>
          <strong>玄知国学</strong>
          <p>内容仅供传统文化参考与自我了解，不构成医疗、法律、投资或人生决策建议。</p>
        </div>
        <nav>
          <a href="/LogicOraclyOrganizer/privacy.html">隐私政策</a>
          <a href="/LogicOraclyOrganizer/terms.html">服务条款</a>
          <a href="/LogicOraclyOrganizer/support.html">支持与联系</a>
        </nav>
      </footer>
    </RootDocument>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}
