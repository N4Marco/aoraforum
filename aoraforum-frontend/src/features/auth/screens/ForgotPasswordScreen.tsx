import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native'
import { Link } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import useForgotPassword from '@/features/auth/hooks/useForgotPassword'
import DeadlineText from '@/shared/ui/DeadlineText'

export default function ForgotPasswordScreen() {
  const {
    router,
    email,
    setEmail,
    transactionToken,
    otpExpiresAt,
    otpExpired,
    otp,
    setOtp,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    setError,
    isSubmitting,
    isComplete,
    sendOtp,
    resetPassword
  } = useForgotPassword()
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View className='flex-1'>
        <RefreshScrollView
          refreshDisabled={isSubmitting}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center'
          }}
          keyboardShouldPersistTaps='handled'
        >
          <View className='px-6 py-10'>
            <Text className='font-pbold text-3xl text-white'>
              {isComplete ? 'Đã đổi mật khẩu' : 'Khôi phục tài khoản'}
            </Text>
            <Text className='mt-3 font-pregular text-sm leading-6 text-gray-100'>
              {transactionToken
                ? 'Nếu email phù hợp với một tài khoản, mã xác minh đã được gửi. Nhập mã và mật khẩu mới để tiếp tục.'
                : 'Nhập email của bạn để nhận mã xác minh.'}
            </Text>

            {isComplete ? (
              <Pressable
                accessibilityRole='button'
                onPress={() => router.replace('/sign-in')}
                className='mt-7 h-14 items-center justify-center rounded-2xl bg-secondary'
              >
                <Text className='font-pbold text-base text-primary'>
                  Về trang đăng nhập
                </Text>
              </Pressable>
            ) : (
              <View className='mt-7 gap-4'>
                {transactionToken ? (
                  <DeadlineText
                    expiresAt={otpExpiresAt}
                    label='Mã xác minh'
                    expiredLabel='Mã xác minh đã hết hạn. Vui lòng yêu cầu mã mới.'
                  />
                ) : null}
                {!transactionToken ? (
                  <TextInput
                    value={email}
                    onChangeText={(value) => {
                      setEmail(value)
                      setError(null)
                    }}
                    editable={!isSubmitting}
                    autoCapitalize='none'
                    autoComplete='email'
                    keyboardType='email-address'
                    maxLength={320}
                    placeholder='ban@example.com'
                    placeholderTextColor='#74748A'
                    className='h-14 rounded-2xl border border-black-200 bg-black-100 px-4 font-pregular text-white'
                  />
                ) : (
                  <>
                    <TextInput
                      value={otp}
                      onChangeText={(value) => {
                        setOtp(value.replace(/\D/g, '').slice(0, 6))
                        setError(null)
                      }}
                      editable={!isSubmitting}
                      keyboardType='number-pad'
                      maxLength={6}
                      placeholder='Mã xác minh 6 số'
                      placeholderTextColor='#74748A'
                      className='h-14 rounded-2xl border border-black-200 bg-black-100 px-4 text-center font-pbold text-lg tracking-widest text-white'
                    />
                    <TextInput
                      value={newPassword}
                      onChangeText={(value) => {
                        setNewPassword(value)
                        setError(null)
                      }}
                      editable={!isSubmitting}
                      autoCapitalize='none'
                      autoComplete='new-password'
                      maxLength={72}
                      placeholder='Mật khẩu mới'
                      placeholderTextColor='#74748A'
                      secureTextEntry
                      className='h-14 rounded-2xl border border-black-200 bg-black-100 px-4 font-pregular text-white'
                    />
                    <TextInput
                      value={confirmPassword}
                      onChangeText={(value) => {
                        setConfirmPassword(value)
                        setError(null)
                      }}
                      editable={!isSubmitting}
                      autoCapitalize='none'
                      autoComplete='new-password'
                      maxLength={72}
                      placeholder='Nhập lại mật khẩu mới'
                      placeholderTextColor='#74748A'
                      secureTextEntry
                      className='h-14 rounded-2xl border border-black-200 bg-black-100 px-4 font-pregular text-white'
                    />
                  </>
                )}

                {error ? (
                  <Text className='font-pregular text-sm leading-5 text-red-300'>
                    {error}
                  </Text>
                ) : null}

                <Pressable
                  accessibilityRole='button'
                  disabled={isSubmitting || (!!transactionToken && otpExpired)}
                  onPress={() =>
                    void (transactionToken ? resetPassword() : sendOtp())
                  }
                  className={`h-14 items-center justify-center rounded-2xl bg-secondary ${transactionToken && otpExpired ? 'opacity-40' : ''}`}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color='#161622' />
                  ) : (
                    <Text className='font-pbold text-base text-primary'>
                      {transactionToken
                        ? 'Đặt mật khẩu mới'
                        : 'Gửi mã xác minh'}
                    </Text>
                  )}
                </Pressable>

                {transactionToken ? (
                  <Pressable
                    accessibilityRole='button'
                    disabled={isSubmitting}
                    onPress={() => void sendOtp()}
                    className='items-center py-2'
                  >
                    <Text className='font-pmedium text-sm text-secondary'>
                      Gửi lại mã xác minh
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )}

            {!isComplete ? (
              <Link href='/sign-in' asChild>
                <Pressable
                  accessibilityRole='link'
                  disabled={isSubmitting}
                  className='mt-5 items-center py-2'
                >
                  <Text className='font-pmedium text-sm text-gray-100'>
                    Quay lại đăng nhập
                  </Text>
                </Pressable>
              </Link>
            ) : null}
          </View>
        </RefreshScrollView>
      </View>
    </SafeAreaView>
  )
}
