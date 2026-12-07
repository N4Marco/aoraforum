import { useEffect, useState } from 'react'
import { Animated, Easing, useWindowDimensions } from 'react-native'
import { useRouter } from 'expo-router'

import { useAuthStore } from '@/features/auth/model/authStore'
import useConfirmation from '@/shared/hooks/useConfirmation'

export default function useAccountMenu({
  open,
  onClose
}: {
  open: boolean
  onClose: () => void
}) {
  const router = useRouter()
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const [progress] = useState(() => new Animated.Value(0))
  const [closing, setClosing] = useState(false)
  const { width } = useWindowDimensions()
  const panelWidth = Math.min(width * 0.88, 380)
  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: 230,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true
    })
    animation.start(({ finished }) => {
      if (finished && !open) setClosing(false)
    })
    return () => animation.stop()
  }, [open, progress])

  const close = () => {
    setClosing(true)
    onClose()
  }
  const logout = async () => {
    try {
      await signOut()
      close()
      router.replace('/home')
    } catch {
      throw new Error('Vui lòng thử lại để hoàn tất đăng xuất.')
    }
  }
  const authenticated = status === 'authenticated'
  const canReview = user?.roles.some(
    (role) => role === 'ADMIN' || role === 'MODERATOR'
  )
  const options = authenticated
    ? [
        {
          label: 'Chỉnh sửa hồ sơ',
          description: 'Thông tin cá nhân và tiểu sử',
          icon: 'person-outline' as const,
          action: () => router.push('/edit-profile')
        },
        {
          label: 'Bài viết của tôi',
          description: 'Quản lý bài viết và các bản đang chỉnh sửa',
          icon: 'document-text-outline' as const,
          action: () => router.push('/create')
        },
        {
          label: 'Viết bài mới',
          description: 'Soạn nội dung và gửi bài để xét duyệt',
          icon: 'create-outline' as const,
          action: () => router.push('/post-editor')
        },
        ...(canReview
          ? [
              {
                label: 'Duyệt bài',
                description: 'Nhận và xử lý các bài trong hàng chờ',
                icon: 'shield-checkmark-outline' as const,
                action: () => router.push('/moderate')
              }
            ]
          : []),
        ...(user?.roles.includes('ADMIN')
          ? [
              {
                label: 'Chuyên mục & thẻ',
                description: 'Quản lý chuyên mục, thẻ và nhóm thẻ',
                icon: 'albums-outline' as const,
                action: () => router.push('/taxonomy')
              },
              {
                label: 'Quản lý quyền',
                description: 'Cấp quyền kiểm duyệt theo chuyên mục',
                icon: 'people-outline' as const,
                action: () => router.push('/admin-accounts')
              }
            ]
          : []),
        {
          label: 'Đăng xuất',
          description: 'Kết thúc phiên trên thiết bị này',
          icon: 'log-out-outline' as const,
          action: () =>
            requestConfirmation({
              title: 'Đăng xuất?',
              message: 'Bạn có muốn đăng xuất trên thiết bị này?',
              confirmLabel: 'Đăng xuất',
              destructive: true,
              onConfirm: logout
            })
        }
      ]
    : [
        {
          label: 'Đăng nhập',
          description: 'Truy cập tài khoản của bạn',
          icon: 'log-in-outline' as const,
          action: () => router.push('/sign-in')
        },
        {
          label: 'Tạo tài khoản',
          description: 'Tham gia cộng đồng Aora Forum',
          icon: 'person-add-outline' as const,
          action: () => router.push('/sign-up')
        }
      ]

  return {
    progress,
    closing,
    panelWidth,
    status,
    user,
    close,
    options,
    confirmationProps
  }
}
