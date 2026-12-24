import { useEffect, useState } from 'react'
import {
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
    CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { getAgentPerformance } from '../api'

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
    const [error, setError] = useState('')

    useEffect(() => {
        getAgentPerformance(token, range.from, range.to)
            .then((data) => {
                setAgents(data)
                setError('')
            })
            .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message)))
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
        <div>
            <div className="filters">
                <input type="date" value={range.from} onChange={setDate('from')} title="From date" />
                <input type="date" value={range.to} onChange={setDate('to')} title="To date" />
                <button className="secondary" onClick={() => setRange(lastDays(7))}>Last 7 days</button>
                <button className="secondary" onClick={() => setRange(lastDays(30))}>Last 30 days</button>
            </div>

            <p className="muted">
                Score out of 100: 50 points first call resolution, 30 points handle time,
                20 points customer wait. Each agent is compared with the team average and
                with the previous period of the same length.
            </p>

            {error && <p className="error">{error}</p>}

            {chartData.length > 0 && (
                <div className="chart-card">
                    <h3>Score comparison</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis domain={[0, 100]} />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="Previous" name="Previous period" fill="#94a3b8" />
                            <Bar dataKey="Current" name="Selected period" fill="#2563eb" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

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
                            <>
                                <tr key={a.agentId}>
                                    <td>{a.rank ?? '-'}</td>
                                    <td>{a.fullName} <span className="muted">({a.employeeCode})</span></td>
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
                                        <span className={`trend ${a.trend}`}>{TREND_LABELS[a.trend]}</span>
                                        {a.scoreChange !== null && (
                                            <span className="muted"> {a.scoreChange > 0 ? '+' : ''}{a.scoreChange}</span>
                                        )}
                                    </td>
                                </tr>
                                <tr key={`${a.agentId}-insight`} className="insight-row">
                                    <td></td>
                                    <td colSpan="8">{a.insight}</td>
                                </tr>
                            </>
                        ))}
                        {agents.length === 0 && <tr><td colSpan="9">No agents found</td></tr>}
                    </tbody>
                </table>
            </div>
        </div>
    )
}