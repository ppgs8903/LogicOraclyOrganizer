/**
 * @file web/src/lib/utils.ts — shadcn / Aceternity 组件共用的 className 合并工具
 * @module web/lib
 * @why shadcn 与 Aceternity 的组件模板都 `import { cn } from "@/lib/utils"`；
 *      shadcn v4 默认模板原本 re-export 了第三方 `cn` 包，这里改回项目已有的
 *      clsx + tailwind-merge（同语义，少一个未审计依赖）。
 * @deps clsx, tailwind-merge
 * @used-by web/src/components/ui/*.tsx（shadcn / Aceternity 组件）
 */
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** 合并 className：clsx 处理条件拼接，tailwind-merge 消掉冲突的原子类 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
