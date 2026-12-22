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
import ScreenHeader from '@/shared/ui/ScreenHeader'
import ActionButton from '@/shared/ui/ActionButton'
import ModerationChoices from '@/features/moderation/components/ModerationChoices'
import DeadlineText from '@/shared/ui/DeadlineText'
import RelativeTime from '@/shared/ui/RelativeTime'
import {
  announcementColors,
  announcementKinds,
  announcementStatuses
} from '@/features/notification/constants/announcement'
import useAnnouncements from '@/features/notification/hooks/useAnnouncements'
import type { AnnouncementStatus } from '@/features/notification/dto/AnnouncementResponse'

export default function AdminAnnouncementsScreen() {
  const announcements = useAnnouncements()
  const router = useRouter()
  const [refreshing, setRefreshing] = useState(false)
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <ScreenHeader title='Thông báo toàn hệ thống' />
      <View className='gap-3 px-4 pb-4'>
        <ActionButton
          title='Tạo thông báo'
          icon='add'
          primary
          onPress={() => router.push('/admin-announcement')}
        />
        <ModerationChoices
          options={{ '': 'Tất cả', ...announcementStatuses }}
          value={announcements.status}
          onChange={(value) =>
            announcements.setStatus(value as AnnouncementStatus | '')
          }
        />
      </View>
      <FlatList
        data={announcements.items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 24,
          gap: 12
        }}
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true)
          void announcements.reload().finally(() => setRefreshing(false))
        }}
        onEndReached={announcements.more}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          announcements.error ? (
            <View className='gap-3'>
              <Text className='text-red-300'>{announcements.error}</Text>
              <ActionButton
                title='Thử lại'
                onPress={() => void announcements.reload()}
              />
            </View>
          ) : null
        }
        ListEmptyComponent={
          !announcements.loading && !announcements.error ? (
            <Text className='py-12 text-center text-gray-100'>
              Chưa có thông báo.
            </Text>
          ) : null
        }
        ListFooterComponent={
          announcements.loading ? <ActivityIndicator color='#FF9C01' /> : null
        }
        renderItem={({ item }) => (
          <View className='gap-3 rounded-2xl border border-black-200 p-4'>
            <Pressable
              accessibilityRole='button'
              onPress={() =>
                router.push({
                  pathname: '/admin-announcement',
                  params: { id: item.id }
                })
              }
              className='gap-3'
            >
              <View className='flex-row items-center justify-between gap-2'>
                <Text className='text-xs text-gray-100'>
                  {announcementKinds[item.kind]}
                </Text>
                <View
                  className='rounded-md px-2 py-1'
                  style={{ backgroundColor: announcementColors[item.status] }}
                >
                  <Text className='text-xs text-white'>
                    {announcementStatuses[item.status]}
                  </Text>
                </View>
              </View>
              <Text className='text-xs text-gray-100'>
                <RelativeTime date={item.publishedAt ?? item.createdAt} />
              </Text>
              <View className='gap-2 rounded-xl border border-black-200 bg-black-100 p-4'>
                <Text
                  numberOfLines={2}
                  className='font-psemibold text-base text-white'
                >
                  {item.title}
                </Text>
                <Text
                  numberOfLines={2}
                  className='text-sm leading-5 text-gray-100'
                >
                  {item.body}
                </Text>
              </View>
              {item.status === 'SCHEDULED' ? (
                <DeadlineText
                  expiresAt={item.publishAt}
                  label='Gửi thông báo'
                  expiredLabel='Đang chờ gửi'
                />
              ) : (
                <Text className='text-xs text-gray-100'>
                  {item.status === 'CANCELED'
                    ? `Lý do: ${item.cancelReason}`
                    : `Đã tạo thông báo cho ${item.recipientCount} tài khoản`}
                </Text>
              )}
            </Pressable>
            {item.status === 'PUBLISHED' && item.kind === 'GENERAL' ? (
              <ActionButton
                title='Thông báo lại'
                icon='copy-outline'
                onPress={() =>
                  router.push({
                    pathname: '/admin-announcement',
                    params: { sourceId: item.id }
                  })
                }
              />
            ) : null}
          </View>
        )}
      />
    </SafeAreaView>
  )
}
