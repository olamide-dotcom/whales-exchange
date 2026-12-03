import { CircleAlert, LockKeyhole } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function ProfileSecurityPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Security</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Account access</h1>
      </header>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500"><LockKeyhole size={19} /></div>
          <div><h2 className="font-bold text-slate-900 dark:text-white">Password sign-in is active</h2><p className="text-sm text-slate-500">Your account uses a protected sign-in session.</p></div>
        </div>
        <div className="mt-5 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
          <div className="flex items-start gap-3 text-amber-600 dark:text-amber-300"><CircleAlert className="mt-0.5 shrink-0" size={18} /><div><p className="font-semibold">Additional security controls are not implemented</p><p className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-300">Two-factor authentication, passkeys, trusted-device management, and withdrawal address whitelisting are not available in this simulator.</p></div></div>
        </div>
        <Link to="/profile" className="mt-5 inline-flex rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Back to profile</Link>
      </section>
    </div>
  )
}
