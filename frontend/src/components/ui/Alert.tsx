import type { ReactNode } from 'react'
import { cx } from './cx'

type Tone = 'danger' | 'success' | 'info'

const tones: Record<Tone, string> = {
  danger: 'border-red-200 bg-red-50 text-red-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  info: 'border-sky-200 bg-sky-50 text-sky-800',
}

interface AlertProps {
  tone?: Tone
  messages?: string[]
  children?: ReactNode
}

export default function Alert({ tone = 'danger', messages = [], children }: AlertProps) {
  if (messages.length === 0 && !children) return null
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cx('rounded-lg border px-3 py-2.5 text-sm', tones[tone])}>
      {messages.length > 1 ? (
        <ul className="list-disc space-y-0.5 pl-4">{messages.map((m) => <li key={m}>{m}</li>)}</ul>
      ) : (
        messages[0]
      )}
      {children}
    </div>
  )
}
