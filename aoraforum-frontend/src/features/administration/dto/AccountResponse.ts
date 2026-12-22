import type { RoleAssignmentResponse } from '@/features/administration/dto/RoleAssignmentResponse'
import type { AppRole } from '@/features/auth/dto/AuthSessionResponse'
import type { UserStatus } from '@/features/auth/enums/UserStatus'

export interface AccountResponse {
  id: string
  username: string
  displayName: string
  email: string
  avatarUrl: string | null
  status: UserStatus
  registeredAt: string
  roles: AppRole[]
  permissionVersion: string
  assignments: RoleAssignmentResponse[]
  canChangeRoles: boolean
  blockedReason: string | null
}
