import { useEffect, useState } from 'react'
import { getShifts, saveShift, deleteShift, getAllAgents } from '../api'
import { EmptyState } from '../components/ui'
import { formatLabel } from '../utils/labels'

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const dayShifts = shifts.filter((s) => s.dayOfWeek === day)

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <h3>Shift timeline: {formatLabel(day)}</h3>

      <form className="filters" onSubmit={add}>
        <select {...field('agentId')} required>
          <option value="">Choose agent</option>
          {agents.map((a) => <option key={a.id} value={a.id}>{a.fullName}</option>)}
        </select>
        <label className="label-text" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          Start <input type="number" min="0" max="23" style={{ width: '72px' }} {...field('startHour')} />
        </label>
        <label className="label-text" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          End <input type="number" min="1" max="24" style={{ width: '72px' }} {...field('endHour')} />
        </label>
        <label className="label-text" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          Break at <input type="number" min="0" max="23" style={{ width: '72px' }} {...field('breakHour')} />
        </label>
        <button type="submit">Add shift</button>
      </form>

      {error && <div className="banner error">{error}</div>}

      {dayShifts.length === 0 ? (
        <EmptyState title="No shifts scheduled" description={`Add a shift above for ${formatLabel(day)}.`} />
      ) : (
        <div className="table-wrap">
          <table className="timeline">
            <thead>
              <tr><th>Agent</th>{HOURS.map((h) => <th key={h}>{h}</th>)}<th /></tr>
            </thead>
            <tbody>
              {dayShifts.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 500 }}>{agents.find((a) => a.id === s.agentId)?.fullName || '-'}</td>
                  {HOURS.map((h) => {
                    const inShift = h >= s.startHour && h < s.endHour
                    const type = !inShift ? '' : h === s.breakHour ? 'rest' : 'work'
                    return <td key={h} className={type}>{type === 'rest' ? 'B' : ''}</td>
                  })}
                  <td>
                    <button type="button" className="small danger" onClick={() => run(() => deleteShift(token, s.id))}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
