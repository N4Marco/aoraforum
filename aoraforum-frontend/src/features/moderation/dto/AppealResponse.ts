import type { PostMediaResponse } from '@/features/content/dto/PostMediaResponse'
import type { ModerationActionResponse } from '@/features/moderation/dto/ModerationActionResponse'

export interface AppealResponse {
  id: string
  appellantName: string
  reason: string
  status: string
  resolution: string | null
  submittedAt: string
  version: number
  canResolve: boolean
  action: ModerationActionResponse
  media: PostMediaResponse[]
  resolverName: string | null
  resolvedAt: string | null
  resolveBlockedReason: string | null
}
