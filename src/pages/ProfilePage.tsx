import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest } from '../services/api'
import { useAuth } from '../services/AuthContext'

type ProfileForm = {
  fullName: string
  phone: string
  country: string
  dateOfBirth: string
  residentialAddress: string
}

type AccountDetails = {
  id: string
  email: string
  status: string
  kycStatus: 'PENDING' | 'REVIEWING' | 'VERIFIED' | 'REJECTED'
  accountLevel: string
  createdAt: string
  phone: string | null
  profiles: {
    fullName: string | null
    country: string | null
    dateOfBirth: string | null
    residentialAddress: string | null
  } | null
}

const emptyForm: ProfileForm = {
  fullName: '',
  phone: '',
  country: '',
  dateOfBirth: '',
  residentialAddress: '',
}

const panel = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80'
const input = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 outline-none focus:border-amber-400 dark:border-slate-700 dark:bg-slate-950'

export default function ProfilePage() {
  const { user } = useAuth()
  const [account, setAccount] = useState<AccountDetails | null>(null)
  const [form, setForm] = useState<ProfileForm>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    apiRequest<AccountDetails>('/users/me')
      .then((details) => {
        if (!active) return
        setAccount(details)
        setForm({
          fullName: details.profiles?.fullName ?? '',
          phone: details.phone ?? '',
          country: details.profiles?.country ?? '',
          dateOfBirth: details.profiles?.dateOfBirth ? new Date(details.profiles.dateOfBirth).toISOString().slice(0, 10) : '',
          residentialAddress: details.profiles?.residentialAddress ?? '',
        })
      })
      .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : 'Could not load your profile') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const completedFields = useMemo(() => Object.values(form).filter((value) => value.trim()).length, [form])
  const completion = Math.round((completedFields / Object.keys(form).length) * 100)
  const displayName = form.fullName || user?.email.split('@')[0] || 'Account'
  const initials = displayName.slice(0, 2).toUpperCase()
  const kycLabel = account?.kycStatus === 'VERIFIED'
    ? 'Verified'
    : account?.kycStatus === 'REVIEWING'
      ? 'Under review'
      : account?.kycStatus === 'REJECTED'
        ? 'Needs changes'
        : 'Pending review'

  function updateField(field: keyof ProfileForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await apiRequest('/users/me/profile', { method: 'PATCH', body: JSON.stringify(form) })
      setNotice('Your profile details have been saved.')
      try {
        setAccount(await apiRequest<AccountDetails>('/users/me'))
      } catch {
        // The profile write succeeded; keep the saved form visible if the refresh fails.
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save your profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <header className={panel}>
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-amber-500">Profile</p>
        <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white">Account and personal details</h1>
        <p className="mt-2 text-sm text-slate-500">Add the details an exchange account needs. Identity document review is not enabled in this simulator.</p>
      </header>

      {error && <p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-500">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400">{notice}</p>}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <section className={`${panel} h-fit`}>
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-yellow-600 text-lg font-black text-slate-900">{initials}</div>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-black text-slate-900 dark:text-white">{displayName}</h2>
              <p className="truncate text-sm text-slate-500">{account?.email ?? user?.email}</p>
            </div>
          </div>
          <dl className="mt-6 space-y-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><dt className="text-slate-500">Account ID</dt><dd className="mt-1 break-all font-mono text-xs text-slate-800 dark:text-slate-200">{account?.id ?? user?.id}</dd></div>
            <div className="flex justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><dt className="text-slate-500">Account status</dt><dd className="font-semibold text-slate-900 dark:text-white">{account?.status ?? (loading ? 'Loading' : 'Unavailable')}</dd></div>
            <div className="flex justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><dt className="text-slate-500">Profile completion</dt><dd className="font-semibold text-slate-900 dark:text-white">{completion}%</dd></div>
            <div className="flex justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><dt className="text-slate-500">Identity review</dt><dd className="font-semibold text-amber-600 dark:text-amber-400">{account ? kycLabel : 'Pending'}</dd></div>
            <div className="flex justify-between gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-950"><dt className="text-slate-500">Account level</dt><dd className="font-semibold text-slate-900 dark:text-white">{account?.accountLevel ?? 'Basic'}</dd></div>
          </dl>
          <Link to="/profile/security" className="mt-5 inline-flex rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">Account security settings</Link>
        </section>

        <form onSubmit={saveProfile} className={`${panel} space-y-5`}>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Personal information</h2>
            <p className="mt-1 text-sm text-slate-500">These details are saved to your signed-in account.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Full legal name<input required minLength={2} maxLength={120} autoComplete="name" value={form.fullName} onChange={(event) => updateField('fullName', event.target.value)} className={input} /></label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Phone number<input required minLength={5} maxLength={32} autoComplete="tel" value={form.phone} onChange={(event) => updateField('phone', event.target.value)} className={input} /></label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Country<input required minLength={2} maxLength={80} autoComplete="country-name" value={form.country} onChange={(event) => updateField('country', event.target.value)} className={input} /></label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Date of birth<input required type="date" autoComplete="bday" value={form.dateOfBirth} onChange={(event) => updateField('dateOfBirth', event.target.value)} className={input} /></label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200 sm:col-span-2">Residential address<textarea required minLength={5} maxLength={240} autoComplete="street-address" rows={3} value={form.residentialAddress} onChange={(event) => updateField('residentialAddress', event.target.value)} className={input} /></label>
          </div>
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-sm text-slate-600 dark:text-slate-300">Saving these details updates your profile. It does not mark identity verification as complete; the account remains in its current review status.</div>
          <button disabled={saving || loading} className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{saving ? 'Saving profile...' : 'Save personal details'}</button>
        </form>
      </div>
    </div>
  )
}
