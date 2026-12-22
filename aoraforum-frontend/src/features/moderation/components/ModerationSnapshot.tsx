import { Text, View } from 'react-native'
import PostBodyView from '@/features/content/components/PostBodyView'
import PostArticle from '@/features/content/components/PostArticle'
import type { PostAuthorResponse } from '@/features/content/dto/PostAuthorResponse'
import type { PostBlock } from '@/features/content/dto/PostBlock'
import type { PostDraftMedia } from '@/features/content/model/types'

export default function ModerationSnapshot({
  snapshot
}: {
  snapshot: Record<string, unknown>
}) {
  const body = snapshot.body as
    { blocks?: PostBlock[]; text?: string } | undefined
  const media = (snapshot.media as PostDraftMedia[] | undefined) ?? []
  const author = snapshot.author as PostAuthorResponse | undefined
  if (author && body?.blocks) {
    return (
      <PostArticle
        author={author}
        categoryName={String(snapshot.categoryName ?? '')}
        date={typeof snapshot.date === 'string' ? snapshot.date : null}
        title={String(snapshot.title ?? '')}
        blocks={body.blocks}
        media={Object.fromEntries(media.map((item) => [item.id, item]))}
        tags={
          (snapshot.tags as { id: string; name: string }[] | undefined) ?? []
        }
      />
    )
  }
  return (
    <View className='gap-3'>
      {typeof snapshot.title === 'string' ? (
        <Text className='font-psemibold text-sm text-white'>
          {snapshot.title}
        </Text>
      ) : null}
      {body?.blocks ? (
        <PostBodyView
          blocks={body.blocks}
          media={Object.fromEntries(media.map((item) => [item.id, item]))}
        />
      ) : typeof body?.text === 'string' ? (
        <Text className='text-sm text-gray-100'>{body.text}</Text>
      ) : null}
    </View>
  )
}
