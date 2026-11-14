import { Text, View } from 'react-native'
import useCountdown from '@/shared/hooks/useCountdown'

export default function DeadlineText({
  expiresAt,
  label,
  expiredLabel = 'Đã hết hạn'
}: {
  expiresAt?: string | null
  label: string
  expiredLabel?: string
}) {
  const countdown = useCountdown(expiresAt)
  if (!expiresAt) {
    return null
  }
  return (
    <View className='gap-1'>
      <Text
        className={`text-xs leading-5 ${countdown.expired ? 'text-red-300' : 'text-secondary'}`}
      >
        {countdown.expired ? expiredLabel : `${label}: còn ${countdown.text}`}
      </Text>
      <Text className='text-xs leading-5 text-gray-100'>
        Hạn đến: {new Date(expiresAt).toLocaleString('vi-VN')}
      </Text>
    </View>
  )
}
