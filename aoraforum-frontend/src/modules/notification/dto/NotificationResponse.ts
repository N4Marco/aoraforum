export interface NotificationResponse {
  id: string
  type: string
  payload: Record<string, unknown>
  sentAt: string
  readAt: string | null
  title: string
  body: string
}
