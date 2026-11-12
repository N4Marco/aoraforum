import '@/config/env'
import '../../assets/styles/global.css'

import { useEffect } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { SplashScreen, Stack, usePathname, useRouter } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import GlobalToast from '@/components/GlobalToast'
import { useAuthStore } from '@/store/authStore'
import usePushNotifications from '@/hooks/notification/usePushNotifications'

SplashScreen.preventAutoHideAsync()

const AuthBootstrap = () => {
  usePushNotifications()
  const router = useRouter()
  const pathname = usePathname()
  const status = useAuthStore((state) => state.status)
  const initialize = useAuthStore((state) => state.initialize)
  const shouldRedirectToSignIn = useAuthStore(
    (state) => state.shouldRedirectToSignIn
  )
  const consumeSignInRedirect = useAuthStore(
    (state) => state.consumeSignInRedirect
  )

  useEffect(() => {
    void initialize()
  }, [initialize])

  useEffect(() => {
    if (status !== 'idle' && status !== 'initializing') {
      SplashScreen.hide()
    }
  }, [status])

  useEffect(() => {
    if (
      !shouldRedirectToSignIn ||
      status === 'idle' ||
      status === 'initializing'
    ) {
      return
    }

    consumeSignInRedirect()

    if (pathname !== '/sign-in') {
      router.replace('/sign-in')
    }
  }, [consumeSignInRedirect, pathname, router, shouldRedirectToSignIn, status])

  return null
}

const AuthLoadingOverlay = () => {
  const status = useAuthStore((state) => state.status)

  if (status !== 'idle' && status !== 'initializing') {
    return null
  }

  return (
    <View className='absolute inset-0 z-50 items-center justify-center bg-primary px-8'>
      <ActivityIndicator color='#FF9C01' size='large' />
      <Text className='mt-4 text-center font-pregular text-sm text-gray-100'>
        Đang khôi phục phiên đăng nhập...
      </Text>
    </View>
  )
}

export default function RootLayout() {
  const isAuthenticated =
    useAuthStore((state) => state.status) === 'authenticated'
  const isAdmin = useAuthStore(
    (state) =>
      state.status === 'authenticated' && !!state.user?.roles.includes('ADMIN')
  )
  const canReview = useAuthStore(
    (state) =>
      state.status === 'authenticated' &&
      !!state.user?.roles.some(
        (role) => role === 'ADMIN' || role === 'MODERATOR'
      )
  )

  return (
    <SafeAreaProvider>
      <AuthBootstrap />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name='index' />
        <Stack.Screen name='account-recovery' />
        <Stack.Screen name='post' />
        <Stack.Screen name='post-history' />
        <Stack.Screen name='announcement' />
        <Stack.Screen name='user-profile' />
        <Stack.Protected guard={canReview}>
          <Stack.Screen name='post-review' />
          <Stack.Screen name='post-review-detail' />
          <Stack.Screen name='post-moderate' />
          <Stack.Screen name='moderation-case' />
          <Stack.Screen name='post-moderation-history' />
        </Stack.Protected>
        <Stack.Protected guard={isAdmin}>
          <Stack.Screen name='taxonomy' />
          <Stack.Screen name='admin-accounts' />
          <Stack.Screen name='admin-account' />
          <Stack.Screen name='admin-announcements' />
          <Stack.Screen name='admin-announcement' />
          <Stack.Screen name='admin-system-settings' />
        </Stack.Protected>
        <Stack.Protected guard={!isAuthenticated}>
          <Stack.Screen name='(auth)' />
        </Stack.Protected>
        <Stack.Protected guard={isAuthenticated}>
          <Stack.Screen name='security' />
          <Stack.Screen name='notification-settings' />
          <Stack.Screen name='edit-profile' />
          <Stack.Screen name='post-editor' />
          <Stack.Screen name='post-manage' />
          <Stack.Screen name='content-report' />
          <Stack.Screen name='moderation-history' />
          <Stack.Screen name='moderation-appeal' />
          <Stack.Screen name='appeal-compose' />
        </Stack.Protected>
        <Stack.Screen name='(tabs)' />
      </Stack>
      <AuthLoadingOverlay />
      <GlobalToast />
    </SafeAreaProvider>
  )
}
