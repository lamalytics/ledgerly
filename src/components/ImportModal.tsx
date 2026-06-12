import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { parseCsv, type ParseResult } from '../lib/csv'

export default function ImportModal({ onClose }: { onClose: () => void }) {
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const rules = useLiveQuery(() => db.rules.toArray())
  const [accountId, setAccountId] = useState<number | ''>('')
  const [invertSign, setInvertSign] = useState(false)
  const [fileName, setFileName] = useState('')
  const [fileText, setFileText] = useState('')
  const [preview, setPreview] = useState<ParseResult | null>(null)
  const [error, setError] = useState('')

  const runParse = (text: string, invert: boolean) => {
    setError('')
    setPreview(null)
    if (!text) return
    try {
      setPreview(parseCsv(text, rules ?? [], invert))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    const text = await file.text()
    setFileName(file.name)
    setFileText(text)
    runParse(text, invertSign)
  }

  const handleImport = async () => {
    if (!preview || accountId === '') return
    await db.transactions.bulkAdd(preview.transactions.map((t) => ({ ...t, accountId: accountId as number })))
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Import bank CSV</h2>
        {(accounts ?? []).length === 0 ? (
          <p className="muted">Add an account first (Accounts page), then import its CSV here.</p>
        ) : (
          <>
            <div className="form-row section-gap">
              <label>Into account:</label>
              <select value={accountId} onChange={(e) => setAccountId(e.target.value ? Number(e.target.value) : '')}>
                <option value="">Choose…</option>
                {(accounts ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="section-gap">
              <input type="file" accept=".csv,text/csv" onChange={(e) => handleFile(e.target.files?.[0])} />
            </div>

            <label className="form-row section-gap" style={{ fontSize: 13 }}>
              <input
                type="checkbox"
                checked={invertSign}
                onChange={(e) => {
                  setInvertSign(e.target.checked)
                  runParse(fileText, e.target.checked)
                }}
              />
              Flip signs (for credit card CSVs where charges are positive)
            </label>

            {error && <div className="error-text">{error}</div>}

            {preview && (
              <div className="card" style={{ padding: 12 }}>
                <strong>{fileName}</strong>: {preview.transactions.length} transactions ready
                {preview.skipped > 0 && <span className="muted"> · {preview.skipped} rows skipped</span>}
                <table style={{ marginTop: 8 }}>
                  <tbody>
                    {preview.transactions.slice(0, 5).map((t, i) => (
                      <tr key={i}>
                        <td className="muted">{t.date}</td>
                        <td style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {t.description}
                        </td>
                        <td className="muted">{t.category}</td>
                        <td className="num">{t.amount.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.transactions.length > 5 && (
                  <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                    …and {preview.transactions.length - 5} more
                  </div>
                )}
              </div>
            )}
          </>
        )}

        <div className="actions">
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            disabled={!preview || preview.transactions.length === 0 || accountId === ''}
            onClick={handleImport}
          >
            Import {preview ? preview.transactions.length : ''} transactions
          </button>
        </div>
      </div>
    </div>
  )
}
