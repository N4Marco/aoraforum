import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import Avatar from '@/components/Avatar'
import ConfirmationModal from '@/components/ConfirmationModal'
import RefreshScrollView from '@/components/RefreshScrollView'
import PostBodyView from '@/components/content/PostBodyView'
import PostButton from '@/components/content/PostButton'
import PostRevisionDiff from '@/components/content/PostRevisionDiff'
import usePostDetail from '@/hooks/content/usePostDetail'
import { postStatusLabels } from '@/utils/post'

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const detail = usePostDetail(id)
  const post = detail.post
  let revision = post?.publishedRevision ?? post?.pendingRevision ?? null
  if (detail.showPending) {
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
        <Text className='ml-2 font-psemibold text-lg text-white'>Bài viết</Text>
      </View>
      <RefreshScrollView
        onRefresh={detail.load}
        refreshDisabled={disabled}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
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
            <View className='mb-5 flex-row items-center gap-3'>
              <Avatar
                src={post.author.avatarUrl}
                name={post.author.displayName}
                size={42}
              />
              <View className='flex-1'>
                <Text className='font-pmedium text-white'>
                  {post.author.displayName}
                </Text>
                <Text className='mt-1 text-xs text-gray-100'>
                  {post.categoryName} ·{' '}
                  {postStatusLabels[post.status] ?? post.status}
                </Text>
              </View>
            </View>
            <Text className='mb-5 font-pbold text-2xl leading-9 text-white'>
              {revision.title || 'Bản nháp chưa có tiêu đề'}
            </Text>
            {post.pendingRevision && post.publishedRevision ? (
              <PostButton
                title={
                  detail.showPending ? 'Xem bản công khai' : 'Xem bản chỉnh sửa'
                }
                disabled={disabled}
                onPress={() => detail.setShowPending(!detail.showPending)}
              />
            ) : null}
            <View className='mt-4'>
              <PostBodyView
                key={revision.id}
                blocks={revision.body.blocks}
                media={media}
                spoiler={revision.spoiler}
              />
            </View>
            {revision.status === 'REJECTED' && revision.reviewReason ? (
              <Text className='mt-5 rounded-xl bg-red-400/10 p-4 text-red-300'>
                Lý do từ chối: {revision.reviewReason}
              </Text>
            ) : null}
            <View className='mt-5 flex-row flex-wrap gap-2'>
              {post.tags.map((tag) => (
                <Text
                  key={tag.id}
                  className='rounded-lg bg-black-200 px-3 py-2 text-xs text-gray-100'
                >
                  {tag.name}
                </Text>
              ))}
            </View>
            {!post.interactive &&
            post.status !== 'DRAFT' &&
            post.status !== 'REVIEWING' ? (
              <Text className='mt-4 text-xs text-gray-100'>
                Nội dung hiện không mở tương tác công khai.
              </Text>
            ) : null}
            <View className='mt-8 gap-3 border-t border-black-200 pt-5'>
              {post.canFeature ? (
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
              {post.canFeatureHome ? (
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
              {post.canEdit ? (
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
                  title='Khóa tương tác'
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
              {post.canDelete ? (
                <PostButton
                  title='Xóa bài'
                  danger
                  disabled={disabled}
                  onPress={() => detail.mutate('delete')}
                />
              ) : null}
              <PostButton
                title={
                  detail.history ? 'Đóng lịch sử revision' : 'Lịch sử revision'
                }
                onPress={() => void detail.loadHistory()}
                disabled={disabled}
              />
            </View>
            {detail.history?.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => detail.setSelectedRevision(item)}
                className='mt-3 rounded-xl border border-black-200 p-3'
              >
                <Text className='text-white'>
                  #{item.number} ·{' '}
                  {postStatusLabels[item.status] ?? item.status} ·{' '}
                  {item.title || 'Bản nháp'}
                </Text>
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
                  before={post.publishedRevision}
                  after={detail.selectedRevision}
                />
              </View>
            ) : null}
            {post.canReview && post.pendingRevision ? (
              <View className='mt-8 rounded-2xl border border-secondary/30 p-4'>
                <Text className='font-psemibold text-lg text-white'>
                  Duyệt revision #{post.pendingRevision.number}
                </Text>
                <PostRevisionDiff
                  before={post.publishedRevision}
                  after={post.pendingRevision}
                />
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
                  <PostButton
                    title='Phê duyệt'
                    disabled={disabled}
                    onPress={() => detail.review(true)}
                  />
                  <PostButton
                    title='Từ chối'
                    danger
                    disabled={disabled}
                    onPress={() => detail.review(false)}
                  />
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </RefreshScrollView>
      <ConfirmationModal {...detail.confirmationProps} />
    </SafeAreaView>
  )
}
