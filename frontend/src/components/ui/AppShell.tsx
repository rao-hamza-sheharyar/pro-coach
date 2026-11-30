import type { ReactNode } from 'react'
import Avatar from './Avatar'
import Badge from './Badge'
import Brand from './Brand'
import Button from './Button'
import { cx } from './cx'
import { LogOutIcon } from './icons'

export interface NavItem {
  id: string
  label: string
  icon: ReactNode
}

export interface ShellUser {
  name: string
  role: string
  timeZone: string
}

interface AppShellProps {
  nav: NavItem[]
  active: string
  onNavigate: (id: string) => void
  user: ShellUser
  onLogout: () => void
  children: ReactNode
}

export default function AppShell({ nav, active, onNavigate, user, onLogout, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-slate-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 print:hidden flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-slate-200 px-5">
          <Brand />
        </div>
        <nav aria-label="Primary" className="flex-1 space-y-1 p-3">
          {nav.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active === item.id ? 'page' : undefined}
              className={cx(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                active === item.id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>
        <div className="space-y-3 border-t border-slate-200 p-4">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
              <p className="truncate text-xs tabular-nums text-slate-500">{user.timeZone}</p>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <Badge tone="accent"><span className="capitalize">{user.role}</span></Badge>
            <Button variant="ghost" size="sm" icon={<LogOutIcon className="h-4 w-4" />} onClick={onLogout}>Logout</Button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64 print:pl-0">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden print:hidden">
          <Brand />
          <div className="flex min-w-0 items-center gap-2">
            <span className="max-w-[8rem] truncate text-sm text-slate-600">{user.name}</span>
            <Badge tone="accent"><span className="capitalize">{user.role}</span></Badge>
            <Button variant="ghost" size="icon" aria-label="Logout" onClick={onLogout}>
              <LogOutIcon className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:py-8 lg:pb-8">{children}</main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Primary"
        style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}
        className="fixed inset-x-0 bottom-0 z-30 grid border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
      >
        {nav.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            aria-current={active === item.id ? 'page' : undefined}
            className={cx(
              'flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-[11px] font-medium',
              active === item.id ? 'text-indigo-700' : 'text-slate-500',
            )}
          >
            {item.icon}
            <span className="max-w-full truncate">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
