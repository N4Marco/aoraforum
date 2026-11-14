import { useRouter } from 'expo-router'
import ReviewQueueCard from '@/features/moderation/components/ReviewQueueCard'
import type { PostSummaryResponse } from '@/features/content/dto/PostSummaryResponse'

export default function PostReviewCard({
  post
}: {
  post: PostSummaryResponse
}) {
  const router = useRouter()
  return (
    <ReviewQueueCard
      author={post.author.displayName}
      avatarUrl={post.author.avatarUrl}
      subtitle='Chờ duyệt'
      label={post.revision ? 'Chỉnh sửa' : 'Bài mới'}
      blue={post.revision}
      title={post.title}
      category={post.categoryName}
      date={post.submittedAt}
      onPress={() =>
        router.push({
          pathname: '/post-review-detail',
          params: { id: post.id }
        })
      }
    />
  )
}
