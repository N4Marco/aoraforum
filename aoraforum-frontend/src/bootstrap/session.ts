import { useAuthStore } from '@/features/auth/model/authStore'
import { authTokenVault } from '@/features/auth/storage/authTokenVault'
import { configureAuthLifecycle } from '@/shared/api/client'

configureAuthLifecycle({
  getAccessToken: () => authTokenVault.getAccessToken(),
  refreshAccessToken: () => useAuthStore.getState().refreshSession(),
  onSessionExpired: () => useAuthStore.getState().expireSession()
})
