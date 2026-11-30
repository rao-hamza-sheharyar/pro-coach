import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, AuthLayout, Button, Field, Input } from '../components/ui'
import { ApiError, login, setToken } from '../lib/api'

export default function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrors([])
    try {
      const { token } = await login({ email, password })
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
      title="Welcome back"
      subtitle="Log in to your ProCoach account."
      footer={<>No account? <Link className="font-medium text-indigo-600 hover:text-indigo-700" to="/signup">Sign up</Link></>}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Alert messages={errors} />
        <Field label="Email">
          <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Button type="submit" loading={loading} className="w-full">{loading ? 'Logging in…' : 'Log in'}</Button>
      </form>
    </AuthLayout>
  )
}
