import { Text, View } from 'react-native'
import DeadlineText from '@/shared/ui/DeadlineText'
import type { ModerationActionResponse } from '@/features/moderation/dto/ModerationActionResponse'

export default function ModerationDeadlines({
  action
}: {
  action: ModerationActionResponse
}) {
  if (action.reversedAt) {
    return null
  }

  const restriction = action.restriction
  return (
    <View className='gap-3'>
      <DeadlineText
        expiresAt={action.appealUntil}
        label='Thời hạn gửi khiếu nại / giải trình'
        expiredLabel='Đã hết hạn gửi khiếu nại / giải trình'
      />
      {restriction?.status === 'ACTIVE' ? (
        restriction.endsAt ? (
          <DeadlineText
            expiresAt={restriction.endsAt}
            label={
              restriction.type === 'ACCOUNT_BAN'
                ? 'Khóa tài khoản'
                : 'Hạn chế đăng nội dung'
            }
            expiredLabel='Đã hết thời gian hạn chế'
          />
        ) : (
          <Text className='text-xs text-red-300'>Khóa tài khoản vĩnh viễn</Text>
        )
      ) : restriction ? (
        <Text className='text-xs text-gray-100'>
          {restriction.status === 'EXPIRED'
            ? 'Đã hết thời gian hạn chế'
            : 'Đã gỡ hạn chế'}
        </Text>
      ) : null}
    </View>
  )
}
