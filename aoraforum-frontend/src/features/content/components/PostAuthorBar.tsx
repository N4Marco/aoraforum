import { Text, View } from 'react-native'
import Avatar from '@/shared/ui/Avatar'
import RelativeTime from '@/shared/ui/RelativeTime'
import type { PostAuthorResponse } from '@/features/content/dto/PostAuthorResponse'

export default function PostAuthorBar({
  author,
  categoryName,
  date
}: {
  author: PostAuthorResponse
  categoryName: string
  date?: string | null
}) {
  return (
    <View className='mb-3 flex-row items-center gap-3'>
      <Avatar src={null} name={author.displayName} size={38} />
      <View className='flex-1'>
        <Text className='font-psemibold text-white' numberOfLines={1}>
          {author.displayName}
        </Text>
        <Text className='text-sm text-gray-100'>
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
