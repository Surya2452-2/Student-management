import { Archive, ChevronLeft, ChevronRight, Download, Eye, Pencil, Plus, Search, Trash2, Users, RotateCcw, Upload } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { TableSkeleton } from '../components/feedback/Skeletons.jsx'
import { studentsApi } from '../services/api.js'
import { useToast } from '../hooks/useToast.js'

const pageSizes = [10, 20, 50]

function Students() {
  const { showToast } = useToast()
  const [students, setStudents] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [course, setCourse] = useState('')
  const [department, setDepartment] = useState('')
  const [courses, setCourses] = useState([])
  const [departments, setDepartments] = useState([])
  const [filterOptionsLoading, setFilterOptionsLoading] = useState(true)
  const [filterOptionsError, setFilterOptionsError] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [pagination, setPagination] = useState({ totalStudents: 0, totalPages: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [studentToDelete, setStudentToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [studentToArchive, setStudentToArchive] = useState(null)
  const [archiving, setArchiving] = useState(false)
  const [archivedView, setArchivedView] = useState(false)
  const [selectedIds, setSelectedIds] = useState([])
  const [bulkStatus, setBulkStatus] = useState('active')
  const [bulkUpdating, setBulkUpdating] = useState(false)
  const [confirmingBulkArchive, setConfirmingBulkArchive] = useState(false)
  const [bulkArchiving, setBulkArchiving] = useState(false)
  const requestSequence = useRef(0)
  const filterOptionsSequence = useRef(0)

  useEffect(() => {
    const nextSearch = searchInput.trim()
    if (nextSearch === search) return undefined

    const timer = window.setTimeout(() => {
      setLoading(true)
      setError('')
      setPage(1)
      setSearch(nextSearch)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput, search])

  const loadFilterOptions = useCallback(async () => {
    const requestId = ++filterOptionsSequence.current
    setFilterOptionsError('')
    setFilterOptionsLoading(true)
    try {
      const { data } = await studentsApi.getOptions()
      if (requestId === filterOptionsSequence.current) {
        setCourses(data.courses || [])
        setDepartments(data.departments || [])
      }
    } catch (requestError) {
      if (requestId === filterOptionsSequence.current) {
        const message = requestError.response?.data?.message || 'Unable to load course and department filters. Retry or sign in again.'
        setFilterOptionsError(message)
        showToast({ type: 'error', message })
      }
    } finally {
      if (requestId === filterOptionsSequence.current) setFilterOptionsLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    const timer = window.setTimeout(loadFilterOptions, 0)
    return () => {
      window.clearTimeout(timer)
      filterOptionsSequence.current += 1
    }
  }, [loadFilterOptions])

  const loadStudents = useCallback(async () => {
    const requestId = ++requestSequence.current
    try {
      const { data } = await studentsApi.getAll({
        page,
        limit,
        archived: archivedView ? 'true' : 'false',
        search: search || undefined,
        status: status || undefined,
        course: course || undefined,
        department: department || undefined,
      })
      if (requestId !== requestSequence.current) return
      setError('')
      setStudents(Array.isArray(data.students) ? data.students : [])
      setSelectedIds([])
      setPagination({
        totalStudents: data.totalStudents ?? 0,
        totalPages: data.totalPages ?? 0,
      })
      const lastPage = Math.max(data.totalPages || 1, 1)
      if (page > lastPage) {
        setLoading(true)
        setPage(lastPage)
      }
    } catch (requestError) {
      if (requestId === requestSequence.current) {
        const message = requestError.response?.data?.message || 'Student records are unavailable. Check your connection and try again.'
        setError(message)
        showToast({ type: 'error', message })
      }
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [page, limit, search, status, course, department, archivedView, showToast])

  useEffect(() => {
    const timer = window.setTimeout(loadStudents, 0)
    return () => {
      window.clearTimeout(timer)
      requestSequence.current += 1
    }
  }, [loadStudents])

  function beginLoad() {
    setLoading(true)
    setError('')
  }

  function updateFilter(setter) {
    return (event) => {
      setter(event.target.value)
      setPage(1)
      beginLoad()
    }
  }

  function updateSearch(event) {
    setSearchInput(event.target.value)
  }

  function clearFilters() {
    setSearchInput('')
    setSearch('')
    setStatus('')
    setCourse('')
    setDepartment('')
    setPage(1)
    beginLoad()
  }

  async function deleteStudent() {
    if (!studentToDelete) return
    setDeleting(true)
    try {
      await studentsApi.delete(studentToDelete._id)
      showToast({ type: 'success', message: 'Student deleted successfully.' })
      setStudentToDelete(null)
      beginLoad()
      await loadStudents()
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to delete this student.'
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setDeleting(false)
    }
  }

  async function exportCsv() {
    try {
      const { data } = await studentsApi.export({
        archived: archivedView ? 'true' : 'false',
        search: search || undefined,
        status: status || undefined,
        course: course || undefined,
        department: department || undefined,
      })
      const url = URL.createObjectURL(data)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = archivedView ? 'archived-students.csv' : 'students.csv'
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 0)
      showToast({ type: 'success', message: 'Student CSV downloaded.' })
    } catch (requestError) {
      showToast({ type: 'error', message: requestError.response?.data?.message || 'Unable to export students.' })
    }
  }

  async function updateSelectedStatus() {
    if (!selectedIds.length) return
    setBulkUpdating(true)
    try {
      const { data } = await studentsApi.updateManyStatus(selectedIds, bulkStatus)
      showToast({ type: 'success', message: `${data.updated} student status${data.updated === 1 ? '' : 'es'} updated.` })
      setSelectedIds([])
      beginLoad()
      await loadStudents()
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to update selected students.'
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setBulkUpdating(false)
    }
  }

  async function archiveStudent() {
    if (!studentToArchive) return
    setArchiving(true)
    try {
      await studentsApi.archive(studentToArchive._id)
      showToast({ type: 'success', message: 'Student archived. You can restore it later.' })
      setStudentToArchive(null)
      beginLoad()
      await loadStudents()
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to archive this student.'
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setArchiving(false)
    }
  }

  async function archiveSelectedStudents() {
    if (!selectedIds.length) return
    setBulkArchiving(true)
    try {
      const { data } = await studentsApi.archiveMany(selectedIds)
      showToast({ type: 'success', message: `${data.archived} student${data.archived === 1 ? '' : 's'} archived.` })
      setConfirmingBulkArchive(false)
      setSelectedIds([])
      beginLoad()
      await loadStudents()
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to archive selected students.'
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setBulkArchiving(false)
    }
  }

  async function restoreStudent(student) {
    try {
      await studentsApi.restore(student._id)
      showToast({ type: 'success', message: 'Student restored successfully.' })
      beginLoad()
      await loadStudents()
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to restore this student.'
      setError(message)
      showToast({ type: 'error', message })
    }
  }

  function togglePageSelection(event) {
    setSelectedIds(event.target.checked ? students.map((student) => student._id) : [])
  }

  function toggleStudentSelection(studentId, checked) {
    setSelectedIds((current) => checked
      ? [...new Set([...current, studentId])]
      : current.filter((id) => id !== studentId))
  }

  const startRecord = pagination.totalStudents ? (page - 1) * limit + 1 : 0
  const endRecord = Math.min(page * limit, pagination.totalStudents)
  const hasFilters = Boolean(searchInput.trim() || status || course || department)
  const studentSkeletonColumns = [
    ...(!archivedView ? [''] : []),
    'STUDENT',
    'STUDENT ID',
    'COURSE',
    'DEPARTMENT',
    'EMAIL ADDRESS',
    'STATUS',
    ...(archivedView ? ['ARCHIVED'] : []),
    'ACTIONS',
  ]

  return (
    <div className="students-page">
      <div className="page-heading">
        <div>
          <div className="date-label">CAMPUS DIRECTORY</div>
          <h1>Students</h1>
          <p>Search, filter, and manage student records.</p>
        </div>
        <div className="student-page-actions">
          <button className="button button-secondary" type="button" onClick={exportCsv}><Download size={16} /> Export CSV</button>
          <Link className="button button-secondary" to="/students/import"><Upload size={16} /> Import CSV</Link>
          <Link className="button button-primary" to="/students/new"><Plus size={17} /> Add student</Link>
        </div>
      </div>

      <section className="content-card student-directory">
        <div className="directory-heading">
          <div>
            <h2>All students</h2>
            <p>{loading ? 'Loading records…' : `${pagination.totalStudents} ${pagination.totalStudents === 1 ? 'record' : 'records'}`}</p>
          </div>
          <div className="directory-filters">
            <select aria-label="Show student records" value={archivedView ? 'archived' : 'current'} onChange={(event) => { setArchivedView(event.target.value === 'archived'); setSelectedIds([]); setPage(1); beginLoad() }}>
              <option value="current">Current students</option>
              <option value="archived">Archived students</option>
            </select>
            <label className="search-field">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search name, ID, or email"
                aria-label="Search students by name, ID, or email"
                value={searchInput}
                onChange={updateSearch}
              />
            </label>
            <select aria-label="Filter by course" value={course} onChange={updateFilter(setCourse)} disabled={filterOptionsLoading || Boolean(filterOptionsError)}>
              <option value="">{filterOptionsLoading ? 'Loading courses…' : filterOptionsError ? 'Unavailable' : 'All courses'}</option>
              {courses.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select aria-label="Filter by department" value={department} onChange={updateFilter(setDepartment)} disabled={filterOptionsLoading || Boolean(filterOptionsError)}>
              <option value="">{filterOptionsLoading ? 'Loading departments…' : filterOptionsError ? 'Unavailable' : 'All departments'}</option>
              {departments.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select aria-label="Filter by status" value={status} onChange={updateFilter(setStatus)}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="graduated">Graduated</option>
            </select>
            {hasFilters && <button type="button" className="clear-filters-button" onClick={clearFilters}>Clear filters</button>}
          </div>
        </div>

        {filterOptionsError && (
          <div className="inline-error filter-options-error" role="alert">
            <span>{filterOptionsError}</span>
            <button type="button" className="button button-secondary" onClick={loadFilterOptions}>Retry filters</button>
          </div>
        )}

        {!archivedView && !loading && students.length > 0 && (
          <div className="bulk-toolbar">
            <label><input type="checkbox" checked={selectedIds.length === students.length} onChange={togglePageSelection} /> Select page</label>
            <span>{selectedIds.length} selected</span>
            <select aria-label="Set selected student status" value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value)}>
              <option value="active">Active</option><option value="inactive">Inactive</option><option value="graduated">Graduated</option>
            </select>
            <button type="button" className="button button-secondary" disabled={!selectedIds.length || bulkUpdating} onClick={updateSelectedStatus}>
              {bulkUpdating ? 'Updating…' : 'Update status'}
            </button>
            <button type="button" className="button button-secondary" disabled={!selectedIds.length || bulkArchiving} onClick={() => setConfirmingBulkArchive(true)}>
              <Archive size={15} /> Archive selected
            </button>
          </div>
        )}

        {error ? (
          <div className="table-state error-state" role="alert">
            <span>{error}</span>
            <button type="button" className="button button-secondary" onClick={() => { beginLoad(); loadStudents() }}>Try again</button>
          </div>
        ) : loading ? (
          <TableSkeleton columns={studentSkeletonColumns} rows={limit} label="student records" />
        ) : students.length ? (
          <>
            <div className="table-scroll">
              <table className="students-table">
                <thead>
                  <tr>{!archivedView && <th><span className="sr-only">Select</span></th>}<th>STUDENT</th><th>STUDENT ID</th><th>COURSE</th><th>DEPARTMENT</th><th>EMAIL ADDRESS</th><th>STATUS</th>{archivedView && <th>ARCHIVED</th>}<th>ACTIONS</th></tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student._id}>
                      {!archivedView && <td><input type="checkbox" aria-label={`Select ${student.fullName}`} checked={selectedIds.includes(student._id)} onChange={(event) => toggleStudentSelection(student._id, event.target.checked)} /></td>}
                      <td>
                        <div className="table-student">
                          <div className="student-avatar">{student.fullName?.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'ST'}</div>
                          <strong>{student.fullName}</strong>
                        </div>
                      </td>
                      <td className="muted-cell">{student.studentId}</td>
                      <td>{student.course}</td>
                      <td>{student.department}</td>
                      <td className="muted-cell">{student.email}</td>
                      <td><span className={`status-tag ${(student.status || '').toLowerCase()}`}>{student.status}</span></td>
                      {archivedView && <td>{student.archivedAt ? new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(student.archivedAt)) : '—'}</td>}
                      <td>
                        <div className="row-actions">
                          <Link className="row-action" aria-label={`View ${student.fullName}`} title="View profile" to={`/students/${student._id}`}><Eye size={15} /></Link>
                          {archivedView ? (
                            <>
                              <button className="row-action" aria-label={`Restore ${student.fullName}`} title="Restore student" onClick={() => restoreStudent(student)}><RotateCcw size={15} /></button>
                              <button className="row-action row-action-danger" aria-label={`Permanently delete ${student.fullName}`} title="Permanently delete student" onClick={() => setStudentToDelete(student)}><Trash2 size={15} /></button>
                            </>
                          ) : (
                            <>
                              <Link className="row-action" aria-label={`Edit ${student.fullName}`} title="Edit student" to={`/students/${student._id}/edit`}><Pencil size={15} /></Link>
                              <button className="row-action" aria-label={`Archive ${student.fullName}`} title="Archive student" onClick={() => setStudentToArchive(student)}><Archive size={15} /></button>
                              <button className="row-action row-action-danger" aria-label={`Permanently delete ${student.fullName}`} title="Permanently delete student" onClick={() => setStudentToDelete(student)}><Trash2 size={15} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>Showing {startRecord}–{endRecord} of {pagination.totalStudents}</span>
              <div className="pagination-controls">
                <label htmlFor="page-size">Rows</label>
                <select id="page-size" value={limit} onChange={(event) => { setLimit(Number(event.target.value)); setPage(1); beginLoad() }}>
                  {pageSizes.map((size) => <option key={size} value={size}>{size}</option>)}
                </select>
                <span>Page {page} of {pagination.totalPages || 1}</span>
                <button className="row-action" aria-label="Previous page" disabled={page <= 1} onClick={() => { beginLoad(); setPage((current) => current - 1) }}><ChevronLeft size={17} /></button>
                <button className="row-action" aria-label="Next page" disabled={page >= pagination.totalPages} onClick={() => { beginLoad(); setPage((current) => current + 1) }}><ChevronRight size={17} /></button>
              </div>
            </div>
          </>
        ) : (
          <div className="table-state empty-state">
            <div className="empty-icon"><Users size={22} /></div>
            <strong>{search || status || course || department ? 'No matching students' : 'No student records yet'}</strong>
            <span>{search || status || course || department ? 'Try adjusting your search or filters.' : 'Add a student to start building your campus directory.'}</span>
            {!search && !status && !course && !department && <Link className="button button-primary" to="/students/new"><Plus size={16} /> Add student</Link>}
          </div>
        )}
      </section>

      {studentToDelete && (
        <ConfirmDialog
          title="Permanently delete this student?"
          message={`This will permanently remove ${studentToDelete.fullName}'s record. This action cannot be undone. Archive the record instead if you may need it later.`}
          busy={deleting}
          onCancel={() => setStudentToDelete(null)}
          onConfirm={deleteStudent}
        />
      )}
      {studentToArchive && (
        <ConfirmDialog
          title="Archive this student?"
          message={`${studentToArchive.fullName}'s record will be hidden from the current directory and dashboard. You can restore it later.`}
          confirmLabel="Archive student"
          busy={archiving}
          onCancel={() => setStudentToArchive(null)}
          onConfirm={archiveStudent}
        />
      )}
      {confirmingBulkArchive && (
        <ConfirmDialog
          title="Archive selected students?"
          message={`${selectedIds.length} selected record${selectedIds.length === 1 ? '' : 's'} will be hidden from the current directory and dashboard. You can restore them later.`}
          confirmLabel="Archive selected"
          busy={bulkArchiving}
          onCancel={() => setConfirmingBulkArchive(false)}
          onConfirm={archiveSelectedStudents}
        />
      )}
    </div>
  )
}

export default Students
