import { useEffect, useRef } from 'react'
import { AppState, Platform } from 'react-native'
import { useRouter } from 'expo-router'
import * as Notifications from 'expo-notifications'
import { notificationApi } from '@/features/notification/api/notificationApi'
import { registerPushDevice } from '@/features/notification/services/pushRegistration'
import { useAuthStore } from '@/features/auth/model/authStore'
import { useNotificationStore } from '@/features/notification/model/notificationStore'
import { notificationTarget } from '@/features/notification/lib/notification'

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const current = useAuthStore.getState().user?.id
    const own =
      !!current && notification.request.content.data?.recipientId === current
    return {
      shouldShowBanner: own,
      shouldShowList: own,
      shouldPlaySound: own,
      shouldSetBadge: false
    }
  }
})

export default function usePushNotifications() {
  const router = useRouter()
  const actor = useAuthStore((state) =>
    state.status === 'authenticated' ? state.user?.id : undefined
  )
  const lastOpened = useRef<string | null>(null)
  const previousActor = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (Platform.OS !== 'android') return
    if (previousActor.current && previousActor.current !== actor) {
      void Notifications.dismissAllNotificationsAsync().catch(() => {})
      Notifications.clearLastNotificationResponse()
      lastOpened.current = null
    }
    previousActor.current = actor
    if (!actor) {
      useNotificationStore.setState({
        unread: 0,
        permission: false,
        pushError: null
      })
      return
    }
    let active = true
    const own = () => active && useAuthStore.getState().user?.id === actor
    const refreshUnread = async () => {
      try {
        const unread = await notificationApi.unread()
        if (own()) useNotificationStore.setState({ unread })
      } catch {
        // The inbox can still be refreshed manually when offline.
      }
    }
    const open = async (
      response: Notifications.NotificationResponse | null
    ) => {
      if (!response || !own()) return
      const data = response.notification.request.content.data
      if (
        data?.recipientId !== actor ||
        typeof data.notificationId !== 'string'
      )
        return
      if (lastOpened.current === data.notificationId) return
      lastOpened.current = data.notificationId
      try {
        const item = await notificationApi.detail(data.notificationId)
        if (!own()) return
        await notificationApi.read(item.id)
        if (!own()) return
        Notifications.clearLastNotificationResponse()
        useNotificationStore.getState().refresh()
        void refreshUnread()
        router.push(notificationTarget(item))
      } catch {
        lastOpened.current = null
        if (own()) router.push('/notification')
      }
    }
    void registerPushDevice(actor)
    void refreshUnread()
    void open(Notifications.getLastNotificationResponse())
    const received = Notifications.addNotificationReceivedListener(
      (notification) => {
        if (own() && notification.request.content.data?.recipientId === actor) {
          useNotificationStore.getState().refresh()
          void refreshUnread()
        }
      }
    )
    const responses = Notifications.addNotificationResponseReceivedListener(
      (response) => void open(response)
    )
    const tokens = Notifications.addPushTokenListener((token) => {
      if (typeof token.data === 'string')
        void registerPushDevice(actor, false, token.data)
    })
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void registerPushDevice(actor)
        void refreshUnread()
        useNotificationStore.getState().refresh()
      }
    })
    return () => {
      active = false
      received.remove()
      responses.remove()
      tokens.remove()
      foreground.remove()
    }
  }, [actor, router])
}
