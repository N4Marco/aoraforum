import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'

import {
  getAuthSessionVersion,
  useAuthStore
} from '@/features/auth/model/authStore'
import { profileApi } from '@/features/profile/api/profileApi'
import type { ProfileResponse } from '@/features/profile/dto/ProfileResponse'
import {
  isProfileSessionCurrent,
  syncProfileUser
} from '@/features/profile/model/profileSession'
import { getApiErrorMessage } from '@/shared/api/errorMessage'

export default function useProfile() {
  const userId = useAuthStore((state) => state.user?.id)
  const authenticated = useAuthStore(
    (state) => state.status === 'authenticated'
  )
  const [result, setResult] = useState<{
    version: number
    profile: ProfileResponse
  } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sequence = useRef(0)

  const reload = useCallback(async () => {
    const request = ++sequence.current
    if (!authenticated || !userId) {
      setResult(null)
      setError(null)
      setLoading(false)
      return
    }
    const version = getAuthSessionVersion()
    setLoading(true)
    setError(null)
    try {
      const profile = await profileApi.me()
      if (
        request !== sequence.current ||
        !isProfileSessionCurrent(userId, version)
      )
        return
      setResult({ version, profile })
      syncProfileUser(profile, version)
    } catch (failure) {
      if (
        request === sequence.current &&
        isProfileSessionCurrent(userId, version)
      ) {
        setError(getApiErrorMessage(failure))
      }
    } finally {
      if (request === sequence.current) setLoading(false)
    }
  }, [authenticated, userId])

  useFocusEffect(
    useCallback(() => {
      void reload()
      return () => {
        sequence.current++
      }
    }, [reload])
  )

  const profile =
    result && userId && isProfileSessionCurrent(userId, result.version)
      ? result.profile
      : null
  return { profile, loading, error, reload }
}
