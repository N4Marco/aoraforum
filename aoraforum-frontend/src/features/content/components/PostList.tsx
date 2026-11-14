import type { ReactElement, ReactNode } from 'react'
import { useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import PostCard from './PostCard'
import usePostList from '@/features/content/hooks/usePostList'
import type { PostListMode, PostSort } from '@/features/content/model/types'
import ActionButton from '@/shared/ui/ActionButton'
import PostReviewCard from '@/features/content/components/PostReviewCard'
import PostManagementRow from '@/features/content/components/PostManagementRow'
import PostListSkeleton from '@/features/content/components/PostListSkeleton'

export default function PostList({
  mode,
  title,
  header,
  empty,
  search,
  categoryId,
  authorId,
  tagIds,
  sort,
  from,
  publishedOnly = false,
  presentation = 'feed',
  embedded = false,
  onRefreshHeader,
  refreshDisabled = false,
  back = false
}: {
  mode: PostListMode
  title?: string
  header?: ReactNode
  empty?: ReactElement
  search?: string
  categoryId?: string | null
  authorId?: string
  tagIds?: string[]
  sort?: PostSort
  from?: string | null
  publishedOnly?: boolean
  presentation?: 'feed' | 'management'
  embedded?: boolean
  onRefreshHeader?: () => Promise<void>
  refreshDisabled?: boolean
  back?: boolean
}) {
  const router = useRouter()
  const list = usePostList(
    mode,
    categoryId,
    search,
    tagIds,
    sort,
    from,
    publishedOnly,
    authorId
  )
  const [refreshing, setRefreshing] = useState(false)
  const [viewportHeight, setViewportHeight] = useState<number>()

  const refresh = async () => {
    setRefreshing(true)
    try {
      await Promise.all([list.reload(), onRefreshHeader?.()])
    } finally {
      setRefreshing(false)
    }
  }

  const featuredIds = new Set(list.featured.map((post) => post.id))

  const Container = embedded ? View : SafeAreaView

  return (
    <Container className='flex-1 bg-primary'>
      {title ? (
        <View
          className='w-full flex-row items-center gap-2 px-5 py-4'
          style={{ maxWidth: 1200, alignSelf: 'center' }}
        >
          {back ? (
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Quay lại'
              onPress={() => router.back()}
              className='h-10 w-10 items-center justify-center'
            >
              <Ionicons name='arrow-back' size={24} color='white' />
            </Pressable>
          ) : null}
          <Text
            accessibilityRole='header'
            className='font-pbold text-2xl text-white'
          >
            {title}
          </Text>
        </View>
      ) : null}
      <FlatList
        onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}
        data={list.items.filter((post) => !featuredIds.has(post.id))}
        keyExtractor={(item) => item.id}
        refreshing={refreshing}
        onRefresh={refreshDisabled ? undefined : () => void refresh()}
        onEndReached={list.more}
        onEndReachedThreshold={0.4}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: title ? 0 : 20,
          paddingBottom: 40,
          width: '100%',
          maxWidth: 1200,
          alignSelf: 'center'
        }}
        ListHeaderComponent={
          <View>
            {header}
            {list.error ? (
              <View className='mb-4 gap-3'>
                <Text accessibilityRole='alert' className='text-red-300'>
                  {list.error}
                </Text>
                <ActionButton
                  title='Thử lại'
                  onPress={() => void list.reload()}
                />
              </View>
            ) : null}
            {list.loading && !list.loaded ? <PostListSkeleton /> : null}
            {list.featured.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                featured
                maxHeight={viewportHeight}
                onUpdated={() => void list.reload()}
              />
            ))}
          </View>
        }
        ListEmptyComponent={
          !list.loading && !list.error && list.loaded && !list.featured.length
            ? (empty ?? (
                <Text className='py-12 text-center text-gray-100'>
                  Chưa có bài viết.
                </Text>
              ))
            : null
        }
        ListFooterComponent={
          list.loading && list.loaded ? <PostListSkeleton /> : null
        }
        renderItem={({ item }) =>
          mode === 'review' ? (
            <PostReviewCard post={item} />
          ) : presentation === 'management' ? (
            <PostManagementRow post={item} />
          ) : (
            <PostCard
              post={item}
              mine={mode === 'mine'}
              maxHeight={mode === 'public' ? viewportHeight : undefined}
              onUpdated={() => void list.reload()}
            />
          )
        }
      />
    </Container>
  )
}
