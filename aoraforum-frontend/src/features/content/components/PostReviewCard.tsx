import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'

import PostAuthorBar from '@/features/content/components/PostAuthorBar'
import type { PostSummaryResponse } from '@/features/content/dto/PostSummaryResponse'

export default function PostReviewCard({
  post
}: {
  post: PostSummaryResponse
}) {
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
      className='gap-3 border-b border-black-200 py-4'
    >
      <PostAuthorBar
        author={post.author}
        categoryName={post.categoryName}
        date={post.submittedAt ?? post.createdAt}
      />
      <View className='gap-1'>
        <Text className='font-psemibold text-base text-white'>
          {post.title}
        </Text>
        <Text className='text-sm text-gray-100' numberOfLines={2}>
          {post.excerpt}
        </Text>
        <Text className='text-sm text-secondary'>
          {post.revision ? 'Bản sửa' : 'Bài mới'} ·{' '}
          {post.reviewClaim?.reviewer
            ? `Đã nhận: ${post.reviewClaim.reviewer.displayName}`
            : 'Chưa có người nhận'}
        </Text>
      </View>
    </Pressable>
  )
}
