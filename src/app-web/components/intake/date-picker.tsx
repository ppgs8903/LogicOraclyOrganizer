/**
 * @file web/src/components/intake/date-picker.tsx — 公历出生日期（外观同原输入框，点开是下拉面板）
 * @module web/components/intake
 * @why 需求是「样式跟原来的控件一样」：表单里仍然只占一格、显示 1992-08-19 这样的等宽文本，
 *      外观直接沿用原来那个 `<input type="date">` 的类名（由 IntakeSection 传进来）。
 *      只把「点开是浏览器自绘的白底日历」换成「点开是暗色面板里的 年 / 月 / 日 三个下拉」，
 *      值仍是 "YYYY-MM-DD" 字符串，上层不用改。
 *      农历模式不走这里（农历有闰月，需要单独规则，仍用文本输入）。
 * @deps ./app-select, @/components/ui/popover
 * @used-by web/src/h5/react/IntakeSection.tsx
 */
import { LunarMonth } from 'lunar-typescript'

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

import { AppSelect } from './app-select'

type Props = {
  /** "YYYY-MM-DD" */
  value: string
  onChange: (value: string) => void
  /** 挂在触发器上（保持原来的 input-date，外部脚本/测试仍能找到） */
  id?: string
  /** 触发器的类名：上层传原来输入框那一串，保证和表单其它控件一模一样 */
  className?: string
  ariaLabel?: string
  /** 公历（默认）或农历：农历按真实月天数（含闰月）给日期选项 */
  calendar?: 'solar' | 'lunar'
  /** 农历闰月标记（仅 calendar='lunar' 时有效） */
  leap?: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')

/** 排盘有效年份（lunar-typescript 节气表覆盖范围） */
const YEARS = Array.from({ length: 2099 - 1901 + 1 }, (_, i) => {
  const year = 1901 + i
  return { value: String(year), label: `${year} 年` }
})
const MONTHS = Array.from({ length: 12 }, (_, i) => ({ value: pad(i + 1), label: `${i + 1} 月` }))

/** 某年某月多少天（含闰年） */
const daysInMonth = (year: number, month: number) => new Date(year, month, 0).getDate()

/** 农历某年某月多少天（闰月按负数月查），出错时退回 29 天 */
const lunarDaysInMonth = (year: number, month: number, leap: boolean) => {
  try {
    const lunarMonth = LunarMonth.fromYm(year, leap ? -month : month)
    return lunarMonth ? lunarMonth.getDayCount() : 29
  } catch {
    return 29
  }
}

/** 公历出生日期：一格显示日期，点开在暗色面板里选 年 / 月 / 日 */
export function DatePicker({ value, onChange, id, className, ariaLabel, calendar = 'solar', leap = false }: Props) {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value.trim())
  const year = match ? Number(match[1]) : 1992
  const month = match ? Number(match[2]) : 8
  const day = match ? Number(match[3]) : 19

  const countDays = (y: number, m: number) => (calendar === 'lunar' ? lunarDaysInMonth(y, m, leap) : daysInMonth(y, m))
  const days = Array.from({ length: countDays(year, month) }, (_, i) => ({ value: pad(i + 1), label: `${i + 1} 日` }))

  /** 换月/换年后日期越界（3-31 → 2 月）自动收到当月最后一天，不产出非法日期 */
  const emit = (nextYear: number, nextMonth: number, nextDay: number) => {
    const clamped = Math.min(nextDay, countDays(nextYear, nextMonth))
    onChange(`${nextYear}-${pad(nextMonth)}-${pad(clamped)}`)
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button id={id} type="button" aria-label={ariaLabel ?? (calendar === 'lunar' ? '农历出生日期' : '公历出生日期')} className={className}>
          {`${year}-${pad(month)}-${pad(day)}`}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="h5-field-panel">
        <div className="h5-field-panel-row">
          <AppSelect
            ariaLabel="出生年份"
            value={String(year)}
            options={YEARS}
            onChange={next => emit(Number(next), month, day)}
          />
          <AppSelect ariaLabel="出生月份" value={pad(month)} options={MONTHS} onChange={next => emit(year, Number(next), day)} />
          <AppSelect ariaLabel="出生日" value={pad(day)} options={days} onChange={next => emit(year, month, Number(next))} />
        </div>
      </PopoverContent>
    </Popover>
  )
}