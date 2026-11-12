import type { AssignableRole, RoleScope } from '@/types/administration'

export interface AccountRoleRequest {
  role: AssignableRole
  scope: RoleScope
  categoryIds: string[]
  validUntil?: string | null
  permissionVersion: string
  reason: string
}
