import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { askQuestion, getConversation, stopQuestion } from '../api/chat'
import { uploadDocument } from '../api/documents'
import DocumentPicker from '../components/documents/DocumentPicker'
import Feedback from '../components/chat/Feedback'
import EmojiButton from '../components/chat/EmojiButton'
import VoiceButton from '../components/chat/VoiceButton'
import SpeakButton from '../components/chat/SpeakButton'
import FaithButton from '../components/chat/FaithButton'

export default function ChatPage() {
  const location = useLocation()
  return <Chat key={location.key} />
}

function Chat() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [selected, setSelected] = useState([])
  const [general, setGeneral] = useState(true)
  const [params] = useSearchParams()
  const savedId = params.get('c')
  const navigate = useNavigate()
  const [conversationId, setConversationId] = useState(savedId)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [uploading, setUploading] = useState(false)
  const bottomRef = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (!savedId) return
    getConversation(savedId)
      .then((rows) =>
        setMessages(
          rows.flatMap((row) => [
            { role: 'user', text: row.question },
            { role: 'ai', text: row.answer, abstained: row.abstained, citations: row.citations },
          ]),
        ),
      )
      .catch((err) => setError(err.message))
  }, [savedId])

  useEffect(() => {
    function onDeleted(event) {
      if (event.detail === conversationId) navigate('/')
    }
    window.addEventListener('chat-deleted', onDeleted)
    return () => window.removeEventListener('chat-deleted', onDeleted)
  }, [conversationId, navigate])

  const requestRef = useRef(null)
  const beforeRef = useRef(null)
  const [copied, setCopied] = useState(null)

  async function run(question, regenerate) {
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    const previous = messages
    requestRef.current = requestId
    beforeRef.current = { previous, question, regenerate }
    setError('')
    setLoading(true)
    setMessages(regenerate ? previous.slice(0, -1) : [...previous, { role: 'user', text: question }])
    try {
      const data = await askQuestion(question, conversationId, general, selected, { regenerate, requestId })
      if (requestRef.current !== requestId || data.cancelled) return
      setConversationId(data.conversation_id)
      window.dispatchEvent(new Event('chats-changed'))
      setMessages((list) => [
        ...list,
        { role: 'ai', text: data.answer, abstained: data.abstained, citations: data.citations, logId: data.log_id, latency: data.latency_ms },
      ])
    } catch (err) {
      if (requestRef.current !== requestId) return
      setError(err.message)
      setMessages(previous)
      if (!regenerate) setInput(question)
    } finally {
      if (requestRef.current === requestId) setLoading(false)
    }
  }

  function send(event) {
    event.preventDefault()
    const question = input.trim()
    if (!question || loading) return
    setInput('')
    run(question, false)
  }

  function stop() {
    const id = requestRef.current
    requestRef.current = null
    stopQuestion(id).catch(() => {})
    const { previous, question, regenerate } = beforeRef.current
    setMessages(previous)
    if (!regenerate) setInput(question)
    setLoading(false)
  }

  function regenerate() {
    const last = [...messages].reverse().find((m) => m.role === 'user')
    if (last && !loading) run(last.text, true)
  }

  async function copy(text, index) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(index)
      setTimeout(() => setCopied(null), 1500)
    } catch {
      setError('Could not copy.')
    }
  }

  function chatText() {
    return messages
      .map((m) => {
        const sources = (m.citations || []).map((c) => `[${c.ref}] ${c.document_name} - ${c.location}`)
        return `${m.role === 'user' ? 'You' : 'Assistant'}: ${formatPoints(m.text)}${sources.length ? '\nSources: ' + sources.join('; ') : ''}`
      })
      .join('\n\n')
  }

  function exportTxt() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([chatText()], { type: 'text/plain;charset=utf-8' }))
    link.download = 'chat.txt'
    link.click()
    URL.revokeObjectURL(link.href)
  }

  function exportPdf() {
    const page = window.open('', '_blank')
    if (!page) return setError('Allow pop-ups to export PDF.')
    const pre = page.document.createElement('pre')
    pre.style.whiteSpace = 'pre-wrap'
    pre.style.fontFamily = 'sans-serif'
    pre.textContent = chatText()
    page.document.body.appendChild(pre)
    page.print()
  }

  async function attach(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setError('')
    setUploading(true)
    setNotice(`Processing ${file.name}...`)
    try {
      await uploadDocument(file)
      setNotice(`${file.name} is ready.`)
    } catch (err) {
      setNotice('')
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4">
      <div className="flex-1 space-y-4 py-6">
        {messages.length > 0 && (
          <div className="flex justify-end gap-3 text-xs text-blue-500">
            <button onClick={exportTxt}>Export TXT</button>
            <button onClick={exportPdf}>Export PDF</button>
          </div>
        )}
        {messages.length === 0 && (
          <div className="pt-24 text-center">
            <h1 className="text-2xl font-semibold">How can I help with your documents?</h1>
            <p className="mt-2 text-sm text-zinc-500">Ask a question about your uploaded files.</p>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="flex justify-end">
              <p className="max-w-[80%] whitespace-pre-wrap rounded-2xl bg-blue-600 px-4 py-2 text-white">
                {m.text}
              </p>
            </div>
          ) : (
            <div key={i} className="max-w-[90%]">
              <p
                className={`whitespace-pre-wrap rounded-2xl px-4 py-3 ${
                  m.abstained
                    ? 'border border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                    : 'bg-zinc-100 dark:bg-zinc-800'
                }`}
              >
                {formatPoints(m.text)}
              </p>
              {m.logId && <Feedback logId={m.logId} latency={m.latency} />}
              <div className="mt-1 flex gap-3 text-xs text-zinc-500">
                <SpeakButton key={m.text} text={m.text} />
                {m.citations?.length > 0 && (
                  <FaithButton key={`f${m.text}`} answer={m.text}
                    sources={m.citations.map((c) => c.text).filter(Boolean)} />
                )}
                <button onClick={() => copy(formatPoints(m.text), i)}>{copied === i ? 'Copied' : 'Copy'}</button>
                {i === messages.length - 1 && !loading && <button onClick={regenerate}>Regenerate</button>}
              </div>
              {m.citations?.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {m.citations.map((c) => (
                    <Source key={c.ref} source={c} />
                  ))}
                </ul>
              )}
            </div>
          ),
        )}
        {loading && <p className="animate-pulse text-sm text-zinc-500">Searching your documents...</p>}
        {loading && (
          <button onClick={stop} className="rounded-lg border border-zinc-300 px-3 py-1 text-sm dark:border-zinc-700">
            Stop
          </button>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="sticky bottom-0 bg-white pb-4 pt-2 dark:bg-zinc-950">
        {error && <p className="mb-2 text-sm text-red-500">{error}</p>}
        {notice && <p className="mb-2 text-sm text-zinc-500">{notice}</p>}
        <DocumentPicker selected={selected} onChange={setSelected} />
        <label className="mb-2 flex items-center gap-2 text-xs text-zinc-500">
          <input type="checkbox" checked={general} onChange={(e) => setGeneral(e.target.checked)} />
          Allow general answers when documents have no answer
        </label>
        <form onSubmit={send} className="relative flex items-center gap-2 rounded-2xl border border-zinc-300 p-2 dark:border-zinc-700">
          <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" onChange={attach} className="hidden" />
          <button
            type="button"
            onClick={() => fileRef.current.click()}
            disabled={uploading}
            className="rounded-lg px-3 py-2 text-sm hover:bg-zinc-200 disabled:opacity-50 dark:hover:bg-zinc-800"
          >
            Attach
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1000}
            placeholder="Ask about your documents"
            className="min-w-0 flex-1 bg-transparent px-2 outline-none"
          />
          <EmojiButton onPick={(x) => setInput((v) => (v + x).slice(0, 1000))} />
          <VoiceButton onError={setError} onText={(x) => setInput((v) => (v ? v + ' ' + x : x).slice(0, 1000))} />
          <button type="submit"
            disabled={loading || !input.trim()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  )
}



function Source({ source }) {
  const label = `[${source.ref}] ${source.document_name} - ${source.location}`
  const chip = 'inline-block rounded-full border border-zinc-300 px-3 py-1 text-xs dark:border-zinc-700'
  if (!source.text) return <li className={chip}>{label}</li>
  return (
    <li className="max-w-full has-[details[open]]:w-full">
      <details>
        <summary className={`${chip} cursor-pointer hover:border-blue-500`}>{label}</summary>
        <p className="mt-2 max-h-60 overflow-y-auto whitespace-pre-wrap rounded-lg border-l-4 border-blue-500 bg-zinc-100 p-3 text-sm dark:bg-zinc-800">
          {source.text}
          {source.document_id && (
            <a className="mt-2 block text-blue-500" target="_blank" rel="noreferrer"
              href={`/api/documents/${source.document_id}/file${source.page ? '#page=' + source.page : ''}`}>
              Open original
            </a>
          )}
        </p>
      </details>
    </li>
  )
}

function formatPoints(text) {
  return text.replace(/([.:]) - /g, '$1\n- ')
}











