import { useEffect } from 'react'
import { SplashScreen, usePathname, useRouter } from 'expo-router'

import { useAuthStore } from '@/features/auth/model/authStore'
import usePushNotifications from '@/features/notification/hooks/usePushNotifications'

SplashScreen.preventAutoHideAsync()

export default function AuthBootstrap() {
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
