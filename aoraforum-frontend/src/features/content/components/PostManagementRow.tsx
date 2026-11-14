import { Pressable, Text, View, useWindowDimensions } from 'react-native'
import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import Ribbon from '@/shared/ui/Ribbon'
import RelativeTime from '@/shared/ui/RelativeTime'
import type { PostSummaryResponse } from '@/features/content/dto/PostSummaryResponse'
import { postStatusColors, postStatusLabels } from '@/features/content/lib/post'

export default function PostManagementRow({
  post
}: {
  post: PostSummaryResponse
}) {
  const router = useRouter()
  const { width } = useWindowDimensions()
  const compact = width < 600
  const thumbnail = post.thumbnail
  const status = post.status === 'PUBLISHED' ? post.revisionStatus : post.status

  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={post.title || 'Bản nháp chưa có tiêu đề'}
      onPress={() =>
        router.push({ pathname: '/post-manage', params: { id: post.id } })
      }
      className='relative border-b border-black-200 pb-5'
    >
      <View className='mb-1 min-h-12 justify-center px-16'>
        <Text className='text-center font-pbold text-xs text-white'>
          {post.categoryName}
        </Text>
      </View>
      <Text
        numberOfLines={2}
        className='w-full font-psemibold text-white'
        style={{ fontSize: compact ? 14 : 16, lineHeight: compact ? 21 : 24 }}
      >
        {post.title || 'Bản nháp chưa có tiêu đề'}
      </Text>
      <View className='mt-2 flex-row items-center gap-4'>
        <Text
          numberOfLines={3}
          className={`min-w-0 flex-1 text-sm leading-5 ${post.spoiler ? 'text-red-500' : 'text-gray-100'}`}
        >
          {post.spoiler ? 'Spoiler' : post.excerpt}
        </Text>
        {thumbnail ? (
          <View
            className='overflow-hidden rounded-2xl bg-black-200'
            style={{
              width: compact ? 108 : 220,
              aspectRatio: compact ? 1 : 16 / 9
            }}
          >
            {thumbnail.mimeType.startsWith('image/') ? (
              <Image
                source={{ uri: thumbnail.url }}
                style={{ width: '100%', height: '100%' }}
                contentFit='cover'
                blurRadius={post.spoiler ? 24 : 0}
                accessibilityLabel='Ảnh bài viết'
              />
            ) : null}
            {thumbnail.type === 'VIDEO' ? (
              <View className='absolute inset-0 items-center justify-center'>
                <View className='h-10 w-10 items-center justify-center rounded-full bg-black/65'>
                  <Ionicons name='play' size={23} color='white' />
                </View>
              </View>
            ) : null}
            {post.spoiler ? (
              <View
                pointerEvents='none'
                className='absolute inset-0 bg-black/20'
              />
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
      <Text className='mt-3 text-xs text-gray-100'>
        Lần cuối sửa: <RelativeTime date={post.updatedAt} />
      </Text>
      <Ribbon
        label={postStatusLabels[status] ?? status}
        color={postStatusColors[status]}
      />
    </Pressable>
  )
}
