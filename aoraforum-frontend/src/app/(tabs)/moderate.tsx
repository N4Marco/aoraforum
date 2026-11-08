import BlankPage from '@/components/BlankPage'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/authStore'

export default function ModerateScreen() {
  const router = useRouter()
  const isAdmin = useAuthStore((state) => !!state.user?.roles.includes('ADMIN'))

  if (isAdmin) {
    return (
      <BlankPage
        title='Quản trị diễn đàn'
        description='Quản lý chuyên mục, cây chủ đề và thẻ của cộng đồng.'
        actionLabel='Quản lý chuyên mục và thẻ'
        onAction={() => router.push('/taxonomy')}
      />
    )
  }

  return (
    <BlankPage
      title='Kiểm duyệt'
      description='Khu vực kiểm duyệt nội dung đang được hoàn thiện và hiện chưa sẵn sàng để sử dụng.'
    />
  )
}
