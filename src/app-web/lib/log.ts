/**
 * @file web/src/lib/log.ts — 页面日志的唯一出口
 * @module web/lib
 * @why 内联 HTML 的 WebView 控制台看不见，页面要把 console 转发给原生；
 *       但转发有代价（每次 postMessage + 回包 + 重渲染），必须收紧
 * @deps web/src/bridge
 * @used-by web/src/main.tsx
 */

/**
 * 生产包里恒为 false —— 转发代码会被打包器摇掉，不会留运行期开销。
 *
 * 注意：这依赖构建时 NODE_ENV 正确，scripts/build-web.mjs 已经钉死，
 * 否则会出现「生产包带着 dev 日志转发」的隐性事故。
 */
const DEV_FORWARD = import.meta.env.DEV;

/**
 * 构建断言用的编译期标记。
 *
 * 它在 NODE_ENV=production 时必须被折叠成空串（打包器会直接删掉那个字符串），
 * 所以 scripts/build-web.mjs 只要在产物里发现它，就能确定这次构建把 DEV 编成了 true。
 * 光看产物里有没有 WEB_LOG 是不行的：error 通道永远需要它。
 */
export const DEV_BUILD_MARKER = import.meta.env.DEV ? '__XUANZHI_DEV_BUILD__' : '';

const RATE_WINDOW_MS = 1000;
const RATE_MAX = 20;
/** 单条日志正文上限：日志是诊断用的，不是数据通道。 */
const MAX_LENGTH = 2000;

let windowStartedAt = 0;
let windowCount = 0;
let suppressed = 0;
let delivering = 0;

interface LogWindow extends Window {
  __XUANZHI_LOG__?: boolean;
}

/** 全量调试开关，真机排查看想要的日志时临时打开。 */
function fullLogEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as LogWindow;
  if (w.__XUANZHI_LOG__ === true) return true;
  try {
    return new URLSearchParams(window.location.search).get('debug') === 'log';
  } catch {
    return false;
  }
}

/** 原生→Web 投递期间为 >0。用于掐断「回包触发重渲染 → 又打日志」的自激链。 */
export function isBridgeDelivering(): boolean {
  return delivering > 0;
}

/**
 * 包住一次原生→Web 的投递。任何投递过程中产生的日志都不转发，
 * 因为那一轮渲染本身就是回包的后果，再转发就是无限回声。
 */
export function withBridgeDelivery<T>(fn: () => T): T {
  delivering += 1;
  try {
    return fn();
  } finally {
    delivering -= 1;
  }
}

function post(level: 'info' | 'error', message: string, detail = ''): void {
  try {
    if (!window.ReactNativeWebView) return;
    const body = JSON.stringify({
      id: `log-${Date.now().toString(36)}`,
      type: 'WEB_LOG',
      payload: { level, message, detail },
    });
    window.ReactNativeWebView.postMessage(body);
  } catch {
    // 转发失败不能反过来影响页面
  }
}

function rateLimited(): boolean {
  const now = Date.now();
  if (now - windowStartedAt >= RATE_WINDOW_MS) {
    if (suppressed > 0) {
      post('info', `[web] 日志限流：上一秒丢弃 ${suppressed} 条`);
      suppressed = 0;
    }
    windowStartedAt = now;
    windowCount = 0;
  }
  windowCount += 1;
  if (windowCount > RATE_MAX) {
    suppressed += 1;
    return true;
  }
  return false;
}

/**
 * 转发一条日志。error 永远转发（页面报错必须看得见，不受 DEV 与限流影响），
 * info/warn 只在 dev 构建里转发，且受限流与回收包静默约束。
 */
export function forwardToNative(level: 'info' | 'warn' | 'error', message: string, detail = ''): void {
  const full = fullLogEnabled();
  if (level !== 'error') {
    // 生产包默认不转发：这是「日志回环」最容易复发的一道口子
    if (!DEV_FORWARD && !full) return;
    if (!full && rateLimited()) return;
  }
  post(level === 'error' ? 'error' : 'info', message.slice(0, MAX_LENGTH), detail);
}

/** 把 console.* 接到转发通道上，并保留浏览器原生输出。 */
export function installLogForwarding(): void {
  if (typeof window === 'undefined') return;
  for (const level of ['info', 'warn', 'error'] as const) {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      original(...args);
      const text = args
        .map((arg) => {
          if (typeof arg === 'string') return arg;
          try {
            return JSON.stringify(arg);
          } catch {
            return String(arg);
          }
        })
        .join(' ')
        .slice(0, MAX_LENGTH);
      forwardToNative(level, text);
    };
  }
}
