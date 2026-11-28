import { useRouter } from 'expo-router'
import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useAuthStore } from '@/features/auth/model/authStore'
import ActionButton from '@/shared/ui/ActionButton'

export default function AccountScreen() {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)
  const isAdmin = user?.roles.includes('ADMIN')

  return (
    <SafeAreaView className='flex-1 bg-primary px-5'>
      <Text className='py-5 font-pbold text-2xl text-white'>Tài khoản</Text>
      {user ? (
        <View className='gap-4'>
          <Text className='font-pmedium text-lg text-white'>
            {user.username}
          </Text>
          <ActionButton
            title='Bài của tôi'
            onPress={() => router.push('/post-manage')}
          />
          {isAdmin ? (
            <>
              <ActionButton
                title='Chuyên mục và thẻ'
                onPress={() => router.push('/taxonomy')}
              />
              <ActionButton
                title='Quản lý phân quyền'
                onPress={() => router.push('/admin-accounts')}
              />
            </>
          ) : null}
          <ActionButton
            title='Đăng xuất'
            danger
            onPress={() => void signOut().then(() => router.replace('/home'))}
          />
        </View>
      ) : (
        <ActionButton
          title='Đăng nhập'
          primary
          onPress={() => router.push('/sign-in')}
        />
      )}
    </SafeAreaView>
  )
}
