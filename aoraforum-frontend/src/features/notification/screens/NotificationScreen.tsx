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
import useNotifications from '@/features/notification/hooks/useNotifications'
import ActionButton from '@/shared/ui/ActionButton'
import { useAuthStore } from '@/features/auth/model/authStore'
import RelativeTime from '@/shared/ui/RelativeTime'

export default function NotificationScreen() {
  const actor = useAuthStore((state) => state.user?.id)
  return <NotificationInbox key={actor ?? 'guest'} />
}

function NotificationInbox() {
  const inbox = useNotifications()
  const admin = useAuthStore((state) => !!state.user?.roles.includes('ADMIN'))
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
      {inbox.actor ? (
        <View className='gap-3 px-3 pb-3'>
          <View className='flex-row items-center justify-between gap-3'>
            {admin ? (
              <View className='flex-1'>
                <ActionButton
                  title='Thông báo toàn hệ thống'
                  icon='megaphone-outline'
                  onPress={() => router.push('/admin-announcements')}
                />
              </View>
            ) : (
              <View className='flex-1' />
            )}
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Cài đặt thông báo'
              onPress={() => router.push('/notification-settings')}
              className='h-12 w-12 items-center justify-center rounded-xl border border-black-200'
            >
              <Ionicons name='settings-outline' size={21} color='#CDCDE0' />
            </Pressable>
          </View>
        </View>
      ) : null}
      {!inbox.actor ? (
        <View className='gap-4 px-3 py-6'>
          <Text className='text-gray-100'>
            Đăng nhập để xem thông báo của bạn.
          </Text>
          <ActionButton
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
                <ActionButton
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
                  item.type === 'ADMIN_ANNOUNCEMENT'
                    ? 'megaphone-outline'
                    : item.type === 'SECURITY_EVENT'
                      ? 'lock-closed-outline'
                      : item.type === 'PERMISSION_CHANGED'
                        ? 'people-outline'
                        : 'notifications-outline'
                }
                size={25}
                color='#FF9C01'
              />
              <View className='flex-1'>
                <Text className='font-psemibold text-sm text-white'>
                  {item.title}
                </Text>
                <Text
                  numberOfLines={3}
                  className='mt-1 text-sm leading-5 text-gray-100'
                >
                  {item.body}
                </Text>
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
