import { useState, type FormEvent } from 'react'
import { ApiError, createClient, type RosterEntry } from '../lib/api'

interface Props {
  onClose: () => void
  onCreated: (entry: RosterEntry) => void
}

const input = 'w-full rounded border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500'

export default function AddClientModal({ onClose, onCreated }: Props) {
  const [form, setForm] = useState({ full_name: '', email: '', goal: '', starting_weight_kg: '', notes: '' })
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null)

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrors([])
    try {
      const res = await createClient(form)
      onCreated({ client: res.client, relationship: res.relationship })
      setCreated({ email: res.client.email, password: res.temp_password })
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Network error'])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
        {created ? (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Client added</h2>
            <p className="text-sm text-gray-600">Share these credentials with your client. The password is shown only once.</p>
            <div className="rounded bg-gray-100 p-3 text-sm">
              <div>Email: <span className="font-mono">{created.email}</span></div>
              <div>Temporary password: <span className="font-mono font-semibold">{created.password}</span></div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => navigator.clipboard?.writeText(created.password)} className="rounded border border-gray-300 px-4 py-2">Copy password</button>
              <button onClick={onClose} className="rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700">Done</button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3">
            <h2 className="text-xl font-semibold">Add client</h2>
            {errors.length > 0 && (
              <ul className="rounded bg-red-50 p-3 text-sm text-red-700">{errors.map((m) => <li key={m}>{m}</li>)}</ul>
            )}
            <input className={input} placeholder="Full name" required value={form.full_name} onChange={set('full_name')} />
            <input className={input} type="email" placeholder="Email" required value={form.email} onChange={set('email')} />
            <input className={input} placeholder="Goal" value={form.goal} onChange={set('goal')} />
            <input className={input} type="number" step="0.01" min="0" placeholder="Starting weight (kg)" value={form.starting_weight_kg} onChange={set('starting_weight_kg')} />
            <textarea className={input} placeholder="Notes" rows={3} value={form.notes} onChange={set('notes')} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={onClose} className="rounded border border-gray-300 px-4 py-2">Cancel</button>
              <button disabled={loading} className="rounded bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 disabled:opacity-50">
                {loading ? 'Adding…' : 'Add client'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
