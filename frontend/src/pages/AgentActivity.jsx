import { useEffect, useState } from 'react'
import { getCalls, getAlerts } from '../api'

const ALL_CALLS = { agentId: '', queueId: '', status: '', from: '', to: '' }

export default function RecentActivity({ token, onLogout }) {
    const [calls, setCalls] = useState([])
    const [alerts, setAlerts] = useState([])
    const [error, setError] = useState('')

    useEffect(() => {
        const fail = (err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message))
        getCalls(token, ALL_CALLS, 0).then((data) => setCalls(data.content.slice(0, 6))).catch(fail)
        getAlerts(token, '').then((data) => setAlerts(data.slice(0, 5))).catch(fail)
    }, [token, onLogout])

    return (
        <>
            {error && <p className="error">{error}</p>}
            <div className="split">
                <div className="chart-card">
                    <h3>Recent calls</h3>
                    {calls.length === 0 ? <p className="muted">No calls to show.</p> : (
                        <div className="table-wrap">
                            <table>
                                <thead><tr><th>Time</th><th>Agent</th><th>Queue</th><th>Status</th></tr></thead>
                                <tbody>
                                    {calls.map((c) => (
                                        <tr key={c.id}>
                                            <td>{new Date(c.callStart).toLocaleString()}</td>
                                            <td>{c.agentName || '-'}</td>
                                            <td>{c.queueName}</td>
                                            <td><span className={`badge ${c.status}`}>{c.status}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
                <div className="chart-card">
                    <h3>Active alerts</h3>
                    {alerts.length === 0 && <p className="muted">No active alerts.</p>}
                    {alerts.map((a) => (
                        <div key={a.id} className="feed">
                            <span className={`sev ${a.severity}`}>{a.severity}</span>
                            <span>{a.title}</span>
                        </div>
                    ))}
                </div>
            </div>
        </>
    )
}
