import { useEffect, useRef, useCallback } from 'react'
import { ReactFlow, Background, Controls, MiniMap, useNodesState, useEdgesState, useReactFlow, ReactFlowProvider } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { toPng } from 'html-to-image'
import jsPDF from 'jspdf'

function TableNode({ data }) {
  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl overflow-hidden min-w-48 shadow-xl">
      <div className="bg-violet-700 px-4 py-2 font-bold text-white text-sm">{data.tableName}</div>
      <div className="divide-y divide-zinc-800">
        {data.columns.map(col => (
          <div key={col.columnName} className="flex items-center justify-between px-4 py-1 text-xs">
            <span className={`font-mono ${col.isPrimaryKey ? 'text-yellow-400' : col.isForeignKey ? 'text-cyan-400' : 'text-zinc-300'}`}>
              {col.isPrimaryKey ? '🔑 ' : col.isForeignKey ? '🔗 ' : '   '}{col.columnName}
            </span>
            <span className="text-zinc-500 ml-3">{col.dataType}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const nodeTypes = { tableNode: TableNode }

function DiagramInner({ schema }) {
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const { fitView } = useReactFlow()
  const diagramRef = useRef(null)

  useEffect(() => {
    if (!schema?.length) return

    const newNodes = schema.map((table, i) => ({
      id: table.tableName,
      type: 'tableNode',
      position: { x: (i % 4) * 280 + 40, y: Math.floor(i / 4) * 320 + 40 },
      data: { tableName: table.tableName, columns: table.columns }
    }))

    const newEdges = []
    schema.forEach(table => {
      table.foreignKeys?.forEach((fk, j) => {
        newEdges.push({
          id: `${table.tableName}-${fk.referencedTable}-${j}`,
          source: table.tableName,
          target: fk.referencedTable,
          label: fk.columnName,
          style: { stroke: '#7c3aed' },
          labelStyle: { fill: '#a78bfa', fontSize: 10 }
        })
      })
    })

    setNodes(newNodes)
    setEdges(newEdges)
    setTimeout(() => fitView({ padding: 0.2 }), 100)
  }, [schema])

  const exportPng = useCallback(async () => {
    const el = diagramRef.current?.querySelector('.react-flow__viewport')
    const wrapper = diagramRef.current
    if (!wrapper) return

    try {
      const dataUrl = await toPng(wrapper, {
        backgroundColor: '#09090b',
        width: wrapper.offsetWidth,
        height: wrapper.offsetHeight,
        style: { transform: 'scale(1)' }
      })

      const link = document.createElement('a')
      link.download = 'schema-diagram.png'
      link.href = dataUrl
      link.click()
    } catch (err) {
      alert('Export failed: ' + err.message)
    }
  }, [])

  const exportPdf = useCallback(async () => {
    const wrapper = diagramRef.current
    if (!wrapper) return

    try {
      const dataUrl = await toPng(wrapper, {
        backgroundColor: '#09090b',
        width: wrapper.offsetWidth,
        height: wrapper.offsetHeight,
      })

      const img = new Image()
      img.src = dataUrl
      img.onload = () => {
        const pdf = new jsPDF({
          orientation: img.width > img.height ? 'landscape' : 'portrait',
          unit: 'px',
          format: [img.width, img.height]
        })
        pdf.addImage(dataUrl, 'PNG', 0, 0, img.width, img.height)
        pdf.save('schema-diagram.pdf')
      }
    } catch (err) {
      alert('Export failed: ' + err.message)
    }
  }, [])

  return (
    <div style={{ height: '100%', width: '100%', position: 'relative' }}>
      {/* Export buttons */}
      <div className="absolute top-3 right-3 z-10 flex gap-2">
        <button onClick={exportPng}
          className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition">
          📷 Export PNG
        </button>
        <button onClick={exportPdf}
          className="bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition">
          📄 Export PDF
        </button>
      </div>

      <div ref={diagramRef} style={{ height: '100%', width: '100%' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          fitView>
          <Background color="#3f3f46" gap={20} />
          <Controls />
          <MiniMap nodeColor="#7c3aed" maskColor="rgba(0,0,0,0.6)" />
        </ReactFlow>
      </div>
    </div>
  )
}

export default function DiagramCanvas({ schema }) {
  return (
    <ReactFlowProvider>
      <DiagramInner schema={schema} />
    </ReactFlowProvider>
  )
}