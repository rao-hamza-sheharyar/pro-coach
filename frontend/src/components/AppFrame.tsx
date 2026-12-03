import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AppShell, CalendarIcon, CoinIcon, DumbbellIcon, LoadingState, SearchIcon, SunIcon, UserIcon, UsersIcon, UtensilsIcon, type NavItem,
} from './ui'
import { clearToken, me, type Role, type User } from '../lib/api'

interface FrameNavItem extends NavItem {
  to: string
}

const NAV: Record<Role, FrameNavItem[]> = {
  trainer: [
    { id: 'clients', label: 'Clients', icon: <UsersIcon />, to: '/trainer/clients' },
    { id: 'fees', label: 'Fees', icon: <CoinIcon />, to: '/trainer/fees' },
    { id: 'schedules', label: 'Schedules', icon: <CalendarIcon />, to: '/dashboard?tab=schedules' },
    { id: 'workouts', label: 'Workouts', icon: <DumbbellIcon />, to: '/dashboard?tab=workouts' },
    { id: 'exercises', label: 'Exercises', icon: <SearchIcon />, to: '/dashboard?tab=exercises' },
    { id: 'meals', label: 'Meal plans', icon: <UtensilsIcon />, to: '/dashboard?tab=meals' },
  ],
  client: [
    { id: 'agenda', label: 'Agenda', icon: <SunIcon />, to: '/dashboard?tab=agenda' },
    { id: 'coaching', label: 'My coaching', icon: <UserIcon />, to: '/dashboard?tab=coaching' },
  ],
}

interface Props {
  /** Nav id to highlight, or a function of the signed-in user. */
  active: string | ((user: User) => string)
  /** When set, other roles are sent back to /dashboard. */
  requireRole?: Role
  children: ReactNode | ((user: User) => ReactNode)
}

/** Loads the signed-in user and wraps a page in the app shell with role-appropriate navigation. */
export default function AppFrame({ active, requireRole, children }: Props) {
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

  useEffect(() => {
    if (user && requireRole && user.role !== requireRole) navigate('/dashboard', { replace: true })
  }, [user, requireRole, navigate])

  if (!user || (requireRole && user.role !== requireRole)) return <LoadingState />

  const nav = NAV[user.role]
  return (
    <AppShell
      nav={nav}
      active={typeof active === 'function' ? active(user) : active}
      onNavigate={(id) => {
        const item = nav.find((n) => n.id === id)
        if (item) navigate(item.to)
      }}
      user={{ name: user.full_name, role: user.role, timeZone: user.time_zone }}
      onLogout={() => {
        clearToken()
        navigate('/login')
      }}
    >
      {typeof children === 'function' ? children(user) : children}
    </AppShell>
  )
}
