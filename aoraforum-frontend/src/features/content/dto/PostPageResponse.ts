import type { PostSummaryResponse } from '@/features/content/dto/PostSummaryResponse'

export interface PostPageResponse {
  items: PostSummaryResponse[]
  nextCursor: string | null
}
