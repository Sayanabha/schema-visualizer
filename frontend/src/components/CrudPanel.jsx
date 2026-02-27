import { useState } from 'react'
import {
  createTable, dropTable, renameTable,
  addColumn, dropColumn, renameColumn,
  changeColumnType, setNullable,
  addForeignKey
} from '../api/client'

const PG_TYPES = ['TEXT', 'VARCHAR(255)', 'INTEGER', 'BIGINT', 'BOOLEAN', 'NUMERIC(10,2)', 'TIMESTAMP', 'DATE', 'UUID', 'JSONB', 'SERIAL']

function Section({ title, color = 'violet', children }) {
  const [open, setOpen] = useState(false)
  const colors = {
    violet: 'text-violet-400 border-violet-800',
    cyan: 'text-cyan-400 border-cyan-800',
    green: 'text-green-400 border-green-800',
    red: 'text-red-400 border-red-800',
    yellow: 'text-yellow-400 border-yellow-800',
    orange: 'text-orange-400 border-orange-800',
  }
  return (
    <div className={`border rounded-lg overflow-hidden mb-2 ${colors[color]}`}>
      <button onClick={() => setOpen(!open)}
        className="w-full flex justify-between items-center px-4 py-2 bg-zinc-900 hover:bg-zinc-800 transition text-left">
        <span className={`font-mono text-xs font-bold uppercase tracking-wider ${colors[color].split(' ')[0]}`}>{title}</span>
        <span className="text-zinc-500 text-xs">{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="p-4 bg-zinc-950 space-y-3">{children}</div>}
    </div>
  )
}

function Input({ placeholder, value, onChange, type = 'text' }) {
  return (
    <input type={type} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)}
      className="w-full bg-zinc-800 text-white text-sm rounded-lg px-3 py-2 border border-zinc-700 focus:outline-none focus:border-violet-500" />
  )
}

function Select({ value, onChange, options }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="w-full bg-zinc-800 text-white text-sm rounded-lg px-3 py-2 border border-zinc-700 focus:outline-none focus:border-violet-500">
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

function Btn({ onClick, color = 'violet', children, disabled }) {
  const colors = {
    violet: 'bg-violet-600 hover:bg-violet-700',
    red: 'bg-red-700 hover:bg-red-800',
    cyan: 'bg-cyan-700 hover:bg-cyan-800',
    green: 'bg-green-700 hover:bg-green-800',
    yellow: 'bg-yellow-600 hover:bg-yellow-700',
  }
  return (
    <button onClick={onClick} disabled={disabled}
      className={`w-full ${colors[color]} text-white text-sm font-semibold rounded-lg py-2 transition disabled:opacity-40`}>
      {children}
    </button>
  )
}

export default function CrudPanel({ connection, onSchemaChanged }) {
  const cid = connection.id
  const [msg, setMsg] = useState(null)

  // table states
  const [newTableName, setNewTableName] = useState('')
  const [newTableCols, setNewTableCols] = useState([{ columnName: 'id', dataType: 'SERIAL', isPrimaryKey: true, isNullable: false, defaultValue: '' }])
  const [dropTableName, setDropTableName] = useState('')
  const [renameOldTable, setRenameOldTable] = useState('')
  const [renameNewTable, setRenameNewTable] = useState('')

  // column states
  const [colTable, setColTable] = useState('')
  const [colName, setColName] = useState('')
  const [colType, setColType] = useState('TEXT')
  const [colNullable, setColNullable] = useState(true)
  const [colDefault, setColDefault] = useState('')
  const [dropColTable, setDropColTable] = useState('')
  const [dropColName, setDropColName] = useState('')
  const [renameColTable, setRenameColTable] = useState('')
  const [renameColOld, setRenameColOld] = useState('')
  const [renameColNew, setRenameColNew] = useState('')
  const [typeColTable, setTypeColTable] = useState('')
  const [typeColName, setTypeColName] = useState('')
  const [typeColNew, setTypeColNew] = useState('TEXT')
  const [nullColTable, setNullColTable] = useState('')
  const [nullColName, setNullColName] = useState('')
  const [nullColVal, setNullColVal] = useState(true)

  // fk states
  const [fkTable, setFkTable] = useState('')
  const [fkCol, setFkCol] = useState('')
  const [fkRefTable, setFkRefTable] = useState('')
  const [fkRefCol, setFkRefCol] = useState('')

  const toast = (text, isError = false) => {
    setMsg({ text, isError })
    setTimeout(() => setMsg(null), 4000)
  }

  const run = async (fn, successMsg) => {
    try {
      await fn()
      toast(successMsg)
      onSchemaChanged()
    } catch (e) {
      toast(e.response?.data?.error || e.message, true)
    }
  }

  const addTableCol = () => setNewTableCols([...newTableCols, { columnName: '', dataType: 'TEXT', isPrimaryKey: false, isNullable: true, defaultValue: '' }])
  const removeTableCol = (i) => setNewTableCols(newTableCols.filter((_, idx) => idx !== i))
  const updateTableCol = (i, field, value) => setNewTableCols(newTableCols.map((c, idx) => idx === i ? { ...c, [field]: value } : c))

  return (
    <div className="flex flex-col h-full overflow-y-auto p-3">
      <div className="text-zinc-400 font-mono text-xs uppercase tracking-widest mb-3 px-1">Schema Editor</div>

      {/* Toast */}
      {msg && (
        <div className={`mb-3 px-3 py-2 rounded-lg text-xs font-mono ${msg.isError ? 'bg-red-950 text-red-300 border border-red-700' : 'bg-green-950 text-green-300 border border-green-700'}`}>
          {msg.isError ? '✗ ' : '✓ '}{msg.text}
        </div>
      )}

      {/* ── CREATE TABLE ── */}
      <Section title="+ Create Table" color="green">
        <Input placeholder="Table name" value={newTableName} onChange={setNewTableName} />
        <p className="text-zinc-500 text-xs">Columns:</p>
        {newTableCols.map((col, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-700 rounded-lg p-3 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-zinc-400 text-xs">Column {i + 1}</span>
              {i > 0 && <button onClick={() => removeTableCol(i)} className="text-red-400 text-xs hover:text-red-300">remove</button>}
            </div>
            <Input placeholder="Column name" value={col.columnName} onChange={v => updateTableCol(i, 'columnName', v)} />
            <Select value={col.dataType} onChange={v => updateTableCol(i, 'dataType', v)} options={PG_TYPES} />
            <div className="flex gap-3 text-xs text-zinc-400">
              <label className="flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={col.isPrimaryKey} onChange={e => updateTableCol(i, 'isPrimaryKey', e.target.checked)}
                  className="accent-violet-500" />
                Primary Key
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={col.isNullable} onChange={e => updateTableCol(i, 'isNullable', e.target.checked)}
                  className="accent-violet-500" />
                Nullable
              </label>
            </div>
            <Input placeholder="Default value (optional)" value={col.defaultValue} onChange={v => updateTableCol(i, 'defaultValue', v)} />
          </div>
        ))}
        <button onClick={addTableCol} className="w-full border border-dashed border-zinc-700 text-zinc-500 hover:text-zinc-300 text-xs py-1.5 rounded-lg transition">
          + Add Column
        </button>
        <Btn color="green" onClick={() => run(() => createTable(cid, { tableName: newTableName, columns: newTableCols }), `Table '${newTableName}' created!`)}>
          Create Table
        </Btn>
      </Section>

      {/* ── RENAME TABLE ── */}
      <Section title="✏ Rename Table" color="yellow">
        <Input placeholder="Current table name" value={renameOldTable} onChange={setRenameOldTable} />
        <Input placeholder="New table name" value={renameNewTable} onChange={setRenameNewTable} />
        <Btn color="yellow" onClick={() => run(() => renameTable(cid, renameOldTable, renameNewTable), `Table renamed to '${renameNewTable}'`)}>
          Rename Table
        </Btn>
      </Section>

      {/* ── DROP TABLE ── */}
      <Section title="✕ Drop Table" color="red">
        <Input placeholder="Table name to drop" value={dropTableName} onChange={setDropTableName} />
        <p className="text-red-400 text-xs">⚠ This permanently deletes the table and all its data.</p>
        <Btn color="red" onClick={() => run(() => dropTable(cid, dropTableName), `Table '${dropTableName}' dropped`)}>
          Drop Table
        </Btn>
      </Section>

      <div className="border-t border-zinc-800 my-3" />

      {/* ── ADD COLUMN ── */}
      <Section title="+ Add Column" color="cyan">
        <Input placeholder="Table name" value={colTable} onChange={setColTable} />
        <Input placeholder="Column name" value={colName} onChange={setColName} />
        <Select value={colType} onChange={setColType} options={PG_TYPES} />
        <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
          <input type="checkbox" checked={colNullable} onChange={e => setColNullable(e.target.checked)} className="accent-violet-500" />
          Nullable
        </label>
        <Input placeholder="Default value (optional)" value={colDefault} onChange={setColDefault} />
        <Btn color="cyan" onClick={() => run(() => addColumn(cid, colTable, { columnName: colName, dataType: colType, isNullable: colNullable, defaultValue: colDefault }), `Column '${colName}' added!`)}>
          Add Column
        </Btn>
      </Section>

      {/* ── RENAME COLUMN ── */}
      <Section title="✏ Rename Column" color="yellow">
        <Input placeholder="Table name" value={renameColTable} onChange={setRenameColTable} />
        <Input placeholder="Current column name" value={renameColOld} onChange={setRenameColOld} />
        <Input placeholder="New column name" value={renameColNew} onChange={setRenameColNew} />
        <Btn color="yellow" onClick={() => run(() => renameColumn(cid, renameColTable, renameColOld, renameColNew), `Column renamed to '${renameColNew}'`)}>
          Rename Column
        </Btn>
      </Section>

      {/* ── CHANGE COLUMN TYPE ── */}
      <Section title="⇄ Change Column Type" color="orange">
        <Input placeholder="Table name" value={typeColTable} onChange={setTypeColTable} />
        <Input placeholder="Column name" value={typeColName} onChange={setTypeColName} />
        <Select value={typeColNew} onChange={setTypeColNew} options={PG_TYPES} />
        <Btn color="violet" onClick={() => run(() => changeColumnType(cid, typeColTable, typeColName, typeColNew), `Type changed to '${typeColNew}'`)}>
          Change Type
        </Btn>
      </Section>

      {/* ── SET NULLABLE ── */}
      <Section title="◎ Set Nullable" color="violet">
        <Input placeholder="Table name" value={nullColTable} onChange={setNullColTable} />
        <Input placeholder="Column name" value={nullColName} onChange={setNullColName} />
        <Select value={nullColVal.toString()} onChange={v => setNullColVal(v === 'true')} options={['true', 'false']} />
        <Btn color="violet" onClick={() => run(() => setNullable(cid, nullColTable, nullColName, nullColVal), 'Nullability updated!')}>
          Set Nullable
        </Btn>
      </Section>

      {/* ── DROP COLUMN ── */}
      <Section title="✕ Drop Column" color="red">
        <Input placeholder="Table name" value={dropColTable} onChange={setDropColTable} />
        <Input placeholder="Column name to drop" value={dropColName} onChange={setDropColName} />
        <p className="text-red-400 text-xs">⚠ This permanently deletes the column and its data.</p>
        <Btn color="red" onClick={() => run(() => dropColumn(cid, dropColTable, dropColName), `Column '${dropColName}' dropped`)}>
          Drop Column
        </Btn>
      </Section>

      <div className="border-t border-zinc-800 my-3" />

      {/* ── ADD FOREIGN KEY ── */}
      <Section title="🔗 Add Foreign Key" color="cyan">
        <Input placeholder="Table name" value={fkTable} onChange={setFkTable} />
        <Input placeholder="Column name (on this table)" value={fkCol} onChange={setFkCol} />
        <Input placeholder="Referenced table" value={fkRefTable} onChange={setFkRefTable} />
        <Input placeholder="Referenced column" value={fkRefCol} onChange={setFkRefCol} />
        <Btn color="cyan" onClick={() => run(() => addForeignKey(cid, fkTable, { columnName: fkCol, referencedTable: fkRefTable, referencedColumn: fkRefCol }), 'Foreign key added!')}>
          Add Foreign Key
        </Btn>
      </Section>

    </div>
  )
}