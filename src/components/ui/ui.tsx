import type { ButtonHTMLAttributes, InputHTMLAttributes, LabelHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
export function Button({ variant = 'default', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'outline' }) {
  return <button className={`btn${variant === 'default' ? ' primary' : ''} ${className}`} {...props} />;
}
export function Input(props: InputHTMLAttributes<HTMLInputElement>) { return <input {...props} />; }
export function Label({ children, ...props }: LabelHTMLAttributes<HTMLLabelElement>) { return <label {...props}>{children}</label>; }
export function NativeSelect(props: SelectHTMLAttributes<HTMLSelectElement>) { return <select {...props} />; }
export function Badge({ children }: { children: ReactNode }) { return <span className="tag">{children}</span>; }
export function FieldError({ message }: { message?: string }) {
  return message ? <span role="alert" style={{ color: '#f18e8e', fontSize: 12 }}>{message}</span> : null;
}
