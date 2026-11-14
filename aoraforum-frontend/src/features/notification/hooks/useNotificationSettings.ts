import { useCallback, useState } from 'react'
import { AppState, Linking } from 'react-native'
import { useFocusEffect } from 'expo-router'
import * as Notifications from 'expo-notifications'

import { useAuthStore } from '@/features/auth/model/authStore'
import { postError } from '@/features/content/api/postApi'
import { notificationApi } from '@/features/notification/api/notificationApi'
import { useNotificationStore } from '@/features/notification/model/notificationStore'
import { registerPushDevice } from '@/features/notification/services/pushRegistration'

export default function useNotificationSettings() {
  const permission = useNotificationStore((state) => state.permission)
  const pushError = useNotificationStore((state) => state.pushError)
  const [community, setCommunity] = useState(true)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [registering, setRegistering] = useState(false)
  const actor = useAuthStore((state) => state.user?.id)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await notificationApi.preferences()
      setCommunity(result.communityPush)
    } catch (failure) {
      setError(postError(failure))
    } finally {
      setLoading(false)
    }
  }, [])
  useFocusEffect(
    useCallback(() => {
      const check = () =>
        Notifications.getPermissionsAsync()
          .then((value) =>
            useNotificationStore.setState({ permission: value.granted })
          )
          .catch(() => {})
      void load()
      void check()
      const listener = AppState.addEventListener('change', (state) => {
        if (state === 'active') void check()
      })
      return () => listener.remove()
    }, [load])
  )
  const save = async (value: boolean) => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await notificationApi.savePreferences(value)
      setCommunity(value)
    } catch (failure) {
      setError(postError(failure))
    } finally {
      setBusy(false)
    }
  }
  const enable = async () => {
    if (!actor || registering) return
    setRegistering(true)
    try {
      const granted = await registerPushDevice(actor, true)
      if (!granted && !useNotificationStore.getState().pushError) {
        const current = await Notifications.getPermissionsAsync()
        if (!current.canAskAgain || current.granted)
          await Linking.openSettings()
      }
    } finally {
      setRegistering(false)
    }
  }

  return {
    permission,
    pushError,
    community,
    loading,
    busy,
    registering,
    error,
    load,
    save,
    enable
  }
}
