import { useEffect, useState } from 'react'
import { getProfile, updateProfile, changePassword } from '../api'
import { LoadingSkeleton, StatusBadge } from '../components/ui'

const EMPTY = { current: '', next: '', confirm: '' }

export default function Settings({ token, onLogout }) {
  const [profile, setProfile] = useState(null)
  const [name, setName] = useState('')
  const [passwords, setPasswords] = useState(EMPTY)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const fail = (err) => (err.message === 'UNAUTHORIZED' ? onLogout() : setError(err.message))

  useEffect(() => {
    getProfile(token)
      .then((data) => {
        setProfile(data)
        setName(data.fullName)
      })
      .catch(fail)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  async function save(e, action, done) {
    e.preventDefault()
    setError('')
    setMessage('')
    try {
      await action()
      setMessage(done)
    } catch (err) {
      fail(err)
    }
  }

  function saveName(e) {
    save(e, () => updateProfile(token, name), 'Name updated')
  }

  function savePassword(e) {
    if (passwords.next !== passwords.confirm) {
      e.preventDefault()
      setMessage('')
      setError('New passwords do not match')
      return
    }
    save(e, async () => {
      await changePassword(token, passwords.current, passwords.next)
      setPasswords(EMPTY)
    }, 'Password changed')
  }

  const field = (key) => ({
    type: 'password',
    required: true,
    value: passwords[key],
    onChange: (e) => setPasswords({ ...passwords, [key]: e.target.value }),
  })

  if (!profile) {
    return error ? <div className="banner error">{error}</div> : <LoadingSkeleton />
  }

  return (
    <div className="page-stack">
      {message && <div className="banner success">{message}</div>}
      {error && <div className="banner error">{error}</div>}

      <div className="settings-grid">
        <form className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} onSubmit={saveName}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h3>Profile</h3>
            <StatusBadge value="primary" label={profile.role} />
          </div>
          <p className="small-muted">{profile.email}</p>
          <div className="form-field">
            <label>Full name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength="100" required />
          </div>
          <div>
            <button type="submit">Save name</button>
          </div>
        </form>

        <form className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} onSubmit={savePassword}>
          <h3>Change password</h3>
          <div className="form-field">
            <label>Current password</label>
            <input {...field('current')} />
          </div>
          <div className="form-field">
            <label>New password</label>
            <input {...field('next')} minLength="8" />
          </div>
          <div className="form-field">
            <label>Confirm new password</label>
            <input {...field('confirm')} />
          </div>
          <div>
            <button type="submit">Change password</button>
          </div>
        </form>
      </div>
    </div>
  )
}
