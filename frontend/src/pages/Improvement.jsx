import { useEffect, useState } from 'react'
import {
  getCandidates, getPlans, getAllAgents, createPlan, completePlan, cancelPlan,
} from '../api'
import { EmptyState, LoadingSkeleton, PromptDialog, StatusBadge } from '../components/ui'

const FOCUS_LABELS = {
  FIRST_CALL_RESOLUTION: 'First call resolution',
  HANDLE_TIME: 'Handle time',
  CUSTOMER_WAIT: 'Customer wait',
  CUSTOMER_SATISFACTION: 'Customer satisfaction',
  GENERAL: 'General coaching',
}

const FILTERS = [
  { id: 'ACTIVE', label: 'Active' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'CANCELLED', label: 'Cancelled' },
  { id: '', label: 'All' },
]

function addDays(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export default function Improvement({ token, onLogout }) {
  const [threshold, setThreshold] = useState('70')
  const [statusFilter, setStatusFilter] = useState('ACTIVE')
  const [candidates, setCandidates] = useState([])
  const [plans, setPlans] = useState([])
  const [agents, setAgents] = useState([])
  const [form, setForm] = useState(null)
  const [promptState, setPromptState] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reload, setReload] = useState(0)

  function handleError(err) {
    if (err.message === 'UNAUTHORIZED') onLogout()
    else setError(err.message)
  }

  useEffect(() => {
    getAllAgents(token)
      .then((page) => setAgents(page.content))
      .catch(handleError)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  useEffect(() => {
    let ignore = false
    Promise.all([getCandidates(token, threshold), getPlans(token, statusFilter)])
      .then(([candidateList, planList]) => {
        if (ignore) return
        setCandidates(candidateList)
        setPlans(planList)
        setError('')
      })
      .catch((err) => { if (!ignore) handleError(err) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, threshold, statusFilter, reload])

  function openForm(candidate) {
    setError('')
    setMessage('')
    if (candidate) {
      setForm({
        agentId: String(candidate.agentId),
        focusArea: candidate.suggestedFocus,
        title: `${FOCUS_LABELS[candidate.suggestedFocus]} coaching: ${candidate.fullName}`,
        trainingPlan: '',
        targetScore: Math.min(100, Math.ceil(candidate.score) + 10),
        dueDate: addDays(30),
      })
    } else {
      setForm({
        agentId: '',
        focusArea: 'GENERAL',
        title: '',
        trainingPlan: '',
        targetScore: 80,
        dueDate: addDays(30),
      })
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value })

  async function handleSave(event) {
    event.preventDefault()
    try {
      await createPlan(token, {
        agentId: Number(form.agentId),
        focusArea: form.focusArea,
        title: form.title,
        trainingPlan: form.trainingPlan,
        targetScore: Number(form.targetScore),
        dueDate: form.dueDate,
      })
      setForm(null)
      setError('')
      setMessage('Improvement plan created.')
      setReload((n) => n + 1)
    } catch (err) {
      handleError(err)
    }
  }

  async function submitClose(notes) {
    if (!promptState) return
    const { plan, action } = promptState
    setPromptState(null)
    try {
      if (action === 'complete') await completePlan(token, plan.id, notes)
      else await cancelPlan(token, plan.id, notes)
      setError('')
      setMessage(action === 'complete' ? 'Plan completed.' : 'Plan cancelled.')
      setReload((n) => n + 1)
    } catch (err) {
      handleError(err)
    }
  }

  return (
    <div className="page-stack">
      <div className="toolbar">
        <h3>Improvement tracker</h3>
        <span className="spacer" />
        <button type="button" onClick={() => openForm(null)}>+ New plan</button>
      </div>

      {message && <div className="banner success">{message}</div>}
      {error && <div className="banner error">{error}</div>}

      {form && (
        <form className="card form-grid" onSubmit={handleSave}>
          <div className="span-all"><h3>New improvement plan</h3></div>
          <div className="form-field">
            <label>Agent</label>
            <select value={form.agentId} onChange={setField('agentId')} required>
              <option value="">Select agent</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>{a.fullName} ({a.employeeCode})</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Focus area</label>
            <select value={form.focusArea} onChange={setField('focusArea')}>
              {Object.entries(FOCUS_LABELS).map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label>Target score</label>
            <input type="number" min="1" max="100" step="0.5" value={form.targetScore}
              onChange={setField('targetScore')} required />
          </div>
          <div className="form-field">
            <label>Due date</label>
            <input type="date" value={form.dueDate} min={addDays(1)}
              onChange={setField('dueDate')} required />
          </div>
          <div className="form-field span-all">
            <label>Plan title</label>
            <input placeholder="Plan title" maxLength={150}
              value={form.title} onChange={setField('title')} required />
          </div>
          <div className="form-field span-all">
            <label>Training plan</label>
            <textarea rows={3} maxLength={1000}
              placeholder="What coaching or training will this agent get?"
              value={form.trainingPlan} onChange={setField('trainingPlan')} required />
          </div>
          <div className="form-actions">
            <button type="submit">Create plan</button>
            <button type="button" className="secondary" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="filters-card">
        <h3>Needs attention</h3>
        <span className="muted">Score below</span>
        <select value={threshold} onChange={(e) => setThreshold(e.target.value)}>
          {[60, 70, 80, 90, 95].map((v) => <option key={v} value={v}>{v}</option>)}
        </select>
        <span className="muted">or declining (last 30 days)</span>
      </div>

      {loading && candidates.length === 0 ? (
        <LoadingSkeleton />
      ) : candidates.length === 0 ? (
        <div className="card">
          <EmptyState title="No agents need attention" description="Try raising the score threshold above, or create a plan manually." />
        </div>
      ) : (
        candidates.map((c) => (
          <div key={c.agentId} className="candidate-card">
            <div className="candidate-top">
              <strong>{c.fullName}</strong>
              <span className="small-muted">({c.employeeCode})</span>
              <StatusBadge value="neutral" label={`Score ${c.score}`} />
              {c.trend === 'DECLINED' && <StatusBadge value="DECLINED" label="▼ Declined" />}
              <span className="spacer" />
              <button type="button" className="small" onClick={() => openForm(c)}>Create plan</button>
            </div>
            <p>{c.reason}</p>
            <span className="small-muted">Suggested focus: {FOCUS_LABELS[c.suggestedFocus]}</span>
          </div>
        ))
      )}

      <div className="toolbar" style={{ marginTop: '8px' }}>
        <h3>Plans</h3>
        <div className="pills">
          {FILTERS.map((f) => (
            <button key={f.id} type="button"
              className={statusFilter === f.id ? 'pill-tab active' : 'pill-tab'}
              onClick={() => setStatusFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading && plans.length === 0 ? (
        <LoadingSkeleton />
      ) : plans.length === 0 ? (
        <div className="card">
          <EmptyState title="No plans in this list" description="Create a coaching plan or switch the status filter." />
        </div>
      ) : (
        plans.map((p) => (
          <div key={p.id} className={`plan-card ${p.overdue ? 'overdue' : ''}`}>
            <div className="plan-head">
              <strong>{p.title}</strong>
              <StatusBadge value={p.status} />
              <span className="spacer" />
              <StatusBadge value={p.progressStatus} />
            </div>

            <p className="small-muted">
              {p.agentName} ({p.employeeCode}) · Focus: {FOCUS_LABELS[p.focusArea]}
            </p>
            <p>{p.trainingPlan}</p>

            <div className="plan-scores">
              <span>Start <strong>{p.baselineScore}</strong></span>
              <span>→</span>
              <span>
                {p.status === 'ACTIVE' ? 'Now' : 'Final'}{' '}
                <strong>{p.currentScore === null ? '-' : p.currentScore}</strong>
                {p.scoreChange !== null && (
                  <span className="small-muted"> ({p.scoreChange > 0 ? '+' : ''}{p.scoreChange})</span>
                )}
              </span>
              <span>→</span>
              <span>Target <strong>{p.targetScore}</strong></span>
            </div>

            <div className="progress">
              <div style={{ width: `${p.progressPercent ?? 0}%` }} />
            </div>

            <div className="plan-foot">
              <span className="small-muted">
                {p.progressPercent === null ? 'No progress data yet' : `${p.progressPercent}% of the way to the target`}
              </span>
              <span className={p.overdue ? 'error-text' : 'small-muted'}>
                {p.status !== 'ACTIVE'
                  ? (p.completedAt ? `Closed ${new Date(p.completedAt).toLocaleDateString()}` : '')
                  : p.overdue
                    ? `Overdue by ${Math.abs(p.daysLeft)} days`
                    : `${p.daysLeft} days left (due ${p.dueDate})`}
              </span>
            </div>

            {p.notes && <p className="small-muted">Note: {p.notes}</p>}

            {p.status === 'ACTIVE' && (
              <div className="plan-actions">
                <button type="button" className="small"
                  onClick={() => setPromptState({ plan: p, action: 'complete' })}>
                  Complete
                </button>
                <button type="button" className="small danger"
                  onClick={() => setPromptState({ plan: p, action: 'cancel' })}>
                  Cancel plan
                </button>
              </div>
            )}
          </div>
        ))
      )}

      <PromptDialog
        open={Boolean(promptState)}
        title={promptState?.action === 'complete' ? 'Complete improvement plan' : 'Cancel improvement plan'}
        label={promptState?.action === 'complete'
          ? 'Add a closing note (optional)'
          : 'Why is this plan being cancelled? (optional)'}
        placeholder="Enter optional notes..."
        confirmLabel={promptState?.action === 'complete' ? 'Complete plan' : 'Cancel plan'}
        danger={promptState?.action === 'cancel'}
        onConfirm={submitClose}
        onCancel={() => setPromptState(null)}
      />
    </div>
  )
}
