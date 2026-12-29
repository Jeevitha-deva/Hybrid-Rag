import { FileText, LogOut, MessageSquarePlus, ChartColumn, Search, Settings, Trash2, User } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import ChatHistory from './ChatHistory'

const workspace = [
  { to: '/', label: 'New Chat', Icon: MessageSquarePlus },
  { to: '/documents', label: 'Documents', Icon: FileText },
  { to: '/documents?view=trash', label: 'Trash', Icon: Trash2 },
]
const tools = [
  { to: '/inspector', label: 'Retrieval Inspector', Icon: Search },
  { to: '/evaluation', label: 'Evaluation & Monitoring', Icon: ChartColumn },
]
const other = [
  { to: '/settings', label: 'Settings', Icon: Settings },
  { to: '/profile', label: 'User Profile', Icon: User },
]

const item = 'flex items-center gap-3 rounded-lg px-3 py-1.5 text-sm transition-colors hover:bg-zinc-200 dark:hover:bg-zinc-800'

export default function Sidebar({ open, onNavigate }) {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const current = location.pathname + (location.search.includes('view=trash') ? '?view=trash' : '')

  const section = (title, links) => (
    <div>
      <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase text-zinc-500">{title}</p>
      {links.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} onClick={onNavigate}
          className={`${item} ${current === to ? 'bg-zinc-200 font-medium dark:bg-zinc-800' : ''}`}>
          <Icon size={18} />
          {label}
        </NavLink>
      ))}
    </div>
  )

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-20 flex w-64 flex-col overflow-y-auto border-r border-zinc-200 bg-zinc-50 p-3 transition-transform md:static dark:border-zinc-800 dark:bg-zinc-900 ${
        open ? 'translate-x-0' : '-translate-x-full md:hidden'
      }`}
    >
      <h1 className="px-3 py-1 text-lg font-semibold">Hybrid RAG</h1>
      {section('Workspace', workspace)}
      {section('AI Tools', tools)}
      {section('Other', other)}
      <p className="px-3 pt-3 text-xs font-semibold uppercase text-zinc-500">Chat History</p>
      <div className="flex min-h-36 flex-1 flex-col">
        <ChatHistory onNavigate={onNavigate} />
      </div>
      <div className="mt-2 flex items-center gap-2 border-t border-zinc-200 pt-3 text-sm dark:border-zinc-800">
        <User size={18} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{user.name}</p>
          <p className="truncate text-xs text-zinc-500">{user.email}</p>
        </div>
        <button onClick={signOut} title="Logout" aria-label="Logout"
          className="rounded-lg p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800">
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  )
}


