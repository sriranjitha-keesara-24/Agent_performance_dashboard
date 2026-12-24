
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


// Call Logs apis

export function getCalls(token, filters, page) {
  const params = new URLSearchParams({ page, size: 15 })
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value)
  })
  return request(`/api/calls?${params.toString()}`, token)
}

// Upload calls logs CSV file apis

export async function uploadCalls(token, file) {
  const formData = new FormData()
  formData.append('file', file)

  // Do not set Content-Type here: the browser adds it with the correct boundary
  const response = await fetch('/api/calls/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  })

  if (response.status === 401) throw new Error('UNAUTHORIZED')
  if (response.status === 413) throw new Error('File is too large. The limit is 5 MB.')
  if (response.status === 400) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.message || 'Invalid file')
  }
  if (!response.ok) throw new Error('Server error. Check the backend terminal.')
  return response.json()
}

// Dashboard Apis

function rangeQuery(from, to) {
  const params = new URLSearchParams()
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  return params
}

export const getDashboardSummary = (token, from, to) =>
  request(`/api/dashboard/summary?${rangeQuery(from, to)}`, token)

export const getDashboardTrend = (token, from, to, groupBy) => {
  const params = rangeQuery(from, to)
  params.set('groupBy', groupBy)
  return request(`/api/dashboard/trend?${params}`, token)
}

export const getDashboardQueues = (token, from, to) =>
  request(`/api/dashboard/queues?${rangeQuery(from, to)}`, token)


// Agent Performance Apis
export function getAgentPerformance(token, from, to) {
  const params = new URLSearchParams()
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  return request(`/api/performance/agents?${params}`, token)
}

