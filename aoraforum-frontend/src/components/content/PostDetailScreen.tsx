import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import ConfirmationModal from '@/components/ConfirmationModal'
import RefreshScrollView from '@/components/RefreshScrollView'
import PostArticle from './PostArticle'
import PostMenu from './PostMenu'
import PostButton from '@/components/content/PostButton'
import PostRevisionDiff from '@/components/content/PostRevisionDiff'
import usePostDetail from '@/hooks/content/usePostDetail'
import { postStatusLabels } from '@/utils/post'
import DeadlineText from '@/components/DeadlineText'
import RelativeTime from '@/components/RelativeTime'
import useCountdown from '@/hooks/useCountdown'

export default function PostDetailScreen({
  id,
  mode
}: {
  id: string
  mode: 'feed' | 'owner' | 'moderation'
}) {
  const detail = usePostDetail(id, mode === 'owner')
  const post = detail.post
  const restoration = useCountdown(post?.restoreUntil)
  let revision = post?.publishedRevision ?? post?.pendingRevision ?? null
  if (detail.showPending && post?.pendingRevision) {
    revision = post?.pendingRevision ?? null
  }

  const media = Object.fromEntries(
    (revision?.media ?? []).map((item) => [item.id, item])
  )
  const disabled = detail.loading || detail.confirmationProps.busy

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
        <Text className='ml-2 flex-1 font-psemibold text-lg text-white'>
          Bài viết
        </Text>
        {post &&
        (mode === 'owner' || (mode === 'feed' && post.publishedRevision)) ? (
          <PostMenu id={post.id} onUpdated={() => void detail.load()} />
        ) : null}
        {mode !== 'moderation' && post?.canManage ? (
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Quản lý bài viết'
            onPress={() =>
              detail.router.push({
                pathname: '/post-moderate',
                params: { id: post.id }
              })
            }
            className='h-12 w-12 items-center justify-center'
          >
            <Ionicons
              name='shield-checkmark-outline'
              size={23}
              color='#FF9C01'
            />
          </Pressable>
        ) : null}
      </View>
      <RefreshScrollView
        onRefresh={detail.load}
        refreshDisabled={disabled}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: 60
        }}
        keyboardShouldPersistTaps='handled'
      >
        {detail.loading ? <ActivityIndicator color='#FF9C01' /> : null}
        {detail.error ? (
          <View
            className='mb-5 w-full gap-3'
            style={{ maxWidth: 880, alignSelf: 'center' }}
          >
            <Text accessibilityRole='alert' className='text-red-300'>
              {detail.error}
            </Text>
            <PostButton title='Tải lại' onPress={() => void detail.load()} />
          </View>
        ) : null}
        {post && revision ? (
          <View
            className='w-full'
            style={{ maxWidth: 880, alignSelf: 'center' }}
          >
            {mode !== 'feed' &&
            post.pendingRevision &&
            post.publishedRevision ? (
              <PostButton
                title={
                  detail.showPending ? 'Xem bản công khai' : 'Xem bản chỉnh sửa'
                }
                disabled={disabled}
                onPress={() => detail.setShowPending(!detail.showPending)}
              />
            ) : null}
            <PostArticle
              key={revision.id}
              author={post.author}
              categoryName={revision.categoryName ?? post.categoryName}
              date={post.publishedAt ?? post.createdAt}
              title={revision.title}
              blocks={revision.body.blocks}
              media={media}
              tags={revision.tagIds.map((id) => ({
                id,
                name:
                  (revision.tags ?? post.tags).find((tag) => tag.id === id)
                    ?.name ?? 'Thẻ không còn tồn tại'
              }))}
            />
            {revision.status === 'REJECTED' && revision.reviewReason ? (
              <Text className='mt-5 rounded-xl bg-red-400/10 p-4 text-red-300'>
                Lý do từ chối: {revision.reviewReason}
              </Text>
            ) : null}
            {mode !== 'feed' ? (
              <View className='mt-8 gap-3 border-t border-black-200 pt-5'>
                {mode === 'moderation' && post.canFeature ? (
                  <PostButton
                    title={
                      post.featuredInCategory
                        ? 'Gỡ nổi bật chuyên mục'
                        : 'Đánh dấu nổi bật chuyên mục'
                    }
                    disabled={disabled}
                    onPress={() => detail.feature('category')}
                  />
                ) : null}
                {mode === 'moderation' && post.canFeatureHome ? (
                  <PostButton
                    title={
                      post.featuredHome
                        ? 'Gỡ nổi bật trang chủ'
                        : 'Đánh dấu nổi bật trang chủ'
                    }
                    disabled={disabled}
                    onPress={() => detail.feature('home')}
                  />
                ) : null}
                {mode === 'owner' && post.canEdit ? (
                  <PostButton
                    title='Chỉnh sửa / mở nháp'
                    disabled={disabled}
                    onPress={() =>
                      detail.router.push({
                        pathname: '/post-editor',
                        params: { id: post.id }
                      })
                    }
                  />
                ) : null}
                {post.canLock ? (
                  <PostButton
                    title='Khóa bài viết'
                    disabled={disabled}
                    onPress={() => detail.mutate('lock')}
                  />
                ) : null}
                {post.canUnlock ? (
                  <PostButton
                    title='Mở khóa'
                    disabled={disabled}
                    onPress={() => detail.mutate('unlock')}
                  />
                ) : null}
                {post.canRestore ? (
                  <PostButton
                    title='Khôi phục bài viết'
                    disabled={disabled || restoration.expired}
                    onPress={() => detail.mutate('restore')}
                  />
                ) : null}
                {post.deletedAt ? (
                  <Text className='text-xs text-gray-100'>
                    Đã xóa: <RelativeTime date={post.deletedAt} />.
                    {!post.canRestore ? ' Bài này không thể tự khôi phục.' : ''}
                  </Text>
                ) : null}
                <DeadlineText
                  expiresAt={post.restoreUntil}
                  label='Thời hạn khôi phục bài viết'
                  expiredLabel='Đã hết hạn khôi phục bài viết'
                />
                {post.canDelete ? (
                  <PostButton
                    title='Xóa bài'
                    danger
                    disabled={disabled}
                    onPress={() => detail.mutate('delete')}
                  />
                ) : null}
                {post.hasRevisions ? (
                  <PostButton
                    title={
                      detail.history
                        ? 'Đóng lịch sử revision'
                        : 'Lịch sử revision'
                    }
                    onPress={() => void detail.loadHistory()}
                    disabled={disabled}
                  />
                ) : null}
              </View>
            ) : null}
            {detail.history?.map((item) => (
              <Pressable
                key={item.id}
                disabled={detail.selecting}
                onPress={() => void detail.selectRevision(item)}
                className='mt-3 rounded-xl border border-black-200 p-3'
              >
                <Text className='text-white'>
                  #{item.number} ·{' '}
                  {postStatusLabels[item.status] ?? item.status} ·{' '}
                  {item.title || 'Bản nháp'}
                </Text>
                <Text className='mt-2 text-xs text-gray-100'>
                  Tạo: <RelativeTime date={item.createdAt} />
                </Text>
                {item.submittedAt ? (
                  <Text className='mt-1 text-xs text-gray-100'>
                    Gửi: <RelativeTime date={item.submittedAt} />
                  </Text>
                ) : null}
                {item.reviewedAt ? (
                  <Text className='mt-1 text-xs text-gray-100'>
                    Xử lý: {item.reviewer?.displayName ?? 'Người kiểm duyệt'} ·{' '}
                    <RelativeTime date={item.reviewedAt} />
                  </Text>
                ) : null}
                {item.reviewReason ? (
                  <Text className='mt-1 text-xs text-red-300'>
                    {item.reviewReason}
                  </Text>
                ) : null}
                {item.changeSummary ? (
                  <Text className='mt-1 text-xs text-gray-100'>
                    {item.changeSummary}
                  </Text>
                ) : null}
              </Pressable>
            ))}
            {detail.selectedRevision ? (
              <View className='mt-4'>
                <PostButton
                  title='Đóng đối chiếu revision'
                  onPress={() => detail.setSelectedRevision(null)}
                />
                <PostRevisionDiff
                  before={detail.comparisonBase}
                  after={detail.selectedRevision}
                />
              </View>
            ) : null}
          </View>
        ) : null}
      </RefreshScrollView>
      <ConfirmationModal {...detail.confirmationProps} />
    </SafeAreaView>
  )
}
