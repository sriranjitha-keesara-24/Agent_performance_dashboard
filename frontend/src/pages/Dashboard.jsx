import { useEffect, useState } from 'react'
import {
    ResponsiveContainer, LineChart, Line, BarChart, Bar,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { getDashboardSummary, getDashboardTrend, getDashboardQueues } from '../api'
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
    const [error, setError] = useState('')

    useEffect(() => {
        Promise.all([
            getDashboardSummary(token, range.from, range.to),
            getDashboardTrend(token, range.from, range.to, groupBy),
            getDashboardQueues(token, range.from, range.to),
        ])
            .then(([summaryData, trendData, queueData]) => {
                setSummary(summaryData)
                setTrend(trendData)
                setQueues(queueData)
                setError('')
            })
            .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message)))
    }, [token, range, groupBy, onLogout])

    const setDate = (name) => (e) => setRange({ ...range, [name]: e.target.value })

    return (
        <div>
            <div className="filters">
                <input type="date" value={range.from} onChange={setDate('from')} title="From date" />
                <input type="date" value={range.to} onChange={setDate('to')} title="To date" />
                <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
                    <option value="day">Daily</option>
                    <option value="week">Weekly</option>
                    <option value="month">Monthly</option>
                </select>
                <button className="secondary" onClick={() => setRange(lastDays(7))}>Last 7 days</button>
                <button className="secondary" onClick={() => setRange(lastDays(30))}>Last 30 days</button>
            </div>

            {error && <p className="error">{error}</p>}

            {summary && (
                <>
                    <div className="kpis">
                        <div className="kpi"><span>{summary.totalCalls}</span>Total calls</div>
                        <div className="kpi good"><span>{summary.answeredCalls}</span>Answered</div>
                        <div className="kpi bad">
                            <span>{summary.missedCalls}</span>Missed ({summary.missedRate}%)
                        </div>
                        <div className="kpi"><span>{formatDuration(summary.avgHandleTimeSeconds)}</span>Avg handle time</div>
                        <div className="kpi"><span>{Math.round(summary.avgWaitSeconds)}s</span>Avg wait</div>
                        <div className="kpi"><span>{summary.firstCallResolutionRate}%</span>First call resolution</div>
                    </div>

                    <div className="availability">
                        <strong>Agent availability:</strong>
                        {Object.entries(summary.agentsByStatus).map(([status, count]) => (
                            <span key={status} className={`badge ${status}`}>
                                {status.replace('_', ' ')}: {count}
                            </span>
                        ))}
                    </div>
                </>
            )}

            <div className="chart-card">
                <h3>Calls over time</h3>
                {trend.length === 0 ? (
                    <p className="muted">No calls in this period</p>
                ) : (
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={trend}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="period" />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Legend />
                            <Line type="monotone" dataKey="totalCalls" name="Total" stroke="#2563eb" strokeWidth={2} />
                            <Line type="monotone" dataKey="answeredCalls" name="Answered" stroke="#16a34a" strokeWidth={2} />
                            <Line type="monotone" dataKey="missedCalls" name="Missed" stroke="#dc2626" strokeWidth={2} />
                        </LineChart>
                    </ResponsiveContainer>
                )}
            </div>

            <div className="chart-card">
                <h3>Calls by queue</h3>
                {queues.length === 0 ? (
                    <p className="muted">No calls in this period</p>
                ) : (
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={queues}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="queueName" />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="answeredCalls" name="Answered" stackId="calls" fill="#16a34a" />
                            <Bar dataKey="missedCalls" name="Missed" stackId="calls" fill="#dc2626" />
                        </BarChart>
                    </ResponsiveContainer>
                )}
            </div>

            <RecentActivity token={token} onLogout={onLogout} />
        </div>
    )
}