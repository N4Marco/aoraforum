import type { RoleScopeType } from '@/features/auth/enums/RoleScopeType'

export interface AccountRoleRequest {
  role: 'USER' | 'MODERATOR'
  scope: RoleScopeType
  categoryIds: string[]
  validUntil?: string | null
  permissionVersion: string
  reason: string
}
