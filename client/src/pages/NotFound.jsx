import { ArrowLeft, Compass, GraduationCap, LayoutDashboard, MapPin } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

function NotFound() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const dashboardPath = isAuthenticated ? '/dashboard' : '/login'

  useEffect(() => {
    const previousTitle = document.title
    document.title = '404 Not Found | Campusly'
    return () => {
      document.title = previousTitle
    }
  }, [])

  function handleGoBack() {
    const historyIndex = window.history.state?.idx
    if (Number.isInteger(historyIndex) && historyIndex > 0) {
      navigate(-1)
      return
    }
    navigate(dashboardPath, { replace: true })
  }

  return (
    <main className="not-found-page" aria-labelledby="not-found-title" aria-describedby="not-found-description">
      <div className="not-found-content">
        <div className="not-found-brand">
          <span className="brand-mark" aria-hidden="true"><GraduationCap size={24} /></span>
          <span className="brand-name">Campusly</span>
        </div>

        <div className="not-found-illustration" aria-hidden="true">
          <div className="not-found-compass"><Compass size={66} strokeWidth={1.4} /></div>
          <span className="not-found-pin"><MapPin size={19} strokeWidth={1.8} /></span>
          <span className="not-found-orbit-dot" />
        </div>

        <p className="not-found-code">404</p>
        <h1 id="not-found-title">Oops! Page Not Found</h1>
        <p id="not-found-description">
          The page you're looking for doesn't exist, has been moved, or is temporarily unavailable.
        </p>

        <div className="not-found-actions">
          <button className="button button-primary not-found-action" type="button" onClick={() => navigate(dashboardPath)}>
            <LayoutDashboard size={16} />
            Back to Dashboard
          </button>
          <button className="button button-secondary not-found-action" type="button" onClick={handleGoBack}>
            <ArrowLeft size={16} />
            Go Back
          </button>
        </div>
      </div>
    </main>
  )
}

export default NotFound
