import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native'
import { Link } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import AuthMethodOptions from '@/features/auth/components/AuthMethodOptions'
import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import useSignUp from '@/features/auth/hooks/useSignUp'
import DeadlineText from '@/shared/ui/DeadlineText'

export default function SignUpScreen() {
  const {
    username,
    setUsername,
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    otp,
    setOtp,
    transactionToken,
    otpExpiresAt,
    otpExpired,
    error,
    setError,
    isSubmitting,
    startEmailRegistration,
    completeEmailRegistration,
    resendRegistrationOtp,
    handleOAuth,
    handlePasskey
  } = useSignUp()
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
              {transactionToken ? 'Xác minh email' : 'Tạo tài khoản'}
            </Text>
            <Text className='mt-3 font-pregular text-sm leading-6 text-gray-100'>
              {transactionToken
                ? `Mã xác minh đã được gửi đến ${email.trim()}.`
                : 'Tham gia Aora Forum bằng email, tài khoản liên kết hoặc passkey.'}
            </Text>

            <View className='mt-7 gap-4'>
              {transactionToken ? (
                <DeadlineText
                  expiresAt={otpExpiresAt}
                  label='Mã xác minh'
                  expiredLabel='Mã xác minh đã hết hạn. Vui lòng đăng ký lại.'
                />
              ) : null}
              {transactionToken ? (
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
              ) : (
                <>
                  <TextInput
                    value={username}
                    onChangeText={(value) => {
                      setUsername(value)
                      setError(null)
                    }}
                    editable={!isSubmitting}
                    autoCapitalize='none'
                    autoCorrect={false}
                    maxLength={50}
                    placeholder='Tên người dùng'
                    placeholderTextColor='#74748A'
                    className='h-14 rounded-2xl border border-black-200 bg-black-100 px-4 font-pregular text-white'
                  />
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
                    placeholder='Email'
                    placeholderTextColor='#74748A'
                    className='h-14 rounded-2xl border border-black-200 bg-black-100 px-4 font-pregular text-white'
                  />
                  <TextInput
                    value={password}
                    onChangeText={(value) => {
                      setPassword(value)
                      setError(null)
                    }}
                    editable={!isSubmitting}
                    autoCapitalize='none'
                    autoComplete='new-password'
                    maxLength={72}
                    placeholder='Mật khẩu (ít nhất 8 ký tự)'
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
                    placeholder='Nhập lại mật khẩu'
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
                  void (transactionToken
                    ? completeEmailRegistration()
                    : startEmailRegistration())
                }
                className={`h-14 items-center justify-center rounded-2xl bg-secondary ${transactionToken && otpExpired ? 'opacity-40' : ''}`}
              >
                {isSubmitting ? (
                  <ActivityIndicator color='#161622' />
                ) : (
                  <Text className='font-pbold text-base text-primary'>
                    {transactionToken
                      ? 'Hoàn tất đăng ký'
                      : 'Đăng ký bằng email'}
                  </Text>
                )}
              </Pressable>

              {transactionToken ? (
                <Pressable
                  accessibilityRole='button'
                  disabled={isSubmitting}
                  onPress={() => void resendRegistrationOtp()}
                  className='items-center py-2'
                >
                  <Text className='font-pmedium text-sm text-secondary'>
                    {otpExpired ? 'Đăng ký lại' : 'Gửi lại mã xác minh'}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {!transactionToken ? (
              <AuthMethodOptions
                mode='sign-up'
                disabled={isSubmitting}
                onOAuth={(provider) => void handleOAuth(provider)}
                onPasskey={() => void handlePasskey()}
              />
            ) : null}

            <Link href='/sign-in' asChild>
              <Pressable
                accessibilityRole='link'
                disabled={isSubmitting}
                className='mt-7 items-center py-2'
              >
                <Text className='font-pmedium text-sm text-gray-100'>
                  Đã có tài khoản? Đăng nhập
                </Text>
              </Pressable>
            </Link>
          </View>
        </RefreshScrollView>
      </View>
    </SafeAreaView>
  )
}
