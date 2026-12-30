import { useEffect, useState } from 'react'
import { getAgents, saveAgent, deleteAgent } from '../api'
import { ConfirmDialog, EmptyState, LoadingSkeleton, Pagination, StatusBadge } from '../components/ui'

const STATUSES = ['AVAILABLE', 'ON_CALL', 'BREAK', 'OFFLINE']
const EMPTY = { employeeCode: '', fullName: '', email: '', status: 'AVAILABLE' }

export default function Agents({ token, onLogout }) {
  const [agents, setAgents] = useState([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [form, setForm] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [confirmTarget, setConfirmTarget] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let ignore = false
    getAgents(token, search, page)
      .then((data) => {
        if (ignore) return
        setAgents(data.content)
        setTotalPages(data.page.totalPages)
        setError('')
      })
      .catch((err) => {
        if (ignore) return
        if (err.message === 'UNAUTHORIZED') onLogout()
        else setError(err.message)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [token, search, page, reload, onLogout])

  function openAdd() {
    setForm(EMPTY)
    setEditingId(null)
    setError('')
  }

  function openEdit(agent) {
    setForm({
      employeeCode: agent.employeeCode,
      fullName: agent.fullName,
      email: agent.email,
      status: agent.status,
    })
    setEditingId(agent.id)
    setError('')
  }

  async function handleSave(event) {
    event.preventDefault()
    try {
      await saveAgent(token, form, editingId)
      setForm(null)
      setReload((n) => n + 1)
    } catch (err) {
      if (err.message === 'UNAUTHORIZED') onLogout()
      else setError(err.message)
    }
  }

  async function confirmDelete() {
    if (!confirmTarget) return
    try {
      await deleteAgent(token, confirmTarget.id)
      setConfirmTarget(null)
      setReload((n) => n + 1)
    } catch (err) {
      setConfirmTarget(null)
      if (err.message === 'UNAUTHORIZED') onLogout()
      else setError(err.message)
    }
  }

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value })

  return (
    <div className="page-stack">
      <div className="filters-card">
        <input
          style={{ flex: 1, minWidth: '200px' }}
          placeholder="Search agent name..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0) }}
        />
        <button type="button" onClick={openAdd}>+ Add Agent</button>
      </div>

      {error && <div className="banner error">{error}</div>}

      {form && (
        <form className="card form-grid" onSubmit={handleSave}>
          <div className="span-all">
            <h3>{editingId ? 'Edit Agent' : 'New Agent'}</h3>
          </div>
          <div className="form-field">
            <label>Employee code</label>
            <input placeholder="e.g. AGT-101" value={form.employeeCode}
              onChange={setField('employeeCode')} maxLength={20} required />
          </div>
          <div className="form-field">
            <label>Full name</label>
            <input placeholder="Full name" value={form.fullName}
              onChange={setField('fullName')} maxLength={100} required />
          </div>
          <div className="form-field">
            <label>Email</label>
            <input type="email" placeholder="agent@company.com" value={form.email}
              onChange={setField('email')} required />
          </div>
          <div className="form-field">
            <label>Status</label>
            <select value={form.status} onChange={setField('status')}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === 'ON_CALL' ? 'On Call' : s === 'BREAK' ? 'On Break' : s.charAt(0) + s.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>
          <div className="form-actions">
            <button type="submit">{editingId ? 'Update' : 'Save'}</button>
            <button type="button" className="secondary" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      {loading && agents.length === 0 ? (
        <LoadingSkeleton />
      ) : (
        <div className="table-card">
          {agents.length === 0 ? (
            <EmptyState title="No agents found" description="Add a new agent or adjust your search query." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Code</th><th>Name</th><th>Email</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {agents.map((a) => (
                    <tr key={a.id}>
                      <td>{a.employeeCode}</td>
                      <td style={{ fontWeight: 500 }}>{a.fullName}</td>
                      <td className="muted">{a.email}</td>
                      <td><StatusBadge value={a.status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button type="button" className="small secondary" onClick={() => openEdit(a)}>Edit</button>
                          <button type="button" className="small danger" onClick={() => setConfirmTarget(a)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Remove agent"
        message={confirmTarget ? `Are you sure you want to remove ${confirmTarget.fullName}?` : ''}
        confirmLabel="Remove"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  )
}
