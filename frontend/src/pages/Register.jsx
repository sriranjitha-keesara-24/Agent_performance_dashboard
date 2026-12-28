import { useState } from 'react'
import { register } from '../api'
import '../theme.css'

export default function Register({ onRegistered }) {
    const [fullName, setFullName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')

    async function handleSubmit(event) {
        event.preventDefault()
        setError('')
        try {
            await register(fullName, email, password)
            onRegistered()
        } catch (err) {
            setError(err.message)
        }
    }

    return (
        <form className="card" onSubmit={handleSubmit}>
            <h2>Create Account</h2>
            <input placeholder="Full name" value={fullName} maxLength={100}
                onChange={(e) => setFullName(e.target.value)} required />
            <input type="email" placeholder="Email" value={email}
                onChange={(e) => setEmail(e.target.value)} required />
            <input type="password" placeholder="Password (min 8 characters)" value={password}
                minLength={8} maxLength={72}
                onChange={(e) => setPassword(e.target.value)} required />
            {error && <p className="error">{error}</p>}
            <button type="submit">Register</button>
        </form>
    )
}