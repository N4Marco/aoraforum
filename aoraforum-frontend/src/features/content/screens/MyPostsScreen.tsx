import { View } from 'react-native'
import { useRouter } from 'expo-router'

import PostList from '@/features/content/components/PostList'
import ActionButton from '@/shared/ui/ActionButton'

export default function MyPostsScreen() {
  const router = useRouter()

  return (
    <PostList
      mode='mine'
      presentation='management'
      title='Bài viết của tôi'
      header={
        <View className='mb-5 gap-4'>
          <ActionButton
            title='Viết bài mới'
            icon='add'
            onPress={() => router.push('/post-editor')}
          />
        </View>
      }
    />
  )
}
