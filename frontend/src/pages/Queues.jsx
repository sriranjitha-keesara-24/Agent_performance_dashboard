import { useEffect, useState } from 'react'
import {
    getQueues, getInactiveQueues, getAllAgents,
    saveQueue, deleteQueue, reactivateQueue,
} from '../api'

const EMPTY = { name: '', description: '', maxWaiting: 10, agentIds: [] }

export default function Queues({ token, onLogout }) {
    const [queues, setQueues] = useState([])
    const [inactive, setInactive] = useState([])
    const [allAgents, setAllAgents] = useState([])
    const [form, setForm] = useState(null)
    const [editingId, setEditingId] = useState(null)
    const [error, setError] = useState('')
    const [reload, setReload] = useState(0)

    useEffect(() => {
        Promise.all([getQueues(token), getInactiveQueues(token), getAllAgents(token)])
            .then(([queueList, inactiveList, agentPage]) => {
                setQueues(queueList)
                setInactive(inactiveList)
                setAllAgents(agentPage.content)
            })
            .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message)))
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

    async function handleDelete(queue) {
        if (!window.confirm(`Remove queue ${queue.name}?`)) return
        try {
            await deleteQueue(token, queue.id)
            setReload((n) => n + 1)
        } catch (err) {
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
        <div>
            <div className="toolbar">
                <span style={{ flex: 1 }} />
                <button onClick={openAdd}>+ Add Queue</button>
            </div>

            {error && <p className="error">{error}</p>}

            {form && (
                <form className="agent-form" onSubmit={handleSave}>
                    <input placeholder="Queue name" value={form.name} maxLength={100}
                        onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                    <input placeholder="Description" value={form.description} maxLength={255}
                        onChange={(e) => setForm({ ...form, description: e.target.value })} />
                    <input type="number" min="1" placeholder="Max waiting calls" value={form.maxWaiting}
                        onChange={(e) => setForm({ ...form, maxWaiting: e.target.value })} required />

                    <div className="checks">
                        <strong>Agents in this queue</strong>
                        {allAgents.map((a) => (
                            <label key={a.id}>
                                <input type="checkbox" checked={form.agentIds.includes(a.id)}
                                    onChange={() => toggleAgent(a.id)} />
                                {a.fullName} ({a.employeeCode})
                            </label>
                        ))}
                    </div>

                    <button type="submit">{editingId ? 'Update' : 'Save'}</button>
                    <button type="button" className="secondary" onClick={() => setForm(null)}>Cancel</button>
                </form>
            )}

            <table>
                <thead>
                    <tr><th>Name</th><th>Description</th><th>Max waiting</th><th>Agents</th><th>Actions</th></tr>
                </thead>
                <tbody>
                    {queues.map((q) => (
                        <tr key={q.id}>
                            <td>{q.name}</td>
                            <td>{q.description}</td>
                            <td>{q.maxWaiting}</td>
                            <td>{q.agents.length === 0 ? '-' : q.agents.map((a) => a.fullName).join(', ')}</td>
                            <td>
                                <button className="small" onClick={() => openEdit(q)}>Edit</button>{' '}
                                <button className="small danger" onClick={() => handleDelete(q)}>Delete</button>
                            </td>
                        </tr>
                    ))}
                    {queues.length === 0 && <tr><td colSpan="5">No active queues</td></tr>}
                </tbody>
            </table>

            {inactive.length > 0 && (
                <>
                    <h3>Removed queues</h3>
                    <table>
                        <thead>
                            <tr><th>Name</th><th>Description</th><th>Max waiting</th><th>Actions</th></tr>
                        </thead>
                        <tbody>
                            {inactive.map((q) => (
                                <tr key={q.id}>
                                    <td>{q.name}</td>
                                    <td>{q.description}</td>
                                    <td>{q.maxWaiting}</td>
                                    <td>
                                        <button className="small" onClick={() => handleReactivate(q)}>Reactivate</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </>
            )}
        </div>
    )
}