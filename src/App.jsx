import { BrowserRouter, Route, Routes } from 'react-router-dom'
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
          <Route path="/" element={<Placeholder title="How can I help with your documents?" text="Chat is coming in Step 3." />} />
          <Route path="/documents" element={<Placeholder title="Documents" text="Coming in Step 2." />} />
          <Route path="/inspector" element={<Placeholder title="Retrieval Inspector" text="Coming soon." />} />
          <Route path="/evaluation" element={<Placeholder title="Evaluation" text="Coming soon." />} />
          <Route path="/settings" element={<Placeholder title="Settings" text="Coming soon." />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}