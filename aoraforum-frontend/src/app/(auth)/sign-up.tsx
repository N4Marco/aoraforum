import { useEffect, useState } from 'react'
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

import { authApi, AuthFlowError, getAuthErrorMessage } from '@/api/authApi'
import { authTokenVault } from '@/api/authTokenVault'
import { runOAuthSignIn } from '@/api/oauthFlow'
import { registerWithPasskey } from '@/api/passkeyFlow'
import { useAuthCapabilities } from '@/hooks/useAuthCapabilities'
import { useAuthStore } from '@/store/authStore'
import type { OAuthProvider } from '@/types/auth'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function SignUpScreen() {
  const router = useRouter()
  const capabilities = useAuthCapabilities()
  const status = useAuthStore((state) => state.status)
  const acceptSession = useAuthStore((state) => state.acceptSession)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [transactionToken, setTransactionToken] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/home')
    }
  }, [router, status])

  const validateIdentity = () => {
    if (username.trim().length < 3) {
      return 'Tên người dùng cần có ít nhất 3 ký tự.'
    }
    if (username.trim().length > 50) {
      return 'Tên người dùng không được vượt quá 50 ký tự.'
    }
    if (!EMAIL_PATTERN.test(email.trim()) || email.trim().length > 320) {
      return 'Email không đúng định dạng.'
    }
    return null
  }

  const validatePassword = () => {
    if (
      password.length < 8 ||
      !/\p{L}/u.test(password) ||
      !/\d/.test(password)
    ) {
      return 'Mật khẩu cần có ít nhất 8 ký tự, gồm chữ và số.'
    }
    if (password !== confirmPassword) {
      return 'Mật khẩu nhập lại chưa khớp.'
    }
    return null
  }

  const startEmailRegistration = async () => {
    const validationError = validateIdentity() ?? validatePassword()
    if (validationError) {
      setError(validationError)
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      const response = await authApi.startRegistration({
        username: username.trim(),
        email: email.trim(),
        password
      })
      setTransactionToken(response.transactionToken)
      setPassword('')
      setConfirmPassword('')
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const completeEmailRegistration = async () => {
    if (!transactionToken || !/^\d{6}$/.test(otp)) {
      setError('Mã xác minh gồm 6 chữ số.')
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      const installationId = await authTokenVault.getInstallationId()
      const session = await authApi.completeRegistration({
        transactionToken,
        otp,
        installationId: installationId || undefined
      })
      if (!(await acceptSession(session))) {
        throw new AuthFlowError('Không thể hoàn tất đăng ký. Vui lòng thử lại.')
      }
      router.replace('/home')
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const resendRegistrationOtp = async () => {
    if (!transactionToken) {
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      const response = await authApi.resendRegistrationOtp(transactionToken)
      setTransactionToken(response.transactionToken)
      setOtp('')
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleOAuth = async (provider: OAuthProvider) => {
    setIsSubmitting(true)
    setError(null)
    try {
      const response = await runOAuthSignIn(provider)
      if (response.linkRequired) {
        throw new AuthFlowError(
          'Email này đã có tài khoản. Vui lòng đăng nhập để liên kết an toàn.'
        )
      }
      if (!response.session || !(await acceptSession(response.session))) {
        throw new AuthFlowError('Không thể hoàn tất đăng ký. Vui lòng thử lại.')
      }
      router.replace('/home')
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handlePasskey = async () => {
    const validationError = validateIdentity()
    if (validationError) {
      setError(validationError)
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      const session = await registerWithPasskey({
        username: username.trim(),
        email: email.trim()
      })
      if (!(await acceptSession(session))) {
        throw new AuthFlowError('Không thể hoàn tất đăng ký. Vui lòng thử lại.')
      }
      router.replace('/home')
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
              {transactionToken ? 'Xác minh email' : 'Tạo tài khoản'}
            </Text>
            <Text className='mt-3 font-pregular text-sm leading-6 text-gray-100'>
              {transactionToken
                ? `Mã xác minh đã được gửi đến ${email.trim()}.`
                : 'Tham gia Aora Forum bằng email, tài khoản liên kết hoặc passkey.'}
            </Text>

            <View className='mt-7 gap-4'>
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
                    placeholder='Mật khẩu (ít nhất 8 ký tự, gồm chữ và số)'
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
                disabled={isSubmitting}
                onPress={() =>
                  void (transactionToken
                    ? completeEmailRegistration()
                    : startEmailRegistration())
                }
                className='h-14 items-center justify-center rounded-2xl bg-secondary'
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
                    Gửi lại mã xác minh
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {!transactionToken &&
            (capabilities.googleOAuth ||
              capabilities.appleOAuth ||
              capabilities.passkey) ? (
              <View className='mt-6 gap-3'>
                <Text className='text-center font-pregular text-xs text-gray-100'>
                  Hoặc chọn phương thức khác
                </Text>
                {capabilities.googleOAuth ? (
                  <Pressable
                    disabled={isSubmitting}
                    onPress={() => void handleOAuth('google')}
                    className='h-14 items-center justify-center rounded-2xl border border-black-200 bg-black-100'
                  >
                    <Text className='font-psemibold text-sm text-white'>
                      Tiếp tục với Google
                    </Text>
                  </Pressable>
                ) : null}
                {capabilities.appleOAuth ? (
                  <Pressable
                    disabled={isSubmitting}
                    onPress={() => void handleOAuth('apple')}
                    className='h-14 items-center justify-center rounded-2xl border border-black-200 bg-black-100'
                  >
                    <Text className='font-psemibold text-sm text-white'>
                      Tiếp tục với Apple
                    </Text>
                  </Pressable>
                ) : null}
                {capabilities.passkey ? (
                  <Pressable
                    disabled={isSubmitting}
                    onPress={() => void handlePasskey()}
                    className='h-14 items-center justify-center rounded-2xl border border-secondary/60 bg-black-100'
                  >
                    <Text className='font-psemibold text-sm text-secondary'>
                      Tạo tài khoản bằng passkey
                    </Text>
                  </Pressable>
                ) : null}
              </View>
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
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
