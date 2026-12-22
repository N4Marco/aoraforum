import type { PropsWithChildren } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { useAuthStore } from '@/features/auth/model/authStore'
import { profileApi } from '@/features/profile/api/profileApi'
import { syncProfileUser } from '@/features/profile/hooks/useProfile'
import { RefreshContext } from '@/shared/ui/RefreshContext'

const refreshCurrentProfile = async () => {
  if (useAuthStore.getState().status === 'authenticated') {
    syncProfileUser(await profileApi.me())
  }
}

export default function ApplicationProviders({ children }: PropsWithChildren) {
  return (
    <SafeAreaProvider>
      <RefreshContext.Provider value={refreshCurrentProfile}>
        {children}
      </RefreshContext.Provider>
    </SafeAreaProvider>
  )
}
