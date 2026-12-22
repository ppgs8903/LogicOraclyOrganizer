/**
 * @file web/src/components/error-boundary.tsx — 整页兜底：任何渲染期异常都不要变成白屏
 * @module web/components
 * @why 之前只要有一个组件在渲染时抛错（例如本地档案里的日期排不出盘），
 *      React 会把整棵树卸载 → 用户看到的就是纯白屏，连刷新都救不回来，
 *      因为坏档案还在 localStorage 里，重载会再次抛同样的错。
 *      这里兜住异常，给一个能自己救回来的出口：清掉本机档案再重来。
 * @deps react、@/lib/log 的 forwardToNative
 * @used-by web/src/main.tsx
 */
import { Component, type ErrorInfo, type ReactNode } from 'react';

import { forwardToNative } from '@/lib/log';

/** 与 lib/store.ts 保持一致：清档案就是删这个键 */
const STORAGE_KEY = 'xuanzhi.profile.v1';

type Props = { children: ReactNode };
type State = { error: Error | null };

/** 兜底界面：说清楚发生了什么 + 一个「清掉本机档案重来」的按钮 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  /** 捕获子树异常，同时把堆栈转给原生侧（设备上控制台看不见） */
  componentDidCatch(error: Error, info: ErrorInfo) {
    this.setState({ error });
    // 开发构建下留一份堆栈在 window 上，方便控制台/自动化直接读
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__LAST_RENDER_ERROR__ = error.stack ?? '';
    forwardToNative('error', `render: ${error.message}`, `${error.stack ?? ''}\n${info.componentStack ?? ''}`);
  }

  /** 删掉本机档案并重载：这条路径能救回「脏档案导致每次启动都抛错」的白屏 */
  private resetProfile = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // 隐私模式下删不掉也无所谓，下面照样重载
    }
    window.location.reload();
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '14px',
          padding: '28px 22px',
          background: '#0f1a24',
          color: '#ecece7',
          textAlign: 'center',
          fontFamily: 'inherit',
        }}
      >
        <p style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>这一页没能画出来</p>
        <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.7, color: '#a9b2b6', maxWidth: '20em' }}>
          多半是存在本机的出生资料排不出盘。清掉本机档案就能回到排盘页重新填。
        </p>
        <button
          type="button"
          onClick={this.resetProfile}
          style={{
            marginTop: '6px',
            minHeight: '44px',
            padding: '0 20px',
            borderRadius: '5px',
            border: '1px solid #b49a6a',
            background: '#1c2a37',
            color: '#f0f0eb',
            fontSize: '14px',
          }}
        >
          清掉本机档案，重新排盘
        </button>
        <p style={{ margin: 0, fontSize: '11px', color: '#6f7b83', wordBreak: 'break-all' }}>{error.message}</p>
      </div>
    );
  }
}