import { useEffect, useState } from 'react'
import { getDataQuality } from '../api'

export default function DataQuality({ token, onLogout }) {
    const [report, setReport] = useState(null)
    const [error, setError] = useState('')

    useEffect(() => {
        getDataQuality(token)
            .then(setReport)
            .catch((err) => {
                if (err.message === 'UNAUTHORIZED') onLogout()
                else setError(err.message)
            })
    }, [token, onLogout])

    if (error) return <p className="error">{error}</p>
    if (!report) return <p className="muted">Checking...</p>

    return (
        <div>
            <p className="muted">Records checked: {report.totalRecords}</p>
            <div className="table-wrap">
                <table>
                    <thead>
                        <tr><th>Check</th><th>Issues</th><th>% of records</th></tr>
                    </thead>
                    <tbody>
                        {report.checks.map((c) => (
                            <tr key={c.name}>
                                <td>{c.name}</td>
                                <td className={c.issues === 0 ? 'success' : 'error'}>{c.issues}</td>
                                <td>{c.percent}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}