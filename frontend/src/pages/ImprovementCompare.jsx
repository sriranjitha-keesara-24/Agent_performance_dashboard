import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { getAgentPerformance } from '../api'

const MAX_AGENTS = 4

const mmss = (seconds) => {
    const total = Math.round(seconds)
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}
const plain = (v) => v
const percent = (v) => `${v}%`
const signed = (v) => (v > 0 ? `+${v}` : `${v}`)

// best: 'high' or 'low' decides which value is highlighted
const ROWS = [
    { key: 'score', label: 'Score', format: plain, best: 'high' },
    { key: 'previousScore', label: 'Previous score', format: plain },
    { key: 'scoreChange', label: 'Change', format: signed, best: 'high' },
    { key: 'callsHandled', label: 'Calls handled', format: plain, best: 'high' },
    { key: 'missedCalls', label: 'Missed calls', format: plain, best: 'low' },
    { key: 'avgHandleTimeSeconds', label: 'Avg handle time', format: mmss, best: 'low', needsCalls: true },
    { key: 'avgWaitSeconds', label: 'Avg customer wait', format: mmss, best: 'low', needsCalls: true },
    { key: 'firstCallResolutionRate', label: 'First call resolution', format: percent, best: 'high' },
]

// Returns null when there is no real value to show
function valueOf(agent, row) {
    if (row.needsCalls && agent.callsHandled === 0) return null
    return agent[row.key] ?? null
}

function bestValue(agents, row) {
    if (!row.best) return null
    const values = agents.map((a) => valueOf(a, row)).filter((v) => v !== null)
    if (values.length < 2) return null
    return row.best === 'high' ? Math.max(...values) : Math.min(...values)
}

export default function ImprovementCompare({ token, onLogout }) {
    const [from, setFrom] = useState('')
    const [to, setTo] = useState('')
    const [agents, setAgents] = useState([])
    const [selected, setSelected] = useState([])
    const [error, setError] = useState('')

    useEffect(() => {
        let ignore = false
        getAgentPerformance(token, from, to)
            .then((data) => {
                if (ignore) return
                setAgents(data)
                setError('')
            })
            .catch((err) => {
                if (ignore) return
                if (err.message === 'UNAUTHORIZED') onLogout()
                else {
                    setAgents([])
                    setError(err.message)
                }
            })
        return () => { ignore = true }
    }, [token, from, to, onLogout])

    function toggle(id) {
        setSelected((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
    }

    const chosen = agents.filter((a) => selected.includes(a.agentId))

    return (
        <div>
            <div className="filters">
                <label>From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
                <label>To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
            </div>
            <p className="muted">Empty dates mean the last 30 days.</p>
            {error && <p className="error">{error}</p>}

            <div className="chart-card">
                <h3>Choose 2 to {MAX_AGENTS} agents</h3>
                <div className="compare-agents">
                    {agents.map((a) => (
                        <label key={a.agentId}>
                            <input type="checkbox" checked={selected.includes(a.agentId)}
                                disabled={!selected.includes(a.agentId) && selected.length >= MAX_AGENTS}
                                onChange={() => toggle(a.agentId)} />
                            {a.fullName}
                        </label>
                    ))}
                </div>
            </div>

            {chosen.length < 2 ? (
                <p className="muted">Select at least 2 agents to compare.</p>
            ) : (
                <>
                    <div className="chart-card">
                        <h3>Score: previous period vs current period</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={chosen}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="fullName" />
                                <YAxis domain={[0, 100]} />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="previousScore" name="Previous" fill="#9ca3af" />
                                <Bar dataKey="score" name="Current" fill="#2563eb" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Metric</th>
                                    {chosen.map((a) => <th key={a.agentId}>{a.fullName}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                {ROWS.map((row) => {
                                    const best = bestValue(chosen, row)
                                    return (
                                        <tr key={row.key}>
                                            <td>{row.label}</td>
                                            {chosen.map((a) => {
                                                const value = valueOf(a, row)
                                                return (
                                                    <td key={a.agentId} className={value !== null && value === best ? 'best' : ''}>
                                                        {value === null ? '-' : row.format(value)}
                                                    </td>
                                                )
                                            })}
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="chart-card">
                        <h3>Improvements and declines</h3>
                        {chosen.map((a) => (
                            <p key={a.agentId}>
                                <strong>{a.fullName}</strong> <span className="badge">{a.trend.replaceAll('_', ' ')}</span>
                                <br />
                                {a.insight}
                            </p>
                        ))}
                    </div>
                </>
            )}
        </div>
    )
}