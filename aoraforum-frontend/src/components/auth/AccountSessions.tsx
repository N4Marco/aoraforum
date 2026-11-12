import { Pressable, Text, View } from 'react-native'

import type { AccountSessionsResponseSession } from '@/modules/auth/dto/AccountSessionsResponse'
import DeadlineText from '@/components/DeadlineText'
import ConfirmationModal, {
  type ConfirmationModalProps
} from '@/components/ConfirmationModal'

interface AccountSessionsProps {
  sessions: AccountSessionsResponseSession[]
  error: string | null
  revoking: boolean
  confirmRevoke: (id: string) => void
  disabled: boolean
  confirmationProps: ConfirmationModalProps
}
export default function AccountSessions({
  sessions,
  error,
  revoking,
  confirmRevoke,
  disabled,
  confirmationProps
}: AccountSessionsProps) {
  return (
    <View className='mt-7 rounded-3xl border border-black-200 bg-black-100 p-5'>
      <Text className='font-psemibold text-lg text-white'>
        Thiết bị đăng nhập
      </Text>
      {sessions.map((session) => (
        <View key={session.id} className='mt-4 border-t border-black-200 pt-4'>
          <Text className='font-pmedium text-sm text-white'>
            {session.deviceName || 'Thiết bị Android'}
            {session.current ? ' · Thiết bị này' : ''}
          </Text>
          <Text className='mt-1 text-xs text-gray-100'>
            Hoạt động: {new Date(session.lastUsedAt).toLocaleString('vi-VN')}
          </Text>
          <DeadlineText
            expiresAt={session.expiresAt}
            label='Phiên đăng nhập'
            expiredLabel='Phiên đã hết hạn'
          />
          {!session.current ? (
            <Pressable
              accessibilityRole='button'
              disabled={disabled || revoking}
              onPress={() => confirmRevoke(session.id)}
              className='mt-3 self-start py-2'
            >
              <Text className='text-sm text-red-300'>Kết thúc phiên</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
      {error ? (
        <Text className='mt-4 text-sm text-red-300'>{error}</Text>
      ) : null}
      <ConfirmationModal {...confirmationProps} />
    </View>
  )
}
