import { Text, View } from 'react-native'

import Avatar from '@/components/Avatar'
import RelativeTime from '@/components/RelativeTime'
import type { PostAuthor } from '@/types/post'

export default function PostAuthorBar({
  author,
  categoryName,
  date
}: {
  author: PostAuthor
  categoryName: string
  date?: string | null
}) {
  return (
    <View className='mb-3 flex-row items-center gap-3'>
      <Avatar src={author.avatarUrl} name={author.displayName} size={38} />
      <View className='min-w-0 flex-1'>
        <Text numberOfLines={1} className='font-psemibold text-sm text-white'>
          {author.displayName}
        </Text>
        <Text numberOfLines={1} className='mt-1 text-xs text-gray-100'>
          {categoryName}
          {date ? (
            <>
              {' '}
              · <RelativeTime date={date} />
            </>
          ) : null}
        </Text>
      </View>
    </View>
  )
}
