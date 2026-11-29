export default function ErrorList({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null
  return <ul className="rounded bg-red-50 p-3 text-sm text-red-700">{errors.map((m) => <li key={m}>{m}</li>)}</ul>
}
