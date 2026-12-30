import { useEffect, useState } from 'react'
import { getAnomalies } from '../api'
import { EmptyState, LoadingSkeleton, StatusBadge } from '../components/ui'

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

  if (error) return <div className="banner error">{error}</div>
  if (!items) return <LoadingSkeleton />

  return (
    <div className="page-stack">
      <div className="table-card">
        {items.length === 0 ? (
          <EmptyState title="No unusual activity found" description="Call patterns and agent metrics look normal." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Who</th><th>When</th><th>Type</th><th>Details</th></tr>
              </thead>
              <tbody>
                {items.map((a, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 500 }}>{a.subject}</td>
                    <td>{a.when}</td>
                    <td><StatusBadge value="warn" label={a.type.replaceAll('_', ' ')} /></td>
                    <td>{a.message}</td>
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
