import { useEffect, useState } from 'react'
import { getSnapshots, deleteSnapshot, getSnapshotSchema, diffSnapshots } from '../api/client'

export default function SnapshotList({ connectionId, onViewSchema, onDiff }) {
  const [snapshots, setSnapshots] = useState([])
  const [selected, setSelected] = useState([])

  const load = async () => {
    const res = await getSnapshots(connectionId)
    setSnapshots(res.data)
  }

  useEffect(() => { if (connectionId) load() }, [connectionId])

  const toggleSelect = (id) => {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id]
    )
  }

  const handleDiff = async () => {
    if (selected.length !== 2) return
    const res = await diffSnapshots(selected[0], selected[1])
    onDiff(res.data)
  }

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-4">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-white font-bold">Snapshots</h3>
        {selected.length === 2 && (
          <button onClick={handleDiff}
            className="text-xs bg-cyan-700 hover:bg-cyan-600 text-white px-3 py-1 rounded-lg">
            Diff Selected
          </button>
        )}
      </div>
      <p className="text-zinc-500 text-xs mb-3">Select 2 snapshots to diff them</p>
      <div className="space-y-2">
        {snapshots.map(s => (
          <div key={s.id}
            className={`flex justify-between items-center px-3 py-2 rounded-lg border transition cursor-pointer
              ${selected.includes(s.id) ? 'border-cyan-500 bg-cyan-950' : 'border-zinc-700 bg-zinc-800 hover:border-zinc-500'}`}
            onClick={() => toggleSelect(s.id)}>
            <div>
              <div className="text-white text-sm font-medium">{s.label}</div>
              <div className="text-zinc-500 text-xs">{new Date(s.capturedAt).toLocaleString()}</div>
            </div>
            <div className="flex gap-2">
              <button onClick={async (e) => { e.stopPropagation(); const r = await getSnapshotSchema(s.id); onViewSchema(r.data) }}
                className="text-xs text-violet-400 hover:text-violet-300">View</button>
              <button onClick={async (e) => { e.stopPropagation(); await deleteSnapshot(s.id); load() }}
                className="text-xs text-zinc-500 hover:text-red-400">✕</button>
            </div>
          </div>
        ))}
        {snapshots.length === 0 && <p className="text-zinc-600 text-sm">No snapshots yet.</p>}
      </div>
    </div>
  )
}