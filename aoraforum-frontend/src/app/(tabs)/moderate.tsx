import { Pressable, Text, View, useWindowDimensions } from 'react-native'
import { useState } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import ModerationQueue from '@/components/moderation/ModerationQueue'
import ModerationChoices from '@/components/moderation/ModerationChoices'
import { useAuthStore } from '@/store/authStore'

export default function ModerateScreen() {
  const [section, setSection] = useState('posts')
  const router = useRouter()
  const { width } = useWindowDimensions()
  const adminButtonWidth =
    width < 600 ? Math.min(100, (width - 56) * 0.29) : 144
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
        <View className='flex-row items-center gap-2'>
          <Text
            accessibilityRole='header'
            numberOfLines={2}
            className='min-w-0 flex-1 font-psemibold text-base leading-6 text-white'
          >
            {section === 'posts'
              ? 'Hàng chờ duyệt bài'
              : section === 'cases'
                ? 'Hàng chờ vi phạm'
                : 'Hàng chờ khiếu nại'}
          </Text>
          {isAdmin ? (
            <View className='flex-row items-stretch gap-2'>
              <Pressable
                accessibilityRole='button'
                accessibilityLabel='Chuyên mục & thẻ'
                hitSlop={6}
                onPress={() => router.push('/taxonomy')}
                style={{ width: adminButtonWidth }}
                className='min-h-10 flex-row items-center justify-center gap-1 rounded-lg border border-black-200 bg-black-100 px-2 py-2'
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
                style={{ width: adminButtonWidth }}
                className='min-h-10 flex-row items-center justify-center gap-1 rounded-lg border border-black-200 bg-black-100 px-2 py-2'
              >
                <Ionicons name='people-outline' size={15} color='white' />
                <Text className='min-w-0 flex-1 text-center font-pmedium text-xs leading-4 text-white'>
                  Quản lý quyền
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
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
            onChange={setSection}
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
