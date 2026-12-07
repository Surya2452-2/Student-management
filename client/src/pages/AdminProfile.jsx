import { KeyRound, Mail, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function AdminProfile() {
  const { admin } = useAuth()
  const name = admin?.name?.trim() || 'Administrator'
  const email = admin?.email || 'Email unavailable'
  const adminId = admin?.id || admin?._id

  return (
    <div className="admin-profile-page">
      <div className="page-heading">
        <div>
          <div className="date-label">YOUR ACCOUNT</div>
          <h1>Admin profile</h1>
          <p>View your administrator account details and access settings.</p>
        </div>
      </div>

      <section className="content-card admin-profile-card" aria-labelledby="admin-profile-name">
        <div className="admin-profile-hero">
          <div className="admin-profile-avatar" aria-hidden="true">{getInitials(name)}</div>
          <div className="admin-profile-identity">
            <span className="admin-profile-label">ADMINISTRATOR ACCOUNT</span>
            <h2 id="admin-profile-name">{name}</h2>
            <span className="admin-profile-email"><Mail size={15} />{email}</span>
          </div>
          <span className="admin-profile-access"><ShieldCheck size={15} /> Active account</span>
        </div>

        <div className="admin-profile-details">
          <div className="admin-profile-detail">
            <span className="admin-profile-detail-icon"><Mail size={17} /></span>
            <div><span>Email address</span><strong>{email}</strong></div>
          </div>
          <div className="admin-profile-detail">
            <span className="admin-profile-detail-icon"><ShieldCheck size={17} /></span>
            <div><span>Account type</span><strong>Administrator</strong></div>
          </div>
          {adminId && (
            <div className="admin-profile-detail">
              <span className="admin-profile-detail-icon"><KeyRound size={17} /></span>
              <div><span>Account ID</span><strong>{adminId}</strong></div>
            </div>
          )}
        </div>

        <div className="admin-profile-footer">
          <p>Need to update your sign-in credentials?</p>
          <Link className="button button-secondary" to="/settings">Manage account settings</Link>
        </div>
      </section>
    </div>
  )
}

export default AdminProfile
