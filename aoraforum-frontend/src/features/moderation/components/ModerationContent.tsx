import { useCallback } from 'react'
import { Text } from 'react-native'
import { postApi } from '@/features/content/api/postApi'
import PostArticle from '@/features/content/components/PostArticle'
import useModerationResource from '@/features/moderation/hooks/useModerationResource'

export default function ModerationContent({ id }: { id: string }) {
  const loader = useCallback(() => postApi.get(id), [id])
  const resource = useModerationResource(loader)
  const post = resource.data
  const revision = post?.publishedRevision
  return post && revision ? (
    <PostArticle
      author={post.author}
      categoryName={revision.categoryName}
      date={post.publishedAt}
      title={revision.title}
      blocks={revision.body.blocks}
      media={Object.fromEntries(revision.media.map((m) => [m.id, m]))}
      tags={revision.tags}
    />
  ) : (
    <Text className='text-xs text-gray-100'>
      {resource.loading
        ? 'Đang tải nội dung...'
        : resource.error ||
          'Nội dung không còn khả dụng; xem thông tin đã lưu trong hồ sơ.'}
    </Text>
  )
}
