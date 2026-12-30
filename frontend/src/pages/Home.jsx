import { useCallback, useEffect, useRef, useState } from 'react'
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
import Settings from './Settings'

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'alerts', label: 'Alerts' },
      { id: 'activity', label: 'Activity' },
    ],
  },
  {
    label: 'Performance',
    items: [
      { id: 'performance', label: 'Agent Performance' },
      { id: 'compare', label: 'Compare' },
      { id: 'growth', label: 'Growth' },
      { id: 'improvement', label: 'Improvement' },
      { id: 'satisfaction', label: 'Satisfaction' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { id: 'agents', label: 'Agents' },
      { id: 'queues', label: 'Queues' },
      { id: 'staffing', label: 'Staffing' },
      { id: 'anomalies', label: 'Anomalies' },
    ],
  },
  {
    label: 'Data',
    items: [
      { id: 'calls', label: 'Call Logs' },
      { id: 'upload', label: 'Upload CSV' },
      { id: 'quality', label: 'Data Quality' },
      { id: 'reports', label: 'Reports' },
      { id: 'settings', label: 'Settings' },
    ],
  },
]

const ALL_TABS = NAV_GROUPS.flatMap((g) => g.items)

// Inline SVG icon paths (one icon per item, zero extra dependencies)
const ICONS = {
  dashboard: 'M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z',
  performance: 'M5 21V10M12 21V3M19 21v-7',
  compare: 'M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7',
  growth: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  reports: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7',
  anomalies: 'M12 3 2 20h20zM12 10v4M12 17v.5',
  improvement: 'M12 21a9 9 0 1 0-9-9M12 16a4 4 0 1 0-4-4M3 21l9-9',
  staffing: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4',
  satisfaction: 'm12 3 3 6 6 1-4.5 4.5 1 6.5-5.5-3-5.5 3 1-6.5L3 10l6-1z',
  alerts: 'M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  agents: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  queues: 'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',
  calls: 'M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  quality: 'M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6zM8.5 12l2.5 2.5 4.5-5',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  settings: 'M4 6h10M18 6h2M14 4v4M4 12h4M12 12h8M8 10v4M4 18h10M18 18h2M14 16v4',
  menu: 'M4 6h16M4 12h16M4 18h16',
  chevron: 'm6 9 6 6 6-6',
}

const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
)

export default function Home({ token, onLogout }) {
  const [email, setEmail] = useState('')
  const [tab, setTab] = useState('dashboard')
  const [openAlerts, setOpenAlerts] = useState(0)
  const [collapsed, setCollapsed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef(null)

  const toggleMenu = () => (window.matchMedia('(max-width: 768px)').matches
    ? setMenuOpen((v) => !v)
    : setCollapsed((v) => !v))

  useEffect(() => {
    getMe(token)
      .then((data) => setEmail(data.email))
      .catch((err) => {
        if (err.message === 'UNAUTHORIZED') onLogout()
      })
  }, [token, onLogout])

  const refreshAlertCount = useCallback(() => {
    getAlertCount(token)
      .then((data) => setOpenAlerts(data.open))
      .catch(() => { })
  }, [token])

  useEffect(() => {
    refreshAlertCount()
    const timer = setInterval(refreshAlertCount, 60000)
    return () => clearInterval(timer)
  }, [refreshAlertCount])

  useEffect(() => {
    const closeMenu = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', closeMenu)
    return () => document.removeEventListener('mousedown', closeMenu)
  }, [])

  const currentTab = ALL_TABS.find((t) => t.id === tab)
  const initials = email ? email.charAt(0).toUpperCase() : 'U'

  return (
    <div className={`app-shell ${collapsed ? 'collapsed' : ''} ${menuOpen ? 'mobile-open' : ''}`}>
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="sidebar-brand">
          <span className="brand-mark">AA</span>
          <span className="brand-text">Agent Analytics</span>
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="nav-group">
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={tab === item.id ? 'nav-item active' : 'nav-item'}
                  title={item.label}
                  aria-current={tab === item.id ? 'page' : undefined}
                  onClick={() => {
                    setTab(item.id)
                    setMenuOpen(false)
                  }}
                >
                  <Icon name={item.id} />
                  <span className="nav-label">{item.label}</span>
                  {item.id === 'alerts' && openAlerts > 0 && (
                    <span className="nav-badge">{openAlerts}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="scrim" onClick={() => setMenuOpen(false)} />

      <div className="main-shell">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleMenu}
            aria-label="Toggle sidebar"
          >
            <Icon name="menu" />
          </button>

          <h1 className="topbar-title">{currentTab?.label}</h1>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setTab('alerts')}
            title={`${openAlerts} open alerts`}
            aria-label="Alerts"
          >
            <Icon name="alerts" />
            {openAlerts > 0 && <span className="bell-dot">{openAlerts}</span>}
          </button>

          <div className="user-menu" ref={userMenuRef}>
            <button
              type="button"
              className="user-trigger"
              onClick={() => setUserMenuOpen((v) => !v)}
              aria-expanded={userMenuOpen}
            >
              <span className="user-avatar">{initials}</span>
              <span className="user-email">{email || 'Supervisor'}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={ICONS.chevron} />
              </svg>
            </button>

            {userMenuOpen && (
              <div className="user-dropdown">
                <div className="user-dropdown-header">
                  <div className="small-muted">Signed in as</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, wordBreak: 'break-all' }}>
                    {email || 'Supervisor'}
                  </div>
                </div>
                <button
                  type="button"
                  className="user-dropdown-item"
                  onClick={() => {
                    setTab('settings')
                    setUserMenuOpen(false)
                  }}
                >
                  Account Settings
                </button>
                <button
                  type="button"
                  className="user-dropdown-item danger-text"
                  onClick={() => {
                    setUserMenuOpen(false)
                    onLogout()
                  }}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="main-content">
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
          {tab === 'settings' && <Settings token={token} onLogout={onLogout} />}
        </main>
      </div>
    </div>
  )
}
