import type { ModerationActionResponse } from '@/features/moderation/dto/ModerationActionResponse'
import type { ReportResponse } from '@/features/moderation/dto/ReportResponse'

export interface ModerationCaseResponse {
  id: string
  postId: string
  title: string
  author: string
  categoryName: string
  status: string
  severity: string
  reportCount: number
  version: number
  claimedBy: string | null
  openedAt: string
  canResolve: boolean
  reports: ReportResponse[]
  actions: ModerationActionResponse[]
}
