import { View } from 'react-native'
import { useRouter } from 'expo-router'

import PostList from '@/components/content/PostList'
import PostButton from '@/components/content/PostButton'

export default function CreateScreen() {
  const router = useRouter()

  return (
    <PostList
      mode='mine'
      presentation='management'
      title='Bài viết của tôi'
      header={
        <View className='mb-5 gap-4'>
          <PostButton
            title='Viết bài mới'
            icon='add'
            onPress={() => router.push('/post-editor')}
          />
        </View>
      }
    />
  )
}
