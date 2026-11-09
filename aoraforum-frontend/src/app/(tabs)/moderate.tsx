import { View } from 'react-native'
import { useRouter } from 'expo-router'

import BlankPage from '@/components/BlankPage'
import PostButton from '@/components/content/PostButton'
import { useAuthStore } from '@/store/authStore'

export default function ModerateScreen() {
  const router = useRouter()
  const isAdmin = useAuthStore((state) => !!state.user?.roles.includes('ADMIN'))

  if (isAdmin) {
    return (
      <BlankPage
        title='Quản trị diễn đàn'
        description='Duyệt bài viết và quản lý chuyên mục, thẻ của cộng đồng.'
        actionLabel='Quản lý chuyên mục và thẻ'
        onAction={() => router.push('/taxonomy')}
      >
        <View className='mt-5'>
          <PostButton
            title='Hàng chờ duyệt bài'
            onPress={() => router.push('/post-review')}
          />
        </View>
      </BlankPage>
    )
  }

  return (
    <BlankPage
      title='Kiểm duyệt'
      description='Xem và xử lý bài viết đang chờ duyệt trong phạm vi được giao.'
      actionLabel='Hàng chờ duyệt bài'
      onAction={() => router.push('/post-review')}
    />
  )
}
