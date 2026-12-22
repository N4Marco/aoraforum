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

import ActionButton from '@/shared/ui/ActionButton'
import useModerationHistory from '@/features/moderation/hooks/useModerationHistory'
import type { ModerationHistoryTab } from '@/features/moderation/hooks/useModerationHistory'
import ModerationChoices from '@/features/moderation/components/ModerationChoices'
import ModerationHistoryCard from '@/features/moderation/components/ModerationHistoryCard'

const tabs: Record<ModerationHistoryTab, string> = {
  actions: 'Quyết định xử lý',
  appeals: 'Khiếu nại',
  reports: 'Báo cáo đã gửi'
}

export default function ModerationHistoryScreen({
  postId
}: {
  postId?: string
}) {
  const router = useRouter()
  const [tab, setTab] = useState<ModerationHistoryTab>('actions')

  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View
        className='w-full border-b border-black-200 px-5 pb-4'
        style={{ maxWidth: 880, alignSelf: 'center' }}
      >
        <View className='flex-row items-center gap-2 py-3'>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Quay lại'
            onPress={() => router.back()}
            className='h-12 w-12 items-center justify-center'
          >
            <Ionicons name='arrow-back' size={25} color='white' />
          </Pressable>
          <Text className='flex-1 font-psemibold text-lg text-white'>
            {postId
              ? 'Lịch sử vi phạm và khiếu nại'
              : 'Báo cáo và khiếu nại của tôi'}
          </Text>
        </View>
        <ModerationChoices
          options={
            postId
              ? { actions: 'Quyết định xử lý', appeals: 'Khiếu nại' }
              : tabs
          }
          value={tab}
          onChange={(value) => setTab(value as ModerationHistoryTab)}
        />
      </View>
      <ModerationHistoryList key={tab} tab={tab} postId={postId} />
    </SafeAreaView>
  )
}

function ModerationHistoryList({
  tab,
  postId
}: {
  tab: ModerationHistoryTab
  postId?: string
}) {
  const history = useModerationHistory(tab, postId)

  return (
    <FlatList
      data={history.items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ModerationHistoryCard item={item} />}
      refreshing={history.refreshing}
      onRefresh={() => void history.refresh()}
      onEndReached={history.more}
      onEndReachedThreshold={0.4}
      contentContainerStyle={{
        padding: 20,
        paddingBottom: 40,
        width: '100%',
        maxWidth: 880,
        alignSelf: 'center'
      }}
      ListEmptyComponent={
        !history.loading && !history.error ? (
          <Text className='py-12 text-center text-sm text-gray-100'>
            Chưa có lịch sử.
          </Text>
        ) : null
      }
      ListFooterComponent={
        <View>
          {history.loading ? (
            <ActivityIndicator color='#FF9C01' className='py-4' />
          ) : null}
          {history.error ? (
            <View className='gap-3 py-4'>
              <Text accessibilityRole='alert' className='text-sm text-red-300'>
                {history.error}
              </Text>
              <ActionButton
                title='Thử lại'
                onPress={() => void history.retry()}
              />
            </View>
          ) : null}
        </View>
      }
    />
  )
}
