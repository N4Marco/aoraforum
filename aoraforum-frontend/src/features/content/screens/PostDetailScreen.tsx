import { useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import ActionButton from '@/shared/ui/ActionButton'
import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import PostArticle from '@/features/content/components/PostArticle'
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
      <View className='flex-row items-center px-4 py-3'>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Quay lại'
          onPress={() => router.back()}
          className='h-12 w-12 items-center justify-center'
        >
          <Ionicons name='arrow-back' size={25} color='white' />
        </Pressable>
        <Text className='ml-2 font-psemibold text-lg text-white'>Bài viết</Text>
      </View>
      <RefreshScrollView
        onRefresh={detail.load}
        refreshDisabled={detail.loading}
        contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
      >
        <View
          className='w-full gap-4'
          style={{ maxWidth: 880, alignSelf: 'center' }}
        >
          {detail.loading ? <ActivityIndicator color='#FF9C01' /> : null}
          {detail.error ? (
            <Text accessibilityRole='alert' className='text-red-300'>
              {detail.error}
            </Text>
          ) : null}
          {post && revision ? (
            <>
              {post.pendingRevision && post.publishedRevision ? (
                <ActionButton
                  title={
                    showPending
                      ? 'Xem bản công khai'
                      : 'Xem bản đang soạn hoặc chờ'
                  }
                  onPress={() => setShowPending((current) => !current)}
                />
              ) : null}
              {post.pendingRevision ? (
                <Text className='font-pmedium text-secondary'>
                  {postStatusLabels[post.pendingRevision.status] ??
                    post.pendingRevision.status}
                </Text>
              ) : null}
              <PostArticle
                author={post.author}
                categoryName={revision.categoryName}
                date={revision.reviewedAt ?? revision.createdAt}
                title={revision.title}
                blocks={revision.body.blocks}
                spoiler={revision.spoiler}
                media={Object.fromEntries(
                  revision.media.map((item) => [item.id, item])
                )}
                tags={revision.tags}
              />
              {review?.reviewer ? (
                <Text className='text-gray-100'>
                  {review.status === 'CLAIMED'
                    ? 'Đang nhận duyệt'
                    : 'Người xử lý'}
                  : {review.reviewer.displayName}
                </Text>
              ) : null}
              {review?.rejectionReason ? (
                <Text className='text-red-300'>
                  Lý do từ chối: {review.rejectionReason}
                </Text>
              ) : null}
              {post.canEdit ? (
                <ActionButton
                  title='Sửa bài'
                  onPress={() =>
                    router.push({ pathname: '/post-editor', params: { id } })
                  }
                />
              ) : null}
              {post.hasRevisions ? (
                <ActionButton
                  title='Lịch sử công khai'
                  onPress={() =>
                    router.push({ pathname: '/post-history', params: { id } })
                  }
                />
              ) : null}
            </>
          ) : null}
        </View>
      </RefreshScrollView>
    </SafeAreaView>
  )
}
