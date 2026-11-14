import '@/shared/config/env'
import '@/bootstrap/session'
import '@/assets/styles/global.css'

import { Stack } from 'expo-router'

import AuthBootstrap from '@/bootstrap/auth/AuthBootstrap'
import AuthLoadingOverlay from '@/bootstrap/auth/AuthLoadingOverlay'
import ApplicationProviders from '@/bootstrap/providers/ApplicationProviders'
import GlobalToast from '@/shared/ui/GlobalToast'
import { useAuthStore } from '@/features/auth/model/authStore'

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
    <ApplicationProviders>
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
    </ApplicationProviders>
  )
}
