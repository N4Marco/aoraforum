import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import Avatar from '@/components/Avatar'
import type { PostSummary } from '@/types/post'

export default function PostReviewCard({ post }: { post: PostSummary }) {
  const router = useRouter()
  return (
    <Pressable
      accessibilityRole='button'
      onPress={() =>
        router.push({
          pathname: '/post-review-detail',
          params: { id: post.id }
        })
      }
      className='mb-4 rounded-2xl border border-black-200 bg-black-100 p-4'
    >
      <View className='mb-3 flex-row items-center gap-3'>
        <Avatar
          src={post.author.avatarUrl}
          name={post.author.displayName}
          size={36}
        />
        <View className='min-w-0 flex-1'>
          <Text numberOfLines={1} className='font-psemibold text-sm text-white'>
            {post.author.displayName}
          </Text>
          <Text className='mt-1 text-xs text-gray-100'>
            {post.submittedLevel ?? 'Chưa có cấp độ'}
          </Text>
        </View>
        <View
          className={`rounded-lg px-2 py-1 ${post.revision ? 'bg-blue-500/15' : 'bg-secondary/10'}`}
        >
          <Text
            className={`font-pmedium text-xs ${post.revision ? 'text-blue-300' : 'text-secondary'}`}
          >
            {post.revision ? 'Chỉnh sửa' : 'Bài mới'}
          </Text>
        </View>
      </View>
      <Text
        numberOfLines={2}
        className='font-psemibold text-base leading-6 text-white'
      >
        {post.title}
      </Text>
      <View className='mt-3 flex-row items-center gap-2'>
        <Ionicons name='folder-outline' size={14} color='#CDCDE0' />
        <Text numberOfLines={1} className='flex-1 text-xs text-gray-100'>
          {post.categoryName}
        </Text>
      </View>
      <View className='mt-4 flex-row items-center gap-2 border-t border-black-200 pt-3'>
        <Ionicons name='time-outline' size={14} color='#74748A' />
        <Text className='flex-1 text-xs text-gray-100'>
          {post.submittedAt
            ? new Date(post.submittedAt).toLocaleString('vi-VN')
            : 'Chưa có thời gian gửi'}
        </Text>
        <Ionicons name='chevron-forward' size={17} color='#FF9C01' />
      </View>
    </Pressable>
  )
}
