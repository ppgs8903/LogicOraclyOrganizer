import { HeadContent, Outlet, Scripts, createRootRoute, useLocation } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { ConsoleRoute } from '../components/console-page';
import '../design.css';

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
    links: [{ rel: 'icon', href: '/LogicOraclyOrganizer/favicon.png' }],
  }),
  component: RootComponent,
});

function RootComponent() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const isConsole = pathname.includes('/console');
  return (
    <RootDocument>
      {isConsole ? <ConsoleRoute /> : <Outlet />}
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
