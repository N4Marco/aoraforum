import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/features/auth/model/authStore'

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
  const actor = useAuthStore((state) => state.user?.id)
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={`Xem hồ sơ ${author.displayName}`}
      disabled={!author.id}
      onPress={() => {
        if (author.id)
          router.push(
            author.id === actor
              ? '/profile'
              : { pathname: '/user-profile', params: { id: author.id } }
          )
      }}
      className='mb-3 flex-row items-center gap-3'
    >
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
    </Pressable>
  )
}
