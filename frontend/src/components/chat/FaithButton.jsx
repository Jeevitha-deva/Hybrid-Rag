import { useState } from 'react'

export default function FaithButton({ answer, sources }) {
  const [text, setText] = useState('Check faithfulness')
  const [busy, setBusy] = useState(false)

  async function check() {
    setBusy(true)
    setText('Checking...')
    try {
      const res = await fetch('/api/metrics/faithfulness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer, sources }),
      })
      if (!res.ok) throw new Error()
      const r = await res.json()
      const extra = r.unsupported.length ? `. Not in sources: ${r.unsupported.join('; ')}` : ''
      setText(`Faithfulness (AI judged): ${r.supported}/${r.total} claims${extra}`)
    } catch {
      setText('Check failed, try again')
    } finally {
      setBusy(false)
    }
  }

  return <button onClick={check} disabled={busy} className="text-left">{text}</button>
}
