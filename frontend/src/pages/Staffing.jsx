import { useEffect, useState } from 'react'
import { getStaffing } from '../api'
import { EmptyState, LoadingSkeleton, StatusBadge } from '../components/ui'
import { formatLabel } from '../utils/labels'
import ShiftTimeline from './ShiftTimeline'

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']

export default function Staffing({ token, onLogout }) {
  const [slots, setSlots] = useState(null)
  const [day, setDay] = useState('MONDAY')
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    getStaffing(token)
      .then(setSlots)
      .catch((err) => {
        if (err.message === 'UNAUTHORIZED') onLogout()
        else setError(err.message)
      })
  }, [token, onLogout, version])

  if (error) return <div className="banner error">{error}</div>
  if (!slots) return <LoadingSkeleton />

  const rows = slots.filter((s) => s.day === day)

  return (
    <div className="page-stack">
      <div className="filters-card">
        <label className="label-text" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          Day of week
          <select value={day} onChange={(e) => setDay(e.target.value)}>
            {DAYS.map((d) => <option key={d} value={d}>{formatLabel(d)}</option>)}
          </select>
        </label>
        <span className="small-muted">Recommendations based on the last 28 days.</span>
      </div>

      <ShiftTimeline token={token} onLogout={onLogout} day={day}
        onChanged={() => setVersion((v) => v + 1)} />

      <div className="table-card">
        <div style={{ padding: '16px 20px 12px' }}>
          <h3>Hourly staffing coverage</h3>
        </div>
        {rows.length === 0 ? (
          <EmptyState title="No calls on this day" description="No historical call volume was recorded for this weekday." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Hour</th>
                  <th>Avg calls</th>
                  <th>Agents needed</th>
                  <th>Scheduled (not on break)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.hour}>
                    <td style={{ fontWeight: 500 }}>{s.hour}:00</td>
                    <td>{s.avgCalls}</td>
                    <td>{s.requiredAgents}</td>
                    <td>{s.activeAgents}</td>
                    <td><StatusBadge value={s.status} /></td>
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
