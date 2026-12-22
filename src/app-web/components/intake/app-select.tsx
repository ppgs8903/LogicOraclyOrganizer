/**
 * @file web/src/components/intake/app-select.tsx — 排盘表单用的统一下拉（shadcn Select + 本项目配色）
 * @module web/components/intake
 * @why 原生 select 的浮层由浏览器自绘，暗色下和整页不搭。这里把 shadcn(Radix) Select 接过来，
 *      触发器逐值对齐 h5.css 里 `#sec-intake input, #sec-intake select` 的实际取值
 *      （底 #1c2a37 / 边 #64717b80 / 字 #f0f0eb / 圆角 5px / 高 44px），
 *      浮层用更深的 #121b24 + 金色选中态 —— 视觉上就是这套表单原生的一员。
 *      （`#sec-intake select` 那几条规则带 !important，只认原生 select，
 *        所以这里必须显式写死同样的色值，不能指望 dark-* token 自动继承。）
 * @deps @/components/ui/select, @/lib/utils
 * @used-by web/src/components/intake/time-picker.tsx, ./date-picker.tsx
 * @used-by web/src/h5/react/IntakeSection.tsx
 */
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type AppSelectOption = {
  /** 提交给上层的值（字符串，和表单状态一致） */
  value: string
  /** 展示文案 */
  label: string
}

type Props = {
  /** 挂在触发器上，便于外部脚本/测试定位 */
  id?: string
  value: string
  options: AppSelectOption[]
  onChange: (value: string) => void
  /** 触发器额外类名（默认已经是这套表单输入框的样子） */
  className?: string
  ariaLabel?: string
}

/** 排盘表单的统一下拉：触发器配色对齐现有 input/select，浮层是暗色面板 */
export function AppSelect({ id, value, options, onChange, className, ariaLabel }: Props) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        className={cn(className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        position="popper"
      >
        {options.map(option => (
          <SelectItem
            key={option.value}
            value={option.value}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}