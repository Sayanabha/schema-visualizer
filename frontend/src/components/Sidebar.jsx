import { useEffect, useState } from 'react'
import { getConnections, deleteConnection } from '../api/client'
import ConnectionForm from './ConnectionForm'

export default function Sidebar({ onSelect, selected }) {
  const [connections, setConnections] = useState([])

  const load = async () => {
    const res = await getConnections()
    setConnections(res.data)
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    await deleteConnection(id)
    load()
  }

  return (
    <div className="w-72 bg-zinc-950 border-r border-zinc-800 h-screen flex flex-col p-4 gap-4 overflow-y-auto">
      <div className="text-violet-400 font-mono text-xs tracking-widest uppercase">Schema Visualizer</div>
      <ConnectionForm onCreated={load} />
      <div className="space-y-2">
        <p className="text-zinc-500 font-mono text-xs uppercase tracking-wider">Connections</p>
        {connections.map(c => (
          <div key={c.id} onClick={() => onSelect(c)}
            className={`flex justify-between items-center px-3 py-2 rounded-lg cursor-pointer transition
              ${selected?.id === c.id ? 'bg-violet-700 text-white' : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'}`}>
            <div>
              <div className="font-semibold text-sm">{c.name}</div>
              <div className="text-xs opacity-60">{c.type}</div>
            </div>
            <button onClick={(e) => handleDelete(e, c.id)}
              className="text-zinc-500 hover:text-red-400 text-xs px-1">✕</button>
          </div>
        ))}
        {connections.length === 0 && (
          <p className="text-zinc-600 text-sm">No connections yet.</p>
        )}
      </div>
    </div>
  )
}