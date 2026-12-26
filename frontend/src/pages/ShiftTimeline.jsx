import { useEffect, useState } from 'react'
import { getShifts, saveShift, deleteShift, getAllAgents } from '../api'

const HOURS = Array.from({ length: 24 }, (_, i) => i)

export default function ShiftTimeline({ token, onLogout, day, onChanged }) {
    const [shifts, setShifts] = useState([])
    const [agents, setAgents] = useState([])
    const [form, setForm] = useState({ agentId: '', startHour: 9, endHour: 18, breakHour: 13 })
    const [error, setError] = useState('')

    const fail = (err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message))
    const load = () => getShifts(token).then(setShifts).catch(fail)

    useEffect(() => {
        load()
        getAllAgents(token).then((page) => setAgents(page.content)).catch(fail)
    }, [token])

    async function run(action) {
        setError('')
        try {
            await action()
            await load()
            onChanged()
        } catch (err) {
            fail(err)
        }
    }

    function add(e) {
        e.preventDefault()
        run(() => saveShift(token, { ...form, agentId: Number(form.agentId), dayOfWeek: day }))
    }

    const field = (name) => ({
        value: form[name],
        onChange: (e) => setForm({ ...form, [name]: Number(e.target.value) }),
    })

    return (
        <div className="chart-card">
            <h3>Shift timeline: {day}</h3>
            <form className="filters" onSubmit={add}>
                <select {...field('agentId')} required>
                    <option value="">Choose agent</option>
                    {agents.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}
                </select>
                <label>Start <input type="number" min="0" max="23" {...field('startHour')} /></label>
                <label>End <input type="number" min="1" max="24" {...field('endHour')} /></label>
                <label>Break at <input type="number" min="0" max="23" {...field('breakHour')} /></label>
                <button className="small" type="submit">Add shift</button>
            </form>
            {error && <p className="error">{error}</p>}

            <div className="table-wrap">
                <table className="timeline">
                    <thead>
                        <tr><th>Agent</th>{HOURS.map((h) => <th key={h}>{h}</th>)}<th></th></tr>
                    </thead>
                    <tbody>
                        {shifts.filter((s) => s.dayOfWeek === day).map((s) => (
                            <tr key={s.id}>
                                <td>{agents.find((a) => a.id === s.agentId)?.fullName}</td>
                                {HOURS.map((h) => {
                                    const inShift = h >= s.startHour && h < s.endHour
                                    const type = !inShift ? '' : h === s.breakHour ? 'rest' : 'work'
                                    return <td key={h} className={type}>{type === 'rest' ? 'B' : ''}</td>
                                })}
                                <td><button className="small" onClick={() => run(() => deleteShift(token, s.id))}>Remove</button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}