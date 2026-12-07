import {
  getAuthSessionVersion,
  useAuthStore
} from '@/features/auth/model/authStore'
import type { ProfileResponse } from '@/features/profile/dto/ProfileResponse'

export function isProfileSessionCurrent(userId: string, version: number) {
  const state = useAuthStore.getState()
  return (
    getAuthSessionVersion() === version &&
    state.status === 'authenticated' &&
    state.user?.id === userId
  )
}

export function syncProfileUser(profile: ProfileResponse, version: number) {
  useAuthStore.getState().updateProfileUser(profile, version)
}
