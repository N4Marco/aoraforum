export interface AnnouncementResponse {
  id: string
  title: string
  body: string
  kind: AnnouncementKind
  status: AnnouncementStatus
  publishAt: string
  startsAt: string | null
  endsAt: string | null
  publishedAt: string | null
  createdAt: string
  authorName: string
  recipientCount: number
  version: number
  canEdit: boolean
  canCancel: boolean
  cancelReason: string | null
}
export type AnnouncementKind = 'GENERAL' | 'MAINTENANCE'
export type AnnouncementStatus =
  'SCHEDULED' | 'PUBLISHING' | 'PUBLISHED' | 'CANCELED'
