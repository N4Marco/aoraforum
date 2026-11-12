import { Text, View } from 'react-native'

import type { PostAuthorResponse } from '@/modules/content/dto/PostAuthorResponse'
import type { PostBlock } from '@/modules/content/dto/PostBlock'
import type { PostDraftMedia } from '@/types/post'
import PostAuthorBar from './PostAuthorBar'
import PostBodyView from './PostBodyView'

export default function PostArticle({
  author,
  categoryName,
  date,
  title,
  blocks,
  media,
  tags
}: {
  author: PostAuthorResponse
  categoryName: string
  date?: string | null
  title: string
  blocks: PostBlock[]
  media: Record<string, PostDraftMedia>
  tags: { id: string; name: string }[]
}) {
  return (
    <View>
      <PostAuthorBar author={author} categoryName={categoryName} date={date} />
      <Text className='mb-2 w-full font-psemibold text-base leading-6 text-white'>
        {title || 'Chưa có tiêu đề'}
      </Text>
      <PostBodyView blocks={blocks} media={media} />
      {tags.length ? (
        <View className='mt-5 flex-row flex-wrap gap-2'>
          {tags.map((tag) => (
            <Text
              key={tag.id}
              className='rounded-lg bg-black-200 px-3 py-2 text-xs text-gray-100'
            >
              {tag.name}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  )
}
