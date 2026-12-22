/**
 * @file web/src/h5/react/AdSlot.tsx — 预留广告位
 * @module web/h5/react
 * @why 先把广告位的位置、尺寸与降级占位定下来，之后接广告 SDK 只换这里。
 *      现在不接任何广告/追踪 SDK，占位是自家提示（官网/隐私口径），
 *      不收集数据；正式接广告前必须同步更新隐私政策、ASC 数据申报与 ATT。
 * @deps 无
 * @used-by IntakeSection / ReadingSection / TrendSection
 */

/** 广告开关：接 SDK 时改 true 并在下方挂载广告视图；关闭时显示自家占位 */
export const ADS_ENABLED = false;

type Props = {
  /** 广告位标识，接 SDK 时映射到广告单元 ID */
  slot: 'intake-banner' | 'reading-native' | 'trend-banner';
  /** banner=横幅位，native=信息流卡片位 */
  format?: 'banner' | 'native';
};

/**
 * 预留广告位。
 *
 * @param props.slot 广告位标识
 * @param props.format 横幅或信息流卡片
 * @returns 固定高度占位（避免将来广告加载时页面跳动），带「广告」标识
 */
export function AdSlot({ slot, format = 'banner' }: Props) {
  return (
    <aside className={`h5-ad-slot is-${format}`} data-ad-slot={slot} aria-label="广告位">
      <span className="h5-ad-tag">广告</span>
      <p>{ADS_ENABLED ? '' : '玄知国学 · 全部本地计算，不收集数据'}</p>
      <small>广告位预留</small>
    </aside>
  );
}
