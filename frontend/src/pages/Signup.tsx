import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, AuthLayout, Button, Field, Input, SegmentedControl, Select } from '../components/ui'
import { ApiError, setToken, signup, type Role } from '../lib/api'

const timeZones: string[] = (Intl as unknown as { supportedValuesOf(k: string): string[] }).supportedValuesOf('timeZone')

const roleOptions: { value: Role; label: string }[] = [
  { value: 'trainer', label: 'Trainer' },
  { value: 'client', label: 'Client' },
]

export default function Signup() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ full_name: '', email: '', password: '', time_zone: 'Europe/London' })
  const [role, setRole] = useState<Role>('trainer')
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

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

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start coaching in minutes."
      footer={<>Already have an account? <Link className="font-medium text-indigo-600 hover:text-indigo-700" to="/login">Log in</Link></>}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Alert messages={errors} />
        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">I am a</span>
          <SegmentedControl label="Role" options={roleOptions} value={role} onChange={setRole} />
        </div>
        <Field label="Full name">
          <Input autoComplete="name" required value={form.full_name} onChange={set('full_name')} />
        </Field>
        <Field label="Email">
          <Input type="email" autoComplete="email" required value={form.email} onChange={set('email')} />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <Input type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set('password')} />
        </Field>
        <Field label="Time zone">
          <Select value={form.time_zone} onChange={set('time_zone')}>
            {timeZones.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
          </Select>
        </Field>
        <Button type="submit" loading={loading} className="w-full">{loading ? 'Creating…' : 'Create account'}</Button>
      </form>
    </AuthLayout>
  )
}
