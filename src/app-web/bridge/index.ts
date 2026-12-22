/**
 * @file web/src/bridge/index.ts — 页面拿原生能力的唯一通道
 * @module web/bridge
 * @why 页面不允许直接摸 window.ReactNativeWebView，全部走这里
 * @deps web/src/bridge/protocol
 * @used-by web/src/app/App.tsx, web/src/lib/log.ts
 */
import { isNativeMessage } from '@/bridge/protocol';
import type { BridgeReply, NativeMessage } from '@/bridge/protocol';

type Pending = {
  resolve: (reply: BridgeReply) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

type Listener = (message: NativeMessage) => void;

/**
 * 唯一拿原生能力的通道。
 * - 请求/响应：id 对齐 + 超时
 * - 原生主动推送：subscribe
 * - 慢调用留证据：超过 80ms 打一行 `[bridge] <ms> <type>`，用户报「很慢」时能直接指出慢在哪一步
 */
class NativeBridge {
  private pending = new Map<string, Pending>();
  private listeners = new Set<Listener>();
  private seq = 0;

  /** 原生通道是否可用（WebView 里为 true，普通浏览器里为 false）。 */
  get available() {
    return typeof window !== 'undefined' && Boolean(window.ReactNativeWebView);
  }

  /**
   * 发一条请求，等原生回包。
   *
   * @param type - 能力类型
   * @param payload - 参数
   * @param timeoutMs - 超时毫秒，默认 8s
   * @returns 原生的回包；失败 reject
   */
  send<T extends Record<string, unknown>>(
    type: string,
    payload: T = {} as T,
    timeoutMs = 8000,
  ): Promise<BridgeReply> {
    const id = `req-${Date.now().toString(36)}-${++this.seq}`;
    const message: NativeMessage<T> = { id, type, payload };

    if (!this.available) {
      return Promise.reject(new Error(`bridge unavailable: ${type}`));
    }

    return new Promise<BridgeReply>((resolve, reject) => {
      const started = performance.now();
      const timer = setTimeout(() => {
        this.pending.delete(id);
        // 超时也要留证据：慢到超时是最该看到的
        console.warn(`[bridge] ${type} timed out after ${Math.round(performance.now() - started)}ms`);
        reject(new Error(`bridge timeout: ${type}`));
      }, timeoutMs);

      this.pending.set(id, {
        resolve: (reply) => {
          const ms = Math.round(performance.now() - started);
          if (ms >= 80) console.info(`[bridge] ${ms}ms ${type}`);
          resolve(reply);
        },
        reject,
        timer,
      });
      window.ReactNativeWebView!.postMessage(JSON.stringify(message));
    });
  }

  /** 发一条单向通知（不等回包）。原生侧不回包。 */
  emit(type: string, payload: Record<string, unknown> = {}) {
    if (!this.available) return;
    const message: NativeMessage = { id: `evt-${Date.now().toString(36)}`, type, payload };
    window.ReactNativeWebView!.postMessage(JSON.stringify(message));
  }

  /**
   * 处理一条原生推来的消息。
   *
   * @param raw - 原生 injectJavaScript 送进来的 JSON 字符串
   */
  handle(raw: string) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }
    if (!isNativeMessage(parsed)) return;

    const waiting = this.pending.get(parsed.id);
    if (waiting) {
      clearTimeout(waiting.timer);
      this.pending.delete(parsed.id);
      waiting.resolve(parsed as BridgeReply);
      return;
    }

    // 回包类消息（*_RESULT）没有对应的在途请求，说明它是一次无人认领的回包
    // （典型：日志转发、已被超时清理的调用）。这类消息绝不能进订阅：
    // 订阅者一更新 store 就重渲染，重渲染再打日志，又变成回包 —— 就是那条
    // 「重渲染 → 日志 → 过桥 → 回包 → 重渲染」的自激链。
    if (parsed.type.endsWith('_RESULT')) return;

    this.listeners.forEach((listener) => listener(parsed));
  }

  /** 订阅原生主动推送，返回取消订阅函数。 */
  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export const bridge = new NativeBridge();

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (data: string) => void };
    /** 原生 → web 的投递入口，由 App.tsx 装上。 */
    __NATIVE_BRIDGE_DELIVER__?: (raw: string) => void;
    /** 真机日志开关，由原生在页面加载前注入。 */
    __XUANZHI_LOG__?: boolean;
  }
}
