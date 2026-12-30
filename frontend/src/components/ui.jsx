import { useState } from 'react'
import { formatLabel } from '../utils/labels'

export function StatusBadge({ value, label }) {
  if (!value && !label) return null
  return (
    <span className={`badge ${value || ''}`}>
      {label || formatLabel(value)}
    </span>
  )
}

export function EmptyState({ title = 'Nothing to show', description }) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M9 12h6" />
        </svg>
      </div>
      <div className="empty-title">{title}</div>
      {description && <div className="empty-desc">{description}</div>}
    </div>
  )
}

export function LoadingSkeleton({ variant = 'table' }) {
  if (variant === 'kpis') {
    return (
      <div className="kpis">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton skeleton-kpi" />
        ))}
      </div>
    )
  }
  if (variant === 'chart') {
    return <div className="skeleton skeleton-chart" />
  }
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div className="skeleton skeleton-line" style={{ width: '35%' }} />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton skeleton-line" style={{ width: '80%' }} />
    </div>
  )
}

export function Pagination({ page, totalPages, onPageChange }) {
  return (
    <div className="pager">
      <span>Page {totalPages === 0 ? 0 : page + 1} of {totalPages}</span>
      <div className="pager-actions">
        <button className="small secondary" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
          Previous
        </button>
        <button className="small secondary" disabled={page + 1 >= totalPages} onClick={() => onPageChange(page + 1)}>
          Next
        </button>
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onCancel }) {
  if (!open) return null
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onCancel}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p className="muted">{message}</p>
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
          <button type="button" className={danger ? 'danger' : ''} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

export function PromptDialog({ open, title, label, placeholder, confirmLabel = 'Submit', danger = false, onConfirm, onCancel }) {
  const [value, setValue] = useState('')
  if (!open) return null

  function handleSubmit(e) {
    e.preventDefault()
    onConfirm(value)
    setValue('')
  }

  function handleClose() {
    setValue('')
    onCancel()
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={handleClose}>
      <form className="modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h3>{title}</h3>
        <div className="form-field">
          <label>{label}</label>
          <textarea
            rows={3}
            placeholder={placeholder}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
          />
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={handleClose}>Cancel</button>
          <button type="submit" className={danger ? 'danger' : ''}>{confirmLabel}</button>
        </div>
      </form>
    </div>
  )
}
