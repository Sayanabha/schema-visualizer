import { useState } from 'react'
import { createConnection } from '../api/client'

export default function ConnectionForm({ onCreated }) {
  const [form, setForm] = useState({ name: '', type: 'postgres', connectionString: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await createConnection(form)
      setForm({ name: '', type: 'postgres', connectionString: '' })
      onCreated()
    } catch {
      setError('Failed to save connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={submit} className="bg-zinc-900 border border-zinc-700 rounded-xl p-5 space-y-3">
      <h2 className="text-white font-bold text-lg">Add Connection</h2>

      <input className="w-full bg-zinc-800 text-white rounded-lg px-4 py-2 border border-zinc-700 focus:outline-none focus:border-violet-500"
        placeholder="Connection name" value={form.name}
        onChange={e => setForm({ ...form, name: e.target.value })} required />

      <select className="w-full bg-zinc-800 text-white rounded-lg px-4 py-2 border border-zinc-700 focus:outline-none focus:border-violet-500"
        value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
        <option value="postgres">PostgreSQL</option>
        <option value="sqlserver">SQL Server</option>
      </select>

      <input className="w-full bg-zinc-800 text-white rounded-lg px-4 py-2 border border-zinc-700 focus:outline-none focus:border-violet-500"
        placeholder={form.type === 'postgres'
          ? 'Host=localhost;Port=5432;Database=mydb;Username=user;Password=pass'
          : 'Server=localhost;Database=mydb;Trusted_Connection=True;'}
        value={form.connectionString}
        onChange={e => setForm({ ...form, connectionString: e.target.value })} required />

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <button type="submit" disabled={loading}
        className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold rounded-lg py-2 transition">
        {loading ? 'Saving...' : 'Add Connection'}
      </button>
    </form>
  )
}