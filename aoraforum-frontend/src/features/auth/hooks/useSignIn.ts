import { useState } from 'react'
import { useRouter } from 'expo-router'

import { EMAIL_PATTERN } from '@/features/auth/constants/auth'
import { useAuthStore } from '@/features/auth/model/authStore'

type FormErrors = { email?: string; password?: string }

export default function useSignIn() {
  const router = useRouter()
  const signIn = useAuthStore((state) => state.signIn)
  const clearError = useAuthStore((state) => state.clearError)
  const isSubmitting = useAuthStore((state) => state.status) === 'signing-in'
  const displayedError = useAuthStore((state) => state.error)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})

  const resetError = (field: keyof FormErrors) => {
    setErrors((current) => ({ ...current, [field]: undefined }))
    clearError()
  }

  const handleSubmit = async () => {
    if (isSubmitting) return
    const next: FormErrors = {}
    if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Email không hợp lệ.'
    if (!password) next.password = 'Nhập mật khẩu.'
    setErrors(next)
    if (Object.keys(next).length) return
    if (await signIn({ email: email.trim(), password })) router.replace('/home')
  }

  return {
    email,
    setEmail,
    password,
    setPassword,
    isPasswordVisible,
    setIsPasswordVisible,
    errors,
    isSubmitting,
    displayedError,
    resetError,
    handleSubmit
  }
}
