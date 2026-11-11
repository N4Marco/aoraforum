import { Pressable, Text, useWindowDimensions, View } from 'react-native'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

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
  const { width } = useWindowDimensions()
  const compact = width < 600
  const thumbnail = post.spoiler ? null : post.thumbnail
  const thumbnailWidth = compact ? 108 : Math.min(320, (width - 40) * 0.3)
  const thumbnailIsImage = thumbnail?.mimeType.startsWith('image/')
  const video = thumbnail?.type === 'VIDEO'
  const hasRevision =
    post.status === 'PUBLISHED' && post.revisionStatus !== 'PUBLISHED'

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={post.title || 'Bản nháp chưa có tiêu đề'}
      onPress={() =>
        router.push({ pathname: '/post', params: { id: post.id } })
      }
      className='border-b border-black-200 py-5'
    >
      <View className='flex-row gap-4'>
        <View className='min-w-0 flex-1'>
          {featured ? (
            <View className='mb-2 flex-row items-center gap-1'>
              <Ionicons name='star' size={12} color='#FF9C01' />
              <Text className='text-xs text-secondary'>Bài nổi bật</Text>
            </View>
          ) : null}
          <Text
            numberOfLines={2}
            className='font-psemibold text-white'
            style={{
              fontSize: compact ? 16 : 20,
              lineHeight: compact ? 23 : 29
            }}
          >
            {post.title || 'Bản nháp chưa có tiêu đề'}
          </Text>
          <Text
            numberOfLines={2}
            className='mt-2 text-gray-100'
            style={{
              fontSize: compact ? 13 : 16,
              lineHeight: compact ? 20 : 25
            }}
          >
            {post.spoiler
              ? 'Nội dung có spoiler. Mở bài để xem.'
              : post.excerpt}
          </Text>
          <View className='mt-4 flex-row items-center gap-2'>
            <Avatar
              src={post.author.avatarUrl}
              name={post.author.displayName}
              size={26}
            />
            <Text numberOfLines={1} className='flex-1 text-xs text-gray-100'>
              {post.author.displayName}
            </Text>
          </View>
          <Text numberOfLines={1} className='mt-2 text-xs text-gray-100'>
            {post.categoryName} ·{' '}
            {new Date(post.publishedAt ?? post.createdAt).toLocaleDateString(
              'vi-VN'
            )}
          </Text>
          {status ? (
            <Text className='mt-2 text-xs text-secondary'>
              {postStatusLabels[post.status] ?? post.status}
              {hasRevision
                ? ` · Bản sửa: ${postStatusLabels[post.revisionStatus] ?? post.revisionStatus}`
                : ''}
            </Text>
          ) : null}
        </View>
        {thumbnail ? (
          <View
            className='self-center overflow-hidden rounded-2xl bg-black-200'
            style={{ width: thumbnailWidth, aspectRatio: compact ? 1 : 16 / 9 }}
          >
            {thumbnailIsImage ? (
              <Image
                source={{ uri: thumbnail.url }}
                style={{ width: '100%', height: '100%' }}
                contentFit='cover'
                transition={150}
                recyclingKey={thumbnail.id}
                accessibilityLabel={
                  video ? 'Ảnh xem trước video' : 'Ảnh bài viết'
                }
              />
            ) : null}
            {video ? (
              <View className='absolute inset-0 items-center justify-center'>
                <View className='h-11 w-11 items-center justify-center rounded-full bg-black/65'>
                  <Ionicons name='play' size={24} color='white' />
                </View>
              </View>
            ) : null}
            {post.mediaCount > 1 ? (
              <View className='absolute bottom-2 right-2 flex-row items-center gap-1 rounded-full bg-black/70 px-2 py-1'>
                <Ionicons name='images-outline' size={13} color='white' />
                <Text className='text-xs text-white'>
                  +{post.mediaCount - 1}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  )
}
