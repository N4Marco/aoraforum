import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  AppState,
  Linking,
  ScrollView,
  Switch,
  Text,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from 'expo-router'
import * as Notifications from 'expo-notifications'
import AdminHeader from '@/components/administration/AdminHeader'
import PostButton from '@/components/content/PostButton'
import { notificationApi } from '@/api/notificationApi'
import { postError } from '@/api/postApi'
import { useNotificationStore } from '@/store/notificationStore'
import { registerPushDevice } from '@/api/pushRegistration'
import { useAuthStore } from '@/store/authStore'

export default function NotificationSettingsScreen() {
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
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <AdminHeader title='Cài đặt thông báo' />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 20 }}>
        <View className='gap-3 rounded-xl border border-black-200 bg-black-100 p-4'>
          <Text className='font-psemibold text-base text-white'>
            Thông báo trên thiết bị
          </Text>
          <Text className='text-sm text-gray-100'>
            {permission
              ? 'Đã cho phép thông báo.'
              : 'Chưa cho phép thông báo trên thiết bị này.'}
          </Text>
          {pushError ? (
            <Text className='text-xs leading-5 text-red-300'>{pushError}</Text>
          ) : null}
          {!permission || pushError ? (
            <PostButton
              title={
                registering
                  ? 'Đang đăng ký thông báo...'
                  : permission
                    ? 'Thử đăng ký lại thiết bị'
                    : 'Bật thông báo'
              }
              icon='notifications-outline'
              primary
              disabled={registering}
              onPress={() => void enable()}
            />
          ) : null}
          <PostButton
            title='Mở cài đặt thiết bị'
            icon='settings-outline'
            onPress={() => void Linking.openSettings()}
          />
        </View>
        {error ? (
          <View className='gap-3'>
            <Text className='text-red-300'>{error}</Text>
            <PostButton title='Thử lại' onPress={() => void load()} />
          </View>
        ) : null}
        {loading ? (
          <ActivityIndicator color='#FF9C01' />
        ) : (
          <View className='gap-3 rounded-xl border border-black-200 p-4'>
            <View className='flex-row items-center justify-between gap-3'>
              <Text className='flex-1 font-psemibold text-sm text-white'>
                Thông báo chung từ Admin
              </Text>
              <Switch
                accessibilityLabel='Nhận thông báo đẩy chung từ Admin'
                value={community}
                disabled={busy || !!error}
                onValueChange={(value) => void save(value)}
                trackColor={{ true: '#FF9C01' }}
              />
            </View>
            <Text className='text-xs leading-5 text-gray-100'>
              Tắt thông báo đẩy chung. Thông báo vẫn xuất hiện trong ứng dụng.
            </Text>
          </View>
        )}
        <Text className='text-sm leading-6 text-gray-100'>
          Kết quả duyệt bài, xử lý vi phạm, khiếu nại, thay đổi bảo mật, quyền
          tài khoản và lịch bảo trì vẫn được gửi khi thiết bị cho phép thông
          báo.
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}
