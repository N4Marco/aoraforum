import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'

import Avatar from '@/components/Avatar'
import type { PostSummary } from '@/types/post'
import { postStatusLabels } from '@/utils/post'

export default function PostCard({
  post,
  status = false,
  featured = false
}: {
  post: PostSummary
  status?: boolean
  featured?: boolean
}) {
  const router = useRouter()

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={post.title || 'Bản nháp chưa có tiêu đề'}
      onPress={() =>
        router.push({ pathname: '/post', params: { id: post.id } })
      }
      className={`mb-4 rounded-2xl border bg-black-100 p-4 ${featured ? 'border-secondary/40' : 'border-black-200'}`}
    >
      {featured ? (
        <Text className='mb-3 text-xs text-secondary'>Bài nổi bật</Text>
      ) : null}
      <View className='mb-3 flex-row items-center gap-3'>
        <Avatar
          src={post.author.avatarUrl}
          name={post.author.displayName}
          size={34}
        />
        <View className='flex-1'>
          <Text className='font-pmedium text-sm text-white'>
            {post.author.displayName}
          </Text>
          <Text className='mt-1 text-xs text-gray-100'>
            {post.categoryName} ·{' '}
            {new Date(post.publishedAt ?? post.createdAt).toLocaleDateString(
              'vi-VN'
            )}
          </Text>
        </View>
      </View>
      <Text className='font-psemibold text-lg text-white'>
        {post.title || 'Bản nháp chưa có tiêu đề'}
      </Text>
      <Text numberOfLines={3} className='mt-2 text-sm leading-6 text-gray-100'>
        {post.spoiler ? 'Nội dung có spoiler' : post.excerpt}
      </Text>
      {status ? (
        <Text className='mt-3 text-xs text-secondary'>
          {postStatusLabels[post.status] ?? post.status}
          {post.status === 'PUBLISHED' && post.revisionStatus !== 'PUBLISHED'
            ? ' · Bản sửa: ' +
              (postStatusLabels[post.revisionStatus] ?? post.revisionStatus)
            : ''}
        </Text>
      ) : null}
    </Pressable>
  )
}
