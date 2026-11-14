import type { Href } from 'expo-router'
import type { NotificationResponse } from '@/features/notification/dto/NotificationResponse'

export function notificationTarget(item: NotificationResponse): Href {
  if (
    item.type === 'ADMIN_ANNOUNCEMENT' &&
    typeof item.payload.announcementId === 'string'
  ) {
    return {
      pathname: '/announcement',
      params: { id: item.payload.announcementId }
    }
  }
  if (typeof item.payload.appealId === 'string') {
    return {
      pathname: '/moderation-appeal',
      params: { id: item.payload.appealId }
    }
  }
  if (typeof item.payload.actionId === 'string') {
    return {
      pathname: '/appeal-compose',
      params: { id: item.payload.actionId }
    }
  }
  if (typeof item.payload.postId === 'string') {
    return { pathname: '/post-manage', params: { id: item.payload.postId } }
  }
  return item.type === 'SECURITY_EVENT' ? '/security' : '/profile'
}
