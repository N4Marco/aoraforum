import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import ConfirmationModal from '@/components/ConfirmationModal'
import RefreshScrollView from '@/components/RefreshScrollView'
import usePostDetail from '@/hooks/content/usePostDetail'
import PostArticle from './PostArticle'
import PostButton from './PostButton'
import PostReviewPanel from './PostReviewPanel'
import PostRevisionDiff from './PostRevisionDiff'

export default function PostReviewScreen({ id }: { id: string }) {
  const detail = usePostDetail(id, true)
  const post = detail.post
  const pending = post?.pendingRevision
  const disabled = detail.loading || detail.confirmationProps.busy
  const versions =
    post && pending
      ? [
          ...(post.publishedRevision
            ? [
                {
                  label: 'Bản đang công khai',
                  revision: post.publishedRevision,
                  date: post.publishedAt
                }
              ]
            : []),
          {
            label: post.publishedRevision
              ? 'Bản gửi sửa'
              : 'Bài viết gửi duyệt',
            revision: pending,
            date: pending.submittedAt
          }
        ]
      : []

  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View
        className='w-full flex-row items-center px-4 py-3'
        style={{ maxWidth: 920, alignSelf: 'center' }}
      >
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Quay lại'
          onPress={() => detail.router.back()}
          className='h-12 w-12 items-center justify-center'
        >
          <Ionicons name='arrow-back' size={25} color='white' />
        </Pressable>
        <Text className='ml-2 font-psemibold text-lg text-white'>
          Duyệt bài viết
        </Text>
      </View>
      <RefreshScrollView
        onRefresh={detail.load}
        refreshDisabled={disabled}
        contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        keyboardShouldPersistTaps='handled'
      >
        <View className='w-full' style={{ maxWidth: 880, alignSelf: 'center' }}>
          {detail.loading ? <ActivityIndicator color='#FF9C01' /> : null}
          {detail.error ? (
            <View className='mb-5 gap-3'>
              <Text accessibilityRole='alert' className='text-sm text-red-300'>
                {detail.error}
              </Text>
              <PostButton
                title='Tải lại'
                disabled={disabled}
                onPress={() => void detail.load()}
              />
            </View>
          ) : null}
          {post && pending?.status === 'REVIEWING' && post.canReview ? (
            <>
              {post.publishedRevision ? (
                <View className='mb-6'>
                  <PostRevisionDiff
                    before={post.publishedRevision}
                    after={pending}
                  />
                </View>
              ) : null}
              {versions.map(({ label, revision, date }) => (
                <View key={revision.id} className='mb-6'>
                  <Text
                    accessibilityRole='header'
                    className='mb-4 border-b border-black-200 pb-3 font-psemibold text-sm text-secondary'
                  >
                    {label}
                  </Text>
                  <PostArticle
                    author={post.author}
                    categoryName={revision.categoryName ?? post.categoryName}
                    date={date ?? revision.createdAt}
                    title={revision.title}
                    blocks={revision.body.blocks}
                    media={Object.fromEntries(
                      revision.media.map((item) => [item.id, item])
                    )}
                    tags={revision.tagIds.map((id) => ({
                      id,
                      name:
                        (revision.tags ?? post.tags).find(
                          (tag) => tag.id === id
                        )?.name ?? 'Thẻ không còn tồn tại'
                    }))}
                  />
                </View>
              ))}
              <PostReviewPanel detail={detail} disabled={disabled} />
            </>
          ) : !detail.loading && post ? (
            <Text className='py-6 text-center text-gray-100'>
              Bài viết không còn chờ duyệt hoặc bạn không có quyền duyệt bài
              này.
            </Text>
          ) : null}
        </View>
      </RefreshScrollView>
      <ConfirmationModal {...detail.confirmationProps} />
    </SafeAreaView>
  )
}
