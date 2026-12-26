import { useEffect, useState } from 'react'
import { getAuditLogs, getStatusHistory, getAllAgents, changeAgentStatus } from '../api'

// Add any other values that exist in your AgentStatus.java
const STATUSES = ['AVAILABLE', 'OFFLINE']

const when = (value) => new Date(value).toLocaleString()

const ACTIONS = {
  'POST /api/agents': 'Added an agent',
  'PUT /api/agents/{id}': 'Edited an agent',
  'DELETE /api/agents/{id}': 'Removed an agent',
  'PUT /api/agents/{id}/status': 'Changed agent status',
  'POST /api/queues': 'Added a queue',
  'PUT /api/queues/{id}': 'Edited a queue',
  'DELETE /api/queues/{id}': 'Removed a queue',
  'PUT /api/queues/{id}/agents': 'Changed queue agents',
  'PUT /api/queues/{id}/activate': 'Reactivated a queue',
  'POST /api/calls/upload': 'Uploaded a call file',
  'POST /api/alerts/evaluate': 'Ran alert checks',
  'PUT /api/alerts/{id}/acknowledge': 'Acknowledged an alert',
  'POST /api/improvement/plans': 'Created an improvement plan',
  'PUT /api/improvement/plans/{id}/complete': 'Completed an improvement plan',
  'PUT /api/improvement/plans/{id}/cancel': 'Cancelled an improvement plan',
  'POST /api/shifts': 'Added a shift',
  'DELETE /api/shifts/{id}': 'Removed a shift',
}

// Turns "PUT /api/agents/10/status" into "Changed agent status"
const describe = (log) => {
  const key = `${log.action} ${log.path.replace(/\/\d+/g, '/{id}')}`
  return ACTIONS[key] ?? key
}

function Table({ heads, rows }) {
  if (rows.length === 0) return <p className="muted">No records.</p>
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>{heads.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Activity({ token, onLogout }) {
  const [logs, setLogs] = useState([])
  const [logError, setLogError] = useState('')
  const [agents, setAgents] = useState([])
  const [agentId, setAgentId] = useState('')
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    getAuditLogs(token)
      .then(setLogs)
      .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setLogError(err.message)))
    getAllAgents(token)
      .then((page) => setAgents(page.content))
      .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message)))
  }, [token, onLogout, version])

  useEffect(() => {
    let ignore = false
    setHistory([])
    if (agentId) {
      getStatusHistory(token, agentId)
        .then((data) => { if (!ignore) setHistory(data) })
        .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message)))
    }
    return () => { ignore = true }
  }, [token, agentId, version, onLogout])

  const current = agents.find((a) => String(a.id) === agentId)?.status

  async function change(status) {
    setError('')
    try {
      await changeAgentStatus(token, agentId, status)
      setVersion((v) => v + 1)
    } catch (err) {
      if (err.message === 'UNAUTHORIZED') onLogout()
      else setError(err.message)
    }
  }

  return (
    <div>
      <div className="chart-card">
        <h3>Agent status</h3>
        <div className="filters">
          <select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
            <option value="">Choose agent</option>
            {agents.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}
          </select>
          {agentId && STATUSES.map((s) => (
            <button key={s} className="small" disabled={s === current}
              onClick={() => change(s)}>
              Set {s}
            </button>
          ))}
        </div>
        {agentId && <p>Current status: <span className="badge">{current}</span></p>}
        {error && <p className="error">{error}</p>}
        {agentId && (
          <Table heads={['From', 'To', 'Changed at']}
            rows={history.map((h) => [h.oldStatus, h.newStatus, when(h.changedAt)])} />
        )}
      </div>

      <div className="chart-card">
        <h3>Audit logs (admin only)</h3>
        {logError ? <p className="error">{logError}</p> : (
          <Table heads={['User', 'What they did', 'Time']}
            rows={logs.map((l) => [l.username, describe(l), when(l.createdAt)])} />
        )}
      </div>
    </div>
  )
}