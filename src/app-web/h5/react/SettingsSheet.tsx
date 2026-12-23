/**
 * @file web/src/h5/react/SettingsSheet.tsx — 右上角设置入口与设置面板
 * @module web/h5/react
 * @why 协议与合规入口统一收进右上角设置：隐私政策、服务条款、素材致谢、
 *      清除本机档案都在这里，游客不填信息也能打开（审核要求隐私可达）。
 *      每一项都由独立页面承载，设置面板只做入口列表。
 * @deps react, react-dom（createPortal）
 * @used-by web/src/h5/react/PageShell.tsx（header 右上角）
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const BASE = '/LogicOraclyOrganizer/';

const SECTIONS: { key: string; title: string; href: string }[] = [
  { key: 'privacy', title: '隐私政策', href: `${BASE}privacy.html` },
  { key: 'terms', title: '服务条款与免责声明', href: `${BASE}terms.html` },
  { key: 'credits', title: '素材与开源致谢', href: `${BASE}credits.html` },
];

/**
 * 右上角齿轮按钮 + 设置面板。
 *
 * @returns header 里的 44px 齿轮按钮；点开后在 body 上挂设置面板
 * @side-effects 打开时给 document 加 keydown 监听
 */
export function SettingsButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="h5-settings-btn"
        aria-label="打开设置"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3.2" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.51 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.24.6.86 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z" />
        </svg>
      </button>
      {open && createPortal(
        <div
          className="h5-settings-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="设置"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="h5-settings-sheet">
            <div className="h5-settings-head">
              <strong>设置</strong>
              <button type="button" className="h5-settings-close" aria-label="关闭设置" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>
            <div className="h5-settings-list">
              <p className="h5-settings-group">协议与合规</p>
              {SECTIONS.map((item) => (
                <a key={item.key} className="h5-settings-row" href={item.href}>
                  <span>{item.title}</span>
                  <span aria-hidden="true">›</span>
                </a>
              ))}
              <p className="h5-settings-group">本机数据</p>
              <a className="h5-settings-row" href={`${BASE}local-data.html`}>
                <span>清除本机档案</span>
                <span aria-hidden="true">›</span>
              </a>
              <p className="h5-settings-about">玄知国学 v1.0.0 · 八字排盘 · 真太阳时校准<br />数据只存本机 · 内容仅供传统文化参考</p>
              <p className="h5-settings-about">
                <a href={`${BASE}`} target="_blank" rel="noreferrer">官网</a>
                {' · '}
                <a href={`${BASE}privacy.html`} target="_blank" rel="noreferrer">隐私政策（网页版）</a>
                {' · '}
                <a href={`${BASE}support.html`} target="_blank" rel="noreferrer">支持</a>
              </p>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
