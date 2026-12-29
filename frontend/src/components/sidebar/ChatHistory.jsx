import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { listConversations, deleteConversation, renameConversation } from '../../api/chat'
import ConfirmDialog from '../documents/ConfirmDialog'

export default function ChatHistory({ onNavigate }) {
  const [chats, setChats] = useState([])
  const [search, setSearch] = useState('')
  const [target, setTarget] = useState(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const location = useLocation()

  useEffect(() => {
    const refresh = () => setVersion((v) => v + 1)
    window.addEventListener('chats-changed', refresh)
    return () => window.removeEventListener('chats-changed', refresh)
  }, [])

  useEffect(() => {
    listConversations()
      .then((list) => {
        setChats(list)
        setError('')
      })
      .catch((err) => setError(err.message))
  }, [version, location.key])

  async function rename(chat) {
    const title = window.prompt('New chat name', chat.title)
    if (!title?.trim()) return
    try {
      await renameConversation(chat.id, title.trim().slice(0, 100))
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  async function confirmDelete() {
    const id = target.id
    setTarget(null)
    try {
      await deleteConversation(id)
      window.dispatchEvent(new CustomEvent('chat-deleted', { detail: id }))
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  const shown = chats.filter((c) => c.title.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="mt-4 flex min-h-0 flex-1 flex-col gap-2">
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search chats"
        className="rounded-lg border border-zinc-300 bg-transparent px-3 py-1 text-sm dark:border-zinc-700"
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
      {shown.length === 0 && !error && <p className="px-3 text-xs text-zinc-500">No chats found.</p>}
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {shown.map((c) => (
          <li key={c.id} className="flex items-center rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800">
            <Link to={`/?c=${c.id}`} onClick={onNavigate} className="min-w-0 flex-1 truncate px-3 py-2 text-sm">
              {c.title}
            </Link>
            <button onClick={() => rename(c)} className="px-1 text-xs text-zinc-500 hover:text-blue-500">
              edit
            </button>
            <button onClick={() => setTarget(c)} aria-label="Delete chat" className="px-2 text-zinc-500 hover:text-red-500">
              x
            </button>
          </li>
        ))}
      </ul>
      {target &&
        createPortal(
          <ConfirmDialog
            message={`Delete chat "${target.title}"?`}
            onConfirm={confirmDelete}
            onCancel={() => setTarget(null)}
          />,
          document.body,
        )}
    </div>
  )
}

