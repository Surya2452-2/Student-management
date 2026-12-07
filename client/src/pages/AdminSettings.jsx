import { KeyRound, Plus, Trash2, Users } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { AdminListSkeleton } from '../components/feedback/Skeletons.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useToast } from '../hooks/useToast.js'
import { adminsApi, authApi } from '../services/api.js'

function AdminSettings() {
  const { admin, logout } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [admins, setAdmins] = useState([])
  const [loading, setLoading] = useState(true)
  const [adminsError, setAdminsError] = useState('')
  const [error, setError] = useState('')
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '' })
  const [adding, setAdding] = useState(false)
  const [adminToDelete, setAdminToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [changingPassword, setChangingPassword] = useState(false)
  const requestSequence = useRef(0)

  const loadAdmins = useCallback(async () => {
    const requestId = ++requestSequence.current
    setLoading(true)
    setAdminsError('')
    try {
      const { data } = await adminsApi.getAll()
      if (requestId === requestSequence.current) {
        setAdmins(data.admins || [])
        setError('')
      }
    } catch (requestError) {
      if (requestId === requestSequence.current) {
        const message = requestError.response?.data?.message || 'Unable to load administrator accounts.'
        setAdminsError(message)
        showToast({ type: 'error', message })
      }
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    const timer = window.setTimeout(loadAdmins, 0)
    return () => {
      window.clearTimeout(timer)
      requestSequence.current += 1
    }
  }, [loadAdmins])

  async function createAdmin(event) {
    event.preventDefault()
    setAdding(true)
    try {
      await adminsApi.create(newAdmin)
      setNewAdmin({ name: '', email: '', password: '' })
      showToast({ type: 'success', message: 'Administrator account created.' })
      await loadAdmins()
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to create this administrator.'
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setAdding(false)
    }
  }

  async function removeAdmin() {
    if (!adminToDelete) return
    setDeleting(true)
    try {
      await adminsApi.delete(adminToDelete._id || adminToDelete.id)
      setAdminToDelete(null)
      showToast({ type: 'success', message: 'Administrator account removed.' })
      await loadAdmins()
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to remove this administrator.'
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setDeleting(false)
    }
  }

  async function changePassword(event) {
    event.preventDefault()
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }
    setChangingPassword(true)
    try {
      const { data } = await authApi.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      })
      logout()
      showToast({ type: 'success', message: data.message })
      navigate('/login', { replace: true })
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'Unable to change your password.'
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <div className="settings-page">
      <div className="page-heading">
        <div>
          <div className="date-label">ACCOUNT AND ACCESS</div>
          <h1>Administrator settings</h1>
          <p>Manage administrator access and your sign-in password.</p>
        </div>
      </div>

      {error && <div className="inline-error" role="alert">{error}</div>}

      <div className="settings-grid">
        <section className="content-card settings-card">
          <div className="catalog-heading">
            <div className="catalog-icon"><Users size={19} /></div>
            <div><h2>Administrator accounts</h2><p>All administrators have equal access.</p></div>
          </div>
          {loading ? <AdminListSkeleton /> : adminsError ? (
            <div className="table-state error-state" role="alert">
              <span>{adminsError}</span>
              <button className="button button-secondary" type="button" onClick={loadAdmins} disabled={loading}>Retry</button>
            </div>
          ) : (
            <ul className="admin-list">
              {admins.map((item) => (
                <li key={item._id || item.id} className="admin-list-row">
                  <div><strong>{item.name}</strong><span>{item.email}{item.email === admin?.email ? ' · You' : ''}</span></div>
                  {item.email !== admin?.email && (
                    <button className="row-action row-action-danger" type="button" aria-label={`Remove ${item.email}`} onClick={() => setAdminToDelete(item)}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <form className="settings-form" onSubmit={createAdmin}>
            <h3>Add administrator</h3>
            <label className="form-field">Name<input required minLength={2} maxLength={100} value={newAdmin.name} onChange={(event) => setNewAdmin({ ...newAdmin, name: event.target.value })} /></label>
            <label className="form-field">Email<input required type="email" autoComplete="email" value={newAdmin.email} onChange={(event) => setNewAdmin({ ...newAdmin, email: event.target.value })} /></label>
            <label className="form-field">Temporary password<input required type="password" minLength={12} maxLength={72} autoComplete="new-password" value={newAdmin.password} onChange={(event) => setNewAdmin({ ...newAdmin, password: event.target.value })} /><small>Use at least 12 characters. Ask the new administrator to change it after signing in.</small></label>
            <button className="button button-primary" type="submit" disabled={adding}><Plus size={16} /> {adding ? 'Adding…' : 'Add administrator'}</button>
          </form>
        </section>

        <section className="content-card settings-card">
          <div className="catalog-heading">
            <div className="catalog-icon"><KeyRound size={19} /></div>
            <div><h2>Change your password</h2><p>You will need to sign in again after changing it.</p></div>
          </div>
          <form className="settings-form" onSubmit={changePassword}>
            <label className="form-field">Current password<input required type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })} /></label>
            <label className="form-field">New password<input required type="password" minLength={12} maxLength={72} autoComplete="new-password" value={passwords.newPassword} onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })} /><small>Use at least 12 characters.</small></label>
            <label className="form-field">Confirm new password<input required type="password" minLength={12} maxLength={72} autoComplete="new-password" value={passwords.confirmPassword} onChange={(event) => setPasswords({ ...passwords, confirmPassword: event.target.value })} /></label>
            <button className="button button-primary" type="submit" disabled={changingPassword}>{changingPassword ? 'Updating…' : 'Change password'}</button>
          </form>
        </section>
      </div>

      {adminToDelete && (
        <ConfirmDialog
          title="Remove administrator?"
          message={`Remove ${adminToDelete.email} from the administrator accounts? Their existing sessions will stop working.`}
          busy={deleting}
          onCancel={() => setAdminToDelete(null)}
          onConfirm={removeAdmin}
        />
      )}
    </div>
  )
}

export default AdminSettings
