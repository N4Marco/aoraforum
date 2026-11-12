import { Pressable, Text, View } from 'react-native'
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
        <View className='mb-4 flex-row items-center justify-between gap-3'>
          <View className='flex-row items-center gap-2'>
            <Ionicons
              name='shield-checkmark-outline'
              size={18}
              color='#FF9C01'
            />
            <Text className='font-pmedium text-sm text-gray-100'>
              Kiểm duyệt
            </Text>
          </View>
          {isAdmin ? (
            <Pressable
              accessibilityRole='button'
              onPress={() => router.push('/taxonomy')}
              className='min-h-11 flex-row items-center gap-2 rounded-xl border border-black-200 bg-black-100 px-3'
            >
              <Ionicons name='albums-outline' size={17} color='#CDCDE0' />
              <Text className='font-pmedium text-xs text-white'>
                Chuyên mục & thẻ
              </Text>
            </Pressable>
          ) : null}
        </View>
        <Text
          accessibilityRole='header'
          className='font-psemibold text-xl text-white'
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
