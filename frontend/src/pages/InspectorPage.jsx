import { useState } from 'react'
import DocumentPicker from '../components/documents/DocumentPicker'

export default function InspectorPage() {
  const [question, setQuestion] = useState('')
  const [selected, setSelected] = useState([])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function run(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setData(null)
    try {
      const res = await fetch('/api/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question.trim(), document_ids: selected }),
      })
      if (!res.ok) throw new Error('Inspection failed.')
      setData(await res.json())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl p-4">
      <h1 className="text-xl font-semibold">Retrieval Inspector</h1>
      <p className="mb-3 text-sm text-zinc-500">See how each search stage ranks your document chunks.</p>
      <form onSubmit={run} className="mb-2 flex gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={1000}
          placeholder="Type a question"
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
        />
        <button disabled={loading || !question.trim()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50">
          {loading ? 'Searching...' : 'Inspect'}
        </button>
      </form>
      <DocumentPicker selected={selected} onChange={setSelected} />
      {error && <p className="text-sm text-red-500">{error}</p>}
      {data && (
        <>
          <p className="mb-3 text-xs text-zinc-500">Abstain if the best reranker score is below {data.threshold}.</p>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {data.stages.map((stage) => (
              <section key={stage.name}>
                <h2 className="mb-2 text-sm font-semibold">
                  {stage.name} <span className="font-normal text-zinc-500">({stage.ms} ms)</span>
                </h2>
                {stage.results.length === 0 && <p className="text-xs text-zinc-500">No results.</p>}
                {stage.results.map((r, i) => (
                  <details key={r.id} className="mb-2 rounded-lg border border-zinc-300 p-2 text-xs dark:border-zinc-700">
                    <summary className="cursor-pointer">
                      #{i + 1} {r.filename} - {r.location}
                      <span className="block text-blue-500">
                        score {r.score.toFixed(4)}
                        {r.fused_rank && ` (was #${r.fused_rank} in RRF)`}
                      </span>
                    </summary>
                    <p className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap">{r.text}</p>
                  </details>
                ))}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
