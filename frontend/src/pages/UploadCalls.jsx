import { useState } from 'react'
import { uploadCalls } from '../api'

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
    <div>
      <form className="upload-box" onSubmit={handleUpload}>
        <h3>Upload call records</h3>
        <p className="muted">
          Required columns: call_id, agent_code, queue_name, call_start, wait_seconds,
          duration_seconds, status. Optional: customer_phone, resolved_first_call.
          Date format: 2026-12-22 14:30:00. Maximum file size: 5 MB.
        </p>
        <input type="file" accept=".csv" onChange={handleFileChange} />
        <button type="submit" disabled={uploading || !file}>
          {uploading ? 'Uploading...' : 'Upload'}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {result && (
        <>
          <div className="summary">
            <div className="stat"><span>{result.totalRows}</span>Total rows</div>
            <div className="stat good"><span>{result.savedRows}</span>Saved</div>
            <div className="stat warn"><span>{result.duplicateRows}</span>Duplicates</div>
            <div className="stat bad"><span>{result.invalidRows}</span>Invalid</div>
          </div>

          {result.errors.length > 0 && (
            <>
              <h3>Rows that were not saved</h3>
              {result.errorsTruncated && (
                <p className="muted">Showing the first {result.errors.length} problems only.</p>
              )}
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
            </>
          )}

          {result.errors.length === 0 && (
            <p className="success">All rows were saved. Check them in the Call Logs tab.</p>
          )}
        </>
      )}
    </div>
  )
}