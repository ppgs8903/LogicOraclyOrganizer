/**
 * @file web/src/pages/HomePage.tsx — 首页占位
 * @module web/pages
 * @why 骨架工程需要一个页面，同时用来验证桥是否通
 * @deps web/src/bridge, web/src/stores
 * @used-by web/src/app/router.tsx
 */
import { useEffect, useState } from 'react';

import { bridge } from '@/bridge';
import { useAppStore } from '@/stores/app';

export function HomePage() {
  const bridgeStatus = useAppStore((s) => s.bridgeStatus);
  const events = useAppStore((s) => s.events);
  const [nativePlatform, setNativePlatform] = useState<string>('');

  useEffect(() => {
    // 握手：证明 web → native → web 这条回路是通的
    void bridge
      .send('APP_READY', { route: window.location.hash || '#/' })
      .then((reply) => {
        const platform = reply.payload.platform;
        if (typeof platform === 'string') setNativePlatform(platform);
      })
      .catch(() => {
        // 普通浏览器里没有原生通道，属于预期情况
      });
  }, []);

  return (
    <main className="flex h-full flex-col items-center justify-center gap-3 px-6">
      <h1 className="text-2xl font-bold text-text">玄知</h1>
      <p className="text-sm text-muted">WebView + Native 骨架已就绪</p>

      <dl className="mt-6 space-y-1 text-xs text-muted">
        <div className="flex gap-2">
          <dt>桥状态</dt>
          <dd className="text-text">{bridgeStatus}</dd>
        </div>
        <div className="flex gap-2">
          <dt>原生平台</dt>
          <dd className="text-text">{nativePlatform || '—'}</dd>
        </div>
        <div className="flex gap-2">
          <dt>原生推送</dt>
          <dd className="text-text">{events.length ? events.join(', ') : '—'}</dd>
        </div>
      </dl>
    </main>
  );
}
