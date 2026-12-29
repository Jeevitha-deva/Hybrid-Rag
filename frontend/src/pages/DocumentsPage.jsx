import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { deleteDocument, listDocuments, uploadDocument, renameDocument } from '../api/documents'
import ConfirmDialog from '../components/documents/ConfirmDialog'
import DocumentPreview from '../components/documents/DocumentPreview'
import TrashList from '../components/documents/TrashList'

const fileType = (name) => name.split('.').pop().toUpperCase()
const localTime = (utc) => new Date(`${utc.replace(' ', 'T')}Z`).toLocaleString('en-IN')

export default function DocumentsPage() {
  const [documents, setDocuments] = useState(null)
  const [error, setError] = useState('')
  const [processing, setProcessing] = useState('')
  const [target, setTarget] = useState(null)
  const [preview, setPreview] = useState(null)
  const [params, setParams] = useSearchParams()
  const showTrash = params.get('view') === 'trash'
  const setShowTrash = (value) => setParams(value ? { view: 'trash' } : {})
  const [search, setSearch] = useState('')
  const [type, setType] = useState('ALL')
  const [dragging, setDragging] = useState(false)

  async function load() {
    try {
      setDocuments(await listDocuments())
    } catch (e) {
      setError(e.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handleUpload(event) {
    const files = [...event.target.files]
    event.target.value = ''
    setError('')
    const failed = []
    for (const file of files) {
      setProcessing(file.name)
      try {
        await uploadDocument(file)
      } catch (e) {
        failed.push(`${file.name}: ${e.message}`)
      }
    }
    setProcessing('')
    setError(failed.join(' | '))
    await load()
  }

  async function handleRename(doc) {
    const name = window.prompt('New file name', doc.filename.replace(/\.[^.]+$/, ''))
    if (!name?.trim()) return
    setError('')
    try {
      await renameDocument(doc.id, name.trim())
    } catch (e) {
      setError(e.message)
    }
    await load()
  }

  function dropFiles(event) {
    event.preventDefault()
    setDragging(false)
    if (!processing && !showTrash) {
      handleUpload({ target: { files: event.dataTransfer.files, value: '' } })
    }
  }

  async function handleDelete() {
    const { id } = target
    setTarget(null)
    setError('')
    try {
      await deleteDocument(id)
    } catch (e) {
      setError(e.message)
    }
    await load()
  }

  return (
    <div
      className={`mx-auto min-h-full max-w-3xl rounded-xl border-2 border-dashed ${dragging ? 'border-blue-500' : 'border-transparent'}`}
      onDragOver={(e) => { e.preventDefault(); if (!showTrash) setDragging(true) }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false) }}
      onDrop={dropFiles}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">{showTrash ? 'Trash' : 'Documents'}</h2>
        <button onClick={() => setShowTrash(!showTrash)} className="ml-auto rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700">
          {showTrash ? 'Back' : 'Trash'}
        </button>
        <label className={`rounded-lg bg-blue-600 px-4 py-2 text-sm text-white ${processing ? 'opacity-50' : 'cursor-pointer hover:bg-blue-700'}`}>
          Upload
          <input type="file" multiple accept=".pdf,.docx,.txt" className="hidden" disabled={Boolean(processing)} onChange={handleUpload} />
        </label>
      </div>

      {processing && (
        <p className="mt-4 animate-pulse break-words text-sm text-blue-500">Processing {processing}...</p>
      )}
      {error && (
        <p className="mt-4 break-words rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{error}</p>
      )}

      {documents === null && !error && <p className="mt-6 text-zinc-500">Loading...</p>}
      {!showTrash && documents?.length === 0 && (
        <p className="mt-6 text-zinc-500">No documents yet. Upload a PDF, DOCX or TXT file.</p>
      )}

      {!showTrash && (
        <div className="mt-4">
          <div className="flex flex-wrap gap-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search documents"
              className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700" />
            <select value={type} onChange={(e) => setType(e.target.value)}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950">
              {['ALL', 'PDF', 'DOCX', 'TXT'].map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
          <p className="mt-2 text-xs text-zinc-500">You can also drag and drop files here.</p>
        </div>
      )}

      {showTrash && <TrashList onChange={load} />}

      <ul className={showTrash ? 'hidden' : 'mt-6 space-y-2'}>
        {documents?.filter((d) => d.filename.toLowerCase().includes(search.toLowerCase()) && (type === 'ALL' || fileType(d.filename) === type)).map((doc) => (
          <li key={doc.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <span className="rounded bg-zinc-200 px-2 py-1 text-xs font-medium dark:bg-zinc-800">{fileType(doc.filename)}</span>
            <div className="min-w-[12rem] flex-1">
              <p className="truncate font-medium" title={doc.filename}>{doc.filename}</p>
              <p className="text-xs text-zinc-500">
                <span className="text-green-600">Ready</span> - {doc.chunks} chunks - {localTime(doc.uploaded_at)}
              </p>
            </div>
            {fileType(doc.filename) !== 'DOCX' && (
              <button onClick={() => setPreview(doc)} className="rounded-lg px-3 py-1 text-sm text-blue-500 hover:bg-blue-500/10">
                Preview
              </button>
            )}
            <a href={`/api/documents/${doc.id}/file?download=true`} className="rounded-lg px-3 py-1 text-sm text-blue-500 hover:bg-blue-500/10">
              Download
            </a>
            <button onClick={() => handleRename(doc)} className="rounded-lg px-3 py-1 text-sm text-blue-500 hover:bg-blue-500/10">
              Rename
            </button>
            <button onClick={() => setTarget(doc)} className="rounded-lg px-3 py-1 text-sm text-red-500 hover:bg-red-500/10">
              Delete
            </button>
          </li>
        ))}
      </ul>

      {preview && <DocumentPreview doc={preview} onClose={() => setPreview(null)} />}

      {target && (
        <ConfirmDialog
          message={`Move "${target.filename}" to Trash? You can restore it later.`}
          onConfirm={handleDelete}
          onCancel={() => setTarget(null)}
        />
      )}
    </div>
  )
}






