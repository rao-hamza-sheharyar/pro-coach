export const toIntOrNull = (v: string): number | null => (v.trim() === '' ? null : Number(v))
export const toStr = (v: number | null | undefined): string => (v == null ? '' : String(v))
