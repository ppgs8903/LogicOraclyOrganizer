/**
 * @file web/src/components/intake/time-picker.tsx — 出生时刻（外观同原输入框，点开是时/分下拉）
 * @module web/components/intake
 * @why 需求是「样式跟原来的控件一样」：表单里仍然只占一格、显示 14:15 这样的等宽文本，
 *      类名沿用原来那个 `<input type="time">`；只把系统自绘的时间轮换成暗色面板里的
 *      时 / 分 两个下拉。时辰对排盘很关键（子时换日、真太阳时都要精确到分钟），
 *      所以分钟仍是 1 分一档，值仍以 "HH:MM" 交给上层。
 * @deps ./app-select, @/components/ui/popover
 * @used-by web/src/h5/react/IntakeSection.tsx
 */
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

import { AppSelect } from './app-select'

const HOURS = Array.from({ length: 24 }, (_, i) => ({ value: String(i).padStart(2, '0'), label: `${String(i).padStart(2, '0')} 时` }))
const MINUTES = Array.from({ length: 60 }, (_, i) => ({ value: String(i).padStart(2, '0'), label: `${String(i).padStart(2, '0')} 分` }))

type Props = {
  /** "HH:MM"；非法值按 00:00 显示 */
  value: string
  onChange: (value: string) => void
  /** 挂在触发器上（保持原来的 input-time） */
  id?: string
  /** 触发器的类名：上层传原来输入框那一串 */
  className?: string
  ariaLabel?: string
}

/** 出生时刻：一格显示时刻，点开在暗色面板里选 时 / 分 */
export function TimePicker({ value, onChange, id, className, ariaLabel }: Props) {
  const [rawHour, rawMinute] = value.split(':')
  const hour = String(Number(rawHour) || 0).padStart(2, '0')
  const minute = String(Number(rawMinute) || 0).padStart(2, '0')

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button id={id} type="button" aria-label={ariaLabel ?? '出生时刻'} className={className}>
          {`${hour}:${minute}`}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="h5-field-panel">
        <div className="h5-field-panel-row is-time">
          <AppSelect
            ariaLabel="出生时刻 · 时"
            value={hour}
            options={HOURS}
            onChange={next => onChange(`${next}:${minute}`)}
          />
          <AppSelect ariaLabel="出生时刻 · 分" value={minute} options={MINUTES} onChange={next => onChange(`${hour}:${next}`)} />
        </div>
      </PopoverContent>
    </Popover>
  )
}