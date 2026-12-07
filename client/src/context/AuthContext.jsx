import { useEffect, useMemo, useState } from 'react'
import { AuthContext } from './auth-context.js'
import { authApi } from '../services/api.js'

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('sms_token'))
  const [admin, setAdmin] = useState(() => {
    const savedAdmin = localStorage.getItem('sms_admin')
    return savedAdmin ? JSON.parse(savedAdmin) : null
  })

  async function login(credentials) {
    const { data } = await authApi.login(credentials)
    if (!data.token) {
      throw new Error('The server did not return an authentication token.')
    }

    localStorage.setItem('sms_token', data.token)
    localStorage.setItem('sms_admin', JSON.stringify(data.admin || null))
    setToken(data.token)
    setAdmin(data.admin || null)
  }

  function logout() {
    localStorage.removeItem('sms_token')
    localStorage.removeItem('sms_admin')
    setToken(null)
    setAdmin(null)
  }

  useEffect(() => {
    function handleSessionExpired() {
      localStorage.removeItem('sms_token')
      localStorage.removeItem('sms_admin')
      sessionStorage.setItem('sms_session_expired', '1')
      setToken(null)
      setAdmin(null)
    }

    window.addEventListener('sms:session-expired', handleSessionExpired)
    return () => window.removeEventListener('sms:session-expired', handleSessionExpired)
  }, [])

  const value = useMemo(
    () => ({ token, admin, isAuthenticated: Boolean(token), login, logout }),
    [token, admin],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
