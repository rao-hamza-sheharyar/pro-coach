import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { clearToken, me, type User } from '../lib/api'
import ClientView from '../components/ClientView'
import TrainerView from '../components/TrainerView'

export default function Dashboard() {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    me()
      .then((r) => setUser(r.user))
      .catch(() => {
        clearToken()
        navigate('/login', { replace: true })
      })
  }, [navigate])

  const logout = () => {
    clearToken()
    navigate('/login')
  }

  if (!user) return <div className="p-6">Loading…</div>

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-3xl space-y-6 rounded-lg bg-white p-6 shadow">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <dl className="space-y-2">
          <div><dt className="text-sm text-gray-500">Name</dt><dd>{user.full_name}</dd></div>
          <div><dt className="text-sm text-gray-500">Role</dt><dd className="capitalize">{user.role}</dd></div>
          <div><dt className="text-sm text-gray-500">Time zone</dt><dd>{user.time_zone}</dd></div>
        </dl>
        {user.role === 'trainer' ? <TrainerView /> : <ClientView />}
        <button onClick={logout} className="rounded bg-gray-800 px-4 py-2 text-white hover:bg-gray-900">Logout</button>
      </div>
    </div>
  )
}
