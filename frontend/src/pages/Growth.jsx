import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { getAllAgents, getGrowth } from '../api'
import { EmptyState, LoadingSkeleton } from '../components/ui'

export default function Growth({ token, onLogout }) {
  const [agents, setAgents] = useState([])
  const [agentId, setAgentId] = useState('')
  const [points, setPoints] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getAllAgents(token)
      .then((page) => setAgents(page.content))
      .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message)))
  }, [token, onLogout])

  useEffect(() => {
    let ignore = false
    if (!agentId) return undefined
    getGrowth(token, agentId)
      .then((data) => { if (!ignore) { setPoints(data); setError('') } })
      .catch((err) => {
        if (ignore) return
        if (err.message === 'UNAUTHORIZED') onLogout()
        else setError(err.message)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [token, agentId, onLogout])

  const scored = points.filter((p) => p.score !== null)
  const change = scored.length > 1
    ? (scored[scored.length - 1].score - scored[0].score).toFixed(1)
    : null

  return (
    <div className="page-stack">
      <div className="filters-card">
        <select value={agentId} onChange={(e) => {
          const val = e.target.value
          setAgentId(val)
          setPoints([])
          setError('')
          setLoading(Boolean(val))
        }} style={{ minWidth: '240px' }}>
          <option value="">Choose agent</option>
          {agents.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}
        </select>
      </div>

      {error && <div className="banner error">{error}</div>}

      {!agentId ? (
        <div className="card">
          <EmptyState title="Select an agent" description="Choose an agent above to view their 6-week weekly score trend." />
        </div>
      ) : loading ? (
        <LoadingSkeleton variant="chart" />
      ) : points.length === 0 ? (
        <div className="card">
          <EmptyState title="No weekly score data" description="This agent has no scored calls in the last 6 weeks." />
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <h3>Weekly score, last 6 weeks</h3>
            {change !== null && (
              <span className={Number(change) >= 0 ? 'success-text' : 'error-text'}>
                Change: {Number(change) > 0 ? '+' : ''}{change} points
              </span>
            )}
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={points}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="weekStart" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Line dataKey="score" name="Score" stroke="#4F46E5" strokeWidth={2.2} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
