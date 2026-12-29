import { useEffect, useState } from 'react'
import { listDocuments } from '../api/documents'
import Monitoring from '../components/chat/Monitoring'
import QueryLogs from '../components/chat/QueryLogs'
import { useAuth } from '../auth/useAuth'

const field = 'rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950'

function loadCases(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || localStorage.getItem('eval-cases')) || []
  } catch {
    return []
  }
}

export default function EvaluationPage() {
  const [documents, setDocuments] = useState([])
  const { user } = useAuth()
  const key = `eval-cases-${user.id}`
  const [cases, setCases] = useState(() => loadCases(key))
  const [question, setQuestion] = useState('')
  const [documentId, setDocumentId] = useState('')
  const [page, setPage] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    listDocuments()
      .then((data) => setDocuments(Array.isArray(data) ? data : data.documents))
      .catch((err) => setError(err.message))
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(cases))
      localStorage.removeItem('eval-cases')
    } catch {
      // storage is optional
    }
  }, [cases, key])

  const nameOf = (id) => {
    const d = documents.find((x) => x.id === id)
    return d ? d.filename || d.name : 'Deleted document'
  }

  function add(event) {
    event.preventDefault()
    setCases([...cases, { question: question.trim(), document_id: documentId, page: Number(page) }])
    setQuestion('')
    setPage('')
    setResult(null)
  }

  async function run() {
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cases }),
      })
      if (!res.ok) throw new Error('Evaluation failed.')
      setResult(await res.json())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-4">
      <Monitoring />
      <QueryLogs />
      <h1 className="text-xl font-semibold">Retrieval Evaluation</h1>
      <p className="mb-3 text-sm text-zinc-500">
        Add questions with the correct PDF page. A result counts as a hit if that page is in the top 5.
      </p>
      <form onSubmit={add} className="mb-3 flex flex-wrap gap-2">
        <input required value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Question" className={`${field} min-w-0 flex-1`} />
        <select required value={documentId} onChange={(e) => setDocumentId(e.target.value)} className={`${field} max-w-full`}>
          <option value="">Choose document</option>
          {documents.map((d) => (
            <option key={d.id} value={d.id}>{d.filename || d.name}</option>
          ))}
        </select>
        <input required type="number" min="1" value={page} onChange={(e) => setPage(e.target.value)} placeholder="Page" className={`${field} w-24`} />
        <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white">Add</button>
      </form>

      <ul className="mb-3 space-y-1 text-sm">
        {cases.map((c, i) => (
          <li key={i} className="flex gap-2">
            <span className="min-w-0 flex-1">{i + 1}. {c.question} ({nameOf(c.document_id)}, page {c.page})</span>
            <button onClick={() => { setCases(cases.filter((_, n) => n !== i)); setResult(null) }} className="text-red-500">Remove</button>
          </li>
        ))}
      </ul>
      {cases.length === 0 && <p className="mb-3 text-sm text-zinc-500">No test questions yet.</p>}

      <button onClick={run} disabled={loading || cases.length === 0} className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50">
        {loading ? 'Running...' : 'Run evaluation'}
      </button>
      {error && <p className="mt-2 text-sm text-red-500">{error}</p>}

      {result && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-300 dark:border-zinc-700">
                <th className="py-2">Method</th>
                <th>Recall@1</th>
                <th>Recall@3</th>
                <th>Recall@5</th>
                <th>nDCG@5</th>
                <th>MRR@5</th>
                <th>Avg time</th>
              </tr>
            </thead>
            <tbody>
              {result.methods.map((m) => (
                <tr key={m.name} className="border-b border-zinc-200 dark:border-zinc-800">
                  <td className="py-2">{m.name}</td>
                  <td>{(m.recall1 * 100).toFixed(0)}%</td>
                  <td>{(m.recall3 * 100).toFixed(0)}%</td>
                  <td>{(m.hit_rate * 100).toFixed(0)}%</td>
                  <td>{m.ndcg.toFixed(3)}</td>
                  <td>{m.mrr.toFixed(3)}</td>
                  <td>{m.avg_ms} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
          {[['MRR@5', 'mrr'], ['nDCG@5', 'ndcg'], ['Recall@1', 'recall1']].map(([title, key]) => (
            <div key={key} className="mt-4">
              <h3 className="mb-1 text-sm font-semibold">{title}</h3>
              {result.methods.map((m) => (
                <div key={m.name} className="mb-1 flex items-center gap-2 text-xs">
                  <span className="w-32 shrink-0">{m.name}</span>
                  <div className="h-3 flex-1 rounded bg-zinc-200 dark:bg-zinc-800">
                    <div className="h-3 rounded bg-blue-600" style={{ width: `${m[key] * 100}%` }} />
                  </div>
                  <span className="w-10 text-right">{m[key].toFixed(2)}</span>
                </div>
              ))}
            </div>
          ))}
          <h2 className="mt-4 mb-1 text-sm font-semibold">Rank of the correct page (- means not in top 5)</h2>
          {result.questions.map((q, i) => (
            <p key={i} className="text-xs">
              {i + 1}. {q.question}: {result.methods.map((m, n) => `${m.name} ${q.ranks[n] ? '#' + q.ranks[n] : '-'}`).join(' | ')}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}





