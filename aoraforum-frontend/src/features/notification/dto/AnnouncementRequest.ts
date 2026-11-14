import type { AnnouncementKind } from '@/features/notification/dto/AnnouncementResponse'

export interface AnnouncementRequest {
  title: string
  body: string
  kind: AnnouncementKind
  publishAt: string
  startsAt?: string | null
  endsAt?: string | null
  version: number
}
