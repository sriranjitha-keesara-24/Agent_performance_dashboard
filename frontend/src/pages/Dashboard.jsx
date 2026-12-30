import { useEffect, useState } from 'react'
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { getDashboardSummary, getDashboardTrend, getDashboardQueues } from '../api'
import { EmptyState, LoadingSkeleton, StatusBadge } from '../components/ui'
import RecentActivity from './RecentActivity'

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

export default function Dashboard({ token, onLogout }) {
  const [range, setRange] = useState(lastDays(30))
  const [groupBy, setGroupBy] = useState('day')
  const [summary, setSummary] = useState(null)
  const [trend, setTrend] = useState([])
  const [queues, setQueues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    Promise.all([
      getDashboardSummary(token, range.from, range.to),
      getDashboardTrend(token, range.from, range.to, groupBy),
      getDashboardQueues(token, range.from, range.to),
    ])
      .then(([summaryData, trendData, queueData]) => {
        if (ignore) return
        setSummary(summaryData)
        setTrend(trendData)
        setQueues(queueData)
        setError('')
      })
      .catch((err) => {
        if (ignore) return
        if (err.message === 'UNAUTHORIZED') onLogout()
        else setError(err.message)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [token, range, groupBy, onLogout])

  const setDate = (name) => (e) => setRange({ ...range, [name]: e.target.value })

  return (
    <div className="page-stack">
      <div className="filters-card">
        <input type="date" value={range.from} onChange={setDate('from')} title="From date" />
        <input type="date" value={range.to} onChange={setDate('to')} title="To date" />
        <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
          <option value="day">Daily</option>
          <option value="week">Weekly</option>
          <option value="month">Monthly</option>
        </select>
        <button type="button" className="secondary" onClick={() => setRange(lastDays(7))}>Last 7 days</button>
        <button type="button" className="secondary" onClick={() => setRange(lastDays(30))}>Last 30 days</button>
      </div>

      {error && <div className="banner error">{error}</div>}

      {loading && !summary ? (
        <LoadingSkeleton variant="kpis" />
      ) : summary && (
        <>
          <div className="kpis">
            <div className="kpi-card">
              <span className="kpi-label">Total calls</span>
              <span className="kpi-value">{summary.totalCalls}</span>
            </div>
            <div className="kpi-card good">
              <span className="kpi-label">Answered</span>
              <span className="kpi-value">{summary.answeredCalls}</span>
            </div>
            <div className="kpi-card bad">
              <span className="kpi-label">Missed</span>
              <span className="kpi-value">{summary.missedCalls}</span>
              <span className="kpi-sub">{summary.missedRate}% missed rate</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Avg handle time</span>
              <span className="kpi-value">{formatDuration(summary.avgHandleTimeSeconds)}</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Avg wait</span>
              <span className="kpi-value">{Math.round(summary.avgWaitSeconds)}s</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">First call resolution</span>
              <span className="kpi-value">{summary.firstCallResolutionRate}%</span>
            </div>
          </div>

          <div className="availability-bar">
            <span className="label-text">Agent availability</span>
            {Object.entries(summary.agentsByStatus).map(([status, count]) => (
              <span key={status} className={`badge ${status}`}>
                {status === 'ON_CALL' ? 'On Call' : status === 'BREAK' ? 'On Break' : status.charAt(0) + status.slice(1).toLowerCase()}: {count}
              </span>
            ))}
          </div>
        </>
      )}

      <div className="card">
        <div className="card-header">
          <h3>Calls over time</h3>
          <StatusBadge value="neutral" label={groupBy === 'day' ? 'Daily' : groupBy === 'week' ? 'Weekly' : 'Monthly'} />
        </div>
        {loading && trend.length === 0 ? (
          <LoadingSkeleton variant="chart" />
        ) : trend.length === 0 ? (
          <EmptyState title="No calls in this period" description="Try expanding the date range or uploading call logs." />
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="period" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="totalCalls" name="Total" stroke="#4F46E5" strokeWidth={2.2} dot={false} />
              <Line type="monotone" dataKey="answeredCalls" name="Answered" stroke="#16A34A" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="missedCalls" name="Missed" stroke="#DC2626" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Calls by queue</h3>
        </div>
        {loading && queues.length === 0 ? (
          <LoadingSkeleton variant="chart" />
        ) : queues.length === 0 ? (
          <EmptyState title="No queue activity" description="No calls were recorded for any queue in this period." />
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={queues}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="queueName" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="answeredCalls" name="Answered" stackId="calls" fill="#16A34A" radius={[0, 0, 0, 0]} />
              <Bar dataKey="missedCalls" name="Missed" stackId="calls" fill="#DC2626" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <RecentActivity token={token} onLogout={onLogout} />
    </div>
  )
}
