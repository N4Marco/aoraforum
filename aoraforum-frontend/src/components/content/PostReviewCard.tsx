import { useRouter } from 'expo-router'
import ReviewQueueCard from '@/components/moderation/ReviewQueueCard'
import type { PostSummary } from '@/types/post'

export default function PostReviewCard({ post }: { post: PostSummary }) {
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
