import { createContext, useContext, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user')
    return stored ? JSON.parse(stored) : null
  })

  const finishLogin = (data, username) => {
    const { access, refresh, tenant_id, role } = data

    localStorage.setItem('access_token', access)
    localStorage.setItem('refresh_token', refresh)
    localStorage.setItem('tenant_id', tenant_id)

    queryClient.clear()   // never show the previous user's cached lists
    const userData = { username, role, tenant_id }
    localStorage.setItem('user', JSON.stringify(userData))
    setUser(userData)

    return role
  }

  // Returns the role when signed in, or { twoFactor: { challenge, method, email_hint } } when the
  // person has two-step sign-in on — the login page then asks for the code and calls verifyTwoFactor.
  const login = async (company_code, username, password) => {
    const res = await api.post('/accounts/login/', { company_code, username, password })
    if (res.data.two_factor_required) {
      return { twoFactor: { challenge: res.data.challenge, method: res.data.method, email_hint: res.data.email_hint, username } }
    }
    return finishLogin(res.data, username)
  }

  const verifyTwoFactor = async (twoFactor, code) => {
    const res = await api.post('/accounts/login/2fa/', { challenge: twoFactor.challenge, code })
    return finishLogin(res.data, twoFactor.username)
  }

  const resendTwoFactor = async (twoFactor) => {
    const res = await api.post('/accounts/login/2fa/resend/', { challenge: twoFactor.challenge })
    return res.data
  }

  const logout = async () => {
    try {
      const refresh = localStorage.getItem('refresh_token')
      await api.post('/accounts/logout/', { refresh })
    } catch (_) {}
    localStorage.clear()
    queryClient.clear()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, verifyTwoFactor, resendTwoFactor, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
