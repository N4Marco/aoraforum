import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import Toast from 'react-native-toast-message'

import { postError } from '@/api/postApi'
import { taxonomyApi } from '@/api/taxonomyApi'
import CategoryChoice from '@/components/taxonomy/CategoryChoice'
import usePostList from '@/hooks/content/usePostList'
import type { Category } from '@/types/taxonomy'
import type { PostListMode } from '@/types/post'
import PostButton from './PostButton'
import PostCard from './PostCard'

export default function PostList({
  mode,
  title,
  header,
  back = false
}: {
  mode: PostListMode
  title: string
  header?: ReactNode
  back?: boolean
}) {
  const router = useRouter()
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const list = usePostList(mode, categoryId)

  useEffect(() => {
    let active = true
    if (mode === 'public') {
      void taxonomyApi
        .categories()
        .then((items) => {
          if (active) {
            setCategories(items)
          }
        })
        .catch((failure) => {
          if (active) {
            Toast.show({
              type: 'error',
              text1: 'Chưa tải được danh sách chuyên mục',
              text2: postError(failure)
            })
          }
        })
    }

    return () => {
      active = false
    }
  }, [mode])

  const featuredIds = new Set(list.featured.map((post) => post.id))

  return (
    <SafeAreaView className='flex-1 bg-primary'>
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
      <FlatList
        data={list.items.filter((post) => !featuredIds.has(post.id))}
        keyExtractor={(item) => item.id}
        refreshing={list.loading}
        onRefresh={() => void list.reload()}
        onEndReached={list.more}
        onEndReachedThreshold={0.4}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: 40,
          width: '100%',
          maxWidth: 1200,
          alignSelf: 'center'
        }}
        ListHeaderComponent={
          <View>
            {header}
            {mode === 'public' ? (
              <CategoryChoice
                label='Chuyên mục'
                options={categories}
                value={categoryId}
                emptyLabel='Tất cả chuyên mục'
                disabled={list.loading}
                onChange={setCategoryId}
              />
            ) : null}
            {list.error ? (
              <View className='mb-4 gap-3'>
                <Text accessibilityRole='alert' className='text-red-300'>
                  {list.error}
                </Text>
                <PostButton
                  title='Thử lại'
                  onPress={() => void list.reload()}
                />
              </View>
            ) : null}
            {list.featured.map((post) => (
              <PostCard key={post.id} post={post} featured />
            ))}
          </View>
        }
        ListEmptyComponent={
          !list.loading && list.loaded && !list.featured.length ? (
            <Text className='py-12 text-center text-gray-100'>
              Chưa có bài viết.
            </Text>
          ) : null
        }
        ListFooterComponent={
          list.loading ? (
            <ActivityIndicator className='my-5' color='#FF9C01' />
          ) : null
        }
        renderItem={({ item }) => (
          <PostCard post={item} status={mode !== 'public'} />
        )}
      />
    </SafeAreaView>
  )
}
