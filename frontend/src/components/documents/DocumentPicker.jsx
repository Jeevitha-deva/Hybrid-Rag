import { useState } from 'react'
import { listDocuments } from '../../api/documents'

export default function DocumentPicker({ selected, onChange }) {
  const [documents, setDocuments] = useState([])
  const [error, setError] = useState('')

  async function load(event) {
    if (!event.currentTarget.open) return
    try {
      const data = await listDocuments()
      setDocuments(Array.isArray(data) ? data : data.documents)
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  function toggle(id) {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  }

  return (
    <details onToggle={load} className="mb-2 text-xs">
      <summary className="cursor-pointer text-zinc-500">
        Search in: {selected.length === 0 ? 'All documents' : `${selected.length} selected`}
      </summary>
      <div className="mt-1 max-h-40 space-y-1 overflow-y-auto rounded-lg border border-zinc-300 p-2 dark:border-zinc-700">
        {error && <p className="text-red-500">{error}</p>}
        {documents.length === 0 && !error && <p className="text-zinc-500">No documents.</p>}
        {documents.map((d) => (
          <label key={d.id} className="flex items-center gap-2">
            <input type="checkbox" checked={selected.includes(d.id)} onChange={() => toggle(d.id)} />
            {d.filename || d.name}
          </label>
        ))}
        {selected.length > 0 && (
          <button type="button" onClick={() => onChange([])} className="text-blue-500">
            Use all documents
          </button>
        )}
      </div>
    </details>
  )
}
