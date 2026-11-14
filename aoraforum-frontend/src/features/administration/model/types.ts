import type { AccountRoleRequest } from '@/features/administration/dto/AccountRoleRequest'
import type { RoleScopeType } from '@/features/auth/enums/RoleScopeType'

export type RoleScope = Exclude<RoleScopeType, 'OWN'>
export type AssignableRole = AccountRoleRequest['role']
