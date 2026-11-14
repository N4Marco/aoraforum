import type { AccountRestrictionResponse } from '@/features/moderation/dto/AccountRestrictionResponse'
import type { ModerationPostReference } from '@/features/moderation/dto/ModerationPostReference'

export interface ModerationActionResponse {
  id: string
  caseId: string
  post: ModerationPostReference
  actorName: string
  severity: string
  type: string
  reason: string
  decidedAt: string
  reversedAt: string | null
  beforeState: Record<string, unknown>
  canAppeal: boolean
  canUnlockAccount: boolean
  appealUntil: string | null
  restriction: AccountRestrictionResponse | null
}
