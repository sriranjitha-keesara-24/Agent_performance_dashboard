import { useEffect, useState } from 'react'
import { getCalls, getAlerts } from '../api'
import { EmptyState, LoadingSkeleton, StatusBadge } from '../components/ui'

const ALL_CALLS = { agentId: '', queueId: '', status: '', from: '', to: '' }

export default function RecentActivity({ token, onLogout }) {
  const [calls, setCalls] = useState([])
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    Promise.all([
      getCalls(token, ALL_CALLS, 0),
      getAlerts(token, ''),
    ])
      .then(([callData, alertData]) => {
        if (ignore) return
        setCalls(callData.content.slice(0, 6))
        setAlerts(alertData.slice(0, 5))
        setError('')
      })
      .catch((err) => {
        if (ignore) return
        if (err.message === 'UNAUTHORIZED') onLogout()
        else setError(err.message)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [token, onLogout])

  return (
    <>
      {error && <div className="banner error">{error}</div>}
      <div className="split-grid">
        <div className="table-card">
          <div style={{ padding: '20px 20px 12px' }}>
            <h3>Recent calls</h3>
          </div>
          {loading ? (
            <div style={{ padding: '0 20px 20px' }}><LoadingSkeleton /></div>
          ) : calls.length === 0 ? (
            <EmptyState title="No recent calls" description="Calls will appear here once logged or uploaded." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Time</th><th>Agent</th><th>Queue</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {calls.map((c) => (
                    <tr key={c.id}>
                      <td>{new Date(c.callStart).toLocaleString()}</td>
                      <td>{c.agentName || '-'}</td>
                      <td>{c.queueName}</td>
                      <td><StatusBadge value={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Active alerts</h3>
          </div>
          {loading ? (
            <LoadingSkeleton />
          ) : alerts.length === 0 ? (
            <EmptyState title="No active alerts" description="All monitored metrics are within thresholds." />
          ) : (
            <div>
              {alerts.map((a) => (
                <div key={a.id} className="feed-item">
                  <StatusBadge value={a.severity} />
                  <span style={{ fontSize: '13.5px', fontWeight: 500 }}>{a.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
