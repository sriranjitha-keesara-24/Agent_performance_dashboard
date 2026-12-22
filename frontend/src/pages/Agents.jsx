import { useEffect, useState } from 'react'
import { getAgents, saveAgent, deleteAgent } from '../api'

const STATUSES = ['AVAILABLE', 'ON_CALL', 'BREAK', 'OFFLINE']
const EMPTY = { employeeCode: '', fullName: '', email: '', status: 'AVAILABLE' }

export default function Agents({ token, onLogout }) {
    const [agents, setAgents] = useState([])
    const [search, setSearch] = useState('')
    const [page, setPage] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [form, setForm] = useState(null)
    const [editingId, setEditingId] = useState(null)
    const [error, setError] = useState('')
    const [reload, setReload] = useState(0)

    useEffect(() => {
        getAgents(token, search, page)
            .then((data) => {
                setAgents(data.content)
                setTotalPages(data.page.totalPages)
            })
            .catch((err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message)))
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

    async function handleDelete(agent) {
        if (!window.confirm(`Remove ${agent.fullName}?`)) return
        try {
            await deleteAgent(token, agent.id)
            setReload((n) => n + 1)
        } catch (err) {
            if (err.message === 'UNAUTHORIZED') onLogout()
            else setError(err.message)
        }
    }

    const setField = (name) => (e) => setForm({ ...form, [name]: e.target.value })

    return (
        <div>
            <div className="toolbar">
                <input placeholder="Search agent name..." value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(0) }} />
                <button onClick={openAdd}>+ Add Agent</button>
            </div>

            {error && <p className="error">{error}</p>}

            {form && (
                <form className="agent-form" onSubmit={handleSave}>
                    <input placeholder="Employee code" value={form.employeeCode}
                        onChange={setField('employeeCode')} maxLength={20} required />
                    <input placeholder="Full name" value={form.fullName}
                        onChange={setField('fullName')} maxLength={100} required />
                    <input type="email" placeholder="Email" value={form.email}
                        onChange={setField('email')} required />
                    <select value={form.status} onChange={setField('status')}>
                        {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <button type="submit">{editingId ? 'Update' : 'Save'}</button>
                    <button type="button" className="secondary" onClick={() => setForm(null)}>Cancel</button>
                </form>
            )}

            <table>
                <thead>
                    <tr><th>Code</th><th>Name</th><th>Email</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                    {agents.map((a) => (
                        <tr key={a.id}>
                            <td>{a.employeeCode}</td>
                            <td>{a.fullName}</td>
                            <td>{a.email}</td>
                            <td><span className={`badge ${a.status}`}>{a.status}</span></td>
                            <td>
                                <button className="small" onClick={() => openEdit(a)}>Edit</button>{' '}
                                <button className="small danger" onClick={() => handleDelete(a)}>Delete</button>
                            </td>
                        </tr>
                    ))}
                    {agents.length === 0 && <tr><td colSpan="5">No agents found</td></tr>}
                </tbody>
            </table>

            <div className="pager">
                <button className="small" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
                <span>Page {totalPages === 0 ? 0 : page + 1} of {totalPages}</span>
                <button className="small" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
        </div>
    )
}