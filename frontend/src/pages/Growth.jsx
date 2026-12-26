import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { getAllAgents, getGrowth } from '../api'

export default function Growth({ token, onLogout }) {
  const [agents, setAgents] = useState([])
  const [agentId, setAgentId] = useState('')
  const [points, setPoints] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    getAllAgents(token)
      .then((page) => setAgents(page.content))
      .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message)))
  }, [token, onLogout])

  useEffect(() => {
    let ignore = false
    setPoints([])
    setError('')
    if (agentId) {
      getGrowth(token, agentId)
        .then((data) => { if (!ignore) setPoints(data) })
        .catch((err) => {
          if (ignore) return
          if (err.message === 'UNAUTHORIZED') onLogout()
          else setError(err.message)
        })
    }
    return () => { ignore = true }
  }, [token, agentId, onLogout])

  const scored = points.filter((p) => p.score !== null)
  const change = scored.length > 1
    ? (scored[scored.length - 1].score - scored[0].score).toFixed(1)
    : null

  return (
    <div>
      <div className="filters">
        <select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
          <option value="">Choose agent</option>
          {agents.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}
        </select>
      </div>
      {error && <p className="error">{error}</p>}

      {points.length > 0 && (
        <div className="chart-card">
          <h3>Weekly score, last 6 weeks</h3>
          {change !== null && (
            <p className={change >= 0 ? 'success' : 'error'}>
              Change: {change > 0 ? '+' : ''}{change} points
            </p>
          )}
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={points}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="weekStart" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Line dataKey="score" name="Score" stroke="#2563eb" strokeWidth={2} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}