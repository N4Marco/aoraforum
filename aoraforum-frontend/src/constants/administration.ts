export const assignableRoles = {
  USER: 'Thành viên',
  MODERATOR: 'Quản trị viên'
} as const

export const accountRoles = {
  ...assignableRoles,
  ADMIN: 'Admin'
} as const

export const eligibleAccountStatuses = {
  ACTIVE: 'Hoạt động',
  BANNED: 'Bị khóa'
} as const

export const accountStatuses = {
  ...eligibleAccountStatuses,
  PENDING_DELETION: 'Chờ xóa',
  DELETED: 'Đã xóa'
} as const

export const accountStatusColors = {
  ACTIVE: '#15803D',
  PENDING_DELETION: '#B45309',
  BANNED: '#B91C1C',
  DELETED: '#475569'
} as const
