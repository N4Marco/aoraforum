import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'

import { postError } from '@/features/content/api/postApi'
import { announcementApi } from '@/features/notification/api/announcementApi'
import type { AnnouncementResponse } from '@/features/notification/dto/AnnouncementResponse'

export default function useAnnouncement(id: string) {
  const [item, setItem] = useState<AnnouncementResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItem(await announcementApi.detail(id))
    } catch (failure) {
      setError(postError(failure))
    } finally {
      setLoading(false)
    }
  }, [id])
  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load])
  )

  return { item, error, loading, load }
}
