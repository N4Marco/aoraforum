import { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View
} from 'react-native'
import { Link, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { authApi, getAuthErrorMessage } from '@/api/authApi'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ForgotPasswordScreen() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [transactionToken, setTransactionToken] = useState<string | null>(null)
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isComplete, setIsComplete] = useState(false)

  const sendOtp = async () => {
    const normalizedEmail = email.trim()
    if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 320) {
      setError('Vui lòng nhập email hợp lệ.')
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      const response = await authApi.forgotPassword({ email: normalizedEmail })
      setTransactionToken(response.transactionToken)
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetPassword = async () => {
    if (!transactionToken) {
      return
    }
    if (!/^\d{6}$/.test(otp)) {
      setError('Mã xác minh gồm 6 chữ số.')
      return
    }
    if (
      newPassword.length < 8 ||
      !/\p{L}/u.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setError('Mật khẩu cần có ít nhất 8 ký tự, gồm chữ và số.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu nhập lại chưa khớp.')
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      await authApi.resetPassword({
        transactionToken,
        otp,
        newPassword
      })
      setNewPassword('')
      setConfirmPassword('')
      setIsComplete(true)
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <KeyboardAvoidingView
        className='flex-1'
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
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
                  disabled={isSubmitting}
                  onPress={() =>
                    void (transactionToken ? resetPassword() : sendOtp())
                  }
                  className='h-14 items-center justify-center rounded-2xl bg-secondary'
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
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
