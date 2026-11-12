import type { PostSummaryResponse } from '@/modules/content/dto/PostSummaryResponse'

export interface PostPageResponse {
  items: PostSummaryResponse[]
  nextCursor: string | null
}
