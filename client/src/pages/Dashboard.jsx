import { ArrowRight, BookOpen, Building2, GraduationCap, Users } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../services/api.js'
import { RecentStudentsSkeleton, SkeletonBlock } from '../components/feedback/Skeletons.jsx'

const statCards = [
  { key: 'totalStudents', label: 'Total students', icon: Users, tone: 'violet', detail: 'Current directory' },
  { key: 'activeStudents', label: 'Active students', icon: GraduationCap, tone: 'mint', detail: 'Currently enrolled' },
  { key: 'totalCourses', label: 'Total courses', icon: BookOpen, tone: 'amber', detail: 'Available courses' },
  { key: 'totalDepartments', label: 'Total departments', icon: Building2, tone: 'violet', detail: 'Academic departments' },
]

function Dashboard() {
  const [stats, setStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState('')
  const [recentStudents, setRecentStudents] = useState(null)
  const [recentLoading, setRecentLoading] = useState(true)
  const [recentError, setRecentError] = useState('')
  const statsRequest = useRef(null)
  const recentRequest = useRef(null)

  const loadStats = useCallback(async () => {
    statsRequest.current?.abort()
    const controller = new AbortController()
    statsRequest.current = controller

    try {
      const { data } = await dashboardApi.getStats({ signal: controller.signal })
      if (statsRequest.current === controller) setStats(data)
    } catch (requestError) {
      if (!controller.signal.aborted && statsRequest.current === controller) {
        setStatsError(requestError.response?.data?.message || 'Dashboard statistics are unavailable. Check your connection and retry.')
      }
    } finally {
      if (statsRequest.current === controller) setStatsLoading(false)
    }
  }, [])

  const loadRecentStudents = useCallback(async () => {
    recentRequest.current?.abort()
    const controller = new AbortController()
    recentRequest.current = controller

    try {
      const { data } = await dashboardApi.getRecentStudents({ signal: controller.signal })
      if (recentRequest.current === controller) {
        setRecentStudents(Array.isArray(data.students) ? data.students : [])
      }
    } catch (requestError) {
      if (!controller.signal.aborted && recentRequest.current === controller) {
        setRecentError(requestError.response?.data?.message || 'Recently added students are unavailable. Check your connection and retry.')
      }
    } finally {
      if (recentRequest.current === controller) setRecentLoading(false)
    }
  }, [])

  const retryStats = useCallback(() => {
    setStatsLoading(true)
    setStatsError('')
    loadStats()
  }, [loadStats])

  const retryRecentStudents = useCallback(() => {
    setRecentLoading(true)
    setRecentError('')
    loadRecentStudents()
  }, [loadRecentStudents])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (!active) return
      loadStats()
      loadRecentStudents()
    })
    return () => {
      active = false
      statsRequest.current?.abort()
      recentRequest.current?.abort()
    }
  }, [loadStats, loadRecentStudents])

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <div>
          <h1>Overview</h1>
          <p>A clear summary of your campus records.</p>
        </div>
        <Link className="button button-primary" to="/students">
          <Users size={17} /> View students
        </Link>
      </div>

      {statsError ? (
        <div className="dashboard-load-error" role="alert">
          <span>{statsError}</span>
          <button className="button button-secondary" type="button" onClick={retryStats} disabled={statsLoading}>
            {statsLoading ? 'Retrying…' : 'Retry statistics'}
          </button>
        </div>
      ) : (
        <section className="stats-grid" aria-label="Dashboard overview" aria-busy={statsLoading}>
          {statCards.map(({ key, label, icon: Icon, tone, detail }) => (
            <article className="stat-card" key={key}>
              <div className="stat-card-top">
                <div className={`stat-icon ${tone}`}><Icon size={19} /></div>
              </div>
              <div className="stat-label">{label}</div>
              <div className="stat-value">
                {statsLoading && !stats ? <SkeletonBlock className="skeleton-number" /> : (stats?.[key] ?? '—')}
              </div>
              <div className="stat-foot"><span className="stat-neutral">{detail}</span></div>
            </article>
          ))}
        </section>
      )}

      <section className="dashboard-lower">
        <article className="content-card recent-card">
          <div className="card-heading">
            <div>
              <h2>Recently added</h2>
              <p>Your newest student records</p>
            </div>
            <Link className="text-link" to="/students">All students <ArrowRight size={15} /></Link>
          </div>
          {recentLoading && !recentStudents ? (
            <RecentStudentsSkeleton />
          ) : recentError ? (
            <div className="dashboard-section-error" role="alert">
              <span>{recentError}</span>
              <button className="button button-secondary" type="button" onClick={retryRecentStudents} disabled={recentLoading}>
                {recentLoading ? 'Retrying…' : 'Retry'}
              </button>
            </div>
          ) : recentStudents?.length ? (
            <div className="recent-list">
              {recentStudents.map((student) => (
                <div className="recent-row" key={student._id || student.studentId}>
                  <div className="student-avatar">{student.fullName?.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'ST'}</div>
                  <div className="recent-student-copy">
                    <strong>{student.fullName}</strong>
                    <span>{student.studentId} · {student.course}</span>
                  </div>
                  <span className={`status-tag ${(student.status || '').toLowerCase()}`}>{student.status || 'Unknown'}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state compact-empty">
              <div className="empty-icon"><Users size={21} /></div>
              <strong>No student records yet</strong>
              <span>Newly added students will appear here.</span>
            </div>
          )}
        </article>
      </section>
    </div>
  )
}

export default Dashboard
