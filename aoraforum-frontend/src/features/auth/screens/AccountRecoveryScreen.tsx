import { Pressable, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { Redirect } from 'expo-router'

import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import useAccountRecovery from '@/features/auth/hooks/useAccountRecovery'
import DeadlineText from '@/shared/ui/DeadlineText'

export default function AccountRecoveryScreen() {
  const {
    router,
    deletion,
    deletionBlocked,
    email,
    setEmail,
    token,
    otpExpiresAt,
    otpExpired,
    recoveryDeadline,
    recoveryExpired,
    setToken,
    otp,
    setOtp,
    busy,
    error,
    send,
    complete
  } = useAccountRecovery()
  if (deletionBlocked) {
    return <Redirect href='/security' />
  }

  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <RefreshScrollView
        refreshDisabled={busy}
        keyboardShouldPersistTaps='handled'
        contentContainerStyle={{
          padding: 24
        }}
      >
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Quay lại'
          disabled={busy}
          onPress={() => router.back()}
          className='mb-6 self-start p-3'
        >
          <Ionicons name='arrow-back' size={24} color='white' />
        </Pressable>
        <Text className='font-pbold text-2xl text-white'>
          {deletion ? 'Yêu cầu xóa tài khoản' : 'Khôi phục tài khoản'}
        </Text>
        <Text className='mb-6 mt-4 text-sm leading-6 text-gray-100'>
          {deletion
            ? 'Bạn sẽ được đăng xuất trên mọi thiết bị. Sau 30 ngày, thông tin cá nhân sẽ được vô danh hóa và ảnh đại diện bị xóa. Bài viết công khai được giữ dưới tên tài khoản đã xóa. Trong thời gian ân hạn, bạn có thể khôi phục bằng email.'
            : 'Nhập email của tài khoản đang trong thời gian chờ xóa. Chúng tôi sẽ gửi mã xác minh để khôi phục trong vòng 30 ngày.'}
        </Text>
        <DeadlineText
          expiresAt={recoveryDeadline}
          label='Thời hạn khôi phục tài khoản'
          expiredLabel='Đã hết hạn khôi phục tài khoản'
        />
        {!deletion ? (
          <TextInput
            accessibilityLabel='Email tài khoản'
            value={email}
            onChangeText={(value) => {
              setEmail(value)
              setToken(null)
            }}
            editable={!busy}
            autoCapitalize='none'
            keyboardType='email-address'
            placeholder='Email tài khoản'
            placeholderTextColor='#74748A'
            className='mb-5 rounded-2xl border border-black-200 bg-black-100 p-4 text-white'
          />
        ) : null}
        {token ? (
          <View className='gap-4'>
            <DeadlineText
              expiresAt={otpExpiresAt}
              label='Mã xác minh'
              expiredLabel='Mã xác minh đã hết hạn. Vui lòng yêu cầu mã mới.'
            />
            <TextInput
              accessibilityLabel='Mã xác minh'
              value={otp}
              onChangeText={setOtp}
              editable={!busy}
              keyboardType='number-pad'
              autoComplete='sms-otp'
              maxLength={6}
              placeholder='Mã xác minh 6 chữ số'
              placeholderTextColor='#74748A'
              className='mb-5 rounded-2xl border border-black-200 bg-black-100 p-4 text-white'
            />
            <Pressable
              accessibilityRole='button'
              disabled={busy || otpExpired || recoveryExpired}
              onPress={() => void complete()}
              className={`items-center rounded-2xl bg-secondary p-4 ${otpExpired || recoveryExpired ? 'opacity-40' : ''}`}
            >
              <Text className='font-psemibold text-primary'>
                {busy
                  ? 'Đang xử lý...'
                  : deletion
                    ? 'Xác nhận yêu cầu xóa'
                    : 'Khôi phục tài khoản'}
              </Text>
            </Pressable>
          </View>
        ) : null}
        <Pressable
          accessibilityRole='button'
          disabled={busy || recoveryExpired}
          onPress={() => void send()}
          className='mt-5 items-center rounded-2xl border border-secondary p-4'
        >
          <Text className='font-pmedium text-secondary'>
            {busy
              ? 'Đang xử lý...'
              : token
                ? 'Gửi lại mã xác minh'
                : 'Gửi mã xác minh'}
          </Text>
        </Pressable>
        {error ? (
          <Text
            accessibilityRole='alert'
            className='mt-5 text-sm leading-6 text-red-300'
          >
            {error}
          </Text>
        ) : null}
      </RefreshScrollView>
    </SafeAreaView>
  )
}
