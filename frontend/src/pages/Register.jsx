import { useState } from 'react'
import { register } from '../api'

export default function Register({ onRegistered }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register(fullName, email, password)
      onRegistered()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="auth-card-head">
        <h2>Create account</h2>
        <p className="muted">Register a new supervisor account.</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="reg-name">Full name</label>
          <input
            id="reg-name"
            placeholder="Alex Morgan"
            value={fullName}
            maxLength={100}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="reg-email">Email</label>
          <input
            id="reg-email"
            type="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="reg-password">Password (min 8 characters)</label>
          <input
            id="reg-password"
            type="password"
            placeholder="••••••••"
            value={password}
            minLength={8}
            maxLength={72}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && <div className="banner error">{error}</div>}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </>
  )
}
