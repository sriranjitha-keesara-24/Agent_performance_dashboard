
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
  let response
  try {
    response = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch {
    throw new Error('Unable to reach server. Is the backend running?')
  }
  if (response.status === 401) throw new Error('UNAUTHORIZED')
  if (!response.ok) throw new Error('Unable to verify session')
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
  let response
  try {
    response = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    })
  } catch {
    throw new Error('Unable to reach server. Is the backend running?')
  }
  if (response.status === 401) throw new Error('UNAUTHORIZED')
  if (response.status === 403) throw new Error("You don't have permission")
  if (response.status === 409) throw new Error(conflictMessage)
  if (response.status === 400 || response.status === 404) {
    const body = await response.json().catch(() => null)
    const text = body?.message
    throw new Error(text && text.length < 200
      ? text
      : response.status === 404 ? 'Not found' : 'Please check the details')
  }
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
  let response
  try {
    response = await fetch('/api/calls/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    })
  } catch {
    throw new Error('Unable to reach server. Is the backend running?')
  }

  if (response.status === 401) throw new Error('UNAUTHORIZED')
  if (response.status === 403) throw new Error("You don't have permission")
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


// Customer Satisfaction

function feedbackRange(from, to) {
  const params = new URLSearchParams()
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  return params
}

export const getFeedbackSummary = (token, from, to) =>
  request(`/api/feedback/summary?${feedbackRange(from, to)}`, token)

export const getFeedbackByAgent = (token, from, to) =>
  request(`/api/feedback/agents?${feedbackRange(from, to)}`, token)

export function getFeedbackList(token, from, to, agentId, rating, page) {
  const params = feedbackRange(from, to)
  params.set('page', page)
  params.set('size', 10)
  if (agentId) params.set('agentId', agentId)
  if (rating) params.set('rating', rating)
  return request(`/api/feedback?${params}`, token)
}

// Alerts Apis
export const getAlerts = (token, status) =>
  request(status ? `/api/alerts?status=${status}` : '/api/alerts', token)

export const getAlertCount = (token) => request('/api/alerts/count', token)

export const evaluateAlerts = (token) =>
  request('/api/alerts/evaluate', token, { method: 'POST' })

export const acknowledgeAlert = (token, id) =>
  request(`/api/alerts/${id}/acknowledge`, token, { method: 'PUT' })


// Improvement Page APis

export const getCandidates = (token, threshold) =>
  request(`/api/improvement/candidates?threshold=${threshold}`, token)

export const getPlans = (token, status) =>
  request(status ? `/api/improvement/plans?status=${status}` : '/api/improvement/plans', token)

export const createPlan = (token, plan) =>
  request('/api/improvement/plans', token,
    { method: 'POST', body: JSON.stringify(plan) },
    'This agent already has an active improvement plan')

export const completePlan = (token, id, notes) =>
  request(`/api/improvement/plans/${id}/complete`, token,
    { method: 'PUT', body: JSON.stringify({ notes: notes || null }) })

export const cancelPlan = (token, id, notes) =>
  request(`/api/improvement/plans/${id}/cancel`, token,
    { method: 'PUT', body: JSON.stringify({ notes: notes || null }) })


// Reports API
export const getReport = (token, type, period, date) =>
  request(`/api/reports?type=${type}&period=${period}&date=${date}`, token)

// Anomaly API
export const getAnomalies = (token) => request('/api/anomalies', token)

// Staffing

export const getStaffing = (token) => request('/api/staffing', token)

// Shift Apis

export const getShifts = (token) => request('/api/shifts', token)
export const saveShift = (token, shift) =>
  request('/api/shifts', token, { method: 'POST', body: JSON.stringify(shift) },
    'This agent already has a shift on that day')
export const deleteShift = (token, id) =>
  request(`/api/shifts/${id}`, token, { method: 'DELETE' })


// Growth Apis

export const getGrowth = (token, agentId) => request(`/api/growth/${agentId}`, token)

// Quality apis

export const getDataQuality = (token) => request('/api/data-quality', token)

// Activity.jsx

export const getAuditLogs = (token) => request('/api/audit-logs', token)

export const getStatusHistory = (token, agentId) =>
  request(`/api/agents/${agentId}/status-history`, token)

export const changeAgentStatus = (token, agentId, status) =>
  request(`/api/agents/${agentId}/status?value=${status}`, token, { method: 'PUT' })

// Settings Apis

export const getProfile = (token) => request('/api/settings', token)
export const updateProfile = (token, fullName) =>
  request('/api/settings/profile', token, { method: 'PUT', body: JSON.stringify({ fullName }) })
export const changePassword = (token, currentPassword, newPassword) =>
  request('/api/settings/password', token,
    { method: 'PUT', body: JSON.stringify({ currentPassword, newPassword }) })