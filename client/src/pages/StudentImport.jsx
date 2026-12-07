import { ArrowLeft, Download, FileUp, LoaderCircle } from 'lucide-react'
import Papa from 'papaparse'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { studentsApi } from '../services/api.js'
import { useToast } from '../hooks/useToast.js'

const fields = [
  'studentId', 'fullName', 'email', 'phone', 'gender', 'dateOfBirth',
  'address', 'course', 'department', 'yearOfStudy', 'admissionDate', 'status',
]
const maximumRows = 500

function downloadTemplate() {
  const blob = new Blob([`${fields.join(',')}\r\n`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'student-import-template.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}

function StudentImport() {
  const { showToast } = useToast()
  const [records, setRecords] = useState([])
  const [preview, setPreview] = useState(null)
  const [filename, setFilename] = useState('')
  const [loading, setLoading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  async function handleFileChange(event) {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    setError('')
    setResult(null)
    setPreview(null)
    setRecords([])
    setFilename(file.name)
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Choose a CSV file.')
      return
    }

    setLoading(true)
    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => header.replace(/^\uFEFF/, '').trim(),
      complete: async ({ data, errors: parseErrors, meta }) => {
        const headers = meta.fields || []
        const missing = fields.filter((field) => !headers.includes(field))
        const unknown = headers.filter((header) => !fields.includes(header))
        if (parseErrors.length || missing.length || unknown.length) {
          setError([
            parseErrors.length ? 'The CSV file could not be parsed cleanly.' : '',
            missing.length ? `Missing columns: ${missing.join(', ')}.` : '',
            unknown.length ? `Unsupported columns: ${unknown.join(', ')}.` : '',
          ].filter(Boolean).join(' '))
          setLoading(false)
          return
        }
        if (!data.length || data.length > maximumRows) {
          setError(`The file must contain between 1 and ${maximumRows} student rows.`)
          setLoading(false)
          return
        }

        const importedRecords = data.map((record) => Object.fromEntries(
          fields.map((field) => [field, record[field]?.trim() ?? '']),
        ))
        setRecords(importedRecords)
        try {
          const { data: previewData } = await studentsApi.previewImport(importedRecords)
          setPreview(previewData)
        } catch (requestError) {
          const message = requestError.response?.data?.message || 'Unable to validate this CSV file.'
          setError(message)
          showToast({ type: 'error', message })
        } finally {
          setLoading(false)
        }
      },
      error: (parseError) => {
        const message = parseError.message || 'Unable to read this CSV file.'
        setError(message)
        showToast({ type: 'error', message })
        setLoading(false)
      },
    })
  }

  async function importRecords() {
    setImporting(true)
    setError('')
    try {
      const { data } = await studentsApi.import(records)
      setResult(data)
      showToast({
        type: data.failed ? 'warning' : 'success',
        message: data.failed
          ? `Import completed: ${data.created} added, ${data.updated} updated, ${data.failed} skipped.`
          : `Import completed: ${data.created} added and ${data.updated} updated.`,
      })
      if (data.failed) {
        setPreview((current) => ({
          ...current,
          rows: current.rows.map((row) => {
            const failedRow = data.errors.find((item) => item.rowNumber === row.rowNumber)
            return failedRow ? { ...row, errors: failedRow.errors, match: null } : row
          }),
        }))
      }
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to import student records.'
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setImporting(false)
    }
  }

  const invalidRows = preview?.invalid || 0

  return (
    <div className="student-import-page">
      <div className="page-heading">
        <div>
          <Link className="back-link" to="/students"><ArrowLeft size={15} /> Back to students</Link>
          <h1>Import students</h1>
          <p>Preview and validate a CSV before applying its rows.</p>
        </div>
        <button className="button button-secondary" type="button" onClick={downloadTemplate}>
          <Download size={16} /> Download template
        </button>
      </div>

      <section className="content-card import-upload-card">
        <label className="button button-primary import-file-button">
          <FileUp size={17} /> {loading ? 'Checking file…' : 'Choose CSV file'}
          <input type="file" accept=".csv,text/csv" onChange={handleFileChange} disabled={loading || importing} />
        </label>
        <span>{filename || `Required columns: ${fields.join(', ')}`}</span>
        {loading && <LoaderCircle className="import-spinner" size={18} aria-label="Validating CSV" />}
      </section>

      {error && <div className="inline-error import-error" role="alert">{error}</div>}

      {preview && (
        <section className="content-card import-preview-card">
          <div className="import-preview-heading">
            <div>
              <h2>Import preview</h2>
              <p>{preview.valid} valid · {invalidRows} need attention · Duplicate student IDs update existing records.</p>
            </div>
            <button
              className="button button-primary"
              type="button"
              onClick={importRecords}
              disabled={importing || !preview.valid || Boolean(result)}
            >
              {importing ? 'Importing…' : result ? 'Import complete' : `Import ${preview.valid} valid rows`}
            </button>
          </div>
          {result && (
            <div className="import-result" role="status">
              Added {result.created}, updated {result.updated}, skipped {result.failed}.
            </div>
          )}
          <div className="table-scroll">
            <table className="students-table import-preview-table">
              <thead>
                <tr><th>CSV ROW</th><th>STUDENT ID</th><th>NAME</th><th>EMAIL</th><th>RESULT</th></tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.rowNumber}>
                    <td>{row.rowNumber}</td>
                    <td>{row.value?.studentId || '—'}</td>
                    <td>{row.value?.fullName || '—'}</td>
                    <td>{row.value?.email || '—'}</td>
                    <td>
                      {row.errors.length
                        ? <span className="import-row-error">{row.errors.join(' ')}</span>
                        : <span className="import-row-valid">{row.match === 'update' ? 'Will update existing' : 'Ready to add'}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}

export default StudentImport
