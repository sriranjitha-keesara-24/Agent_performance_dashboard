import { useEffect, useState } from 'react'
import {
  getQueues, getInactiveQueues, getAllAgents,
  saveQueue, deleteQueue, reactivateQueue,
} from '../api'
import { ConfirmDialog, EmptyState, LoadingSkeleton } from '../components/ui'

const EMPTY = { name: '', description: '', maxWaiting: 10, agentIds: [] }

export default function Queues({ token, onLogout }) {
  const [queues, setQueues] = useState([])
  const [inactive, setInactive] = useState([])
  const [allAgents, setAllAgents] = useState([])
  const [form, setForm] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [confirmTarget, setConfirmTarget] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let ignore = false
    Promise.all([getQueues(token), getInactiveQueues(token), getAllAgents(token)])
      .then(([queueList, inactiveList, agentPage]) => {
        if (ignore) return
        setQueues(queueList)
        setInactive(inactiveList)
        setAllAgents(agentPage.content)
        setError('')
      })
      .catch((err) => {
        if (ignore) return
        if (err.message === 'UNAUTHORIZED') onLogout()
        else setError(err.message)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [token, reload, onLogout])

  function handleError(err) {
    if (err.message === 'UNAUTHORIZED') onLogout()
    else setError(err.message)
  }

  function openAdd() {
    setForm(EMPTY)
    setEditingId(null)
    setError('')
  }

  function openEdit(queue) {
    setForm({
      name: queue.name,
      description: queue.description || '',
      maxWaiting: queue.maxWaiting,
      agentIds: queue.agents.map((a) => a.id),
    })
    setEditingId(queue.id)
    setError('')
  }

  function toggleAgent(id) {
    const ids = form.agentIds.includes(id)
      ? form.agentIds.filter((x) => x !== id)
      : [...form.agentIds, id]
    setForm({ ...form, agentIds: ids })
  }

  async function handleSave(event) {
    event.preventDefault()
    try {
      await saveQueue(token, { ...form, maxWaiting: Number(form.maxWaiting) }, editingId)
      setForm(null)
      setError('')
      setReload((n) => n + 1)
    } catch (err) {
      handleError(err)
    }
  }

  async function confirmDelete() {
    if (!confirmTarget) return
    try {
      await deleteQueue(token, confirmTarget.id)
      setConfirmTarget(null)
      setReload((n) => n + 1)
    } catch (err) {
      setConfirmTarget(null)
      handleError(err)
    }
  }

  async function handleReactivate(queue) {
    try {
      await reactivateQueue(token, queue.id)
      setError('')
      setReload((n) => n + 1)
    } catch (err) {
      handleError(err)
    }
  }

  return (
    <div className="page-stack">
      <div className="toolbar">
        <span className="muted">Manage active call queues and assigned agents</span>
        <span className="spacer" />
        <button type="button" onClick={openAdd}>+ Add Queue</button>
      </div>

      {error && <div className="banner error">{error}</div>}

      {form && (
        <form className="card form-grid" onSubmit={handleSave}>
          <div className="span-all">
            <h3>{editingId ? 'Edit Queue' : 'New Queue'}</h3>
          </div>
          <div className="form-field">
            <label>Queue name</label>
            <input placeholder="e.g. Billing Support" value={form.name} maxLength={100}
              onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-field">
            <label>Description</label>
            <input placeholder="Optional description" value={form.description} maxLength={255}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-field">
            <label>Max waiting calls</label>
            <input type="number" min="1" value={form.maxWaiting}
              onChange={(e) => setForm({ ...form, maxWaiting: e.target.value })} required />
          </div>

          <div className="checks span-all">
            <strong>Agents in this queue</strong>
            {allAgents.map((a) => (
              <label key={a.id}>
                <input type="checkbox" checked={form.agentIds.includes(a.id)}
                  onChange={() => toggleAgent(a.id)} />
                {a.fullName} ({a.employeeCode})
              </label>
            ))}
          </div>

          <div className="form-actions">
            <button type="submit">{editingId ? 'Update' : 'Save'}</button>
            <button type="button" className="secondary" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      {loading && queues.length === 0 ? (
        <LoadingSkeleton />
      ) : (
        <div className="table-card">
          {queues.length === 0 ? (
            <EmptyState title="No active queues" description="Create a queue to start routing and tracking calls." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Name</th><th>Description</th><th>Max waiting</th><th>Agents</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {queues.map((q) => (
                    <tr key={q.id}>
                      <td style={{ fontWeight: 500 }}>{q.name}</td>
                      <td className="muted">{q.description || '-'}</td>
                      <td>{q.maxWaiting}</td>
                      <td>{q.agents.length === 0 ? '-' : q.agents.map((a) => a.fullName).join(', ')}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button type="button" className="small secondary" onClick={() => openEdit(q)}>Edit</button>
                          <button type="button" className="small danger" onClick={() => setConfirmTarget(q)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {inactive.length > 0 && (
        <div className="table-card">
          <div style={{ padding: '16px 20px 12px' }}>
            <h3>Removed queues</h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Description</th><th>Max waiting</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {inactive.map((q) => (
                  <tr key={q.id}>
                    <td style={{ fontWeight: 500 }}>{q.name}</td>
                    <td className="muted">{q.description || '-'}</td>
                    <td>{q.maxWaiting}</td>
                    <td>
                      <button type="button" className="small secondary" onClick={() => handleReactivate(q)}>Reactivate</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Remove queue"
        message={confirmTarget ? `Deactivate queue "${confirmTarget.name}"? You can reactivate it later.` : ''}
        confirmLabel="Remove"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  )
}
