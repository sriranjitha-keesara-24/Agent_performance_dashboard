import { useCallback, useState } from 'react'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [showRegister, setShowRegister] = useState(false)

  const handleLogin = (newToken) => {
    localStorage.setItem('token', newToken)
    setToken(newToken)
  }

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token')
    setToken(null)
  }, [])

  if (token) return <Home token={token} onLogout={handleLogout} />

  return (
    <div className="auth-split">
      <div className="auth-left">
        <div className="auth-left-inner">
          <div className="auth-logo-row">
            <span className="brand-mark">AA</span>
            <span>Agent Performance Analytics</span>
          </div>
          <h1 className="auth-headline">
            Real-time call center visibility, built for supervisors.
          </h1>
          <p className="auth-desc">
            Monitor queue health, track agent FCR and handle times, spot anomalies early,
            and guide coaching plans from one unified workspace.
          </p>
          <ul className="auth-points">
            <li><span className="auth-dot" />Live KPIs, call trends, and queue volume breakdowns</li>
            <li><span className="auth-dot" />Automated SLA alerts, CSAT tracking, and staffing insights</li>
            <li><span className="auth-dot" />Period-over-period agent scoring and coaching plans</li>
          </ul>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card">
          {showRegister
            ? <Register onRegistered={() => setShowRegister(false)} />
            : <Login onLogin={handleLogin} />}
          <div className="auth-switch">
            {showRegister ? 'Already have an account? ' : 'Need a supervisor account? '}
            <button
              type="button"
              className="auth-switch-btn"
              onClick={() => setShowRegister(!showRegister)}
            >
              {showRegister ? 'Sign in' : 'Create an account'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
