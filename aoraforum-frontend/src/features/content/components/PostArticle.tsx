import { Text, View } from 'react-native'

import type { PostAuthorResponse } from '@/features/content/dto/PostAuthorResponse'
import type { PostBlock } from '@/features/content/dto/PostBlock'
import type { PostDraftMedia } from '@/features/content/model/types'
import PostAuthorBar from '@/features/content/components/PostAuthorBar'
import PostBodyView from '@/features/content/components/PostBodyView'

export default function PostArticle({
  author,
  categoryName,
  date,
  title,
  blocks,
  media,
  spoiler = false,
  tags
}: {
  author: PostAuthorResponse
  categoryName: string
  date?: string | null
  title: string
  blocks: PostBlock[]
  media: Record<string, PostDraftMedia>
  spoiler?: boolean
  tags: { id: string; name: string }[]
}) {
  return (
    <View>
      <PostAuthorBar author={author} categoryName={categoryName} date={date} />
      <Text className='mb-2 w-full font-psemibold text-base leading-6 text-white'>
        {title || 'Chưa có tiêu đề'}
      </Text>
      <PostBodyView blocks={blocks} media={media} spoiler={spoiler} />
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
