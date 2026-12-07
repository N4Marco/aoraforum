import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'

import { profileApi } from '@/features/profile/api/profileApi'
import type { PublicProfileResponse } from '@/features/profile/dto/PublicProfileResponse'
import { getApiErrorMessage } from '@/shared/api/errorMessage'

export default function usePublicProfile(id: string) {
  const [profile, setProfile] = useState<PublicProfileResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const sequence = useRef(0)
  const reload = useCallback(async () => {
    const request = ++sequence.current
    setLoading(true)
    setError(null)
    try {
      const value = await profileApi.publicProfile(id)
      if (request === sequence.current) setProfile(value)
    } catch (failure) {
      if (request === sequence.current) setError(getApiErrorMessage(failure))
    } finally {
      if (request === sequence.current) setLoading(false)
    }
  }, [id])
  useFocusEffect(
    useCallback(() => {
      void reload()
      return () => {
        sequence.current++
      }
    }, [reload])
  )
  return {
    profile: profile?.id === id ? profile : null,
    loading,
    error,
    reload
  }
}
