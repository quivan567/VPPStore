import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api'
import { trackEvent } from '../utils/tracking'

const AuthContext = createContext(null)

// Backend co the tra ve { user: {...} } hoac truc tiep {...}: chap nhan ca hai
const unwrap = (res) => res?.user ?? res
const MIN_AUTH_LOADING_MS = 700

async function waitForAuthRequest(request) {
  const minimumLoadingTime = new Promise((resolve) => setTimeout(resolve, MIN_AUTH_LOADING_MS))
  try {
    return await request()
  } finally {
    await minimumLoadingTime
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Khoi phuc phien dang nhap khi tai trang (cookie Session)
  useEffect(() => {
    let alive = true
    authApi
      .me()
      .then((res) => alive && setUser(unwrap(res)))
      .catch(() => alive && setUser(null))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [])

  // Phien het han / bi 401 tu bat ky API nao
  useEffect(() => {
    const onUnauthorized = () => setUser(null)
    window.addEventListener('auth:unauthorized', onUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized)
  }, [])

  const login = useCallback(async (email, password) => {
    const u = unwrap(await waitForAuthRequest(() => authApi.login({ email, password })))
    setUser(u)
    trackEvent('login', { role: u?.role })
    return u
  }, [])

  const register = useCallback(async (payload) => {
    const res = await waitForAuthRequest(() => authApi.register(payload))
    trackEvent('register')
    return res
  }, [])

  const logout = useCallback(async () => {
    trackEvent('logout')
    try {
      await authApi.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: !!user,
      isAdmin: user?.role === 'ADMIN',
      login,
      register,
      logout,
      setUser,
    }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth phải được dùng bên trong AuthProvider')
  return ctx
}
