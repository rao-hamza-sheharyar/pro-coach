export const inputCls =
  'w-full rounded border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500'
export const primaryBtn = 'rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 disabled:opacity-50'
export const secondaryBtn = 'rounded border border-gray-300 px-4 py-2 hover:bg-gray-50'

export const toIntOrNull = (v: string): number | null => (v.trim() === '' ? null : Number(v))
export const toStr = (v: number | null | undefined): string => (v == null ? '' : String(v))
