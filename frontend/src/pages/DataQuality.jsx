import { useEffect, useState } from 'react'
import { getDataQuality } from '../api'
import { LoadingSkeleton, StatusBadge } from '../components/ui'

export default function DataQuality({ token, onLogout }) {
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getDataQuality(token)
      .then(setReport)
      .catch((err) => {
        if (err.message === 'UNAUTHORIZED') onLogout()
        else setError(err.message)
      })
  }, [token, onLogout])

  if (error) return <div className="banner error">{error}</div>
  if (!report) return <LoadingSkeleton />

  return (
    <div className="page-stack">
      <div className="table-card">
        <div style={{ padding: '16px 20px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>Data integrity checks</h3>
          <span className="small-muted">Records checked: {report.totalRecords}</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Check</th><th>Issues</th><th>% of records</th><th>Status</th></tr>
            </thead>
            <tbody>
              {report.checks.map((c) => (
                <tr key={c.name}>
                  <td style={{ fontWeight: 500 }}>{c.name}</td>
                  <td className={c.issues === 0 ? 'success-text' : 'error-text'}>{c.issues}</td>
                  <td>{c.percent}%</td>
                  <td><StatusBadge value={c.issues === 0 ? 'ok' : 'bad'} label={c.issues === 0 ? 'Passed' : 'Needs Review'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
