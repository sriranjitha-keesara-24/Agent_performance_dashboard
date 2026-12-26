import { useEffect, useState } from 'react'
import {
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
    CartesianGrid, Tooltip, Cell,
} from 'recharts'
import { getFeedbackSummary, getFeedbackByAgent, getFeedbackList } from '../api'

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

const RATING_COLORS = ['#dc2626', '#f97316', '#eab308', '#84cc16', '#16a34a']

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
    const [error, setError] = useState('')

    function handleError(err) {
        if (err.message === 'UNAUTHORIZED') onLogout()
        else setError(err.message)
    }

    useEffect(() => {
        Promise.all([
            getFeedbackSummary(token, range.from, range.to),
            getFeedbackByAgent(token, range.from, range.to),
        ])
            .then(([summaryData, agentData]) => {
                setSummary(summaryData)
                setAgents(agentData)
                setError('')
            })
            .catch(handleError)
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
        <div>
            <div className="filters">
                <input type="date" value={range.from} onChange={setDate('from')} title="From date" />
                <input type="date" value={range.to} onChange={setDate('to')} title="To date" />
                <button className="secondary" onClick={() => changeRange(lastDays(7))}>Last 7 days</button>
                <button className="secondary" onClick={() => changeRange(lastDays(30))}>Last 30 days</button>
            </div>

            {error && <p className="error">{error}</p>}

            {summary && (
                <div className="kpis">
                    <div className="kpi">
                        <span>{summary.responses === 0 ? '-' : summary.avgRating.toFixed(2)}</span>
                        Average rating (out of 5)
                    </div>
                    <div className="kpi good">
                        <span>{summary.responses === 0 ? '-' : `${summary.csatPercent}%`}</span>
                        CSAT (rated 4 or 5)
                    </div>
                    <div className="kpi"><span>{summary.responses}</span>Responses</div>
                    <div className="kpi"><span>{summary.responseRate}%</span>Response rate</div>
                    <div className="kpi good"><span>{summary.positive}</span>Positive (4-5)</div>
                    <div className="kpi"><span>{summary.neutral}</span>Neutral (3)</div>
                    <div className="kpi bad"><span>{summary.negative}</span>Negative (1-2)</div>
                </div>
            )}

            <div className="chart-card">
                <h3>Ratings breakdown</h3>
                {summary && summary.responses === 0 ? (
                    <p className="muted">No ratings in this period</p>
                ) : (
                    <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={distribution}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="rating" />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Bar dataKey="count" name="Ratings">
                                {distribution.map((_, i) => <Cell key={i} fill={RATING_COLORS[i]} />)}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </div>

            <h3>Satisfaction by agent</h3>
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
                                <td>{a.fullName} <span className="muted">({a.employeeCode})</span></td>
                                <td>{a.responses}</td>
                                <td>{a.avgRating === null ? '-' : `${a.avgRating.toFixed(2)} / 5`}</td>
                                <td>{a.csatPercent === null ? '-' : `${a.csatPercent}%`}</td>
                                <td>{a.negativeCount}</td>
                            </tr>
                        ))}
                        {agents.length === 0 && <tr><td colSpan="5">No agents found</td></tr>}
                    </tbody>
                </table>
            </div>

            <h3>Customer feedback</h3>
            <div className="filters">
                <select value={agentFilter} onChange={(e) => { setAgentFilter(e.target.value); setPage(0) }}>
                    <option value="">All agents</option>
                    {agents.map((a) => <option key={a.agentId} value={a.agentId}>{a.fullName}</option>)}
                </select>
                <select value={ratingFilter} onChange={(e) => { setRatingFilter(e.target.value); setPage(0) }}>
                    <option value="">All ratings</option>
                    {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} stars</option>)}
                </select>
                <button className="secondary"
                    onClick={() => { setAgentFilter(''); setRatingFilter(''); setPage(0) }}>
                    Clear
                </button>
            </div>
            <p className="muted">{total} feedback entries</p>

            <div className="table-wrap">
                <table>
                    <thead>
                        <tr><th>Date</th><th>Agent</th><th>Queue</th><th>Rating</th><th>Comment</th></tr>
                    </thead>
                    <tbody>
                        {items.map((f) => (
                            <tr key={f.id}>
                                <td>{new Date(f.callStart).toLocaleDateString()}</td>
                                <td>{f.agentName}</td>
                                <td>{f.queueName}</td>
                                <td><span className={`stars r${f.rating}`}>{stars(f.rating)}</span></td>
                                <td>{f.comment || <span className="muted">No comment</span>}</td>
                            </tr>
                        ))}
                        {items.length === 0 && <tr><td colSpan="5">No feedback found</td></tr>}
                    </tbody>
                </table>
            </div>

            <div className="pager">
                <button className="small" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {totalPages === 0 ? 0 : page + 1} of {totalPages}</span>
                <button className="small" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
        </div>
    )
}