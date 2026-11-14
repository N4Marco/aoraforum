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
  return post?.canReview && post.pendingRevision?.status === 'REVIEWING' ? (
    <View className='mt-8 rounded-2xl border border-secondary/30 p-4'>
      <Text className='font-psemibold text-lg text-white'>
        {post.publishedRevision ? 'Duyệt bản chỉnh sửa' : 'Duyệt bài viết'}
      </Text>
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
    </View>
  ) : null
}
