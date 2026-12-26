import { useEffect, useState } from 'react'
import {
    getCandidates, getPlans, getAllAgents, createPlan, completePlan, cancelPlan,
} from '../api'

const FOCUS_LABELS = {
    FIRST_CALL_RESOLUTION: 'First call resolution',
    HANDLE_TIME: 'Handle time',
    CUSTOMER_WAIT: 'Customer wait',
    CUSTOMER_SATISFACTION: 'Customer satisfaction',
    GENERAL: 'General coaching',
}

const PROGRESS_LABELS = {
    TARGET_REACHED: 'Target reached',
    IMPROVING: 'Improving',
    DECLINING: 'Declining',
    NO_CHANGE: 'No change',
    NO_DATA: 'No data',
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
        Promise.all([getCandidates(token, threshold), getPlans(token, statusFilter)])
            .then(([candidateList, planList]) => {
                setCandidates(candidateList)
                setPlans(planList)
                setError('')
            })
            .catch(handleError)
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

    async function handleClose(plan, action) {
        const notes = window.prompt(
            action === 'complete'
                ? 'Add a closing note (optional):'
                : 'Why is this plan being cancelled? (optional):')
        if (notes === null) return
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
        <div>
            <div className="toolbar">
                <h3 style={{ margin: 0 }}>Improvement tracker</h3>
                <span style={{ flex: 1 }} />
                <button onClick={() => openForm(null)}>+ New plan</button>
            </div>

            {message && <p className="success">{message}</p>}
            {error && <p className="error">{error}</p>}

            {form && (
                <form className="agent-form" onSubmit={handleSave}>
                    <select value={form.agentId} onChange={setField('agentId')} required>
                        <option value="">Select agent</option>
                        {agents.map((a) => (
                            <option key={a.id} value={a.id}>{a.fullName} ({a.employeeCode})</option>
                        ))}
                    </select>

                    <select value={form.focusArea} onChange={setField('focusArea')}>
                        {Object.entries(FOCUS_LABELS).map(([id, label]) => (
                            <option key={id} value={id}>{label}</option>
                        ))}
                    </select>

                    <input type="number" min="1" max="100" step="0.5" value={form.targetScore}
                        onChange={setField('targetScore')} title="Target score (out of 100)" required />

                    <input type="date" value={form.dueDate} min={addDays(1)}
                        onChange={setField('dueDate')} title="Due date" required />

                    <input className="span-all" placeholder="Plan title" maxLength={150}
                        value={form.title} onChange={setField('title')} required />

                    <textarea className="span-all" rows={3} maxLength={1000}
                        placeholder="Training plan: what coaching or training will this agent get?"
                        value={form.trainingPlan} onChange={setField('trainingPlan')} required />

                    <button type="submit">Create plan</button>
                    <button type="button" className="secondary" onClick={() => setForm(null)}>Cancel</button>
                </form>
            )}

            <div className="toolbar">
                <h3 style={{ margin: 0 }}>Needs attention</h3>
                <span className="muted">Score below</span>
                <select value={threshold} onChange={(e) => setThreshold(e.target.value)}>
                    {[60, 70, 80, 90, 95].map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
                <span className="muted">or declining (last 30 days)</span>
            </div>

            {candidates.length === 0 && (
                <div className="chart-card">
                    <p className="muted">
                        No agents need attention at this level. Try a higher score limit, or use
                        the New plan button.
                    </p>
                </div>
            )}

            {candidates.map((c) => (
                <div key={c.agentId} className="candidate">
                    <div className="candidate-top">
                        <strong>{c.fullName}</strong>
                        <span className="muted">({c.employeeCode})</span>
                        <span className="badge">Score {c.score}</span>
                        {c.trend === 'DECLINED' && <span className="trend DECLINED">▼ Declined</span>}
                        <span style={{ flex: 1 }} />
                        <button className="small" onClick={() => openForm(c)}>Create plan</button>
                    </div>
                    <p className="candidate-reason">{c.reason}</p>
                    <span className="muted">Suggested focus: {FOCUS_LABELS[c.suggestedFocus]}</span>
                </div>
            ))}

            <div className="toolbar" style={{ marginTop: 24 }}>
                <h3 style={{ margin: 0 }}>Plans</h3>
                <div className="pills">
                    {FILTERS.map((f) => (
                        <button key={f.id} className={statusFilter === f.id ? 'tab active' : 'tab'}
                            onClick={() => setStatusFilter(f.id)}>{f.label}</button>
                    ))}
                </div>
            </div>

            {plans.length === 0 && (
                <div className="chart-card"><p className="muted">No plans in this list.</p></div>
            )}

            {plans.map((p) => (
                <div key={p.id} className={`plan-card ${p.overdue ? 'overdue' : ''}`}>
                    <div className="plan-head">
                        <strong>{p.title}</strong>
                        <span className={`plan-status ${p.status}`}>{p.status}</span>
                        <span style={{ flex: 1 }} />
                        <span className={`prog-status ${p.progressStatus}`}>
                            {PROGRESS_LABELS[p.progressStatus]}
                        </span>
                    </div>

                    <p className="muted">
                        {p.agentName} ({p.employeeCode}) · Focus: {FOCUS_LABELS[p.focusArea]}
                    </p>
                    <p>{p.trainingPlan}</p>

                    <div className="plan-scores">
                        <span>Start <strong>{p.baselineScore}</strong></span>
                        <span>→</span>
                        <span>{p.status === 'ACTIVE' ? 'Now' : 'Final'}{' '}
                            <strong>{p.currentScore === null ? '-' : p.currentScore}</strong>
                            {p.scoreChange !== null && (
                                <span className="muted"> ({p.scoreChange > 0 ? '+' : ''}{p.scoreChange})</span>
                            )}
                        </span>
                        <span>→</span>
                        <span>Target <strong>{p.targetScore}</strong></span>
                    </div>

                    <div className="progress">
                        <div style={{ width: `${p.progressPercent ?? 0}%` }} />
                    </div>
                    <div className="plan-foot">
                        <span className="muted">
                            {p.progressPercent === null ? 'No progress data yet' : `${p.progressPercent}% of the way to the target`}
                        </span>
                        <span className={p.overdue ? 'error' : 'muted'}>
                            {p.status !== 'ACTIVE'
                                ? (p.completedAt ? `Closed ${new Date(p.completedAt).toLocaleDateString()}` : '')
                                : p.overdue
                                    ? `Overdue by ${Math.abs(p.daysLeft)} days`
                                    : `${p.daysLeft} days left (due ${p.dueDate})`}
                        </span>
                    </div>

                    {p.notes && <p className="muted">Note: {p.notes}</p>}

                    {p.status === 'ACTIVE' && (
                        <div className="plan-actions">
                            <button className="small" onClick={() => handleClose(p, 'complete')}>Complete</button>
                            <button className="small danger" onClick={() => handleClose(p, 'cancel')}>Cancel plan</button>
                        </div>
                    )}
                </div>
            ))}
        </div>
    )
}