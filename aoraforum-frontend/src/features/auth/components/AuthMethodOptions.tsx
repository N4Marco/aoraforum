import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import { getPasskeyUnavailableReason } from '@/features/auth/services/passkeyFlow'
import type { OAuthProvider } from '@/features/auth/model/types'

interface AuthMethodOptionsProps {
  mode: 'sign-in' | 'sign-up' | 'manage'
  disabled: boolean
  onOAuth: (provider: OAuthProvider) => void
  onPasskey: () => void
}

export default function AuthMethodOptions({
  mode,
  disabled,
  onOAuth,
  onPasskey
}: AuthMethodOptionsProps) {
  const passkeyReason = getPasskeyUnavailableReason()
  const options = [
    {
      key: 'google',
      label: mode === 'manage' ? 'Liên kết Google' : 'Tiếp tục với Google',
      icon: 'logo-google' as const,
      reason: null,
      onPress: () => onOAuth('google')
    },
    {
      key: 'passkey',
      label:
        mode === 'manage'
          ? 'Thêm passkey'
          : mode === 'sign-up'
            ? 'Tạo tài khoản bằng passkey'
            : 'Đăng nhập bằng passkey',
      icon: 'finger-print-outline' as const,
      reason: passkeyReason,
      onPress: onPasskey
    }
  ]
  return (
    <View className='mt-6 gap-3'>
      <View className='flex-row items-center gap-3'>
        <View className='h-px flex-1 bg-black-200' />
        <Text className='font-pregular text-xs text-gray-100'>
          {mode === 'manage' ? 'Phương thức đăng nhập' : 'Hoặc chọn cách khác'}
        </Text>
        <View className='h-px flex-1 bg-black-200' />
      </View>

      {options.map((option) => {
        const isDisabled = disabled || !!option.reason
        return (
          <Pressable
            key={option.key}
            accessibilityRole='button'
            accessibilityState={{
              disabled: isDisabled
            }}
            accessibilityHint={option.reason ?? undefined}
            disabled={isDisabled}
            onPress={option.onPress}
            className={`min-h-14 flex-row items-center gap-3 rounded-2xl border border-black-200 bg-black-100 px-4 py-3 ${isDisabled ? 'opacity-60' : ''}`}
          >
            <Ionicons name={option.icon} size={23} color='#FFFFFF' />
            <View className='flex-1 gap-1'>
              <Text className='font-psemibold text-sm text-white'>
                {option.label}
              </Text>
              {option.reason ? (
                <Text className='font-pregular text-xs leading-5 text-gray-100'>
                  {option.reason}
                </Text>
              ) : null}
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}
