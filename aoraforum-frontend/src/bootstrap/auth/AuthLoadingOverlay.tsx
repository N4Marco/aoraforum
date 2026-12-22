import { ActivityIndicator, Text, View } from 'react-native'

import { useAuthStore } from '@/features/auth/model/authStore'

export default function AuthLoadingOverlay() {
  const status = useAuthStore((state) => state.status)

  if (status !== 'idle' && status !== 'initializing') {
    return null
  }

  return (
    <View className='absolute inset-0 z-50 items-center justify-center bg-primary px-8'>
      <ActivityIndicator color='#FF9C01' size='large' />
      <Text className='mt-4 text-center font-pregular text-sm text-gray-100'>
        Đang khôi phục phiên đăng nhập...
      </Text>
    </View>
  )
}
