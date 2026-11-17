import { CheckCircle2, Clock3, ShieldCheck, Smartphone } from 'lucide-react'
import { profileInfo } from '../data/mockData'

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Profile</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Account overview</h1>
          </div>
          <div className="rounded-xl bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-500">{profileInfo.verification}</div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-lg font-black text-slate-900">AJ</div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">{profileInfo.name}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{profileInfo.email}</p>
            </div>
          </div>

          <div className="mt-6 space-y-4 text-sm text-slate-600 dark:text-slate-300">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><span>Account ID</span><span className="font-semibold text-slate-900 dark:text-white">{profileInfo.accountId}</span></div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><span>Member since</span><span className="font-semibold text-slate-900 dark:text-white">{profileInfo.memberSince}</span></div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><span>Account level</span><span className="font-semibold text-slate-900 dark:text-white">{profileInfo.level}</span></div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><span>Security score</span><span className="font-semibold text-emerald-500">92 / 100</span></div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Verification status</h2>
          <div className="mt-4 space-y-4">
            { [
              {
                label: 'Identity verification',
                status: 'Verified',
                icon: CheckCircle2,
              },
              {
                label: 'Document review',
                status: 'In progress',
                icon: Clock3,
              },
              {
                label: 'Security checks',
                status: 'Verified',
                icon: ShieldCheck,
              },
              {
                label: 'Device trust',
                status: 'Verified',
                icon: Smartphone,
              },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-emerald-500 dark:bg-slate-900"><item.icon size={16} /></div>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{item.label}</span>
                </div>
                <span className={item.status === 'Verified' ? 'text-emerald-500' : 'text-amber-500'}>{item.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Account settings</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          { [
            {
              title: 'Personal info',
              desc: 'Name, email, address details',
              badge: 'Updated',
            },
            {
              title: 'Security',
              desc: '2FA, passkeys, whitelist',
              badge: 'Strong',
            },
            {
              title: 'Preferences',
              desc: 'Theme, language, notifications',
              badge: 'Default',
            },
            {
              title: 'Referral',
              desc: 'Commission and invite history',
              badge: 'Live',
            },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">{item.badge}</p>
              <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
