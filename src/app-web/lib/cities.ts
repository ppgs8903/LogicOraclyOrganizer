/**
 * @file web/src/lib/cities.ts — 出生地城市表（经度 + 时区）
 * @module web/lib
 * @why 录入页的城市下拉与合盘「填写对方资料」原来各维护一份城市/经度表（合盘只认 8 个城市，
 *      匹配不到就静默沿用旧经度）。收成一份共享表，两边都用同一套经度与时区。
 * @deps 无
 * @used-by web/src/h5/react/IntakeSection.tsx、web/src/h5/h5-compat.ts
 */

/** 一个城市：value 是经度（字符串，便于下拉），zone 只在需要区分夏令时口径时标注 */
export type City = {
  /** 简称，用于从自由文本里匹配（如「台北」） */
  name: string
  /** 经度（东经为正），字符串形式直接给下拉用 */
  value: string
  /** 下拉显示文案 */
  label: string
  /** 时区：默认 Asia/Shanghai，台北为 Asia/Taipei（1986–1991 无夏令时） */
  zone?: 'Asia/Taipei'
}

/** 常用城市（覆盖大陆省会/主要城市与港澳台），按经度大致从东到西排列 */
export const CITIES: City[] = [
  { name: '台北', value: '121.56', label: '台湾省台北市 (121.56°E)', zone: 'Asia/Taipei' },
  { name: '福州', value: '119.30', label: '福建省福州市 (119.30°E)' },
  { name: '厦门', value: '118.09', label: '福建省厦门市 (118.09°E)' },
  { name: '杭州', value: '120.16', label: '浙江省杭州市 (120.16°E)' },
  { name: '苏州', value: '120.62', label: '江苏省苏州市 (120.62°E)' },
  { name: '青岛', value: '120.38', label: '山东省青岛市 (120.38°E)' },
  { name: '上海', value: '121.47', label: '上海市黄浦区 (121.47°E)' },
  { name: '南京', value: '118.80', label: '江苏省南京市 (118.80°E)' },
  { name: '沈阳', value: '123.43', label: '辽宁省沈阳市 (123.43°E)' },
  { name: '哈尔滨', value: '126.53', label: '黑龙江省哈尔滨市 (126.53°E)' },
  { name: '北京', value: '116.40', label: '北京市东城区 (116.40°E)' },
  { name: '天津', value: '117.20', label: '天津市和平区 (117.20°E)' },
  { name: '深圳', value: '114.06', label: '广东省深圳市 (114.06°E)' },
  { name: '广州', value: '113.26', label: '广东省广州市 (113.26°E)' },
  { name: '香港', value: '114.17', label: '香港特别行政区 (114.17°E)' },
  { name: '澳门', value: '113.54', label: '澳门特别行政区 (113.54°E)' },
  { name: '武汉', value: '114.30', label: '湖北省武汉市 (114.30°E)' },
  { name: '郑州', value: '113.62', label: '河南省郑州市 (113.62°E)' },
  { name: '长沙', value: '112.94', label: '湖南省长沙市 (112.94°E)' },
  { name: '西安', value: '108.94', label: '陕西省西安市 (108.94°E)' },
  { name: '重庆', value: '106.55', label: '重庆市渝中区 (106.55°E)' },
  { name: '成都', value: '104.06', label: '四川省成都市 (104.06°E)' },
  { name: '昆明', value: '102.83', label: '云南省昆明市 (102.83°E)' },
  { name: '拉萨', value: '91.11', label: '西藏自治区拉萨市 (91.11°E)' },
  { name: '乌鲁木齐', value: '87.62', label: '新疆乌鲁木齐市 (87.62°E)' },
]

/**
 * 从自由文本（如「上海」「杭州市西湖区」）匹配城市，匹配不到返回 undefined。
 *
 * @param text 用户输入的地点文本
 * @returns 命中的城市；空串或无命中返回 undefined
 */
export function matchCity(text: string): City | undefined {
  const trimmed = text.trim()
  if (!trimmed) return undefined
  return CITIES.find(city => trimmed.includes(city.name))
}
