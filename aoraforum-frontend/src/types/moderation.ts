import type { PostMedia } from './post'

export interface ViolationPolicy {
  reason: string
  severity: string
  defaultAction: string
}
export interface ContentReport {
  id: string
  targetId: string
  reasons: string[]
  details: string | null
  status: string
  submittedAt: string
  post: ModerationPostReference
  resolution: ModerationDecisionSummary | null
}
export interface ModerationPostReference {
  id: string
  title: string
  route: '/post' | '/post-manage' | '/post-moderate' | null
}
export interface ModerationDecisionSummary {
  type: string
  reason: string
  actorName: string
  decidedAt: string
  reversed: boolean
}
export interface ModerationAction {
  id: string
  caseId: string
  targetId: string
  post: ModerationPostReference
  actorId: string
  actorName: string
  severity: string
  type: string
  reason: string
  decidedAt: string
  reversedAt: string | null
  beforeState: Record<string, unknown>
  afterState: Record<string, unknown>
  canAppeal: boolean
  canUnlockAccount: boolean
  appealUntil: string | null
  restriction: { type: string; status: string; endsAt: string | null } | null
}
export interface ModerationCase {
  id: string
  targetId: string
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
  content: Record<string, unknown>
  reports: ContentReport[]
  actions: ModerationAction[]
}
export interface ContentAppeal {
  id: string
  appellantName: string
  reason: string
  status: string
  resolution: string | null
  submittedAt: string
  version: number
  canResolve: boolean
  action: ModerationAction
  media: PostMedia[]
  resolverName: string | null
  resolvedAt: string | null
  resolveBlockedReason: string | null
}
export interface ModerationDecision {
  version: number
  action: string
  severity: string
  reason: string
}
