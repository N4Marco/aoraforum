import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { announcementApi } from '@/features/notification/api/announcementApi'
import { postError } from '@/features/content/api/postApi'
import type {
  AnnouncementResponse,
  AnnouncementStatus
} from '@/features/notification/dto/AnnouncementResponse'

export default function useAnnouncements() {
  const [status, setStatus] = useState<AnnouncementStatus | ''>('')
  const [items, setItems] = useState<AnnouncementResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const next = useRef(0)
  const more = useRef(true)
  const version = useRef(0)
  const fetching = useRef(false)
  const load = useCallback(
    async (reset = false) => {
      if (!reset && (fetching.current || !more.current)) return
      const request = ++version.current
      fetching.current = true
      setLoading(true)
      setError(null)
      const page = reset ? 0 : next.current
      try {
        const result = await announcementApi.list(status, page)
        if (request !== version.current) return
        setItems((current) =>
          reset
            ? result.items
            : Array.from(
                new Map(
                  [...current, ...result.items].map((item) => [item.id, item])
                ).values()
              )
        )
        next.current = page + 1
        more.current = result.hasMore
      } catch (failure) {
        if (request === version.current) setError(postError(failure))
      } finally {
        if (request === version.current) {
          fetching.current = false
          setLoading(false)
        }
      }
    },
    [status]
  )
  useFocusEffect(
    useCallback(() => {
      void load(true)
      return () => {
        version.current++
        fetching.current = false
      }
    }, [load])
  )
  return {
    items,
    status,
    setStatus,
    error,
    loading,
    reload: () => load(true),
    more: () => void load()
  }
}
