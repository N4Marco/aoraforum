import { useEffect, useState } from 'react'
import { useRouter } from 'expo-router'

import { getApiErrorMessage } from '@/shared/api/errorMessage'
import { AuthFlowError } from '@/shared/api/AuthFlowError'
import {
  completeOAuthLink,
  runOAuthSignIn
} from '@/features/auth/services/oauthFlow'
import { authenticateWithPasskey } from '@/features/auth/services/passkeyFlow'
import { EMAIL_PATTERN } from '@/features/auth/constants/auth'
import { useAuthStore } from '@/features/auth/model/authStore'
import type { OAuthProvider } from '@/features/auth/model/types'
import useCountdown from '@/shared/hooks/useCountdown'

interface FormErrors {
  email?: string
  password?: string
}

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
export default function useSignIn() {
  const router = useRouter()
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
    expiresAt: string | null
  } | null>(null)
  const linkDeadline = useCountdown(pendingLink?.expiresAt)
  const [linkPassword, setLinkPassword] = useState('')
  const isSubmitting = status === 'signing-in' || externalSubmitting !== null
  const displayedError = formError ?? storeError
  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/home')
    }
  }, [router, status])
  const resetError = (field: keyof FormErrors) => {
    setErrors((currentErrors) => ({
      ...currentErrors,
      [field]: undefined
    }))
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
      setFormError(getApiErrorMessage(error))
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
          email: response.email,
          expiresAt: response.linkExpiresAt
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
      setFormError(getApiErrorMessage(error))
    } finally {
      setExternalSubmitting(null)
    }
  }
  const handleOAuthLink = async () => {
    if (linkDeadline.expired) {
      setFormError(
        'Yêu cầu liên kết đã hết hạn. Vui lòng đăng nhập lại bằng Google.'
      )
      return
    }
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
      setFormError(getApiErrorMessage(error))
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
      setFormError(getApiErrorMessage(error))
    } finally {
      setExternalSubmitting(null)
    }
  }
  return {
    email,
    setEmail,
    password,
    setPassword,
    isPasswordVisible,
    setIsPasswordVisible,
    errors,
    pendingLink,
    linkExpired: linkDeadline.expired,
    linkPassword,
    setLinkPassword,
    isSubmitting,
    displayedError,
    resetError,
    handleSubmit,
    handleOAuth,
    handleOAuthLink,
    handlePasskey
  }
}
