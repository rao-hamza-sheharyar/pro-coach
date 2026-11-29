import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, setToken, signup, type Role } from '../lib/api'

const timeZones: string[] = (Intl as unknown as { supportedValuesOf(k: string): string[] }).supportedValuesOf('timeZone')

export default function Signup() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ full_name: '', email: '', password: '', time_zone: 'Europe/London' })
  const [role, setRole] = useState<Role>('trainer')
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [k]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrors([])
    try {
      const { token } = await signup({ ...form, role })
      setToken(token)
      navigate('/dashboard')
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Network error'])
    } finally {
      setLoading(false)
    }
  }

  const input = 'w-full rounded border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500'

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-md space-y-4 rounded-lg bg-white p-6 shadow">
        <h1 className="text-2xl font-semibold">Create account</h1>
        {errors.length > 0 && (
          <ul className="rounded bg-red-50 p-3 text-sm text-red-700">
            {errors.map((m) => <li key={m}>{m}</li>)}
          </ul>
        )}
        <input className={input} placeholder="Full name" required value={form.full_name} onChange={set('full_name')} />
        <input className={input} type="email" placeholder="Email" required value={form.email} onChange={set('email')} />
        <input className={input} type="password" placeholder="Password (min 8 chars)" required minLength={8} value={form.password} onChange={set('password')} />
        <div className="flex gap-2" role="radiogroup" aria-label="Role">
          {(['trainer', 'client'] as Role[]).map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={role === r}
              onClick={() => setRole(r)}
              className={`flex-1 rounded border px-3 py-2 capitalize ${role === r ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700 border-gray-300'}`}
            >
              {r}
            </button>
          ))}
        </div>
        <select className={input} value={form.time_zone} onChange={set('time_zone')}>
          {timeZones.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
        </select>
        <button disabled={loading} className="w-full rounded bg-indigo-600 py-2 text-white hover:bg-indigo-700 disabled:opacity-50">
          {loading ? 'Creating…' : 'Sign up'}
        </button>
        <p className="text-sm text-gray-600">Already have an account? <Link className="text-indigo-600" to="/login">Log in</Link></p>
      </form>
    </div>
  )
}
