import PostList from '@/features/content/components/PostList'
import ReviewQueueEmpty from '@/features/moderation/components/ReviewQueueEmpty'

export default function PostReviewScreen() {
  return (
    <PostList
      mode='review'
      title='Hàng chờ duyệt bài'
      back
      empty={<ReviewQueueEmpty />}
    />
  )
}
