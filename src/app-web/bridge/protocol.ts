/**
 * @file web/src/bridge/protocol.ts — Web <-> Native 统一消息协议（web 侧）
 * @module web/bridge
 * @why 两个方向用同一种信封；请求必须带 id，响应回同一个 id
 * @deps 无
 * @used-by web/src/bridge/index.ts
 *
 * ⚠️ 与 src/bridge/protocol.ts 是同一份契约的两份拷贝，改一处必须同步另一处。
 */

/** 原生侧已知的能力类型。 */
export type BridgeType =
  | 'APP_READY'
  | 'WEB_LOG'
  | 'OPEN_URL'
  | 'HAPTIC';

export type NativeMessage<T = Record<string, unknown>> = {
  id: string;
  type: BridgeType | string;
  payload: T;
};

export type BridgeReply<T = Record<string, unknown>> = {
  id: string;
  type: string;
  payload: T & { success?: boolean; error?: string; code?: string };
};

/** 校验一条消息是不是协议格式。 */
export const isNativeMessage = (value: unknown): value is NativeMessage => {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.type === 'string' && typeof v.payload === 'object';
};
