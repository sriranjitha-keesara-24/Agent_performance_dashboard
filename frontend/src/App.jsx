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
    <div style={{ textAlign: 'center' }}>
      {showRegister
        ? <Register onRegistered={() => setShowRegister(false)} />
        : <Login onLogin={handleLogin} />}
      <button onClick={() => setShowRegister(!showRegister)}>
        {showRegister ? 'Back to Login' : 'Create an account'}
      </button>
    </div>
  )
}