import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, ApiError } from './api.js'

// Who is signed in, asked from the server once per page load.
// status: 'loading' | 'in' | 'out'
const Ctx = createContext({ status: 'loading', user: null, refresh: async () => {}, signOut: async () => {} })

export function SessionProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null })

  const refresh = useCallback(async () => {
    try {
      const user = await api.me()
      setState({ status: 'in', user })
      return user
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 401) console.warn('session check failed', e)
      setState({ status: 'out', user: null })
      return null
    }
  }, [])

  const signOut = useCallback(async () => {
    try {
      await api.logout()
    } finally {
      setState({ status: 'out', user: null })
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  return <Ctx.Provider value={{ ...state, refresh, signOut }}>{children}</Ctx.Provider>
}

export const useSession = () => useContext(Ctx)
