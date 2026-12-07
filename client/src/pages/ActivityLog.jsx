import { useCallback, useEffect, useRef, useState } from 'react'
import { TableSkeleton } from '../components/feedback/Skeletons.jsx'
import { activityApi } from '../services/api.js'
import { useToast } from '../hooks/useToast.js'

function ActivityLog() {
  const { showToast } = useToast()
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestSequence = useRef(0)

  const loadActivities = useCallback(async () => {
    const requestId = ++requestSequence.current
    setLoading(true)
    setError('')
    try {
      const { data } = await activityApi.getAll({ page: 1, limit: 50 })
      if (requestId === requestSequence.current) {
        setActivities(data.activities || [])
        setError('')
      }
    } catch (requestError) {
      if (requestId === requestSequence.current) {
        const message = requestError.response?.data?.message || 'Unable to load admin activity.'
        setError(message)
        showToast({ type: 'error', message })
      }
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    const timer = window.setTimeout(loadActivities, 0)
    return () => {
      window.clearTimeout(timer)
      requestSequence.current += 1
    }
  }, [loadActivities])

  return (
    <div className="activity-page">
      <div className="page-heading">
        <div><div className="date-label">ADMIN HISTORY</div><h1>Activity log</h1><p>Recent changes made by administrators.</p></div>
        {!error && <button className="button button-secondary" type="button" onClick={loadActivities} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>}
      </div>
      {error && <div className="inline-error" role="alert">{error}<button type="button" className="button button-secondary" onClick={loadActivities}>Retry</button></div>}
      <section className="content-card activity-card">
        {loading ? <TableSkeleton columns={['WHEN', 'ADMINISTRATOR', 'ACTIVITY', 'RECORD TYPE']} rows={6} tableClassName="activity-table" label="admin activity" /> : activities.length ? (
          <div className="table-scroll">
            <table className="students-table activity-table">
              <thead><tr><th>WHEN</th><th>ADMINISTRATOR</th><th>ACTIVITY</th><th>RECORD TYPE</th></tr></thead>
              <tbody>
                {activities.map((item) => (
                  <tr key={item._id}>
                    <td>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.createdAt))}</td>
                    <td><strong>{item.actorName}</strong><span className="activity-email">{item.actorEmail}</span></td>
                    <td>{item.summary}</td>
                    <td>{item.targetType}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="table-state empty-state"><strong>No activity recorded yet</strong><span>Changes made by administrators will appear here.</span></div>}
      </section>
    </div>
  )
}

export default ActivityLog
