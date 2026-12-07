import { ArrowRight, Eye, EyeOff, GraduationCap, LoaderCircle, LockKeyhole, Mail } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import { useToast } from '../hooks/useToast.js'
import ToastViewport from '../components/feedback/ToastViewport.jsx'

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const submissionLock = useRef(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { login, isAuthenticated } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (sessionStorage.getItem('sms_session_expired')) {
      sessionStorage.removeItem('sms_session_expired')
      showToast({ type: 'warning', message: 'Your session expired. Please sign in again.' })
    }
  }, [showToast])

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submissionLock.current) return
    submissionLock.current = true
    setSubmitting(true)
    try {
      await login({ email, password })
      showToast({ type: 'success', message: 'Welcome back.' })
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (error) {
      const message = error.response?.data?.message
        || (error.code === 'ECONNABORTED'
          ? 'Sign-in timed out. Check your connection and try again.'
          : error.message === 'Network Error'
            ? 'Unable to reach the sign-in service. Check your connection and try again.'
            : error.message || 'Unable to sign in.')
      showToast({ type: 'error', message })
    } finally {
      submissionLock.current = false
      setSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      {submitting && <AuthenticationLoader message="Verifying your credentials…" />}
      <section className="login-panel">
        <ToastViewport className="toast-viewport-login" />
        <div className="login-brand">
          <div className="brand-mark"><GraduationCap size={24} /></div>
          <span>Campusly</span>
        </div>
        <div className="login-content">
          <div className="login-eyebrow"><span /> ADMIN PORTAL</div>
          <h1>Welcome back</h1>
          <p className="login-subtitle">Sign in to manage your students and campus.</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="email">Email address</label>
            <div className="input-wrap">
              <Mail size={18} />
              <input
                autoComplete="username"
                id="email"
                name="email"
                type="email"
                placeholder="admin@campus.edu"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="password-label">
              <label htmlFor="password">Password</label>
            </div>
            <div className="input-wrap">
              <LockKeyhole size={18} />
              <input
                autoComplete="current-password"
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((shown) => !shown)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button className="login-submit" type="submit" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in to dashboard'}
              {!submitting && <ArrowRight size={18} />}
            </button>
          </form>
          <div className="login-secure"><LockKeyhole size={14} /> Secure administrator access</div>
        </div>
        <div className="login-footer">© 2026 Campusly · Student Management</div>
      </section>
      <section className="login-art" aria-label="Campus management platform">
        <div className="art-glow art-glow-one" />
        <div className="art-glow art-glow-two" />
        <div className="art-content">
          <div className="art-mark"><GraduationCap size={26} /></div>
          <div className="art-kicker">EVERY STUDENT. EVERY POSSIBILITY.</div>
          <h2>Make room for<br />what’s next.</h2>
          <p>A clearer view of your campus starts here. Keep student records organized and your team in sync.</p>
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-grid" />
        </div>
        <span className="art-caption">Thoughtful tools for thriving campuses</span>
      </section>
    </main>
  )
}

function AuthenticationLoader({ message }) {
  return (
    <div className="auth-loading-screen" role="status" aria-live="polite" aria-busy="true">
      <div className="auth-loading-glow" aria-hidden="true" />
      <div className="auth-loading-content">
        <div className="auth-loading-brand">
          <div className="brand-mark"><GraduationCap size={24} /></div>
          <span>Campusly</span>
        </div>
        <LoaderCircle className="auth-loading-spinner" size={38} aria-hidden="true" />
        <p>{message}</p>
      </div>
    </div>
  )
}

export default Login
