import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { profileApi } from '@/features/profile/api/profileApi'
import { postError } from '@/features/content/api/postApi'
import type { PublicProfileResponse } from '@/features/profile/dto/PublicProfileResponse'

export default function usePublicProfile(id: string) {
  const [profile, setProfile] = useState<PublicProfileResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const version = useRef(0)
  const reload = useCallback(async () => {
    const request = ++version.current
    setLoading(true)
    setError(null)
    try {
      const result = await profileApi.publicProfile(id)
      if (request === version.current) setProfile(result)
    } catch (failure) {
      if (request === version.current) setError(postError(failure))
    } finally {
      if (request === version.current) setLoading(false)
    }
  }, [id])
  useFocusEffect(
    useCallback(() => {
      void reload()
      return () => {
        version.current++
      }
    }, [reload])
  )
  return { profile, loading, error, reload }
}
