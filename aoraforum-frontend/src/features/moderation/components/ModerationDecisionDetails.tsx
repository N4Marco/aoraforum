import { Text, View } from 'react-native'
import type { ModerationActionResponse } from '@/features/moderation/dto/ModerationActionResponse'
import { moderationActions } from '@/features/moderation/constants/moderation'
import SeverityBadge from '@/features/moderation/components/SeverityBadge'
import ModerationDeadlines from '@/features/moderation/components/ModerationDeadlines'

export default function ModerationDecisionDetails({
  action
}: {
  action: ModerationActionResponse
}) {
  return (
    <View className='gap-3 rounded-xl border border-black-200 bg-black-100 p-4'>
      <Text className='font-psemibold text-base text-white'>
        {moderationActions[action.type] ?? action.type}
      </Text>
      {action.severity ? <SeverityBadge value={action.severity} /> : null}
      <Text className='text-sm leading-6 text-gray-100'>
        Lý do: {action.reason}
      </Text>
      <Text className='text-sm text-white'>
        Người xử lý: {action.actorName ?? 'Chưa có thông tin'}
      </Text>
      <Text className='text-xs text-gray-100'>
        Thời gian: {new Date(action.decidedAt).toLocaleString('vi-VN')}
      </Text>
      <ModerationDeadlines action={action} />
      {action.reversedAt ? (
        <Text className='text-xs text-secondary'>
          Đã hoàn tác: {new Date(action.reversedAt).toLocaleString('vi-VN')}
        </Text>
      ) : null}
    </View>
  )
}
