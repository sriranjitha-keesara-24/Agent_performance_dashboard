import { useState } from 'react'
import { uploadCalls } from '../api'
import { EmptyState } from '../components/ui'

export default function UploadCalls({ token, onLogout }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  function handleFileChange(event) {
    setFile(event.target.files[0] || null)
    setResult(null)
    setError('')
  }

  async function handleUpload(event) {
    event.preventDefault()
    if (!file) {
      setError('Please choose a CSV file first')
      return
    }
    setUploading(true)
    setError('')
    setResult(null)
    try {
      const data = await uploadCalls(token, file)
      setResult(data)
    } catch (err) {
      if (err.message === 'UNAUTHORIZED') onLogout()
      else setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="page-stack">
      <form className="upload-box" onSubmit={handleUpload}>
        <h3>Upload call records</h3>
        <p className="muted" style={{ maxWidth: '620px' }}>
          Required columns: <code>call_id</code>, <code>agent_code</code>, <code>queue_name</code>,{' '}
          <code>call_start</code>, <code>wait_seconds</code>, <code>duration_seconds</code>, <code>status</code>.
          Optional: <code>customer_phone</code>, <code>resolved_first_call</code>.
          Date format: <code>2026-12-22 14:30:00</code>. Max size: 5 MB.
        </p>
        <div className="upload-controls">
          <input type="file" accept=".csv" onChange={handleFileChange} />
          <button type="submit" disabled={uploading || !file}>
            {uploading ? 'Uploading...' : 'Upload CSV'}
          </button>
        </div>
      </form>

      {error && <div className="banner error">{error}</div>}

      {result && (
        <>
          <div className="kpis-auto">
            <div className="kpi-card">
              <span className="kpi-label">Total rows</span>
              <span className="kpi-value">{result.totalRows}</span>
            </div>
            <div className="kpi-card good">
              <span className="kpi-label">Saved</span>
              <span className="kpi-value">{result.savedRows}</span>
            </div>
            <div className="kpi-card warn">
              <span className="kpi-label">Duplicates</span>
              <span className="kpi-value">{result.duplicateRows}</span>
            </div>
            <div className="kpi-card bad">
              <span className="kpi-label">Invalid</span>
              <span className="kpi-value">{result.invalidRows}</span>
            </div>
          </div>

          {result.errors.length > 0 ? (
            <div className="table-card">
              <div style={{ padding: '16px 20px 12px' }}>
                <h3>Rows that were not saved</h3>
                {result.errorsTruncated && (
                  <p className="small-muted" style={{ marginTop: '4px' }}>
                    Showing the first {result.errors.length} problems only.
                  </p>
                )}
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Row</th><th>Call ID</th><th>Problem</th></tr>
                  </thead>
                  <tbody>
                    {result.errors.map((e, i) => (
                      <tr key={i}>
                        <td>{e.row}</td>
                        <td>{e.callId || '-'}</td>
                        <td>{e.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="banner success">
              All rows were saved. Check them in the Call Logs tab.
            </div>
          )}
        </>
      )}

      {!result && !error && (
        <div className="card">
          <EmptyState title="No upload run yet" description="Select a CSV file above to validate and import call records." />
        </div>
      )}
    </div>
  )
}
