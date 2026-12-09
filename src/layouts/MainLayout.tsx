import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  Home,
  ListOrdered,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  SunMedium,
  TrendingUp,
  UserRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { navItems } from '../data/mockData'
import { useAuth } from '../services/AuthContext'

const iconMap: Record<string, LucideIcon> = {
  Home,
  ChartCandlestick: TrendingUp,
  TrendingUp,
  Activity: TrendingUp,
  PiggyBank: Wallet,
  CreditCard: Wallet,
  Users: UserRound,
  Wallet,
  ListOrdered,
  UserRound,
  ShieldCheck,
}

export default function MainLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const displayName = user?.email.split('@')[0] ?? 'Account'
  const initials = displayName.slice(0, 2).toUpperCase()
  const visibleNavItems = user?.isAdmin
    ? [...navItems, { label: 'Admin', path: '/admin', icon: 'ShieldCheck' }]
    : navItems

  async function signOut() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className={theme === 'dark' ? 'app-shell dark-theme' : 'app-shell light-theme'}>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300 lg:hidden"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <Menu size={18} />
            </button>
            <Link to="/" className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-600 text-sm font-black text-slate-950">
                W
              </div>
              <div>
                <p className="text-sm font-semibold tracking-[0.22em] text-slate-500 dark:text-slate-400">WHALES</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">EXCHANGE</p>
              </div>
            </Link>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <div className="relative">
              <button
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
                onClick={() => setNotificationOpen((prev) => !prev)}
              >
                <Bell size={16} />
              </button>
              {notificationOpen && (
                <div className="absolute right-0 mt-3 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="p-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Account updates</p>
                    <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-300">
                      {user?.isAdmin ? 'Pending deposit requests are shown in the administrator review queue.' : 'Deposit and withdrawal status is recorded in your wallet activity.'}
                    </p>
                    <Link to={user?.isAdmin ? '/admin' : '/wallet'} onClick={() => setNotificationOpen(false)} className="mt-3 inline-flex rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950">
                      {user?.isAdmin ? 'Open deposit review' : 'Open wallet activity'}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <button
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'dark' ? <SunMedium size={16} /> : <Moon size={16} />}
            </button>

            <div className="relative">
              <button
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                onClick={() => setAccountOpen((prev) => !prev)}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-xs font-black text-slate-900">{initials}</div>
                <span className="max-w-32 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{displayName}</span>
                <ChevronDown size={14} className="text-slate-500" />
              </button>
              {accountOpen && (
                <div className="absolute right-0 mt-3 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <Link to="/profile" className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Profile</Link>
                  <Link to="/wallet" className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Wallet</Link>
                  <Link to="/orders" className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Orders</Link>
                  <Link to="/profile/security" className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">Security</Link>
                  <button onClick={signOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"><LogOut size={15} /> Sign out</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        {mobileOpen && (
          <button
            aria-label="Close navigation"
            className="fixed inset-0 z-20 bg-slate-950/60 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside
          className={`${mobileOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-30 w-[18rem] border-r border-slate-200 bg-white p-4 pt-[calc(env(safe-area-inset-top)+1rem)] shadow-2xl transition-transform duration-200 dark:border-slate-800 dark:bg-slate-950 lg:static lg:w-72 lg:translate-x-0 lg:pt-4 lg:shadow-none`}
        >
          <div className="flex items-center justify-between pb-4 lg:hidden">
            <div>
              <p className="text-xs font-bold tracking-[0.22em] text-amber-500">WHALES</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Exchange account</p>
            </div>
            <button onClick={() => setMobileOpen(false)} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-300">✕</button>
          </div>

          <nav className="space-y-1.5 pt-2">
            {visibleNavItems.map((item) => {
              const Icon = iconMap[item.icon] ?? Home
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                      isActive
                        ? 'bg-amber-400 text-slate-950 shadow-sm shadow-amber-400/20'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
                    }`
                  }
                >
                  <Icon size={17} />
                  {item.label}
                </NavLink>
              )
            })}
          </nav>

          <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 md:hidden dark:border-slate-800">
            <span className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</span>
            <button onClick={signOut} aria-label="Sign out" className="rounded-lg p-2 text-rose-500 hover:bg-rose-500/10"><LogOut size={16} /></button>
          </div>
        </aside>

        <main className="min-h-screen min-w-0 flex-1 bg-slate-100 px-3 pb-[calc(env(safe-area-inset-bottom)+5.5rem)] pt-4 dark:bg-slate-950 sm:px-5 lg:px-6 lg:pb-8 lg:pt-6">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] z-40 grid grid-cols-5 rounded-2xl border border-slate-200/80 bg-white/95 px-1 py-1.5 shadow-[0_12px_40px_rgba(15,23,42,0.18)] backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/95 lg:hidden" aria-label="Mobile navigation">
        <NavLink to="/" className={({ isActive }) => `flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold ${isActive ? 'bg-amber-400/15 text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}><Home size={18} />Home</NavLink>
        <NavLink to="/markets" className={({ isActive }) => `flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold ${isActive ? 'bg-amber-400/15 text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}><TrendingUp size={18} />Markets</NavLink>
        <NavLink to="/trade" className={({ isActive }) => `flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold ${isActive ? 'bg-amber-400/15 text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}><TrendingUp size={18} />Trade</NavLink>
        <NavLink to="/wallet" className={({ isActive }) => `flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold ${isActive ? 'bg-amber-400/15 text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}><Wallet size={18} />Wallet</NavLink>
        <NavLink to="/profile" className={({ isActive }) => `flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold ${isActive ? 'bg-amber-400/15 text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}><UserRound size={18} />Profile</NavLink>
      </nav>
    </div>
  )
}
