/**
 * @file web/src/stores/app.ts — 全局 app 状态
 * @module web/stores
 * @why 桥的可用状态、原生主动推送的事件队列，都需要跨组件共享
 * @deps zustand
 * @used-by web/src/app/App.tsx
 */
import { create } from 'zustand';

export type BridgeStatus = 'unknown' | 'ready' | 'unavailable';

type AppState = {
  /** 原生桥是否可用。普通浏览器里为 unavailable。 */
  bridgeStatus: BridgeStatus;
  /** 原生主动推送过来的事件类型（最近 50 条）。 */
  events: string[];
  setBridgeStatus: (status: BridgeStatus) => void;
  pushEvent: (type: string) => void;
};

export const useAppStore = create<AppState>((set) => ({
  bridgeStatus: 'unknown',
  events: [],
  setBridgeStatus: (bridgeStatus) => set({ bridgeStatus }),
  pushEvent: (type) =>
    set((state) => ({ events: [...state.events, type].slice(-50) })),
}));
