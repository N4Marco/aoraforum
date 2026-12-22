import type { AppRole } from '@/features/auth/dto/AuthSessionResponse'
import type { RoleScopeType } from '@/features/auth/enums/RoleScopeType'

export interface RoleAssignmentResponse {
  id: string
  role: AppRole
  scope: RoleScopeType
  categoryId: string | null
  categoryName: string | null
  validFrom: string
  validUntil: string | null
  assignedBy: string
}
