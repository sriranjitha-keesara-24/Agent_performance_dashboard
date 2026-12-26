import { useEffect, useState } from 'react'
import { getAlerts, evaluateAlerts, acknowledgeAlert } from '../api'

const FILTERS = [
    { id: '', label: 'Active' },
    { id: 'OPEN', label: 'Open' },
    { id: 'ACKNOWLEDGED', label: 'Acknowledged' },
    { id: 'RESOLVED', label: 'Resolved' },
]

const TYPE_LABELS = {
    HIGH_MISSED_RATE: 'Missed calls',
    INCREASED_HANDLE_TIME: 'Handle time',
    LOW_SATISFACTION: 'Satisfaction',
    QUEUE_OVERLOAD: 'Queue overload',
    LOW_AVAILABILITY: 'Availability',
}

export default function Alerts({ token, onLogout, onChanged }) {
    const [status, setStatus] = useState('')
    const [alerts, setAlerts] = useState([])
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')
    const [checking, setChecking] = useState(false)
    const [reload, setReload] = useState(0)

    function handleError(err) {
        if (err.message === 'UNAUTHORIZED') onLogout()
        else setError(err.message)
    }

    useEffect(() => {
        getAlerts(token, status)
            .then((data) => {
                setAlerts(data)
                setError('')
            })
            .catch(handleError)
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
        <div>
            <div className="toolbar">
                <div className="pills">
                    {FILTERS.map((f) => (
                        <button key={f.id} className={status === f.id ? 'tab active' : 'tab'}
                            onClick={() => setStatus(f.id)}>{f.label}</button>
                    ))}
                </div>
                <span style={{ flex: 1 }} />
                <button onClick={handleCheck} disabled={checking}>
                    {checking ? 'Checking...' : 'Run check now'}
                </button>
            </div>

            <p className="muted">
                Alerts are checked automatically every 5 minutes. An alert closes by itself
                when the problem goes away.
            </p>

            {message && <p className="success">{message}</p>}
            {error && <p className="error">{error}</p>}

            {alerts.length === 0 && (
                <div className="chart-card"><p className="muted">No alerts here. Everything looks fine.</p></div>
            )}

            {alerts.map((a) => (
                <div key={a.id} className={`alert-item ${a.severity}`}>
                    <div className="alert-top">
                        <span className={`sev ${a.severity}`}>{a.severity}</span>
                        <span className="badge">{TYPE_LABELS[a.type] || a.type}</span>
                        <strong>{a.title}</strong>
                        <span style={{ flex: 1 }} />
                        <span className="muted">{new Date(a.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="alert-message">{a.message}</p>
                    <div className="alert-bottom">
                        <span className={`status ${a.status}`}>{a.status}</span>
                        {a.status === 'RESOLVED' && a.resolvedAt && (
                            <span className="muted">Resolved {new Date(a.resolvedAt).toLocaleString()}</span>
                        )}
                        {a.status === 'OPEN' && (
                            <button className="small" onClick={() => handleAcknowledge(a)}>Acknowledge</button>
                        )}
                    </div>
                </div>
            ))}
        </div>
    )
}