/**
 * @file web/src/h5/react/SettingsSheet.tsx — 右上角设置入口与设置面板
 * @module web/h5/react
 * @why 协议与合规入口统一收进右上角设置：隐私政策、服务条款、素材致谢、
 *      清除本机档案都在这里，游客不填信息也能打开（审核要求隐私可达）。
 *      页脚只保留一行娱乐免责小字，不再承担协议入口。
 * @deps react, react-dom（createPortal）
 * @used-by web/src/h5/react/PageShell.tsx（header 右上角）
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

type Section = 'privacy' | 'terms' | 'credits' | null;

const SECTIONS: { key: Exclude<Section, null>; title: string; body: string[] }[] = [
  {
    key: 'privacy',
    title: '隐私政策',
    body: [
      '玄知国学是一款传统文化参考工具。排盘与解读内容由你填写的出生信息按传统规则自动推算，仅供文化参考与自我了解，不构成医疗、法律、投资、心理或人生决策建议。',
      '你的出生资料与生肖选择只保存在本机（设备本地存储），不上传服务器、不联网发送、不收集、不共享，也没有账号体系；卸载 App 或在下方清除本机档案后即删除。',
      '本 App 不申请通讯录、定位、相机、相册、麦克风等权限，不使用广告、统计或追踪 SDK。隐私相关问题可通过 App Store 页面联系开发者。',
    ],
  },
  {
    key: 'terms',
    title: '服务条款与免责声明',
    body: [
      '内容按传统排盘规则自动推算，仅供传统文化参考与自我了解，不构成医疗、法律、投资或人生决策建议；涉及健康、财务与重大人生决定时，请咨询专业人士。',
      '你填写的信息只用于在本机生成排盘结果。因输入错误、时区或历法口径差异造成的结果偏差，请以出生记录核对后重新排盘。',
      'App 内的文字、排盘结果与视觉素材仅供个人使用；未经许可不得批量抓取、转售或冒充官方服务。',
    ],
  },
  {
    key: 'credits',
    title: '素材与开源致谢',
    body: [
      '十二生肖、祥云与山水背景为本项目定制的视觉素材；四象神兽与星脊底纹为项目内素材。字体使用霞鹜文楷、站酷小薇等开源字体，许可文件随包附带（web/public/licenses）。',
      '排盘历法计算使用 lunar-typescript 等开源库，感谢开源社区。',
    ],
  },
];

/**
 * 右上角齿轮按钮 + 设置面板（底部抽屉式）。
 *
 * @returns header 里的 44px 齿轮按钮；点开后在 body 上挂设置面板
 * @side-effects 打开时给 document 加 keydown 监听；清除档案会删 localStorage 并重载
 */
export function SettingsButton() {
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<Section>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const clearLocalData = () => {
    try {
      window.localStorage.removeItem('xuanzhi.profile.v1');
      window.localStorage.removeItem('xuanzhi.zodiac.v1');
      window.sessionStorage.removeItem('xuanzhi:land-after-reload');
    } catch {
      /* 隐私模式忽略 */
    }
    window.location.reload();
  };

  const active = SECTIONS.find((item) => item.key === section);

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
              <strong>{active ? active.title : '设置'}</strong>
              <button type="button" className="h5-settings-close" aria-label="关闭设置" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>
            {active ? (
              <div className="h5-settings-body">
                {active.body.map((paragraph) => (
                  <p key={paragraph.slice(0, 12)}>{paragraph}</p>
                ))}
                <button type="button" className="h5-settings-back" onClick={() => setSection(null)}>
                  返回设置
                </button>
              </div>
            ) : (
              <div className="h5-settings-list">
                <p className="h5-settings-group">协议与合规</p>
                {SECTIONS.map((item) => (
                  <button key={item.key} type="button" className="h5-settings-row" onClick={() => setSection(item.key)}>
                    <span>{item.title}</span>
                    <span aria-hidden="true">›</span>
                  </button>
                ))}
                <p className="h5-settings-group">本机数据</p>
                {confirmClear ? (
                  <div className="h5-settings-confirm">
                    <p>清除后，本机保存的生辰档案与生肖选择会被删除，页面回到未填写状态。</p>
                    <div>
                      <button type="button" className="h5-settings-danger" onClick={clearLocalData}>
                        确认清除
                      </button>
                      <button type="button" className="h5-settings-back" onClick={() => setConfirmClear(false)}>
                        取消
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="h5-settings-row" onClick={() => setConfirmClear(true)}>
                    <span>清除本机档案</span>
                    <span aria-hidden="true">›</span>
                  </button>
                )}
                <p className="h5-settings-about">玄知国学 v1.0.0 · 八字排盘 · 真太阳时校准<br />数据只存本机 · 内容仅供传统文化参考</p>
                <p className="h5-settings-about">
                  <a href="https://ppgs8903.github.io/LogicOraclyOrganizer/" target="_blank" rel="noreferrer">官网</a>
                  {' · '}
                  <a href="https://ppgs8903.github.io/LogicOraclyOrganizer/privacy.html" target="_blank" rel="noreferrer">隐私政策（网页版）</a>
                  {' · '}
                  <a href="https://ppgs8903.github.io/LogicOraclyOrganizer/support.html" target="_blank" rel="noreferrer">支持</a>
                </p>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
