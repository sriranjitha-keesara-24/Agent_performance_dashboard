import { useEffect, useState } from 'react'
import { getAuditLogs, getStatusHistory, getAllAgents, changeAgentStatus } from '../api'
import { EmptyState, LoadingSkeleton, StatusBadge } from '../components/ui'
import { formatLabel } from '../utils/labels'

const STATUSES = ['AVAILABLE', 'ON_CALL', 'BREAK', 'OFFLINE']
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

const describe = (log) => {
  const key = `${log.action} ${log.path.replace(/\/\d+/g, '/{id}')}`
  return ACTIONS[key] ?? key
}

export default function Activity({ token, onLogout }) {
  const [logs, setLogs] = useState([])
  const [logsLoading, setLogsLoading] = useState(true)
  const [logError, setLogError] = useState('')
  const [agents, setAgents] = useState([])
  const [agentId, setAgentId] = useState('')
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    getAuditLogs(token)
      .then((data) => { setLogs(data); setLogError('') })
      .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setLogError(err.message)))
      .finally(() => setLogsLoading(false))
    getAllAgents(token)
      .then((page) => setAgents(page.content))
      .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message)))
  }, [token, onLogout, version])

  useEffect(() => {
    let ignore = false
    if (!agentId) return undefined
    getStatusHistory(token, agentId)
      .then((data) => { if (!ignore) setHistory(data) })
      .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message)))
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
    <div className="page-stack">
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="card-header" style={{ marginBottom: 0 }}>
          <h3>Agent status</h3>
          {agentId && current && <StatusBadge value={current} />}
        </div>

        <div className="filters">
          <select value={agentId} onChange={(e) => { setAgentId(e.target.value); setHistory([]) }} style={{ minWidth: '220px' }}>
            <option value="">Choose agent</option>
            {agents.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}
          </select>
          {agentId && STATUSES.map((s) => (
            <button key={s} type="button" className="small secondary" disabled={s === current}
              onClick={() => change(s)}>
              Set {formatLabel(s)}
            </button>
          ))}
        </div>

        {error && <div className="banner error">{error}</div>}

        {agentId && (
          history.length === 0 ? (
            <EmptyState title="No status history" description="Status changes for this agent will appear here." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>From</th><th>To</th><th>Changed at</th></tr>
                </thead>
                <tbody>
                  {history.map((h, i) => (
                    <tr key={i}>
                      <td><StatusBadge value={h.oldStatus} /></td>
                      <td><StatusBadge value={h.newStatus} /></td>
                      <td>{when(h.changedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      <div className="table-card">
        <div style={{ padding: '16px 20px 12px' }}>
          <h3>Audit logs (admin only)</h3>
        </div>
        {logError ? (
          <div style={{ padding: '0 20px 20px' }}><div className="banner error">{logError}</div></div>
        ) : logsLoading ? (
          <div style={{ padding: '0 20px 20px' }}><LoadingSkeleton /></div>
        ) : logs.length === 0 ? (
          <EmptyState title="No audit logs" description="Actions performed by users will appear here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>User</th><th>Action</th><th>Time</th></tr>
              </thead>
              <tbody>
                {logs.map((l, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 500 }}>{l.username}</td>
                    <td>{describe(l)}</td>
                    <td>{when(l.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
