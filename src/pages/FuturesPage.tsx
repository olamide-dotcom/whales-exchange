export default function FuturesPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Futures</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">USDⓈ-M Markets</h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <button className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-2 text-sm font-semibold text-slate-900">USDⓈ-M</button>
            <button className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">COIN-M</button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_0.8fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">BTCUSDT</p>
              <h2 className="text-3xl font-black text-slate-900 dark:text-white">$68,420.90</h2>
            </div>
            <div className="text-right">
              <p className="text-sm text-emerald-500">+2.84%</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Funding: 0.0080%</p>
            </div>
          </div>

          <div className="h-80 rounded-2xl bg-gradient-to-b from-slate-50 to-white p-3 dark:from-slate-950/60 dark:to-slate-900">
            <div className="flex h-full items-end gap-1.5">
              {[15, 22, 18, 34, 29, 41, 38, 55, 53, 67, 62, 77, 84, 90, 82, 97, 105, 98, 112, 120].map((bar, idx) => (
                <span key={idx} className={bar > 80 ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'} style={{ height: `${bar}%`, width: '100%' }} />
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <h3 className="font-bold text-slate-900 dark:text-white">Position control</h3>
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500 dark:text-slate-400">Long / Short</span>
                <span className="rounded-full bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-500">x10</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-bold text-white">Long</button>
                <button className="rounded-lg bg-rose-500 px-3 py-2 text-sm font-bold text-white">Short</button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-200">
                <span>Cross / Isolated</span>
                <span className="font-semibold">Cross</span>
              </div>
              <div className="mt-3 flex gap-2">
                <button className="flex-1 rounded-lg bg-slate-900 px-2 py-2 text-xs font-semibold text-white dark:bg-white dark:text-slate-900">Cross</button>
                <button className="flex-1 rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold dark:border-slate-700 dark:text-slate-200">Isolated</button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-200">
                <span>Leverage</span>
                <span className="font-semibold">x10</span>
              </div>
              <input type="range" className="mt-3 w-full accent-amber-500" defaultValue={10} min={1} max={125} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 dark:text-white">Open positions</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">2 active</span>
          </div>
          <div className="space-y-3">
            {[
              { pair: 'BTCUSDT', side: 'Long', pnl: '+$12,540', leverage: 'x10', liq: '$63,480' },
              { pair: 'ETHUSDT', side: 'Short', pnl: '+$4,820', leverage: 'x5', liq: '$3,200' },
            ].map((pos) => (
              <div key={pos.pair} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{pos.pair}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{pos.side} · {pos.leverage}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-emerald-500">{pos.pnl}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Liq {pos.liq}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <h3 className="font-bold text-slate-900 dark:text-white">Order entry</h3>
          <div className="mt-4 space-y-3">
            <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button className="flex-1 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-100">Market</button>
              <button className="flex-1 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400">Limit</button>
              <button className="flex-1 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400">Stop</button>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400"><span>Size</span><span>BTC</span></div>
              <div className="mt-3 flex items-center justify-between">
                <input className="w-full bg-transparent text-xl font-bold text-slate-900 outline-none dark:text-white" value="0.85" readOnly />
                <span className="rounded-lg bg-slate-200 px-2 py-1 text-xs font-semibold dark:bg-slate-800">BTC</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400"><span>Take Profit</span><span>TP</span></div>
              <div className="mt-2 flex items-center justify-between"><span className="text-lg font-bold text-slate-900 dark:text-white">$72,500</span><span className="text-xs text-emerald-500">+5.9%</span></div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400"><span>Stop Loss</span><span>SL</span></div>
              <div className="mt-2 flex items-center justify-between"><span className="text-lg font-bold text-slate-900 dark:text-white">$65,200</span><span className="text-xs text-rose-500">-4.7%</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
