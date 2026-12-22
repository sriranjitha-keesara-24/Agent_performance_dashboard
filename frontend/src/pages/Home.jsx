import { useEffect, useState } from 'react'
import { getMe } from '../api'
import Agents from './Agents'
import Queues from './Queues'

export default function Home({ token, onLogout }) {
  const [email, setEmail] = useState('')
  const [tab, setTab] = useState('agents')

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
        <button className={tab === 'agents' ? 'tab active' : 'tab'}
          onClick={() => setTab('agents')}>Agents</button>
        <button className={tab === 'queues' ? 'tab active' : 'tab'}
          onClick={() => setTab('queues')}>Queues</button>
      </div>

      {tab === 'agents'
        ? <Agents token={token} onLogout={onLogout} />
        : <Queues token={token} onLogout={onLogout} />}
    </div>
  )
}