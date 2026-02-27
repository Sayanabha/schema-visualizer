import { useState } from 'react'
import { extractSchema, saveSnapshot } from '../api/client'
import DiagramCanvas from '../components/DiagramCanvas'
import SnapshotList from '../components/SnapshotList'
import DiffViewer from '../components/DiffViewer'
import CrudPanel from '../components/CrudPanel'

export default function Visualizer({ connection }) {
  const [schema, setSchema] = useState(null)
  const [loading, setLoading] = useState(false)
  const [snapshotLabel, setSnapshotLabel] = useState('')
  const [diff, setDiff] = useState(null)
  const [snapshotKey, setSnapshotKey] = useState(0)
  const [rightPanel, setRightPanel] = useState('snapshots') // 'snapshots' | 'crud'

  const loadSchema = async () => {
    setLoading(true)
    try {
      const res = await extractSchema(connection.id)
      setSchema(res.data)
    } catch (e) {
      alert('Failed to connect. Check your connection string.')
    } finally {
      setLoading(false)
    }
  }

  const handleSnapshot = async () => {
    if (!snapshotLabel) return alert('Enter a label')
    await saveSnapshot(connection.id, snapshotLabel)
    setSnapshotLabel('')
    setSnapshotKey(k => k + 1)
  }

  // Called after any CRUD operation — auto re-extracts schema
  const handleSchemaChanged = async () => {
    await loadSchema()
  }

  return (
    <div className="flex flex-col h-screen">

      {/* Read-only notice — updates when CRUD panel is active */}
      <div className={`border-b px-6 py-1.5 flex items-center gap-2 transition-colors ${rightPanel === 'crud' ? 'bg-orange-950 border-orange-800' : 'bg-emerald-950 border-emerald-800'}`}>
        {rightPanel === 'crud' ? (
          <>
            <span className="text-orange-400 text-xs">✏ Edit mode</span>
            <span className="text-orange-700 text-xs">— Changes are applied directly to your database. Be careful!</span>
          </>
        ) : (
          <>
            <span className="text-emerald-400 text-xs">🔒 Read-only mode</span>
            <span className="text-emerald-700 text-xs">— This app only reads your schema. Switch to Edit Mode to make changes.</span>
          </>
        )}
      </div>

      {/* Toolbar */}
      <div className="bg-zinc-950 border-b border-zinc-800 px-6 py-3 flex items-center gap-4 flex-wrap">
        <span className="text-violet-400 font-bold">{connection.name}</span>
        <span className="text-zinc-600 text-xs font-mono">{connection.type}</span>
        <button onClick={loadSchema} disabled={loading}
          className="bg-violet-600 hover:bg-violet-700 text-white text-sm px-4 py-1.5 rounded-lg transition">
          {loading ? 'Extracting...' : 'Extract Schema'}
        </button>
        <input value={snapshotLabel} onChange={e => setSnapshotLabel(e.target.value)}
          placeholder="Snapshot label..."
          className="bg-zinc-800 text-white text-sm px-3 py-1.5 rounded-lg border border-zinc-700 focus:outline-none focus:border-cyan-500" />
        <button onClick={handleSnapshot} disabled={!schema}
          className="bg-cyan-700 hover:bg-cyan-600 text-white text-sm px-4 py-1.5 rounded-lg transition disabled:opacity-40">
          Save Snapshot
        </button>
        <span className="text-zinc-600 text-xs ml-auto">
          {schema ? `${schema.length} tables loaded` : 'No schema loaded'}
        </span>
      </div>

      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 bg-zinc-950">
          {schema ? (
            <DiagramCanvas schema={schema} />
          ) : (
            <div className="flex items-center justify-center h-full text-zinc-600 flex-col gap-2">
              <div className="text-5xl">🗄️</div>
              <p className="font-mono text-sm">Click "Extract Schema" to visualize</p>
            </div>
          )}
        </div>

        {/* Right panel */}
        <div className="w-80 bg-zinc-950 border-l border-zinc-800 flex flex-col">

          {/* Panel tabs */}
          <div className="flex border-b border-zinc-800">
            <button onClick={() => setRightPanel('snapshots')}
              className={`flex-1 py-2 text-xs font-mono uppercase tracking-wider transition
                ${rightPanel === 'snapshots' ? 'text-cyan-400 border-b-2 border-cyan-500 bg-zinc-900' : 'text-zinc-500 hover:text-zinc-300'}`}>
              Snapshots
            </button>
            <button onClick={() => setRightPanel('crud')}
              className={`flex-1 py-2 text-xs font-mono uppercase tracking-wider transition
                ${rightPanel === 'crud' ? 'text-orange-400 border-b-2 border-orange-500 bg-zinc-900' : 'text-zinc-500 hover:text-zinc-300'}`}>
              Edit Schema
            </button>
          </div>

          <div className="flex-1 overflow-hidden">
            {rightPanel === 'snapshots' ? (
              <div className="p-4 h-full overflow-y-auto">
                <SnapshotList key={snapshotKey} connectionId={connection.id}
                  onViewSchema={setSchema} onDiff={setDiff} />
              </div>
            ) : (
              <CrudPanel connection={connection} onSchemaChanged={handleSchemaChanged} />
            )}
          </div>
        </div>
      </div>

      {diff && <DiffViewer diff={diff} onClose={() => setDiff(null)} />}
    </div>
  )
}