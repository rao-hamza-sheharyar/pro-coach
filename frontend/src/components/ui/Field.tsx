import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { cx } from './cx'
import { ChevronDownIcon } from './icons'
import { controlClass } from './styles'

interface FieldProps {
  label: string
  hint?: string
  hideLabel?: boolean
  className?: string
  children: ReactNode
}

export function Field({ label, hint, hideLabel = false, className, children }: FieldProps) {
  return (
    <label className={cx('block min-w-0', className)}>
      <span className={cx('mb-1.5 block text-[13px] font-medium text-slate-800', hideLabel && 'sr-only')}>{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-4 text-slate-600">{hint}</span>}
    </label>
  )
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(controlClass, 'h-10', className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={cx(controlClass, 'h-10 cursor-pointer appearance-none pr-9', className)} {...rest}>{children}</select>
      <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    </div>
  )
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(controlClass, className)} {...rest} />
}

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
}

export function Checkbox({ label, className, ...rest }: CheckboxProps) {
  return (
    <label className={cx('flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700', className)}>
      <input type="checkbox" className="h-4 w-4 cursor-pointer rounded border-slate-300 text-indigo-600 transition-colors focus:ring-2 focus:ring-indigo-500/30 focus:ring-offset-0 disabled:cursor-not-allowed" {...rest} />
      {label}
    </label>
  )
}
