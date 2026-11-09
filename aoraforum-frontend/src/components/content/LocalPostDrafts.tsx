import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'

import useLocalPostDrafts from '@/hooks/content/useLocalPostDrafts'

export default function LocalPostDrafts() {
  const router = useRouter()
  const { drafts, error } = useLocalPostDrafts()

  return (
    <View className='mb-5'>
      {error ? <Text className='mb-3 text-red-300'>{error}</Text> : null}
      {drafts.length ? (
        <Text className='mb-3 font-psemibold text-white'>
          Nháp trên thiết bị / Bản khôi phục
        </Text>
      ) : null}
      {drafts.map((draft) => (
        <Pressable
          key={draft.storageKey}
          accessibilityRole='button'
          onPress={() =>
            router.push({
              pathname: '/post-editor',
              params: { id: draft.draftId, recovery: draft.storageKey }
            })
          }
          className='mb-2 rounded-xl border border-secondary/30 p-3'
        >
          <Text className='text-sm text-white'>
            {draft.payload.title || 'Bản nháp chưa có tiêu đề'}
          </Text>
          <Text className='mt-1 text-xs text-gray-100'>
            {draft.storageKey.includes('-recovery-') ? 'Bản khôi phục · ' : ''}
            {new Date(draft.updatedAt).toLocaleString('vi-VN')}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}
