export async function login(email, password) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (response.status === 401) throw new Error('Invalid email or password')
  if (!response.ok) throw new Error('Server error. Is the backend running?')
  return response.json()
}

export async function getMe(token) {
  const response = await fetch('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok) throw new Error('Session expired')
  return response.json()
}

export async function register(fullName, email, password) {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName, email, password }),
  })
  if (response.status === 409) throw new Error('Email already registered')
  if (response.status === 400) throw new Error('Please check your details')
  if (!response.ok) throw new Error('Server error. Is the backend running?')
  return response.json()
}