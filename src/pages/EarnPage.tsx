import { ShieldCheck } from 'lucide-react'
import { earnProducts } from '../data/mockData'

export default function EarnPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Earn</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Crypto earning products</h1>
          </div>
          <button className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2 text-sm font-semibold text-slate-900">Discover offers</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {earnProducts.map((product) => (
          <div key={`${product.asset}-${product.duration}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex items-center justify-between">
              <span className="text-lg font-black text-slate-900 dark:text-white">{product.asset}</span>
              <span className="rounded-full bg-amber-500/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-500">{product.status}</span>
            </div>
            <div className="mt-5">
              <p className="text-3xl font-black text-slate-900 dark:text-white">{product.apr}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400">Estimated APR</p>
            </div>
            <div className="mt-5 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between"><span>Duration</span><span>{product.duration}</span></div>
              <div className="flex items-center justify-between"><span>Min sub</span><span>{product.min}</span></div>
              <div className="flex items-center justify-between"><span>Quota</span><span>{product.quota}</span></div>
            </div>
            <button className="mt-5 w-full rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2.5 text-sm font-bold text-slate-900">Subscribe</button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Why earn on WHALES</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { title: 'Protected yield', text: 'Smart contract backed, audited, and diversified yields.' },
            { title: 'Flexible access', text: 'Choose from flexible and fixed lock periods.' },
            { title: 'Auto compounding', text: 'Rewards can be compounded to maximise annual returns.' },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500"><ShieldCheck size={18} /></div>
              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
