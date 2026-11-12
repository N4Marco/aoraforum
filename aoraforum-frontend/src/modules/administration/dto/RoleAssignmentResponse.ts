import type { RoleScope } from '@/types/administration'
import type { AppRole } from '@/types/auth'

export interface RoleAssignmentResponse {
  id: string
  role: AppRole
  scope: RoleScope | 'OWN'
  categoryId: string | null
  categoryName: string | null
  validFrom: string
  validUntil: string | null
  assignedBy: string
}
