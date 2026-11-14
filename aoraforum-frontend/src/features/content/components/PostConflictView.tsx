import { useState } from 'react'
import { Text, View } from 'react-native'

import type { PostDraft } from '@/features/content/model/types'
import type { PostResponse } from '@/features/content/dto/PostResponse'
import PostBodyView from '@/features/content/components/PostBodyView'
import ActionButton from '@/shared/ui/ActionButton'

export default function PostConflictView({
  server,
  local
}: {
  server: PostResponse
  local: PostDraft
}) {
  const [expanded, setExpanded] = useState(false)
  const revision = server.pendingRevision ?? server.publishedRevision

  return (
    <View className='gap-3'>
      <ActionButton
        title={
          expanded ? 'Thu gọn hai bản' : 'Xem hai bản để đối chiếu / sao chép'
        }
        onPress={() => setExpanded(!expanded)}
      />
      {expanded ? (
        <View className='gap-5'>
          <View className='gap-3 rounded-xl border border-blue-400/30 p-3'>
            <Text className='font-psemibold text-blue-300'>Bản server</Text>
            <Text selectable className='font-psemibold text-white'>
              {revision?.title || 'Chưa có tiêu đề'}
            </Text>
            {revision ? (
              <PostBodyView
                blocks={revision.body.blocks}
                media={Object.fromEntries(
                  revision.media.map((item) => [item.id, item])
                )}
              />
            ) : null}
          </View>
          <View className='gap-3 rounded-xl border border-secondary/30 p-3'>
            <Text className='font-psemibold text-secondary'>Bản đang soạn</Text>
            <Text selectable className='font-psemibold text-white'>
              {local.payload.title || 'Chưa có tiêu đề'}
            </Text>
            <PostBodyView
              blocks={local.payload.body.blocks}
              media={local.media}
            />
          </View>
        </View>
      ) : null}
    </View>
  )
}
