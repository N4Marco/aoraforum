import { View } from 'react-native'
import { useRouter } from 'expo-router'

import PostList from '@/components/content/PostList'
import PostButton from '@/components/content/PostButton'
import LocalPostDrafts from '@/components/content/LocalPostDrafts'

export default function CreateScreen() {
  const router = useRouter()

  return (
    <PostList
      mode='mine'
      title='Bài viết của tôi'
      header={
        <View className='mb-5 gap-4'>
          <PostButton
            title='Viết bài mới'
            onPress={() => router.push('/post-editor')}
          />
          <LocalPostDrafts />
        </View>
      }
    />
  )
}
