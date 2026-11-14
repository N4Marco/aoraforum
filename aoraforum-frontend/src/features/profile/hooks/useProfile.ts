import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'

import { getApiErrorMessage } from '@/shared/api/errorMessage'
import { profileApi } from '@/features/profile/api/profileApi'
import { useAuthStore } from '@/features/auth/model/authStore'
import type { ProfileResponse } from '@/features/profile/dto/ProfileResponse'

export function syncProfileUser(profile: ProfileResponse) {
  const current = useAuthStore.getState()
  if (current.status === 'authenticated' && current.user?.id === profile.id) {
    useAuthStore.setState({
      user: {
        ...current.user,
        username: profile.username,
        roles: profile.roles
      }
    })
  }
}

export default function useProfile() {
  const userId = useAuthStore((state) => state.user?.id)
  const [profile, setProfile] = useState<ProfileResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const reload = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    try {
      const next = await profileApi.me()
      if (useAuthStore.getState().user?.id !== userId) return
      setProfile(next)
      syncProfileUser(next)
      setError(null)
    } catch (failure) {
      setError(getApiErrorMessage(failure))
    } finally {
      setLoading(false)
    }
  }, [userId])
  useFocusEffect(
    useCallback(() => {
      void reload()
    }, [reload])
  )
  return {
    profile: profile?.id === userId ? profile : null,
    error,
    loading,
    reload
  }
}
