import { useEffect, useState } from 'react'
import { getCalls, getQueues, getAllAgents } from '../api'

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
        getCalls(token, filters, page)
            .then((data) => {
                setCalls(data.content)
                setTotalPages(data.page.totalPages)
                setTotal(data.page.totalElements)
                setError('')
            })
            .catch(handleError)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, filters, page])

    const setFilter = (name) => (e) => {
        setFilters({ ...filters, [name]: e.target.value })
        setPage(0)
    }

    return (
        <div>
            <div className="filters">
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

                <button className="secondary" onClick={() => { setFilters(NO_FILTERS); setPage(0) }}>
                    Clear
                </button>
            </div>

            {error && <p className="error">{error}</p>}
            <p className="muted">{total} calls found</p>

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
                                <td>{c.callId}</td>
                                <td>{new Date(c.callStart).toLocaleString()}</td>
                                <td>{c.agentName || '-'}</td>
                                <td>{c.queueName}</td>
                                <td>{c.waitSeconds}</td>
                                <td>{formatDuration(c.durationSeconds)}</td>
                                <td><span className={`badge ${c.status}`}>{c.status}</span></td>
                                <td>{c.resolvedFirstCall === null ? '-' : c.resolvedFirstCall ? 'Yes' : 'No'}</td>
                            </tr>
                        ))}
                        {calls.length === 0 && <tr><td colSpan="8">No calls found</td></tr>}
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