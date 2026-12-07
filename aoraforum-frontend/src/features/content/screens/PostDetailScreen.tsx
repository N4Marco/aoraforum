import { useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import ActionButton from '@/shared/ui/ActionButton'
import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import PostArticle from '@/features/content/components/PostArticle'
import PostMenu from '@/features/content/components/PostMenu'
import usePostDetail from '@/features/content/hooks/usePostDetail'
import { postStatusLabels } from '@/features/content/lib/post'

export default function PostDetailScreen({
  id,
  mode
}: {
  id: string
  mode: 'feed' | 'owner'
}) {
  const detail = usePostDetail(id)
  const { post, router } = detail
  const [showPending, setShowPending] = useState(mode === 'owner')
  const revision =
    (showPending ? post?.pendingRevision : post?.publishedRevision) ??
    post?.publishedRevision ??
    post?.pendingRevision
  const review = post?.reviewClaim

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
        <Text className='ml-2 flex-1 font-psemibold text-lg text-white'>
          Bài viết
        </Text>
        {post ? <PostMenu id={post.id} /> : null}
      </View>
      <RefreshScrollView
        onRefresh={detail.load}
        refreshDisabled={detail.loading}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: 60
        }}
        keyboardShouldPersistTaps='handled'
      >
        <View className='w-full' style={{ maxWidth: 880, alignSelf: 'center' }}>
          {detail.loading ? <ActivityIndicator color='#FF9C01' /> : null}
          {detail.error ? (
            <View className='mb-5 gap-3'>
              <Text accessibilityRole='alert' className='text-red-300'>
                {detail.error}
              </Text>
              <ActionButton
                title='Tải lại'
                onPress={() => void detail.load()}
              />
            </View>
          ) : null}
          {post && revision ? (
            <>
              {mode === 'owner' &&
              post.pendingRevision &&
              post.publishedRevision ? (
                <ActionButton
                  title={
                    showPending
                      ? 'Xem bản công khai'
                      : 'Xem bản đang soạn hoặc chờ'
                  }
                  onPress={() => setShowPending((current) => !current)}
                />
              ) : null}
              <PostArticle
                key={revision.id}
                author={post.author}
                categoryName={revision.categoryName}
                date={revision.reviewedAt ?? revision.createdAt}
                title={revision.title}
                blocks={revision.body.blocks}
                media={Object.fromEntries(
                  revision.media.map((item) => [item.id, item])
                )}
                tags={revision.tags}
              />
              {mode === 'owner' ? (
                <View className='mt-8 gap-3 border-t border-black-200 pt-5'>
                  <Text className='font-pmedium text-sm text-secondary'>
                    {postStatusLabels[revision.status] ?? revision.status}
                  </Text>
                  {revision.id === post.pendingRevision?.id &&
                  review?.reviewer ? (
                    <Text className='text-sm text-gray-100'>
                      {review.status === 'CLAIMED'
                        ? 'Đang nhận duyệt'
                        : 'Người xử lý'}
                      : {review.reviewer.displayName}
                    </Text>
                  ) : null}
                  {revision.id === post.pendingRevision?.id &&
                  review?.rejectionReason ? (
                    <Text className='rounded-xl bg-red-400/10 p-4 text-red-300'>
                      Lý do từ chối: {review.rejectionReason}
                    </Text>
                  ) : null}
                  {post.canEdit ? (
                    <ActionButton
                      title='Chỉnh sửa / mở nháp'
                      onPress={() =>
                        router.push({
                          pathname: '/post-editor',
                          params: { id }
                        })
                      }
                    />
                  ) : null}
                  {post.hasRevisions ? (
                    <ActionButton
                      title='Lịch sử công khai'
                      onPress={() =>
                        router.push({
                          pathname: '/post-history',
                          params: { id }
                        })
                      }
                    />
                  ) : null}
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </RefreshScrollView>
    </SafeAreaView>
  )
}
