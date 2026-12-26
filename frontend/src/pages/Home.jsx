import { useCallback, useEffect, useState } from 'react'
import { getMe, getAlertCount } from '../api'
import Dashboard from './Dashboard'
import AgentPerformance from './AgentPerformance'
import ImprovementCompare from './ImprovementCompare'
import Growth from './Growth'
import Reports from './Reports'
import Anomalies from './Anomalies'
import Improvement from './Improvement'
import Staffing from './Staffing'
import Satisfaction from './Satisfaction'
import Alerts from './Alerts'
import Agents from './Agents'
import Queues from './Queues'
import CallLogs from './CallLogs'
import UploadCalls from './UploadCalls'
import DataQuality from './DataQuality'
import Activity from './Activity'

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'performance', label: 'Agent Performance' },
  { id: 'compare', label: 'Compare' },
  { id: 'growth', label: 'Growth' },
  { id: 'reports', label: 'Reports' },
  { id: 'anomalies', label: 'Anomalies' },
  { id: 'improvement', label: 'Improvement' },
  { id: 'staffing', label: 'Staffing' },
  { id: 'satisfaction', label: 'Satisfaction' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'agents', label: 'Agents' },
  { id: 'queues', label: 'Queues' },
  { id: 'calls', label: 'Call Logs' },
  { id: 'upload', label: 'Upload CSV' },
  { id: 'quality', label: 'Data Quality' },
  { id: 'activity', label: 'Activity' },
]

export default function Home({ token, onLogout }) {
  const [email, setEmail] = useState('')
  const [tab, setTab] = useState('dashboard')
  const [openAlerts, setOpenAlerts] = useState(0)

  useEffect(() => {
    getMe(token).then((data) => setEmail(data.email)).catch(onLogout)
  }, [token, onLogout])

  const refreshAlertCount = useCallback(() => {
    getAlertCount(token)
      .then((data) => setOpenAlerts(data.open))
      .catch(() => { })
  }, [token])

  // Check the bell now, then once every minute
  useEffect(() => {
    refreshAlertCount()
    const timer = setInterval(refreshAlertCount, 60000)
    return () => clearInterval(timer)
  }, [refreshAlertCount])

  return (
    <div className="page">
      <header className="topbar">
        <strong>Agent Performance Analytics</strong>
        <span>{email}</span>
        <button className="bell" onClick={() => setTab('alerts')}
          title={`${openAlerts} open alerts`}>
          🔔
          {openAlerts > 0 && <span className="bell-count">{openAlerts}</span>}
        </button>
        <button className="small" onClick={onLogout}>Logout</button>
      </header>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'tab active' : 'tab'}
            onClick={() => setTab(t.id)}>
            {t.label}
            {t.id === 'alerts' && openAlerts > 0 && <span className="tab-count">{openAlerts}</span>}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && <Dashboard token={token} onLogout={onLogout} />}
      {tab === 'performance' && <AgentPerformance token={token} onLogout={onLogout} />}
      {tab === 'compare' && <ImprovementCompare token={token} onLogout={onLogout} />}
      {tab === 'growth' && <Growth token={token} onLogout={onLogout} />}
      {tab === 'reports' && <Reports token={token} onLogout={onLogout} />}
      {tab === 'anomalies' && <Anomalies token={token} onLogout={onLogout} />}
      {tab === 'improvement' && <Improvement token={token} onLogout={onLogout} />}
      {tab === 'staffing' && <Staffing token={token} onLogout={onLogout} />}
      {tab === 'satisfaction' && <Satisfaction token={token} onLogout={onLogout} />}
      {tab === 'alerts' && <Alerts token={token} onLogout={onLogout} onChanged={refreshAlertCount} />}
      {tab === 'agents' && <Agents token={token} onLogout={onLogout} />}
      {tab === 'queues' && <Queues token={token} onLogout={onLogout} />}
      {tab === 'calls' && <CallLogs token={token} onLogout={onLogout} />}
      {tab === 'upload' && <UploadCalls token={token} onLogout={onLogout} />}
      {tab === 'quality' && <DataQuality token={token} onLogout={onLogout} />}
      {tab === 'activity' && <Activity token={token} onLogout={onLogout} />}
    </div>
  )
}