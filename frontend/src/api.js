
// Authentication API calls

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

// Agent API Calls
async function request(path, token, options = {}, conflictMessage = 'Already exists') {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
  if (response.status === 401) throw new Error('UNAUTHORIZED')
  if (response.status === 409) throw new Error(conflictMessage)
  if (response.status === 400) throw new Error('Please check the details')
  if (!response.ok) throw new Error('Server error')
  return response.status === 204 ? null : response.json()
}

// Agent API calls

const AGENT_CONFLICT = 'Employee code or email already exists'

export const getAgents = (token, search, page) =>
  request(`/api/agents?search=${encodeURIComponent(search)}&page=${page}&size=10`, token)

export const saveAgent = (token, agent, id) =>
  request(id ? `/api/agents/${id}` : '/api/agents', token, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(agent),
  }, AGENT_CONFLICT)

export const deleteAgent = (token, id) =>
  request(`/api/agents/${id}`, token, { method: 'DELETE' })

// Queue API calls
const QUEUE_CONFLICT = 'Queue name already exists'

export const getQueues = (token) => request('/api/queues', token)

export const getAllAgents = (token) =>
  request('/api/agents?search=&page=0&size=100', token)

export const saveQueue = (token, queue, id) =>
  request(id ? `/api/queues/${id}` : '/api/queues', token, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(queue),
  }, QUEUE_CONFLICT)

export const deleteQueue = (token, id) =>
  request(`/api/queues/${id}`, token, { method: 'DELETE' })

export const getInactiveQueues = (token) => request('/api/queues/inactive', token)

export const reactivateQueue = (token, id) =>
  request(`/api/queues/${id}/activate`, token, { method: 'PUT' })