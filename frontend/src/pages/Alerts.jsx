import { useEffect, useState } from 'react'
import { getAlerts, evaluateAlerts, acknowledgeAlert } from '../api'
import { EmptyState, LoadingSkeleton, StatusBadge } from '../components/ui'

const FILTERS = [
  { id: '', label: 'Active' },
  { id: 'OPEN', label: 'Open' },
  { id: 'ACKNOWLEDGED', label: 'Acknowledged' },
  { id: 'RESOLVED', label: 'Resolved' },
]

export default function Alerts({ token, onLogout, onChanged }) {
  const [status, setStatus] = useState('')
  const [alerts, setAlerts] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const [reload, setReload] = useState(0)

  function handleError(err) {
    if (err.message === 'UNAUTHORIZED') onLogout()
    else setError(err.message)
  }

  useEffect(() => {
    let ignore = false
    getAlerts(token, status)
      .then((data) => {
        if (ignore) return
        setAlerts(data)
        setError('')
      })
      .catch((err) => { if (!ignore) handleError(err) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, status, reload])

  async function handleAcknowledge(alert) {
    try {
      await acknowledgeAlert(token, alert.id)
      setReload((n) => n + 1)
      onChanged()
    } catch (err) {
      handleError(err)
    }
  }

  async function handleCheck() {
    setChecking(true)
    setMessage('')
    try {
      const r = await evaluateAlerts(token)
      setMessage(`Check finished: ${r.created} new, ${r.updated} updated, ${r.resolved} resolved.`)
      setReload((n) => n + 1)
      onChanged()
    } catch (err) {
      handleError(err)
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="toolbar">
        <div className="pills">
          {FILTERS.map((f) => (
            <button key={f.id} type="button"
              className={status === f.id ? 'pill-tab active' : 'pill-tab'}
              onClick={() => setStatus(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        <span className="spacer" />
        <button type="button" onClick={handleCheck} disabled={checking}>
          {checking ? 'Checking...' : 'Run check now'}
        </button>
      </div>

      <p className="muted">
        Alerts are checked automatically every 5 minutes. An alert closes by itself when the problem goes away.
      </p>

      {message && <div className="banner success">{message}</div>}
      {error && <div className="banner error">{error}</div>}

      {loading && alerts.length === 0 ? (
        <LoadingSkeleton />
      ) : alerts.length === 0 ? (
        <div className="card">
          <EmptyState title="No alerts here" description="Everything looks fine for the selected status." />
        </div>
      ) : (
        alerts.map((a) => (
          <div key={a.id} className={`alert-card ${a.severity}`}>
            <div className="alert-top">
              <StatusBadge value={a.severity} />
              <StatusBadge value={a.type} />
              <strong>{a.title}</strong>
              <span className="spacer" />
              <span className="small-muted">{new Date(a.createdAt).toLocaleString()}</span>
            </div>
            <p className="muted">{a.message}</p>
            <div className="alert-bottom">
              <StatusBadge value={a.status} />
              {a.status === 'RESOLVED' && a.resolvedAt && (
                <span className="small-muted">Resolved {new Date(a.resolvedAt).toLocaleString()}</span>
              )}
              {a.status === 'OPEN' && (
                <button type="button" className="small secondary" onClick={() => handleAcknowledge(a)}>
                  Acknowledge
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  )
}
