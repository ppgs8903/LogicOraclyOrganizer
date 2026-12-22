import type { ButtonHTMLAttributes, InputHTMLAttributes, LabelHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

/** shadcn/ui 风格基础组件（与 App web/src/components/ui 同规范，本地实现无额外依赖） */
export function Button({ variant = 'default', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'outline' }) {
  return <button className={`btn${variant === 'default' ? ' primary' : ''} ${className}`} {...props} />;
}
export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} aria-invalid={props['aria-invalid']} />;
}
export function Label({ children, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label {...props}>{children}</label>;
}
export function NativeSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} />;
}
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}>{children}</section>;
}
export function CardHeader({ title, sub }: { title: string; sub?: string }) {
  return <div><h2 style={{ fontSize: 20 }}>{title}</h2>{sub && <p className="mono" style={{ margin: '4px 0 0' }}>{sub}</p>}</div>;
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}
export function Separator() {
  return <hr style={{ border: 'none', borderTop: '1px solid var(--line)', margin: '16px 0' }} />;
}
export function FieldError({ message }: { message?: string }) {
  return message ? <span role="alert" style={{ color: '#f18e8e', fontSize: 12 }}>{message}</span> : null;
}
