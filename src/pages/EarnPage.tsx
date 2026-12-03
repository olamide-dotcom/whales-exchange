import { ArrowRight, CircleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function EarnPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Earn</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Practice yield products</h1>
      </header>
      <section className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5">
        <div className="flex items-start gap-3 text-amber-600 dark:text-amber-300">
          <CircleAlert className="mt-0.5 shrink-0" size={19} />
          <div>
            <h2 className="font-bold">Earn products are not implemented</h2>
            <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">There are no active subscriptions, locked balances, or reward calculations in this simulator yet. No yield is being earned or promised.</p>
            <Link to="/futures" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-bold text-slate-950">Open futures simulator <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>
    </div>
  )
}
