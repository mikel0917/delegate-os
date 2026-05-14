import { NavLink, Route, Routes } from 'react-router-dom'
import Castle from './pages/Castle'
import Approvals from './pages/Approvals'
import Playbook from './pages/Playbook'

const tabs = [
  { to: '/', label: 'Castle', end: true },
  { to: '/approvals', label: 'Approvals', end: false },
  { to: '/playbook', label: 'Playbook', end: false },
]

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 px-6 py-4">
        <div className="flex items-center gap-6">
          <h1 className="text-lg font-semibold tracking-tight">Delegate.OS</h1>
          <nav className="flex gap-1">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  `rounded px-3 py-1.5 text-sm ${
                    isActive
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`
                }
              >
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="p-6">
        <Routes>
          <Route path="/" element={<Castle />} />
          <Route path="/approvals" element={<Approvals />} />
          <Route path="/playbook" element={<Playbook />} />
        </Routes>
      </main>
    </div>
  )
}
