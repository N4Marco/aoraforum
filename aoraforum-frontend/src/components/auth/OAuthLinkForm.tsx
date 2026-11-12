import { Pressable, Text, TextInput, View } from 'react-native'
import DeadlineText from '@/components/DeadlineText'

export default function OAuthLinkForm({
  email,
  password,
  disabled,
  expiresAt,
  onPasswordChange,
  onSubmit
}: {
  email: string
  password: string
  disabled: boolean
  expiresAt: string | null
  onPasswordChange: (value: string) => void
  onSubmit: () => void
}) {
  return (
    <View className='mt-5 rounded-2xl border border-secondary/40 bg-black-100 p-4'>
      <Text className='font-pmedium text-sm leading-5 text-white'>
        Email {email} đã có tài khoản. Nhập mật khẩu hiện tại để liên kết an
        toàn.
      </Text>
      <DeadlineText
        expiresAt={expiresAt}
        label='Xác nhận liên kết'
        expiredLabel='Yêu cầu đã hết hạn. Vui lòng đăng nhập lại bằng Google.'
      />
      <TextInput
        value={password}
        onChangeText={onPasswordChange}
        editable={!disabled}
        autoCapitalize='none'
        autoComplete='current-password'
        maxLength={72}
        placeholder='Mật khẩu hiện tại'
        placeholderTextColor='#74748A'
        secureTextEntry
        className='mt-4 h-12 rounded-xl border border-black-200 bg-primary px-4 font-pregular text-white'
      />
      <Pressable
        accessibilityRole='button'
        disabled={!password || disabled}
        onPress={onSubmit}
        className={`mt-3 h-12 items-center justify-center rounded-xl bg-secondary ${disabled ? 'opacity-40' : ''}`}
      >
        <Text className='font-pbold text-sm text-primary'>
          Xác nhận liên kết
        </Text>
      </Pressable>
    </View>
  )
}
