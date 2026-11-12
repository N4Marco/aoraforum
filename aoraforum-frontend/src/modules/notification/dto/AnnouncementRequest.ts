import type { AnnouncementKind } from '@/types/announcement'

export interface AnnouncementRequest {
  title: string
  body: string
  kind: AnnouncementKind
  publishAt: string
  startsAt?: string | null
  endsAt?: string | null
  version: number
}
