import type { PropsWithChildren } from 'react'

import { useAuthStore } from '@/store/authStore'
import type { AuthUser } from '@/types/auth'

type LegacyStateUpdater<T> = T | ((currentValue: T) => T)

export const useGlobalContext = () => {
  const user = useAuthStore((state) => state.user)
  const status = useAuthStore((state) => state.status)

  const setServerUser = (value: LegacyStateUpdater<AuthUser | null>): void => {
    const currentUser = useAuthStore.getState().user
    const nextUser = typeof value === 'function' ? value(currentUser) : value

    if (!nextUser) {
      void useAuthStore.getState().signOut()
      return
    }

    if (currentUser) {
      useAuthStore.setState({ user: { ...currentUser, ...nextUser } })
    }
  }

  const setIsLoggedIn = (value: LegacyStateUpdater<boolean>): void => {
    const isLoggedIn = useAuthStore.getState().status === 'authenticated'
    const nextValue = typeof value === 'function' ? value(isLoggedIn) : value

    if (!nextValue) {
      void useAuthStore.getState().signOut()
    }
  }

  return {
    isLoggedIn: status === 'authenticated',
    serverUser: user,
    isLoading: status === 'idle' || status === 'initializing',
    setIsLoggedIn,
    setServerUser
  }
}

export const useGlobalProvider = useGlobalContext

const GlobalProvider = ({ children }: PropsWithChildren) => children

export default GlobalProvider
