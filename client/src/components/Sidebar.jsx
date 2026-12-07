import {
  BookOpen,
  Building2,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Settings,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Students', to: '/students', icon: Users },
  { label: 'Courses', to: '/courses', icon: BookOpen },
  { label: 'Departments', to: '/departments', icon: Building2 },
  { label: 'Activity log', to: '/activity', icon: History },
  { label: 'Admin profile', to: '/profile', icon: UserRound },
  { label: 'Settings', to: '/settings', icon: Settings },
]

function Sidebar({ open, onClose, onLogout }) {
  return (
    <>
      <button
        className={`sidebar-backdrop ${open ? 'is-visible' : ''}`}
        aria-label="Close navigation"
        onClick={onClose}
      />
      <aside className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><GraduationCap size={23} /></div>
          <div>
            <span className="brand-name">Campusly</span>
            <span className="brand-caption">ADMIN CONSOLE</span>
          </div>
          <button className="icon-button sidebar-close" aria-label="Close menu" onClick={onClose}>
            <X size={19} />
          </button>
        </div>

        <div className="nav-section-label">MENU</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={19} strokeWidth={1.9} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button className="logout-button" onClick={onLogout}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
