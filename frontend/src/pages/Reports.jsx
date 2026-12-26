import { useEffect, useState } from 'react'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { getReport } from '../api'

const fileName = (r) => `${r.title.replaceAll(' ', '-').toLowerCase()}-${r.from}`

// Quotes each value and stops Excel from running text as a formula
const csvCell = (value) => {
    const safe = /^[=+@]/.test(value) ? `'${value}` : value
    return `"${safe.replaceAll('"', '""')}"`
}

function downloadCsv(report) {
    const lines = [report.columns, ...report.rows].map((row) => row.map(csvCell).join(','))
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${fileName(report)}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
}

function downloadPdf(report) {
    const doc = new jsPDF({ orientation: 'landscape' })
    doc.text(report.title, 14, 15)
    doc.setFontSize(10)
    doc.text(`${report.from} to ${report.to}`, 14, 22)
    autoTable(doc, { head: [report.columns], body: report.rows, startY: 28 })
    doc.save(`${fileName(report)}.pdf`)
}

export default function Reports({ token, onLogout }) {
    const [type, setType] = useState('AGENT')
    const [period, setPeriod] = useState('DAILY')
    const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'))
    const [report, setReport] = useState(null)
    const [error, setError] = useState('')

    useEffect(() => {
        let ignore = false
        getReport(token, type, period, date)
            .then((data) => {
                if (ignore) return
                setReport(data)
                setError('')
            })
            .catch((err) => {
                if (ignore) return
                if (err.message === 'UNAUTHORIZED') onLogout()
                else {
                    setReport(null)
                    setError(err.message)
                }
            })
        return () => { ignore = true }
    }, [token, type, period, date, onLogout])

    return (
        <div>
            <div className="filters">
                <select value={type} onChange={(e) => setType(e.target.value)}>
                    <option value="AGENT">Agent-wise</option>
                    <option value="QUEUE">Queue-wise</option>
                </select>
                <select value={period} onChange={(e) => setPeriod(e.target.value)}>
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                </select>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                <button className="small" disabled={!report?.rows.length}
                    onClick={() => downloadCsv(report)}>Export CSV</button>
                <button className="small" disabled={!report?.rows.length}
                    onClick={() => downloadPdf(report)}>Export PDF</button>
            </div>

            {error && <p className="error">{error}</p>}

            {report && (
                <>
                    <h3>{report.title}: {report.from} to {report.to}</h3>
                    {report.rows.length === 0 ? (
                        <p className="muted">No data for this period.</p>
                    ) : (
                        <div className="table-wrap">
                            <table>
                                <thead>
                                    <tr>{report.columns.map((c) => <th key={c}>{c}</th>)}</tr>
                                </thead>
                                <tbody>
                                    {report.rows.map((row, i) => (
                                        <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}