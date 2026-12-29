import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: '＋ New Chat' },
  { to: '/documents', label: 'Documents' },
  { to: '/inspector', label: 'Retrieval Inspector' },
  { to: '/evaluation', label: 'Evaluation' },
  { to: '/settings', label: 'Settings' },
]

export default function Sidebar({ open, onNavigate, theme, onToggleTheme }) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-20 flex w-64 flex-col gap-1 border-r border-zinc-200 bg-zinc-50 p-3 transition-transform md:static dark:border-zinc-800 dark:bg-zinc-900 ${
        open ? 'translate-x-0' : '-translate-x-full md:hidden'
      }`}
    >
      <h1 className="px-3 py-2 text-lg font-semibold">◆ Hybrid RAG</h1>
      {links.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `rounded-lg px-3 py-2 text-sm hover:bg-zinc-200 dark:hover:bg-zinc-800 ${
              isActive ? 'bg-zinc-200 font-medium dark:bg-zinc-800' : ''
            }`
          }
        >
          {link.label}
        </NavLink>
      ))}
      <p className="mt-4 px-3 text-xs text-zinc-500">
        Chat history: coming soon
      </p>
      <button
        onClick={onToggleTheme}
        className="mt-auto rounded-lg px-3 py-2 text-left text-sm hover:bg-zinc-200 dark:hover:bg-zinc-800"
      >
        {theme === 'dark' ? '☀ Light theme' : '☾ Dark theme'}
      </button>
    </aside>
  )
}