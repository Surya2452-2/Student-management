import { Menu } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import Sidebar from '../components/Sidebar.jsx'
import ToastViewport from '../components/feedback/ToastViewport.jsx'
import { useToast } from '../hooks/useToast.js'

const pageTitles = {
  '/dashboard': 'Overview',
  '/students': 'Students',
  '/students/import': 'Import students',
  '/students/new': 'Add student',
  '/courses': 'Courses',
  '/departments': 'Departments',
  '/activity': 'Activity log',
  '/settings': 'Settings',
  '/profile': 'Admin profile',
}

function getPageTitle(pathname) {
  if (pageTitles[pathname]) return pageTitles[pathname]
  if (/^\/students\/[^/]+\/edit$/.test(pathname)) return 'Edit student'
  if (/^\/students\/[^/]+$/.test(pathname)) return 'Student details'
  return 'Overview'
}

function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { admin, logout } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const initials = admin?.name
    ? admin.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()
    : 'AD'

  function handleLogout() {
    logout()
    showToast({ type: 'success', message: 'You have been signed out.' })
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} onLogout={handleLogout} />
      <div className="main-column">
        <header className="topbar">
          <button className="icon-button menu-button" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <Menu size={21} />
          </button>
          <h2 className="topbar-title">{getPageTitle(location.pathname)}</h2>
          <div className="topbar-actions">
            <Link
              className="profile-summary-link"
              to="/profile"
              aria-label={`View profile for ${admin?.name || 'Administrator'}`}
            >
              <div className="profile-summary">
                <div className="avatar">{initials}</div>
                <div className="profile-copy">
                  <strong>{admin?.name || 'Administrator'}</strong>
                  <span>Administrator</span>
                </div>
              </div>
            </Link>
          </div>
        </header>
        <main className="page-content">
          <ToastViewport />
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
