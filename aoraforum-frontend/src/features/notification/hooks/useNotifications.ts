import { useCallback, useRef, useState } from 'react'
import { useFocusEffect, useRouter } from 'expo-router'
import { notificationApi } from '@/features/notification/api/notificationApi'
import { postError } from '@/features/content/api/postApi'
import { useAuthStore } from '@/features/auth/model/authStore'
import { notificationTarget } from '@/features/notification/lib/notification'
import { useNotificationStore } from '@/features/notification/model/notificationStore'
import type { NotificationResponse } from '@/features/notification/dto/NotificationResponse'

export default function useNotifications() {
  const router = useRouter()
  const actor = useAuthStore((state) => state.user?.id)
  const [items, setItems] = useState<NotificationResponse[]>([])
  const [unread, setUnread] = useState(0)
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const version = useRef(0)
  const fetching = useRef(false)
  const load = useCallback(
    async (next: string | null = null) => {
      if (!actor || (next && fetching.current)) {
        return
      }
      const request = ++version.current
      fetching.current = true
      setLoading(true)
      setError(null)
      try {
        const page = await notificationApi.list(next)
        if (request !== version.current) {
          return
        }
        setItems((current) =>
          next
            ? Array.from(
                new Map(
                  [...current, ...page.items].map((item) => [item.id, item])
                ).values()
              )
            : page.items
        )
        setUnread(page.unread)
        useNotificationStore.setState({ unread: page.unread })
        setCursor(page.nextCursor)
      } catch (failure) {
        if (request === version.current) {
          setError(postError(failure))
        }
      } finally {
        if (request === version.current) {
          fetching.current = false
          setLoading(false)
        }
      }
    },
    [actor]
  )
  useFocusEffect(
    useCallback(() => {
      if (actor) void load()
      else {
        setItems([])
        setUnread(0)
      }
      const unsubscribe = useNotificationStore.subscribe(
        (current, previous) => {
          if (current.revision !== previous.revision && actor) void load()
        }
      )
      return () => {
        version.current++
        fetching.current = false
        unsubscribe()
      }
    }, [actor, load])
  )

  const open = async (item: NotificationResponse) => {
    if (busy) {
      return
    }
    const request = ++version.current
    fetching.current = false
    setLoading(false)
    setBusy(true)
    try {
      await notificationApi.read(item.id)
      if (
        request !== version.current ||
        useAuthStore.getState().user?.id !== actor
      ) {
        return
      }
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id
            ? { ...entry, readAt: entry.readAt ?? new Date().toISOString() }
            : entry
        )
      )
      if (!item.readAt) {
        setUnread((current) => Math.max(0, current - 1))
      }
      useNotificationStore.setState({
        unread: Math.max(
          0,
          useNotificationStore.getState().unread - (item.readAt ? 0 : 1)
        )
      })
      router.push(notificationTarget(item))
    } catch (failure) {
      if (request === version.current) {
        setError(postError(failure))
      }
    } finally {
      setBusy(false)
    }
  }
  const readAll = async () => {
    if (busy || fetching.current) {
      return
    }
    const request = ++version.current
    fetching.current = false
    setLoading(false)
    setBusy(true)
    try {
      await notificationApi.readAll()
      if (
        request !== version.current ||
        useAuthStore.getState().user?.id !== actor
      ) {
        return
      }
      setItems((current) =>
        current.map((item) => ({
          ...item,
          readAt: item.readAt ?? new Date().toISOString()
        }))
      )
      setUnread(0)
      useNotificationStore.setState({ unread: 0 })
    } catch (failure) {
      if (request === version.current) {
        setError(postError(failure))
      }
    } finally {
      setBusy(false)
    }
  }
  return {
    actor,
    items,
    unread,
    loading,
    busy,
    error,
    open,
    readAll,
    reload: () => load(),
    more: () => {
      if (cursor && !loading && !busy) {
        void load(cursor)
      }
    }
  }
}
