import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import RelativeTime from '@/shared/ui/RelativeTime'
import usePostHistory from '@/features/content/hooks/usePostHistory'
import PostArticle from '@/features/content/components/PostArticle'
import ActionButton from '@/shared/ui/ActionButton'

export default function PostHistoryScreen({ id }: { id: string }) {
  const router = useRouter()
  const history = usePostHistory(id)
  const data = history.data

  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View
        className='w-full flex-row items-center px-4 py-3'
        style={{ maxWidth: 920, alignSelf: 'center' }}
      >
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Quay lại'
          onPress={() => router.back()}
          className='h-12 w-12 items-center justify-center'
        >
          <Ionicons name='arrow-back' size={25} color='white' />
        </Pressable>
        <Text className='ml-2 font-psemibold text-base text-white'>
          Các bản sửa đã duyệt
        </Text>
      </View>
      <RefreshScrollView
        onRefresh={history.load}
        refreshDisabled={history.loading}
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
      >
        <View className='w-full' style={{ maxWidth: 880, alignSelf: 'center' }}>
          {history.loading ? <ActivityIndicator color='#FF9C01' /> : null}
          {history.error ? (
            <View className='gap-3'>
              <Text accessibilityRole='alert' className='text-sm text-red-300'>
                {history.error}
              </Text>
              <ActionButton
                title='Tải lại'
                onPress={() => void history.load()}
              />
            </View>
          ) : null}
          {data?.revisions.map((revision) => {
            const expanded = history.expanded.includes(revision.id)
            return (
              <View
                key={revision.id}
                className='mb-5 border-b border-black-200 pb-5'
              >
                <Pressable
                  accessibilityRole='button'
                  accessibilityState={{ expanded }}
                  onPress={() => history.toggle(revision.id)}
                  className='mb-3 flex-row items-center gap-3 py-2'
                >
                  <View className='flex-1'>
                    <Text className='font-psemibold text-sm text-white'>
                      Phiên bản đã duyệt
                    </Text>
                    <Text className='mt-1 text-xs text-gray-100'>
                      <RelativeTime
                        date={revision.reviewedAt ?? revision.createdAt}
                      />
                    </Text>
                  </View>
                  <Text className='text-xs text-secondary'>
                    {expanded ? 'Thu gọn' : 'Mở rộng'}
                  </Text>
                  <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color='#FF9C01'
                  />
                </Pressable>
                {expanded ? (
                  <PostArticle
                    author={data.post.author}
                    categoryName={revision.categoryName}
                    date={revision.reviewedAt ?? revision.createdAt}
                    title={revision.title}
                    spoiler={revision.spoiler}
                    blocks={revision.body.blocks}
                    media={Object.fromEntries(
                      revision.media.map((item) => [item.id, item])
                    )}
                    tags={revision.tags}
                  />
                ) : (
                  <Text numberOfLines={2} className='text-sm text-gray-100'>
                    {revision.title}
                  </Text>
                )}
              </View>
            )
          })}
          {history.data && !history.data.revisions.length ? (
            <Text className='py-6 text-center text-sm text-gray-100'>
              Chưa có bản đã duyệt nào trước bản đang công khai.
            </Text>
          ) : null}
        </View>
      </RefreshScrollView>
    </SafeAreaView>
  )
}
