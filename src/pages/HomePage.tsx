import { ArrowRight, ArrowUpRight, Download, ShieldCheck, Sparkles, TrendingUp, Wallet2 } from 'lucide-react'
import { announcements, marketRows, priceCards, topGainers, topLosers } from '../data/mockData'

export default function HomePage() {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800 p-6 text-white shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-amber-300">
              <Sparkles size={12} />
              Built for modern crypto traders
            </div>
            <h1 className="mt-5 max-w-xl text-4xl font-black tracking-tight text-white lg:text-5xl">
              Trade smarter with a faster crypto exchange.
            </h1>
            <p className="mt-4 max-w-lg text-slate-300">
              Buy, sell, and invest in digital assets with institutional-grade tools, real-time execution, and secure wallet infrastructure.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-3 text-sm font-bold text-slate-900">
                Start Trading
              </button>
              <button className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white">
                Explore Markets
              </button>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm text-slate-300">
              <div><span className="text-white font-bold">2.4M+</span> users</div>
              <div><span className="text-white font-bold">$12.6B</span> daily volume</div>
              <div><span className="text-white font-bold">0.01s</span> avg latency</div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between text-sm text-slate-300">
              <span>Market overview</span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-1 text-xs font-medium text-emerald-400">Bullish</span>
            </div>
            <div className="mt-5 space-y-4">
              {priceCards.map((coin) => (
                <div key={coin.symbol} className="rounded-xl border border-white/10 bg-slate-900/60 p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-xs font-bold text-slate-900">
                        {coin.symbol.slice(0, 1)}
                      </div>
                      <div>
                        <p className="font-semibold text-white">{coin.name}</p>
                        <p className="text-xs text-slate-400">{coin.symbol}</p>
                      </div>
                    </div>
                    <span className="text-emerald-400">{coin.change}</span>
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <span className="text-2xl font-bold text-white">{coin.price}</span>
                    <div className="flex h-8 items-end gap-1">
                      {[22, 28, 26, 35, 41, 45, 52].map((bar, idx) => (
                        <span key={idx} className="w-1.5 rounded-full bg-emerald-400" style={{ height: `${bar}px` }} />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total market cap', value: '$2.74T', change: '+2.13%' },
          { label: '24h volume', value: '$95.4B', change: '+7.82%' },
          { label: 'BTC dominance', value: '52.8%', change: '+0.42%' },
          { label: 'Fear & Greed', value: '74 / 100', change: 'Greed' },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <p className="text-sm text-slate-500 dark:text-slate-400">{stat.label}</p>
            <div className="mt-3 flex items-end justify-between">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</span>
              <span className="text-xs font-semibold text-emerald-500">{stat.change}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.5fr_0.9fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Trending markets</h2>
            <button className="inline-flex items-center gap-1 text-sm font-medium text-amber-500">View all <ArrowRight size={14} /></button>
          </div>

          <div className="space-y-3">
            {marketRows.slice(0, 5).map((row) => (
              <div key={row.pair} className="flex items-center justify-between border-b border-slate-200 pb-3 last:border-b-0 last:pb-0 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-xs font-bold text-slate-900">
                    {row.name.slice(0, 1)}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{row.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{row.pair}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-900 dark:text-white">{row.price}</p>
                  <p className={`${row.color === 'emerald' ? 'text-emerald-500' : 'text-rose-500'} text-xs font-medium`}>{row.change}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Top gainers</h2>
              <TrendingUp size={18} className="text-emerald-500" />
            </div>
            <div className="mt-4 space-y-3">
              {topGainers.map((item) => (
                <div key={item.name} className="flex items-center justify-between rounded-xl bg-emerald-500/5 p-3">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.price}</p>
                    <p className="text-xs text-emerald-500">{item.change}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Top losers</h2>
              <ArrowUpRight size={18} className="text-rose-500 rotate-90" />
            </div>
            <div className="mt-4 space-y-3">
              {topLosers.map((item) => (
                <div key={item.name} className="flex items-center justify-between rounded-xl bg-rose-500/5 p-3">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.price}</p>
                    <p className="text-xs text-rose-500">{item.change}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Featured opportunities</h2>
          <button className="text-sm font-medium text-amber-500">See all</button>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {[
            { title: 'BTC Stack', subtitle: 'Flexible simple earn', reward: '4.9% APR', tag: 'Hot' },
            { title: 'ETH Staking', subtitle: 'Secure validator rewards', reward: '3.6% APR', tag: 'New' },
            { title: 'Dual Investment', subtitle: 'Profit from price range', reward: 'Up to 12.5%', tag: 'Trending' },
          ].map((card) => (
            <div key={card.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-xs font-bold text-slate-900">{card.title.slice(0, 1)}</div>
                  <span className="font-semibold text-slate-900 dark:text-white">{card.title}</span>
                </div>
                <span className="rounded-full bg-amber-500/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-500">{card.tag}</span>
              </div>
              <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">{card.subtitle}</p>
              <div className="mt-5 flex items-end justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Reward</p>
                  <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{card.reward}</p>
                </div>
                <button className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  Details
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Latest announcements</h2>
            <button className="text-sm font-medium text-amber-500">All updates</button>
          </div>

          <div className="space-y-3">
            {announcements.map((item, index) => (
              <div key={item} className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/10 text-xs font-bold text-amber-500">{index + 1}</div>
                <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">{item}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-amber-400/10 via-white to-white p-5 shadow-sm dark:border-slate-800 dark:from-amber-500/10 dark:via-slate-900 dark:to-slate-900">
          <div className="flex items-center gap-2 text-amber-500">
            <Download size={18} />
            <span className="text-sm font-semibold uppercase tracking-[0.2em]">Mobile app</span>
          </div>
          <h2 className="mt-4 text-2xl font-black text-slate-900 dark:text-white">Take the market with you.</h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
            Track prices, place orders, and monitor wallet performance anytime from your smartphone.
          </p>
          <div className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-200">
            <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-emerald-500" /> Secure biometric login</div>
            <div className="flex items-center gap-2"><Wallet2 size={16} className="text-emerald-500" /> Instant portfolio tracking</div>
            <div className="flex items-center gap-2"><TrendingUp size={16} className="text-emerald-500" /> Real-time market alerts</div>
          </div>
          <button className="mt-5 w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white dark:bg-white dark:text-slate-900">
            Download for iOS / Android
          </button>
        </div>
      </section>

      <footer className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
        <div className="grid gap-6 md:grid-cols-4">
          <div>
            <p className="text-lg font-black text-slate-900 dark:text-white">WHALES</p>
            <p className="mt-3">Trade digital assets with institutional-grade speed, liquidity, and tools.</p>
          </div>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">Products</p>
            <ul className="mt-3 space-y-2">
              <li>Markets</li>
              <li>Spot Trading</li>
              <li>Futures</li>
              <li>Earn</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">Company</p>
            <ul className="mt-3 space-y-2">
              <li>About</li>
              <li>Careers</li>
              <li>Announcements</li>
              <li>Security</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">Support</p>
            <ul className="mt-3 space-y-2">
              <li>Help Center</li>
              <li>Fees</li>
              <li>API Docs</li>
              <li>Contact</li>
            </ul>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
          <span>© 2026 WHALES Exchange Demo</span>
          <span>Terms • Privacy • Security</span>
        </div>
      </footer>
    </div>
  )
}
