import { Fragment, useEffect, useState } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { getAgentPerformance } from '../api'
import { EmptyState, LoadingSkeleton, StatusBadge } from '../components/ui'

function toISO(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function lastDays(days) {
  const to = new Date()
  const from = new Date()
  from.setDate(to.getDate() - (days - 1))
  return { from: toISO(from), to: toISO(to) }
}

function formatDuration(seconds) {
  const total = Math.round(seconds || 0)
  const m = Math.floor(total / 60)
  const s = String(total % 60).padStart(2, '0')
  return `${m}:${s}`
}

const TREND_LABELS = {
  IMPROVED: '▲ Improved',
  DECLINED: '▼ Declined',
  STABLE: '● Stable',
  NO_COMPARISON: 'No comparison',
  NO_DATA: 'No data',
}

export default function AgentPerformance({ token, onLogout }) {
  const [range, setRange] = useState(lastDays(7))
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    getAgentPerformance(token, range.from, range.to)
      .then((data) => {
        if (ignore) return
        setAgents(data)
        setError('')
      })
      .catch((err) => {
        if (ignore) return
        if (err.message === 'UNAUTHORIZED') onLogout()
        else setError(err.message)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [token, range, onLogout])

  const setDate = (name) => (e) => setRange({ ...range, [name]: e.target.value })

  const chartData = agents
    .filter((a) => a.score !== null)
    .map((a) => ({
      name: a.fullName,
      Current: a.score,
      Previous: a.previousScore,
    }))

  return (
    <div className="page-stack">
      <div className="filters-card">
        <input type="date" value={range.from} onChange={setDate('from')} title="From date" />
        <input type="date" value={range.to} onChange={setDate('to')} title="To date" />
        <button type="button" className="secondary" onClick={() => setRange(lastDays(7))}>Last 7 days</button>
        <button type="button" className="secondary" onClick={() => setRange(lastDays(30))}>Last 30 days</button>
      </div>

      <p className="muted">
        Score out of 100: 40 points first call resolution, 25 points handle time,
        15 points customer wait, 20 points customer satisfaction (scaled to 100 if no ratings exist).
        Each agent is compared with the team average and with the previous period of the same length.
      </p>

      {error && <div className="banner error">{error}</div>}

      {loading && agents.length === 0 ? (
        <LoadingSkeleton variant="chart" />
      ) : chartData.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3>Score comparison</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Previous" name="Previous period" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Current" name="Selected period" fill="#4F46E5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {loading && agents.length === 0 ? (
        <LoadingSkeleton />
      ) : (
        <div className="table-card">
          {agents.length === 0 ? (
            <EmptyState title="No agents found" description="No performance data is available for this date range." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Rank</th><th>Agent</th><th>Calls handled</th><th>Missed</th>
                    <th>Avg handle time</th><th>Avg wait</th><th>FCR</th>
                    <th>Score</th><th>Trend</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map((a) => (
                    <Fragment key={a.agentId}>
                      <tr>
                        <td>{a.rank ?? '-'}</td>
                        <td>
                          <span style={{ fontWeight: 500 }}>{a.fullName}</span>{' '}
                          <span className="small-muted">({a.employeeCode})</span>
                        </td>
                        <td>{a.callsHandled}</td>
                        <td>{a.missedCalls}</td>
                        <td>{a.callsHandled === 0 ? '-' : formatDuration(a.avgHandleTimeSeconds)}</td>
                        <td>{a.callsHandled === 0 ? '-' : `${Math.round(a.avgWaitSeconds)}s`}</td>
                        <td>{a.firstCallResolutionRate === null ? '-' : `${a.firstCallResolutionRate}%`}</td>
                        <td>
                          {a.score === null ? '-' : (
                            <div className="score">
                              <strong>{a.score}</strong>
                              <div className="score-bar">
                                <div style={{ width: `${a.score}%` }} />
                              </div>
                            </div>
                          )}
                        </td>
                        <td>
                          <StatusBadge value={a.trend} label={TREND_LABELS[a.trend]} />
                          {a.scoreChange !== null && (
                            <span className="small-muted"> {a.scoreChange > 0 ? '+' : ''}{a.scoreChange}</span>
                          )}
                        </td>
                      </tr>
                      <tr className="insight-row">
                        <td />
                        <td colSpan="8">{a.insight}</td>
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
