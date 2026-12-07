import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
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
  const router = useRouter()
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={`Hồ sơ của ${author.displayName}`}
      disabled={!author.id}
      onPress={() => {
        if (author.id)
          router.push({ pathname: '/user-profile', params: { id: author.id } })
      }}
      className='mb-3 flex-row items-center gap-3'
    >
      <Avatar src={author.avatarUrl} name={author.displayName} size={38} />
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
    </Pressable>
  )
}
