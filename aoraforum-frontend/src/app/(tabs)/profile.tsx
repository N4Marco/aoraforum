import { Alert, Pressable, Text } from 'react-native'
import { useRouter } from 'expo-router'

import BlankPage from '@/components/BlankPage'
import { useAuthStore } from '@/store/authStore'

export default function ProfileScreen() {
  const router = useRouter()
  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)
  const isAuthenticated = status === 'authenticated' && user !== null
  const isSigningOut = status === 'signing-out'

  const performSignOut = async () => {
    try {
      await signOut()
      router.replace('/home')
    } catch {
      Alert.alert(
        'Chưa thể đăng xuất an toàn',
        'Ứng dụng chưa thể xóa thông tin đăng nhập trên thiết bị. Vui lòng thử lại.'
      )
      router.replace('/home')
    }
  }

  const handleAction = () => {
    if (!isAuthenticated) {
      router.push('/sign-in')
      return
    }

    Alert.alert(
      'Đăng xuất',
      'Bạn có muốn kết thúc phiên đăng nhập trên thiết bị này?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đăng xuất',
          style: 'destructive',
          onPress: () => void performSignOut()
        }
      ]
    )
  }

  return (
    <BlankPage
      title={isAuthenticated ? user.username : 'Hồ sơ'}
      description={
        isAuthenticated
          ? 'Trang hồ sơ chi tiết đang được hoàn thiện.'
          : 'Đăng nhập để xem và quản lý hồ sơ của bạn.'
      }
      actionLabel={
        isSigningOut
          ? 'Đang đăng xuất...'
          : isAuthenticated
            ? 'Đăng xuất'
            : 'Đăng nhập'
      }
      actionDisabled={isSigningOut}
      onAction={handleAction}
    >
      {isAuthenticated ? (
        <Pressable
          accessibilityRole='button'
          disabled={isSigningOut}
          onPress={() => router.push('/security')}
          className='mt-6 h-12 items-center justify-center rounded-2xl border border-secondary/60'
        >
          <Text className='font-psemibold text-sm text-secondary'>
            Bảo mật tài khoản
          </Text>
        </Pressable>
      ) : null}
    </BlankPage>
  )
}
