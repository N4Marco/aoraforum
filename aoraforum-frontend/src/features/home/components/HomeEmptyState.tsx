import { Image, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/features/auth/model/authStore'
import ActionButton from '@/shared/ui/ActionButton'

const emptyImage = require('@/assets/images/empty.png')

export default function HomeEmptyState({ searching }: { searching: boolean }) {
  const router = useRouter()
  const authenticated = useAuthStore((state) => !!state.user)
  return (
    <View className='items-center py-6'>
      <Image source={emptyImage} className='h-52 w-64' resizeMode='contain' />
      <Text className='font-psemibold text-lg text-white'>
        {searching ? 'Không tìm thấy bài viết' : 'Chưa có bài viết'}
      </Text>
      <Text className='mb-5 mt-2 text-center text-sm text-gray-100'>
        {searching
          ? 'Thử tiêu đề khác hoặc đổi chuyên mục.'
          : 'Chia sẻ bài viết đầu tiên với cộng đồng.'}
      </Text>
      <View className='w-full'>
        <ActionButton
          title='Viết bài mới'
          icon='add'
          onPress={() =>
            router.push(authenticated ? '/post-editor' : '/(auth)/sign-in')
          }
        />
      </View>
    </View>
  )
}
