import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import ModerationQueue from '@/features/moderation/components/ModerationQueue'
import ModerationChoices from '@/features/moderation/components/ModerationChoices'
import { useAuthStore } from '@/features/auth/model/authStore'

export default function ModerationDashboardScreen() {
  const { section: selectedSection } = useLocalSearchParams<{
    section?: string
  }>()
  const section =
    selectedSection === 'cases' || selectedSection === 'appeals'
      ? selectedSection
      : 'posts'
  const router = useRouter()
  const isAdmin = useAuthStore((state) => !!state.user?.roles.includes('ADMIN'))

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className='flex-1 bg-primary'
    >
      <View
        className='w-full border-b border-black-200 px-5 pb-5 pt-4'
        style={{ maxWidth: 1200, alignSelf: 'center' }}
      >
        {isAdmin ? (
          <View className='mb-4 w-full max-w-xl self-end flex-row items-stretch gap-2'>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Chuyên mục & thẻ'
              hitSlop={6}
              onPress={() => router.push('/taxonomy')}
              className='min-h-10 flex-1 flex-row items-center justify-center gap-1 rounded-lg border border-black-200 bg-black-100 px-2 py-2'
            >
              <Ionicons name='albums-outline' size={15} color='white' />
              <Text className='min-w-0 flex-1 text-center font-pmedium text-xs leading-4 text-white'>
                Chuyên mục & thẻ
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Quản lý quyền hệ thống'
              hitSlop={6}
              onPress={() => router.push('/admin-accounts')}
              className='min-h-10 flex-1 flex-row items-center justify-center gap-1 rounded-lg border border-black-200 bg-black-100 px-2 py-2'
            >
              <Ionicons name='people-outline' size={15} color='white' />
              <Text className='min-w-0 flex-1 text-center font-pmedium text-xs leading-4 text-white'>
                Quản lý quyền
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Cấu hình hệ thống'
              hitSlop={6}
              onPress={() => router.push('/admin-system-settings')}
              className='min-h-10 flex-1 flex-row items-center justify-center gap-1 rounded-lg border border-black-200 bg-black-100 px-2 py-2'
            >
              <Ionicons name='settings-outline' size={15} color='white' />
              <Text className='min-w-0 flex-1 text-center font-pmedium text-xs leading-4 text-white'>
                Cấu hình hệ thống
              </Text>
            </Pressable>
          </View>
        ) : null}
        <Text
          accessibilityRole='header'
          className='font-psemibold text-base leading-6 text-white'
        >
          {section === 'posts'
            ? 'Hàng chờ duyệt bài'
            : section === 'cases'
              ? 'Hàng chờ vi phạm'
              : 'Hàng chờ khiếu nại'}
        </Text>
        <Text className='mt-2 text-sm leading-5 text-gray-100'>
          {section === 'posts'
            ? 'Bài viết mới và bản chỉnh sửa đang chờ bạn xét duyệt.'
            : section === 'cases'
              ? 'Các báo cáo đang chờ xử lý, được gom theo bài viết.'
              : 'Xem giải trình và đánh giá lại quyết định xử lý.'}
        </Text>
        <View className='mt-4'>
          <ModerationChoices
            options={{
              posts: 'Duyệt bài',
              cases: 'Vi phạm',
              appeals: 'Khiếu nại'
            }}
            value={section}
            onChange={(value) => router.setParams({ section: value })}
          />
        </View>
      </View>
      <ModerationQueue
        key={section}
        kind={
          section === 'posts'
            ? 'posts'
            : section === 'cases'
              ? 'cases'
              : 'appeals'
        }
      />
    </SafeAreaView>
  )
}
