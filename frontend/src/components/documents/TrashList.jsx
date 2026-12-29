import { useEffect, useState } from 'react'
import { emptyTrash, listTrash, purgeDocument, restoreDocument } from '../../api/documents'
import ConfirmDialog from './ConfirmDialog'

export default function TrashList({ onChange }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null)

  const load = () => listTrash().then(setItems).catch((e) => setError(e.message))

  useEffect(() => {
    load()
  }, [])

  async function run(action) {
    setConfirm(null)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(e.message)
    }
    await load()
    onChange()
  }

  return (
    <div className="mt-6 space-y-2">
      {error && <p className="text-sm text-red-500">{error}</p>}
      {items?.length === 0 && <p className="text-zinc-500">Trash is empty.</p>}
      {items?.length > 0 && (
        <button className="text-sm text-red-500"
          onClick={() => setConfirm({ message: 'Permanently delete all files in Trash?', action: emptyTrash })}>
          Empty Trash
        </button>
      )}
      {items?.map((doc) => (
        <div key={doc.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{doc.filename}</p>
            <p className="text-xs text-zinc-500">
              {doc.chunks} chunks - deleted {new Date(`${doc.deleted_at.replace(' ', 'T')}Z`).toLocaleString('en-IN')}
            </p>
          </div>
          <button className="text-sm text-blue-500" onClick={() => run(() => restoreDocument(doc.id))}>
            Restore
          </button>
          <button className="text-sm text-red-500"
            onClick={() => setConfirm({ message: `Permanently delete "${doc.filename}"? This cannot be undone.`, action: () => purgeDocument(doc.id) })}>
            Delete forever
          </button>
        </div>
      ))}
      {confirm && (
        <ConfirmDialog message={confirm.message}
          onConfirm={() => run(confirm.action)} onCancel={() => setConfirm(null)} />
      )}
    </div>
  )
}
