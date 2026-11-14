import { useState } from 'react'
import { Pressable, Share, Text, View, useWindowDimensions } from 'react-native'
import * as Linking from 'expo-linking'
import { useRouter } from 'expo-router'
import Toast from 'react-native-toast-message'

import PostAuthorBar from '@/features/content/components/PostAuthorBar'
import PostBodyView from '@/features/content/components/PostBodyView'
import PostMenu from '@/features/content/components/PostMenu'
import PostTagRow from '@/features/content/components/PostTagRow'
import type { PostSummaryResponse } from '@/features/content/dto/PostSummaryResponse'
import PostCardActions from './PostCardActions'

export default function PostCard({
  post,
  featured = false,
  mine = false,
  maxHeight,
  onUpdated
}: {
  post: PostSummaryResponse
  featured?: boolean
  mine?: boolean
  maxHeight?: number
  onUpdated?: () => void
}) {
  const router = useRouter()
  const { fontScale } = useWindowDimensions()
  const [contentHeight, setContentHeight] = useState(0)
  const [previewHeight, setPreviewHeight] = useState(0)
  const hasMore = post.hasMoreContent || contentHeight > previewHeight + 1
  const media = Object.fromEntries(
    (post.previewMedia ?? []).map((item) => [item.id, item])
  )
  const open = () =>
    router.push({
      pathname: mine ? '/post-manage' : '/post',
      params: { id: post.id }
    })
  const share = async () => {
    try {
      const url = Linking.createURL('/post', { queryParams: { id: post.id } })
      await Share.share({ message: `${post.title}\n${url}` })
    } catch {
      Toast.show({ type: 'error', text1: 'Chưa chia sẻ được bài viết.' })
    }
  }

  return (
    <View className='border-b border-black-200 py-5' style={{ maxHeight }}>
      <View className='flex-row items-start'>
        <View className='min-w-0 flex-1'>
          <PostAuthorBar
            author={post.author}
            categoryName={post.categoryName}
            date={post.publishedAt ?? post.createdAt}
          />
        </View>
        <PostMenu id={post.id} onUpdated={onUpdated} />
      </View>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={`Đọc bài ${post.title}`}
        onPress={open}
        className='min-h-0 shrink overflow-hidden'
        onLayout={(event) => setPreviewHeight(event.nativeEvent.layout.height)}
      >
        <View
          className='shrink-0'
          onLayout={(event) =>
            setContentHeight(event.nativeEvent.layout.height)
          }
        >
          <Text
            numberOfLines={2}
            className='font-psemibold text-base leading-7 text-white'
            style={{ includeFontPadding: false }}
          >
            {featured ? (
              <View
                className='items-center justify-center overflow-hidden rounded-md border border-blue-500 bg-blue-600'
                style={{ width: 68 * fontScale, height: 20 * fontScale }}
              >
                <Text
                  className='font-psemibold text-white'
                  style={{
                    fontSize: 13,
                    lineHeight: 18,
                    includeFontPadding: false
                  }}
                >
                  Nổi bật
                </Text>
              </View>
            ) : null}
            {featured ? ' ' : ''}
            {post.title || 'Bản nháp chưa có tiêu đề'}
          </Text>
          <View pointerEvents='none' accessible={false} className='mt-2'>
            <PostBodyView
              blocks={post.preview?.blocks.slice(0, 2) ?? []}
              media={media}
              spoiler={!mine && post.spoiler}
            />
          </View>
        </View>
      </Pressable>
      {hasMore ? (
        <Pressable
          accessibilityRole='button'
          onPress={open}
          className='self-start py-3'
        >
          <Text className='text-xs text-secondary'>Xem thêm</Text>
        </Pressable>
      ) : null}
      <PostTagRow
        key={post.tags?.map((tag) => `${tag.id}:${tag.name}`).join(',')}
        tags={post.tags ?? []}
      />
      <PostCardActions
        onShare={post.status === 'PUBLISHED' ? () => void share() : undefined}
      />
    </View>
  )
}
