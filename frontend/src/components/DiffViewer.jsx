export default function DiffViewer({ diff, onClose }) {
  if (!diff) return null

  const hasChanges = diff.addedTables.length || diff.removedTables.length || diff.modifiedTables.length

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-6">
      <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-y-auto p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-white font-bold text-xl">Schema Diff</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">✕</button>
        </div>

        {!hasChanges && <p className="text-green-400 font-mono">✓ No differences found. Schemas are identical.</p>}

        {diff.addedTables.length > 0 && (
          <div className="mb-4">
            <p className="text-green-400 font-bold mb-2">+ Added Tables</p>
            {diff.addedTables.map(t => (
              <div key={t} className="bg-green-950 border border-green-700 text-green-300 px-3 py-1 rounded font-mono text-sm mb-1">{t}</div>
            ))}
          </div>
        )}

        {diff.removedTables.length > 0 && (
          <div className="mb-4">
            <p className="text-red-400 font-bold mb-2">- Removed Tables</p>
            {diff.removedTables.map(t => (
              <div key={t} className="bg-red-950 border border-red-700 text-red-300 px-3 py-1 rounded font-mono text-sm mb-1">{t}</div>
            ))}
          </div>
        )}

        {diff.modifiedTables.length > 0 && (
          <div>
            <p className="text-yellow-400 font-bold mb-2">~ Modified Tables</p>
            {diff.modifiedTables.map(t => (
              <div key={t.tableName} className="bg-zinc-800 border border-zinc-600 rounded-lg p-3 mb-3">
                <p className="text-yellow-300 font-mono font-bold mb-2">{t.tableName}</p>
                {t.addedColumns.map(c => <div key={c} className="text-green-400 font-mono text-xs ml-2">+ {c}</div>)}
                {t.removedColumns.map(c => <div key={c} className="text-red-400 font-mono text-xs ml-2">- {c}</div>)}
                {t.modifiedColumns.map(c => <div key={c} className="text-yellow-400 font-mono text-xs ml-2">~ {c} (modified)</div>)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}