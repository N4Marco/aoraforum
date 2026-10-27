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

import { AuthFlowError, getAuthErrorMessage } from '@/api/authApi'
import { completeOAuthLink, runOAuthSignIn } from '@/api/oauthFlow'
import { authenticateWithPasskey } from '@/api/passkeyFlow'
import { useAuthCapabilities } from '@/hooks/useAuthCapabilities'
import { useAuthStore } from '@/store/authStore'
import type { OAuthProvider } from '@/types/auth'

interface FormErrors {
  email?: string
  password?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const validateForm = (email: string, password: string): FormErrors => {
  const errors: FormErrors = {}
  const normalizedEmail = email.trim()

  if (!normalizedEmail) {
    errors.email = 'Vui lòng nhập email.'
  } else if (
    normalizedEmail.length > 320 ||
    !EMAIL_PATTERN.test(normalizedEmail)
  ) {
    errors.email = 'Email không đúng định dạng.'
  }

  if (!password) {
    errors.password = 'Vui lòng nhập mật khẩu.'
  }

  return errors
}

export default function SignInScreen() {
  const router = useRouter()
  const capabilities = useAuthCapabilities()
  const status = useAuthStore((state) => state.status)
  const storeError = useAuthStore((state) => state.error)
  const signIn = useAuthStore((state) => state.signIn)
  const acceptSession = useAuthStore((state) => state.acceptSession)
  const clearStoreError = useAuthStore((state) => state.clearError)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [externalSubmitting, setExternalSubmitting] = useState<
    OAuthProvider | 'passkey' | 'link' | null
  >(null)
  const [pendingLink, setPendingLink] = useState<{
    provider: OAuthProvider
    ticket: string
    email: string
  } | null>(null)
  const [linkPassword, setLinkPassword] = useState('')
  const isSubmitting = status === 'signing-in' || externalSubmitting !== null
  const displayedError = formError ?? storeError

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/home')
    }
  }, [router, status])

  const resetError = (field: keyof FormErrors) => {
    setErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }))
    setFormError(null)
    clearStoreError()
  }

  const handleSubmit = async () => {
    if (isSubmitting) {
      return
    }

    const nextErrors = validateForm(email, password)
    setErrors(nextErrors)
    setFormError(null)
    clearStoreError()

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    try {
      const signedIn = await signIn({
        email: email.trim(),
        password
      })

      if (signedIn) {
        router.replace('/home')
      }
    } catch (error) {
      setFormError(getAuthErrorMessage(error))
    }
  }

  const handleOAuth = async (provider: OAuthProvider) => {
    if (isSubmitting) {
      return
    }

    setExternalSubmitting(provider)
    setFormError(null)
    setPendingLink(null)
    setLinkPassword('')

    try {
      const response = await runOAuthSignIn(provider)
      if (response.linkRequired) {
        if (!response.linkTicket || !response.email) {
          throw new AuthFlowError(
            'Không thể xác minh đăng nhập. Vui lòng thử lại.'
          )
        }
        setPendingLink({
          provider,
          ticket: response.linkTicket,
          email: response.email
        })
        return
      }

      if (!response.session || !(await acceptSession(response.session))) {
        throw new AuthFlowError(
          'Không thể hoàn tất đăng nhập. Vui lòng thử lại.'
        )
      }
      router.replace('/home')
    } catch (error) {
      setFormError(getAuthErrorMessage(error))
    } finally {
      setExternalSubmitting(null)
    }
  }

  const handleOAuthLink = async () => {
    if (!pendingLink || !linkPassword || isSubmitting) {
      return
    }

    setExternalSubmitting('link')
    setFormError(null)
    try {
      const response = await completeOAuthLink(
        pendingLink.provider,
        pendingLink.ticket,
        linkPassword
      )
      if (!response.session || !(await acceptSession(response.session))) {
        throw new AuthFlowError(
          'Không thể hoàn tất đăng nhập. Vui lòng thử lại.'
        )
      }
      router.replace('/home')
    } catch (error) {
      setFormError(getAuthErrorMessage(error))
    } finally {
      setExternalSubmitting(null)
    }
  }

  const handlePasskey = async () => {
    if (isSubmitting) {
      return
    }

    setExternalSubmitting('passkey')
    setFormError(null)
    try {
      const session = await authenticateWithPasskey()
      if (!(await acceptSession(session))) {
        throw new AuthFlowError(
          'Không thể hoàn tất đăng nhập. Vui lòng thử lại.'
        )
      }
      router.replace('/home')
    } catch (error) {
      setFormError(getAuthErrorMessage(error))
    } finally {
      setExternalSubmitting(null)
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
          showsVerticalScrollIndicator={false}
        >
          <View className='px-6 py-10'>
            <View className='mb-10'>
              <Text className='font-pbold text-3xl text-white'>
                Chào mừng trở lại
              </Text>
              <Text className='mt-3 font-pregular text-sm leading-6 text-gray-100'>
                Đăng nhập để đăng bài, nhận thông báo và quản lý hồ sơ Aora
                Forum.
              </Text>
            </View>

            <View className='gap-5'>
              <View>
                <Text className='mb-2 font-pmedium text-sm text-white'>
                  Email
                </Text>
                <TextInput
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value)
                    resetError('email')
                  }}
                  editable={!isSubmitting}
                  autoCapitalize='none'
                  autoComplete='email'
                  autoCorrect={false}
                  keyboardType='email-address'
                  maxLength={320}
                  placeholder='ban@example.com'
                  placeholderTextColor='#74748A'
                  returnKeyType='next'
                  textContentType='emailAddress'
                  className={`h-14 rounded-2xl border bg-black-100 px-4 font-pregular text-base text-white ${
                    errors.email ? 'border-red-500' : 'border-black-200'
                  }`}
                />
                {errors.email ? (
                  <Text className='mt-2 font-pregular text-xs text-red-400'>
                    {errors.email}
                  </Text>
                ) : null}
              </View>

              <View>
                <Text className='mb-2 font-pmedium text-sm text-white'>
                  Mật khẩu
                </Text>
                <View
                  className={`h-14 flex-row items-center rounded-2xl border bg-black-100 ${
                    errors.password ? 'border-red-500' : 'border-black-200'
                  }`}
                >
                  <TextInput
                    value={password}
                    onChangeText={(value) => {
                      setPassword(value)
                      resetError('password')
                    }}
                    editable={!isSubmitting}
                    autoCapitalize='none'
                    autoComplete='current-password'
                    autoCorrect={false}
                    maxLength={72}
                    placeholder='Nhập mật khẩu'
                    placeholderTextColor='#74748A'
                    returnKeyType='done'
                    secureTextEntry={!isPasswordVisible}
                    textContentType='password'
                    onSubmitEditing={() => void handleSubmit()}
                    className='h-full flex-1 px-4 font-pregular text-base text-white'
                  />
                  <Pressable
                    accessibilityRole='button'
                    accessibilityLabel={
                      isPasswordVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'
                    }
                    disabled={isSubmitting}
                    hitSlop={8}
                    onPress={() => setIsPasswordVisible((current) => !current)}
                    className='h-full justify-center px-4'
                  >
                    <Text className='font-pmedium text-xs text-secondary'>
                      {isPasswordVisible ? 'Ẩn' : 'Hiện'}
                    </Text>
                  </Pressable>
                </View>
                {errors.password ? (
                  <Text className='mt-2 font-pregular text-xs text-red-400'>
                    {errors.password}
                  </Text>
                ) : null}

                <Link href='/forgot-password' asChild>
                  <Pressable
                    accessibilityRole='link'
                    disabled={isSubmitting}
                    className='mt-3 self-end py-1'
                  >
                    <Text className='font-pmedium text-sm text-secondary'>
                      Quên mật khẩu?
                    </Text>
                  </Pressable>
                </Link>
              </View>
            </View>

            {pendingLink ? (
              <View className='mt-5 rounded-2xl border border-secondary/40 bg-black-100 p-4'>
                <Text className='font-pmedium text-sm leading-5 text-white'>
                  Email {pendingLink.email} đã có tài khoản. Nhập mật khẩu hiện
                  tại để liên kết an toàn.
                </Text>
                <TextInput
                  value={linkPassword}
                  onChangeText={setLinkPassword}
                  editable={!isSubmitting}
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
                  disabled={!linkPassword || isSubmitting}
                  onPress={() => void handleOAuthLink()}
                  className='mt-3 h-12 items-center justify-center rounded-xl bg-secondary'
                >
                  <Text className='font-pbold text-sm text-primary'>
                    Xác nhận liên kết
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {displayedError ? (
              <View
                accessibilityLiveRegion='polite'
                className='mt-5 rounded-2xl border border-red-500/50 bg-red-950/30 px-4 py-3'
              >
                <Text className='font-pregular text-sm leading-5 text-red-300'>
                  {displayedError}
                </Text>
              </View>
            ) : null}

            <Pressable
              accessibilityRole='button'
              disabled={isSubmitting}
              onPress={() => void handleSubmit()}
              className={`mt-7 h-14 items-center justify-center rounded-2xl ${
                isSubmitting ? 'bg-secondary/60' : 'bg-secondary'
              }`}
            >
              {isSubmitting ? (
                <ActivityIndicator color='#161622' />
              ) : (
                <Text className='font-pbold text-base text-primary'>
                  Đăng nhập
                </Text>
              )}
            </Pressable>

            {capabilities.googleOAuth ||
            capabilities.appleOAuth ||
            capabilities.passkey ? (
              <View className='mt-6 gap-3'>
                <View className='flex-row items-center gap-3'>
                  <View className='h-px flex-1 bg-black-200' />
                  <Text className='font-pregular text-xs text-gray-100'>
                    hoặc
                  </Text>
                  <View className='h-px flex-1 bg-black-200' />
                </View>

                {capabilities.googleOAuth ? (
                  <Pressable
                    accessibilityRole='button'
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
                    accessibilityRole='button'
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
                    accessibilityRole='button'
                    disabled={isSubmitting}
                    onPress={() => void handlePasskey()}
                    className='h-14 items-center justify-center rounded-2xl border border-secondary/60 bg-black-100'
                  >
                    <Text className='font-psemibold text-sm text-secondary'>
                      Đăng nhập bằng passkey
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            <View className='mt-7 flex-row items-center justify-center'>
              <Text className='font-pregular text-sm text-gray-100'>
                Chưa có tài khoản?{' '}
              </Text>
              <Link href='/sign-up' asChild>
                <Pressable accessibilityRole='link' disabled={isSubmitting}>
                  <Text className='font-psemibold text-sm text-secondary'>
                    Đăng ký
                  </Text>
                </Pressable>
              </Link>
            </View>

            <Link href='/home' asChild>
              <Pressable
                accessibilityRole='link'
                disabled={isSubmitting}
                className='mt-5 items-center py-2'
              >
                <Text className='font-pmedium text-sm text-gray-100'>
                  Tiếp tục ở chế độ Khách
                </Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
