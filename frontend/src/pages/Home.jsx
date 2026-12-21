import { useEffect, useState } from 'react'
import { getMe } from '../api'

export default function Home({ token, onLogout }) {
  const [email, setEmail] = useState('')

  useEffect(() => {
    getMe(token).then((data) => setEmail(data.email)).catch(onLogout)
  }, [token, onLogout])

  return (
    <div className="card">
      <h2>Dashboard</h2>
      <p>Logged in as {email}</p>
      <button onClick={onLogout}>Logout</button>
    </div>
  )
}