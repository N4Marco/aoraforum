export interface ModerationDecisionRequest {
  version: number
  action: string
  severity: string
  reason: string
}
