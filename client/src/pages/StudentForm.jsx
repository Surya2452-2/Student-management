import { ArrowLeft, Save } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { StudentFormSkeleton } from '../components/feedback/Skeletons.jsx'
import { catalogApi, studentsApi } from '../services/api.js'
import { useToast } from '../hooks/useToast.js'

const blankStudent = {
  studentId: '',
  fullName: '',
  email: '',
  phone: '',
  gender: '',
  dateOfBirth: '',
  address: '',
  course: '',
  department: '',
  yearOfStudy: '1',
  admissionDate: '',
  status: 'active',
}

const fields = [
  { name: 'studentId', label: 'Student ID', required: true, placeholder: 'e.g. STU-2026-001' },
  { name: 'fullName', label: 'Full name', required: true, placeholder: 'Enter full name' },
  { name: 'email', label: 'Email address', required: true, type: 'email', placeholder: 'student@example.edu' },
  { name: 'phone', label: 'Phone number', required: true, type: 'tel', placeholder: '+1 555 123 4567' },
  { name: 'dateOfBirth', label: 'Date of birth', required: true, type: 'date' },
  { name: 'address', label: 'Address', required: true, full: true, placeholder: 'Street, city, postal code' },
  { name: 'yearOfStudy', label: 'Year of study', required: true, type: 'number', min: 1, max: 8 },
  { name: 'admissionDate', label: 'Admission date', required: true, type: 'date' },
]

function StudentForm() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [values, setValues] = useState(blankStudent)
  const [catalogOptions, setCatalogOptions] = useState({ courses: [], departments: [] })
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [loadedKey, setLoadedKey] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const loadKey = `${id || 'new'}:${loadAttempt}`
  const loading = loadedKey !== loadKey

  useEffect(() => {
    let active = true
    async function loadFormData() {
      try {
        const requests = [
          catalogApi.get('courses'),
          catalogApi.get('departments'),
        ]
        if (isEditing) requests.push(studentsApi.getById(id))
        const [coursesResponse, departmentsResponse, studentResponse] = await Promise.all(requests)
        if (!active) return
        const courses = coursesResponse.data.items.map((item) => item.name)
        const departments = departmentsResponse.data.items.map((item) => item.name)
        setCatalogOptions({ courses, departments })
        setLoadError('')
        if (isEditing) {
          const student = studentResponse.data.student
          setValues({
            studentId: student.studentId || '',
            fullName: student.fullName || '',
            email: student.email || '',
            phone: student.phone || '',
            gender: student.gender || '',
            dateOfBirth: student.dateOfBirth?.slice(0, 10) || '',
            address: student.address || '',
            course: student.course || '',
            department: student.department || '',
            status: student.status || 'active',
            admissionDate: student.admissionDate?.slice(0, 10) || '',
            yearOfStudy: String(student.yearOfStudy ?? 1),
          })
        } else {
          setValues(blankStudent)
        }
      } catch (requestError) {
        if (active) {
          const message = requestError.response?.data?.message || 'Unable to load course, department, or student data.'
          setLoadError(message)
          showToast({ type: 'error', message })
        }
      } finally {
        if (active) setLoadedKey(loadKey)
      }
    }
    loadFormData()
    return () => { active = false }
  }, [id, isEditing, loadAttempt, loadKey, showToast])

  function updateField(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    const payload = Object.fromEntries(
      Object.keys(blankStudent).map((field) => [field, values[field]]),
    )
    payload.yearOfStudy = Number(values.yearOfStudy)
    try {
      const { data } = isEditing
        ? await studentsApi.update(id, payload)
        : await studentsApi.create(payload)
      showToast({
        type: 'success',
        message: isEditing ? 'Student details updated successfully.' : 'Student added successfully.',
      })
      navigate(`/students/${data.student._id}`, { replace: true })
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to save this student record.'
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="student-form-page">
      <div className="page-heading">
        <div>
          <Link className="back-link" to="/students"><ArrowLeft size={15} /> Back to students</Link>
          <h1>{isEditing ? 'Edit student' : 'Add student'}</h1>
          <p>{isEditing ? 'Update the student’s record details.' : 'Add a student to your campus directory.'}</p>
        </div>
      </div>

      {error && <div className="inline-error" role="alert">{error}</div>}
      {loading ? <StudentFormSkeleton /> : loadError ? (
        <div className="table-state error-state" role="alert">
          <span>{loadError}</span>
          <button className="button button-secondary" type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Retry</button>
        </div>
      ) : (
        <form className="content-card student-form" onSubmit={handleSubmit}>
          <div className="form-section-heading">
            <h2>Student information</h2>
            <p>Fields marked with * are required.</p>
          </div>
          <div className="form-grid">
            {fields.map(({ name, label, full, ...inputProps }) => (
              <label className={`form-field ${full ? 'form-field-full' : ''}`} key={name}>
                <span>{label} {inputProps.required && <span className="required-mark">*</span>}</span>
                <input
                  {...inputProps}
                  id={name}
                  name={name}
                  value={values[name] ?? ''}
                  onChange={updateField}
                  required={inputProps.required}
                  autoComplete={name === 'email' ? 'email' : name === 'fullName' ? 'name' : name === 'phone' ? 'tel' : undefined}
                />
              </label>
            ))}
            <label className="form-field">
              <span>Course <span className="required-mark">*</span></span>
              <select name="course" value={values.course} onChange={updateField} required>
                <option value="">Select a course</option>
                {catalogOptions.courses.map((course) => <option key={course} value={course}>{course}</option>)}
                {isEditing && values.course && !catalogOptions.courses.includes(values.course) && (
                  <option value={values.course}>{values.course} (not in catalog)</option>
                )}
              </select>
              {!catalogOptions.courses.length && <small>Add a course in the Courses section first.</small>}
            </label>
            <label className="form-field">
              <span>Department <span className="required-mark">*</span></span>
              <select name="department" value={values.department} onChange={updateField} required>
                <option value="">Select a department</option>
                {catalogOptions.departments.map((department) => <option key={department} value={department}>{department}</option>)}
                {isEditing && values.department && !catalogOptions.departments.includes(values.department) && (
                  <option value={values.department}>{values.department} (not in catalog)</option>
                )}
              </select>
              {!catalogOptions.departments.length && <small>Add a department in the Departments section first.</small>}
            </label>
            <label className="form-field">
              <span>Gender <span className="required-mark">*</span></span>
              <select name="gender" value={values.gender} onChange={updateField} required>
                <option value="">Select gender</option>
                <option>Female</option>
                <option>Male</option>
                <option>Other</option>
                <option>Prefer not to say</option>
              </select>
            </label>
            <label className="form-field">
              <span>Status <span className="required-mark">*</span></span>
              <select name="status" value={values.status} onChange={updateField} required>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="graduated">Graduated</option>
              </select>
            </label>
          </div>
          <div className="form-actions">
            <Link className="button button-secondary" to={isEditing ? `/students/${id}` : '/students'}>Cancel</Link>
            <button type="submit" className="button button-primary" disabled={submitting}>
              <Save size={16} /> {submitting ? 'Saving…' : isEditing ? 'Save changes' : 'Add student'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default StudentForm
