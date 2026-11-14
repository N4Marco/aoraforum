import { Redirect } from 'expo-router'

import { useAuthStore } from '@/features/auth/model/authStore'

export default function Index() {
  const status = useAuthStore((state) => state.status)
  const shouldRedirectToSignIn = useAuthStore(
    (state) => state.shouldRedirectToSignIn
  )

  if (status === 'idle' || status === 'initializing') {
    return null
  }

  return <Redirect href={shouldRedirectToSignIn ? '/sign-in' : '/home'} />
}
