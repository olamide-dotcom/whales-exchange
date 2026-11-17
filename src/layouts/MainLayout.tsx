import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  Download,
  Globe,
  HelpCircle,
  Home,
  ListOrdered,
  Menu,
  Moon,
  Search,
  SunMedium,
  TrendingUp,
  UserRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { navItems } from '../data/mockData'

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
}

export default function MainLayout() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [mobileOpen, setMobileOpen] = useState(false)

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

          <div className="hidden flex-1 items-center justify-center lg:flex">
            <div className="flex w-full max-w-xl items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <Search size={16} />
              <input
                className="w-full border-0 bg-transparent text-sm outline-none placeholder:text-slate-400"
                placeholder="Search markets, pairs, wallets, NFTs"
              />
            </div>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <button className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">
              <Download size={15} />
              Download App
              <ChevronDown size={14} />
            </button>
            <button className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200">
              <Bell size={16} />
            </button>
            <button className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200">
              <HelpCircle size={16} />
            </button>
            <button className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:text-slate-200">
              <Globe size={15} />
              EN
            </button>
            <button
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            >
              {theme === 'dark' ? <SunMedium size={16} /> : <Moon size={16} />}
            </button>
            <button className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2 text-sm font-semibold text-slate-900 shadow-sm hover:brightness-105">
              Log In
            </button>
            <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-100">
              Register
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        <aside
          className={`${mobileOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-30 w-72 border-r border-slate-200 bg-white p-4 shadow-lg transition-transform duration-200 dark:border-slate-800 dark:bg-slate-950 lg:static lg:translate-x-0`}
        >
          <div className="flex items-center justify-between pb-4 lg:hidden">
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Menu</span>
            <button onClick={() => setMobileOpen(false)} className="text-slate-500 dark:text-slate-300">✕</button>
          </div>

          <nav className="space-y-2 pt-2">
            {navItems.map((item) => {
              const Icon = iconMap[item.icon] ?? Home
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-gradient-to-r from-amber-400/20 to-yellow-500/10 text-amber-500 ring-1 ring-amber-400/30'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
                    }`
                  }
                >
                  <Icon size={16} />
                  {item.label}
                </NavLink>
              )
            })}
          </nav>

          <div className="mt-8 rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-400/10 to-yellow-500/5 p-4 dark:border-amber-400/20">
            <p className="text-xs uppercase tracking-[0.2em] text-amber-500">Demo mode</p>
            <h3 className="mt-2 text-lg font-bold text-slate-800 dark:text-slate-100">UI-only exchange</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Mock market data and local interactions only.
            </p>
          </div>
        </aside>

        <main className="min-h-screen flex-1 bg-slate-100 px-4 py-6 dark:bg-slate-950 lg:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
