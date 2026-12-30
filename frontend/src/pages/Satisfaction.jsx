import { useEffect, useState } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Cell,
} from 'recharts'
import { getFeedbackSummary, getFeedbackByAgent, getFeedbackList } from '../api'
import { EmptyState, LoadingSkeleton, Pagination } from '../components/ui'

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

const stars = (rating) => '★'.repeat(rating) + '☆'.repeat(5 - rating)
const RATING_COLORS = ['#DC2626', '#EA580C', '#D97706', '#65A30D', '#16A34A']

export default function Satisfaction({ token, onLogout }) {
  const [range, setRange] = useState(lastDays(30))
  const [summary, setSummary] = useState(null)
  const [agents, setAgents] = useState([])
  const [items, setItems] = useState([])
  const [agentFilter, setAgentFilter] = useState('')
  const [ratingFilter, setRatingFilter] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function handleError(err) {
    if (err.message === 'UNAUTHORIZED') onLogout()
    else setError(err.message)
  }

  useEffect(() => {
    let ignore = false
    Promise.all([
      getFeedbackSummary(token, range.from, range.to),
      getFeedbackByAgent(token, range.from, range.to),
    ])
      .then(([summaryData, agentData]) => {
        if (ignore) return
        setSummary(summaryData)
        setAgents(agentData)
        setError('')
      })
      .catch((err) => { if (!ignore) handleError(err) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, range])

  useEffect(() => {
    getFeedbackList(token, range.from, range.to, agentFilter, ratingFilter, page)
      .then((data) => {
        setItems(data.content)
        setTotalPages(data.page.totalPages)
        setTotal(data.page.totalElements)
      })
      .catch(handleError)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, range, agentFilter, ratingFilter, page])

  function changeRange(newRange) {
    setRange(newRange)
    setPage(0)
  }

  const setDate = (name) => (e) => changeRange({ ...range, [name]: e.target.value })

  const distribution = summary
    ? Object.entries(summary.distribution).map(([rating, count]) => ({
      rating: `${rating} ★`,
      count,
    }))
    : []

  return (
    <div className="page-stack">
      <div className="filters-card">
        <input type="date" value={range.from} onChange={setDate('from')} title="From date" />
        <input type="date" value={range.to} onChange={setDate('to')} title="To date" />
        <button type="button" className="secondary" onClick={() => changeRange(lastDays(7))}>Last 7 days</button>
        <button type="button" className="secondary" onClick={() => changeRange(lastDays(30))}>Last 30 days</button>
      </div>

      {error && <div className="banner error">{error}</div>}

      {loading && !summary ? (
        <LoadingSkeleton variant="kpis" />
      ) : summary && (
        <div className="kpis-auto">
          <div className="kpi-card">
            <span className="kpi-label">Average rating</span>
            <span className="kpi-value">{summary.responses === 0 ? '-' : summary.avgRating.toFixed(2)}</span>
            <span className="kpi-sub">Out of 5</span>
          </div>
          <div className="kpi-card good">
            <span className="kpi-label">CSAT (4–5 stars)</span>
            <span className="kpi-value">{summary.responses === 0 ? '-' : `${summary.csatPercent}%`}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Responses</span>
            <span className="kpi-value">{summary.responses}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Response rate</span>
            <span className="kpi-value">{summary.responseRate}%</span>
          </div>
          <div className="kpi-card good">
            <span className="kpi-label">Positive (4–5)</span>
            <span className="kpi-value">{summary.positive}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Neutral (3)</span>
            <span className="kpi-value">{summary.neutral}</span>
          </div>
          <div className="kpi-card bad">
            <span className="kpi-label">Negative (1–2)</span>
            <span className="kpi-value">{summary.negative}</span>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3>Ratings breakdown</h3>
        </div>
        {summary && summary.responses === 0 ? (
          <EmptyState title="No ratings in this period" description="Customer ratings will appear here once collected." />
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={distribution}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="rating" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" name="Ratings" radius={[4, 4, 0, 0]}>
                {distribution.map((_, i) => <Cell key={i} fill={RATING_COLORS[i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="table-card">
        <div style={{ padding: '16px 20px 12px' }}>
          <h3>Satisfaction by agent</h3>
        </div>
        {agents.length === 0 ? (
          <EmptyState title="No agents found" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Agent</th><th>Responses</th><th>Average rating</th>
                  <th>CSAT</th><th>Negative ratings</th>
                </tr>
              </thead>
              <tbody>
                {agents.map((a) => (
                  <tr key={a.agentId}>
                    <td>
                      <span style={{ fontWeight: 500 }}>{a.fullName}</span>{' '}
                      <span className="small-muted">({a.employeeCode})</span>
                    </td>
                    <td>{a.responses}</td>
                    <td>{a.avgRating === null ? '-' : `${a.avgRating.toFixed(2)} / 5`}</td>
                    <td>{a.csatPercent === null ? '-' : `${a.csatPercent}%`}</td>
                    <td>{a.negativeCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="filters-card">
        <h3>Customer feedback</h3>
        <select value={agentFilter} onChange={(e) => { setAgentFilter(e.target.value); setPage(0) }}>
          <option value="">All agents</option>
          {agents.map((a) => <option key={a.agentId} value={a.agentId}>{a.fullName}</option>)}
        </select>
        <select value={ratingFilter} onChange={(e) => { setRatingFilter(e.target.value); setPage(0) }}>
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} stars</option>)}
        </select>
        <button type="button" className="secondary"
          onClick={() => { setAgentFilter(''); setRatingFilter(''); setPage(0) }}>
          Clear
        </button>
        <span className="spacer" />
        <span className="small-muted">{total} feedback entries</span>
      </div>

      <div className="table-card">
        {items.length === 0 ? (
          <EmptyState title="No feedback found" description="Try adjusting the agent or rating filter." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Agent</th><th>Queue</th><th>Rating</th><th>Comment</th></tr>
              </thead>
              <tbody>
                {items.map((f) => (
                  <tr key={f.id}>
                    <td>{new Date(f.callStart).toLocaleDateString()}</td>
                    <td style={{ fontWeight: 500 }}>{f.agentName}</td>
                    <td>{f.queueName}</td>
                    <td><span className={`stars r${f.rating}`}>{stars(f.rating)}</span></td>
                    <td>{f.comment || <span className="small-muted">No comment</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  )
}
