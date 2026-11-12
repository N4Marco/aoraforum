import { create } from 'zustand'

interface NotificationState {
  revision: number
  unread: number
  permission: boolean
  pushError: string | null
  refresh: () => void
}

export const useNotificationStore = create<NotificationState>((set) => ({
  revision: 0,
  unread: 0,
  permission: false,
  pushError: null,
  refresh: () => set((state) => ({ revision: state.revision + 1 }))
}))
