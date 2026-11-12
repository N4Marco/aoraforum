import type { AppRole } from '@/types/auth'

export type AccountStatus = 'ACTIVE' | 'PENDING_DELETION' | 'BANNED' | 'DELETED'
export type RoleScope = 'GLOBAL' | 'CATEGORY'
export type AssignableRole = Exclude<AppRole, 'ADMIN'>
