import { ActivityIndicator, FlatList, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import {
  moderationActions,
  moderationStatuses
} from '@/features/moderation/constants/moderation'
import useModerationQueue from '@/features/moderation/hooks/useModerationQueue'
import type { ModerationQueueKind } from '@/features/moderation/hooks/useModerationQueue'
import ActionButton from '@/shared/ui/ActionButton'
import PostReviewCard from '@/features/content/components/PostReviewCard'
import ReviewQueueCard from '@/features/moderation/components/ReviewQueueCard'

export default function ModerationQueue({
  kind,
  targetId
}: {
  kind: ModerationQueueKind
  targetId?: string
}) {
  const router = useRouter()
  const queue = useModerationQueue(kind, targetId)
  return (
    <FlatList
      data={queue.items}
      keyExtractor={(item) => item.id}
      refreshing={queue.refreshing}
      onRefresh={() => void queue.refresh()}
      onEndReached={queue.more}
      onEndReachedThreshold={0.4}
      contentContainerStyle={{
        padding: 20,
        paddingBottom: 40,
        width: '100%',
        maxWidth: 1200,
        alignSelf: 'center'
      }}
      ListHeaderComponent={
        queue.error ? (
          <View className='mb-4 gap-3'>
            <Text accessibilityRole='alert' className='text-sm text-red-300'>
              {queue.error}
            </Text>
            <ActionButton title='Thử lại' onPress={() => void queue.reload()} />
          </View>
        ) : null
      }
      ListEmptyComponent={
        !queue.loading && !queue.error ? (
          <Text className='py-12 text-center text-gray-100'>
            {kind === 'history'
              ? 'Chưa có báo cáo đã xử lý.'
              : 'Không có mục đang chờ xử lý.'}
          </Text>
        ) : null
      }
      ListFooterComponent={
        queue.loading ? (
          <ActivityIndicator color='#FF9C01' className='py-4' />
        ) : null
      }
      renderItem={({ item }) => {
        if ('reportCount' in item) {
          const resolved = item.status === 'RESOLVED'
          const decision = item.actions.find(
            (action) =>
              ![
                'MARK_FALSE_REPORT',
                'COMPENSATE_APPEAL',
                'UNLOCK_ACCOUNT'
              ].includes(action.type)
          )
          return (
            <ReviewQueueCard
              author={item.author}
              subtitle={
                (resolved && decision
                  ? (moderationActions[decision.type] ?? decision.type) + ' · '
                  : '') +
                item.reportCount +
                ' báo cáo'
              }
              label={resolved ? 'Đã xử lý' : 'Vi phạm'}
              severity={item.severity}
              blue={resolved}
              title={item.title}
              category={item.categoryName}
              date={
                resolved
                  ? (decision?.decidedAt ?? item.openedAt)
                  : item.openedAt
              }
              onPress={() =>
                router.push({
                  pathname: '/moderation-case',
                  params: { id: item.id }
                })
              }
            />
          )
        }
        if ('action' in item) {
          return (
            <ReviewQueueCard
              author={item.appellantName}
              subtitle={
                moderationStatuses[item.status] +
                ' · ' +
                moderationActions[item.action.type]
              }
              label='Khiếu nại'
              blue
              title={String(item.action.beforeState.title ?? item.reason)}
              category='Khiếu nại quyết định kiểm duyệt'
              date={item.submittedAt}
              onPress={() =>
                router.push({
                  pathname: '/moderation-appeal',
                  params: { id: item.id }
                })
              }
            />
          )
        }
        return <PostReviewCard post={item} />
      }}
    />
  )
}
