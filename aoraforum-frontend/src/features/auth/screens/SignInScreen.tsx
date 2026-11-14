import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { Link } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import AuthMethodOptions from '@/features/auth/components/AuthMethodOptions'
import OAuthLinkForm from '@/features/auth/components/OAuthLinkForm'
import SignInForm from '@/features/auth/components/SignInForm'
import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import useSignIn from '@/features/auth/hooks/useSignIn'

export default function SignInScreen() {
  const {
    email,
    setEmail,
    password,
    setPassword,
    isPasswordVisible,
    setIsPasswordVisible,
    errors,
    pendingLink,
    linkExpired,
    linkPassword,
    setLinkPassword,
    isSubmitting,
    displayedError,
    resetError,
    handleSubmit,
    handleOAuth,
    handleOAuthLink,
    handlePasskey
  } = useSignIn()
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

            <SignInForm
              email={email}
              password={password}
              errors={errors}
              disabled={isSubmitting}
              isPasswordVisible={isPasswordVisible}
              onEmailChange={(value) => {
                setEmail(value)
                resetError('email')
              }}
              onPasswordChange={(value) => {
                setPassword(value)
                resetError('password')
              }}
              onTogglePassword={() =>
                setIsPasswordVisible((current) => !current)
              }
              onSubmit={() => void handleSubmit()}
            />

            {pendingLink ? (
              <OAuthLinkForm
                email={pendingLink.email}
                expiresAt={pendingLink.expiresAt}
                password={linkPassword}
                disabled={isSubmitting || linkExpired}
                onPasswordChange={setLinkPassword}
                onSubmit={() => void handleOAuthLink()}
              />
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
              className={`mt-7 h-14 items-center justify-center rounded-2xl ${isSubmitting ? 'bg-secondary/60' : 'bg-secondary'}`}
            >
              {isSubmitting ? (
                <ActivityIndicator color='#161622' />
              ) : (
                <Text className='font-pbold text-base text-primary'>
                  Đăng nhập
                </Text>
              )}
            </Pressable>

            <AuthMethodOptions
              mode='sign-in'
              disabled={isSubmitting}
              onOAuth={(provider) => void handleOAuth(provider)}
              onPasskey={() => void handlePasskey()}
            />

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
          <Link
            href='/account-recovery'
            className='mt-6 text-center text-sm text-gray-100'
          >
            Khôi phục tài khoản đang chờ xóa
          </Link>
        </RefreshScrollView>
      </View>
    </SafeAreaView>
  )
}
