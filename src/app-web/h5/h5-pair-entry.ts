/**
 * @file web/src/h5/h5-pair-entry.ts — 合盘对象的资料类型与展示文案
 * @module web/h5
 * @why 录入对话框已 React 化（见 web/src/h5/react/PairEntryDialog.tsx）；
 *      这里只留共享类型与历史摘要文案，避免 h5-compat 与 React 组件互相重复定义。
 * @deps 无
 * @used-by web/src/h5/h5-compat.ts, web/src/h5/react/PairEntryDialog.tsx
 */

export type PairBirth = {
  name: string
  gender: '男' | '女'
  calendar: '公历' | '农历'
  date: string
  leap: boolean
  time: string
  place: string
}

export const describeBirth = (entry: PairBirth) =>
  `${entry.calendar}${entry.leap ? '闰月 ' : ' '}${entry.date} · ${entry.time || '时辰未知'}`
