import { useState } from 'react'
import Sidebar from './components/Sidebar'
import Visualizer from './pages/Visualizer'

export default function App() {
  const [selected, setSelected] = useState(null)

  return (
    <div className="flex h-screen bg-zinc-950 text-white">
      <Sidebar onSelect={setSelected} selected={selected} />
      <div className="flex-1 overflow-hidden">
        {selected ? (
          <Visualizer connection={selected} />
        ) : (
          <div className="flex items-center justify-center h-full flex-col gap-3 text-zinc-600">
            <div className="text-6xl">⚡</div>
            <p className="font-mono text-sm">Select a connection to get started</p>
          </div>
        )}
      </div>
    </div>
  )
}