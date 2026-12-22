import { useCallback, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { announcementApi } from '@/features/notification/api/announcementApi'
import type { AnnouncementResponse } from '@/features/notification/dto/AnnouncementResponse'
import { useNotificationStore } from '@/features/notification/model/notificationStore'
import useCountdown from '@/shared/hooks/useCountdown'

export default function MaintenanceNotice() {
  const [item, setItem] = useState<AnnouncementResponse | null>(null)
  const router = useRouter()
  const start = useCountdown(item?.startsAt)
  const end = useCountdown(item?.endsAt)
  useFocusEffect(
    useCallback(() => {
      let active = true
      const load = () =>
        announcementApi
          .maintenance()
          .then((items) => {
            if (active) setItem(items[0] ?? null)
          })
          .catch(() => {
            /* Keep the feed available while offline. */
          })
      void load()
      const timer = setInterval(() => void load(), 60000)
      const unsubscribe = useNotificationStore.subscribe(
        (current, previous) => {
          if (current.revision !== previous.revision) void load()
        }
      )
      return () => {
        unsubscribe()
        active = false
        clearInterval(timer)
      }
    }, [])
  )
  if (!item || end.expired) return null
  return (
    <Pressable
      accessibilityRole='button'
      onPress={() =>
        router.push({ pathname: '/announcement', params: { id: item.id } })
      }
      className='flex-row items-center gap-3 rounded-xl border border-blue-400/40 bg-blue-500/10 p-3'
    >
      <Ionicons name='construct-outline' size={21} color='#93c5fd' />
      <View className='flex-1 gap-1'>
        <Text
          numberOfLines={1}
          className='font-psemibold text-sm text-blue-200'
        >
          {item.title}
        </Text>
        <Text className='text-xs text-gray-100'>
          {start.expired
            ? `Dự kiến kết thúc sau ${end.text}`
            : `Dự kiến bắt đầu sau ${start.text}`}
        </Text>
      </View>
      <Ionicons name='chevron-forward' size={17} color='#93c5fd' />
    </Pressable>
  )
}
