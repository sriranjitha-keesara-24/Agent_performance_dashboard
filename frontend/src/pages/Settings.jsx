import { useEffect, useState } from 'react'
import { getProfile, updateProfile, changePassword } from '../api'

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

    if (!profile) return <p className={error ? 'error' : 'muted'}>{error || 'Loading...'}</p>

    return (
        <div className="settings">
            {message && <p className="success">{message}</p>}
            {error && <p className="error">{error}</p>}

            <form className="chart-card plan-form" onSubmit={saveName}>
                <h3>Profile</h3>
                <p className="muted">{profile.email} · {profile.role}</p>
                <label>Full name
                    <input value={name} onChange={(e) => setName(e.target.value)} maxLength="100" required />
                </label>
                <div><button className="small" type="submit">Save name</button></div>
            </form>

            <form className="chart-card plan-form" onSubmit={savePassword}>
                <h3>Change password</h3>
                <label>Current password <input {...field('current')} /></label>
                <label>New password <input {...field('next')} minLength="8" /></label>
                <label>Confirm new password <input {...field('confirm')} /></label>
                <div><button className="small" type="submit">Change password</button></div>
            </form>
        </div>
    )
}