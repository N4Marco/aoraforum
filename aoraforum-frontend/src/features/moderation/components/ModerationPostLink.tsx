import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'

import type { ModerationPostReference } from '@/features/moderation/dto/ModerationPostReference'

export default function ModerationPostLink({
  post
}: {
  post: ModerationPostReference
}) {
  const router = useRouter()
  if (!post) {
    return null
  }

  return (
    <View className='gap-2 rounded-xl border border-black-200 bg-primary p-3'>
      <Text
        numberOfLines={2}
        className='font-pmedium text-sm leading-5 text-white'
      >
        {post.title}
      </Text>
      {post.route ? (
        <Pressable
          accessibilityRole='link'
          onPress={() => {
            if (post.route) {
              router.push({ pathname: post.route, params: { id: post.id } })
            }
          }}
          className='min-h-9 flex-row items-center gap-2 self-start'
        >
          <Ionicons name='document-text-outline' size={16} color='#FF9C01' />
          <Text className='font-pmedium text-xs text-secondary'>
            Xem bài viết
          </Text>
          <Ionicons name='arrow-forward' size={14} color='#FF9C01' />
        </Pressable>
      ) : (
        <Text className='text-xs text-gray-100'>
          Bài viết hiện không còn khả dụng.
        </Text>
      )}
    </View>
  )
}
