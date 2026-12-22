import type { ModerationDecisionSummary } from '@/features/moderation/dto/ModerationDecisionSummary'
import type { ModerationPostReference } from '@/features/moderation/dto/ModerationPostReference'

export interface ReportResponse {
  id: string
  reasons: string[]
  details: string | null
  status: string
  submittedAt: string
  post: ModerationPostReference
  resolution: ModerationDecisionSummary | null
}
