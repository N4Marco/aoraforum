export interface NotificationItem {
  id: string
  type: string
  payload: {
    postId?: string
    actionId?: string
    appealId?: string
    title?: string
    approved?: boolean
    reason?: string
  }
  sentAt: string
  readAt: string | null
}

export interface NotificationPage {
  items: NotificationItem[]
  nextCursor: string | null
  unread: number
}
