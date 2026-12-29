export default function DocumentPreview({ doc, onClose }) {
  const url = `/api/documents/${doc.id}/file`
  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-black/70 p-3">
      <div className="flex items-center gap-3 rounded-t-xl bg-white p-3 text-sm text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
        <p className="min-w-0 flex-1 truncate font-medium">{doc.filename}</p>
        <a href={url} target="_blank" rel="noreferrer" className="text-blue-500">New tab</a>
        <button onClick={onClose} className="rounded-lg border border-zinc-300 px-3 py-1 dark:border-zinc-700">
          Close
        </button>
      </div>
      <iframe src={url} title={doc.filename} className="w-full flex-1 rounded-b-xl bg-white" />
    </div>
  )
}
