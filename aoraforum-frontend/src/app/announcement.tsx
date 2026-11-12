import { useCallback, useState } from 'react'
import { ActivityIndicator, ScrollView, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect, useLocalSearchParams } from 'expo-router'
import AdminHeader from '@/components/administration/AdminHeader'
import AnnouncementContent from '@/components/notification/AnnouncementContent'
import PostButton from '@/components/content/PostButton'
import { announcementApi } from '@/api/announcementApi'
import { postError } from '@/api/postApi'
import type { AnnouncementResponse } from '@/modules/notification/dto/AnnouncementResponse'

export default function AnnouncementScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [item, setItem] = useState<AnnouncementResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItem(await announcementApi.detail(id))
    } catch (failure) {
      setError(postError(failure))
    } finally {
      setLoading(false)
    }
  }, [id])
  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load])
  )
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <AdminHeader title='Thông báo hệ thống' />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        {loading ? (
          <ActivityIndicator color='#FF9C01' />
        ) : error ? (
          <>
            <Text className='text-red-300'>{error}</Text>
            <PostButton title='Thử lại' onPress={() => void load()} />
          </>
        ) : item ? (
          <AnnouncementContent item={item} />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}
