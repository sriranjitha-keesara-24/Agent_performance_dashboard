import { useEffect, useState } from 'react'
import { getStaffing } from '../api'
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

    if (error) return <p className="error">{error}</p>
    if (!slots) return <p className="muted">Loading...</p>

    const rows = slots.filter((s) => s.day === day)

    return (
        <div>
            <div className="filters">
                <select value={day} onChange={(e) => setDay(e.target.value)}>
                    {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
            </div>

            <ShiftTimeline token={token} onLogout={onLogout} day={day}
                onChanged={() => setVersion((v) => v + 1)} />

            <p className="muted">Based on the last 28 days.</p>

            {rows.length === 0 ? (
                <p className="muted">No calls on this day.</p>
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
                                    <td>{s.hour}:00</td>
                                    <td>{s.avgCalls}</td>
                                    <td>{s.requiredAgents}</td>
                                    <td>{s.activeAgents}</td>
                                    <td className={s.status === 'OK' ? 'success' : 'error'}>
                                        {s.status.replace('_', ' ')}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}