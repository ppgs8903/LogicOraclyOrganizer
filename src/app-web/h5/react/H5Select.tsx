/**
 * @file web/src/h5/react/H5Select.tsx — 自定义下拉（React 封装，内部复用参考稿的 enhanceSelect）
 * @module web/h5/react
 * @why 参考稿把原生 <select> 增强成「触发按钮 + 浮层菜单」（h5-select.ts 230 行，含视口夹取、
 *      键盘导航、首字检索）。这份逻辑已经验证过，React 化阶段先复用它而不是重写：
 *      组件只渲染原生 select + option，挂载后调用 enhanceSelect() 生成触发器与菜单。
 * @deps ../h5-select（enhanceSelect）
 * @used-by web/src/h5/react/IntakeSection.tsx（以及后续 React 化的其它 section）
 *
 * 注意事项：
 * 1. enhanceSelect 会往 select 后面插入触发按钮、往 document.body 追加浮层菜单，
 *    这些节点不归 React 管，所以这里只保证 select 的 options 结构稳定（不随状态变化重建）。
 * 2. 卸载时要手动删掉 body 上的浮层菜单，否则会残留。
 */
import { useEffect, useRef } from 'react';

import { enhanceSelect } from '../h5-select';

export type H5SelectOption = {
  /** 提交给上层的值，和参考稿原生 option 的 value 一致 */
  value: string;
  /** 展示文案 */
  label: string;
  /** 参考稿里「选择排盘方式」那种占位项，菜单里不显示 */
  disabled?: boolean;
};

type Props = {
  id: string;
  options: H5SelectOption[];
  value: string;
  onChange: (value: string) => void;
  /** 原生 select 的类名（例如 "form-caption"、城市下拉那一长串） */
  className?: string;
  ariaLabel?: string;
  /** 紧凑样式（参考稿只有排盘方式选择器用） */
  compact?: boolean;
};

export function H5Select({ id, options, value, onChange, className, ariaLabel, compact }: Props) {
  const selectRef = useRef<HTMLSelectElement>(null);
  const syncRef = useRef<(() => void) | null>(null);

  // 只增强一次：选项集合是静态的，重建触发器会丢焦点/丢动画。
  // 注意 StrictMode 会把 effect 跑两遍（cleanup → 再跑），所以这里必须幂等：
  // 增强前先清掉上一次留下的触发按钮，否则会出现两个 id 相同的触发器，
  // 竖向撑高容器（参考稿 .form-heading 50px → 这里 97px，整块表单被顶下去）。
  useEffect(() => {
    const select = selectRef.current;
    if (!select) return;
    if (compact) select.setAttribute('data-select-compact', '');
    document.getElementById(`${id}-trigger`)?.remove();
    syncRef.current = enhanceSelect(select);
    return () => {
      // 浮层菜单和触发按钮都不归 React 管，得自己收尾
      document.getElementById(`${id}-options`)?.remove();
      document.getElementById(`${id}-trigger`)?.remove();
      syncRef.current = null;
    };
  }, [id, compact]);

  // 外部状态变化（例如「此刻」重置按钮）要同步到原生 select，再刷新触发器文案
  useEffect(() => {
    const select = selectRef.current;
    if (!select) return;
    if (select.value !== value) {
      select.value = value;
      syncRef.current?.();
    }
  }, [value]);

  return (
    <select
      ref={selectRef}
      id={id}
      className={className}
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
  );
}