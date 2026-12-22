import { ActivityIndicator, ScrollView, Text } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams } from 'expo-router'
import ScreenHeader from '@/shared/ui/ScreenHeader'
import AnnouncementContent from '@/features/notification/components/AnnouncementContent'
import ActionButton from '@/shared/ui/ActionButton'
import useAnnouncement from '@/features/notification/hooks/useAnnouncement'

export default function AnnouncementScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { item, error, loading, load } = useAnnouncement(id)
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <ScreenHeader title='Thông báo hệ thống' />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        {loading ? (
          <ActivityIndicator color='#FF9C01' />
        ) : error ? (
          <>
            <Text className='text-red-300'>{error}</Text>
            <ActionButton title='Thử lại' onPress={() => void load()} />
          </>
        ) : item ? (
          <AnnouncementContent item={item} />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}
