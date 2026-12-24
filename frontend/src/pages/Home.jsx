import { useEffect, useState } from 'react'
import { getMe } from '../api'
import Dashboard from './Dashboard'
import AgentPerformance from './AgentPerformance'
import Agents from './Agents'
import Queues from './Queues'
import CallLogs from './CallLogs'
import UploadCalls from './UploadCalls'

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'performance', label: 'Agent Performance' },
  { id: 'agents', label: 'Agents' },
  { id: 'queues', label: 'Queues' },
  { id: 'calls', label: 'Call Logs' },
  { id: 'upload', label: 'Upload CSV' },
]

export default function Home({ token, onLogout }) {
  const [email, setEmail] = useState('')
  const [tab, setTab] = useState('dashboard')

  useEffect(() => {
    getMe(token).then((data) => setEmail(data.email)).catch(onLogout)
  }, [token, onLogout])

  return (
    <div className="page">
      <header className="topbar">
        <strong>Agent Performance Analytics</strong>
        <span>{email}</span>
        <button className="small" onClick={onLogout}>Logout</button>
      </header>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'tab active' : 'tab'}
            onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>

      {tab === 'dashboard' && <Dashboard token={token} onLogout={onLogout} />}
      {tab === 'performance' && <AgentPerformance token={token} onLogout={onLogout} />}
      {tab === 'agents' && <Agents token={token} onLogout={onLogout} />}
      {tab === 'queues' && <Queues token={token} onLogout={onLogout} />}
      {tab === 'calls' && <CallLogs token={token} onLogout={onLogout} />}
      {tab === 'upload' && <UploadCalls token={token} onLogout={onLogout} />}
    </div>
  )
}