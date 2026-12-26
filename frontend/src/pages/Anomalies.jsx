import { useEffect, useState } from 'react'
import { getAnomalies } from '../api'

export default function Anomalies({ token, onLogout }) {
    const [items, setItems] = useState(null)
    const [error, setError] = useState('')

    useEffect(() => {
        getAnomalies(token)
            .then(setItems)
            .catch((err) => {
                if (err.message === 'UNAUTHORIZED') onLogout()
                else setError(err.message)
            })
    }, [token, onLogout])

    if (error) return <p className="error">{error}</p>
    if (!items) return <p className="muted">Checking...</p>
    if (items.length === 0) return <p className="muted">No unusual activity found.</p>

    return (
        <div className="table-wrap">
            <table>
                <thead>
                    <tr><th>Who</th><th>When</th><th>Type</th><th>Details</th></tr>
                </thead>
                <tbody>
                    {items.map((a, i) => (
                        <tr key={i}>
                            <td>{a.subject}</td>
                            <td>{a.when}</td>
                            <td><span className="badge">{a.type.replaceAll('_', ' ')}</span></td>
                            <td>{a.message}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}