import { useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import useNotifications from '@/hooks/notification/useNotifications'
import PostButton from '@/components/content/PostButton'
import { useAuthStore } from '@/store/authStore'
import RelativeTime from '@/components/RelativeTime'

export default function NotificationScreen() {
  const actor = useAuthStore((state) => state.user?.id)
  return <NotificationInbox key={actor ?? 'guest'} />
}

function NotificationInbox() {
  const inbox = useNotifications()
  const router = useRouter()
  const [refreshing, setRefreshing] = useState(false)
  const refresh = async () => {
    setRefreshing(true)
    try {
      await inbox.reload()
    } finally {
      setRefreshing(false)
    }
  }
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View className='flex-row items-center justify-between gap-3 px-3 py-3'>
        <View>
          <Text className='font-psemibold text-xl text-white'>Thông báo</Text>
          {inbox.actor ? (
            <Text className='mt-1 text-xs text-gray-100'>
              {inbox.unread} chưa đọc
            </Text>
          ) : null}
        </View>
        {inbox.actor ? (
          <Pressable
            accessibilityRole='button'
            disabled={inbox.busy || inbox.loading || !inbox.unread}
            onPress={() => void inbox.readAll()}
            className={`min-h-11 flex-row items-center gap-1.5 ${inbox.unread ? '' : 'opacity-40'}`}
          >
            <Ionicons name='checkmark-done-outline' size={18} color='#FF9C01' />
            <Text className='text-xs text-secondary'>
              Đánh dấu tất cả đã đọc
            </Text>
          </Pressable>
        ) : null}
      </View>
      {!inbox.actor ? (
        <View className='gap-4 px-3 py-6'>
          <Text className='text-gray-100'>
            Đăng nhập để xem thông báo của bạn.
          </Text>
          <PostButton
            title='Đăng nhập'
            onPress={() => router.push('/sign-in')}
          />
        </View>
      ) : (
        <FlatList
          data={inbox.items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 20 }}
          refreshing={refreshing}
          onRefresh={inbox.busy ? undefined : () => void refresh()}
          onEndReached={inbox.more}
          onEndReachedThreshold={0.4}
          ListHeaderComponent={
            inbox.error ? (
              <View className='mb-4 gap-3'>
                <Text className='text-red-300'>{inbox.error}</Text>
                <PostButton
                  title='Thử lại'
                  disabled={inbox.busy}
                  onPress={() => void inbox.reload()}
                />
              </View>
            ) : null
          }
          ListEmptyComponent={
            !inbox.loading && !inbox.error ? (
              <Text className='py-12 text-center text-gray-100'>
                Chưa có thông báo.
              </Text>
            ) : null
          }
          ListFooterComponent={
            inbox.loading ? <ActivityIndicator color='#FF9C01' /> : null
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole='button'
              disabled={inbox.busy}
              onPress={() => void inbox.open(item)}
              className={`mb-2 flex-row gap-3 rounded-xl border border-black-200 p-3 ${item.readAt ? '' : 'bg-black-100'}`}
            >
              <Ionicons
                name={
                  item.payload.approved
                    ? 'checkmark-circle-outline'
                    : item.type === 'APPEAL_RESULT'
                      ? 'chatbox-ellipses-outline'
                      : item.type === 'MODERATION_ACTION'
                        ? 'shield-checkmark-outline'
                        : 'alert-circle-outline'
                }
                size={25}
                color={
                  item.payload.approved
                    ? '#4ade80'
                    : item.type === 'MODERATION_ACTION' ||
                        item.type === 'APPEAL_RESULT'
                      ? '#FF9C01'
                      : '#f87171'
                }
              />
              <View className='flex-1'>
                <Text className='font-psemibold text-sm text-white'>
                  {item.type === 'MODERATION_ACTION' ||
                  item.type === 'APPEAL_RESULT'
                    ? item.payload.title
                    : item.payload.approved
                      ? 'Bài viết đã được duyệt'
                      : 'Bài viết bị từ chối'}
                </Text>
                {item.type !== 'MODERATION_ACTION' &&
                item.type !== 'APPEAL_RESULT' ? (
                  <Text
                    numberOfLines={2}
                    className='mt-1 text-sm text-gray-100'
                  >
                    {item.payload.title ?? 'Bài viết của bạn'}
                  </Text>
                ) : null}
                {item.payload.reason ? (
                  <Text className='mt-1 text-xs text-gray-100'>
                    {item.payload.reason}
                  </Text>
                ) : null}
                <Text className='mt-2 text-xs text-gray-100'>
                  <RelativeTime date={item.sentAt} />
                </Text>
              </View>
              {!item.readAt ? (
                <View className='mt-2 h-2 w-2 rounded-full bg-secondary' />
              ) : null}
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  )
}
