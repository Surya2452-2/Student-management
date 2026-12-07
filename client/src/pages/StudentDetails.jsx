import { Archive, ArrowLeft, CalendarDays, Mail, MapPin, Pencil, Phone, RotateCcw, Trash2, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { StudentDetailsSkeleton } from '../components/feedback/Skeletons.jsx'
import { studentsApi } from '../services/api.js'
import { useToast } from '../hooks/useToast.js'

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.valueOf())
    ? '—'
    : new Intl.DateTimeFormat('en', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(date)
}

function StudentDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [student, setStudent] = useState(null)
  const [loadedId, setLoadedId] = useState(null)
  const [retrying, setRetrying] = useState(false)
  const [error, setError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmingArchive, setConfirmingArchive] = useState(false)
  const [archiving, setArchiving] = useState(false)

  useEffect(() => {
    let active = true
    studentsApi.getById(id)
      .then(({ data }) => {
        if (active) {
          setStudent(data.student)
          setError('')
        }
      })
      .catch((requestError) => {
        if (active) {
          const message = requestError.response?.data?.message || 'Unable to load this student.'
          setError(message)
          showToast({ type: 'error', message })
        }
      })
      .finally(() => {
        if (active) {
          setLoadedId(id)
          setRetrying(false)
        }
      })
    return () => { active = false }
  }, [id, loadAttempt, showToast])

  async function deleteStudent() {
    setDeleting(true)
    try {
      await studentsApi.delete(id)
      showToast({ type: 'success', message: 'Student deleted successfully.' })
      navigate('/students', { replace: true })
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to delete this student.'
      setError(message)
      showToast({ type: 'error', message })
      setConfirming(false)
    } finally {
      setDeleting(false)
    }
  }

  async function archiveStudent() {
    setArchiving(true)
    try {
      await studentsApi.archive(id)
      showToast({ type: 'success', message: 'Student archived. You can restore it later.' })
      navigate('/students', { replace: true })
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to archive this student.'
      setError(message)
      showToast({ type: 'error', message })
      setConfirmingArchive(false)
    } finally {
      setArchiving(false)
    }
  }

  async function restoreStudent() {
    try {
      await studentsApi.restore(id)
      showToast({ type: 'success', message: 'Student restored successfully.' })
      navigate('/students', { replace: true })
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to restore this student.'
      setError(message)
      showToast({ type: 'error', message })
    }
  }

  const loading = loadedId !== id || retrying
  const currentStudent = loadedId === id && student?._id === id ? student : null

  if (loading) {
    return <StudentDetailsSkeleton />
  }

  if (error && !currentStudent) {
    return (
      <div className="student-form-page">
        <Link className="back-link" to="/students"><ArrowLeft size={15} /> Back to students</Link>
        <div className="table-state error-state" role="alert">
          <span>{error}</span>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => {
              setError('')
              setRetrying(true)
              setLoadAttempt((attempt) => attempt + 1)
            }}
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const initials = currentStudent.fullName.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  const personal = [
    ['Gender', currentStudent.gender],
    ['Date of birth', formatDate(currentStudent.dateOfBirth)],
    ['Address', currentStudent.address],
  ]
  const academic = [
    ['Course', currentStudent.course],
    ['Department', currentStudent.department],
    ['Year of study', `Year ${currentStudent.yearOfStudy}`],
  ]
  const admission = [
    ['Admission date', formatDate(currentStudent.admissionDate)],
    ['Record created', formatDate(currentStudent.createdAt)],
    ['Enrollment status', currentStudent.archivedAt ? 'Archived' : currentStudent.status],
  ]

  return (
    <div className="student-details-page">
      <div className="page-heading">
        <div>
          <Link className="back-link" to="/students"><ArrowLeft size={15} /> Back to students</Link>
          <h1>{currentStudent.archivedAt ? 'Archived student' : 'Student profile'}</h1>
          <p>Complete student information and enrollment details.</p>
        </div>
        <div className="detail-actions">
          {currentStudent.archivedAt ? (
            <button className="button button-secondary" onClick={restoreStudent}><RotateCcw size={15} /> Restore</button>
          ) : (
            <>
              <Link className="button button-secondary" to={`/students/${id}/edit`}><Pencil size={15} /> Edit record</Link>
              <button className="button button-secondary" onClick={() => setConfirmingArchive(true)}><Archive size={15} /> Archive</button>
            </>
          )}
          <button className="button button-danger-outline" onClick={() => setConfirming(true)}><Trash2 size={15} /> Permanently delete</button>
        </div>
      </div>

      {error && <div className="inline-error" role="alert">{error}</div>}

      <section className="content-card profile-card">
        <div className="profile-hero">
          <div className="profile-avatar">{initials}</div>
          <div className="profile-hero-copy">
            <span className="profile-id">{currentStudent.studentId}</span>
            <h2>{currentStudent.fullName}</h2>
            <span className="profile-course">{currentStudent.course} · {currentStudent.department}</span>
          </div>
          <span className={`status-tag ${currentStudent.archivedAt ? 'inactive' : (currentStudent.status || '').toLowerCase()}`}>{currentStudent.archivedAt ? 'Archived' : currentStudent.status}</span>
        </div>
        <div className="contact-grid">
            <div className="contact-item"><Mail size={17} /><div><span>Email address</span><a href={`mailto:${currentStudent.email}`}>{currentStudent.email}</a></div></div>
            <div className="contact-item"><Phone size={17} /><div><span>Phone number</span><a href={`tel:${currentStudent.phone}`}>{currentStudent.phone}</a></div></div>
        </div>
      </section>

      <div className="profile-sections">
        <InfoSection title="Personal information" icon={UserRound} items={personal} />
        <InfoSection title="Academic information" icon={MapPin} items={academic} />
        <InfoSection title="Admission details" icon={CalendarDays} items={admission} />
      </div>

      {confirming && (
        <ConfirmDialog
          title="Permanently delete this student?"
          message={`This will permanently remove ${currentStudent.fullName}'s record. This action cannot be undone. Archive the record instead if you may need it later.`}
          busy={deleting}
          onCancel={() => setConfirming(false)}
          onConfirm={deleteStudent}
        />
      )}
      {confirmingArchive && (
        <ConfirmDialog
          title="Archive this student?"
          message={`${currentStudent.fullName}'s record will be hidden from the current directory and dashboard. You can restore it later.`}
          confirmLabel="Archive student"
          busy={archiving}
          onCancel={() => setConfirmingArchive(false)}
          onConfirm={archiveStudent}
        />
      )}
    </div>
  )
}

function InfoSection({ title, icon: Icon, items }) {
  return (
    <section className="content-card info-section">
      <div className="info-section-heading"><div className="info-section-icon"><Icon size={17} /></div><h2>{title}</h2></div>
      <dl>
        {items.map(([label, value]) => (
          <div className="info-row" key={label}>
            <dt>{label}</dt>
            <dd>{label === 'Enrollment status' ? <span className={`status-tag ${(value || '').toLowerCase()}`}>{value}</span> : value || '—'}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default StudentDetails
