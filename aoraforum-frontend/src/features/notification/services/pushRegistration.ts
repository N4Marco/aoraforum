import * as Notifications from 'expo-notifications'
import * as SecureStore from 'expo-secure-store'
import { notificationApi } from '@/features/notification/api/notificationApi'
import { useAuthStore } from '@/features/auth/model/authStore'
import { useNotificationStore } from '@/features/notification/model/notificationStore'

const permissionKey = 'aoraforum.notification-permission-requested'
let pending: { actor: string; promise: Promise<boolean> } | null = null

export async function registerPushDevice(
  actor: string,
  requestPermission = false,
  token?: string
): Promise<boolean> {
  if (pending?.actor === actor) return pending.promise
  const promise = register(actor, requestPermission, token)
  pending = { actor, promise }
  try {
    return await promise
  } finally {
    if (pending?.promise === promise) pending = null
  }
}

async function register(
  actor: string,
  requestPermission: boolean,
  token?: string
) {
  const own = () =>
    useAuthStore.getState().status === 'authenticated' &&
    useAuthStore.getState().user?.id === actor
  if (!own()) return false
  let step = 'permission'
  try {
    await Notifications.setNotificationChannelAsync('aora-notifications', {
      name: 'Thông báo Aora Forum',
      importance: Notifications.AndroidImportance.HIGH
    })
    let permission = await Notifications.getPermissionsAsync()
    const asked = await SecureStore.getItemAsync(permissionKey)
    if (
      !permission.granted &&
      permission.canAskAgain &&
      (requestPermission || !asked)
    ) {
      await SecureStore.setItemAsync(permissionKey, 'true')
      permission = await Notifications.requestPermissionsAsync()
    }
    if (!own()) return false
    const granted =
      permission.granted &&
      permission.status === Notifications.PermissionStatus.GRANTED
    useNotificationStore.setState({ permission: granted, pushError: null })
    if (!granted) {
      await notificationApi.disableDevice()
      return false
    }
    step = 'token'
    const value = token ?? (await Notifications.getDevicePushTokenAsync()).data
    if (!own() || typeof value !== 'string') return false
    step = 'registration'
    await notificationApi.registerDevice(value)
    if (!own()) return false
    useNotificationStore.setState({ pushError: null })
    return true
  } catch {
    if (own()) {
      useNotificationStore.setState({
        pushError:
          step === 'token'
            ? 'Chưa lấy được mã thiết bị từ Firebase. Kiểm tra kết nối và dịch vụ Google Play rồi thử lại.'
            : step === 'registration'
              ? 'Chưa đăng ký được thiết bị với máy chủ. Kiểm tra kết nối rồi thử lại.'
              : 'Chưa kiểm tra được quyền thông báo trên thiết bị. Vui lòng thử lại.'
      })
      console.warn(`[FCM] Device registration failed at ${step}`)
    }
    return false
  }
}
