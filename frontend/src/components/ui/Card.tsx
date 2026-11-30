import type { ReactNode } from 'react'
import { cx } from './cx'

interface CardProps {
  children: ReactNode
  className?: string
  padded?: boolean
  /** `highlight` gives a card a tinted accent surface so it stands out from routine cards. */
  tone?: 'default' | 'highlight'
}

export function Card({ children, className, padded = true, tone = 'default' }: CardProps) {
  return (
    <section
      className={cx(
        'rounded-xl border shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        tone === 'highlight' ? 'border-indigo-300 bg-indigo-50/50' : 'border-slate-200 bg-white',
        padded && 'p-4 sm:p-5', className,
      )}
    >
      {children}
    </section>
  )
}

interface CardHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
}

export function CardHeader({ title, description, actions }: CardHeaderProps) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="text-sm font-semibold tracking-tight text-slate-950">{title}</h3>
        {description && <p className="mt-0.5 text-[13px] leading-5 text-slate-600">{description}</p>}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  )
}

interface FormSectionProps {
  title: string
  description?: string
  children: ReactNode
}

/** Groups related fields inside a form or popup under a small heading. */
export function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <fieldset className="min-w-0 space-y-4 border-0 p-0">
      <legend className="mb-3 w-full border-b border-slate-200 pb-2">
        <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</span>
        {description && <span className="mt-0.5 block text-[13px] font-normal normal-case tracking-normal text-slate-500">{description}</span>}
      </legend>
      {children}
    </fieldset>
  )
}

/** Non-sticky action row for forms embedded in cards (popups use ModalFooter). */
export function FormActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end [&>*]:w-full sm:[&>*]:w-auto">{children}</div>
}
