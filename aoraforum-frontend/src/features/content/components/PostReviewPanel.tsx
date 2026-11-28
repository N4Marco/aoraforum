import { Text, TextInput, View } from 'react-native'
import type usePostDetail from '@/features/content/hooks/usePostDetail'
import ActionButton from '@/shared/ui/ActionButton'

export default function PostReviewPanel({
  detail,
  disabled
}: {
  detail: ReturnType<typeof usePostDetail>
  disabled: boolean
}) {
  const post = detail.post
  const claim = post?.reviewClaim
  return post && claim && post.pendingRevision?.status === 'REVIEWING' ? (
    <View className='mt-8 rounded-2xl border border-secondary/30 p-4'>
      <Text className='font-psemibold text-lg text-white'>
        {post.publishedRevision ? 'Duyệt bản chỉnh sửa' : 'Duyệt bài viết'}
      </Text>
      <Text className='mt-3 text-sm text-gray-100'>
        {claim.status === 'PENDING'
          ? 'Chưa có người nhận duyệt.'
          : claim.canRelease
            ? 'Bạn đang nhận duyệt bài viết này.'
            : `Người nhận duyệt: ${claim.reviewer?.displayName ?? 'Người kiểm duyệt'}`}
      </Text>
      <View className='mt-4 gap-3'>
        {claim.canClaim ? (
          <ActionButton
            title={claim.status === 'CLAIMED' ? 'Nhận lại duyệt' : 'Nhận duyệt'}
            disabled={disabled}
            onPress={() => detail.claim()}
          />
        ) : null}
        {claim.canRelease ? (
          <ActionButton
            title='Nhả lại hàng chờ'
            disabled={disabled}
            onPress={() => detail.claim(true)}
          />
        ) : null}
      </View>
      {post.canReview ? (
        <>
          <TextInput
            accessibilityLabel='Lý do từ chối'
            value={detail.reason}
            onChangeText={detail.setReason}
            editable={!disabled}
            multiline
            maxLength={2000}
            placeholder='Lý do từ chối (bắt buộc khi từ chối)'
            placeholderTextColor='#74748A'
            className='my-5 rounded-xl border border-black-200 p-4 text-white'
          />
          <View className='gap-3'>
            <ActionButton
              title='Phê duyệt'
              disabled={disabled}
              onPress={() => detail.review(true)}
            />
            <ActionButton
              title='Từ chối'
              danger
              disabled={disabled}
              onPress={() => detail.review(false)}
            />
          </View>
        </>
      ) : (
        <Text className='mt-4 text-sm text-gray-100'>
          {claim.canClaim
            ? 'Nhận duyệt trước khi phê duyệt hoặc từ chối.'
            : 'Bạn chưa có quyền xử lý bài viết này.'}
        </Text>
      )}
    </View>
  ) : null
}
