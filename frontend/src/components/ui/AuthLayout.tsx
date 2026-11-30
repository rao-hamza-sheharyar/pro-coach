import type { ReactNode } from 'react'
import Brand from './Brand'

interface AuthLayoutProps {
  title: string
  subtitle: string
  footer: ReactNode
  children: ReactNode
}

const highlights = ['Build reusable workout and meal plan templates', 'Schedule training, meals and photo check-ins', 'Give every client a clear 3-day agenda']

export default function AuthLayout({ title, subtitle, footer, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen bg-slate-100 lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-slate-900 p-12 text-slate-300 lg:flex">
        <Brand inverted />
        <div className="space-y-6">
          <h2 className="max-w-md text-3xl font-semibold leading-tight tracking-tight text-white">Coaching, organised end to end.</h2>
          <ul className="space-y-3 text-sm">
            {highlights.map((h) => (
              <li key={h} className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" aria-hidden="true" />
                {h}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-slate-500">© ProCoach</p>
      </aside>
      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Brand /></div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">{children}</div>
          <p className="mt-5 text-center text-sm text-slate-600">{footer}</p>
        </div>
      </main>
    </div>
  )
}
