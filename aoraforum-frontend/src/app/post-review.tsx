import PostList from '@/components/content/PostList'
import ReviewQueueEmpty from '@/components/moderation/ReviewQueueEmpty'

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
