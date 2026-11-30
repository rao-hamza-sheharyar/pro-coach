export const controlClass =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 shadow-sm transition-colors ' +
  'placeholder:text-slate-400 hover:border-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ' +
  'disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-500 disabled:hover:border-slate-200 ' +
  'aria-[invalid=true]:border-red-400 sm:text-sm'

export type PanelTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'fuchsia'

/** Tinted panels for high-signal facts. Every text/background pair meets WCAG AA. */
export const panelTones: Record<PanelTone, { box: string; label: string; value: string; hint: string }> = {
  neutral: { box: 'border-slate-200 bg-slate-50', label: 'text-slate-500', value: 'text-slate-950', hint: 'text-slate-500' },
  accent: { box: 'border-indigo-300 bg-indigo-50', label: 'text-indigo-700', value: 'text-indigo-950', hint: 'text-indigo-700' },
  success: { box: 'border-emerald-300 bg-emerald-50', label: 'text-emerald-800', value: 'text-emerald-950', hint: 'text-emerald-800' },
  warning: { box: 'border-amber-300 bg-amber-50', label: 'text-amber-800', value: 'text-amber-950', hint: 'text-amber-800' },
  danger: { box: 'border-red-300 bg-red-50', label: 'text-red-700', value: 'text-red-950', hint: 'text-red-700' },
  info: { box: 'border-sky-300 bg-sky-50', label: 'text-sky-800', value: 'text-sky-950', hint: 'text-sky-800' },
  fuchsia: { box: 'border-fuchsia-300 bg-fuchsia-50', label: 'text-fuchsia-800', value: 'text-fuchsia-950', hint: 'text-fuchsia-800' },
}
