import { useEffect, useState } from 'react'
import { getCalls, getQueues, getAllAgents } from '../api'
import { EmptyState, LoadingSkeleton, Pagination, StatusBadge } from '../components/ui'

const NO_FILTERS = { agentId: '', queueId: '', status: '', from: '', to: '' }

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60)
  const s = String(seconds % 60).padStart(2, '0')
  return `${m}:${s}`
}

export default function CallLogs({ token, onLogout }) {
  const [calls, setCalls] = useState([])
  const [agents, setAgents] = useState([])
  const [queues, setQueues] = useState([])
  const [filters, setFilters] = useState(NO_FILTERS)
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
    Promise.all([getAllAgents(token), getQueues(token)])
      .then(([agentPage, queueList]) => {
        setAgents(agentPage.content)
        setQueues(queueList)
      })
      .catch(handleError)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  useEffect(() => {
    let ignore = false
    getCalls(token, filters, page)
      .then((data) => {
        if (ignore) return
        setCalls(data.content)
        setTotalPages(data.page.totalPages)
        setTotal(data.page.totalElements)
        setError('')
      })
      .catch((err) => { if (!ignore) handleError(err) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, filters, page])

  const setFilter = (name) => (e) => {
    setFilters({ ...filters, [name]: e.target.value })
    setPage(0)
  }

  return (
    <div className="page-stack">
      <div className="filters-card">
        <select value={filters.agentId} onChange={setFilter('agentId')}>
          <option value="">All agents</option>
          {agents.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}
        </select>

        <select value={filters.queueId} onChange={setFilter('queueId')}>
          <option value="">All queues</option>
          {queues.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
        </select>

        <select value={filters.status} onChange={setFilter('status')}>
          <option value="">All statuses</option>
          <option value="ANSWERED">Answered</option>
          <option value="MISSED">Missed</option>
        </select>

        <input type="date" value={filters.from} onChange={setFilter('from')} title="From date" />
        <input type="date" value={filters.to} onChange={setFilter('to')} title="To date" />

        <button type="button" className="secondary" onClick={() => { setFilters(NO_FILTERS); setPage(0) }}>
          Clear
        </button>
        <span className="spacer" />
        <span className="small-muted">{total} calls found</span>
      </div>

      {error && <div className="banner error">{error}</div>}

      {loading && calls.length === 0 ? (
        <LoadingSkeleton />
      ) : (
        <div className="table-card">
          {calls.length === 0 ? (
            <EmptyState title="No calls found" description="Try clearing filters or uploading call records." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Call ID</th><th>Time</th><th>Agent</th><th>Queue</th>
                    <th>Wait (s)</th><th>Duration</th><th>Status</th><th>Resolved</th>
                  </tr>
                </thead>
                <tbody>
                  {calls.map((c) => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 500 }}>{c.callId}</td>
                      <td>{new Date(c.callStart).toLocaleString()}</td>
                      <td>{c.agentName || '-'}</td>
                      <td>{c.queueName}</td>
                      <td>{c.waitSeconds}</td>
                      <td>{formatDuration(c.durationSeconds)}</td>
                      <td><StatusBadge value={c.status} /></td>
                      <td>{c.resolvedFirstCall === null ? '-' : c.resolvedFirstCall ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}
    </div>
  )
}
