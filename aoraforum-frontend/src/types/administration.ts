import type { AppRole } from './auth'

export type AccountStatus = 'ACTIVE' | 'PENDING_DELETION' | 'BANNED' | 'DELETED'
export type RoleScope = 'GLOBAL' | 'CATEGORY'
export type AssignableRole = Exclude<AppRole, 'ADMIN'>

export interface RoleAssignment {
  id: string
  role: AppRole
  scope: RoleScope | 'OWN'
  categoryId: string | null
  categoryName: string | null
  validFrom: string
  validUntil: string | null
  assignedBy: string
}

export interface AdminAccount {
  id: string
  username: string
  displayName: string
  email: string
  avatarUrl: string | null
  status: AccountStatus
  registeredAt: string
  roles: AppRole[]
  permissionVersion: string
  assignments: RoleAssignment[]
  canChangeRoles: boolean
  blockedReason: string | null
}

export interface AccountPage {
  items: AdminAccount[]
  hasMore: boolean
}

export interface AccountRoleRequest {
  role: AssignableRole
  scope: RoleScope
  categoryIds: string[]
  validUntil: string | null
  permissionVersion: string
  reason: string
}
