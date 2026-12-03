import { ArrowLeft, CircleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function P2POrderPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">P2P order</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Order details</h1>
      </header>
      <section className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5">
        <div className="flex items-start gap-3 text-amber-600 dark:text-amber-300">
          <CircleAlert className="mt-0.5 shrink-0" size={19} />
          <div>
            <h2 className="font-bold">P2P order details are unavailable</h2>
            <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">This simulator does not create P2P orders or handle payments and escrow.</p>
            <Link to="/p2p" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-500/30 px-4 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-100"><ArrowLeft size={15} /> Back to P2P</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
