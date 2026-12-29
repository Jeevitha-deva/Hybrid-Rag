import SettingsPage from './pages/SettingsPage'
import ProfilePage from './pages/ProfilePage'
import EvaluationPage from './pages/EvaluationPage'
import InspectorPage from './pages/InspectorPage'
import ChatPage from './pages/ChatPage'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import DocumentsPage from './pages/DocumentsPage'
import AppLayout from './layouts/AppLayout'

function Placeholder({ title, text }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <h2 className="text-2xl font-semibold">{title}</h2>
      <p className="mt-2 text-zinc-500">{text}</p>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<ChatPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/inspector" element={<InspectorPage />} />
          <Route path="/evaluation" element={<EvaluationPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}





