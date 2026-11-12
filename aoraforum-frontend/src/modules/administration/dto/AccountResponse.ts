import type { RoleAssignmentResponse } from '@/modules/administration/dto/RoleAssignmentResponse'
import type { AccountStatus } from '@/types/administration'
import type { AppRole } from '@/types/auth'

export interface AccountResponse {
  id: string
  username: string
  displayName: string
  email: string
  avatarUrl: string | null
  status: AccountStatus
  registeredAt: string
  roles: AppRole[]
  permissionVersion: string
  assignments: RoleAssignmentResponse[]
  canChangeRoles: boolean
  blockedReason: string | null
}
