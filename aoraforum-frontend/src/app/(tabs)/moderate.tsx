import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

import PostList from '@/components/content/PostList'
import ReviewQueueEmpty from '@/components/moderation/ReviewQueueEmpty'
import { useAuthStore } from '@/store/authStore'

export default function ModerateScreen() {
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
          Hàng chờ duyệt bài
        </Text>
        <Text className='mt-2 text-sm leading-5 text-gray-100'>
          Bài viết mới và bản chỉnh sửa đang chờ bạn xét duyệt.
        </Text>
      </View>
      <PostList mode='review' embedded empty={<ReviewQueueEmpty />} />
    </SafeAreaView>
  )
}
